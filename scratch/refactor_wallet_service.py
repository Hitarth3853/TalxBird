import os
import re

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\ai\wallet_service.py"
with open(filepath, "r", encoding="utf-8") as f:
    content = f.read()

# Refactoring `_get_or_create_wallet`
old_method = """    @classmethod
    async def _get_or_create_wallet(cls, session: AsyncSession, user_id: str) -> AIWallet:
        \"\"\"
        Phase 7: Fetch wallet hierarchically (User -> Department -> Organization).
        Lazily creates user wallet if none exists at all.
        \"\"\"
        try:
            uid = uuid.UUID(user_id)
        except (ValueError, AttributeError):
            uid = None

        if uid is None:
            return AIWallet(
                id=uuid.uuid4(), user_id=uuid.uuid4(),
                balance_credits=0.0, reserved_credits=0.0,
                grace_credits=0.0, promotional_credits=0.0,
                lifetime_consumed=0.0, wallet_state="ACTIVE", version=0,
            )

        # 1. User Wallet
        res = await session.execute(select(AIWallet).where(AIWallet.user_id == uid, AIWallet.wallet_type == 'USER'))
        user_wallet = res.scalar_one_or_none()

        if user_wallet is None:
            user_wallet = AIWallet(
                user_id=uid,
                wallet_type='USER',
                balance_credits=0.0,
                reserved_credits=0.0,
                grace_credits=0.0,
                promotional_credits=0.0,
                lifetime_consumed=0.0,
                wallet_state="ACTIVE",
                version=0,
            )
            session.add(user_wallet)
            await session.flush()
            
        # Check User Wallet Balance
        available = user_wallet.balance_credits - user_wallet.reserved_credits
        if available > 0:
            return user_wallet
            
        # 2. Department Wallet (Phase 7 Fallback)
        dept_wallet = await DepartmentBudgetEngine.get_department_wallet(session, uid)
        if dept_wallet:
            dept_available = dept_wallet.balance_credits - dept_wallet.reserved_credits
            if dept_available > 0:
                return dept_wallet
                
        # 3. Organization Wallet (Phase 7 Fallback)
        org_wallet = await DepartmentBudgetEngine.get_organization_wallet(session, uid)
        if org_wallet:
            org_available = org_wallet.balance_credits - org_wallet.reserved_credits
            if org_available > 0:
                return org_wallet
                
        # If all exhausted, just return user_wallet to let rejection happen downstream
        return user_wallet"""

new_method = """    @classmethod
    async def _get_or_create_wallet(cls, session: AsyncSession, user_id: str) -> AIWallet:
        \"\"\"
        Fetch wallet hierarchically based on Organization AI Wallet Policy.
        \"\"\"
        try:
            uid = uuid.UUID(user_id)
        except (ValueError, AttributeError):
            uid = None

        def fallback_user_wallet():
            return AIWallet(
                id=uuid.uuid4(), user_id=uid or uuid.uuid4(),
                balance_credits=0.0, reserved_credits=0.0,
                grace_credits=0.0, promotional_credits=0.0,
                lifetime_consumed=0.0, wallet_state="ACTIVE", version=0,
            )

        if not uid:
            return fallback_user_wallet()

        from app.models import OrganizationMember, Organization
        
        # 1. Fetch active OrganizationMember to determine context
        mem_res = await session.execute(
            select(OrganizationMember, Organization)
            .join(Organization, OrganizationMember.organization_id == Organization.id)
            .where(
                OrganizationMember.user_id == uid,
                OrganizationMember.status == 'ACTIVE'
            )
            .limit(1)
        )
        row = mem_res.first()
        
        if not row:
            # Fallback to User Wallet if not in an org
            res = await session.execute(select(AIWallet).where(AIWallet.user_id == uid, AIWallet.wallet_type == 'USER'))
            user_wallet = res.scalar_one_or_none()
            if not user_wallet:
                user_wallet = fallback_user_wallet()
                session.add(user_wallet)
                await session.flush()
            return user_wallet
            
        member, org = row.OrganizationMember, row.Organization
        
        # 2. Apply Organization Wallet Policy
        policy = org.ai_wallet_policy
        org_id = org.id
        branch_id = member.branch_id
        
        # Fetch Org and Branch Wallets
        wallets_res = await session.execute(
            select(AIWallet).where(
                AIWallet.organization_id == org_id,
                AIWallet.wallet_type.in_(['ORGANIZATION', 'BRANCH'])
            )
        )
        wallets = wallets_res.scalars().all()
        
        org_wallet = next((w for w in wallets if w.wallet_type == 'ORGANIZATION'), None)
        branch_wallet = next((w for w in wallets if w.wallet_type == 'BRANCH' and w.branch_id == branch_id), None)
        
        if policy == 'SHARED_ORGANIZATION':
            if org_wallet: return org_wallet
            
        elif policy == 'BRANCH_ALLOCATION':
            if branch_wallet: return branch_wallet
            # If no branch wallet or branch_id is None, fallback to org for now to prevent fatal errors, 
            # though it should ideally reject if strict.
            if org_wallet: return org_wallet
            
        elif policy == 'SHARED_WITH_BRANCH_TOPUP':
            if branch_wallet:
                available = branch_wallet.balance_credits - branch_wallet.reserved_credits
                if available > 0:
                    return branch_wallet
            if org_wallet: return org_wallet
            
        # 3. Ultimate Fallback (Should not reach here if auto-provisioned correctly)
        if org_wallet: return org_wallet
        
        # Just return dummy if everything fails
        return fallback_user_wallet()"""

if old_method in content:
    content = content.replace(old_method, new_method)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)
    print("Replaced _get_or_create_wallet in wallet_service.py")
else:
    print("Could not find _get_or_create_wallet")
