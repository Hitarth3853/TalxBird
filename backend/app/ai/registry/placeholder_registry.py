"""
ProductionPlaceholderRegistry
==============================
Centralized audit engine for every unresolved ``PLACEHOLDER`` value in the
AI Resource Profile configuration.

This module is the single source of truth for what production values have
not yet been calibrated.  It is consumed by:

  - The Phase 8 BI engine to generate the final Production AI Configuration.
  - The Admin Panel ``/admin/ai/placeholders`` endpoint (Phase 7).
  - CI checks that warn when a profile version is promoted to
    ``PRODUCTION_READY`` without all values being resolved.

Usage::

    from app.ai.registry.placeholder_registry import PlaceholderRegistry
    report = PlaceholderRegistry.audit()
    PlaceholderRegistry.log_summary()
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Dict, List

from .resource_profiles import PLACEHOLDER, PRODUCTION_READY, ResourceProfileRegistry

logger = logging.getLogger(__name__)


@dataclass
class AgentPlaceholderReport:
    agent_name: str
    profile_version: str
    placeholder_fields: List[str] = field(default_factory=list)
    placeholder_count: int = 0
    production_ready_count: int = 0

    @property
    def is_fully_resolved(self) -> bool:
        return self.placeholder_count == 0


@dataclass
class PlaceholderAuditReport:
    total_agents: int
    total_placeholder_values: int
    total_production_ready_values: int
    fully_resolved_agents: List[str]
    unresolved_agents: List[str]
    agent_reports: Dict[str, AgentPlaceholderReport]

    @property
    def platform_ready_for_production(self) -> bool:
        """True only when every profile has zero PLACEHOLDER values."""
        return self.total_placeholder_values == 0

    def as_dict(self) -> dict:
        return {
            "total_agents": self.total_agents,
            "total_placeholder_values": self.total_placeholder_values,
            "total_production_ready_values": self.total_production_ready_values,
            "platform_ready_for_production": self.platform_ready_for_production,
            "fully_resolved_agents": self.fully_resolved_agents,
            "unresolved_agents": self.unresolved_agents,
            "agent_details": {
                name: {
                    "profile_version": r.profile_version,
                    "placeholder_count": r.placeholder_count,
                    "placeholder_fields": r.placeholder_fields,
                }
                for name, r in self.agent_reports.items()
            },
        }


class PlaceholderRegistry:
    """
    Static audit utility.  Call ``PlaceholderRegistry.audit()`` to get a
    full picture of what remains PLACEHOLDER across all registered agents.
    """

    @classmethod
    def audit(cls) -> PlaceholderAuditReport:
        """Scan all loaded profiles and return a full audit report."""
        profiles = ResourceProfileRegistry.all_profiles()
        agent_reports: Dict[str, AgentPlaceholderReport] = {}
        total_placeholders = 0
        total_production_ready = 0
        fully_resolved: List[str] = []
        unresolved: List[str] = []

        for agent_name, profile in profiles.items():
            ph_fields = profile.placeholder_fields()
            ph_count = len(ph_fields)
            # Count PRODUCTION_READY by scanning the flat dict representation
            all_values = cls._collect_all_configured_values(profile)
            pr_count = sum(1 for v in all_values if not v.is_placeholder)

            report = AgentPlaceholderReport(
                agent_name=agent_name,
                profile_version=profile.version,
                placeholder_fields=ph_fields,
                placeholder_count=ph_count,
                production_ready_count=pr_count,
            )
            agent_reports[agent_name] = report
            total_placeholders += ph_count
            total_production_ready += pr_count

            if report.is_fully_resolved:
                fully_resolved.append(agent_name)
            else:
                unresolved.append(agent_name)

        return PlaceholderAuditReport(
            total_agents=len(profiles),
            total_placeholder_values=total_placeholders,
            total_production_ready_values=total_production_ready,
            fully_resolved_agents=fully_resolved,
            unresolved_agents=unresolved,
            agent_reports=agent_reports,
        )

    @classmethod
    def log_summary(cls) -> None:
        """Log a human-readable summary of the audit to the application logger."""
        report = cls.audit()
        logger.info(
            "[PlaceholderRegistry] Audit complete — %d agents, %d PLACEHOLDER values, "
            "%d PRODUCTION_READY values. Platform production-ready: %s",
            report.total_agents,
            report.total_placeholder_values,
            report.total_production_ready_values,
            report.platform_ready_for_production,
        )
        for agent_name, ar in report.agent_reports.items():
            if not ar.is_fully_resolved:
                logger.info(
                    "[PlaceholderRegistry]   %s (v%s): %d PLACEHOLDER fields — "
                    "awaiting Phase 8 telemetry calibration",
                    agent_name,
                    ar.profile_version,
                    ar.placeholder_count,
                )

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _collect_all_configured_values(obj):
        from .resource_profiles import ConfiguredValue
        results = []
        if isinstance(obj, ConfiguredValue):
            results.append(obj)
        elif hasattr(obj, "__dict__"):
            for v in obj.__dict__.values():
                results.extend(PlaceholderRegistry._collect_all_configured_values(v))
        return results
