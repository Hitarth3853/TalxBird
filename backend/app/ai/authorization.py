import json
import logging
from typing import Optional

logger = logging.getLogger(__name__)

class AIAuthorization:
    @staticmethod
    def authorize_agent(user_plan: str, agent_name: str) -> None:
        """
        Authorize access to an AI agent based on user's subscription plan.
        Raises PermissionError if unauthorized.
        """
        from app.ai.registry.resource_profiles import ResourceProfileRegistry
        profile = ResourceProfileRegistry.get(agent_name)
        if not profile:
            return  # Allow if no profile is defined
            
        required_tier = profile.permissions.minimum_subscription_tier.resolve(fallback="free")
        if not required_tier or required_tier == "free":
            return
            
        tier_hierarchy = {"free": 0, "pro": 1, "enterprise": 2}
        
        user_tier_val = tier_hierarchy.get(user_plan.lower(), 0)
        req_tier_val = tier_hierarchy.get(required_tier.lower(), 0)
        
        if user_tier_val < req_tier_val:
            from app.ai.recommendation_engine import AICreditRecommendationEngine
            from app.ai.budget_engine import DecisionCode
            
            # Generate upgrade recommendation
            rec = AICreditRecommendationEngine.generate_recommendation(
                decision_code=DecisionCode.REJECT_SUBSCRIPTION,
                agent_name=agent_name,
                user_id=None,
                organization_id=None,
                profile=profile,
                estimated_cost_usd=0.0,
                wallet_balance=0.0
            )
            
            error_details = {
                "current_subscription": user_plan,
                "required_subscription": required_tier,
                "requested_agent": agent_name,
                "upgrade_recommendation": rec.as_dict()
            }
            raise PermissionError(json.dumps(error_details))
