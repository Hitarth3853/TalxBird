import asyncio
import uuid
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models import Organization, Branch, AIWallet

async def backfill():
    async with AsyncSessionLocal() as session:
        # Backfill Org Wallets
        orgs = (await session.execute(select(Organization))).scalars().all()
        for org in orgs:
            wallet = (await session.execute(select(AIWallet).where(AIWallet.organization_id == org.id, AIWallet.wallet_type == 'ORGANIZATION'))).scalar_one_or_none()
            if not wallet:
                new_wallet = AIWallet(
                    id=uuid.uuid4(),
                    organization_id=org.id,
                    wallet_type='ORGANIZATION',
                    balance_credits=0.0,
                    reserved_credits=0.0,
                    grace_credits=0.0,
                    promotional_credits=0.0,
                    lifetime_consumed=0.0,
                    wallet_state='ACTIVE',
                    version=0
                )
                session.add(new_wallet)

        # Backfill Branch Wallets
        branches = (await session.execute(select(Branch))).scalars().all()
        for branch in branches:
            wallet = (await session.execute(select(AIWallet).where(AIWallet.branch_id == branch.id, AIWallet.wallet_type == 'BRANCH'))).scalar_one_or_none()
            if not wallet:
                new_wallet = AIWallet(
                    id=uuid.uuid4(),
                    organization_id=branch.organization_id,
                    branch_id=branch.id,
                    wallet_type='BRANCH',
                    balance_credits=0.0,
                    reserved_credits=0.0,
                    grace_credits=0.0,
                    promotional_credits=0.0,
                    lifetime_consumed=0.0,
                    wallet_state='ACTIVE',
                    version=0
                )
                session.add(new_wallet)

        await session.commit()
        print("Wallets backfilled successfully.")

if __name__ == "__main__":
    asyncio.run(backfill())
