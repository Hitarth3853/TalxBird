from __future__ import annotations

from datetime import datetime, timedelta
from uuid import UUID

from sqlalchemy import func, select, and_

from .ai import build_match_reason, calculate_multi_factor_score, cosine_similarity
from .celery_app import celery_app
from .database import AsyncSessionLocal
from .models import Application, Job, Match, Notification, ProcessingJob, User, Project, ProjectInvite

MATCH_THRESHOLD = 0.0


def enqueue_processing_job(processing_job_id: UUID) -> None:
    process_bulk_resume_matching_task.apply_async(
        args=[str(processing_job_id)],
        task_id=f'bulk_resume_matching:{processing_job_id}',
    )


@celery_app.task(name='talxbird.bulk_resume_matching')
def process_bulk_resume_matching_task(processing_job_id: str) -> None:
    import asyncio

    asyncio.run(process_bulk_resume_matching(UUID(processing_job_id)))


async def count_target_applicants(job_id: UUID) -> int:
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(func.count(User.id))
            .join(Application, Application.applicant_id == User.id)
            .where(Application.job_id == job_id, User.role == 'applicant')
        )
        applied_count = result.scalar_one()
        if applied_count:
            return applied_count

        fallback_result = await db.execute(select(func.count(User.id)).where(User.role == 'applicant'))
        return fallback_result.scalar_one()


async def _load_target_applicants(db, job: Job) -> list[User]:
    import json
    from sqlalchemy import text

    result = await db.execute(
        select(User)
        .join(Application, Application.applicant_id == User.id)
        .where(Application.job_id == job.id, User.role == 'applicant')
    )
    applicants = result.scalars().all()
    if applicants:
        return applicants

    job_emb = job.intelligence.get('embedding') if job.intelligence else (job.embedding or [])
    job_emb_json = json.dumps(job_emb)

    fallback_result = await db.execute(
        select(User)
        .where(
            and_(
                User.role == 'applicant',
                User.profile['ai_agent']['embedding'].is_not(None)
            )
        )
        .order_by(
            text("cosine_similarity_json(users.profile->'ai_agent'->'embedding', CAST(:job_emb AS jsonb)) DESC")
        )
        .params(job_emb=job_emb_json)
        .limit(100)
    )
    return list(fallback_result.scalars().all())


def _score_match(job: Job, applicant: User) -> tuple[float, dict]:
    profile = applicant.profile or {}
    ai_agent = profile.get('ai_agent') or {}
    applicant_embedding = ai_agent.get('embedding')
    job_intelligence = job.intelligence or {}
    job_embedding = job_intelligence.get('embedding') or job.embedding or []

    if not applicant_embedding:
        return 0.0, {
            'recommendation': 'reject',
            'reasons': [],
            'risks': ['No parsed resume intelligence found'],
            'details': {},
        }

    embedding_sim = cosine_similarity(job_embedding, applicant_embedding)
    score = calculate_multi_factor_score(job, ai_agent, embedding_sim)
    reason_data = build_match_reason(job, ai_agent, score)
    reason_data.setdefault('details', {})['embedding_similarity'] = round(embedding_sim, 4)
    return score, reason_data


