from __future__ import annotations

import json
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..database import get_db
from ..dependencies import get_current_user
from ..authorization import require_permissions
from ..models import Project, ProjectInvite, ProjectInterest, ProjectReview, User, Notification

router = APIRouter(prefix='/projects', tags=['projects'])

MIN_PROJECT_BUDGET = 50.0  # Section 5


class TargetRequirements(BaseModel):
    industry: Optional[str] = None
    specialization: Optional[str] = None
    experience_level: Optional[str] = None
    work_preference: Optional[str] = None
    work_mode: Optional[str] = None
    availability: Optional[str] = None
    required_skills: List[str] = []

class ProjectEstimateRequest(BaseModel):
    target_requirements: TargetRequirements

class ProjectCreate(BaseModel):

    title: str
    description: str
    budget: float
    duration_days: int = 5
    visibility_mode: str = 'invite_only'
    match_limit: int = 10
    window_duration_hours: int = 24
    target_requirements: Optional[TargetRequirements] = None

class ProjectUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    budget: float | None = None
    duration_days: int | None = None
    visibility_mode: str | None = None

class ProjectInterestSubmit(BaseModel):
    hours_per_day: int
    start_date: datetime
    pitch: str
    supporting_links: Optional[List[str]] = None

class ProjectReviewCreate(BaseModel):
    reviewee_id: UUID
    rating: int = Field(..., ge=1, le=5)
    feedback: str

def calculate_project_match_score(project: Project, candidate: User) -> dict:
    profile = candidate.profile or {}
    skills = profile.get('skills') or []
    about = profile.get('about') or ''
    experience_text = profile.get('experience') or ''
    
    timezone = profile.get('timezone') or 'UTC'
    available_hours = profile.get('available_hours_per_day') or 8
    available_start = profile.get('available_start_date') or ''
    hourly_rate = profile.get('hourly_rate') or 0.0

    # 1. Skills Score (0 - 100)
    project_text = f"{project.title} {project.description}".lower()
    matched_skills = []
    for s in skills:
        if s and s.lower() in project_text:
            matched_skills.append(s)
    
    if skills:
        skills_score = min(100.0, (len(matched_skills) / max(1, len(skills))) * 100.0 + 30.0)
    else:
        skills_score = 50.0

    if not matched_skills:
        skills_score = 20.0
    else:
        skills_score = min(100.0, 50.0 + (len(matched_skills) * 15.0))

    # 2. Experience Score (0 - 100)
    ai_agent = profile.get('ai_agent') or {}
    years_exp = ai_agent.get('years_experience') or 2
    experience_score = min(100.0, 50.0 + (years_exp * 8.0))

    # 3. Education Score (0 - 100)
    education_text = (profile.get('education') or '').lower()
    if 'bachelor' in education_text or 'degree' in education_text or 'computer' in education_text:
        education_score = 90.0
    elif 'master' in education_text:
        education_score = 100.0
    else:
        education_score = 70.0

    # 4. Availability Score (0 - 100)
    availability_score = min(100.0, (available_hours / 6.0) * 100.0)
    
    # 5. Semantic / Budget & Rate Score (0 - 100)
    project_duration = project.duration_days or 5
    expected_total_hours = project_duration * min(available_hours, 8)
    expected_cost = hourly_rate * expected_total_hours
    
    if expected_cost <= project.budget:
        budget_score = 100.0
    else:
        excess_ratio = expected_cost / max(1.0, project.budget)
        budget_score = max(30.0, 100.0 - (excess_ratio - 1.0) * 50.0)

    # Timezone overlap
    timezone_score = 100.0
    candidate_offset = 0.0
    try:
        if timezone and ('GMT' in timezone or 'UTC' in timezone):
            offset_str = timezone.replace('GMT', '').replace('UTC', '').strip()
            if offset_str.startswith('+'):
                candidate_offset = float(offset_str[1:])
            elif offset_str.startswith('-'):
                candidate_offset = -float(offset_str[1:])
    except Exception:
        pass
        
    offset_diff = abs(candidate_offset - 0.0)
    if offset_diff <= 4.0:
        timezone_score = 100.0
    else:
        timezone_score = max(50.0, 100.0 - (offset_diff - 4.0) * 8.0)

    semantic_score = min(100.0, (skills_score + budget_score + timezone_score) / 3.0)

    # 6. Overall Match Score
    overall_match_score = (
        skills_score * 0.30 +
        experience_score * 0.20 +
        education_score * 0.10 +
        availability_score * 0.20 +
        semantic_score * 0.20
    )
    
    return {
        'skills_score': round(skills_score, 1),
        'experience_score': round(experience_score, 1),
        'education_score': round(education_score, 1),
        'availability_score': round(availability_score, 1),
        'semantic_score': round(semantic_score, 1),
        'overall_match_score': round(overall_match_score, 1)
    }

