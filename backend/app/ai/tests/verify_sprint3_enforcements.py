import asyncio
import json
import logging
import sys
import os
import time
from unittest.mock import patch, MagicMock

_HERE = os.path.dirname(os.path.abspath(__file__))
_REPO_ROOT = os.path.abspath(os.path.join(_HERE, "..", "..", "..", ".."))
_BACKEND_ROOT = os.path.join(_REPO_ROOT, "backend")
if _BACKEND_ROOT not in sys.path:
    sys.path.insert(0, _BACKEND_ROOT)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Sprint3Verification")

from app.database import AsyncSessionLocal
from app.models import User, AIWallet, LedgerTransaction, AIModelRegistry, ExecutionContract, UserSubscription
from app.ai.token_optimizer import TokenOptimizer
from app.ai.wallet_service import WalletService
from app.ai.budget_engine import BudgetEngine, DecisionCode
from app.ai.registry.resource_profiles import ResourceProfileRegistry, ConfiguredValue
from sqlalchemy import select, delete
import uuid

async def run_tests():
    logger.info("========== Sprint 3 Production AI Platform Activation Verification ==========")

    # 1. Setup Test User, Wallet, and Registry
    logger.info("\n--- Seeding Database Schema for Verification ---")
    test_user_id = str(uuid.uuid4())
    
    async with AsyncSessionLocal() as session:
        async with session.begin():
            user = User(
                id=uuid.UUID(test_user_id),
                email=f"test_sprint3_{test_user_id[:8]}@talxbird.com",
                password="hashedpassword",
                name="Sprint 3 Verifier",
                role="recruiter",
                profile={"plan": "enterprise"}
            )
            session.add(user)
            
            # Create Wallet with some balance
            wallet = AIWallet(
                id=uuid.uuid4(),
                user_id=uuid.UUID(test_user_id),
                balance_credits=100.0,  # $1.00 USD
                reserved_credits=0.0,
                grace_credits=0.0,
                promotional_credits=0.0,
                lifetime_consumed=0.0,
                wallet_state="ACTIVE",
                version=0
            )
            session.add(wallet)
            
            # Create Subscription
            sub = UserSubscription(
                id=uuid.uuid4(),
                user_id=uuid.UUID(test_user_id),
                plan_id="enterprise",
                status="ACTIVE",
                provider="mock"
            )
            session.add(sub)
            
            # Delete any existing entries for these models to avoid unique violations
            await session.execute(
                delete(AIModelRegistry).where(AIModelRegistry.model_id.in_(["gpt-4o-mini", "gemini-1.5-flash", "claude-3-5-sonnet"]))
            )
            # Ensure model registry entries exist for routing checks
            session.add(AIModelRegistry(
                id=uuid.uuid4(), model_id="gpt-4o-mini", provider="openai",
                context_window=8192, cost_per_1k_in=0.005, cost_per_1k_out=0.015,
                supports_structured_json=True, health_status="HEALTHY", is_active=True
            ))
            session.add(AIModelRegistry(
                id=uuid.uuid4(), model_id="gemini-1.5-flash", provider="gemini",
                context_window=8192, cost_per_1k_in=0.005, cost_per_1k_out=0.015,
                supports_structured_json=True, health_status="HEALTHY", is_active=True
            ))
            session.add(AIModelRegistry(
                id=uuid.uuid4(), model_id="claude-3-5-sonnet", provider="anthropic",
                context_window=8192, cost_per_1k_in=0.005, cost_per_1k_out=0.015,
                supports_structured_json=True, health_status="HEALTHY", is_active=True
            ))

    # Test 1: Active Wallet Balance Enforcement
    logger.info("\n--- Test 1: Active Wallet Balance Enforcement ---")
    
    # Temporarily set wallet balance to 0
    async with AsyncSessionLocal() as session:
        async with session.begin():
            await session.execute(
                delete(LedgerTransaction).where(LedgerTransaction.user_id == uuid.UUID(test_user_id))
            )
            await session.execute(
                delete(ExecutionContract).where(ExecutionContract.user_id == uuid.UUID(test_user_id))
            )
            wallet_row = (await session.execute(select(AIWallet).where(AIWallet.user_id == uuid.UUID(test_user_id)))).scalar_one()
            wallet_row.balance_credits = 0.0
            wallet_row.version += 1
            
    # Try calling TokenOptimizer - should throw PermissionError because balance is 0
    try:
        async with AsyncSessionLocal() as db:
            await TokenOptimizer.optimize_and_execute(
                db=db,
                user_id=test_user_id,
                feature_name="recruiter_agent",
                agent_name="recruiter_agent",
                context={"job_id": str(uuid.uuid4()), "applicant_name": "Applicant Name"},
                force_ai=True
            )
        logger.error("[FAIL] Execution was allowed despite 0 wallet balance.")
        sys.exit(1)
    except PermissionError as e:
        logger.info(f"[PASS] Correctly blocked execution due to insufficient funds: {e}")

    # Test 2: Wallet Reservation & Settlement
    logger.info("\n--- Test 2: Wallet Reservation & Settlement ---")
    
    # Deposit $5.00 (500 credits) to wallet
    async with AsyncSessionLocal() as session:
        async with session.begin():
            wallet_row = (await session.execute(select(AIWallet).where(AIWallet.user_id == uuid.UUID(test_user_id)))).scalar_one()
            wallet_row.balance_credits = 500.0
            wallet_row.version += 1

    # Mock OpenAI Provider to return success
    from app.ai.openai_provider import OpenAIProvider
    
    mock_response = {"recommendation": "strong_match", "reasons": ["Good experience"]}
    mock_usage = {"input_tokens": 200, "output_tokens": 100}
    
    async def mock_gen_json(*args, **kwargs):
        return mock_response, mock_usage

    async def mock_gen_text(*args, **kwargs):
        return "success", mock_usage

    with patch.object(OpenAIProvider, 'generate_json', side_effect=mock_gen_json):
        async with AsyncSessionLocal() as db:
            result = await TokenOptimizer.optimize_and_execute(
                db=db,
                user_id=test_user_id,
                feature_name="recruiter_agent",
                agent_name="recruiter_agent",
                context={"applicant_name": "Test Candidate"},
                force_ai=True,
                action_type="json"
            )
            
            assert result == mock_response, f"Expected {mock_response}, got {result}"
            logger.info("[PASS] Successful execution returns expected LLM payload.")

            # Verify ledger records in Database
            ledger_res = await db.execute(
                select(LedgerTransaction).where(LedgerTransaction.user_id == uuid.UUID(test_user_id))
            )
            ledger_txs = ledger_res.scalars().all()
            
            # Should have: 1 RESERVE transaction and 1 SETTLE transaction
            res_tx = next((t for t in ledger_txs if t.transaction_type == "RESERVE"), None)
            set_tx = next((t for t in ledger_txs if t.transaction_type == "SETTLE"), None)
            
            assert res_tx is not None, "RESERVE transaction not written to ledger."
            assert set_tx is not None, "SETTLE transaction not written to ledger."
            assert res_tx.reservation_state == "SETTLED", "RESERVE row should be marked SETTLED."
            
            # Cost check
            # OpenAI rate from DB entry is 0.005 in, 0.015 out
            # actual_cost = (200 / 1000) * 0.005 + (100 / 1000) * 0.015 = 0.001 + 0.0015 = 0.0025 USD
            # credits = 0.0025 * 100 = 0.25 credits
            assert set_tx.amount == -0.25, f"Expected settle amount -0.25 credits, got {set_tx.amount}"
            logger.info("[PASS] Immutable Ledger RESERVE and SETTLE transactions correctly recorded.")

    # Test 3: Failure Refund Rollback
    logger.info("\n--- Test 3: Failure Refund Rollback ---")
    
    # Mock OpenAI Provider to throw error
    async def mock_fail_json(*args, **kwargs):
        raise ValueError("Simulated Provider Error")

    with patch.object(OpenAIProvider, 'generate_json', side_effect=mock_fail_json):
        # We also mock other fallback providers to throw error so the failover chain completely fails
        from app.ai.gemini_provider import GeminiProvider
        from app.ai.anthropic_provider import AnthropicProvider
        
        with patch.object(GeminiProvider, 'generate_json', side_effect=mock_fail_json), \
             patch.object(AnthropicProvider, 'generate_json', side_effect=mock_fail_json):
             
            async with AsyncSessionLocal() as db:
                wallet_before = (await db.execute(select(AIWallet).where(AIWallet.user_id == uuid.UUID(test_user_id)))).scalar_one()
                credits_before = wallet_before.balance_credits
                reserved_before = wallet_before.reserved_credits
                
                try:
                    await TokenOptimizer.optimize_and_execute(
                        db=db,
                        user_id=test_user_id,
                        feature_name="recruiter_agent",
                        agent_name="recruiter_agent",
                        context={"applicant_name": "Failed Candidate"},
                        force_ai=True,
                        action_type="json"
                    )
                    logger.error("[FAIL] Execution did not fail when all providers error.")
                    sys.exit(1)
                except PermissionError as exc:
                    logger.info(f"[PASS] Correctly raised exception on all providers failure: {exc}")

                # Verify rollback in DB
                wallet_after = (await db.execute(select(AIWallet).where(AIWallet.user_id == uuid.UUID(test_user_id)))).scalar_one()
                assert wallet_after.balance_credits == credits_before, "Balance altered on failure."
                assert wallet_after.reserved_credits == reserved_before, "Reserved credits not released on failure."
                
                ledger_res = await db.execute(
                    select(LedgerTransaction)
                    .where(LedgerTransaction.user_id == uuid.UUID(test_user_id))
                    .order_by(LedgerTransaction.timestamp.desc())
                )
                recent_txs = ledger_res.scalars().all()
                refund_tx = next((t for t in recent_txs if t.transaction_type == "REFUND"), None)
                
                assert refund_tx is not None, "REFUND transaction not written to ledger."
                logger.info("[PASS] Reserved credits released and REFUND recorded successfully on failure.")

    # Test 4: Dynamic Provider Failover Loop
    logger.info("\n--- Test 4: Dynamic Provider Failover Loop ---")
    
    # Seeding: Preferred provider (OpenAI) fails at runtime.
    # Fallback provider (Gemini) fails at runtime.
    # Alternate provider (Anthropic) succeeds!
    gemini_resp = {"recommendation": "maybe", "reasons": ["Medium experience"]}
    
    async def mock_gemini_json(*args, **kwargs):
        return gemini_resp, {"input_tokens": 150, "output_tokens": 80}
        
    with patch.object(OpenAIProvider, 'generate_json', side_effect=mock_fail_json), \
         patch.object(GeminiProvider, 'generate_json', side_effect=mock_fail_json), \
         patch.object(AnthropicProvider, 'generate_json', side_effect=mock_gemini_json):
         
         async with AsyncSessionLocal() as db:
             result = await TokenOptimizer.optimize_and_execute(
                 db=db,
                 user_id=test_user_id,
                 feature_name="recruiter_agent",
                 agent_name="recruiter_agent",
                 context={"applicant_name": "Failover Candidate"},
                 force_ai=True,
                 action_type="json"
             )
             
             assert result == gemini_resp, f"Expected {gemini_resp}, got {result}"
             logger.info("[PASS] Gateway successfully routed and failover sequentially: OpenAI -> Gemini -> Anthropic.")

             # Verify routing logs
             routing_res = await db.execute(
                 select(LedgerTransaction)
                 .where(
                     LedgerTransaction.user_id == uuid.UUID(test_user_id),
                     LedgerTransaction.transaction_type == "SETTLE"
                 )
                 .order_by(LedgerTransaction.timestamp.desc())
             )
             latest_settle = routing_res.scalars().first()
             assert latest_settle.provider == "anthropic", f"Expected provider anthropic, got {latest_settle.provider}"
             logger.info("[PASS] Settle transaction attributes normalized and saved under the successful provider name.")

    # Clean up test database records
    logger.info("\n--- Cleaning up Seeding Records ---")
    async with AsyncSessionLocal() as session:
        async with session.begin():
            await session.execute(delete(LedgerTransaction).where(LedgerTransaction.user_id == uuid.UUID(test_user_id)))
            await session.execute(delete(ExecutionContract).where(ExecutionContract.user_id == uuid.UUID(test_user_id)))
            await session.execute(delete(UserSubscription).where(UserSubscription.user_id == uuid.UUID(test_user_id)))
            await session.execute(delete(AIWallet).where(AIWallet.user_id == uuid.UUID(test_user_id)))
            await session.execute(delete(User).where(User.id == uuid.UUID(test_user_id)))
            
    logger.info("Sprint 3 Verification Complete. ALL TESTS PASSED.")

if __name__ == "__main__":
    asyncio.run(run_tests())
