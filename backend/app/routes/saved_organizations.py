from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc
from pydantic import BaseModel
from typing import List
from uuid import UUID

from ..database import get_db
from ..dependencies import get_current_user
from ..models import User, Organization, SavedOrganization, SavedOrganizationEvent

router = APIRouter(prefix='/saved-companies', tags=['saved-organizations'])

class StatusUpdate(BaseModel):
    status: str

@router.get('/')
async def list_saved_companies(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail="Only applicants can save organizations")
        
    result = await db.execute(
        select(SavedOrganization)
        .where(SavedOrganization.user_id == current_user.id)
        .order_by(desc(SavedOrganization.updated_at))
    )
    
    saved_companies = result.scalars().all()
    return saved_companies

@router.post('/{organization_id}')
async def watch_company(
    organization_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail="Only applicants can save organizations")
        
    # Verify organization exists
    company_res = await db.execute(select(Organization).where(Organization.id == organization_id))
    organization = company_res.scalar_one_or_none()
    
    if not organization:
        raise HTTPException(status_code=404, detail=f"Organization {organization_id} not found in database")
        
    # Check if already saved
    existing_res = await db.execute(
        select(SavedOrganization)
        .where(and_(
            SavedOrganization.user_id == current_user.id,
            SavedOrganization.organization_id == organization_id
        ))
    )
    existing = existing_res.scalar_one_or_none()
    
    if existing:
        if existing.status == 'Removed by User':
            existing.status = 'Watching'
            db.add(existing)
            await db.commit()
            await db.refresh(existing)
            return existing
        return existing
        
    # Take baseline snapshot
    baseline = {
        'hiring_status': 'Actively Hiring', # Simplified
        'rating': organization.trust_score,
        'team_size': organization.team_size,
        'industry': organization.industry
    }
    
    saved = SavedOrganization(
        user_id=current_user.id,
        organization_id=organization_id,
        status='Watching',
        baseline_snapshot=baseline
    )
    
    db.add(saved)
    await db.commit()
    await db.refresh(saved)
    
    # Create initial event
    initial_event = SavedOrganizationEvent(
        saved_company_id=saved.id,
        event_type='watching_started',
        trigger_source='system',
        ai_explanation='You started watching this organization.'
    )
    db.add(initial_event)
    await db.commit()
    
    return saved

@router.patch('/{saved_id}/status')
async def update_status(
    saved_id: UUID,
    data: StatusUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(SavedOrganization).where(SavedOrganization.id == saved_id))
    saved = result.scalar_one_or_none()
    
    if not saved or saved.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Saved organization not found")
        
    old_status = saved.status
    saved.status = data.status
    db.add(saved)
    
    # Create event for status change
    event = SavedOrganizationEvent(
        saved_company_id=saved.id,
        event_type='status_changed',
        previous_value={'status': old_status},
        new_value={'status': data.status},
        trigger_source='system',
        ai_explanation=f"You updated watch status to {data.status}."
    )
    db.add(event)
    await db.commit()
    return saved

@router.get('/{saved_id}/events')
async def get_events(
    saved_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Verify ownership
    result = await db.execute(select(SavedOrganization).where(SavedOrganization.id == saved_id))
    saved = result.scalar_one_or_none()
    
    if not saved or saved.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Saved organization not found")
        
    events_res = await db.execute(
        select(SavedOrganizationEvent)
        .where(SavedOrganizationEvent.saved_company_id == saved_id)
        .order_by(desc(SavedOrganizationEvent.created_at))
    )
    return events_res.scalars().all()
