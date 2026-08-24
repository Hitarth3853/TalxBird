from __future__ import annotations

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, and_, or_, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..ai import create_job_embedding, create_job_intelligence
from ..database import get_db
from ..dependencies import get_current_user, require_premium_recruiter
from ..models import Job, User, Application, SavedJob, SavedJobEvent, EventQueue
from ..authorization import require_permissions
from pydantic import BaseModel
from typing import Optional
from ..schemas import JobCreate, JobResponse
from ..services.resume_selection_agent import run_resume_selection

router = APIRouter(prefix='/jobs', tags=['jobs'])

class ResumeSelectionRequest(BaseModel):
    limit: int | str = 5

class JobUpdateRequest(BaseModel):
    title: Optional[str] = None
    location: Optional[str] = None
    type: Optional[str] = None
    salary: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    deadline: Optional[datetime] = None

# ── helper: build a per-job applicant count subquery ──────────────────────────
def _applicant_count_subq():
    """Returns a scalar subquery: count of applications for a given job id."""
    return (
        select(func.count(Application.id))
        .where(Application.job_id == Job.id)
        .correlate(Job)
        .scalar_subquery()
    )


def _job_to_dict(job: Job, applicants_count: int) -> dict:
    """Serialize a Job ORM row into a dict that matches JobResponse."""
    return {
        "id": job.id,
        "recruiter_id": job.recruiter_id,
        "organization_id": job.organization_id,
        "branch_id": job.branch_id,
        "department_id": job.department_id,
        "title": job.title,
        "company": job.organization.name if job.organization else None,
        "department": job.department.name if job.department else None,
        "location": job.location,
        "type": job.type,
        "salary": job.salary,
        "description": job.description,
        "requirements": job.requirements,
        "must_have_skills": (job.intelligence or {}).get("must_have_skills", []),
        "nice_to_have_skills": (job.intelligence or {}).get("nice_to_have_skills", []),
        "minimum_years_experience": (job.intelligence or {}).get("minimum_years_experience"),
        "responsibilities": job.responsibilities,
        "benefits": job.benefits,
        "deadline": job.deadline,
        "max_applicants": job.max_applicants,
        "posted_at": job.posted_at,
        "status": job.status,
        "engagement_state": job.engagement_state,
        "last_activity_at": job.last_activity_at,
        "hiring_health_score": job.hiring_health_score,
        "intelligence": job.intelligence,
        "applicants_count": applicants_count,
    }


@router.get('', response_model=list[JobResponse])
async def list_jobs(db: AsyncSession = Depends(get_db)):
    count_subq = _applicant_count_subq()
    result = await db.execute(
        select(Job, count_subq.label("applicants_count"))
        .where(
            and_(
                Job.status == 'active', 
                Job.deadline >= datetime.utcnow(),
                or_(
                    Job.max_applicants.is_(None),
                    count_subq < Job.max_applicants
                )
            )
        )
        .order_by(Job.hiring_health_score.desc().nulls_last(), Job.posted_at.desc())
    )
    rows = result.all()
    return [JobResponse(**_job_to_dict(job, cnt)) for job, cnt in rows]


@router.get('/recruiter/{recruiter_id}', response_model=list[JobResponse])
async def recruiter_jobs(recruiter_id: str, db: AsyncSession = Depends(get_db)):
    count_subq = _applicant_count_subq()
    result = await db.execute(
        select(Job, count_subq.label("applicants_count"))
        .where(Job.recruiter_id == recruiter_id)
        .order_by(Job.posted_at.desc())
    )
    rows = result.all()
    return [JobResponse(**_job_to_dict(job, cnt)) for job, cnt in rows]


@router.get('/{job_id}', response_model=JobResponse)
async def get_job(job_id: str, db: AsyncSession = Depends(get_db)):
    count_subq = _applicant_count_subq()
    result = await db.execute(
        select(Job, count_subq.label("applicants_count"))
        .where(Job.id == job_id)
    )
    row = result.one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail='Job not found')
    job, cnt = row
    return JobResponse(**_job_to_dict(job, cnt))


