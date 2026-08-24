"""
Feature Quota Registry — Phase 4
==================================
Loads per-feature quota definitions from ``config/feature_quota_definitions.json``
and provides typed access to quota policies.

Mirrors the ResourceProfileRegistry pattern: all values use the
``ConfiguredValue`` wrapper so PLACEHOLDER fields are auditable via
PlaceholderRegistry.

All production quota values (limits, refresh intervals, grace allowances)
are PLACEHOLDER until Phase 8 calibration.
"""
from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Optional

from .registry.resource_profiles import ConfiguredValue, PLACEHOLDER

logger = logging.getLogger(__name__)

_REPO_ROOT = Path(__file__).resolve().parents[3]
_DEFAULT_QUOTA_PATH = _REPO_ROOT / "config" / "feature_quota_definitions.json"


# ---------------------------------------------------------------------------
# Typed quota definition
# ---------------------------------------------------------------------------

@dataclass
class QuotaDefinition:
    """
    Immutable specification for one feature's quota policy.
    Loaded from ``feature_quota_definitions.json``.
    """
    feature_name: str
    display_name: str
    quota_type: ConfiguredValue            # BILLING_CYCLE | ROLLING_30D | ... | UNLIMITED
    quota_limit: ConfiguredValue           # None = UNLIMITED; PLACEHOLDER until Phase 8
    refresh_interval_days: ConfiguredValue # PLACEHOLDER until Phase 8
    grace_allowance: ConfiguredValue       # Extra units above limit before hard block
    enterprise_override_allowed: bool
    rolling_window_days: ConfiguredValue   # Used when quota_type is ROLLING_*


def _cv(raw) -> ConfiguredValue:
    """Parse a raw config value (either a ConfiguredValue dict or a scalar)."""
    if isinstance(raw, dict) and "value" in raw:
        return ConfiguredValue(value=raw["value"], status=raw.get("status", PLACEHOLDER))
    return ConfiguredValue(value=raw, status="PRODUCTION_READY")


# ---------------------------------------------------------------------------
# Registry
# ---------------------------------------------------------------------------

class QuotaRegistry:
    """
    Singleton registry of all feature quota definitions.
    Loaded once at startup; can be force-reloaded via ``QuotaRegistry.load()``.
    """
    _definitions: Dict[str, QuotaDefinition] = {}
    _loaded: bool = False

    @classmethod
    def load(cls, path: Optional[Path] = None) -> None:
        """Load (or reload) definitions from the JSON config file."""
        target = path or _DEFAULT_QUOTA_PATH
        if not target.exists():
            logger.warning(
                "[QuotaRegistry] Config not found at %s — all features will use UNLIMITED PLACEHOLDER quota.",
                target,
            )
            cls._definitions = {}
            cls._loaded = True
            return

        with open(target, "r") as fh:
            raw = json.load(fh)

        definitions: Dict[str, QuotaDefinition] = {}
        for key, cfg in raw.items():
            if key.startswith("_"):
                continue
            try:
                definitions[key] = QuotaDefinition(
                    feature_name=cfg.get("feature_name", key),
                    display_name=cfg.get("display_name", key),
                    quota_type=_cv(cfg.get("quota_type", {"value": "UNLIMITED", "status": PLACEHOLDER})),
                    quota_limit=_cv(cfg.get("quota_limit", {"value": None, "status": PLACEHOLDER})),
                    refresh_interval_days=_cv(cfg.get("refresh_interval_days", {"value": PLACEHOLDER, "status": PLACEHOLDER})),
                    grace_allowance=_cv(cfg.get("grace_allowance", {"value": PLACEHOLDER, "status": PLACEHOLDER})),
                    enterprise_override_allowed=cfg.get("enterprise_override_allowed", True),
                    rolling_window_days=_cv(cfg.get("rolling_window_days", {"value": PLACEHOLDER, "status": PLACEHOLDER})),
                )
            except Exception as exc:
                logger.error("[QuotaRegistry] Failed to parse quota definition '%s': %s", key, exc)

        cls._definitions = definitions
        cls._loaded = True
        logger.info("[QuotaRegistry] Loaded %d feature quota definitions from %s", len(definitions), target)

    @classmethod
    def get(cls, feature_name: str) -> Optional[QuotaDefinition]:
        """Return the QuotaDefinition for a feature, or None if not registered."""
        if not cls._loaded:
            cls.load()
        return cls._definitions.get(feature_name)

    @classmethod
    def all(cls) -> Dict[str, QuotaDefinition]:
        """Return all loaded quota definitions."""
        if not cls._loaded:
            cls.load()
        return dict(cls._definitions)

    @classmethod
    def is_unlimited(cls, feature_name: str) -> bool:
        """Return True if the feature has UNLIMITED quota or is not registered."""
        defn = cls.get(feature_name)
        if defn is None:
            return True
        qt = defn.quota_type.resolve(fallback="UNLIMITED")
        return qt in ("UNLIMITED", PLACEHOLDER)

    @classmethod
    def placeholder_count(cls) -> int:
        """Count total PLACEHOLDER values across all definitions (for audit)."""
        count = 0
        for defn in cls._definitions.values():
            for attr_val in [
                defn.quota_type, defn.quota_limit, defn.refresh_interval_days,
                defn.grace_allowance, defn.rolling_window_days,
            ]:
                if isinstance(attr_val, ConfiguredValue) and attr_val.is_placeholder:
                    count += 1
        return count
