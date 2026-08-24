from __future__ import annotations

import json
import os
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..ai.gateway import AIGateway
from ..ai import (
    build_match_reason,
    calculate_multi_factor_score,
    cosine_similarity,
    create_applicant_embedding,
    extract_resume_text,
    create_job_intelligence,
    parse_resume_content,
)
from ..database import get_db
from ..dependencies import get_current_user
from ..matching_queue import (
    count_target_applicants,
    enqueue_processing_job,
    enqueue_applicant_matching,
    enqueue_recruiter_agent_job
)
from ..models import Application, Job, Match, Notification, ProcessingJob, User
from ..schemas import (
    MatchResponse,
    UserResponse,
    ProfileParseRequest,
    ParsedProfileResponse,
    ScreenResumesRequest,
    ScreenResumesResponse,
    ScreenCandidateResponse,
)

router = APIRouter(prefix='/ai', tags=['ai'])

MATCH_THRESHOLD = 0.45


class ResumeUpdate(BaseModel):
    file_name: str
    content: str
    uploaded_at: datetime
    file_url: str | None = None


class RecruiterAgentRequest(BaseModel):
    max_candidates: int = 8
    applicant_ids: list[str] | None = None


class MatchDecisionUpdate(BaseModel):
    status: str


def _processing_job_response(processing_job: ProcessingJob) -> dict:
    progress = 0
    if processing_job.total:
        progress = round((processing_job.processed / max(processing_job.total, 1)) * 100)
    else:
        progress = getattr(processing_job, 'progress_percentage', 0) or 0

    return {
        'id': str(processing_job.id),
        'job_id': str(processing_job.job_id),
        'status': processing_job.status,
        'type': processing_job.type,
        'total': processing_job.total,
        'processed': processing_job.processed,
        'matched': processing_job.matched,
        'failed': processing_job.failed,
        'progress': progress,
        'error': processing_job.error,
        'created_at': processing_job.created_at.isoformat() if processing_job.created_at else None,
        'started_at': processing_job.started_at.isoformat() if processing_job.started_at else None,
        'completed_at': processing_job.completed_at.isoformat() if processing_job.completed_at else None,
        'updated_at': processing_job.updated_at.isoformat() if processing_job.updated_at else None,
        
        # Extended fields for async processing
        'progress_percentage': getattr(processing_job, 'progress_percentage', 0),
        'estimated_completion_time': processing_job.estimated_completion_time.isoformat() if getattr(processing_job, 'estimated_completion_time', None) else None,
        'retry_count': getattr(processing_job, 'retry_count', 0),
        'execution_duration': getattr(processing_job, 'execution_duration', None),
        'ai_token_usage': getattr(processing_job, 'ai_token_usage', None),
        'queue_wait_time': getattr(processing_job, 'queue_wait_time', None),
        'ai_latency': getattr(processing_job, 'ai_latency', None),
        'success_rate': getattr(processing_job, 'success_rate', None),
        'failure_reasons': getattr(processing_job, 'failure_reasons', None),
        'results': getattr(processing_job, 'results', None),
    }


RECRUITER_AGENT_SCHEMA = {
    'type': 'json_schema',
    'name': 'recruiter_agent_report',
    'strict': True,
    'schema': {
        'type': 'object',
        'additionalProperties': False,
        'properties': {
            'job_fit_summary': {'type': 'string'},
            'hiring_recommendation': {'type': 'string'},
            'top_candidates': {
                'type': 'array',
                'items': {
                    'type': 'object',
                    'additionalProperties': False,
                    'properties': {
                        'applicant_id': {'type': 'string'},
                        'name': {'type': 'string'},
                        'overall_match_percentage': {'type': 'number'},
                        'technical_skill_alignment': {'type': 'string'},
                        'missing_competencies': {'type': 'array', 'items': {'type': 'string'}},
                        'experience_assessment': {'type': 'string'},
                        'project_relevance': {'type': 'string'},
                        'education_relevance': {'type': 'string'},
                        'certification_analysis': {'type': 'string'},
                        'resume_quality': {'type': 'string'},
                        'strengths': {'type': 'array', 'items': {'type': 'string'}},
                        'risks': {'type': 'array', 'items': {'type': 'string'}},
                        'interview_focus_areas': {'type': 'array', 'items': {'type': 'string'}},
                        'recommended_hiring_priority': {'type': 'string', 'enum': ['high', 'medium', 'low']},
                        'confidence_score': {'type': 'number'},
                        'final_hiring_recommendation': {'type': 'string', 'enum': ['strong_yes', 'yes', 'maybe', 'no']},
                    },
                    'required': [
                        'applicant_id', 'name', 'overall_match_percentage', 'technical_skill_alignment',
                        'missing_competencies', 'experience_assessment', 'project_relevance', 'education_relevance',
                        'certification_analysis', 'resume_quality', 'strengths', 'risks', 'interview_focus_areas',
                        'recommended_hiring_priority', 'confidence_score', 'final_hiring_recommendation'
                    ],
                },
            },
            'missing_signals': {'type': 'array', 'items': {'type': 'string'}},
            'shortlist_strategy': {'type': 'array', 'items': {'type': 'string'}},
            'outreach_message': {'type': 'string'},
        },
        'required': [
            'job_fit_summary',
            'hiring_recommendation',
            'top_candidates',
            'missing_signals',
            'shortlist_strategy',
            'outreach_message',
        ],
    },
}


