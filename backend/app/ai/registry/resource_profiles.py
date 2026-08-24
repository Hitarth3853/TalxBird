"""
ResourceProfileRegistry
=======================
Loads the AI Resource Profile JSON configuration and exposes typed profile
objects to the BudgetEngine and DynamicContextAssembler.

Configuration is loaded from the path defined by the environment variable
``AI_RESOURCE_PROFILES_PATH`` (default: ``config/ai_resource_profiles.json``
relative to the repository root).

All production values that have not yet been calibrated carry
``status == "PLACEHOLDER"``.  The ``PlaceholderRegistry`` module counts and
reports these values so the Phase 8 production-configuration exercise has a
single source of truth for what remains to be filled in.
"""
from __future__ import annotations

import json
import logging
import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

_REPO_ROOT = Path(__file__).resolve().parents[4]  # backend/app/ai/registry/resource_profiles.py -> repo root
_DEFAULT_PROFILE_PATH = _REPO_ROOT / "config" / "ai_resource_profiles.json"


# ---------------------------------------------------------------------------
# Sentinel constants
# ---------------------------------------------------------------------------

PLACEHOLDER = "PLACEHOLDER"
PRODUCTION_READY = "PRODUCTION_READY"


# ---------------------------------------------------------------------------
# Typed value wrapper
# ---------------------------------------------------------------------------

@dataclass
class ConfiguredValue:
    """
    Wraps a single configurable setting.

    ``status`` is always one of ``PLACEHOLDER`` or ``PRODUCTION_READY``.
    Callers must check ``is_placeholder`` before treating ``value`` as a real
    limit; placeholder values MUST NOT be used to make enforcement decisions.
    """
    value: Any
    status: str = PLACEHOLDER
    calibration_notes: str = ""

    @property
    def is_placeholder(self) -> bool:
        return self.status == PLACEHOLDER

    def resolve(self, fallback: Any = None) -> Any:
        """Return the real value if PRODUCTION_READY, else the fallback."""
        if self.is_placeholder:
            return fallback
        return self.value

    @classmethod
    def from_dict(cls, d: Dict[str, Any]) -> "ConfiguredValue":
        if isinstance(d, dict):
            return cls(
                value=d.get("value", PLACEHOLDER),
                status=d.get("status", PLACEHOLDER),
                calibration_notes=d.get("calibration_notes", ""),
            )
        # Plain scalar — wrap it
        return cls(value=d, status=PRODUCTION_READY)


# ---------------------------------------------------------------------------
# Profile dataclasses
# ---------------------------------------------------------------------------

@dataclass
class ProviderConfig:
    provider: ConfiguredValue
    model: ConfiguredValue


@dataclass
class LimitsConfig:
    max_input_tokens: ConfiguredValue
    max_output_tokens: ConfiguredValue
    max_execution_cost_usd: ConfiguredValue
    timeout_ms: ConfiguredValue
    retries: ConfiguredValue
    cache_ttl_seconds: ConfiguredValue


@dataclass
class ContextRequirements:
    career_dna_components: ConfiguredValue
    job_dna_components: ConfiguredValue
    shared_artifacts: ConfiguredValue


@dataclass
class Permissions:
    minimum_subscription_tier: ConfiguredValue
    enterprise_override_allowed: bool
    concurrent_executions_max: ConfiguredValue


@dataclass
class CachePolicy:
    enabled: bool
    strategy: ConfiguredValue


@dataclass
class RetryPolicy:
    max_retries: ConfiguredValue
    backoff_strategy: str = "exponential"


@dataclass
class GracePolicy:
    eligible_for_grace: bool
    overdraft_limit_usd: ConfiguredValue
    tolerance_percentage: ConfiguredValue
    enterprise_override: ConfiguredValue


@dataclass
class RecommendationPolicy:
    eligible_for_feature_packs: ConfiguredValue
    upgrade_paths: ConfiguredValue


@dataclass
class ResourceProfile:
    agent_name: str
    version: str
    display_name: str
    execution_priority: str
    preferred: ProviderConfig
    fallback: ProviderConfig
    limits: LimitsConfig
    context_requirements: ContextRequirements
    permissions: Permissions
    cache_policy: CachePolicy
    retry_policy: RetryPolicy
    grace_policy: GracePolicy
    recommendation_policy: RecommendationPolicy

    def placeholder_fields(self) -> List[str]:
        """Return names of all ConfiguredValue fields whose status is PLACEHOLDER."""
        issues: List[str] = []
        self._collect_placeholders(self.__dict__, prefix="", issues=issues)
        return issues

    def _collect_placeholders(self, obj: Any, prefix: str, issues: List[str]):
        if isinstance(obj, ConfiguredValue):
            if obj.is_placeholder:
                issues.append(prefix.rstrip("."))
        elif isinstance(obj, dict):
            for k, v in obj.items():
                self._collect_placeholders(v, f"{prefix}{k}.", issues)
        elif hasattr(obj, "__dict__"):
            for k, v in obj.__dict__.items():
                self._collect_placeholders(v, f"{prefix}{k}.", issues)


# ---------------------------------------------------------------------------
# Registry
# ---------------------------------------------------------------------------