async def dispatch_next_invitation_wave(project_id: UUID, wave_number: int, limit: int, db: AsyncSession) -> int:
    proj_res = await db.execute(select(Project).where(Project.id == project_id))
    project = proj_res.scalar_one_or_none()
    if not project:
        return 0

    # Get already invited candidate IDs
    invited_res = await db.execute(select(ProjectInvite.candidate_id).where(ProjectInvite.project_id == project_id))
    invited_ids = {r[0] for r in invited_res.all()}

    # Get all candidates
    candidates_res = await db.execute(select(User).where(User.role == 'applicant'))
    candidates = candidates_res.scalars().all()

    scored_candidates = []
    reqs = project.target_requirements or {}

    for c in candidates:
        if c.id in invited_ids:
            continue
            
        profile = c.profile or {}
        
        ind = reqs.get('industry')
        if ind and ind not in profile.get('preferred_industries', []): continue
            
        spec = reqs.get('specialization')
        if spec and spec not in profile.get('career_categories', []) and spec != profile.get('preferred_role'): continue
            
        wm = reqs.get('work_mode')
        if wm and wm != profile.get('work_mode', 'Remote'): continue
            
        wp = reqs.get('work_preference')
        if wp and wp != profile.get('employment_type'): continue
            
        el = reqs.get('experience_level')
        if el and el != profile.get('experience_level'): continue
            
        av = reqs.get('availability')
        if av and av != profile.get('notice_period'): continue
            
        r_skills = reqs.get('required_skills', [])
        if r_skills:
            cand_skills = [s.lower() for s in profile.get('skills', []) if s]
            if not all(rs.lower() in cand_skills for rs in r_skills): continue

        # Skip candidates with >= 5 active project invitations (Section 6)
        active_invs_res = await db.execute(
            select(func.count(ProjectInvite.id))
            .where(
                and_(
                    ProjectInvite.candidate_id == c.id,
                    ProjectInvite.is_active == True,
                    ProjectInvite.status.in_(['INVITED', 'VIEWED', 'INTEREST_SUBMITTED', 'INTERVIEWING'])
                )
            )
        )
        active_count = active_invs_res.scalar() or 0
        if active_count >= 5:
            continue

        scores = calculate_project_match_score(project, c)
        scored_candidates.append((c, scores))

    # Sort by overall match score desc
    scored_candidates.sort(key=lambda x: x[1]['overall_match_score'], reverse=True)
    wave_invites = scored_candidates[:limit]

    count = 0
    for cand, scores in wave_invites:
        invite = ProjectInvite(
            project_id=project_id,
            candidate_id=cand.id,
            wave_number=wave_number,
            skills_score=scores['skills_score'],
            experience_score=scores['experience_score'],
            education_score=scores['education_score'],
            availability_score=scores['availability_score'],
            semantic_score=scores['semantic_score'],
            overall_match_score=scores['overall_match_score'],
            status='INVITED',
            is_active=True
        )
        db.add(invite)
        
        # Send Notification
        notif = Notification(
            user_id=cand.id,
            title="New Project Gig Invitation",
            message=f"You have been invited to apply to a short-term project: {project.title}",
            type="system",
            read=False
        )
        db.add(notif)
        count += 1

    await db.commit()
    return count