def _trim_text(value: object, limit: int = 1400) -> str:
    text = value if isinstance(value, str) else ''
    return text[:limit]


def _openai_client():
    from app.security.secrets_manager import SecretsManager
    api_key = SecretsManager.get_secret('OPENAI_API_KEY', '').strip()
    if not api_key or api_key == 'your-api-key-here':
        raise HTTPException(
            status_code=503,
            detail='OPENAI_API_KEY is not configured. Add a real OpenAI API key to the backend environment to run the LLM recruiter agent.',
        )

    try:
        from openai import OpenAI
    except ImportError as exc:
        raise HTTPException(
            status_code=503,
            detail='The openai Python package is not installed. Run pip install -r backend/requirements.txt and restart the backend.',
        ) from exc

    return OpenAI(api_key=api_key)


def _extract_response_text(response: object) -> str:
    output_text = getattr(response, 'output_text', None)
    if isinstance(output_text, str) and output_text.strip():
        return output_text

    output = getattr(response, 'output', []) or []
    chunks = []
    for item in output:
        for content in getattr(item, 'content', []) or []:
            text = getattr(content, 'text', None)
            if text:
                chunks.append(text)
    return ''.join(chunks)


def _score_match(job: Job, applicant: User) -> tuple[float, dict]:
    profile = applicant.profile or {}
    ai_agent = profile.get('ai_agent') or {}
    applicant_embedding = ai_agent.get('embedding')
    job_intelligence = job.intelligence or {}
    job_embedding = job_intelligence.get('embedding') or job.embedding or []

    if not applicant_embedding:
        return 0.0, {'recommendation': 'reject', 'reasons': [], 'risks': ['No parsed resume intelligence found'], 'details': {}}

    embedding_sim = cosine_similarity(job_embedding, applicant_embedding)
    score = calculate_multi_factor_score(job, ai_agent, embedding_sim)
    reason_data = build_match_reason(job, ai_agent, score)
    reason_data.setdefault('details', {})['embedding_similarity'] = round(embedding_sim, 4)
    return score, reason_data


@router.patch('/resume', response_model=UserResponse)
async def update_resume(data: ResumeUpdate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if current_user.role != 'applicant':
        raise HTTPException(status_code=403, detail='Only applicants may upload resumes')

    extracted_content = extract_resume_text(data.file_name, data.content)
    if not extracted_content.strip():
        raise HTTPException(
            status_code=400,
            detail='Unable to extract readable text from this resume. Try a text, PDF, or DOCX resume with selectable text.',
        )

    profile = current_user.profile or {}
    profile['resume'] = {
        'file_name': data.file_name,
        'content': data.content,
        'extracted_text': extracted_content,
        'uploaded_at': data.uploaded_at.isoformat(),
        'file_url': data.file_url,
    }
    profile['ai_agent'] = create_applicant_embedding(profile, extracted_content)

    current_user.profile = profile
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)

    enqueue_applicant_matching(current_user.id)
    return current_user