@router.post('', response_model=JobResponse, status_code=201)
async def create_job(
    data: JobCreate, 
    current_user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['job:create']))
):
    intelligence = create_job_intelligence(
        title=data.title,
        description=data.description,
        requirements=data.requirements,
        responsibilities=data.responsibilities,
        must_have_skills=data.must_have_skills,
        nice_to_have_skills=data.nice_to_have_skills,
        minimum_years_experience=data.minimum_years_experience,
    )
    job = Job(
        id=None,
        recruiter_id=current_user.id,
        title=data.title,
        organization_id=context.organization_id,
        branch_id=context.active_branch_id,
        department_id=context.active_department_id,
        location=data.location,
        type=data.type,
        salary=data.salary,
        description=data.description,
        requirements=data.requirements,
        responsibilities=data.responsibilities,
        benefits=data.benefits,
        embedding=create_job_embedding(data.description, data.requirements),
        intelligence=intelligence,
        deadline=data.deadline,
        max_applicants=data.max_applicants,
        status='active',
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)

    # Notify followers
    if context.organization_id:
        try:
            from ..models import OrganizationFollow, Notification
            followers_res = await db.execute(
                select(OrganizationFollow.candidate_id)
                .where(and_(OrganizationFollow.organization_id == context.organization_id, OrganizationFollow.notify_jobs == True))
            )
            follower_ids = [r[0] for r in followers_res.all()]
            for f_id in follower_ids:
                notif = Notification(
                    user_id=f_id,
                    title="New Job Opening",
                    message=f"{data.organization} posted a new job opening: {data.title}",
                    type="job",
                    read=False
                )
                db.add(notif)
            await db.commit()
        except Exception as e:
            print("Follower notification failed:", e)

    from ..matching_queue import enqueue_job_matching
    enqueue_job_matching(job.id)

    # Trigger scalable AI Hiring Network pipeline
    from ..services.department_agents import publish_new_job_event
    publish_new_job_event.delay(str(job.id))

    # Return with count = 0 (brand new job)
    return JobResponse(**_job_to_dict(job, 0))


@router.patch('/{job_id}', response_model=JobResponse)
async def update_job(
    job_id: str, 
    data: JobUpdateRequest, 
    current_user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['job:update']))
):
    
    # Fetch job
    count_subq = _applicant_count_subq()
    result = await db.execute(
        select(Job, count_subq.label("applicants_count")).where(Job.id == job_id, Job.organization_id == context.organization_id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail='Job not found or not owned by your organization')
    
    job, cnt = row
    
    updates = {}
    for field, value in data.dict(exclude_unset=True).items():
        old_val = getattr(job, field)
        if old_val != value:
            updates[field] = {"old": str(old_val), "new": str(value)}
            setattr(job, field, value)
            
    if not updates:
        return JobResponse(**_job_to_dict(job, cnt))
        
    await db.commit()
    await db.refresh(job)

    # Trigger SavedJobEvents for all watchers
    saved_jobs_res = await db.execute(select(SavedJob).where(SavedJob.job_id == job.id))
    watchers = saved_jobs_res.scalars().all()
    
    for sj in watchers:
        for field, changes in updates.items():
            event = SavedJobEvent(
                saved_job_id=sj.id,
                event_type=f"{field}_updated",
                previous_value={field: changes["old"]},
                new_value={field: changes["new"]},
                trigger_source="recruiter",
                ai_explanation=f"The recruiter updated the {field} of this opportunity."
            )
            db.add(event)
    
    if watchers and updates:
        # Push to AI orchestrator EventQueue to let AI analyze
        from ..services.agent_lifecycle.queue_manager import EventQueueManager
        await EventQueueManager.push_event(db, "job_updated", {"job_id": str(job.id), "updates": updates}, priority=1)
        
    # Record recruiter activity
    from ..services.hiring_intelligence_engine import HiringIntelligenceEngine
    await HiringIntelligenceEngine.record_activity(db, str(job.id), str(current_user.id), 'edited_job', updates)
        
    await db.commit()

    return JobResponse(**_job_to_dict(job, cnt))


@router.post('/{job_id}/resume-selection')
async def trigger_resume_selection(
    job_id: str, 
    req: ResumeSelectionRequest, 
    db: AsyncSession = Depends(get_db), 
    user: User = Depends(require_premium_recruiter)
):
        
    try:
        task_id = await run_resume_selection(db, job_id, req.limit)
        
        # Record recruiter activity
        from ..services.hiring_intelligence_engine import HiringIntelligenceEngine
        await HiringIntelligenceEngine.record_activity(db, job_id, str(user.id), 'ran_resume_selection', {'limit': req.limit})
        
        return {"success": True, "shortlisted_count": req.limit, "task_id": task_id, "shortlisted_ids": []}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Selection agent failed: {str(e)}")

@router.post('/{job_id}/views', status_code=201)
async def record_job_view(
    job_id: str,
    data: dict, # using raw dict to accept optional source, campaign, visitor_hash
    db: AsyncSession = Depends(get_db)
):
    from ..models import JobViewEvent
    # Ensure job exists
    job_res = await db.execute(select(Job).where(Job.id == job_id))
    if not job_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail='Job not found')

    source = data.get("source") or "Direct"
    campaign = data.get("campaign")
    visitor_hash = data.get("visitor_hash")

    event = JobViewEvent(
        job_id=job_id,
        source=source,
        campaign=campaign,
        visitor_hash=visitor_hash
    )
    db.add(event)
    await db.commit()
    return {"success": True}

