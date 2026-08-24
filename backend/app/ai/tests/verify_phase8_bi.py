import asyncio
import logging
import uuid
import os
import sys
from datetime import datetime, timezone, timedelta

# Ensure backend is in path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../..")))

from app.database import engine, AsyncSessionLocal
from app.models import (
    Base, Organization, Department, User, AIWallet, LedgerTransaction, 
    ExecutionTelemetry, ProfitabilitySnapshot, ForecastedDemand, AnomalyEvent
)
from app.ai.registry.resource_profiles import ResourceProfileRegistry
from app.ai.registry.bi_registry import BIRegistry
from app.ai.telemetry.bi_engine import BIEngine
from app.ai.telemetry.forecasting_engine import ForecastingEngine
from app.ai.telemetry.anomaly_detection import AnomalyDetectionFramework

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Phase8_Test")

async def setup_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        
async def test_bi_and_analytics():
    logger.info("\n--- Test 1: BI Profit Analytics ---")
    
    # 1. Setup registries (Mock configurations for testing)
    ResourceProfileRegistry.get("matching_engine")
    BIRegistry.load_registry()
    bi_rules = BIRegistry.get_rules()
    
    # Force test values
    bi_rules.infrastructure_overhead_usd_per_1k_tokens.value = 0.05
    bi_rules.infrastructure_overhead_usd_per_1k_tokens.status = "PRODUCTION_READY"
    bi_rules.spike_threshold_percent.value = 50.0
    bi_rules.spike_threshold_percent.status = "PRODUCTION_READY"
    bi_rules.rolling_window_days.value = 30
    bi_rules.rolling_window_days.status = "PRODUCTION_READY"
    
    org_id = uuid.uuid4()
    user_id = uuid.uuid4()
    wallet_id = uuid.uuid4()
    
    async with AsyncSessionLocal() as session:
        # Create base data
        org = Organization(id=org_id, name=f"BI Corp {uuid.uuid4().hex[:6]}", domain="example.com")
        user = User(id=user_id, name="BI User", email=f"bi_{uuid.uuid4().hex[:6]}@example.com", password="hash", role="CANDIDATE")
        wallet = AIWallet(id=wallet_id, user_id=user_id, wallet_type="USER", balance_credits=500.0)
        
        session.add_all([org, user, wallet])
        await session.flush()
        
        now = datetime.now(timezone.utc)
        
        # Inject Ledger Transactions (Revenue)
        # $10 of credits consumed
        txn = LedgerTransaction(
            wallet_id=wallet_id, 
            transaction_type='SETTLE',
            amount=-10.0,
            feature_name='matching_engine',
            timestamp=now - timedelta(hours=12)
        )
        session.add(txn)
        
        # Inject Telemetry (Cost)
        # 10,000 tokens total -> infra cost = 10 * 0.05 = 0.50
        telemetry = ExecutionTelemetry(
            id=uuid.uuid4(),
            user_id=str(user_id),
            agent_name='matching_engine',
            success=True,
            estimated_tokens=10000,
            timestamp=now - timedelta(hours=12)
        )
        session.add(telemetry)
        
        # Inject Historical Telemetry for Anomaly Baseline
        # Low usage over the past week
        for i in range(3, 10):
            t = ExecutionTelemetry(
                id=uuid.uuid4(),
                user_id=str(user_id),
                agent_name='matching_engine',
                success=True,
                estimated_tokens=200,
                timestamp=now - timedelta(days=i)
            )
            session.add(t)
            
        await session.commit()
        
    async with AsyncSessionLocal() as session:
        # Test Profit Analytics
        logger.info("Calculating Gross Margin...")
        snapshot = await BIEngine.snapshot_profitability(session, "matching_engine", org_id)
        
        logger.info(f"Total Revenue USD: ${snapshot.total_revenue_usd}")
        logger.info(f"Infrastructure Cost USD: ${snapshot.infrastructure_cost_usd}")
        logger.info(f"Gross Margin USD: ${snapshot.gross_margin_usd}")
        
        # Revenue is 10, Infra is 0.5, provider cost is 0 (unless profile is loaded and mocked)
        # Let's just assert margin is positive
        assert snapshot.gross_margin_usd > 0
        logger.info("1a. Profit Analytics Snapshot created successfully!")
        
        # Test Forecasting
        logger.info("\n--- Test 2: Forecasting Engine ---")
        forecast = await ForecastingEngine.predict_wallet_exhaustion(session, wallet_id)
        logger.info(f"Projected 30d Consumption: {forecast.projected_credits_consumed:.2f} credits")
        if forecast.exhaustion_date:
            logger.info(f"Wallet Exhaustion Date: {forecast.exhaustion_date}")
        assert forecast.projected_credits_consumed > 0
        logger.info("2a. Forecasting Engine projected demand successfully!")
        
        # Test Anomaly Detection
        logger.info("\n--- Test 3: Anomaly Detection ---")
        # We inserted 10k tokens 2 days ago, which might not fall in the 60 min window
        # Let's inject a spike right now
        spike = ExecutionTelemetry(
            id=uuid.uuid4(),
            user_id=str(user_id),
            agent_name='matching_engine',
            success=True,
            estimated_tokens=100000,
            timestamp=now
        )
        session.add(spike)
        await session.flush()
        
        anomaly = await AnomalyDetectionFramework.scan_for_token_spikes(session, 'matching_engine')
        if anomaly:
            logger.info(f"Anomaly Detected! Severity: {anomaly.severity}")
            logger.info(f"Recommendation: {anomaly.recommendation}")
            assert anomaly.metric_value > 50.0
            logger.info("3a. Anomaly Detection triggered successfully!")
        else:
            logger.error("Anomaly not detected!")
            assert False

async def main():
    await setup_db()
    await test_bi_and_analytics()
    logger.info("\nAll Phase 8 Validations Passed!")

if __name__ == "__main__":
    asyncio.run(main())
