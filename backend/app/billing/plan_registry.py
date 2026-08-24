"""
Commercial Plan Registry
========================
Loads plan definitions from config/commercial_plans.json.
Uses ConfiguredValue to support Phase 5 PLACEHOLDER values for pricing and allocations.
"""
from __future__ import annotations

import json
import logging
import os
from dataclasses import dataclass
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)

from app.ai.registry.resource_profiles import ConfiguredValue

@dataclass
class CommercialPlan:
    plan_id: str
    display_name: str
    is_public: bool
    billing_interval: str
    
    amount_cents: ConfiguredValue
    currency: str
    
    base_ai_credits: ConfiguredValue
    max_jobs: ConfiguredValue
    max_resume_matches: ConfiguredValue
    
    entitlements: Dict[str, bool]
    
    seat_based: bool
    custom_models: bool

    def has_entitlement(self, feature_name: str) -> bool:
        return self.entitlements.get(feature_name, False)


class CommercialPlanRegistry:
    _plans: Dict[str, CommercialPlan] = {}
    _loaded: bool = False

    @classmethod
    def load(cls, force: bool = False) -> None:
        if cls._loaded and not force:
            return

        config_path = os.path.join(
            os.path.dirname(__file__), '..', '..', '..', 'config', 'commercial_plans.json'
        )
        config_path = os.path.abspath(config_path)

        if not os.path.exists(config_path):
            logger.warning("[PlanRegistry] commercial_plans.json not found at %s. No plans loaded.", config_path)
            cls._plans = {}
            cls._loaded = True
            return

        with open(config_path, 'r', encoding='utf-8') as f:
            data = json.load(f)

        plans_data = data.get("plans", {})
        loaded_plans = {}

        for pid, pdata in plans_data.items():
            pricing = pdata.get("pricing", {})
            allocs = pdata.get("allocations", {})
            entitle = pdata.get("entitlements", {})
            enterprise = pdata.get("enterprise_features", {})
            
            plan = CommercialPlan(
                plan_id=pdata.get("plan_id", pid),
                display_name=pdata.get("display_name", pid),
                is_public=pdata.get("is_public", False),
                billing_interval=pdata.get("billing_interval", "monthly"),
                amount_cents=ConfiguredValue.from_dict(pricing.get("amount_cents", {})),
                currency=pricing.get("currency", "usd"),
                base_ai_credits=ConfiguredValue.from_dict(allocs.get("base_ai_credits", {})),
                max_jobs=ConfiguredValue.from_dict(allocs.get("max_jobs", {})),
                max_resume_matches=ConfiguredValue.from_dict(allocs.get("max_resume_matches", {})),
                entitlements=entitle,
                seat_based=enterprise.get("seat_based", False),
                custom_models=enterprise.get("custom_models", False)
            )
            loaded_plans[pid] = plan

        cls._plans = loaded_plans
        cls._loaded = True
        logger.info("[PlanRegistry] Loaded %d commercial plans.", len(cls._plans))

    @classmethod
    def get(cls, plan_id: str) -> Optional[CommercialPlan]:
        if not cls._loaded:
            cls.load()
        return cls._plans.get(plan_id)

    @classmethod
    def all_plans(cls) -> Dict[str, CommercialPlan]:
        if not cls._loaded:
            cls.load()
        return cls._plans
