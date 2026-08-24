import logging
from typing import Dict, Any, Optional, Tuple
from sqlalchemy import select
from app.models import AIModelRegistry

logger = logging.getLogger(__name__)

class PolicyDrivenModelRouter:
    """Route AI requests dynamically based on budget, capabilities, and health."""
    
    @staticmethod
    async def get_best_model(
        db, 
        max_cost_per_1k_in: float = 0.05, 
        max_cost_per_1k_out: float = 0.15, 
        requires_structured_json: bool = True,
        # Refactored dynamic routing parameters
        agent_name: Optional[str] = None,
        preferred_provider: Optional[str] = None,
        preferred_model: Optional[str] = None,
        fallback_provider: Optional[str] = None,
        fallback_model: Optional[str] = None,
        wallet_balance: float = float("inf"),
        estimated_cost: float = 0.0
    ) -> Tuple[str, str, bool, str]:
        """
        Routes AI requests based on preferred/fallback registry definitions and active policies.
        Returns:
            (actual_provider, actual_model, fallback_occurred, override_reason)
        """
        fallback_occurred = False
        override_reason = "normal execution"

        # 1. Backward compatibility fallback:
        # If preferred provider and model are not passed, query DB model registry
        if not preferred_provider or not preferred_model:
            try:
                query = select(AIModelRegistry).where(
                    AIModelRegistry.is_active == True,
                    AIModelRegistry.health_status == "HEALTHY",
                    AIModelRegistry.cost_per_1k_in <= max_cost_per_1k_in,
                    AIModelRegistry.cost_per_1k_out <= max_cost_per_1k_out
                )
                if requires_structured_json:
                    query = query.where(AIModelRegistry.supports_structured_json == True)
                query = query.order_by(AIModelRegistry.cost_per_1k_in.desc())
                result = await db.execute(query)
                model_record = result.scalars().first()
                if model_record:
                    return model_record.provider, model_record.model_id, False, "legacy routing"
            except Exception as e:
                logger.error(f"Legacy routing failed: {e}")
            return "openai", "gpt-4o-mini", False, "legacy absolute fallback"

        # 2. Check Database Model Registry Health for preferred model
        try:
            count_result = await db.execute(select(AIModelRegistry))
            all_records = count_result.scalars().all()
            
            if not all_records:
                # Table is empty, registry is not seeded yet. Treat model as healthy and active.
                logger.info(f"AIModelRegistry is empty. Routing to preferred registry settings: {preferred_provider}/{preferred_model}")
            else:
                # Find matching record
                pref_record = next((r for r in all_records if r.model_id == preferred_model and r.provider == preferred_provider), None)
                if not pref_record:
                    # Model not found in registry (unavailable model)
                    fallback_occurred = True
                    override_reason = f"Model {preferred_model} under {preferred_provider} is not registered."
                elif not pref_record.is_active:
                    # Model is inactive
                    fallback_occurred = True
                    override_reason = f"Model {preferred_model} is marked inactive in registry."
                elif pref_record.health_status != "HEALTHY":
                    # Model is unhealthy
                    fallback_occurred = True
                    override_reason = f"Model {preferred_model} health is {pref_record.health_status}."
        except Exception as e:
            logger.error(f"Health check lookup failed: {e}. Defaulting to healthy.")

        # 3. Check Budget Constraints
        if not fallback_occurred and estimated_cost > wallet_balance:
            fallback_occurred = True
            override_reason = f"Estimated cost (${estimated_cost:.4f}) exceeds wallet balance (${wallet_balance:.4f})."

        # 4. Fallback execution
        if fallback_occurred:
            actual_provider = fallback_provider or "openai"
            actual_model = fallback_model or "gpt-4o-mini"
            logger.warning(
                f"[PolicyDrivenModelRouter] Pre-execution override triggered! "
                f"Original: {preferred_provider}/{preferred_model} | Fallback: {actual_provider}/{actual_model} | "
                f"Reason: {override_reason}"
            )
            return actual_provider, actual_model, True, override_reason

        return preferred_provider, preferred_model, False, override_reason

# Backward compatibility alias
ModelRouter = PolicyDrivenModelRouter

