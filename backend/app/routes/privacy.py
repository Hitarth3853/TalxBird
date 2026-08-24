from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from uuid import UUID, uuid4
from datetime import datetime, timezone

from app.database import get_db
from app.dependencies import get_current_user
from app.models import DataExportRequest

router = APIRouter(prefix="/privacy", tags=["Privacy Settings"])

@router.post("/export")
async def request_data_export(
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Triggers an asynchronous profile and organization data export.
    """
    context = getattr(request.state, 'security_context', None)
    if not context or not context.user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")

    new_request = DataExportRequest(
        id=uuid4(),
        user_id=UUID(context.user_id),
        status='PENDING'
    )
    
    db.add(new_request)
    await db.commit()
    await db.refresh(new_request)
    
    return {
        "status": "success", 
        "message": "Data export request initiated. You will be notified when it is ready.",
        "request_id": str(new_request.id)
    }

@router.get("/exports")
async def get_data_exports(
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieves previous data exports.
    """
    context = getattr(request.state, 'security_context', None)
    if not context or not context.user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")

    res = await db.execute(
        select(DataExportRequest)
        .where(DataExportRequest.user_id == UUID(context.user_id))
        .order_by(DataExportRequest.created_at.desc())
    )
    exports = res.scalars().all()
    
    return [
        {
            "id": str(e.id),
            "status": e.status,
            "export_url": e.export_url,
            "created_at": e.created_at.isoformat() if e.created_at else None,
            "expires_at": e.expires_at.isoformat() if e.expires_at else None
        } for e in exports
    ]