class ResourceProfileRegistry:
    """
    Singleton registry that loads and caches all resource profiles from the
    JSON configuration file.  Hot-reload is supported via ``reload()``.
    """

    _profiles: Dict[str, ResourceProfile] = {}
    _loaded: bool = False

    @classmethod
    def _config_path(cls) -> Path:
        env_path = os.environ.get("AI_RESOURCE_PROFILES_PATH")
        return Path(env_path) if env_path else _DEFAULT_PROFILE_PATH

    @classmethod
    def load(cls, force: bool = False) -> None:
        if cls._loaded and not force:
            return
        path = cls._config_path()
        if not path.exists():
            logger.warning(
                "[ResourceProfileRegistry] Config file not found at %s — "
                "all agent calls will use default PLACEHOLDER profile.", path
            )
            cls._loaded = True
            return
        with path.open("r", encoding="utf-8") as f:
            raw: Dict[str, Any] = json.load(f)

        cls._profiles = {}
        for agent_name, cfg in raw.items():
            if agent_name.startswith("_"):  # skip _metadata
                continue
            try:
                cls._profiles[agent_name] = cls._parse_profile(agent_name, cfg)
            except Exception as exc:  # noqa: BLE001
                logger.error(
                    "[ResourceProfileRegistry] Failed to parse profile for '%s': %s",
                    agent_name, exc,
                )
        cls._loaded = True
        logger.info(
            "[ResourceProfileRegistry] Loaded %d agent profiles from %s",
            len(cls._profiles), path,
        )

    @classmethod
    def reload(cls) -> None:
        cls._loaded = False
        cls.load(force=True)

    @classmethod
    def get(cls, agent_name: str) -> Optional[ResourceProfile]:
        if not cls._loaded:
            cls.load()
        return cls._profiles.get(agent_name)

    @classmethod
    def all_profiles(cls) -> Dict[str, ResourceProfile]:
        if not cls._loaded:
            cls.load()
        return dict(cls._profiles)

    # ------------------------------------------------------------------
    # Internal parser
    # ------------------------------------------------------------------

    @staticmethod
    def _parse_profile(agent_name: str, cfg: Dict[str, Any]) -> ResourceProfile:
        def cv(d: Any) -> ConfiguredValue:
            return ConfiguredValue.from_dict(d)

        preferred_raw = cfg.get("preferred", {})
        fallback_raw = cfg.get("fallback", {})
        limits_raw = cfg.get("limits", {})
        ctx_raw = cfg.get("context_requirements", {})
        perm_raw = cfg.get("permissions", {})
        cache_raw = cfg.get("cache_policy", {})
        retry_raw = cfg.get("retry_policy", {})
        grace_raw = cfg.get("grace_policy", {})
        rec_raw = cfg.get("recommendation_policy", {})

        return ResourceProfile(
            agent_name=agent_name,
            version=cfg.get("version", PLACEHOLDER),
            display_name=cfg.get("display_name", agent_name),
            execution_priority=cfg.get("execution_priority", "medium"),
            preferred=ProviderConfig(
                provider=cv(preferred_raw.get("provider", PLACEHOLDER)),
                model=cv(preferred_raw.get("model", PLACEHOLDER)),
            ),
            fallback=ProviderConfig(
                provider=cv(fallback_raw.get("provider", PLACEHOLDER)),
                model=cv(fallback_raw.get("model", PLACEHOLDER)),
            ),
            limits=LimitsConfig(
                max_input_tokens=cv(limits_raw.get("max_input_tokens", PLACEHOLDER)),
                max_output_tokens=cv(limits_raw.get("max_output_tokens", PLACEHOLDER)),
                max_execution_cost_usd=cv(limits_raw.get("max_execution_cost_usd", PLACEHOLDER)),
                timeout_ms=cv(limits_raw.get("timeout_ms", PLACEHOLDER)),
                retries=cv(limits_raw.get("retries", PLACEHOLDER)),
                cache_ttl_seconds=cv(limits_raw.get("cache_ttl_seconds", PLACEHOLDER)),
            ),
            context_requirements=ContextRequirements(
                career_dna_components=cv(ctx_raw.get("career_dna_components", {"value": [], "status": PLACEHOLDER})),
                job_dna_components=cv(ctx_raw.get("job_dna_components", {"value": [], "status": PLACEHOLDER})),
                shared_artifacts=cv(ctx_raw.get("shared_artifacts", {"value": [], "status": PLACEHOLDER})),
            ),
            permissions=Permissions(
                minimum_subscription_tier=cv(perm_raw.get("minimum_subscription_tier", PLACEHOLDER)),
                enterprise_override_allowed=perm_raw.get("enterprise_override_allowed", True),
                concurrent_executions_max=cv(perm_raw.get("concurrent_executions_max", PLACEHOLDER)),
            ),
            cache_policy=CachePolicy(
                enabled=cache_raw.get("enabled", True),
                strategy=cv(cache_raw.get("strategy", PLACEHOLDER)),
            ),
            retry_policy=RetryPolicy(
                max_retries=cv(retry_raw.get("max_retries", PLACEHOLDER)),
                backoff_strategy=retry_raw.get("backoff_strategy", "exponential"),
            ),
            grace_policy=GracePolicy(
                eligible_for_grace=grace_raw.get("eligible_for_grace", False),
                overdraft_limit_usd=cv(grace_raw.get("overdraft_limit_usd", PLACEHOLDER)),
                tolerance_percentage=cv(grace_raw.get("tolerance_percentage", PLACEHOLDER)),
                enterprise_override=cv(grace_raw.get("enterprise_override", PLACEHOLDER)),
            ),
            recommendation_policy=RecommendationPolicy(
                eligible_for_feature_packs=cv(rec_raw.get("eligible_for_feature_packs", PLACEHOLDER)),
                upgrade_paths=cv(rec_raw.get("upgrade_paths", PLACEHOLDER)),
            ),
        )
