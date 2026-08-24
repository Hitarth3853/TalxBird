from celery import shared_task
from sqlalchemy import select
import asyncio
from uuid import UUID
from ..database import AsyncSessionLocal
from ..models import User, Job, CareerAgentActivity, Application

@shared_task(name="talxbird.agent_orchestrator.handle_new_job_event")
def handle_new_job_event(job_id: str):
    """
    Listens for new jobs. Finds users with agent_enabled=True and triggers matching engine.
    """
    async def process():
        from .matching_engine import evaluate_job_for_user
        
        async with AsyncSessionLocal() as db:
            job_result = await db.execute(select(Job).where(Job.id == UUID(job_id)))
            job = job_result.scalar_one_or_none()
            if not job:
                return
                
            # Pre-fetch users who already applied to avoid duplicate processing
            app_result = await db.execute(select(Application.applicant_id).where(Application.job_id == UUID(job_id)))
            already_applied = {app for app in app_result.scalars().all()}

            result = await db.execute(select(User).where(User.role == 'applicant'))
            users = result.scalars().all()
            
            for user in users:
                if user.id in already_applied:
                    continue
                    
                profile = user.profile or {}
                career_agent = profile.get("career_agent", {})
                
                if not career_agent.get("enabled"):
                    continue
                
                preferred_departments = career_agent.get("preferred_departments", [])
                preferred_roles = career_agent.get("preferred_roles", [])
                blocked_companies = career_agent.get("blocked_companies", [])
                preferred_locations = profile.get("preferred_locations", [])
                work_mode = career_agent.get("work_mode")
                employment_type = career_agent.get("employment_type")
                min_expected_salary = career_agent.get("min_expected_salary")
                experience_level = profile.get("experience_level")
                education_level = profile.get("education_level")
                
                if job.organization in blocked_companies:
                    continue
                
                if preferred_departments and job.department not in preferred_departments:
                    skip_log = CareerAgentActivity(
                        user_id=user.id,
                        job_id=job.id,
                        action_type='SKIP',
                        title=f"Skipped {job.title} at {job.organization}",
                        details={"reason": f"Department mismatch. Job is {job.department}."}
                    )
                    db.add(skip_log)
                    continue

                if preferred_roles:
                    match_found = any(role.lower() in job.title.lower() for role in preferred_roles)
                    if not match_found:
                        skip_log = CareerAgentActivity(
                            user_id=user.id,
                            job_id=job.id,
                            action_type='SKIP',
                            title=f"Skipped {job.title} at {job.organization}",
                            details={"reason": "Role title mismatch against preferred roles."}
                        )
                        db.add(skip_log)
                        continue
                        
                if preferred_locations and job.location.lower() != 'remote':
                    match_found = any(loc.lower() in job.location.lower() for loc in preferred_locations)
                    if not match_found:
                        skip_log = CareerAgentActivity(
                            user_id=user.id,
                            job_id=job.id,
                            action_type='SKIP',
                            title=f"Skipped {job.title} at {job.organization}",
                            details={"reason": "Location mismatch."}
                        )
                        db.add(skip_log)
                        continue

                # Basic salary check (very naive implementation)
                if min_expected_salary:
                    # Strip non-numeric and convert to int
                    job_sal_str = ''.join(filter(str.isdigit, str(job.salary)))
                    expected_sal_str = ''.join(filter(str.isdigit, str(min_expected_salary)))
                    if job_sal_str and expected_sal_str:
                        if int(job_sal_str) < int(expected_sal_str):
                            skip_log = CareerAgentActivity(
                                user_id=user.id,
                                job_id=job.id,
                                action_type='SKIP',
                                title=f"Skipped {job.title} at {job.organization}",
                                details={"reason": "Salary below minimum expectations."}
                            )
                            db.add(skip_log)
                            continue
                            
                if experience_level:
                    reqs_str = str(job.requirements).lower()
                    exp_lvl = str(experience_level).lower()
                    if "senior" in exp_lvl and "junior" in reqs_str:
                        skip_log = CareerAgentActivity(
                            user_id=user.id,
                            job_id=job.id,
                            action_type='SKIP',
                            title=f"Skipped {job.title} at {job.organization}",
                            details={"reason": "Experience level mismatch (Too Junior)."}
                        )
                        db.add(skip_log)
                        continue
                        
                scan_log = CareerAgentActivity(
                    user_id=user.id,
                    job_id=job.id,
                    action_type='SCAN',
                    title=f"Evaluating {job.title} at {job.organization}",
                    details={"message": "Passed pre-filters, queuing for AI Match."}
                )
                db.add(scan_log)

                evaluate_job_for_user.delay(job_id, str(user.id))
            
            await db.commit()
                    
    asyncio.run(process())

@shared_task(name="talxbird.agent_orchestrator.handle_company_event")
def handle_company_event(organization_id: str, event_trigger: str):
    """
    Listens for organization updates (e.g. 'Organization Created', 'Profile Updated')
    and triggers the Organization Intelligence Agent.
    """
    from .company_intelligence_agent import analyze_company
    
    # Trigger the modular pipeline asynchronously
    analyze_company.delay(organization_id, event_trigger)
