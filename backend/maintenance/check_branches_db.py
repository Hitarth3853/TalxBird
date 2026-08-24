import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
import sys

# DATABASE_URL is postgresql+asyncpg://postgres:password@localhost:5432/talentbridge
# Let's check the URL in .env
DATABASE_URL = "postgresql+asyncpg://postgres:password@localhost:5432/talentbridge"

async def check_db():
    engine = create_async_engine(DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as session:
        from app.models import Branch, Organization, User, OrganizationMember
        
        orgs = (await session.execute(select(Organization))).scalars().all()
        print(f"Total Organizations: {len(orgs)}")
        for o in orgs:
            print(f"  Org ID: {o.id}, Name: {o.name}, Domain: {o.domain}")
            
        branches = (await session.execute(select(Branch))).scalars().all()
        print(f"\nTotal Branches: {len(branches)}")
        for b in branches:
            print(f"  Branch ID: {b.id}, Org ID: {b.organization_id}, Name: {b.name}, Location: {b.location}")
            
        members = (await session.execute(select(OrganizationMember))).scalars().all()
        print(f"\nTotal Members: {len(members)}")
        for m in members:
            print(f"  Member ID: {m.id}, User ID: {m.user_id}, Org ID: {m.organization_id}, Role: {m.role_id}, Branch ID: {m.branch_id}")
            
    await engine.dispose()

if __name__ == '__main__':
    # Add backend/ to system path so we can import app
    import os
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend")))
    asyncio.run(check_db())
