import logging
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import AsyncSessionLocal
from app.models import LearningHistory, OptimizationHistory

logger = logging.getLogger(__name__)

class RecommendationEngine:
    """
    Phase 6: Generates advisory records (OptimizationHistory) outlining
    opportunities for improvement based on telemetry evaluations.
    """
    
    @classmethod
    async def publish_recommendation(
        cls, 
        agent_name: str, 
        rec_type: str, 
        confidence: float, 
        details: dict,
        expected_savings: Optional[float] = None,
        expected_latency: Optional[int] = None
    ) -> OptimizationHistory:
        """
        Creates an immutable, ADVISORY recommendation.
        Never automatically modifies production settings.
        """
        logger.info(f"[RecommendationEngine] Publishing {rec_type} for {agent_name} (Confidence: {confidence:.2f})")
        
        async with AsyncSessionLocal() as session:
            rec = OptimizationHistory(
                agent_name=agent_name,
                recommendation_type=rec_type,
                confidence_score=confidence,
                expected_savings_usd=expected_savings,
                expected_latency_improvement_ms=expected_latency,
                details=details,
                status="ADVISORY" # Strict adherence to Phase 6 requirements
            )
            
            session.add(rec)
            await session.commit()
            await session.refresh(rec)
            
            return rec
