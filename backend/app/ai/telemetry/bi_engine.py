import logging
import uuid
from typing import Dict, Any, Optional
from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import ProfitabilitySnapshot, LedgerTransaction, ExecutionTelemetry
from app.ai.registry.bi_registry import BIRegistry
from app.ai.registry.resource_profiles import ResourceProfileRegistry

logger = logging.getLogger(__name__)

class BIEngine:
    """
    Phase 8: Profit Analytics Engine
    Aggregates telemetry and ledger transactions to calculate the true operational cost and gross margin.
    """

    @classmethod
    async def calculate_feature_margin(cls, session: AsyncSession, feature_name: str, days: int = 30) -> Dict[str, Any]:
        """Calculates profitability metrics for a specific feature/agent over the last N days."""
        now = datetime.now(timezone.utc)
        window_start = now - timedelta(days=days)
        
        # 1. Calculate Billed Revenue (Total credits consumed * cost per credit placeholder)
        res = await session.execute(
            select(func.sum(LedgerTransaction.amount))
            .where(
                LedgerTransaction.feature_name == feature_name,
                LedgerTransaction.transaction_type == 'SETTLE',
                LedgerTransaction.timestamp >= window_start
            )
        )
        total_credits = res.scalar() or 0.0
        # In a real system, credits convert to USD. MVP: 1 credit = $1
        total_revenue_usd = abs(total_credits)

        # 2. Calculate Actual Provider Costs (From Telemetry)
        # Note: Cost is computed using resource profiles. We sum tokens here.
        res_tele = await session.execute(
            select(
                func.sum(ExecutionTelemetry.estimated_tokens).label('total_tokens'),
                func.count().label('total_executions')
            )
            .where(
                ExecutionTelemetry.agent_name == feature_name,
                ExecutionTelemetry.timestamp >= window_start
            )
        )
        tele_row = res_tele.one()
        total_tokens = tele_row.total_tokens or 0
        total_executions = tele_row.total_executions or 0

        # Fetch pricing placeholders
        profile = ResourceProfileRegistry.get(feature_name)
        provider_cost = 0.0
        infrastructure_cost = 0.0
        
        if profile and not profile.limits.max_execution_cost_usd.is_placeholder:
            provider_cost = profile.limits.max_execution_cost_usd.value * total_executions
        
        bi_rules = BIRegistry.get_rules()
        if not bi_rules.infrastructure_overhead_usd_per_1k_tokens.is_placeholder:
            infrastructure_cost = (total_tokens / 1000.0) * float(bi_rules.infrastructure_overhead_usd_per_1k_tokens.value)
            
        gross_margin_usd = total_revenue_usd - (provider_cost + infrastructure_cost)
        
        return {
            "feature_name": feature_name,
            "total_executions": total_executions,
            "total_revenue_usd": total_revenue_usd,
            "provider_cost_usd": provider_cost,
            "infrastructure_cost_usd": infrastructure_cost,
            "gross_margin_usd": gross_margin_usd,
            "window_start": window_start,
            "window_end": now
        }
        
    @classmethod
    async def snapshot_profitability(cls, session: AsyncSession, feature_name: str, org_id: Optional[uuid.UUID] = None):
        """Creates a ProfitabilitySnapshot record."""
        metrics = await cls.calculate_feature_margin(session, feature_name, days=1) # Daily snapshot
        
        snapshot = ProfitabilitySnapshot(
            organization_id=org_id,
            agent_name=feature_name,
            total_revenue_usd=metrics["total_revenue_usd"],
            provider_cost_usd=metrics["provider_cost_usd"],
            infrastructure_cost_usd=metrics["infrastructure_cost_usd"],
            gross_margin_usd=metrics["gross_margin_usd"],
            total_executions=metrics["total_executions"],
            window_start=metrics["window_start"],
            window_end=metrics["window_end"]
        )
        session.add(snapshot)
        await session.flush()
        return snapshot
