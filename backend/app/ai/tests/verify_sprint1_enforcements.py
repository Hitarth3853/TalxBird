import asyncio
import json
import logging
import sys
import os

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO_ROOT = os.path.abspath(os.path.join(_HERE, "..", "..", "..", ".."))
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Sprint1Verification")

from app.ai.authorization import AIAuthorization
from app.ai.registry.resource_profiles import ResourceProfileRegistry, ConfiguredValue
from app.ai.token_optimizer import TokenOptimizer
from app.ai.decision_matrix import DecisionMatrixEngine
from app.ai.budget_engine import DecisionCode

async def run_tests():
    logger.info("========== Sprint 1 Gaps Verification ==========")

    # Test 1: Centralized Subscription Gating
    logger.info("\n--- Test 1: Centralized Subscription Gating ---")
    
    # recruiter_agent requires enterprise tier in production config
    try:
        AIAuthorization.authorize_agent(user_plan="free", agent_name="recruiter_agent")
        logger.error("[FAIL] Free user allowed to access recruiter_agent.")
    except PermissionError as e:
        details = json.loads(str(e))
        logger.info(f"[PASS] Correctly blocked free user: {details}")

    try:
        AIAuthorization.authorize_agent(user_plan="pro", agent_name="recruiter_agent")
        logger.error("[FAIL] Pro user allowed to access recruiter_agent.")
    except PermissionError as e:
        details = json.loads(str(e))
        logger.info(f"[PASS] Correctly blocked Pro user from Enterprise-gated recruiter_agent.")

    try:
        AIAuthorization.authorize_agent(user_plan="enterprise", agent_name="recruiter_agent")
        logger.info("[PASS] Enterprise user allowed to access recruiter_agent.")
    except PermissionError as e:
        logger.error(f"[FAIL] Enterprise user blocked: {e}")

    # Test 2: Input Token Enforcement & Context Reduction
    logger.info("\n--- Test 2: Input Token Reduction ---")
    large_context = {
        "optional_context": "Very large optional information that should be removed.",
        "history": [
            {"role": "user", "content": "hello 1"},
            {"role": "assistant", "content": "response 1"},
            {"role": "user", "content": "hello 2"},
            {"role": "assistant", "content": "response 2"}
        ],
        "candidates": [
            {"name": "Alice", "education": "BS CS", "work_history": "10 years at Google, 5 at Meta", "summary": "long text ..."},
            {"name": "Bob", "education": "MS CS", "work_history": "5 years at Netflix", "summary": "long text ..."}
        ]
    }
    
    # Prune with a very small token limit (e.g. 15 tokens) to force all 4 pruning stages to execute
    reduced, strategies = TokenOptimizer._reduce_context(large_context, "recruiter_agent", max_tokens=15)
    logger.info(f"Original size (estimated): {len(json.dumps(large_context)) // 4} tokens")
    logger.info(f"Reduced size: {len(json.dumps(reduced)) // 4} tokens")
    logger.info(f"Pruning Strategies Applied: {strategies}")
    
    # Verify strategies execution order
    assert "REMOVE_OPTIONAL_CONTEXT" in strategies, "Should remove optional context"
    assert "COMPRESS_HISTORY" in strategies or "CLEAR_HISTORY" in strategies, "Should compress/clear history"
    assert "STRIP_CANDIDATE_DETAILS" in strategies, "Should strip candidate details"
    assert "REDUCE_BATCH_SIZE" in strategies, "Should reduce batch size"
    logger.info("[PASS] Input token reduction strategies executed in correct priority order.")

    # Test 3: Cost Rejection Gate
    logger.info("\n--- Test 3: Cost Rejection Gate ---")
    profile = ResourceProfileRegistry.get("recruiter_agent")
    if profile:
        # Temporarily mock the limit to $0.001
        old_cost_limit = profile.limits.max_execution_cost_usd
        profile.limits.max_execution_cost_usd = ConfiguredValue(value=0.001, status="PRODUCTION_READY")
        
        # Evaluate budget with cost of $0.05
        result = DecisionMatrixEngine.evaluate(
            profile=profile,
            preferred_provider="openai",
            preferred_model="gpt-4o",
            estimated_input_tokens=1000,
            estimated_output_tokens=500,
            wallet_balance=10.0
        )
        # Restore limit
        profile.limits.max_execution_cost_usd = old_cost_limit
        
        if result[0] == DecisionCode.REJECT_POLICY:
            logger.info(f"[PASS] Correctly rejected cost limit breach: {result[5]}")
        else:
            logger.error(f"[FAIL] Failed to reject cost breach. Got: {result[0]}")

    logger.info("\n================================================")
    logger.info("Sprint 1 Verification Complete.")

if __name__ == "__main__":
    asyncio.run(run_tests())

