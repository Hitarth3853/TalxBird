import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from ..models import Job, JobActivityEvent, Application
import logging

logger = logging.getLogger(__name__)

class HiringIntelligenceEngine:
    @staticmethod
    async def record_activity(db: AsyncSession, job_id: str, recruiter_id: str, action_type: str, details: dict = None):
        """
        Record a meaningful hiring event by a recruiter and re-evaluate the job's engagement state and health.
        """
        try:
            event = JobActivityEvent(
                job_id=job_id,
                recruiter_id=recruiter_id,
                action_type=action_type,
                details=details or {},
                created_at=datetime.datetime.now(datetime.timezone.utc)
            )
            db.add(event)

            job = await db.get(Job, job_id)
            if job:
                job.last_activity_at = datetime.datetime.now(datetime.timezone.utc)
                job.engagement_state = await HiringIntelligenceEngine.evaluate_job_state(db, job)
                # Compute Hiring Health asynchronously or synchronously
                job.hiring_health_score, job.hiring_velocity_metrics = await HiringIntelligenceEngine.compute_hiring_velocity(db, job)
                db.add(job)
            
            await db.commit()
            logger.info(f"[HiringIntelligenceEngine] Recorded '{action_type}' for job {job_id}")
        except Exception as e:
            logger.error(f"[HiringIntelligenceEngine] Failed to record activity: {e}")
            await db.rollback()

    @staticmethod
    async def evaluate_job_state(db: AsyncSession, job: Job) -> str:
        """
        Determines the engagement state based on business rules and workflow progression.
        States: Actively Hiring, Review Pending, Reviewing Applications, Interviewing, Offer Stage, Hiring Paused, Low Activity, Dormant, Filled, Archived, Closed, Expired
        """
        if job.status == 'closed':
            return 'Closed'
        if job.status == 'archived':
            return 'Archived'
        if job.status == 'paused':
            return 'Hiring Paused'
            
        now = datetime.datetime.now(datetime.timezone.utc)
        last_activity = job.last_activity_at or job.posted_at
        if last_activity.tzinfo is None:
            last_activity = last_activity.replace(tzinfo=datetime.timezone.utc)

        days_inactive = (now - last_activity).days

        # Get recent events to determine intent
        event_res = await db.execute(
            select(JobActivityEvent)
            .where(JobActivityEvent.job_id == job.id)
            .order_by(JobActivityEvent.created_at.desc())
            .limit(10)
        )
        recent_events = event_res.scalars().all()
        recent_action_types = [e.action_type for e in recent_events]
        
        # High-intent states stick around longer even with some inactivity
        if 'sent_offer' in recent_action_types and days_inactive <= 14:
            return 'Offer Stage'
        if 'scheduled_interview' in recent_action_types and days_inactive <= 21:
            return 'Interviewing'

        # Fetch applications count
        apps_res = await db.execute(select(func.count()).where(Application.job_id == job.id))
        app_count = apps_res.scalar() or 0

        # Normal states based on activity
        if days_inactive > 21:
            return 'Dormant'
        elif days_inactive > 10:
            return 'Low Activity'

        # If they haven't done anything recently but have applicants
        if not recent_events and app_count > 0:
            return 'Review Pending'

        if any(act in recent_action_types for act in ['viewed_applications', 'moved_stage', 'viewed_ai_sheet', 'viewed_resume', 'compared_candidates']):
            return 'Reviewing Applications'

        return 'Actively Hiring'

    @staticmethod
    async def compute_hiring_velocity(db: AsyncSession, job: Job) -> tuple[int, dict]:
        """
        Computes the Hiring Health Score (0-100) and metrics JSON.
        """
        # Baseline score starts at 75
        score = 75
        metrics = {}
        
        # Fetch total applications
        apps_res = await db.execute(select(Application).where(Application.job_id == job.id))
        applications = apps_res.scalars().all()
        total_apps = len(applications)
        
        metrics['applications_received'] = total_apps
        
        # Time decay penalty
        now = datetime.datetime.now(datetime.timezone.utc)
        last_activity = job.last_activity_at or job.posted_at
        if last_activity.tzinfo is None:
            last_activity = last_activity.replace(tzinfo=datetime.timezone.utc)
        days_inactive = (now - last_activity).days
        
        if days_inactive > 7:
            score -= (days_inactive - 7) * 2  # -2 points for every day inactive past 7 days
            
        # Reward for high velocity stages
        event_res = await db.execute(
            select(JobActivityEvent.action_type, func.count())
            .where(JobActivityEvent.job_id == job.id)
            .group_by(JobActivityEvent.action_type)
        )
        event_counts = {row[0]: row[1] for row in event_res.all()}
        
        metrics['resumes_reviewed'] = event_counts.get('viewed_resume', 0)
        metrics['shortlisted'] = event_counts.get('moved_stage', 0) # proxy
        metrics['interviews'] = event_counts.get('scheduled_interview', 0)
        
        if total_apps > 0:
            review_rate = min(1.0, metrics['resumes_reviewed'] / total_apps)
            score += int(review_rate * 15) # Up to 15 bonus points for reviewing apps
            metrics['review_rate'] = review_rate
            
        if metrics['interviews'] > 0:
            score += 10 # Bonus for actively interviewing
            
        # Ensure score is within bounds
        score = max(0, min(100, score))
        
        return score, metrics

    @staticmethod
    async def get_job_engagement(db: AsyncSession, job_id: str) -> dict:
        """
        Retrieves the current engagement state without full re-evaluation to save DB hits,
        unless a quick check shows it should be dormant based on time alone.
        """
        job = await db.get(Job, job_id)
        if not job:
            return None
        
        now = datetime.datetime.now(datetime.timezone.utc)
        last_activity = job.last_activity_at or job.posted_at
        if last_activity.tzinfo is None:
            last_activity = last_activity.replace(tzinfo=datetime.timezone.utc)
            
        days_inactive = (now - last_activity).days

        # Fast decay evaluation without db.commit if not strictly needed
        current_state = job.engagement_state
        
        if job.status in ['closed', 'archived', 'paused']:
            pass
        elif days_inactive > 21 and current_state not in ['Dormant', 'Paused', 'Closed', 'Expired', 'Archived', 'Filled']:
            current_state = 'Dormant'
        elif days_inactive > 10 and current_state in ['Actively Hiring', 'Reviewing Applications', 'Review Pending']:
            current_state = 'Low Activity'

        return {
            'state': current_state,
            'health_score': job.hiring_health_score,
            'last_activity_at': job.last_activity_at,
            'days_inactive': days_inactive
        }
