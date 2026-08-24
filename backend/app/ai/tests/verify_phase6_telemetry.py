import asyncio
import uuid
import logging
from datetime import datetime, timezone
from sqlalchemy import select

from app.database import engine, AsyncSessionLocal
from app.models import Base, ExecutionTelemetry, OptimizationHistory, LearningHistory
from app.ai.budget_events import ExecutionCompletedEvent, publish_completed_sync as publish_budget
from app.ai.wallet_events import make_quota_deducted_event, publish_sync as publish_wallet
from app.billing.events import BillingEvent, publish as publish_billing

from app.ai.telemetry.pipeline import TelemetryIntelligencePipeline
from app.ai.telemetry.learning_engine import AILearningEngine
from app.ai.telemetry.optimization_framework import OptimizationFramework

# Configure logging for the test
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Phase6_Test")

async def setup():
    logger.info("Setting up database schema...")
    from sqlalchemy import text
    from app.models import User
    async with engine.begin() as conn:
        await conn.execute(text("DROP SCHEMA public CASCADE;"))
        await conn.execute(text("CREATE SCHEMA public;"))
        await conn.run_sync(Base.metadata.create_all)
        
    # Create a dummy user
    global DUMMY_USER_ID
    DUMMY_USER_ID = uuid.uuid4()
    async with AsyncSessionLocal() as session:
        user = User(id=DUMMY_USER_ID, name="Test User", email="test@example.com", password="hash", role="APPLICANT")
        session.add(user)
        await session.commit()

async def test_telemetry_pipeline():
    # 1. Initialize Pipeline
    await TelemetryIntelligencePipeline.start()
    
    # 2. Simulate AI Executions (High latency, High token usage)
    contract_id = uuid.uuid4()
    user_id = DUMMY_USER_ID
    
    event = ExecutionCompletedEvent(
        contract_id=str(contract_id),
        user_id=str(user_id),
        agent_name="career_agent",
        provider="mock_provider",
        model="mock_model",
        estimated_cost_usd=0.01,
        actual_cost_usd=0.05,
        estimated_tokens=1000,
        actual_tokens=5000,
        latency_ms=8000,
        success=True,
        fallback_used=False,
        cache_hit=False,
        context_features={"resume_length": "long"}
    )
    
    logger.info("--- Test 1: Emitting Telemetry Events ---")
    publish_budget(event)
    
    # Emit some dummy wallet/billing events just to prove they don't crash
    publish_wallet(make_quota_deducted_event(user_id, "career_agent", 1, 9))
    await publish_billing(BillingEvent("subscription.created", str(user_id), metadata={"plan": "free"}))
    
    # Give the pipeline a moment to process the async queue
    await asyncio.sleep(1)
    
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(ExecutionTelemetry))
        telemetry = result.scalars().all()
        assert len(telemetry) == 1
        logger.info(f"1a. ExecutionTelemetry recorded successfully! Tokens: {telemetry[0].actual_tokens}, Latency: {telemetry[0].latency_ms}ms")
        
    logger.info("\n--- Test 2: AI Learning Engine & Optimization Framework ---")
    # 3. Evaluate Agent Health
    learning_history = await AILearningEngine.evaluate_agent("career_agent", window_minutes=60)
    assert learning_history is not None
    assert learning_history.token_efficiency_ratio == 5.0
    logger.info(f"2a. Learning Engine computed Token Efficiency Ratio: {learning_history.token_efficiency_ratio}")
    
    # 4. Generate Optimizations
    await OptimizationFramework.analyze(learning_history)
    
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(OptimizationHistory))
        recommendations = result.scalars().all()
        
        # We expect a TOKEN_REDUCTION, LATENCY_IMPROVEMENT, and CACHE_TUNING recommendation
        # based on our configured thresholds being PLACEHOLDER (or defaulting).
        assert len(recommendations) >= 1
        logger.info(f"2b. Optimization Framework generated {len(recommendations)} recommendations:")
        for rec in recommendations:
            logger.info(f"   -> [{rec.recommendation_type}] Confidence: {rec.confidence_score:.2f} | Status: {rec.status} | Details: {rec.details['reason']}")
            assert rec.status == "ADVISORY" # Strict adherence to Phase 6 rules

    logger.info("\nAll Phase 6 Validations Passed!")

async def main():
    await setup()
    await test_telemetry_pipeline()

if __name__ == "__main__":
    asyncio.run(main())
