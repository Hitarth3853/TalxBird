import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select, and_
import sys
import os
import uuid

DATABASE_URL = "postgresql+asyncpg://postgres:password@localhost:5432/talentbridge"

async def debug_auth():
    engine = create_async_engine(DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    user_id = uuid.UUID("9398b00c-bddb-49d5-b325-ed5d7ec74a30")
    target_org_id = "867181b7-f66b-482e-928a-f134f98ee02f"
    
    async with async_session() as db:
        from app.models import User, OrganizationMember
        from app.authorization import PermissionEngine
        
        res = await db.execute(select(User).where(User.id == user_id))
        user = res.scalar_one_or_none()
        print(f"User: {user.name}, Email: {user.email}, Role: {user.role}")
        print(f"  Pref Branch: {user.preferred_workspace_branch_id}")
        print(f"  Pref Dept: {user.preferred_workspace_department_id}")
        print(f"  Pref Team: {user.preferred_workspace_team_id}")
        
        target_branch = str(user.preferred_workspace_branch_id) if user.preferred_workspace_branch_id else None
        target_dept = str(user.preferred_workspace_department_id) if user.preferred_workspace_department_id else None
        target_team = str(user.preferred_workspace_team_id) if user.preferred_workspace_team_id else None
        
        query = select(OrganizationMember).where(
            and_(
                OrganizationMember.user_id == user.id,
                OrganizationMember.organization_id == uuid.UUID(target_org_id),
                OrganizationMember.status == 'ACTIVE'
            )
        )
        
        # Original middleware behavior:
        if target_branch:
            query = query.where(OrganizationMember.branch_id == uuid.UUID(target_branch))
        if target_dept:
            query = query.where(OrganizationMember.department_id == uuid.UUID(target_dept))
        if target_team:
            query = query.where(OrganizationMember.team_id == uuid.UUID(target_team))
            
        members_res = await db.execute(query)
        active_member = members_res.scalars().first()
        
        if active_member:
            print(f"Resolved active member: ID={active_member.id}, Role={active_member.role_id}")
        else:
            print("RESOLVED NO ACTIVE MEMBER!")
            
    await engine.dispose()

if __name__ == '__main__':
    sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend")))
    asyncio.run(debug_auth())
