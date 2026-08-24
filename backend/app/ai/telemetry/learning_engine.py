import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List

from sqlalchemy import select, func, and_, cast, Integer
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal
from app.models import ExecutionTelemetry, LearningHistory
from app.ai.registry.optimization_registry import OptimizationRegistry

logger = logging.getLogger(__name__)

class AILearningEngine:
    """
    Phase 6: Consumes telemetry from ExecutionTelemetry to evaluate execution efficiency.
    Calculates efficiency scores without modifying production logic.
    """

    @classmethod
    async def evaluate_agent(cls, agent_name: str, window_minutes: int) -> LearningHistory:
        """
        Evaluate the telemetry for a specific agent over a time window and compute
        efficiency scores, token usage ratios, and cache hit metrics.
        """
        logger.info(f"[AILearningEngine] Evaluating '{agent_name}' over past {window_minutes} minutes.")
        
        window_end = datetime.now(timezone.utc)
        window_start = window_end - timedelta(minutes=window_minutes)
        
        async with AsyncSessionLocal() as session:
            # Aggregate metrics
            stmt = select(
                func.count(ExecutionTelemetry.id).label('exec_count'),
                func.avg(ExecutionTelemetry.latency_ms).label('avg_latency'),
                func.sum(cast(ExecutionTelemetry.cache_hit, Integer)).label('cache_hits'),
                func.sum(ExecutionTelemetry.estimated_tokens).label('total_est_tokens'),
                func.sum(ExecutionTelemetry.actual_tokens).label('total_act_tokens'),
                func.sum(cast(ExecutionTelemetry.success, Integer)).label('successes')
            ).where(
                and_(
                    ExecutionTelemetry.agent_name == agent_name,
                    ExecutionTelemetry.timestamp >= window_start,
                    ExecutionTelemetry.timestamp <= window_end
                )
            )
            
            result = await session.execute(stmt)
            row = result.fetchone()
            
            if not row or row.exec_count == 0:
                logger.info(f"[AILearningEngine] No telemetry found for '{agent_name}'.")
                return None
                
            exec_count = row.exec_count
            avg_latency = float(row.avg_latency) if row.avg_latency else 0.0
            
            # Cache Hit Ratio
            cache_hits = row.cache_hits or 0
            cache_hit_ratio = cache_hits / exec_count if exec_count > 0 else 0.0
            
            # Token Efficiency Ratio (Actual / Estimated)
            # A ratio < 1.0 means we used fewer tokens than expected (Good!)
            # A ratio > 1.0 means we used more tokens than expected (Bad!)
            total_est_tokens = row.total_est_tokens or 0
            total_act_tokens = row.total_act_tokens or 0
            token_efficiency_ratio = (total_act_tokens / total_est_tokens) if total_est_tokens > 0 else 1.0
            
            # Reliability Score (Success / Total)
            successes = row.successes or 0
            reliability_score = successes / exec_count if exec_count > 0 else 1.0
            
            # Calculate composite efficiency score (0.0 to 1.0)
            # This is a placeholder formula until Phase 8.
            # E.g., if we use 80% of tokens (0.8 ratio), efficiency could be high.
            # We'll just use a basic inverse of the token ratio clamped to [0,1].
            efficiency_score = max(0.0, min(1.0, 2.0 - token_efficiency_ratio))
            
            history = LearningHistory(
                agent_name=agent_name,
                window_start=window_start,
                window_end=window_end,
                execution_count=exec_count,
                avg_latency_ms=avg_latency,
                cache_hit_ratio=cache_hit_ratio,
                token_efficiency_ratio=token_efficiency_ratio,
                efficiency_score=efficiency_score,
                reliability_score=reliability_score
            )
            
            session.add(history)
            await session.commit()
            await session.refresh(history)
            
            logger.info(f"[AILearningEngine] {agent_name} evaluated. Efficiency: {efficiency_score:.2f}")
            return history
