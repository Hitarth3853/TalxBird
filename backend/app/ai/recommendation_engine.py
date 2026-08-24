"""
AI Credit Recommendation Engine — Phase 3
==========================================
Generates intelligent, personalized recommendations when an AI execution
cannot proceed within the available budget.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, asdict
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)

@dataclass
class RecommendationPayload:
    recommendation_type: str  # e.g., CREDIT_PURCHASE, SUBSCRIPTION_UPGRADE, WAIT_FOR_REFRESH, ENTERPRISE_APPROVAL
    short_message: str
    detailed_reasoning: str
    action_required: Dict[str, Any]
    
    def as_dict(self) -> Dict[str, Any]:
        return asdict(self)


class AICreditRecommendationEngine:
    
    @classmethod
    def generate_recommendation(
        cls,
        decision_code: str,
        agent_name: str,
        user_id: Optional[str],
        organization_id: Optional[str],
        profile,
        estimated_cost_usd: float,
        wallet_balance: float,
    ) -> RecommendationPayload:
        """
        Generate a personalized recommendation payload based on the rejection reason.
        """
        # Increment upgrade_recommended telemetry counter
        from app.ai.telemetry.metrics_exporter import RuntimePolicyTelemetry
        RuntimePolicyTelemetry.increment_counter("upgrade_recommended")

        if decision_code == "REJECT_WALLET":
            return cls._recommend_credit_purchase(estimated_cost_usd, wallet_balance, profile)
            
        elif decision_code == "REJECT_QUOTA":
            return cls._recommend_quota_refresh_or_pack(profile)
            
        elif decision_code == "REJECT_SUBSCRIPTION":
            return cls._recommend_subscription_upgrade(profile)
            
        elif decision_code == "REJECT_CONTEXT":
            return cls._recommend_context_reduction()
            
        elif decision_code == "ENTERPRISE_APPROVAL_REQUIRED" or decision_code == "REJECT_GOVERNANCE":
            return cls._recommend_enterprise_approval(profile)
            
        # Fallback generic recommendation
        return RecommendationPayload(
            recommendation_type="UNKNOWN",
            short_message="AI execution rejected.",
            detailed_reasoning="The AI request could not be completed within the current platform constraints.",
            action_required={"type": "contact_support"}
        )
        
    @classmethod
    def _recommend_credit_purchase(cls, estimated_cost: float, wallet_balance: float, profile=None) -> RecommendationPayload:
        shortfall = max(0.0, estimated_cost - wallet_balance)
        
        # Calculate dynamic suggested package name based on shortfall
        if shortfall <= 5.0:
            suggested_package = "standard_topup_5"
        elif shortfall <= 10.0:
            suggested_package = "standard_topup_10"
        elif shortfall <= 25.0:
            suggested_package = "standard_topup_25"
        elif shortfall <= 50.0:
            suggested_package = "standard_topup_50"
        else:
            suggested_package = f"custom_topup_{int(shortfall) + 1}"
            
        upgrade_paths = []
        if profile:
            upgrade_paths = profile.recommendation_policy.upgrade_paths.resolve(fallback=[])
            if not isinstance(upgrade_paths, list):
                upgrade_paths = []
                
        return RecommendationPayload(
            recommendation_type="CREDIT_PURCHASE",
            short_message="Insufficient AI wallet balance.",
            detailed_reasoning=f"This operation requires approximately ${estimated_cost:.4f} but you only have ${wallet_balance:.4f}.",
            action_required={
                "type": "purchase_credits",
                "minimum_usd_required": shortfall,
                "suggested_package": suggested_package,
                "upgrade_paths": upgrade_paths
            }
        )

    @classmethod
    def _recommend_quota_refresh_or_pack(cls, profile) -> RecommendationPayload:
        eligible_packs = profile.recommendation_policy.eligible_for_feature_packs.resolve(fallback=False)
        upgrade_paths = profile.recommendation_policy.upgrade_paths.resolve(fallback=[])
        if not isinstance(upgrade_paths, list):
            upgrade_paths = []
            
        if eligible_packs or "feature_pack" in upgrade_paths:
            return RecommendationPayload(
                recommendation_type="FEATURE_PACK_PURCHASE",
                short_message="Feature quota exhausted.",
                detailed_reasoning=f"You have used all your included quota for {profile.display_name}.",
                action_required={
                    "type": "purchase_feature_pack",
                    "feature": profile.agent_name,
                    "available_upgrade_paths": upgrade_paths
                }
            )
        else:
            return RecommendationPayload(
                recommendation_type="WAIT_FOR_REFRESH",
                short_message="Feature quota exhausted.",
                detailed_reasoning="You have used all your included quota for this feature. It will reset at the start of your next billing cycle.",
                action_required={
                    "type": "wait",
                    "refresh_cycle": "monthly",
                    "available_upgrade_paths": upgrade_paths
                }
            )

    @classmethod
    def _recommend_subscription_upgrade(cls, profile) -> RecommendationPayload:
        upgrade_paths = profile.recommendation_policy.upgrade_paths.resolve(fallback=[])
        if not isinstance(upgrade_paths, list):
            upgrade_paths = []
            
        # Generate upgrade subscription message dynamically based on paths
        if "pro" in upgrade_paths:
            target_tier = "pro"
            msg = "Upgrade to Pro subscription required."
            desc = "This advanced AI feature is available on the Pro subscription plan."
        elif "enterprise" in upgrade_paths:
            target_tier = "enterprise"
            msg = "Enterprise subscription required."
            desc = "This feature is available on our Enterprise plan. Please upgrade or contact sales."
        else:
            min_tier = profile.permissions.minimum_subscription_tier.resolve(fallback="premium")
            target_tier = min_tier
            msg = "Subscription upgrade required."
            desc = f"This advanced AI feature is exclusively available on the {min_tier} plan."
            
        return RecommendationPayload(
            recommendation_type="SUBSCRIPTION_UPGRADE",
            short_message=msg,
            detailed_reasoning=desc,
            action_required={
                "type": "upgrade_subscription",
                "target_tier": target_tier,
                "upgrade_paths": upgrade_paths
            }
        )
        
    @classmethod
    def _recommend_context_reduction(cls) -> RecommendationPayload:
        return RecommendationPayload(
            recommendation_type="CONTEXT_REDUCTION",
            short_message="Input too large.",
            detailed_reasoning="The provided context exceeds the safe processing limits for this agent.",
            action_required={
                "type": "reduce_input"
            }
        )
        
    @classmethod
    def _recommend_enterprise_approval(cls, profile=None) -> RecommendationPayload:
        upgrade_paths = []
        if profile:
            upgrade_paths = profile.recommendation_policy.upgrade_paths.resolve(fallback=[])
            if not isinstance(upgrade_paths, list):
                upgrade_paths = []
                
        return RecommendationPayload(
            recommendation_type="ENTERPRISE_APPROVAL",
            short_message="Enterprise policy restriction.",
            detailed_reasoning="This operation exceeds standard limits and requires approval from your organization admin.",
            action_required={
                "type": "request_approval",
                "target": "organization_admin",
                "upgrade_paths": upgrade_paths
            }
        )
