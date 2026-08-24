from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from uuid import UUID

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User, OrganizationInvitation
from app.authorization import require_permissions
from app.services.invitation_service import InvitationService

router = APIRouter(prefix="/invitations", tags=["Invitations"])

class CreateInvitationRequest(BaseModel):
    organization_id: UUID
    email: str
    role_id: str
    branch_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    team_id: Optional[UUID] = None
    expires_in_days: int = 7

class AcceptInvitationRequest(BaseModel):
    token: str
    password: Optional[str] = None # For creating a new user if one doesn't exist

class StatusUpdateRequest(BaseModel):
    status: str # CANCELLED, REVOKED, DECLINED

@router.post("")
async def create_invitation(
    data: CreateInvitationRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["members:invite", "org:manage"]))
):
    context = request.state.security_context
    invitation = await InvitationService.create_invitation(
        db=db,
        organization_id=str(data.organization_id),
        role_id=data.role_id,
        email=data.email,
        context=context,
        branch_id=str(data.branch_id) if data.branch_id else None,
        department_id=str(data.department_id) if data.department_id else None,
        team_id=str(data.team_id) if data.team_id else None,
        expires_in_days=data.expires_in_days
    )
    await db.commit()
    return {"status": "success", "invitation_id": str(invitation.id), "token": invitation.token}

@router.post("/accept")
async def accept_invitation(
    data: AcceptInvitationRequest,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    context = request.state.security_context
    
    # Normally we'd extract the user from the current session or create a new user here using data.password
    # For now, we will require the user to be logged in and fallback to context.user_id
    if not context.user_id:
        raise HTTPException(status_code=401, detail="You must be logged in to accept an invitation")
        
    res = await db.execute(select(User).where(User.id == UUID(context.user_id)))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    try:
        member = await InvitationService.accept_invitation(db, data.token, user, context)
        await db.commit()
        return {"status": "success", "member_id": str(member.id)}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/{invitation_id}/status")
async def update_invitation_status(
    invitation_id: UUID,
    data: StatusUpdateRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["members:invite", "org:manage"]))
):
    context = request.state.security_context
    try:
        invitation = await InvitationService.update_status(db, str(invitation_id), data.status, context)
        await db.commit()
        return {"status": "success", "new_status": invitation.status}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("")
async def list_invitations(
    organization_id: UUID,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["members:manage", "org:manage"]))
):
    query = select(OrganizationInvitation).where(OrganizationInvitation.organization_id == organization_id)
    if status:
        query = query.where(OrganizationInvitation.status == status)
        
    res = await db.execute(query)
    invitations = res.scalars().all()
    
    return [
        {
            "id": str(i.id),
            "email": i.email,
            "role_id": i.role_id,
            "status": i.status,
            "expires_at": i.expires_at.isoformat(),
            "branch_id": str(i.branch_id) if i.branch_id else None,
            "department_id": str(i.department_id) if i.department_id else None,
            "team_id": str(i.team_id) if i.team_id else None
        } for i in invitations
    ]
