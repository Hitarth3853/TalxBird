import asyncio
import sys
import os
sys.path.append(os.getcwd())
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from sqlalchemy import select, update
from backend.app.database import engine
from backend.app.models import User, Organization, OrganizationMember

async def run_migration():
    async with engine.begin() as conn:
        print("Starting legacy independent recruiter organization migration...")
        
        # 1. Update organizations of users with intent 'independent' in their profile
        # First, find user IDs with intent = independent
        res = await conn.execute(select(User.id, User.profile))
        users = res.all()
        
        independent_user_ids = []
        for uid, profile in users:
            if profile and isinstance(profile, dict) and profile.get('intent') == 'independent':
                independent_user_ids.append(uid)
                
        print(f"Found {len(independent_user_ids)} users with independent intent.")
        
        if independent_user_ids:
            # Find organization IDs owned by these independent users
            res_mems = await conn.execute(
                select(OrganizationMember.organization_id)
                .where(
                    OrganizationMember.user_id.in_(independent_user_ids)
                )
            )
            org_ids = [row[0] for row in res_mems.all()]
            print(f"Associated organization IDs: {org_ids}")
            
            if org_ids:
                # Update company_type to 'Independent'
                update_res = await conn.execute(
                    update(Organization)
                    .where(Organization.id.in_(org_ids))
                    .values(company_type='Independent')
                )
                print(f"Updated {update_res.rowcount} organizations via user intent.")
                
        # 2. Also fallback-update organizations matching name suffix and owned by recruiters
        # to catch any that didn't have intent explicitly set but are clearly independent workspaces
        res_fallback = await conn.execute(
            select(Organization.id, Organization.name)
            .where(
                Organization.company_type != 'Independent'
            )
        )
        candidates = res_fallback.all()
        fallback_org_ids = []
        for oid, name in candidates:
            if name.endswith(" Recruiting"):
                fallback_org_ids.append(oid)
                
        print(f"Found {len(fallback_org_ids)} fallback organizations with 'Recruiting' suffix.")
        if fallback_org_ids:
            update_res = await conn.execute(
                update(Organization)
                .where(Organization.id.in_(fallback_org_ids))
                .values(company_type='Independent')
            )
            print(f"Updated {update_res.rowcount} fallback organizations.")
            
        print("Migration complete!")

if __name__ == '__main__':
    asyncio.run(run_migration())