async def process_bulk_resume_matching(processing_job_id: UUID) -> None:
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(ProcessingJob).where(ProcessingJob.id == processing_job_id))
        processing_job = result.scalar_one_or_none()
        if processing_job is None:
            return

        job_result = await db.execute(select(Job).where(Job.id == processing_job.job_id))
        job = job_result.scalar_one_or_none()
        if job is None:
            processing_job.status = 'failed'
            processing_job.error = 'Job posting was not found'
            processing_job.completed_at = datetime.utcnow()
            await db.commit()
            return

        applicants = await _load_target_applicants(db, job)
        processing_job.status = 'processing'
        processing_job.started_at = datetime.utcnow()
        processing_job.total = len(applicants)
        processing_job.processed = 0
        processing_job.matched = 0
        processing_job.failed = 0
        processing_job.error = None
        await db.commit()

        try:
            for applicant in applicants:
                try:
                    score, reason_data = _score_match(job, applicant)
                    recommendation = reason_data.get('recommendation', 'maybe')

                    existing_match = await db.execute(
                        select(Match).where(Match.applicant_id == applicant.id, Match.job_id == job.id)
                    )
                    match = existing_match.scalar_one_or_none()

                    if match is None:
                        match = Match(
                            applicant_id=applicant.id,
                            job_id=job.id,
                            score=score,
                            reason=reason_data,
                            recommendation=recommendation,
                        )
                        db.add(match)
                    else:
                        match.score = score
                        match.reason = reason_data
                        match.recommendation = recommendation
                        db.add(match)

                    processing_job.matched += 1
                except Exception as exc:
                    processing_job.failed += 1
                    processing_job.error = str(exc)[:800]
                finally:
                    processing_job.processed += 1
                    processing_job.updated_at = datetime.utcnow()
                    await db.commit()

            processing_job.status = 'completed'
            processing_job.completed_at = datetime.utcnow()
            processing_job.updated_at = datetime.utcnow()
            await db.commit()
        except Exception as exc:
            processing_job.status = 'failed'
            processing_job.error = str(exc)[:800]
            processing_job.completed_at = datetime.utcnow()
            processing_job.updated_at = datetime.utcnow()
            await db.commit()


def enqueue_job_matching(job_id: UUID) -> None:
    match_job_against_applicants_task.delay(str(job_id))


def enqueue_applicant_matching(applicant_id: UUID) -> None:
    match_applicant_against_jobs_task.delay(str(applicant_id))


@celery_app.task(name='talxbird.match_job_against_applicants')
def match_job_against_applicants_task(job_id: str) -> None:
    import asyncio

    asyncio.run(run_match_job_against_applicants(UUID(job_id)))


@celery_app.task(name='talxbird.match_applicant_against_jobs')
def match_applicant_against_jobs_task(applicant_id: str) -> None:
    import asyncio

    asyncio.run(run_match_applicant_against_jobs(UUID(applicant_id)))


async def run_match_job_against_applicants(job_id: UUID) -> None:
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Job).where(Job.id == job_id))
        job = result.scalar_one_or_none()
        if job is None:
            return

        applicants = await _load_target_applicants(db, job)
        threshold = 0.45

        for applicant in applicants:
            score, reason_data = _score_match(job, applicant)
            recommendation = reason_data.get('recommendation', 'maybe')

            existing_match = await db.execute(
                select(Match).where(Match.applicant_id == applicant.id, Match.job_id == job.id)
            )
            match = existing_match.scalar_one_or_none()

            if score < threshold and recommendation == 'reject' and match is None:
                continue

            if match is None:
                match = Match(
                    applicant_id=applicant.id,
                    job_id=job.id,
                    score=score,
                    reason=reason_data,
                    recommendation=recommendation,
                )
                db.add(match)
            else:
                match.score = score
                match.reason = reason_data
                match.recommendation = recommendation
                db.add(match)

        await db.commit()


