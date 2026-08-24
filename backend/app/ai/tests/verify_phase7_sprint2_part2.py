import asyncio
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from app.database import engine, AsyncSessionLocal
from app.models import Organization, Branch, Department, Team, User, OrganizationMember, OrganizationInvitation, OrganizationAuditLog
from app.security_context import SecurityContext
from app.services.invitation_service import InvitationService
from datetime import datetime, timezone

async def verify_sprint2_part2():
    async with AsyncSessionLocal() as db:
        print("Starting Sprint 2 (Part 2) Verification...")
        
        # 1. Create Base Architecture
        org_id = uuid.uuid4()
        org = Organization(id=org_id, name="Test Corp", domain=f"testcorp_{uuid.uuid4().hex[:8]}.com")
        
        branch_id = uuid.uuid4()
        branch = Branch(id=branch_id, organization_id=org_id, name="HQ", location="NY")
        
        dept_id = uuid.uuid4()
        dept = Department(id=dept_id, organization_id=org_id, branch_id=branch_id, name="Engineering")
        
        team_id = uuid.uuid4()
        team = Team(id=team_id, organization_id=org_id, department_id=dept_id, name="Backend")
        
        user_id = uuid.uuid4()
        user = User(
            id=user_id,
            name="Alice",
            email=f"alice_{uuid.uuid4()}@test.com",
            password="hash",
            role="OWNER"
        )
        
        db.add_all([org, branch, dept, team, user])
        await db.commit()
        print("[OK] Created base architecture (Org, Branch, Dept, Team, User).")
        
        # 2. Test Invitation Creation
        context = SecurityContext(user_id=str(user_id), organization_id=str(org_id))
        invite_email = f"bob_{uuid.uuid4()}@test.com"
        
        invitation = await InvitationService.create_invitation(
            db=db,
            organization_id=str(org_id),
            role_id="RECRUITER",
            email=invite_email,
            context=context,
            branch_id=str(branch_id),
            department_id=str(dept_id),
            team_id=str(team_id)
        )
        await db.commit()
        print(f"[OK] Created Invitation (ID: {invitation.id}, Token: {invitation.token}).")
        
        # Verify Audit Log for Invitation Creation
        res = await db.execute(select(OrganizationAuditLog).where(OrganizationAuditLog.target_resource_id == invitation.id))
        audit = res.scalars().first()
        assert audit.action == "INVITATION_CREATED"
        print("[OK] Audit Log captured INVITATION_CREATED.")
        
        # 3. Test Invitation Acceptance
        invited_user_id = uuid.uuid4()
        invited_user = User(
            id=invited_user_id,
            name="Bob",
            email=invite_email,
            password="hash",
            role="USER"
        )
        db.add(invited_user)
        await db.commit()
        
        accept_context = SecurityContext(user_id=str(invited_user_id), organization_id=str(org_id))
        member = await InvitationService.accept_invitation(
            db=db,
            token=invitation.token,
            user=invited_user,
            context=accept_context
        )
        await db.commit()
        print(f"[OK] Invitation Accepted -> Member created (ID: {member.id}).")
        assert member.team_id == team_id
        assert member.status == "ACTIVE"
        
        # Check if user's preferred workspace was set
        await db.refresh(invited_user)
        assert invited_user.preferred_workspace_team_id == team_id
        print("[OK] User's preferred workspace persisted on acceptance.")
        
        # 4. Directory Query
        res = await db.execute(select(OrganizationMember).where(OrganizationMember.organization_id == org_id))
        members = res.scalars().all()
        assert len(members) == 1
        print("[OK] Directory Service works.")

        print("SUCCESS! Sprint 2 Part 2 Architectural Verification passed.")

if __name__ == "__main__":
    asyncio.run(verify_sprint2_part2())
