import asyncio
import uuid
import logging
import json
from datetime import datetime, timezone
import os

from app.database import engine, AsyncSessionLocal
from app.models import User, Organization, Department, OrganizationMember, AIWallet, Base
from app.ai.decision_matrix import DecisionMatrixEngine
from app.ai.wallet_service import WalletService
from app.ai.registry.governance_registry import GovernanceRegistry
from app.ai.budget_engine import DecisionCode
from app.ai.registry.resource_profiles import ResourceProfileRegistry

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Phase7_Test")

# Monkey-patch os environ for testing
os.environ['BUDGET_ENGINE_SHADOW_MODE'] = 'false'
GovernanceRegistry.load_registry()

async def setup():
    logger.info("Setting up database schema...")
    from sqlalchemy import text
    async with engine.begin() as conn:
        await conn.execute(text("DROP SCHEMA public CASCADE;"))
        await conn.execute(text("CREATE SCHEMA public;"))
        await conn.run_sync(Base.metadata.create_all)

async def test_enterprise_hierarchy():
    logger.info("\n--- Test 1: Enterprise Setup & Wallet Resolution ---")
    
    org_id = uuid.uuid4()
    dept_id = uuid.uuid4()
    user_id = uuid.uuid4()
    
    async with AsyncSessionLocal() as session:
        org = Organization(id=org_id, name="Test Corp", domain="test.com")
        user = User(id=user_id, name="Eng User", email="eng@example.com", password="hash", role="CANDIDATE")
        session.add_all([org, user])
        await session.flush()
        
        dept = Department(id=dept_id, organization_id=org_id, name="Engineering")
        session.add(dept)
        await session.flush()
        
        # Link user to dept
        member = OrganizationMember(organization_id=org_id, user_id=user_id, department_id=dept_id, role_id='VIEWER')
        session.add(member)
        
        # Create Dept Wallet (with funds)
        dept_wallet = AIWallet(
            id=uuid.uuid4(), department_id=dept_id, wallet_type="DEPARTMENT", 
            balance_credits=500.0, reserved_credits=0.0
        )
        session.add(dept_wallet)
        
        # Create empty User Wallet
        user_wallet = AIWallet(
            id=uuid.uuid4(), user_id=user_id, wallet_type="USER", 
            balance_credits=0.0, reserved_credits=0.0
        )
        session.add(user_wallet)
        
        await session.commit()
    
    # Test Resolution
    from app.ai.department_budget_engine import DepartmentBudgetEngine
    async with AsyncSessionLocal() as session:
        wallet = await WalletService._get_or_create_wallet(session, str(user_id))
        logger.info(f"Resolved Wallet Type: {wallet.wallet_type} | Balance: {wallet.balance_credits}")
        assert wallet.wallet_type == "DEPARTMENT"
        assert wallet.balance_credits == 500.0
        logger.info("1a. Department Fallback Wallet resolved successfully!")


async def test_governance_gates():
    logger.info("\n--- Test 2: Governance & Approval Gates ---")
    
    user_id = str(uuid.uuid4())
    async with AsyncSessionLocal() as session:
        user = User(id=uuid.UUID(user_id), name="Gov User", email="gov@example.com", password="hash", role="CANDIDATE")
        user_wallet = AIWallet(
            id=uuid.uuid4(), user_id=uuid.UUID(user_id), wallet_type="USER", 
            balance_credits=100.0, reserved_credits=0.0
        )
        session.add_all([user, user_wallet])
        await session.commit()
    
    # 2a. Test Banned Model (REJECT_GOVERNANCE)
    logger.info("Mocking governance policy: banning 'gpt-4'")
    GovernanceRegistry.get_rules().default_banned_models.value = ["gpt-4"]
    GovernanceRegistry.get_rules().require_approval_over_usd_default.value = "PLACEHOLDER"
    
    # Manually configure profile to request gpt-4
    profile = ResourceProfileRegistry.get("matching_engine")
    profile.preferred.model.value = "gpt-4"
    profile.preferred.provider.value = "openai"
    profile.fallback.model.value = "gpt-3.5-turbo"
    
    decision, _, _, _, _, _, _, _ = DecisionMatrixEngine.evaluate(
        profile=profile,
        preferred_provider="openai",
        preferred_model="gpt-4",
        estimated_input_tokens=1000,
        estimated_output_tokens=1000,
        wallet_balance=100.0,
        user_id=user_id,
        feature_name="matching_engine",
        has_subscription_entitlement=True
    )
    logger.info(f"Decision Code: {decision}")
    assert decision == DecisionCode.REJECT_GOVERNANCE
    logger.info("2a. REJECT_GOVERNANCE triggered successfully!")

    # 2b. Test Approval Gate (NEEDS_APPROVAL)
    logger.info("Mocking governance policy: requiring approval over $0.50")
    GovernanceRegistry.get_rules().default_banned_models.value = []
    GovernanceRegistry.get_rules().require_approval_over_usd_default.value = 0.50
    
    # Force high cost by passing 1.00 directly to evaluate
    
    from app.ai.budget_engine import BudgetEngine
    _original_estimate = BudgetEngine._estimate_cost
    BudgetEngine._estimate_cost = lambda p, m, i, o: 1.00
    
    try:
        decision, _, _, _, _, _, _, _ = DecisionMatrixEngine.evaluate(
            profile=profile,
            preferred_provider="openai",
            preferred_model="gpt-4",
            estimated_input_tokens=5000,
            estimated_output_tokens=5000,
            wallet_balance=100.0,
            user_id=user_id,
            feature_name="matching_engine",
            has_subscription_entitlement=True
        )
        logger.info(f"Decision Code: {decision}")
        assert decision == DecisionCode.NEEDS_APPROVAL
        logger.info("2b. NEEDS_APPROVAL triggered successfully!")
    finally:
        BudgetEngine._estimate_cost = _original_estimate
    

async def main():
    await setup()
    await test_enterprise_hierarchy()
    await test_governance_gates()
    logger.info("\nAll Phase 7 Validations Passed!")

if __name__ == "__main__":
    asyncio.run(main())
