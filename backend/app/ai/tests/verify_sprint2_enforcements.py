import asyncio
import json
import logging
import sys
import os
import time

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO_ROOT = os.path.abspath(os.path.join(_HERE, "..", "..", "..", ".."))
_BACKEND_ROOT = os.path.join(_REPO_ROOT, "backend")
if _BACKEND_ROOT not in sys.path:
    sys.path.insert(0, _BACKEND_ROOT)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Sprint2Verification")

from app.ai.retry_policy import resolve_retry_count, execute_with_retry
from app.ai.concurrency_limiter import ConcurrencyLimiter
from app.ai.registry.resource_profiles import ResourceProfileRegistry, ConfiguredValue
from app.ai.telemetry.metrics_exporter import RuntimePolicyTelemetry
from app.ai.decision_matrix import DecisionMatrixEngine
from app.ai.budget_engine import DecisionCode
from app.ai.recommendation_engine import AICreditRecommendationEngine
from datetime import datetime, timedelta, timezone

async def run_tests():
    logger.info("========== Sprint 2 Runtime Policy Enforcement Verification ==========")

    # Test 1: Registry-Driven Retry Policy Precedence
    logger.info("\n--- Test 1: Registry-Driven Retry Policy Precedence ---")
    profile = ResourceProfileRegistry.get("recruiter_agent")
    if profile:
        # Mock max_retries
        old_max_retries = profile.retry_policy.max_retries
        old_retries = profile.limits.retries
        
        try:
            # 1. Clear both to test fallback
            profile.retry_policy.max_retries = ConfiguredValue(value="PLACEHOLDER", status="PRODUCTION_READY")
            profile.limits.retries = ConfiguredValue(value="PLACEHOLDER", status="PRODUCTION_READY")
            assert resolve_retry_count("recruiter_agent") == 3, "Fallback default should be 3"
            logger.info("[PASS] Fallback default resolves to 3.")

            # 2. Set limits.retries
            profile.limits.retries = ConfiguredValue(value=5, status="PRODUCTION_READY")
            assert resolve_retry_count("recruiter_agent") == 5, "Should resolve to limits.retries (5)"
            logger.info("[PASS] Resolves to limits.retries correctly.")

            # 3. Set retry_policy.max_retries (should take precedence)
            profile.retry_policy.max_retries = ConfiguredValue(value=7, status="PRODUCTION_READY")
            assert resolve_retry_count("recruiter_agent") == 7, "Should resolve to retry_policy.max_retries (7) over limits.retries"
            logger.info("[PASS] Resolves to retry_policy.max_retries correctly (Precedence 1).")
        finally:
            profile.retry_policy.max_retries = old_max_retries
            profile.limits.retries = old_retries

    # Test 2: Distributed Concurrency Limiter
    logger.info("\n--- Test 2: Distributed Concurrency Limiter ---")
    profile = ResourceProfileRegistry.get("career_coach")
    if profile:
        old_limit = profile.permissions.concurrent_executions_max
        try:
            profile.permissions.concurrent_executions_max = ConfiguredValue(value=2, status="PRODUCTION_READY")
            
            # Acquire slots
            exec1 = await ConcurrencyLimiter.acquire_slot("test_user_1", "career_coach")
            exec2 = await ConcurrencyLimiter.acquire_slot("test_user_1", "career_coach")
            
            logger.info(f"[INFO] Acquired slot 1: {exec1}, slot 2: {exec2}")
            
            # Third acquisition should fail
            try:
                await ConcurrencyLimiter.acquire_slot("test_user_1", "career_coach")
                logger.error("[FAIL] Concurrency limiter allowed third concurrent execution when limit is 2")
            except PermissionError as e:
                details = json.loads(str(e))
                logger.info(f"[PASS] Successfully blocked third concurrent request: {details}")
                
            # Release slot
            ConcurrencyLimiter.release_slot("test_user_1", "career_coach", exec1)
            
            # Third acquisition should succeed now
            exec3 = await ConcurrencyLimiter.acquire_slot("test_user_1", "career_coach")
            logger.info(f"[PASS] Acquired slot 3 after releasing slot 1: {exec3}")
            
            # Clean up
            ConcurrencyLimiter.release_slot("test_user_1", "career_coach", exec2)
            ConcurrencyLimiter.release_slot("test_user_1", "career_coach", exec3)
            
        finally:
            profile.permissions.concurrent_executions_max = old_limit

    # Test 3: Cache TTL Policy Verification
    logger.info("\n--- Test 3: Cache TTL Policy Verification ---")
    from app.database import AsyncSessionLocal
    from app.models import SharedAIArtifact
    
    async with AsyncSessionLocal() as db:
        import uuid
        artifact_type = "career_coach"
        target_id = str(uuid.uuid4())
        context_hash = "abc_hash_123"
        payload = {"data": "cached_response"}
        
        # Save first
        from app.ai.context_engine import DynamicContextAssembler
        artifact = await DynamicContextAssembler.save_artifact(
            db, artifact_type, target_id, payload, context_hash, source_model="test_model"
        )
        
        # Verify cache HIT
        cached = await DynamicContextAssembler.get_cached_artifact(db, artifact_type, target_id, context_hash)
        assert cached is not None, "Cache should hit immediately"
        logger.info("[PASS] Cache HIT verified.")
        
        # Mock expiration by backdating generation_timestamp
        profile = ResourceProfileRegistry.get(artifact_type)
        ttl = 86400
        if profile:
            resolved_ttl = profile.limits.cache_ttl_seconds.resolve(fallback=86400)
            if not isinstance(resolved_ttl, str):
                ttl = resolved_ttl
                
        # Set timestamp to (TTL + 10) seconds ago
        artifact.generation_timestamp = datetime.now(timezone.utc) - timedelta(seconds=ttl + 10)
        db.add(artifact)
        await db.commit()
        
        # Verify cache MISS (lazy cleanup should trigger and delete it)
        expired_cached = await DynamicContextAssembler.get_cached_artifact(db, artifact_type, target_id, context_hash)
        assert expired_cached is None, "Cache should expire and return None"
        logger.info("[PASS] Cache TTL expired check and lazy cleanup verified.")
        
        # Verify it was actually deleted from database
        from sqlalchemy import select
        db_check = await db.execute(
            select(SharedAIArtifact).where(SharedAIArtifact.content_hash == context_hash)
        )
        assert db_check.scalar_one_or_none() is None, "Expired cache record should be physically deleted"
        logger.info("[PASS] Expired cache record physically deleted.")

    # Test 4: Grace Policy Overdraft & Enterprise Override
    logger.info("\n--- Test 4: Grace Policy Overdraft & Enterprise Override ---")
    profile = ResourceProfileRegistry.get("recruiter_agent")
    if profile:
        old_eligible = profile.grace_policy.eligible_for_grace
        old_overdraft = profile.grace_policy.overdraft_limit_usd
        old_tolerance = profile.grace_policy.tolerance_percentage
        old_override = profile.grace_policy.enterprise_override
        old_fb_model = profile.fallback.model
        old_fb_provider = profile.fallback.provider
        old_pref_model = profile.preferred.model
        old_pref_provider = profile.preferred.provider
        old_max_cost = profile.limits.max_execution_cost_usd
        old_override_allowed = profile.permissions.enterprise_override_allowed
        
        try:
            # Mock preferred/fallback models to gpt-4o so step 7 (downgrade) is bypassed
            profile.fallback.model = ConfiguredValue(value="gpt-4o", status="PRODUCTION_READY")
            profile.fallback.provider = ConfiguredValue(value="openai", status="PRODUCTION_READY")
            profile.preferred.model = ConfiguredValue(value="gpt-4o", status="PRODUCTION_READY")
            profile.preferred.provider = ConfiguredValue(value="openai", status="PRODUCTION_READY")
            profile.limits.max_execution_cost_usd = ConfiguredValue(value=100.0, status="PRODUCTION_READY")
            profile.permissions.enterprise_override_allowed = False

            # 1. Eligible for grace with overdraft limit of 5.0 and tolerance of 10%
            profile.grace_policy.eligible_for_grace = True
            profile.grace_policy.overdraft_limit_usd = ConfiguredValue(value=5.0, status="PRODUCTION_READY")
            profile.grace_policy.tolerance_percentage = ConfiguredValue(value=10.0, status="PRODUCTION_READY")
            profile.grace_policy.enterprise_override = ConfiguredValue(value=False, status="PRODUCTION_READY")
            
            # Wallet balance: $0.001, Cost: ~ $0.0125 (Shortfall: $0.0115. Allowed overdraft: $5.0 + $0.0001 = $5.0001) -> ALLOW_GRACE
            res = DecisionMatrixEngine.evaluate(
                profile=profile, preferred_provider="openai", preferred_model="gpt-4o",
                estimated_input_tokens=1000, estimated_output_tokens=500, wallet_balance=0.001
            )
            assert res[0] == DecisionCode.ALLOW_GRACE, f"Should be ALLOW_GRACE, got: {res[0]}"
            logger.info("[PASS] Overdraft shortfall within tolerance allowed under grace policy.")

            # Wallet balance: $1.0, Cost: ~ $25.0 (Shortfall: $24.0. Exceeds $5.1 limit) -> DELAY_EXECUTION (since wallet > 0)
            res_denied = DecisionMatrixEngine.evaluate(
                profile=profile, preferred_provider="openai", preferred_model="gpt-4o",
                estimated_input_tokens=1000000, estimated_output_tokens=500000, wallet_balance=1.0
            )
            assert res_denied[0] == DecisionCode.DELAY_EXECUTION, f"Should be DELAY_EXECUTION, got: {res_denied[0]}"
            logger.info("[PASS] Overdraft shortfall exceeding tolerance postponed/delayed.")

            # Wallet balance: $0.0, Cost: ~ $25.0 -> CREDIT_RECOMMENDATION
            res_no_credits = DecisionMatrixEngine.evaluate(
                profile=profile, preferred_provider="openai", preferred_model="gpt-4o",
                estimated_input_tokens=1000000, estimated_output_tokens=500000, wallet_balance=0.0
            )
            assert res_no_credits[0] == DecisionCode.CREDIT_RECOMMENDATION, f"Should be CREDIT_RECOMMENDATION, got: {res_no_credits[0]}"
            logger.info("[PASS] Overdraft shortfall with zero wallet balance triggers recommendation.")

            # 2. Enterprise Override: true. (Cost: ~ $25.0, Wallet: $1.0) -> ALLOW_GRACE via override
            profile.grace_policy.enterprise_override = ConfiguredValue(value=True, status="PRODUCTION_READY")
            res_override = DecisionMatrixEngine.evaluate(
                profile=profile, preferred_provider="openai", preferred_model="gpt-4o",
                estimated_input_tokens=1000000, estimated_output_tokens=500000, wallet_balance=1.0
            )
            assert res_override[0] == DecisionCode.ALLOW_GRACE, f"Should be ALLOW_GRACE via enterprise override, got: {res_override[0]}"
            logger.info("[PASS] Enterprise override successfully bypassed standard grace threshold.")
            
        finally:
            profile.grace_policy.eligible_for_grace = old_eligible
            profile.grace_policy.overdraft_limit_usd = old_overdraft
            profile.grace_policy.tolerance_percentage = old_tolerance
            profile.grace_policy.enterprise_override = old_override
            profile.fallback.model = old_fb_model
            profile.fallback.provider = old_fb_provider
            profile.preferred.model = old_pref_model
            profile.preferred.provider = old_pref_provider
            profile.limits.max_execution_cost_usd = old_max_cost
            profile.permissions.enterprise_override_allowed = old_override_allowed

    # Test 5: Dynamic Credit Recommendations from Registry upgrade_paths
    logger.info("\n--- Test 5: Dynamic Credit Recommendations ---")
    profile = ResourceProfileRegistry.get("recruiter_agent")
    if profile:
        old_paths = profile.recommendation_policy.upgrade_paths
        try:
            profile.recommendation_policy.upgrade_paths = ConfiguredValue(value=["pro", "enterprise"], status="PRODUCTION_READY")
            
            payload = AICreditRecommendationEngine.generate_recommendation(
                decision_code="REJECT_WALLET",
                agent_name="recruiter_agent",
                user_id="test_user",
                organization_id="test_org",
                profile=profile,
                estimated_cost_usd=15.0,
                wallet_balance=2.0
            )
            
            assert payload.recommendation_type == "CREDIT_PURCHASE"
            assert "pro" in payload.action_required["upgrade_paths"]
            assert "enterprise" in payload.action_required["upgrade_paths"]
            logger.info(f"[PASS] Upgrade recommendations successfully read dynamic upgrade_paths: {payload.action_required}")
            
        finally:
            profile.recommendation_policy.upgrade_paths = old_paths

    # Test 6: Policy Metrics Dashboard
    logger.info("\n--- Test 6: Policy Metrics Dashboard ---")
    metrics = await RuntimePolicyTelemetry.get_metrics()
    logger.info(f"Retrieved Metrics: {json.dumps(metrics, indent=2)}")
    assert "retry_rate" in metrics
    assert "cache_hit_ratio" in metrics
    assert "cache_expiration_count" in metrics
    assert "concurrent_execution_rejections" in metrics
    assert "grace_policy_usage" in metrics
    assert "upgrade_recommendation_frequency" in metrics
    logger.info("[PASS] Telemetry metrics successfully gathered and exported.")

    logger.info("\n================================================")
    logger.info("Sprint 2 Verification Complete. ALL TESTS PASSED.")

if __name__ == "__main__":
    asyncio.run(run_tests())
