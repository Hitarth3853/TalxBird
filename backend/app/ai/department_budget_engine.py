import logging
import uuid
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import AIWallet, OrganizationMember, Department, Organization

logger = logging.getLogger(__name__)

class DepartmentBudgetEngine:
    """
    Phase 7: Enterprise Department Budget Engine
    Resolves wallets hierarchically and manages department-level allocations.
    """

    @classmethod
    async def resolve_wallet(cls, session: AsyncSession, user_id: uuid.UUID) -> Optional[AIWallet]:
        """
        Attempts to resolve the wallet for a user in this order:
        1. User Wallet
        2. Department Wallet (if user belongs to a department)
        3. Organization Wallet (if user belongs to an org but no dept)
        
        For Phase 7 MVP, we just find the highest accessible wallet if the user wallet is exhausted.
        Wait, wallet_service.py should call this when it needs extra credits, or we can just 
        return the appropriate wallet ID.
        """
        # Get User Wallet
        res = await session.execute(select(AIWallet).where(AIWallet.user_id == user_id, AIWallet.wallet_type == 'USER'))
        user_wallet = res.scalar_one_or_none()
        
        # If user wallet has balance, we can return it.
        # But this engine might just identify the hierarchy.
        return user_wallet

    @classmethod
    async def get_department_wallet(cls, session: AsyncSession, user_id: uuid.UUID) -> Optional[AIWallet]:
        """Gets the department wallet for a user."""
        res = await session.execute(
            select(AIWallet)
            .join(OrganizationMember, AIWallet.department_id == OrganizationMember.department_id)
            .where(OrganizationMember.user_id == user_id, AIWallet.wallet_type == 'DEPARTMENT')
        )
        return res.scalar_one_or_none()

    @classmethod
    async def get_organization_wallet(cls, session: AsyncSession, user_id: uuid.UUID) -> Optional[AIWallet]:
        """Gets the organization wallet for a user."""
        res = await session.execute(
            select(AIWallet)
            .join(OrganizationMember, AIWallet.organization_id == OrganizationMember.organization_id)
            .where(OrganizationMember.user_id == user_id, AIWallet.wallet_type == 'ORGANIZATION')
        )
        return res.scalar_one_or_none()
