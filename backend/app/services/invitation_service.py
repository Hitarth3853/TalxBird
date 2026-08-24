import uuid
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models import OrganizationInvitation, OrganizationMember, User
from app.security_context import SecurityContext
from app.services.audit_service import OrganizationAuditService

class InvitationService:
    @staticmethod
    def generate_token() -> str:
        return secrets.token_urlsafe(32)

    @classmethod
    async def create_invitation(
        cls,
        db: AsyncSession,
        organization_id: str,
        role_id: str,
        email: str,
        context: SecurityContext,
        branch_id: Optional[str] = None,
        department_id: Optional[str] = None,
        team_id: Optional[str] = None,
        expires_in_days: int = 7
    ) -> OrganizationInvitation:
        token = cls.generate_token()
        expires_at = datetime.now(timezone.utc) + timedelta(days=expires_in_days)
        
        invitation = OrganizationInvitation(
            id=uuid.uuid4(),
            organization_id=uuid.UUID(organization_id),
            branch_id=uuid.UUID(branch_id) if branch_id else None,
            department_id=uuid.UUID(department_id) if department_id else None,
            team_id=uuid.UUID(team_id) if team_id else None,
            role_id=role_id,
            inviter_id=uuid.UUID(context.user_id) if context.user_id else None,
            email=email,
            status='PENDING',
            token=token,
            expires_at=expires_at
        )
        
        db.add(invitation)
        
        # Log Audit Event
        await OrganizationAuditService.log_action(
            db=db,
            organization_id=organization_id,
            action="INVITATION_CREATED",
            context=context,
            target_resource="OrganizationInvitation",
            target_resource_id=str(invitation.id),
            new_values={
                "email": email,
                "role_id": role_id,
                "branch_id": branch_id,
                "department_id": department_id,
                "team_id": team_id
            }
        )
        
        return invitation

    @classmethod
    async def get_invitation_by_token(cls, db: AsyncSession, token: str) -> Optional[OrganizationInvitation]:
        res = await db.execute(select(OrganizationInvitation).where(OrganizationInvitation.token == token))
        return res.scalar_one_or_none()

    @classmethod
    async def accept_invitation(
        cls,
        db: AsyncSession,
        token: str,
        user: User,
        context: SecurityContext
    ) -> OrganizationMember:
        invitation = await cls.get_invitation_by_token(db, token)
        if not invitation:
            raise ValueError("Invalid invitation token")
            
        if invitation.status != 'PENDING':
            raise ValueError(f"Invitation is no longer valid (Status: {invitation.status})")
            
        if invitation.expires_at < datetime.now(timezone.utc):
            invitation.status = 'EXPIRED'
            db.add(invitation)
            raise ValueError("Invitation has expired")

        # Verify user email matches invitation (or allow override if logic demands, but generally enforce)
        if user.email.lower() != invitation.email.lower():
            raise ValueError("User email does not match invitation email")

        # Create OrganizationMember
        member = OrganizationMember(
            id=uuid.uuid4(),
            organization_id=invitation.organization_id,
            user_id=user.id,
            branch_id=invitation.branch_id,
            department_id=invitation.department_id,
            team_id=invitation.team_id,
            role_id=invitation.role_id,
            status='ACTIVE'
        )
        db.add(member)
        
        # Mark invitation as accepted
        invitation.status = 'ACCEPTED'
        db.add(invitation)
        
        # Update User's preferred workspace
        user.preferred_workspace_branch_id = invitation.branch_id
        user.preferred_workspace_department_id = invitation.department_id
        user.preferred_workspace_team_id = invitation.team_id
        db.add(user)

        # Audit Log
        await OrganizationAuditService.log_action(
            db=db,
            organization_id=str(invitation.organization_id),
            action="INVITATION_ACCEPTED",
            context=context,
            target_resource="OrganizationMember",
            target_resource_id=str(member.id),
            new_values={
                "user_id": str(user.id),
                "role_id": member.role_id
            }
        )
        
        return member

    @classmethod
    async def update_status(
        cls,
        db: AsyncSession,
        invitation_id: str,
        new_status: str,
        context: SecurityContext
    ) -> OrganizationInvitation:
        res = await db.execute(select(OrganizationInvitation).where(OrganizationInvitation.id == uuid.UUID(invitation_id)))
        invitation = res.scalar_one_or_none()
        if not invitation:
            raise ValueError("Invitation not found")
            
        old_status = invitation.status
        invitation.status = new_status
        db.add(invitation)
        
        await OrganizationAuditService.log_action(
            db=db,
            organization_id=str(invitation.organization_id),
            action=f"INVITATION_{new_status.upper()}",
            context=context,
            target_resource="OrganizationInvitation",
            target_resource_id=str(invitation.id),
            old_values={"status": old_status},
            new_values={"status": new_status}
        )
        return invitation
