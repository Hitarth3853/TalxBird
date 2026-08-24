import uuid
import logging
from ..database import AsyncSessionLocal
from ..models import LedgerTransaction

logger = logging.getLogger(__name__)

class CostManager:
    """Tracks AI spending by user, feature, and subscription."""
    
    # Rough cost estimations per 1k tokens (in USD)
    PRICING = {
        'openai': {
            'gpt-4o-mini': {'input': 0.00015, 'output': 0.0006},
            'gpt-4o': {'input': 0.005, 'output': 0.015}
        },
        'anthropic': {
            'claude-3-5-sonnet': {'input': 0.003, 'output': 0.015}
        },
        'gemini': {
            'gemini-1.5-flash': {'input': 0.000075, 'output': 0.0003}
        }
    }

    @staticmethod
    def _calculate_cost(provider: str, model: str, input_tokens: int, output_tokens: int) -> float:
        provider_rates = CostManager.PRICING.get(provider, {})
        # Default to a generic expensive fallback rate if model unknown
        rates = provider_rates.get(model, {'input': 0.005, 'output': 0.015})
        
        cost = (input_tokens / 1000.0) * rates['input'] + (output_tokens / 1000.0) * rates['output']
        return cost

    @staticmethod
    async def track_cost(
        user_id: str,
        feature: str,
        provider: str,
        model: str,
        input_tokens: int,
        output_tokens: int,
        estimated_provider: str | None = None,
        estimated_model: str | None = None,
        estimated_tokens: int | None = None,
        estimated_cost: float | None = None,
    ):
        try:
            cost_usd = CostManager._calculate_cost(provider, model, input_tokens, output_tokens)
            
            # Map USD to internal credits. e.g. 100 credits = $1.00 USD -> 1 credit = $0.01
            credits_consumed = cost_usd * 100

            async with AsyncSessionLocal() as session:
                async with session.begin():
                    uid = None
                    if user_id and user_id != "system":
                        try:
                            uid = uuid.UUID(user_id)
                        except ValueError:
                            uid = None
                    
                    # Phase 1 Shadow Accounting: use 'shadow_usage' instead of 'deduction'.
                    # No wallet balance is actually modified. Records are observational only.
                    tx = LedgerTransaction(
                        user_id=uid,
                        transaction_type="shadow_usage" if uid else "system_overhead",
                        amount=-credits_consumed,
                        feature_name=feature,
                        provider=provider,
                        model=model,
                        input_tokens=input_tokens,
                        output_tokens=output_tokens,
                        cost_usd=cost_usd,
                        estimated_provider=estimated_provider,
                        estimated_model=estimated_model,
                        estimated_tokens=estimated_tokens,
                        estimated_cost=estimated_cost,
                    )
                    session.add(tx)
        except Exception as e:
            logger.error(f"Failed to track AI cost: {e}")
