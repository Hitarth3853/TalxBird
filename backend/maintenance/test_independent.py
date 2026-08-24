import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
import sys
import os

from dotenv import load_dotenv
load_dotenv()
from app.models import User, Organization, OrganizationMember
from app.database import engine
from app.routes.auth import extract_email_domain
import uuid

async def test_independent_signup():
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as db:
        # Simulate auth.py endpoint logic
        from app.schemas import UserCreate, Role
        from datetime import datetime
        
        email = f"indep_{uuid.uuid4().hex[:6]}@example.com"
        password = "Password123!"
        
        print(f"Creating independent recruiter: {email}")
        
        # Simulated payload
        from app.auth import hash_password
        
        domain = f"personal-{uuid.uuid4().hex[:8]}.com"
        company_name = f"Test Recruiter's Workspace"
        
        new_comp = Organization(
            id=uuid.uuid4(),
            name=company_name,
            domain=domain,
            company_type='Personal Workspace',
            verification_status='UNVERIFIED',
            trust_score=50,
            created_at=datetime.utcnow()
        )
        db.add(new_comp)
        
        from app.models import AIWallet, Branch, Department
        org_wallet = AIWallet(
            id=uuid.uuid4(),
            organization_id=new_comp.id,
            wallet_type='ORGANIZATION',
            balance_credits=0.0,
            reserved_credits=0.0,
            grace_credits=0.0,
            promotional_credits=0.0,
            lifetime_consumed=0.0,
            wallet_state='ACTIVE',
            version=0
        )
        db.add(org_wallet)
        
        await db.commit()
        await db.refresh(new_comp)
        
        default_branch = Branch(
            id=uuid.uuid4(),
            organization_id=new_comp.id,
            name="Personal Branch",
            location="Remote",
            timezone="UTC"
        )
        db.add(default_branch)
        await db.commit()
        
        default_dept = Department(
            id=uuid.uuid4(),
            organization_id=new_comp.id,
            branch_id=default_branch.id,
            name="Recruitment",
            budget_allocation=0.0
        )
        db.add(default_dept)
        await db.commit()
        
        user = User(
            name="Test Recruiter",
            email=email,
            password=hash_password(password),
            role=Role.recruiter.value,
            profile={"intent": "independent"},
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        
        org_member = OrganizationMember(
            user_id=user.id,
            organization_id=new_comp.id,
            branch_id=default_branch.id,
            department_id=default_dept.id,
            role_id='OWNER',
            status='ACTIVE'
        )
        db.add(org_member)
        await db.commit()
        
        print("Successfully created user and organization!")
        
        res = await db.execute(select(OrganizationMember).where(OrganizationMember.user_id == user.id))
        member = res.scalars().first()
        print(f"User is member of org: {member.organization_id}")

if __name__ == '__main__':
    asyncio.run(test_independent_signup())