@router.post('/estimate', response_model=dict)
async def estimate_candidates(
    data: ProjectEstimateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can estimate candidates')

    candidates_res = await db.execute(select(User).where(User.role == 'applicant'))
    candidates = candidates_res.scalars().all()

    reqs = data.target_requirements
    count = 0
    for c in candidates:
        profile = c.profile or {}
        
        if reqs.industry and reqs.industry not in profile.get('preferred_industries', []):
            continue
        if reqs.specialization and reqs.specialization not in profile.get('career_categories', []) and reqs.specialization != profile.get('preferred_role'):
            continue
        if reqs.work_mode and reqs.work_mode != profile.get('work_mode', 'Remote'):
            continue
        if reqs.work_preference and reqs.work_preference != profile.get('employment_type'):
            continue
        if reqs.experience_level and reqs.experience_level != profile.get('experience_level'):
            continue
        if reqs.availability and reqs.availability != profile.get('notice_period'):
            continue
        if reqs.required_skills:
            cand_skills = [s.lower() for s in profile.get('skills', []) if s]
            if not all(rs.lower() in cand_skills for rs in reqs.required_skills):
                continue
                
        count += 1

    return {"eligible_count": count}

@router.post('/', response_model=dict, status_code=201)
async def create_project(
    data: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['job:create']))
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can create projects')

    if data.duration_days < 1:
        raise HTTPException(status_code=400, detail='Duration must be at least 1 day')

    if data.budget < MIN_PROJECT_BUDGET:
        raise HTTPException(
            status_code=400,
            detail=f'Project budget must be at least ${MIN_PROJECT_BUDGET:.2f}'
        )

    # Pricing logic constraints (Section 14)
    profile = current_user.profile or {}
    subscription_plan = profile.get('plan', 'free').lower()
    
    if subscription_plan == 'free':
        match_limit = 5
    elif subscription_plan == 'pro':
        match_limit = 25
    else:
        match_limit = min(data.match_limit, 50)

    now = datetime.utcnow()
    expires = now + timedelta(hours=data.window_duration_hours)

    project = Project(
        recruiter_id=current_user.id,
        organization_id=context.organization_id,
        title=data.title,
        description=data.description,
        budget=data.budget,
        duration_days=data.duration_days,
        visibility_mode=data.visibility_mode,
        target_requirements=data.target_requirements.dict() if data.target_requirements else None,
        status='ACTIVE',
        created_at=now,
        expires_at=expires
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)

    # Notify followers if visibility is public / hybrid
    if project.visibility_mode != 'invite_only' and context.organization_id:
        try:
            from ..models import OrganizationFollow
            followers_res = await db.execute(
                select(OrganizationFollow.candidate_id)
                .where(and_(OrganizationFollow.organization_id == context.organization_id, OrganizationFollow.notify_projects == True))
            )
            follower_ids = [r[0] for r in followers_res.all()]
            comp_name = (current_user.profile or {}).get('companyName', 'A organization you follow')
            for f_id in follower_ids:
                notif = Notification(
                    user_id=f_id,
                    title="New Project Gig Sourcing",
                    message=f"{comp_name} posted a new project contribution gig: {project.title}",
                    type="system",
                    read=False
                )
                db.add(notif)
            await db.commit()
        except Exception as e:
            print("Follower notification failed:", e)

    # Dispatch Wave 1 AI Matches
    invited_count = await dispatch_next_invitation_wave(
        project_id=project.id,
        wave_number=1,
        limit=match_limit,
        db=db
    )

    return {
        'id': str(project.id),
        'title': project.title,
        'description': project.description,
        'budget': project.budget,
        'duration_days': project.duration_days,
        'visibility_mode': project.visibility_mode,
        'status': project.status,
        'expires_at': project.expires_at.isoformat(),
        'invited_count': invited_count
    }

