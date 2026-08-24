from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..dependencies import get_current_user
from ..models import Report, User, Organization, Job
from ..schemas import ReportCreate, ReportResponse, ReportUpdate
from ..routes.organizations import update_company_trust_score

router = APIRouter(prefix='/reports', tags=['reports'])

@router.post('', response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
async def create_report(
    data: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Validate that the target exists
    if data.target_type == 'organization':
        stmt = select(Organization).where(Organization.id == data.target_id)
        result = await db.execute(stmt)
        target = result.scalar_one_or_none()
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    elif data.target_type == 'job':
        stmt = select(Job).where(Job.id == data.target_id)
        result = await db.execute(stmt)
        target = result.scalar_one_or_none()
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    elif data.target_type == 'user':
        stmt = select(User).where(User.id == data.target_id)
        result = await db.execute(stmt)
        target = result.scalar_one_or_none()
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid target type")

    new_report = Report(
        reporter_id=current_user.id,
        target_type=data.target_type.value if hasattr(data.target_type, 'value') else data.target_type,
        target_id=data.target_id,
        reason=data.reason.value if hasattr(data.reason, 'value') else data.reason,
        description=data.description,
        status='pending'
    )
    db.add(new_report)
    await db.commit()
    await db.refresh(new_report)
    
    if new_report.target_type in ['organization', 'company']:
        await update_company_trust_score(new_report.target_id, db)
        
    return new_report

@router.get('/admin', response_model=list[ReportResponse])
async def get_reports_admin(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'admin':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin privileges required")
    
    stmt = select(Report).order_by(Report.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()

@router.patch('/admin/{report_id}', response_model=ReportResponse)
async def update_report_admin(
    report_id: UUID,
    data: ReportUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'admin':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin privileges required")
    
    stmt = select(Report).where(Report.id == report_id)
    result = await db.execute(stmt)
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    
    if data.status not in ['resolved', 'dismissed']:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Status must be 'resolved' or 'dismissed'")
    
    report.status = data.status
    report.resolved_at = datetime.now(timezone.utc)
    report.resolved_by_id = current_user.id
    
    db.add(report)
    await db.commit()
    await db.refresh(report)
    
    if report.target_type in ['organization', 'company']:
        await update_company_trust_score(report.target_id, db)
        
    return report