async def run_match_applicant_against_jobs(applicant_id: UUID) -> None:
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.id == applicant_id))
        applicant = result.scalar_one_or_none()
        if applicant is None or applicant.role != 'applicant':
            return

        result = await db.execute(select(Job).where(Job.status == 'active'))
        active_jobs = result.scalars().all()
        threshold = 0.45

        created_notifications = []
        for job in active_jobs:
            score, reason_data = _score_match(job, applicant)
            recommendation = reason_data.get('recommendation', 'maybe')

            existing_match = await db.execute(
                select(Match).where(Match.applicant_id == applicant.id, Match.job_id == job.id)
            )
            match = existing_match.scalar_one_or_none()

            if score < threshold and recommendation == 'reject' and match is None:
                continue

            if match is None:
                match = Match(
                    applicant_id=applicant.id,
                    job_id=job.id,
                    score=score,
                    reason=reason_data,
                    recommendation=recommendation,
                )
                db.add(match)

                # Check for active application to notify recruiter of strong candidates
                app_result = await db.execute(
                    select(Application).where(Application.applicant_id == applicant.id, Application.job_id == job.id)
                )
                application = app_result.scalar_one_or_none()
                if application is not None and recommendation in {'strong_match', 'good_match'}:
                    notif = Notification(
                        user_id=job.recruiter_id,
                        title='Strong Match Application',
                        message=f'{applicant.name} has applied for {job.title} and is a {recommendation.replace("_", " ")}.',
                        type='application'
                    )
                    db.add(notif)
                    created_notifications.append(notif)
            else:
                match.score = score
                match.reason = reason_data
                match.recommendation = recommendation
                db.add(match)

                # Check if we should notify recruiter now that they have applied
                app_result = await db.execute(
                    select(Application).where(Application.applicant_id == applicant.id, Application.job_id == job.id)
                )
                application = app_result.scalar_one_or_none()
                if application is not None and recommendation in {'strong_match', 'good_match'}:
                    # Avoid duplicate recruiter notifications
                    existing_notif_query = await db.execute(
                        select(Notification).where(
                            Notification.user_id == job.recruiter_id,
                            Notification.type == 'application',
                            Notification.title == 'Strong Match Application',
                            Notification.message.like(f'%{applicant.name}%')
                        )
                    )
                    if not existing_notif_query.scalars().first():
                        notif = Notification(
                            user_id=job.recruiter_id,
                            title='Strong Match Application',
                            message=f'{applicant.name} has applied for {job.title} and is a {recommendation.replace("_", " ")}.',
                            type='application'
                        )
                        db.add(notif)
                        created_notifications.append(notif)

        await db.commit()

        # Broadcast sync over WebSockets
        for notif in created_notifications:
            try:
                await db.refresh(notif)
                from .routes.notifications import broadcast_new_notification
                await broadcast_new_notification(str(notif.user_id), notif)
            except Exception as e:
                print(f"[Celery Match Sync] Error broadcasting recruiter alert: {e}")


@celery_app.task(name='talxbird.check_expired_invitations_and_dispatch_waves')
def check_expired_invitations_and_dispatch_waves_task() -> None:
    import asyncio
    asyncio.run(check_expired_invitations_and_dispatch_waves())


async def check_expired_invitations_and_dispatch_waves() -> None:
    from sqlalchemy.orm import selectinload
    from .routes.projects import dispatch_next_invitation_wave

    async with AsyncSessionLocal() as db:
        # 1. Fetch all active projects
        result = await db.execute(
            select(Project)
            .where(Project.status == 'ACTIVE')
            .options(selectinload(Project.invites))
        )
        active_projects = result.scalars().all()
        now = datetime.utcnow()

        for project in active_projects:
            # 2. Check if current wave has expired (expires_at is database column)
            if now >= project.expires_at:
                # Wave has expired!
                # 3. Mark unanswered invites for this project as 'EXPIRED' and is_active = False
                unanswered_invites_res = await db.execute(
                    select(ProjectInvite).where(
                        and_(
                            ProjectInvite.project_id == project.id,
                            ProjectInvite.status.in_(['INVITED', 'VIEWED']),
                            ProjectInvite.is_active == True
                        )
                    )
                )
                unanswered_invites = unanswered_invites_res.scalars().all()
                for invite in unanswered_invites:
                    invite.status = 'EXPIRED'
                    invite.is_active = False
                    db.add(invite)

                # 4. Check if project hiring target is not met (i.e. status is still ACTIVE and no candidate has been hired)
                hired_check_res = await db.execute(
                    select(ProjectInvite).where(
                        and_(
                            ProjectInvite.project_id == project.id,
                            ProjectInvite.status == 'HIRED'
                        )
                    )
                )
                hired_exists = hired_check_res.scalar_one_or_none() is not None

                if not hired_exists:
                    # Determine next wave number
                    max_wave_res = await db.execute(
                        select(func.max(ProjectInvite.wave_number)).where(ProjectInvite.project_id == project.id)
                    )
                    max_wave = max_wave_res.scalar() or 1
                    next_wave = max_wave + 1

                    # Determine match limit based on recruiter's plan
                    recruiter_res = await db.execute(
                        select(User).where(User.id == project.recruiter_id)
                    )
                    recruiter = recruiter_res.scalar_one_or_none()
                    match_limit = 5
                    if recruiter:
                        rec_profile = recruiter.profile or {}
                        subscription_plan = rec_profile.get('plan', 'free').lower()
                        if subscription_plan == 'free':
                            match_limit = 5
                        elif subscription_plan == 'pro':
                            match_limit = 25
                        else:
                            match_limit = 50 # Premium / default limit

                    # Determine wave duration in hours
                    try:
                        wave_duration_hours = max(1, int((project.expires_at - project.created_at).total_seconds() / 3600))
                    except Exception:
                        wave_duration_hours = 24

                    # Update project expires_at for next wave
                    project.expires_at = now + timedelta(hours=wave_duration_hours)
                    db.add(project)

                    # Dispatch next wave of AI invitations
                    await dispatch_next_invitation_wave(
                        project_id=project.id,
                        wave_number=next_wave,
                        limit=match_limit,
                        db=db
                    )
                    # If someone was hired, make sure project status is COMPLETED
                    project.status = 'COMPLETED'
                    db.add(project)

        await db.commit()