@router.patch('/{id}', response_model=dict)
async def update_project(
    id: UUID,
    data: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['job:update']))
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can edit projects')

    result = await db.execute(select(Project).where(Project.id == id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')

    if str(project.organization_id) != str(context.organization_id):
        raise HTTPException(status_code=403, detail='You can only edit projects in your organization')

    now = datetime.utcnow()
    created_at_naive = project.created_at.replace(tzinfo=None) if project.created_at else now
    if now - created_at_naive > timedelta(hours=1):
        raise HTTPException(status_code=400, detail='Cannot edit project gig after 1 hour of posting')

    if data.title is not None:
        project.title = data.title
    if data.description is not None:
        project.description = data.description
    if data.budget is not None:
        if data.budget < MIN_PROJECT_BUDGET:
            raise HTTPException(
                status_code=400,
                detail=f'Project budget must be at least ${MIN_PROJECT_BUDGET:.2f}'
            )
        project.budget = data.budget
    if data.duration_days is not None:
        if data.duration_days < 1:
            raise HTTPException(status_code=400, detail='Duration must be at least 1 day')
        project.duration_days = data.duration_days
    if data.visibility_mode is not None:
        project.visibility_mode = data.visibility_mode

    db.add(project)
    await db.commit()
    await db.refresh(project)

    return {
        'id': str(project.id),
        'title': project.title,
        'description': project.description,
        'budget': project.budget,
        'duration_days': project.duration_days,
        'visibility_mode': project.visibility_mode,
        'status': project.status,
        'created_at': project.created_at.isoformat(),
        'expires_at': project.expires_at.isoformat()
    }

@router.get('/recruiter', response_model=List[dict])
async def list_recruiter_projects(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['job:read']))
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Forbidden')

    result = await db.execute(
        select(Project)
        .where(Project.organization_id == context.organization_id)
        .order_by(Project.created_at.desc())
    )
    projects = result.scalars().all()

    resp = []
    for p in projects:
        invites_res = await db.execute(
            select(ProjectInvite.status).where(ProjectInvite.project_id == p.id)
        )
        invites_statuses = invites_res.scalars().all()
        
        analytics = {
            'total_invited': len(invites_statuses),
            'pending_response': len([s for s in invites_statuses if s in ['INVITED', 'VIEWED']]),
            'accepted': len([s for s in invites_statuses if s == 'ACCEPTED']),
            'rejected': len([s for s in invites_statuses if s == 'REJECTED']),
            'pitch_submitted': len([s for s in invites_statuses if s == 'INTEREST_SUBMITTED'])
        }

        resp.append({
            'id': str(p.id),
            'title': p.title,
            'description': p.description,
            'budget': p.budget,
            'duration_days': p.duration_days,
            'visibility_mode': p.visibility_mode,
            'status': p.status,
            'created_at': p.created_at.isoformat(),
            'expires_at': p.expires_at.isoformat(),
            'invited_count': analytics['total_invited'], # kept for backwards compatibility
            'interested_count': analytics['pitch_submitted'], # kept for backwards compatibility
            'analytics': analytics
        })

    return resp

@router.get('/invitations', response_model=List[dict])
async def list_candidate_invitations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail='Forbidden')

    # Get invites for the current candidate
    result = await db.execute(
        select(ProjectInvite)
        .where(ProjectInvite.candidate_id == current_user.id)
        .options(selectinload(ProjectInvite.project))
        .order_by(ProjectInvite.invite_sent_at.desc())
    )
    invites = result.scalars().all()

    resp = []
    for i in invites:
        if not i.project:
            continue
        
        # Calculate time remaining
        now = datetime.utcnow()
        time_remaining = max(0, (i.project.expires_at - now).total_seconds())

        resp.append({
            'invite_id': str(i.id),
            'project_id': str(i.project_id),
            'title': i.project.title,
            'description': i.project.description,
            'budget': i.project.budget,
            'duration_days': i.project.duration_days,
            'visibility_mode': i.project.visibility_mode,
            'score': round(i.overall_match_score),
            'status': i.status,
            'time_remaining': time_remaining,
            'expires_at': i.project.expires_at.isoformat(),
            'skills_score': i.skills_score,
            'experience_score': i.experience_score,
            'education_score': i.education_score,
            'availability_score': i.availability_score,
            'semantic_score': i.semantic_score,
            'wave_number': i.wave_number
        })
    return resp

@router.get('/{id}', response_model=dict)
async def get_project_details(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Project)
        .where(Project.id == id)
        .options(selectinload(Project.invites))
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')

    # Access control (Section 8)
    if project.recruiter_id != current_user.id:
        if project.visibility_mode == 'invite_only':
            invite_res = await db.execute(
                select(ProjectInvite).where(
                    and_(
                        ProjectInvite.project_id == id,
                        ProjectInvite.candidate_id == current_user.id
                    )
                )
            )
            invite = invite_res.scalar_one_or_none()
            if not invite:
                raise HTTPException(
                    status_code=403,
                    detail='Access Denied: This project contribution is invite-only.'
                )
            
            # If candidate viewed it, track viewed_at (Section 3)
            if invite.status == 'INVITED':
                invite.status = 'VIEWED'
                invite.viewed_at = datetime.utcnow()
                db.add(invite)
                await db.commit()

    return {
        'id': str(project.id),
        'title': project.title,
        'description': project.description,
        'budget': project.budget,
        'duration_days': project.duration_days,
        'visibility_mode': project.visibility_mode,
        'status': project.status,
        'expires_at': project.expires_at.isoformat()
    }

