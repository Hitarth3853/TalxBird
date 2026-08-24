import json
import os
import logging
from typing import Optional
from app.ai.registry.resource_profiles import ConfiguredValue

logger = logging.getLogger(__name__)

class GovernanceRules:
    def __init__(self):
        self.max_spend_per_day_usd_default = ConfiguredValue(value="PLACEHOLDER")
        self.require_approval_over_usd_default = ConfiguredValue(value="PLACEHOLDER")
        self.max_tokens_per_day_default = ConfiguredValue(value="PLACEHOLDER")
        self.default_allowed_providers = ConfiguredValue(value="PLACEHOLDER")
        self.default_banned_models = ConfiguredValue(value="PLACEHOLDER")
        self.enforce_data_residency = ConfiguredValue(value="PLACEHOLDER")
        
        self.allow_department_fallback = ConfiguredValue(value="PLACEHOLDER")
        self.allow_organization_fallback = ConfiguredValue(value="PLACEHOLDER")
        self.emergency_budget_max_usd = ConfiguredValue(value="PLACEHOLDER")

class GovernanceRegistry:
    _instance = None
    _rules = GovernanceRules()

    @classmethod
    def load_registry(cls, filepath: str = "config/governance_policies.json") -> None:
        if not os.path.exists(filepath):
            logger.warning(f"[GovernanceRegistry] Config file {filepath} not found. Using defaults.")
            return

        try:
            with open(filepath, 'r') as f:
                data = json.load(f)
            
            ent_rules = data.get("enterprise_governance_rules", {})
            wallet_rules = data.get("wallet_resolution_rules", {})

            cls._rules.max_spend_per_day_usd_default.value = ent_rules.get("max_spend_per_day_usd_default", "PLACEHOLDER")
            cls._rules.require_approval_over_usd_default.value = ent_rules.get("require_approval_over_usd_default", "PLACEHOLDER")
            cls._rules.max_tokens_per_day_default.value = ent_rules.get("max_tokens_per_day_default", "PLACEHOLDER")
            cls._rules.default_allowed_providers.value = ent_rules.get("default_allowed_providers", "PLACEHOLDER")
            cls._rules.default_banned_models.value = ent_rules.get("default_banned_models", "PLACEHOLDER")
            cls._rules.enforce_data_residency.value = ent_rules.get("enforce_data_residency", "PLACEHOLDER")
            
            cls._rules.allow_department_fallback.value = wallet_rules.get("allow_department_fallback", "PLACEHOLDER")
            cls._rules.allow_organization_fallback.value = wallet_rules.get("allow_organization_fallback", "PLACEHOLDER")
            cls._rules.emergency_budget_max_usd.value = wallet_rules.get("emergency_budget_max_usd", "PLACEHOLDER")

            logger.info(f"[GovernanceRegistry] Successfully loaded governance policies from {filepath}")
        except Exception as e:
            logger.error(f"[GovernanceRegistry] Failed to parse {filepath}: {e}")

    @classmethod
    def get_rules(cls) -> GovernanceRules:
        return cls._rules
