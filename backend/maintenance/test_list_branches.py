import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
import sys
import os

DATABASE_URL = "postgresql+asyncpg://postgres:password@localhost:5432/talentbridge"

async def test_list():
    engine = create_async_engine(DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    # We want to test list_branches(org_id, db)
    org_id_str = "867181b7-f66b-482e-928a-f134f98ee02f"
    from uuid import UUID
    org_id = UUID(org_id_str)
    
    async with async_session() as session:
        from app.routes.organization_management import list_branches
        # Bypassing Depends by calling the raw python function
        try:
            branches = await list_branches(org_id=org_id, db=session)
            print("Successfully retrieved branches:")
            for b in branches:
                print(f"  Branch: {b.name}, Location: {b.location}, ID: {b.id}, OrgID: {b.organization_id}")
        except Exception as e:
            print("Error listing branches:", e)
            
    await engine.dispose()

if __name__ == '__main__':
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend")))
    asyncio.run(test_list())