# --- Recruiter Agent Background Processing ---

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


def enqueue_recruiter_agent_job(processing_job_id: UUID, max_candidates: int, applicant_ids: list[str] | None = None) -> None:
    process_recruiter_agent_task.apply_async(
        args=[str(processing_job_id), max_candidates, applicant_ids],
        task_id=f'recruiter_agent:{processing_job_id}',
    )


@celery_app.task(name='talxbird.process_recruiter_agent')
def process_recruiter_agent_task(processing_job_id: str, max_candidates: int, applicant_ids: list[str] | None = None) -> None:
    import asyncio
    asyncio.run(process_recruiter_agent(UUID(processing_job_id), max_candidates, applicant_ids))


async def process_recruiter_agent(processing_job_id: UUID, max_candidates: int, applicant_ids: list[str] | None = None) -> None:
    import time
    import logging
    import json
    from sqlalchemy.orm import selectinload
    from sqlalchemy.orm.attributes import flag_modified
    from .ai.gateway import AIGateway

    logger = logging.getLogger(__name__)

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(ProcessingJob).where(ProcessingJob.id == processing_job_id))
        processing_job = result.scalar_one_or_none()
        if processing_job is None:
            return

        job_result = await db.execute(select(Job).where(Job.id == processing_job.job_id))
        job = job_result.scalar_one_or_none()
        if job is None:
            processing_job.status = 'failed'
            processing_job.error = 'Job posting was not found'
            processing_job.completed_at = datetime.utcnow()
            processing_job.progress_percentage = 100
            await db.commit()
            return

        # Fetch candidates
        query = (
            select(Match)
            .where(Match.job_id == job.id)
            .options(selectinload(Match.applicant))
            .order_by(Match.score.desc())
        )
        if applicant_ids:
            query = query.where(Match.applicant_id.in_([UUID(aid) for aid in applicant_ids]))
        else:
            query = query.limit(max_candidates)

        match_result = await db.execute(query)
        matches = match_result.scalars().all()

        if not matches:
            processing_job.status = 'failed'
            processing_job.error = 'No matched candidates found'
            processing_job.completed_at = datetime.utcnow()
            processing_job.progress_percentage = 100
            await db.commit()
            return

        # Initial metrics
        started_at = datetime.utcnow()
        queue_wait_time = (started_at - processing_job.created_at).total_seconds()

        processing_job.status = 'running'
        processing_job.started_at = started_at
        processing_job.queue_wait_time = queue_wait_time
        processing_job.total = len(matches)
        processing_job.processed = 0
        processing_job.matched = 0
        processing_job.failed = 0
        processing_job.progress_percentage = 0
        processing_job.retry_count = 0
        processing_job.ai_latency = 0.0
        processing_job.failure_reasons = {}
        processing_job.retry_statistics = {}
        await db.commit()

        # Separate into cached and pending candidates
        cached_candidates = []
        pending_matches = []

        for m in matches:
            reason = m.reason if isinstance(m.reason, dict) else {}
            if 'detailed_evaluation' in reason:
                cached_candidates.append(reason['detailed_evaluation'])
                processing_job.processed += 1
                processing_job.matched += 1
            else:
                pending_matches.append(m)

        # Update initial progress
        processing_job.progress_percentage = int((processing_job.processed / len(matches)) * 100)
        await db.commit()

        # Configurable batching
        BATCH_SIZE = 4
        total_retries = 0
        total_ai_latency = 0.0
        batch_reports_list = []
        failure_reasons_dict = {}
        retry_stats_dict = {}

        # Process pending candidates in batches
        batches = [pending_matches[i:i + BATCH_SIZE] for i in range(0, len(pending_matches), BATCH_SIZE)]

        for batch_idx, batch in enumerate(batches):
            candidate_context = []
            for match in batch:
                if not match.applicant:
                    continue
                profile = match.applicant.profile or {}
                ai_agent = profile.get('ai_agent') or {}
                resume = profile.get('resume') or {}
                reason = match.reason if isinstance(match.reason, dict) else {}

                candidate_context.append({
                    'applicant_id': str(match.applicant_id),
                    'name': match.applicant.name,
                    'email': match.applicant.email,
                    'deterministic_match_score_percent': round((match.score or 0.0) * 100, 1),
                    'recommendation': match.recommendation,
                    'skills': ai_agent.get('skills', []),
                    'preferred_roles': ai_agent.get('preferred_roles', []),
                    'years_experience': ai_agent.get('years_experience'),
                    'seniority': ai_agent.get('seniority', 'unknown'),
                    'experience_summary': _trim_text(ai_agent.get('experience_summary', ''), 900),
                    'summary': _trim_text(ai_agent.get('summary', ''), 900),
                    'projects': ai_agent.get('projects', []),
                    'education': ai_agent.get('education', []),
                    'resume_excerpt': _trim_text(resume.get('extracted_text', '') or ai_agent.get('source_text', ''), 1600),
                    'matching_reasons': reason.get('reasons', []),
                    'risks': reason.get('risks', []),
                    'matching_details': reason.get('details', {}),
                })

            if not candidate_context:
                continue

            prompt_payload = {
                'job': {
                    'id': str(job.id),
                    'title': job.title,
                    'organization': job.organization,
                    'location': job.location,
                    'type': job.type,
                    'salary': job.salary,
                    'department': job.department,
                    'description': _trim_text(job.description, 1800),
                    'requirements': job.requirements,
                    'intelligence': job.intelligence or {},
                    'responsibilities': job.responsibilities,
                    'benefits': job.benefits,
                },
                'candidates': candidate_context,
            }

            # Call AI Gateway with exponential backoff retry resolved from registry
            from app.ai.retry_policy import resolve_retry_count, log_retry
            MAX_RETRIES = resolve_retry_count("recruiter_agent")
            MAX_ATTEMPTS = MAX_RETRIES + 1
            base_delay = 2.0
            report = None
            success = False

            for attempt in range(1, MAX_ATTEMPTS + 1):
                try:
                    start_time = time.time()
                    report = await AIGateway.generate_structured_json(
                        agent_name="recruiter_agent",
                        context=prompt_payload,
                        schema=RECRUITER_AGENT_SCHEMA,
                        feature_name="recruiter_agent",
                        user_id=str(processing_job.recruiter_id)
                    )
                    latency = time.time() - start_time
                    total_ai_latency += latency
                    success = True
                    break
                except Exception as e:
                    total_retries += 1
                    retry_stats_dict[f"batch_{batch_idx}_attempt_{attempt}"] = str(e)
                    
                    delay = base_delay * (2 ** (attempt - 1)) if attempt <= MAX_RETRIES else 0.0
                    outcome = "RETRYING" if attempt <= MAX_RETRIES else "FAILED"
                    
                    log_retry(
                        agent_name="recruiter_agent",
                        attempt_num=attempt,
                        max_attempts=MAX_ATTEMPTS,
                        delay=delay,
                        reason=str(e),
                        outcome=outcome
                    )
                    
                    if attempt <= MAX_RETRIES:
                        await asyncio.sleep(delay)

            if success and report:
                batch_reports_list.append(report)
                # Cache per-candidate reports on match records
                if 'top_candidates' in report:
                    for candidate_report in report['top_candidates']:
                        applicant_id = candidate_report.get('applicant_id')
                        match = next((m for m in batch if str(m.applicant_id) == applicant_id), None)
                        if match:
                            reason_data = match.reason if isinstance(match.reason, dict) else {}
                            reason_data['detailed_evaluation'] = candidate_report
                            match.reason = reason_data
                            flag_modified(match, "reason")
                            db.add(match)
                            processing_job.matched += 1
                        processing_job.processed += 1
            else:
                # Batch failed! Fallback to single candidate processing
                logger.info(f"Fallback to single candidate processing for batch {batch_idx}")
                for match in batch:
                    if not match.applicant:
                        continue
                    single_context = next((c for c in candidate_context if c['applicant_id'] == str(match.applicant_id)), None)
                    if not single_context:
                        continue

                    single_payload = {
                        'job': prompt_payload['job'],
                        'candidates': [single_context]
                    }

                    single_success = False
                    single_report = None
                    for attempt in range(1, MAX_ATTEMPTS + 1):
                        try:
                            start_time = time.time()
                            single_report = await AIGateway.generate_structured_json(
                                agent_name="recruiter_agent",
                                context=single_payload,
                                schema=RECRUITER_AGENT_SCHEMA,
                                feature_name="recruiter_agent",
                                user_id=str(processing_job.recruiter_id)
                            )
                            latency = time.time() - start_time
                            total_ai_latency += latency
                            single_success = True
                            break
                        except Exception as e:
                            total_retries += 1
                            retry_stats_dict[f"candidate_{match.applicant_id}_attempt_{attempt}"] = str(e)
                            
                            delay = base_delay * (2 ** (attempt - 1)) if attempt <= MAX_RETRIES else 0.0
                            outcome = "RETRYING" if attempt <= MAX_RETRIES else "FAILED"
                            
                            log_retry(
                                agent_name="recruiter_agent",
                                attempt_num=attempt,
                                max_attempts=MAX_ATTEMPTS,
                                delay=delay,
                                reason=str(e),
                                outcome=outcome
                            )
                            
                            if attempt <= MAX_RETRIES:
                                await asyncio.sleep(delay)

                    if single_success and single_report and 'top_candidates' in single_report and single_report['top_candidates']:
                        cand_eval = single_report['top_candidates'][0]
                        batch_reports_list.append(single_report)
                        reason_data = match.reason if isinstance(match.reason, dict) else {}
                        reason_data['detailed_evaluation'] = cand_eval
                        match.reason = reason_data
                        flag_modified(match, "reason")
                        db.add(match)
                        processing_job.matched += 1
                    else:
                        # Candidate permanently failed
                        processing_job.failed += 1
                        failure_reasons_dict[str(match.applicant_id)] = f"Failed to evaluate candidate after {MAX_ATTEMPTS} attempts"

                    processing_job.processed += 1
                    # Intermediary save for individual progress updates
                    processing_job.progress_percentage = int((processing_job.processed / len(matches)) * 100)
                    elapsed = (datetime.utcnow() - started_at).total_seconds()
                    avg_time_per_cand = elapsed / max(processing_job.processed, 1)
                    eta_seconds = avg_time_per_cand * (len(matches) - processing_job.processed)
                    processing_job.estimated_completion_time = datetime.utcnow() + timedelta(seconds=eta_seconds)
                    processing_job.updated_at = datetime.utcnow()
                    await db.commit()
                    continue

            # Update progress metrics per batch
            processing_job.progress_percentage = int((processing_job.processed / len(matches)) * 100)
            elapsed = (datetime.utcnow() - started_at).total_seconds()
            avg_time_per_cand = elapsed / max(processing_job.processed, 1)
            eta_seconds = avg_time_per_cand * (len(matches) - processing_job.processed)
            processing_job.estimated_completion_time = datetime.utcnow() + timedelta(seconds=eta_seconds)
            processing_job.updated_at = datetime.utcnow()
            await db.commit()

        # Consolidate all evaluations
        evaluations = []
        for m in matches:
            await db.refresh(m)
            reason = m.reason if isinstance(m.reason, dict) else {}
            if 'detailed_evaluation' in reason:
                evaluations.append(reason['detailed_evaluation'])

        final_job_fit_summary = ""
        final_hiring_recommendation = ""
        final_missing_signals = set()
        final_shortlist_strategy = set()
        final_outreach_messages = []

        for r in batch_reports_list:
            if r.get('job_fit_summary'):
                final_job_fit_summary += r['job_fit_summary'] + "\n"
            if r.get('hiring_recommendation'):
                final_hiring_recommendation += r['hiring_recommendation'] + "\n"
            if r.get('missing_signals'):
                final_missing_signals.update(r['missing_signals'])
            if r.get('shortlist_strategy'):
                final_shortlist_strategy.update(r['shortlist_strategy'])
            if r.get('outreach_message'):
                final_outreach_messages.append(r['outreach_message'])

        final_job_fit_summary = final_job_fit_summary.strip()
        final_hiring_recommendation = final_hiring_recommendation.strip()

        if not final_job_fit_summary:
            final_job_fit_summary = "AI Recruiter Agent processing complete."
        if not final_hiring_recommendation:
            final_hiring_recommendation = "Please review candidate detailed evaluations below."

        if not pending_matches:
            # Everything was cached
            final_report = {
                'job_fit_summary': 'All candidates were previously evaluated. Showing cached results.',
                'hiring_recommendation': 'Review candidate evaluations below.',
                'top_candidates': evaluations,
                'missing_signals': [],
                'shortlist_strategy': ['Review the detailed evaluations.'],
                'outreach_message': 'Please refer to individual candidate profiles for outreach.',
                'model': 'cache',
                'candidate_count': len(evaluations),
                'generated_at': datetime.utcnow().isoformat()
            }
        else:
            final_report = {
                'job_fit_summary': final_job_fit_summary,
                'hiring_recommendation': final_hiring_recommendation,
                'top_candidates': evaluations,
                'missing_signals': list(final_missing_signals),
                'shortlist_strategy': list(final_shortlist_strategy),
                'outreach_message': "\n\n".join(final_outreach_messages) if final_outreach_messages else "No outreach message generated.",
                'model': 'ai-gateway-async',
                'candidate_count': len(evaluations),
                'generated_at': datetime.utcnow().isoformat()
            }

        # Estimate tokens
        prompt_tokens = len(json.dumps(candidate_context)) // 4 if candidate_context else 0
        completion_tokens = len(json.dumps(final_report)) // 4
        total_tokens = prompt_tokens + completion_tokens

        # Final Job Updates
        completed_at = datetime.utcnow()
        processing_job.status = 'completed'
        processing_job.completed_at = completed_at
        processing_job.progress_percentage = 100
        processing_job.execution_duration = (completed_at - started_at).total_seconds()
        processing_job.results = final_report
        processing_job.success_rate = (processing_job.matched / len(matches)) if len(matches) > 0 else 1.0
        processing_job.retry_count = total_retries
        processing_job.ai_latency = total_ai_latency
        processing_job.ai_token_usage = {
            'prompt_tokens': prompt_tokens,
            'completion_tokens': completion_tokens,
            'total_tokens': total_tokens
        }
        processing_job.failure_reasons = failure_reasons_dict
        processing_job.retry_statistics = retry_stats_dict
        processing_job.updated_at = datetime.utcnow()
        await db.commit()

        # Log metrics for observability
        logger.info(
            f"[RECRUITER_AGENT_METRICS] JobID: {processing_job.job_id} | "
            f"QueueWaitTime: {processing_job.queue_wait_time}s | "
            f"ExecutionDuration: {processing_job.execution_duration}s | "
            f"AILatency: {processing_job.ai_latency}s | "
            f"TokensUsed: {processing_job.ai_token_usage} | "
            f"SuccessRate: {processing_job.success_rate:.2f} | "
            f"Retries: {processing_job.retry_count} | "
            f"Failures: {processing_job.failed}"
        )
