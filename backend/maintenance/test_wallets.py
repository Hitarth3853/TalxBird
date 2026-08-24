import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
import sys
import os

DATABASE_URL = "postgresql+asyncpg://postgres:password@localhost:5432/talentbridge"

async def test_wallets():
    engine = create_async_engine(DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    org_id_str = "867181b7-f66b-482e-928a-f134f98ee02f"
    from uuid import UUID
    org_id = UUID(org_id_str)
    
    async with async_session() as session:
        from app.routes.organization_management import get_wallets, get_wallet_settings
        
        # Test wallet settings
        try:
            settings = await get_wallet_settings(org_id=org_id, request=None, db=session)
            print("Successfully retrieved wallet settings:", settings)
        except Exception as e:
            print("Error retrieving wallet settings:", e)
            
        # Test wallets
        try:
            wallets = await get_wallets(org_id=org_id, request=None, db=session)
            print("Successfully retrieved wallets:", wallets)
        except Exception as e:
            print("Error retrieving wallets:", e)
            
    await engine.dispose()

if __name__ == '__main__':
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend")))
    asyncio.run(test_wallets())
