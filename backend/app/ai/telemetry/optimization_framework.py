import logging
from app.models import LearningHistory
from app.ai.registry.optimization_registry import OptimizationRegistry
from app.ai.telemetry.recommendation_engine import RecommendationEngine

logger = logging.getLogger(__name__)

class OptimizationFramework:
    """
    Phase 6: Analyzes metrics against configurable thresholds and generates advisory
    optimization recommendations via the RecommendationEngine.
    """

    @classmethod
    async def analyze(cls, history: LearningHistory) -> None:
        """
        Analyze a completed learning cycle and generate recommendations if rules are breached.
        """
        rules = OptimizationRegistry.get_rules()
        if not rules:
            logger.warning("[OptimizationFramework] Optimization rules not loaded.")
            return

        logger.info(f"[OptimizationFramework] Analyzing history for {history.agent_name}")
        
        # 1. Token Efficiency Check
        token_ratio_val = rules.efficiency_scoring.token_efficiency_target_ratio.value
        target_token_ratio = 1.0 if token_ratio_val == "PLACEHOLDER" else float(token_ratio_val or 1.0)
        
        if history.token_efficiency_ratio > target_token_ratio:
            # We are using more tokens than the target ratio (e.g., Target=1.0, Actual=1.5 means 50% over budget)
            confidence = min(0.9, (history.token_efficiency_ratio - target_token_ratio) / 2.0)
            
            await RecommendationEngine.publish_recommendation(
                agent_name=history.agent_name,
                rec_type="TOKEN_REDUCTION",
                confidence=confidence,
                details={
                    "reason": "Token usage consistently exceeds estimated allocations.",
                    "actual_ratio": history.token_efficiency_ratio,
                    "target_ratio": target_token_ratio,
                    "executions_analyzed": history.execution_count
                }
            )

        # 2. Latency Optimization Check
        latency_val = rules.efficiency_scoring.latency_target_ms.value
        target_latency = 2000 if latency_val == "PLACEHOLDER" else int(latency_val or 2000)
        
        if history.avg_latency_ms and history.avg_latency_ms > target_latency:
            confidence = min(0.9, (history.avg_latency_ms - target_latency) / target_latency)
            
            await RecommendationEngine.publish_recommendation(
                agent_name=history.agent_name,
                rec_type="LATENCY_IMPROVEMENT",
                confidence=confidence,
                details={
                    "reason": "Average latency exceeds configured SLA.",
                    "actual_latency": history.avg_latency_ms,
                    "target_latency": target_latency
                }
            )

        # 3. Cache Optimization Check
        cache_hit_val = rules.efficiency_scoring.cache_hit_ratio_target.value
        target_cache_hit = 0.4 if cache_hit_val == "PLACEHOLDER" else float(cache_hit_val or 0.4)
        
        if history.cache_hit_ratio is not None and history.cache_hit_ratio < target_cache_hit:
            # E.g. target=0.4, actual=0.1
            confidence = (target_cache_hit - history.cache_hit_ratio) / target_cache_hit
            
            await RecommendationEngine.publish_recommendation(
                agent_name=history.agent_name,
                rec_type="CACHE_TUNING",
                confidence=confidence,
                details={
                    "reason": "Cache hit ratio is lower than expected.",
                    "actual_ratio": history.cache_hit_ratio,
                    "target_ratio": target_cache_hit
                }
            )
            
        logger.info(f"[OptimizationFramework] Analysis complete for {history.agent_name}")
