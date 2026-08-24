from __future__ import annotations

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..dependencies import get_current_user, require_premium_recruiter
from ..models import Application, Job, User, Notification, ApplicantPortfolio, Resume
from ..schemas import ApplicationCreate, ApplicationResponse, ApplicationUpdate, ExportRequest
from ..ai import create_applicant_embedding, extract_resume_text
from ..services.resume_selection_agent import get_hiring_sheet_async
from ..authorization import require_permissions

router = APIRouter(prefix='/applications', tags=['applications'])

@router.post('', response_model=ApplicationResponse, status_code=201)
async def apply_job(data: ApplicationCreate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail='Only applicants can apply')

    existing = await db.execute(select(Application).where(Application.job_id == data.job_id, Application.applicant_id == current_user.id))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(status_code=409, detail='You already applied to this job')

    job_result = await db.execute(select(Job).where(Job.id == data.job_id))
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail='Job not found')
        
    if job.deadline:
        # job.deadline might be offset-aware or naive depending on driver, safely compare
        now = datetime.utcnow()
        dt = job.deadline.replace(tzinfo=None) if job.deadline.tzinfo else job.deadline
        if now > dt:
            raise HTTPException(status_code=400, detail='Job deadline has passed')
            
    if job.max_applicants:
        count_res = await db.execute(select(func.count(Application.id)).where(Application.job_id == data.job_id))
        count = count_res.scalar()
        if count >= job.max_applicants:
            raise HTTPException(status_code=400, detail='Job has reached maximum applicants')

    resume_payload = data.resume.dict() if data.resume else None
    resume_version = None
    if resume_payload:
        resume_payload['uploaded_at'] = data.resume.uploaded_at.isoformat()
        extracted_text = extract_resume_text(resume_payload['file_name'], resume_payload['content'])
        if not extracted_text.strip():
            raise HTTPException(
                status_code=400,
                detail='Unable to extract readable text from this resume. Try a text, PDF, or DOCX resume with selectable text.',
            )

        resume_payload['extracted_text'] = extracted_text
        profile = current_user.profile or {}
        profile['resume'] = {
            **resume_payload,
        }
        profile['ai_agent'] = create_applicant_embedding(profile, extracted_text)
        current_user.profile = profile
        db.add(current_user)

    # Fetch active versions
    active_resume_result = await db.execute(select(Resume).where(Resume.user_id == current_user.id, Resume.is_active == True))
    active_resume = active_resume_result.scalar_one_or_none()
    if active_resume:
        resume_version = active_resume.version

    portfolio_result = await db.execute(select(ApplicantPortfolio).where(ApplicantPortfolio.user_id == current_user.id, ApplicantPortfolio.is_active == True))
    active_portfolio = portfolio_result.scalar_one_or_none()
    portfolio_version = active_portfolio.version if active_portfolio else None

    application = Application(
        id=None,
        job_id=data.job_id,
        applicant_id=current_user.id,
        cover_letter=data.cover_letter,
        resume=resume_payload,
        resume_version=resume_version,
        portfolio_version=portfolio_version,
        status='applied',
        source=data.source,
        campaign=data.campaign,
    )
    db.add(application)
    await db.commit()
    await db.refresh(application)

    from ..matching_queue import enqueue_applicant_matching
    enqueue_applicant_matching(current_user.id)

    from ..services.applicant_agent_worker import process_applicant_agent_event
    process_applicant_agent_event.delay(str(current_user.id), "ApplicationSubmitted")

    return application

@router.get('/applicant/{applicant_id}', response_model=list[ApplicationResponse])
async def applications_by_applicant(applicant_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if str(current_user.id) != applicant_id:
        raise HTTPException(status_code=403, detail='Forbidden')

    result = await db.execute(select(Application).where(Application.applicant_id == applicant_id).order_by(Application.applied_at.desc()))
    return result.scalars().all()

@router.get('/job/{job_id}', response_model=list[ApplicationResponse])
async def applications_by_job(
    job_id: str, 
    current_user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['candidate:read']))
):
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if job is None or str(job.organization_id) != str(context.organization_id):
        raise HTTPException(status_code=403, detail='Forbidden: Job not in your organization')
        
    # Record recruiter activity
    from ..services.hiring_intelligence_engine import HiringIntelligenceEngine
    await HiringIntelligenceEngine.record_activity(db, job_id, str(current_user.id), 'viewed_applications')
        
    result = await db.execute(select(Application).where(Application.job_id == job_id).order_by(Application.applied_at.desc()))
    return result.scalars().all()