@router.post('/{id}/interest', response_model=dict)
async def submit_project_interest(
    id: UUID,
    data: ProjectInterestSubmit,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail='Only applicants can submit interest')

    result = await db.execute(select(Project).where(Project.id == id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')

    # Access control (Section 8)
    invite_res = await db.execute(
        select(ProjectInvite).where(
            and_(
                ProjectInvite.project_id == id,
                ProjectInvite.candidate_id == current_user.id
            )
        )
    )
    invite = invite_res.scalar_one_or_none()
    
    if project.visibility_mode == 'invite_only' and not invite:
        raise HTTPException(
            status_code=403,
            detail='Access Denied: You must be invited to submit interest.'
        )

    if invite and invite.status not in ['ACCEPTED', 'INTEREST_SUBMITTED']:
        raise HTTPException(
            status_code=403,
            detail='You must accept the invitation before submitting a pitch.'
        )

    # Validate active invitation limit (Section 6)
    active_invs_res = await db.execute(
        select(func.count(ProjectInvite.id))
        .where(
            and_(
                ProjectInvite.candidate_id == current_user.id,
                ProjectInvite.is_active == True,
                ProjectInvite.status.in_(['INVITED', 'VIEWED', 'ACCEPTED', 'INTEREST_SUBMITTED', 'INTERVIEWING'])
            )
        )
    )
    active_count = active_invs_res.scalar() or 0
    if active_count > 5:
        raise HTTPException(
            status_code=400,
            detail='You have reached your limit of 5 active project contributions.'
        )

    now = datetime.utcnow()
    interest = ProjectInterest(
        project_id=id,
        candidate_id=current_user.id,
        availability=data.start_date,
        hours_per_day=data.hours_per_day,
        start_date=data.start_date,
        pitch=data.pitch,
        supporting_links=data.supporting_links,
        status='PENDING',
        created_at=now
    )
    db.add(interest)

    if invite:
        invite.status = 'INTEREST_SUBMITTED'
        invite.interest_submitted_at = now
        db.add(invite)

    # Notify Recruiter
    notif = Notification(
        user_id=project.recruiter_id,
        title="Candidate Submitted Interest",
        message=f"{current_user.name} is ready to contribute to project: {project.title}",
        type="system",
        read=False
    )
    db.add(notif)
    await db.commit()

    return {'status': 'success', 'message': 'Interest submitted successfully'}

@router.post('/{id}/accept-invite')
async def accept_project_invite(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail='Only applicants can accept invites')

    invite_res = await db.execute(
        select(ProjectInvite).where(
            and_(
                ProjectInvite.project_id == id,
                ProjectInvite.candidate_id == current_user.id
            )
        )
    )
    invite = invite_res.scalar_one_or_none()
    
    if not invite:
        raise HTTPException(status_code=404, detail='Invite not found')
        
    if invite.status not in ['INVITED', 'VIEWED']:
        raise HTTPException(status_code=400, detail=f'Cannot accept invite from status: {invite.status}')

    invite.status = 'ACCEPTED'
    db.add(invite)
    await db.commit()
    
    return {'status': 'success', 'message': 'Invitation accepted'}

@router.post('/{id}/reject-invite')
async def reject_project_invite(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail='Only applicants can reject invites')

    invite_res = await db.execute(
        select(ProjectInvite).where(
            and_(
                ProjectInvite.project_id == id,
                ProjectInvite.candidate_id == current_user.id
            )
        )
    )
    invite = invite_res.scalar_one_or_none()
    
    if not invite:
        raise HTTPException(status_code=404, detail='Invite not found')
        
    if invite.status not in ['INVITED', 'VIEWED']:
        raise HTTPException(status_code=400, detail=f'Cannot reject invite from status: {invite.status}')

    invite.status = 'REJECTED'
    invite.is_active = False
    db.add(invite)
    await db.commit()
    
    return {'status': 'success', 'message': 'Invitation rejected'}

@router.get('/{id}/interested', response_model=List[dict])
async def list_interested_candidates(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['candidate:read']))
):
    proj_res = await db.execute(select(Project).where(Project.id == id))
    project = proj_res.scalar_one_or_none()
    if not project or str(project.organization_id) != str(context.organization_id):
        raise HTTPException(status_code=403, detail='Forbidden')

    # Fetch candidate submissions
    result = await db.execute(
        select(ProjectInterest)
        .where(ProjectInterest.project_id == id)
        .options(selectinload(ProjectInterest.candidate))
    )
    interests = result.scalars().all()

    resp = []
    for interest in interests:
        candidate = interest.candidate
        if not candidate:
            continue
        
        # Get invite to show matching scores
        invite_res = await db.execute(
            select(ProjectInvite).where(
                and_(
                    ProjectInvite.project_id == id,
                    ProjectInvite.candidate_id == candidate.id
                )
            )
        )
        invite = invite_res.scalar_one_or_none()

        profile = candidate.profile or {}
        ai_agent = profile.get('ai_agent', {})
        resume = profile.get('resume', None)

        resp.append({
            'interest_id': str(interest.id),
            'invite_id': str(invite.id) if invite else None,
            'candidate_id': str(candidate.id),
            'name': candidate.name,
            'email': candidate.email,
            'phone': profile.get('phone', ''),
            'timezone': profile.get('timezone', 'UTC'),
            'skills': profile.get('skills', []),
            'resume': resume,
            'pitch': interest.pitch,
            'supporting_links': interest.supporting_links,
            'hours_per_day': interest.hours_per_day,
            'start_date': interest.start_date.isoformat(),
            'status': interest.status,
            'overall_match_score': round(invite.overall_match_score) if invite else 70,
            'skills_score': invite.skills_score if invite else 70,
            'experience_score': invite.experience_score if invite else 70,
            'education_score': invite.education_score if invite else 70,
            'availability_score': invite.availability_score if invite else 70,
            'semantic_score': invite.semantic_score if invite else 70,
        })
    return resp

