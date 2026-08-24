import asyncio
import json
import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from ..celery_app import celery_app
from ..database import AsyncSessionLocal
from ..models import Job, Application, User, ApplicantPortfolio, AIHiringSheet, Notification
from ..ai import calculate_multi_factor_score, cosine_similarity
from ..ai.gateway import AIGateway
from ..ai.fallback import FallbackEngine
from ..ai.context_engine import DynamicContextAssembler


async def run_resume_selection(db: AsyncSession, job_id: str, limit: int | str) -> str:
    """
    Dispatches the resume selection process as a background task.
    Returns the celery task ID.
    """
    task = run_resume_selection_task.delay(str(job_id), str(limit))
    return task.id


@celery_app.task(name='talxbird.run_resume_selection_task')
def run_resume_selection_task(job_id: str, limit: str):
    asyncio.run(_async_run_resume_selection_task(job_id, limit))


async def _async_run_resume_selection_task(job_id: str, limit: str):
    async with AsyncSessionLocal() as db:
        try:
            # 1. Fetch the Job
            result = await db.execute(select(Job).filter(Job.id == job_id))
            job = result.scalar_one_or_none()
            if not job:
                print(f"[Resume Selection] Job {job_id} not found")
                return

            # 2. Fetch all Applications with their ApplicantPortfolios
            result = await db.execute(
                select(Application).filter(Application.job_id == job_id)
            )
            applications = result.scalars().all()

            if not applications:
                return

            # Prepare embedding provider
            # Using AIGateway for embeddings
            job_intelligence = job.intelligence or {}
            
            # If job doesn't have an embedding in intelligence, try to compute or fallback
            job_emb = job_intelligence.get('embedding') or job.embedding
            if not job_emb:
                try:
                    job_text = f"{job.title} {job.description} {' '.join(job.requirements or [])}"
                    job_emb = await AIGateway.generate_embedding(job_text)
                except Exception as e:
                    print(f"[Resume Selection] Failed to generate job embedding: {e}")
                    job_emb = []

            # 3. Score all applicants
            scored_apps = []
            for app in applications:
                # Get portfolio version
                portfolio = None
                if app.portfolio_version:
                    res = await db.execute(
                        select(ApplicantPortfolio).filter(
                            ApplicantPortfolio.user_id == app.applicant_id,
                            ApplicantPortfolio.version == app.portfolio_version
                        )
                    )
                    portfolio = res.scalar_one_or_none()
                
                if not portfolio:
                    res = await db.execute(
                        select(ApplicantPortfolio).filter(
                            ApplicantPortfolio.user_id == app.applicant_id,
                            ApplicantPortfolio.is_active == True
                        )
                    )
                    portfolio = res.scalar_one_or_none()

                # In Phase 2, we fully replace this with DynamicContextAssembler.assemble_context(user_id=...)
                applicant_ai = portfolio.content if portfolio else {}
                
                # Compute Real Embedding Similarity
                embedding_sim = 0.0
                applicant_emb = applicant_ai.get('embedding')
                if not applicant_emb and portfolio:
                    try:
                        app_text = json.dumps(applicant_ai)
                        applicant_emb = await AIGateway.generate_embedding(app_text)
                    except Exception as e:
                        print(f"[Resume Selection] Failed to generate applicant embedding: {e}")
                
                if job_emb and applicant_emb:
                    embedding_sim = cosine_similarity(job_emb, applicant_emb)
                else:
                    # Fallback if embeddings totally fail
                    embedding_sim = 0.5
                
                score = calculate_multi_factor_score(job, applicant_ai, embedding_similarity=embedding_sim)
                
                scored_apps.append({
                    "application": app,
                    "portfolio": portfolio,
                    "score": score,
                    "applicant_ai": applicant_ai,
                    "resume_text": app.resume.extracted_text if (app.resume and hasattr(app.resume, 'extracted_text')) else ""
                })

            # 4. Sort and Shortlist
            scored_apps.sort(key=lambda x: x["score"], reverse=True)
            
            if limit != 'all':
                try:
                    limit_val = int(limit)
                    scored_apps = scored_apps[:limit_val]
                except ValueError:
                    pass

            # 5. Generate AI Hiring Sheets ONLY for Shortlisted Candidates
            # Using AIGateway for structured JSON
            
            for item in scored_apps:
                app = item["application"]
                applicant_ai = item["applicant_ai"]
                
                # Update application status
                if app.status in ['applied', 'pending', 'reviewed']:
                    app.status = 'shortlisted'
                    
                # Check if a sheet already exists for this application
                res = await db.execute(
                    select(AIHiringSheet).filter(AIHiringSheet.application_id == app.id)
                )
                existing_sheet = res.scalar_one_or_none()
                
                if not existing_sheet:
                    # Try LLM, fallback to template
                    sheet_content = None
                    try:
                        try:
                            from app.ai.context_engine import DynamicContextAssembler
                            context = DynamicContextAssembler.assemble_context_by_template(
                                db, "ResumeSelectionTemplate", str(app.applicant_id), str(job_id)
                            )
                        except Exception as e:
                            print(f"[Resume Selection] Failed to assemble context: {e}")
                            context = {"applicant_ai": applicant_ai}
                        sheet_content = await AIGateway.generate_structured_json(
                            agent_name="resume_selection",
                            context=context,
                            feature_name="resume_selection"
                        )
                        # Inject IDs to match expected schema just in case LLM missed them
                        sheet_content["candidateId"] = str(app.applicant_id)
                        sheet_content["jobId"] = str(job.id)
                        sheet_content["generatedAt"] = datetime.now(timezone.utc).isoformat()
                    except Exception as e:
                        print(f"[Resume Selection] LLM failed, using fallback template. Error: {e}")
                        sheet_content = FallbackEngine.get_fallback_hiring_sheet(
                            applicant_name=app.applicant.name if app.applicant else "Candidate",
                            score=item["score"],
                            reasons=[],
                            risks=[str(e)],
                            details={}
                        )
                    
                    new_sheet = AIHiringSheet(
                        application_id=app.id,
                        content=sheet_content,
                        created_at=datetime.now(timezone.utc)
                    )
                    db.add(new_sheet)
                else:
                    app.status = 'shortlisted'

            await db.commit()

            # 6. Notify Recruiter via WebSockets
            notif = Notification(
                user_id=job.recruiter_id,
                title="AI Analysis Complete",
                message=f"Resume Selection completed for {job.title}. {len(scored_apps)} candidates shortlisted.",
                type="agent_update",
                read=False
            )
            db.add(notif)
            await db.commit()
            await db.refresh(notif)
            
            from ..routes.notifications import broadcast_new_notification
            await broadcast_new_notification(str(job.recruiter_id), notif)

        except Exception as e:
            print(f"[Resume Selection Task] Error: {e}")



async def get_hiring_sheet_async(db: AsyncSession, application_id: str):
    res = await db.execute(
        select(AIHiringSheet).filter(AIHiringSheet.application_id == application_id)
    )
    sheet = res.scalar_one_or_none()
    
    if sheet:
        return sheet.content
    return None