@router.patch('/{application_id}', response_model=ApplicationResponse)
async def update_application_status(
    application_id: str,
    data: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['candidate:update']))
):

    result = await db.execute(select(Application).where(Application.id == application_id))
    application = result.scalar_one_or_none()
    if application is None:
        raise HTTPException(status_code=404, detail='Application not found')

    job_result = await db.execute(select(Job).where(Job.id == application.job_id))
    job = job_result.scalar_one_or_none()
    if job is None or str(job.organization_id) != str(context.organization_id):
        raise HTTPException(status_code=403, detail='Forbidden: Job not in your organization')

    valid_status = {'pending', 'applied', 'reviewed', 'shortlisted', 'interviewed', 'selected', 'rejected', 'hired'}
    notif = None
    if data.status is not None:
        status = data.status.lower()
        if status not in valid_status:
            raise HTTPException(status_code=400, detail='Invalid status value')
        application.status = status
        if status == 'hired' and application.hired_at is None:
            application.hired_at = datetime.utcnow()

        # Create database notification
        notif = Notification(
            user_id=application.applicant_id,
            title="Application Update",
            message=f"Your application for {job.title} at {job.organization} has been updated to {status}.",
            type="application"
        )
        db.add(notif)

    if data.recruiter_notes is not None:
        application.recruiter_notes = data.recruiter_notes
    if data.hiring_manager_notes is not None:
        application.hiring_manager_notes = data.hiring_manager_notes

    db.add(application)
    
    # Record recruiter activity
    from ..services.hiring_intelligence_engine import HiringIntelligenceEngine
    await HiringIntelligenceEngine.record_activity(db, str(job.id), str(current_user.id), 'moved_stage', {'status': data.status})
    
    await db.commit()
    await db.refresh(application)

    if notif is not None:
        try:
            await db.refresh(notif)
            from .notifications import broadcast_new_notification
            await broadcast_new_notification(str(application.applicant_id), notif)
        except Exception as e:
            print(f"[WS NOTIFICATION] Error broadcasting: {e}")

    return application

