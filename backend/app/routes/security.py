from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, and_
from uuid import UUID
from datetime import datetime, timezone

from app.database import get_db
from app.dependencies import get_current_user
from app.models import UserSession

router = APIRouter(prefix="/security", tags=["Security Settings"])

@router.get("/sessions")
async def get_active_sessions(
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Returns all active sessions for the current user.
    """
    context = getattr(request.state, 'security_context', None)
    if not context or not context.user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")

    res = await db.execute(
        select(UserSession)
        .where(
            and_(
                UserSession.user_id == UUID(context.user_id),
                UserSession.is_revoked == False,
                UserSession.expires_at > datetime.now(timezone.utc)
            )
        )
        .order_by(UserSession.last_active.desc())
    )
    sessions = res.scalars().all()
    
    return [
        {
            "id": str(s.id),
            "device_info": s.device_info,
            "ip_address": s.ip_address,
            "last_active": s.last_active.isoformat() if s.last_active else None,
            "created_at": s.created_at.isoformat() if s.created_at else None
        } for s in sessions
    ]

@router.post("/sessions/{session_id}/revoke")
async def revoke_session(
    session_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Revokes a specific session.
    """
    context = getattr(request.state, 'security_context', None)
    if not context or not context.user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")

    res = await db.execute(
        select(UserSession)
        .where(
            and_(
                UserSession.id == session_id,
                UserSession.user_id == UUID(context.user_id)
            )
        )
    )
    session = res.scalar_one_or_none()
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    session.is_revoked = True
    await db.commit()
    
    return {"status": "success"}

@router.post("/sessions/revoke-all")
async def revoke_all_other_sessions(
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Revokes all sessions EXCEPT the current one (if possible to determine).
    For simplicity, we'll revoke all. Frontend must handle the current session logout if affected.
    """
    context = getattr(request.state, 'security_context', None)
    if not context or not context.user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    # We don't easily have the current session_id in the security_context without matching refresh tokens.
    # So we'll just revoke everything for now, which is a hard "log out everywhere".
    await db.execute(
        update(UserSession)
        .where(UserSession.user_id == UUID(context.user_id))
        .values(is_revoked=True)
    )
    await db.commit()
    
    return {"status": "success"}
