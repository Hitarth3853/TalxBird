import asyncio
import sys
import os
sys.path.append(os.getcwd())
sys.path.append(os.path.join(os.getcwd(), 'backend'))
from sqlalchemy import select
from backend.app.database import engine
from backend.app.models import User, Organization, OrganizationMember

async def inspect():
    async with engine.connect() as conn:
        # Get users where role = recruiter
        res = await conn.execute(select(User).where(User.role == 'recruiter'))
        users = res.all()
        print(f"Total Recruiters: {len(users)}")
        for u in users:
            print(f"User: {u.name} ({u.email}), ID: {u.id}")
            print(f"  Profile: {u.profile}")
            
            # Get memberships
            m_res = await conn.execute(select(OrganizationMember).where(OrganizationMember.user_id == u.id))
            mems = m_res.all()
            for m in mems:
                org_res = await conn.execute(select(Organization).where(Organization.id == m.organization_id))
                org = org_res.first()
                if org:
                    print(f"  Member of Org: {org.name} (Type: {org.company_type}), Status: {m.status}")
                else:
                    print(f"  Member of unknown Org ID: {m.organization_id}")

if __name__ == '__main__':
    asyncio.run(inspect())