@router.get('/{application_id}/portfolio')
async def get_application_portfolio(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Fetches the active ApplicantPortfolio at the time of application submission.
    """
    from ..models import ApplicantPortfolio, Payment

    result = await db.execute(select(Application).where(Application.id == application_id))
    application = result.scalar_one_or_none()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    # If applicant is fetching their own, allow it
    if current_user.role == 'applicant' and application.applicant_id == current_user.id:
        pass
    else:
        # Require context for recruiter
        from ..authorization import PermissionEngine
        # Fetch the context directly since we couldn't inject it cleanly due to applicant path
        # But wait, it's safer to just check if the job belongs to their org using a manual check if context is missing,
        # but the request should have context if it's a recruiter. Let's just check the DB.
        job_result = await db.execute(select(Job).where(Job.id == application.job_id))
        job = job_result.scalar_one_or_none()
        if not job:
            raise HTTPException(status_code=403, detail="Forbidden")
        
        # Checking if current_user has access by fetching their organizations
        from ..models import OrganizationMember
        mem = await db.execute(select(OrganizationMember).where(OrganizationMember.user_id == current_user.id, OrganizationMember.organization_id == job.organization_id))
        if mem.scalar_one_or_none() is None:
            raise HTTPException(status_code=403, detail="Forbidden")

        # Verify subscription tier using profile plan
        plan = current_user.profile.get('plan', '').lower() if current_user.profile else ''
        if current_user.role != 'admin' and plan not in ('pro', 'enterprise', 'recruiter_plus'):
            raise HTTPException(status_code=403, detail="AI Career Portfolio requires a premium subscription.")

    if not application.portfolio_version:
        raise HTTPException(status_code=404, detail="No portfolio associated with this application")

    portfolio_result = await db.execute(
        select(ApplicantPortfolio)
        .where(
            ApplicantPortfolio.user_id == application.applicant_id,
            ApplicantPortfolio.version == application.portfolio_version
        )
    )
    portfolio = portfolio_result.scalar_one_or_none()
    
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio version not found")
        
    return portfolio



@router.post('/export/resumes')
async def export_resumes(
    data: ExportRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['candidate:read']))
):
    from sqlalchemy.orm import selectinload
    from ..models import Project, ProjectInvite, ProjectInterest, Match
    import base64
    import zipfile
    import io

    candidates = await get_export_candidates_helper(data, current_user, db, context)
    if not candidates:
        raise HTTPException(status_code=404, detail="No resumes found matching the export criteria")

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
        for cand in candidates:
            name_clean = "".join(c if c.isalnum() else "_" for c in cand['name'])
            resume = cand['resume']
            
            if resume and isinstance(resume, dict) and resume.get('content'):
                content = resume['content']
                file_name = resume.get('file_name', 'Resume.pdf')
                ext = '.pdf'
                if '.' in file_name:
                    ext = '.' + file_name.split('.')[-1].lower()
                
                # Try to decode base64 if it is a data URI
                if content.startswith('data:'):
                    try:
                        _, payload = content.split(',', 1)
                        file_bytes = base64.b64decode(payload)
                    except Exception:
                        file_bytes = content.encode('utf-8')
                        ext = '.txt'
                else:
                    file_bytes = content.encode('utf-8')
                    if not content.startswith('%PDF') and not content.startswith('PK'):
                        ext = '.txt'
                
                zip_file.writestr(f"{name_clean}_Resume{ext}", file_bytes)
            else:
                skills_str = ", ".join(cand['skills']) if isinstance(cand['skills'], list) else str(cand['skills'])
                profile_txt = (
                    f"Name: {cand['name']}\n"
                    f"Email: {cand['email']}\n"
                    f"Phone: {cand['phone']}\n"
                    f"Title: {cand['title']}\n"
                    f"Status: {cand['status']}\n"
                    f"AI Match Score: {cand['score']}%\n"
                    f"Skills: {skills_str}\n"
                )
                zip_file.writestr(f"{name_clean}_Profile.txt", profile_txt.encode('utf-8'))

    zip_buffer.seek(0)
    job_or_proj_title = candidates[0]['title'] if candidates else 'Applicants'
    safe_title = "".join(c if c.isalnum() else "_" for c in job_or_proj_title)
    
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename=Resumes_{safe_title}.zip"}
    )


@router.post('/export/data')
async def export_data(
    data: ExportRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['candidate:read']))
):
    import csv
    import io

    candidates = await get_export_candidates_helper(data, current_user, db, context)
    if not candidates:
        raise HTTPException(status_code=404, detail="No applicants found matching the export criteria")

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Candidate Name", "Email Address", "Phone Number", "Skills", "AI Match Score", "Application Status", "Resume Link"])

    for cand in candidates:
        skills_str = ", ".join(cand['skills']) if isinstance(cand['skills'], list) else str(cand['skills'])
        resume_link = cand['resume'].get('file_url', '') if (cand['resume'] and isinstance(cand['resume'], dict)) else ''
        if not resume_link:
            resume_link = 'N/A'
        
        writer.writerow([
            cand['name'],
            cand['email'],
            cand['phone'],
            skills_str,
            f"{cand['score']}%",
            cand['status'],
            resume_link
        ])

    output.seek(0)
    job_or_proj_title = candidates[0]['title'] if candidates else 'Applicants'
    safe_title = "".join(c if c.isalnum() else "_" for c in job_or_proj_title)

    return StreamingResponse(
        io.BytesIO(output.getvalue().encode('utf-8')),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=Applicants_{safe_title}.csv"}
    )


async def get_export_candidates_helper(data: ExportRequest, current_user: User, db: AsyncSession, context=None):
    from sqlalchemy.orm import selectinload
    from ..models import Project, ProjectInvite, ProjectInterest, Match
    
    candidates_data = []
    
    if data.job_id:
        job_res = await db.execute(select(Job).where(Job.id == data.job_id))
        job = job_res.scalar_one_or_none()
        if not job or (context and str(job.organization_id) != str(context.organization_id)):
            raise HTTPException(status_code=403, detail="Access Denied: You do not own this job posting")
        
        stmt = select(Application).where(Application.job_id == data.job_id).options(selectinload(Application.applicant))
        res = await db.execute(stmt)
        apps = res.scalars().all()
        
        if data.export_type == 'shortlisted':
            apps = [a for a in apps if a.status == 'shortlisted']
        elif data.export_type == 'selected' and data.selected_applicant_ids:
            selected_ids = {str(uid) for uid in data.selected_applicant_ids}
            apps = [a for a in apps if str(a.applicant_id) in selected_ids]
            
        for app in apps:
            applicant = app.applicant
            if not applicant:
                continue
            
            match_res = await db.execute(select(Match).where(Match.job_id == data.job_id, Match.applicant_id == applicant.id))
            match_obj = match_res.scalar_one_or_none()
            score = round(match_obj.score * 100) if match_obj else 0
            
            profile = applicant.profile or {}
            resume = app.resume or profile.get('resume')
            
            candidates_data.append({
                'name': applicant.name,
                'email': applicant.email,
                'phone': profile.get('phone', ''),
                'skills': profile.get('skills', []) or profile.get('ai_agent', {}).get('skills', []),
                'score': score,
                'status': app.status,
                'resume': resume,
                'title': job.title
            })
            
    elif data.project_id:
        project_res = await db.execute(select(Project).where(Project.id == data.project_id))
        project = project_res.scalar_one_or_none()
        if not project or (context and str(project.organization_id) != str(context.organization_id)):
            raise HTTPException(status_code=403, detail="Access Denied: You do not own this project sourcing campaign")
            
        stmt = select(ProjectInterest).where(ProjectInterest.project_id == data.project_id).options(selectinload(ProjectInterest.candidate))
        res = await db.execute(stmt)
        interests = res.scalars().all()
        
        if data.export_type == 'shortlisted':
            interests = [i for i in interests if i.status == 'HIRED']
        elif data.export_type == 'selected' and data.selected_applicant_ids:
            selected_ids = {str(uid) for uid in data.selected_applicant_ids}
            interests = [i for i in interests if str(i.candidate_id) in selected_ids]
            
        for interest in interests:
            candidate = interest.candidate
            if not candidate:
                continue
                
            invite_res = await db.execute(
                select(ProjectInvite).where(
                    ProjectInvite.project_id == data.project_id,
                    ProjectInvite.candidate_id == candidate.id
                )
            )
            invite = invite_res.scalar_one_or_none()
            score = round(invite.overall_match_score) if invite else 70
            
            profile = candidate.profile or {}
            resume = interest.resume or profile.get('resume')
            
            candidates_data.append({
                'name': candidate.name,
                'email': candidate.email,
                'phone': profile.get('phone', ''),
                'skills': profile.get('skills', []) or profile.get('ai_agent', {}).get('skills', []),
                'score': score,
                'status': interest.status,
                'resume': resume,
                'title': project.title
            })
            
    else:
        raise HTTPException(status_code=400, detail="Missing job_id or project_id")
        
    return candidates_data


@router.get('/{application_id}/hiring-sheet')
async def fetch_hiring_sheet(
    application_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_premium_recruiter),
    context = Depends(require_permissions(['candidate:read']))
):
    """
    Retrieves the AI Hiring Sheet for a specific application.
    Requires premium subscription checks (handled centrally via require_premium_recruiter).
    """

    # Basic authorization check: verify recruiter owns the job
    app_res = await db.execute(select(Application).where(Application.id == application_id))
    application = app_res.scalar_one_or_none()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    job_res = await db.execute(select(Job).where(Job.id == application.job_id))
    job = job_res.scalar_one_or_none()
    
    if not job or str(job.organization_id) != str(context.organization_id):
        raise HTTPException(status_code=403, detail="Not authorized to view this sheet")

    sheet = await get_hiring_sheet_async(db, application_id)
    if not sheet:
        raise HTTPException(status_code=404, detail="AI Hiring Sheet not generated yet")
        
    # Record recruiter activity
    from ..services.hiring_intelligence_engine import HiringIntelligenceEngine
    await HiringIntelligenceEngine.record_activity(db, str(job.id), str(current_user.id), 'viewed_ai_sheet')
        
    return sheet

@router.get('/recruiter/stats')
async def get_recruiter_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['candidate:read']))
):
    # Get all jobs for this recruiter's organization
    jobs_result = await db.execute(select(Job).where(Job.organization_id == context.organization_id))
    jobs = jobs_result.scalars().all()
    job_ids = [str(j.id) for j in jobs]
    
    if not job_ids:
        return {
            "applied": 0, "shortlisted": 0, "interviewed": 0, "selected": 0, "hired": 0,
            "total_applications": 0, "avg_hiring_time_days": 0, "conversion_rate": 0.0
        }
    
    apps_result = await db.execute(select(Application.status, Application.applied_at, Application.hired_at).where(Application.job_id.in_(job_ids)))
    apps = apps_result.all()
    
    stats = {
        "applied": 0, "shortlisted": 0, "interviewed": 0, "selected": 0, "hired": 0, "rejected": 0
    }
    total = len(apps)
    hiring_times = []
    
    for row in apps:
        status = row.status
        if status in stats:
            stats[status] += 1
        if status == 'hired' and row.applied_at and row.hired_at:
            delta = row.hired_at - row.applied_at
            hiring_times.append(delta.total_seconds() / 86400.0)
            
    avg_hiring_time_days = sum(hiring_times) / len(hiring_times) if hiring_times else 0
    conversion_rate = (stats['hired'] / total * 100) if total > 0 else 0.0
    
    return {
        **stats,
        "total_applications": total,
        "avg_hiring_time_days": round(avg_hiring_time_days, 1),
        "conversion_rate": round(conversion_rate, 1)
    }