@router.patch('/invites/{invite_id}/decision', response_model=dict)
async def update_invite_decision(
    invite_id: UUID,
    status: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Forbidden')

    # Get the invite
    invite_res = await db.execute(
        select(ProjectInvite)
        .where(ProjectInvite.id == invite_id)
        .options(selectinload(ProjectInvite.project))
    )
    invite = invite_res.scalar_one_or_none()
    if not invite or not invite.project or invite.project.recruiter_id != current_user.id:
        raise HTTPException(status_code=404, detail='Invitation record not found')

    if status not in ['HIRED', 'REJECTED']:
        raise HTTPException(status_code=400, detail='Invalid decision status')

    now = datetime.utcnow()
    invite.status = status
    if status == 'HIRED':
        invite.hired_at = now
        invite.is_active = False  # Deactivate active invitation
        invite.project.status = 'COMPLETED'  # Mark project as completed since we hired 1 person (objective)
        db.add(invite.project)
    else:
        invite.is_active = False

    db.add(invite)

    # Sync corresponding ProjectInterest status
    interest_res = await db.execute(
        select(ProjectInterest).where(
            and_(
                ProjectInterest.project_id == invite.project_id,
                ProjectInterest.candidate_id == invite.candidate_id
            )
        )
    )
    interest = interest_res.scalar_one_or_none()
    if interest:
        interest.status = status
        db.add(interest)

    # Send Notification to Candidate
    notif = Notification(
        user_id=invite.candidate_id,
        title=f"Project Decision: {status.capitalize()}",
        message=f"You have been {status.lower()} for the project: {invite.project.title}",
        type="system",
        read=False
    )
    db.add(notif)
    await db.commit()

    return {'status': 'success', 'decision': status}

@router.post('/{id}/review', response_model=dict)
async def create_project_review(
    id: UUID,
    data: ProjectReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    proj_res = await db.execute(select(Project).where(Project.id == id))
    project = proj_res.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')

    # Verify user is participant in project (recruiter or hired candidate)
    is_recruiter = project.recruiter_id == current_user.id
    
    # Check if this candidate was hired
    hired_invite_res = await db.execute(
        select(ProjectInvite).where(
            and_(
                ProjectInvite.project_id == id,
                ProjectInvite.candidate_id == (data.reviewee_id if is_recruiter else current_user.id),
                ProjectInvite.status == 'HIRED'
            )
        )
    )
    hired_invite = hired_invite_res.scalar_one_or_none()
    if not hired_invite:
        raise HTTPException(
            status_code=403,
            detail='Forbidden: Reviews can only be submitted for hired candidates / project recruiters.'
        )

    review = ProjectReview(
        project_id=id,
        reviewer_id=current_user.id,
        reviewee_id=data.reviewee_id,
        rating=data.rating,
        feedback=data.feedback,
        created_at=datetime.utcnow()
    )
    db.add(review)
    await db.commit()

    return {'status': 'success', 'message': 'Review submitted successfully'}
