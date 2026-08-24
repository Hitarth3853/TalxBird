from celery import shared_task
import asyncio
from sqlalchemy import select
from uuid import UUID
from datetime import datetime, timezone
from ..database import AsyncSessionLocal
from ..models import Application, User, Job, Notification, CareerAgentActivity, Resume, ApplicantPortfolio

@shared_task(bind=True, name="talxbird.application_engine.autonomous_apply", max_retries=5, default_retry_delay=60)
def autonomous_apply(self, job_id: str, user_id: str, match_score: float, resume_id: str = None):
    async def process():
        try:
            async with AsyncSessionLocal() as db:
                existing = await db.execute(
                    select(Application).where(Application.job_id == UUID(job_id), Application.applicant_id == UUID(user_id))
                )
                if existing.scalar_one_or_none():
                    # Duplicate application, do not retry
                    return
                
                user = (await db.execute(select(User).where(User.id == UUID(user_id)))).scalar_one_or_none()
                job = (await db.execute(select(Job).where(Job.id == UUID(job_id)))).scalar_one_or_none()
                
                if not user or not job:
                    return

                # Validate required data
                if not user.profile:
                    raise ValueError("User profile is incomplete")

                # Get specific active resume if provided
                resume_version = None
                if resume_id:
                    active_resume_result = await db.execute(select(Resume).where(Resume.id == UUID(resume_id)))
                    active_resume = active_resume_result.scalar_one_or_none()
                    if active_resume:
                        resume_version = active_resume.version
                else:
                    # Fallback to whatever active resume exists for user
                    active_resume_result = await db.execute(select(Resume).where(Resume.user_id == UUID(user_id), Resume.is_active == True))
                    active_resume = active_resume_result.scalar_one_or_none()
                    if active_resume:
                        resume_version = active_resume.version

                # Get active portfolio version
                portfolio_result = await db.execute(
                    select(ApplicantPortfolio)
                    .where(ApplicantPortfolio.user_id == UUID(user_id), ApplicantPortfolio.is_active == True)
                )
                active_portfolio = portfolio_result.scalar_one_or_none()
                portfolio_version = active_portfolio.version if active_portfolio else None

                app = Application(
                    job_id=UUID(job_id),
                    applicant_id=UUID(user_id),
                    status='applied',
                    applied_at=datetime.now(timezone.utc),
                    cover_letter=f"Autonomously submitted by Career Agent (Match Score: {match_score}%)",
                    resume_version=resume_version,
                    portfolio_version=portfolio_version
                )
                db.add(app)
                
                notif = Notification(
                    user_id=UUID(user_id),
                    title="Agent Auto-Applied!",
                    message=f"Your Career Agent successfully applied to {job.organization} for {job.title} with a {match_score}% AI Match.",
                    type="application",
                    created_at=datetime.now(timezone.utc)
                )
                db.add(notif)

                # Log activity
                apply_log = CareerAgentActivity(
                    user_id=UUID(user_id),
                    job_id=UUID(job_id),
                    action_type='APPLY',
                    title=f"Auto-Applied to {job.title} at {job.organization}",
                    details={"score": match_score}
                )
                db.add(apply_log)
                
                await db.commit()
                
                # Emit internal event for analytics and synchronization
                # Here we could trigger another task or websockets
                try:
                    from ..routes.notifications import broadcast_new_notification
                    await broadcast_new_notification(str(user.id), notif)
                    # We can also broadcast APPLICATION_CREATED if the frontend is listening for it
                except Exception as e:
                    print(f"[Application Engine] Error broadcasting notification: {e}")
                    
        except Exception as exc:
            # Permanent validation failures shouldn't retry
            if isinstance(exc, ValueError):
                print(f"[Application Engine] Validation failed permanently: {exc}")
                return
            
            # Resolve retry policy from registry
            from app.ai.retry_policy import resolve_retry_count, log_retry
            max_retries = resolve_retry_count("career_coach")
            attempt_num = self.request.retries + 1
            max_attempts = max_retries + 1
            
            if attempt_num >= max_attempts:
                log_retry(
                    agent_name="career_coach",
                    attempt_num=attempt_num,
                    max_attempts=max_attempts,
                    delay=0.0,
                    reason=str(exc),
                    outcome="FAILED"
                )
                raise exc
            
            delay = 2.0 * (2 ** self.request.retries)
            log_retry(
                agent_name="career_coach",
                attempt_num=attempt_num,
                max_attempts=max_attempts,
                delay=delay,
                reason=str(exc),
                outcome="RETRYING"
            )
            raise self.retry(exc=exc, countdown=int(delay))

    asyncio.run(process())
