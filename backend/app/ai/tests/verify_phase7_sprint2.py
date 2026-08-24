import asyncio
import logging
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

# Mock imports
from app.database import engine, AsyncSessionLocal
from app.models import Base, User, Organization, OrganizationMember, Branch, Department, OrganizationAuditLog
from app.authorization import PermissionEngine
from app.security_context import SecurityContext

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Phase1_Sprint2_Test")

async def setup():
    logger.info("Setting up test database...")
    from sqlalchemy import text
    async with engine.begin() as conn:
        await conn.execute(text("DROP SCHEMA public CASCADE;"))
        await conn.execute(text("CREATE SCHEMA public;"))
        await conn.run_sync(Base.metadata.create_all)

async def run_tests():
    await setup()
    
    org_id = uuid.uuid4()
    owner_id = uuid.uuid4()
    branch_id = uuid.uuid4()
    dept_id = uuid.uuid4()
    
    logger.info("Test 1: Creating Organization and Owner")
    async with AsyncSessionLocal() as session:
        org = Organization(id=org_id, name="Test Enterprise", domain="test.com", verification_status="ENTERPRISE")
        owner = User(id=owner_id, name="Org Owner", email="owner@test.com", password="hash", role="OWNER")
        session.add_all([org, owner])
        
        member = OrganizationMember(
            id=uuid.uuid4(),
            organization_id=org_id,
            user_id=owner_id,
            role_id="OWNER",
            is_active=True
        )
        session.add(member)
        await session.commit()
    
    logger.info("Test 2: Verifying Permission Engine")
    context = SecurityContext(
        user_id=str(owner_id),
        organization_id=str(org_id),
        active_roles=["OWNER"],
        resolved_permissions=PermissionEngine.get_permissions_for_roles(["OWNER"])
    )
    
    has_manage_org = PermissionEngine.has_permission(context, "org:manage")
    has_manage_branch = PermissionEngine.has_permission(context, "branch:manage")
    assert has_manage_org is True, "Owner should have org:manage"
    assert has_manage_branch is True, "Owner should have branch:manage"
    logger.info("-> Permission Engine properly resolved OWNER permissions.")
    
    logger.info("Test 3: Creating Branch, Department and Audit Logging")
    from app.services.audit_service import OrganizationAuditService
    async with AsyncSessionLocal() as session:
        branch = Branch(id=branch_id, organization_id=org_id, name="HQ", location="San Francisco")
        dept = Department(id=dept_id, organization_id=org_id, branch_id=branch_id, name="Engineering")
        session.add_all([branch, dept])
        
        await OrganizationAuditService.log_action(
            session, str(org_id), "BRANCH_CREATED", context, "Branch", str(branch_id), new_values={"name": "HQ"}
        )
        await session.commit()
        
        # Verify Audit Log
        res = await session.execute(select(OrganizationAuditLog).where(OrganizationAuditLog.organization_id == org_id))
        logs = res.scalars().all()
        assert len(logs) == 1, "Audit log was not created"
        assert logs[0].action == "BRANCH_CREATED"
        assert logs[0].actor_id == owner_id
        logger.info("-> Audit log successfully created for BRANCH_CREATED.")
        
    logger.info("All Sprint 2 validations passed successfully!")

if __name__ == "__main__":
    asyncio.run(run_tests())