@router.get('/{job_id}/source-analytics')
async def get_source_analytics(
    job_id: str,
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['job:read']))
):
    from ..models import JobViewEvent, Application, Match
    
    # 1. Aggregate views (impressions/clicks)
    # Total views = impressions, unique visitor_hash = clicks. Since we are simplifying, we'll return views as clicks and applications etc.
    views_res = await db.execute(
        select(JobViewEvent.source, JobViewEvent.campaign, func.count(JobViewEvent.id))
        .where(JobViewEvent.job_id == job_id)
        .group_by(JobViewEvent.source, JobViewEvent.campaign)
    )
    views_data = views_res.all()

    # 2. Aggregate applications
    apps_res = await db.execute(
        select(Application.source, Application.campaign, func.count(Application.id))
        .where(Application.job_id == job_id)
        .group_by(Application.source, Application.campaign)
    )
    apps_data = apps_res.all()

    # 3. Aggregate statuses (interviews, offers, hires)
    status_res = await db.execute(
        select(Application.source, Application.campaign, Application.status, func.count(Application.id))
        .where(Application.job_id == job_id, Application.status.in_(['interviewed', 'selected', 'hired']))
        .group_by(Application.source, Application.campaign, Application.status)
    )
    status_data = status_res.all()

    # 4. Average Match Score per source
    match_res = await db.execute(
        select(Application.source, Application.campaign, func.avg(Match.score))
        .select_from(Application)
        .join(Match, and_(Match.job_id == Application.job_id, Match.applicant_id == Application.applicant_id))
        .where(Application.job_id == job_id)
        .group_by(Application.source, Application.campaign)
    )
    match_data = match_res.all()

    # Consolidate data
    sources_map = {}
    
    def get_key(source, campaign):
        s = source or "Direct"
        c = campaign or ""
        return f"{s}::{c}"

    for src, cmp, count in views_data:
        k = get_key(src, cmp)
        if k not in sources_map:
            sources_map[k] = {"source": src or "Direct", "campaign": cmp, "impressions": 0, "clicks": 0, "applications": 0, "interviews": 0, "offers": 0, "hires": 0, "avg_match_score": None}
        sources_map[k]["impressions"] += count
        sources_map[k]["clicks"] += count

    for src, cmp, count in apps_data:
        k = get_key(src, cmp)
        if k not in sources_map:
            sources_map[k] = {"source": src or "Direct", "campaign": cmp, "impressions": 0, "clicks": 0, "applications": 0, "interviews": 0, "offers": 0, "hires": 0, "avg_match_score": None}
        sources_map[k]["applications"] += count

    for src, cmp, status, count in status_data:
        k = get_key(src, cmp)
        if k not in sources_map:
            sources_map[k] = {"source": src or "Direct", "campaign": cmp, "impressions": 0, "clicks": 0, "applications": 0, "interviews": 0, "offers": 0, "hires": 0, "avg_match_score": None}
        if status == 'interviewed':
            sources_map[k]["interviews"] += count
        elif status == 'selected':
            sources_map[k]["offers"] += count
        elif status == 'hired':
            sources_map[k]["hires"] += count

    for src, cmp, avg_score in match_data:
        k = get_key(src, cmp)
        if k in sources_map and avg_score is not None:
            sources_map[k]["avg_match_score"] = float(avg_score)

    results = []
    for k, v in sources_map.items():
        v["conversion_rate"] = round((v["applications"] / v["clicks"]) * 100, 2) if v["clicks"] > 0 else 0
        results.append(v)

    return results
