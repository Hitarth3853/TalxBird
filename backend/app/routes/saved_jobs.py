from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc
from sqlalchemy.orm import selectinload
from uuid import UUID
from datetime import datetime, timezone
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from ..database import get_db
from ..models import User, Job, Organization, SavedJob, SavedJobEvent
from ..dependencies import get_current_user

router = APIRouter(prefix="/saved-jobs", tags=["Saved Jobs"])

class StatusUpdateRequest(BaseModel):
    status: str # 'Watching', 'Archived', 'Applied', 'Closed', 'Expired', 'Removed by User'

@router.get("/")
async def get_saved_jobs(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieve all saved opportunities for the applicant."""
    # We want to join Job to get current details too, but SQLAlchemy selectinload works well.
    result = await db.execute(
        select(SavedJob)
        .options(selectinload(SavedJob.job))
        .where(SavedJob.user_id == current_user.id)
        .order_by(desc(SavedJob.updated_at))
    )
    saved_jobs = result.scalars().all()
    
    response = []
    for sj in saved_jobs:
        job = sj.job
        # We also need organization info, which might not be eager loaded. 
        # But for now, we can extract from baseline or job.
        response.append({
            "id": str(sj.id),
            "job_id": str(sj.job_id),
            "status": sj.status,
            "baseline_snapshot": sj.baseline_snapshot,
            "current_match_score": sj.current_match_score,
            "created_at": sj.created_at,
            "updated_at": sj.updated_at,
            "current_job": {
                "title": job.title,
                "organization": job.organization,
                "location": job.location,
                "type": job.type,
                "salary": job.salary,
                "status": job.status,
                "deadline": job.deadline
            } if job else None
        })
    return response

@router.post("/{job_id}")
async def save_job(job_id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Watch a job and create a baseline snapshot."""
    # Check if already saved
    existing_res = await db.execute(
        select(SavedJob).where(SavedJob.user_id == current_user.id, SavedJob.job_id == job_id)
    )
    existing = existing_res.scalar_one_or_none()
    if existing:
        # If it was removed, just restore it to Watching
        if existing.status == 'Removed by User':
            existing.status = 'Watching'
            existing.updated_at = datetime.now(timezone.utc)
            db.add(existing)
            
            # Log event
            event = SavedJobEvent(
                saved_job_id=existing.id,
                event_type="status_change",
                previous_value={"status": "Removed by User"},
                new_value={"status": "Watching"},
                trigger_source="user",
                ai_explanation="The applicant restored this opportunity to their watchlist."
            )
            db.add(event)
            await db.commit()
            return {"status": "restored", "id": str(existing.id)}
        return {"status": "exists", "id": str(existing.id)}

    # Fetch Job
    job_res = await db.execute(select(Job).where(Job.id == job_id))
    job = job_res.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Create baseline snapshot
    baseline = {
        "title": job.title,
        "organization": job.organization,
        "location": job.location,
        "salary": job.salary,
        "type": job.type,
        "requirements": job.requirements,
        "status": job.status,
        "deadline": job.deadline.isoformat() if job.deadline else None,
        "snapshot_timestamp": datetime.now(timezone.utc).isoformat()
    }

    new_saved_job = SavedJob(
        user_id=current_user.id,
        job_id=job.id,
        status='Watching',
        baseline_snapshot=baseline,
        current_match_score=None # To be calculated asynchronously by AI Agent
    )
    db.add(new_saved_job)
    await db.commit()
    await db.refresh(new_saved_job)

    # Initial Event
    event = SavedJobEvent(
        saved_job_id=new_saved_job.id,
        event_type="watched",
        previous_value=None,
        new_value={"status": "Watching"},
        trigger_source="user",
        ai_explanation="The applicant added this opportunity to their watchlist."
    )
    db.add(event)
    await db.commit()

    return {"status": "created", "id": str(new_saved_job.id)}

@router.patch("/{id}/status")
async def update_saved_job_status(id: UUID, req: StatusUpdateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Update watch status (e.g., Archive, Restore, Remove)."""
    res = await db.execute(
        select(SavedJob).where(SavedJob.id == id, SavedJob.user_id == current_user.id)
    )
    sj = res.scalar_one_or_none()
    if not sj:
        raise HTTPException(status_code=404, detail="Saved job not found")

    old_status = sj.status
    sj.status = req.status
    sj.updated_at = datetime.now(timezone.utc)
    db.add(sj)

    # Log event
    event = SavedJobEvent(
        saved_job_id=sj.id,
        event_type="status_change",
        previous_value={"status": old_status},
        new_value={"status": req.status},
        trigger_source="user",
        ai_explanation=f"The applicant changed the status from {old_status} to {req.status}."
    )
    db.add(event)
    await db.commit()
    return {"status": "updated"}

@router.get("/{id}/events")
async def get_saved_job_events(id: UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Retrieve chronological event history for a watched job."""
    # Ensure ownership
    res = await db.execute(
        select(SavedJob).where(SavedJob.id == id, SavedJob.user_id == current_user.id)
    )
    sj = res.scalar_one_or_none()
    if not sj:
        raise HTTPException(status_code=404, detail="Saved job not found")

    events_res = await db.execute(
        select(SavedJobEvent)
        .where(SavedJobEvent.saved_job_id == id)
        .order_by(desc(SavedJobEvent.created_at))
    )
    return events_res.scalars().all()