@router.get('/matches/user/{user_id}', response_model=list[MatchResponse])
async def get_user_matches(user_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if str(current_user.id) != user_id:
        raise HTTPException(status_code=403, detail='Forbidden')

    result = await db.execute(
        select(Match)
        .where(Match.applicant_id == user_id)
        .options(selectinload(Match.job))
        .order_by(Match.score.desc())
    )
    return result.scalars().all()


@router.post('/matches/job/{job_id}/run', response_model=dict)
async def run_job_matching(job_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can run matching')

    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if job is None or job.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail='Forbidden')

    total = await count_target_applicants(job.id)
    processing_job = ProcessingJob(
        recruiter_id=current_user.id,
        job_id=job.id,
        type='bulk_resume_matching',
        status='queued',
        total=total,
    )
    db.add(processing_job)
    await db.commit()
    await db.refresh(processing_job)
    enqueue_processing_job(processing_job.id)

    return {
        'job_id': job_id,
        'processing_job': _processing_job_response(processing_job),
        'message': 'Bulk resume matching has been queued.',
    }


@router.get('/processing-jobs/{processing_job_id}', response_model=dict)
async def get_processing_job(
    processing_job_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can view processing jobs')

    result = await db.execute(select(ProcessingJob).where(ProcessingJob.id == processing_job_id))
    processing_job = result.scalar_one_or_none()
    if processing_job is None or processing_job.recruiter_id != current_user.id:
        raise HTTPException(status_code=404, detail='Processing job not found')

    return _processing_job_response(processing_job)


@router.get('/processing-jobs/job/{job_id}/latest', response_model=dict)
async def get_latest_processing_job_for_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can view processing jobs')

    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if job is None or job.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail='Forbidden')

    result = await db.execute(
        select(ProcessingJob)
        .where(ProcessingJob.job_id == job.id, ProcessingJob.recruiter_id == current_user.id)
        .order_by(ProcessingJob.created_at.desc())
    )
    processing_job = result.scalars().first()
    if processing_job is None:
        raise HTTPException(status_code=404, detail='No processing job found')

    return _processing_job_response(processing_job)


@router.get('/matches/recruiter/top', response_model=list[dict])
async def get_recruiter_top_matches(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can view top matches')

    # Get recruiter's job IDs
    job_result = await db.execute(select(Job.id).where(Job.recruiter_id == current_user.id))
    job_ids = [j[0] for j in job_result.all()]

    if not job_ids:
        return []

    # Get matches for these jobs, ordered by score descending, limit to 25
    match_result = await db.execute(
        select(Match)
        .where(Match.job_id.in_(job_ids))
        .options(selectinload(Match.applicant), selectinload(Match.job))
        .order_by(Match.score.desc())
        .limit(25)
    )
    matches = match_result.scalars().all()

    candidates = []
    for match in matches:
        if match.applicant:
            applicant_profile = match.applicant.profile or {}
            ai_agent = applicant_profile.get('ai_agent', {})
            reason = match.reason if isinstance(match.reason, dict) else {}
            candidates.append({
                'match_id': str(match.id),
                'applicant_id': str(match.applicant_id),
                'applicant_name': match.applicant.name,
                'applicant_email': match.applicant.email,
                'applicant_phone': applicant_profile.get('phone', ''),
                'resume': applicant_profile.get('resume', None),
                'job_id': str(match.job_id),
                'job_title': match.job.title if match.job else "Unknown Job",
                'score': int((match.score or 0) * 100) if match.score is not None else 0,
                'score_decimal': float(match.score or 0.0),
                'recommendation': match.recommendation,
                'decision_status': match.decision_status,
                'recruiter_summary': reason.get('recruiter_summary', 'AI analysis complete.'),
                'reasons': reason.get('reasons', []),
                'risks': reason.get('risks', []),
                'details': reason.get('details', {}),
                'skills': ai_agent.get('skills', []),
                'experience': ai_agent.get('experience_summary', ''),
                'years_experience': ai_agent.get('years_experience'),
                'seniority': ai_agent.get('seniority', 'unknown'),
                'projects': ai_agent.get('projects', []),
                'education': ai_agent.get('education', []),
                'matched_at': match.created_at.isoformat(),
            })

    return candidates


@router.get('/candidates/job/{job_id}', response_model=list[dict])
async def get_job_candidates(job_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()

    if not job or job.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail='Forbidden')

    match_result = await db.execute(
        select(Match)
        .where(Match.job_id == job_id)
        .options(selectinload(Match.applicant))
        .order_by(Match.score.desc())
    )
    matches = match_result.scalars().all()

    candidates = []
    for match in matches:
        if match.applicant:
            applicant_profile = match.applicant.profile or {}
            ai_agent = applicant_profile.get('ai_agent', {})
            reason = match.reason if isinstance(match.reason, dict) else {}
            candidates.append({
                'match_id': str(match.id),
                'applicant_id': str(match.applicant_id),
                'applicant_name': match.applicant.name,
                'applicant_email': match.applicant.email,
                'score': int((match.score or 0) * 100),
                'score_decimal': match.score or 0.0,
                'detailed_evaluation': reason.get('detailed_evaluation'),
                'recommendation': match.recommendation,
                'decision_status': match.decision_status,
                'recruiter_summary': reason.get('recruiter_summary', 'AI analysis complete.'),
                'reasons': reason.get('reasons', []),
                'risks': reason.get('risks', []),
                'details': reason.get('details', {}),
                'skills': ai_agent.get('skills', []),
                'experience': ai_agent.get('experience_summary', ''),
                'years_experience': ai_agent.get('years_experience'),
                'seniority': ai_agent.get('seniority', 'unknown'),
                'projects': ai_agent.get('projects', []),
                'education': ai_agent.get('education', []),
                'matched_at': match.created_at.isoformat(),
            })

    return candidates


@router.patch('/matches/{match_id}/decision', response_model=dict)
async def update_match_decision(
    match_id: str,
    data: MatchDecisionUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can update candidate decisions')
    if data.status not in {'shortlisted', 'rejected', 'hold', 'new'}:
        raise HTTPException(status_code=400, detail='Invalid decision status')

    result = await db.execute(
        select(Match).where(Match.id == match_id).options(selectinload(Match.job))
    )
    match = result.scalar_one_or_none()
    if match is None or match.job is None or match.job.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail='Forbidden')

    match.decision_status = data.status
    db.add(match)
    await db.commit()
    return {'match_id': match_id, 'decision_status': data.status}


@router.post('/recruiter-agent/job/{job_id}', response_model=dict)
async def run_recruiter_agent(
    job_id: str,
    data: RecruiterAgentRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can run the recruiter agent')

    # Gate this premium feature using registry-driven dynamic gating
    user_profile = current_user.profile or {}
    user_plan = user_profile.get('plan', 'free')
    from app.ai.authorization import AIAuthorization
    try:
        AIAuthorization.authorize_agent(user_plan, "recruiter_agent")
    except PermissionError as e:
        import json
        details = json.loads(str(e))
        raise HTTPException(
            status_code=402,
            detail=details
        )

    job_result = await db.execute(select(Job).where(Job.id == job_id))

    job = job_result.scalar_one_or_none()
    if not job or job.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail='Forbidden')

    # Check if duplicate recruiter agent job is already queued or active for this dataset
    existing_job_query = await db.execute(
        select(ProcessingJob)
        .where(
            ProcessingJob.job_id == job.id,
            ProcessingJob.type == 'recruiter_agent',
            ProcessingJob.status.in_(['queued', 'processing', 'running'])
        )
        .order_by(ProcessingJob.created_at.desc())
    )
    active_job = existing_job_query.scalars().first()
    if active_job:
        return {
            'job_id': job_id,
            'processing_job': _processing_job_response(active_job),
            'message': 'Recruiter Agent is already running for this job.',
        }

    # Count candidates
    query = (
        select(Match)
        .where(Match.job_id == job_id)
        .options(selectinload(Match.applicant))
        .order_by(Match.score.desc())
    )
    if data.applicant_ids:
        query = query.where(Match.applicant_id.in_(data.applicant_ids))
    else:
        query = query.limit(max(1, min(data.max_candidates, 50)))  # Support larger pools in async

    match_result = await db.execute(query)
    matches = match_result.scalars().all()
    if not matches:
        raise HTTPException(
            status_code=404,
            detail='No AI matches exist for this job yet. Upload applicant resumes or run matching after candidates are available.',
        )

    # Create new background processing job
    import uuid
    processing_job = ProcessingJob(
        id=uuid.uuid4(),
        recruiter_id=current_user.id,
        job_id=job.id,
        type='recruiter_agent',
        status='queued',
        total=len(matches),
        processed=0,
        matched=0,
        failed=0,
        progress_percentage=0,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(processing_job)
    await db.commit()
    await db.refresh(processing_job)

    # Queue Celery background task
    task_id = f'recruiter_agent:{processing_job.id}'
    processing_job.celery_task_id = task_id
    await db.commit()

    enqueue_recruiter_agent_job(processing_job.id, data.max_candidates, data.applicant_ids)

    return {
        'job_id': job_id,
        'processing_job': _processing_job_response(processing_job),
        'message': 'Recruiter Agent background processing has been queued.',
    }


@router.get('/recruiter-agent/job/{job_id}/latest-job', response_model=dict)
async def get_latest_recruiter_agent_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can view recruiter agent jobs')

    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if job is None or job.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail='Forbidden')

    result = await db.execute(
        select(ProcessingJob)
        .where(ProcessingJob.job_id == job.id, ProcessingJob.type == 'recruiter_agent')
        .order_by(ProcessingJob.created_at.desc())
    )
    processing_job = result.scalars().first()
    if processing_job is None:
        raise HTTPException(status_code=404, detail='No recruiter agent job found')

    return _processing_job_response(processing_job)


@router.get('/recruiter-agent/job/{job_id}/results', response_model=dict)
async def get_recruiter_agent_results(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can view recruiter agent results')

    job_result = await db.execute(select(Job).where(Job.id == job_id))
    job = job_result.scalar_one_or_none()
    if job is None or job.recruiter_id != current_user.id:
        raise HTTPException(status_code=403, detail='Forbidden')

    result = await db.execute(
        select(ProcessingJob)
        .where(
            ProcessingJob.job_id == job.id,
            ProcessingJob.type == 'recruiter_agent',
            ProcessingJob.status == 'completed'
        )
        .order_by(ProcessingJob.completed_at.desc())
    )
    processing_job = result.scalars().first()
    if processing_job is None or not processing_job.results:
        raise HTTPException(status_code=404, detail='No completed recruiter agent results found')

    return processing_job.results


@router.post('/parse-profile', response_model=ParsedProfileResponse)
async def parse_profile(
    data: ProfileParseRequest,
    current_user: User = Depends(get_current_user),
):
    import re
    from ..ai import parse_resume_content, extract_skills
    
    # Extract raw text
    extracted_text = extract_resume_text(data.file_name, data.content)
    if not extracted_text.strip():
        raise HTTPException(
            status_code=400,
            detail='Unable to extract readable text from this file. Please upload a valid PDF, DOCX, or TXT file.',
        )

    # Check for OpenAI API Key
    from app.security.secrets_manager import SecretsManager
    api_key = SecretsManager.get_secret('OPENAI_API_KEY', '').strip()
    if api_key and api_key != 'your-api-key-here':
        try:
            schema = {
                "type": "object",
                "properties": {
                    "name": {"type": ["string", "null"]},
                    "email": {"type": ["string", "null"]},
                    "phone": {"type": ["string", "null"]},
                    "title": {"type": ["string", "null"]},
                    "location": {"type": ["string", "null"]},
                    "about": {"type": ["string", "null"]},
                    "skills": {"type": "array", "items": {"type": "string"}},
                    "experience": {"type": ["string", "null"]},
                    "education": {"type": ["string", "null"]},
                    "projects": {"type": "array", "items": {"type": "string"}},
                    "certifications": {"type": "array", "items": {"type": "string"}},
                    "github_profile": {"type": ["string", "null"]},
                    "linkedin_profile": {"type": ["string", "null"]},
                    "portfolio_link": {"type": ["string", "null"]}
                }
            }
            parsed_data = await AIGateway.generate_structured_json(
                agent_name="profile_parser",
                context={"resume_text": extracted_text},
                schema=schema,
                feature_name="profile_parser"
            )
            return ParsedProfileResponse(
                name=parsed_data.get("name"),
                email=parsed_data.get("email"),
                phone=parsed_data.get("phone"),
                title=parsed_data.get("title"),
                location=parsed_data.get("location"),
                about=parsed_data.get("about"),
                skills=parsed_data.get("skills", []),
                experience=parsed_data.get("experience"),
                education=parsed_data.get("education"),
                projects=parsed_data.get("projects", []),
                certifications=parsed_data.get("certifications", []),
                github_profile=parsed_data.get("github_profile"),
                linkedin_profile=parsed_data.get("linkedin_profile"),
                portfolio_link=parsed_data.get("portfolio_link")
            )
        except Exception:
            # If LLM call fails, fall back to rule-based parser
            pass

    # Fallback / Regex-based Parser
    parsed_resume = parse_resume_content(extracted_text)
    
    # Extract Email
    email_match = re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', extracted_text)
    email = email_match.group(0) if email_match else None
    
    # Extract Phone
    phone_match = re.search(r'\+?\d{1,4}[-.\s]??\(?\d{1,3}?\)?[-.\s]??\d{1,4}[-.\s]??\d{1,4}[-.\s]??\d{1,9}', extracted_text)
    phone = phone_match.group(0).strip() if phone_match else None
    
    # Extract GitHub, LinkedIn, Portfolio links
    github_match = re.search(r'(?:https?://)?(?:www\.)?github\.com/[a-zA-Z0-9_-]+', extracted_text, re.IGNORECASE)
    github_profile = github_match.group(0) if github_match else None
    
    linkedin_match = re.search(r'(?:https?://)?(?:www\.)?linkedin\.com/in/[a-zA-Z0-9_-]+', extracted_text, re.IGNORECASE)
    linkedin_profile = linkedin_match.group(0) if linkedin_match else None
    
    links = re.findall(r'https?://[^\s()<>]+', extracted_text)
    portfolio_link = None
    for link in links:
        link_clean = link.strip('.,;:')
        if 'github.com' not in link_clean.lower() and 'linkedin.com' not in link_clean.lower():
            portfolio_link = link_clean
            break

    # Extract name (from first 5 lines, filtering out common keywords)
    name = None
    lines = [l.strip() for l in extracted_text.splitlines() if l.strip()]
    for l in lines[:5]:
        if '@' in l or 'http' in l or 'resume' in l.lower() or 'cv' in l.lower() or len(l) > 30:
            continue
        words = l.split()
        if 2 <= len(words) <= 4 and all(w[0].isupper() if w else True for w in words if w.isalpha()):
            name = l
            break

    # Extract location (best effort regex for standard formats)
    location = None
    loc_match = re.search(r'(?i)(?:location|address|lives in)\s*[:\-]?\s*([A-Za-z\s,]+)', extracted_text)
    if loc_match:
        location = loc_match.group(1).strip().splitlines()[0]
    else:
        for line in lines[:10]:
            if ',' in line:
                parts = [p.strip() for p in line.split(',')]
                if len(parts) == 2 and parts[0].replace(' ', '').isalpha() and len(parts[1]) <= 15:
                    location = line
                    break

    # Title detection
    title = parsed_resume.get('preferred_roles')[0] if parsed_resume.get('preferred_roles') else None
    if not title:
        for l in lines[1:4]:
            if any(kw in l.lower() for kw in ['engineer', 'developer', 'manager', 'analyst', 'designer', 'consultant', 'architect', 'lead']):
                if len(l) < 50:
                    title = l
                    break

    return ParsedProfileResponse(
        name=name,
        email=email,
        phone=phone,
        title=title,
        location=location,
        about=parsed_resume.get('summary'),
        skills=parsed_resume.get('skills', []),
        experience=parsed_resume.get('experience_summary'),
        education='\n'.join(parsed_resume.get('education', [])) if isinstance(parsed_resume.get('education'), list) else parsed_resume.get('education'),
        projects=parsed_resume.get('projects', []),
        certifications=parsed_resume.get('certifications', []),
        github_profile=github_profile,
        linkedin_profile=linkedin_profile,
        portfolio_link=portfolio_link
    )


@router.post('/screen-resumes', response_model=ScreenResumesResponse)
async def screen_resumes(
    data: ScreenResumesRequest,
    current_user: User = Depends(get_current_user),
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail='Only recruiters can screen resumes.')

    if not data.job_description or not data.job_description.strip():
        raise HTTPException(
            status_code=400,
            detail="Job requirements description is compulsory. Please specify the target role, experience, and requirements."
        )

    user_profile = current_user.profile or {}
    plan = user_profile.get('plan', 'free').lower()
    from app.ai.authorization import AIAuthorization
    try:
        AIAuthorization.authorize_agent(plan, "resume_selection")
    except PermissionError as e:
        import json
        details = json.loads(str(e))
        raise HTTPException(
            status_code=402,
            detail=details
        )

    if plan == 'free':
        limit = 5
    elif plan == 'pro':
        limit = 500
    elif plan == 'business':
        limit = 1000
    elif plan == 'enterprise':
        limit = user_profile.get('enterprise_limit', 5000)
    else:
        limit = 5


    resumes_count = len(data.resumes)
    if resumes_count > limit:
        raise HTTPException(
            status_code=402,
            detail=f"Your current subscription plan ({plan.capitalize()}) allows scanning up to {limit} resumes per analysis. "
                   f"You uploaded {resumes_count} resumes. Please upgrade to analyze more.",
        )

    from app.security.secrets_manager import SecretsManager
    api_key = SecretsManager.get_secret('OPENAI_API_KEY', '').strip()
    use_llm = api_key and api_key != 'your-api-key-here'

    screened_candidates = []

    class MockJob:
        def __init__(self, title, requirements, intelligence):
            self.title = title
            self.requirements = requirements
            self.intelligence = intelligence
            self.embedding = intelligence.get('embedding', [])

    for idx, resume in enumerate(data.resumes):
        file_name = resume.file_name
        content = resume.content

        extracted_text = extract_resume_text(file_name, content)
        if not extracted_text.strip():
            continue

        parsed_profile = None
        if use_llm:
            try:
                schema = {
                    "type": "object",
                    "properties": {
                        "name": {"type": ["string", "null"]},
                        "email": {"type": ["string", "null"]},
                        "phone": {"type": ["string", "null"]},
                        "title": {"type": ["string", "null"]},
                        "location": {"type": ["string", "null"]},
                        "about": {"type": ["string", "null"]},
                        "skills": {"type": "array", "items": {"type": "string"}},
                        "experience": {"type": ["string", "null"]},
                        "education": {"type": ["string", "null"]},
                        "projects": {"type": "array", "items": {"type": "string"}},
                        "certifications": {"type": "array", "items": {"type": "string"}},
                        "github_profile": {"type": ["string", "null"]},
                        "linkedin_profile": {"type": ["string", "null"]},
                        "portfolio_link": {"type": ["string", "null"]}
                    }
                }
                parsed_profile = await AIGateway.generate_structured_json(
                    agent_name="profile_parser",
                    context={"resume_text": extracted_text},
                    schema=schema,
                    feature_name="profile_parser"
                )
            except Exception:
                pass

        if not parsed_profile:
            import re
            parsed_resume = parse_resume_content(extracted_text)
            
            email_match = re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', extracted_text)
            email = email_match.group(0) if email_match else None
            
            phone_match = re.search(r'\+?\d{1,4}[-.\s]??\(?\d{1,3}?\)?[-.\s]??\d{1,4}[-.\s]??\d{1,4}[-.\s]??\d{1,9}', extracted_text)
            phone = phone_match.group(0).strip() if phone_match else None

            name = None
            lines = [l.strip() for l in extracted_text.splitlines() if l.strip()]
            for l in lines[:5]:
                if '@' in l or 'http' in l or 'resume' in l.lower() or 'cv' in l.lower() or len(l) > 30:
                    continue
                words = l.split()
                if 2 <= len(words) <= 4 and all(w[0].isupper() if w else True for w in words if w.isalpha()):
                    name = l
                    break

            title = parsed_resume.get('preferred_roles')[0] if parsed_resume.get('preferred_roles') else None
            if not title:
                for l in lines[1:4]:
                    if any(kw in l.lower() for kw in ['engineer', 'developer', 'manager', 'analyst', 'designer', 'consultant', 'architect', 'lead']):
                        if len(l) < 50:
                            title = l
                            break

            parsed_profile = {
                "name": name,
                "email": email,
                "phone": phone,
                "title": title,
                "about": parsed_resume.get('summary'),
                "skills": parsed_resume.get('skills', []),
                "experience": parsed_resume.get('experience_summary'),
                "education": '\n'.join(parsed_resume.get('education', [])) if isinstance(parsed_resume.get('education'), list) else parsed_resume.get('education'),
                "projects": parsed_resume.get('projects', []),
                "certifications": parsed_resume.get('certifications', []),
            }

        candidate_name = parsed_profile.get("name") or f"Candidate {idx + 1}"
        email = parsed_profile.get("email")
        phone = parsed_profile.get("phone")
        title = parsed_profile.get("title") or "Professional"
        skills = parsed_profile.get("skills", [])
        experience_summary = parsed_profile.get("experience") or ""
        education_val = parsed_profile.get("education") or ""
        education = education_val.split('\n') if isinstance(education_val, str) else (education_val if isinstance(education_val, list) else [])
        projects = parsed_profile.get("projects") or []

        applicant_ai = create_applicant_embedding(
            profile={
                "skills": skills,
                "title": title,
                "about": parsed_profile.get("about", ""),
                "experience": experience_summary,
            },
            resume_content=extracted_text,
        )

        years_experience = applicant_ai.get("years_experience") or 0
        seniority = applicant_ai.get("seniority") or "unknown"

        if data.job_description and data.job_description.strip():
            job_intelligence = create_job_intelligence(
                title=title,
                description=data.job_description,
                requirements=[],
            )
            embedding_sim = cosine_similarity(job_intelligence['embedding'], applicant_ai['embedding'])
            
            dummy_job = MockJob(
                title=title,
                requirements=job_intelligence.get('required_skills', []),
                intelligence=job_intelligence,
            )
            
            score_decimal = calculate_multi_factor_score(dummy_job, applicant_ai, embedding_sim)
            score = 0
            
            reason_data = build_match_reason(dummy_job, applicant_ai, score_decimal)
            
            strengths = reason_data.get('reasons', [])
            weaknesses = reason_data.get('risks', [])
            summary = reason_data.get('recruiter_summary', "AI recommendation analysis complete.")
            recommendation = reason_data.get('recommendation', 'maybe')
        else:
            experience_score = min(years_experience, 8) / 8 * 40
            skills_score = min(len(skills), 12) / 12 * 30
            
            if seniority == 'senior':
                seniority_score = 15
            elif seniority == 'mid':
                seniority_score = 10
            elif seniority == 'junior':
                seniority_score = 5
            else:
                seniority_score = 3
                
            completeness_score = 0
            if email: completeness_score += 3
            if phone: completeness_score += 2
            if parsed_profile.get("about"): completeness_score += 3
            if education: completeness_score += 3
            if projects: completeness_score += 4
            
            score = 0

            strengths = []
            weaknesses = []
            
            if years_experience >= 5:
                strengths.append(f"Strong professional experience ({years_experience} years)")
            elif years_experience >= 2:
                strengths.append(f"Mid-level experience ({years_experience} years)")
            else:
                weaknesses.append(f"Entry-level or limited experience ({years_experience} years)")
                
            if len(skills) >= 8:
                strengths.append(f"Diverse technical toolkit ({len(skills)} skills)")
            elif len(skills) < 4:
                weaknesses.append("Narrow technical skill coverage listed")
                
            if education:
                strengths.append("Structured educational background")
            else:
                weaknesses.append("No formal education credentials parsed")
                
            if projects:
                strengths.append("Includes practical project highlights")
            else:
                weaknesses.append("Lacks detailed project experience")

            summary = (
                f"Candidate exhibits {seniority} seniority with {years_experience} years of experience and "
                f"specializes in: {', '.join(skills[:5]) if skills else 'general fields'}."
            )
            recommendation = 'maybe'

        screened_candidates.append(ScreenCandidateResponse(
            file_name=file_name,
            candidate_name=candidate_name,
            email=email,
            phone=phone,
            title=title,
            skills=skills,
            experience_summary=experience_summary,
            years_experience=years_experience,
            seniority=seniority,
            education=education,
            projects=projects,
            score=score,
            summary=summary,
            recommendation=recommendation,
            strengths=strengths,
            weaknesses=weaknesses,
            extracted_text=extracted_text,
        ))

    recommendation_priority = {'strong_match': 3, 'good_match': 2, 'maybe': 1, 'reject': 0}
    screened_candidates.sort(key=lambda c: recommendation_priority.get(c.recommendation, 'maybe'), reverse=True)

    return ScreenResumesResponse(candidates=screened_candidates)


@router.get('/policy-metrics', response_model=dict)
async def get_runtime_policy_metrics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role not in ('admin', 'recruiter'):
        raise HTTPException(status_code=403, detail='Forbidden')
        
    from app.ai.telemetry.metrics_exporter import RuntimePolicyTelemetry
    return await RuntimePolicyTelemetry.get_metrics()
