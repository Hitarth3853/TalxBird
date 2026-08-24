from celery import shared_task
import asyncio
import hashlib
import json
from sqlalchemy import select, update
from uuid import UUID
from datetime import datetime, timezone
from ..database import AsyncSessionLocal
from ..models import User, ApplicantPortfolio, Resume, Notification, CareerDNA

from ..ai.gateway import AIGateway


STRUCTURED_EXTRACTION_SCHEMA = {
    "name": "StructuredResumeExtraction",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "skills": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "skill_name": {"type": "string"},
                        "domain": {"type": "string"},
                        "proficiency": {"type": "integer", "description": "1 to 5"},
                        "years_experience": {"type": "number"},
                        "confidence_score": {"type": "number"}
                    },
                    "required": ["skill_name", "domain", "proficiency", "years_experience", "confidence_score"],
                    "additionalProperties": False
                }
            },
            "timeline_events": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "event_type": {"type": "string", "enum": ["job", "education", "project", "certification"]},
                        "title": {"type": "string"},
                        "organization": {"type": "string"},
                        "description": {"type": "string"}
                    },
                    "required": ["event_type", "title", "organization", "description"],
                    "additionalProperties": False
                }
            },
            "portfolio_data": {
                "type": "object",
                "properties": {
                    "careerLevel": {"type": "string"},
                    "primaryDomain": {"type": "string"},
                    "careerSummary": {"type": "string"},
                    "recommendedJobRoles": {"type": "array", "items": {"type": "string"}},
                    "confidenceScore": {"type": "integer"}
                },
                "required": ["careerLevel", "primaryDomain", "careerSummary", "recommendedJobRoles", "confidenceScore"],
                "additionalProperties": False
            }
        },
        "required": ["skills", "timeline_events", "portfolio_data"],
        "additionalProperties": False
    }
}

PORTFOLIO_SCHEMA = {
    "name": "ApplicantPortfolio",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "careerLevel": {"type": "string"},
            "primaryDomain": {"type": "string"},
            "secondaryDomains": {"type": "array", "items": {"type": "string"}},
            "technicalStrengths": {"type": "array", "items": {"type": "string"}},
            "technicalWeaknesses": {"type": "array", "items": {"type": "string"}},
            "softSkills": {"type": "array", "items": {"type": "string"}},
            "leadershipScore": {"type": "integer"},
            "communicationScore": {"type": "integer"},
            "problemSolvingScore": {"type": "integer"},
            "learningVelocity": {"type": "string"},
            "careerSummary": {"type": "string"},
            "recommendedJobRoles": {"type": "array", "items": {"type": "string"}},
            "recommendedIndustries": {"type": "array", "items": {"type": "string"}},
            "improvementAreas": {"type": "array", "items": {"type": "string"}},
            "confidenceScore": {"type": "integer"}
        },
        "required": [
            "careerLevel", "primaryDomain", "secondaryDomains", 
            "technicalStrengths", "technicalWeaknesses", "softSkills", 
            "leadershipScore", "communicationScore", "problemSolvingScore", 
            "learningVelocity", "careerSummary", "recommendedJobRoles", 
            "recommendedIndustries", "improvementAreas", "confidenceScore"
        ],
        "additionalProperties": False
    }
}

def compute_state_hash(user_profile: dict, resume_text: str) -> str:
    """Computes a SHA-256 hash of the career-relevant fields to detect meaningful changes."""
    # We only care about fields that affect the portfolio
    career_agent = user_profile.get("career_agent", {})
    state_dict = {
        "resume": resume_text,
        "skills": career_agent.get("skills", []),
        "preferred_departments": career_agent.get("preferred_departments", []),
        "preferred_roles": career_agent.get("preferred_roles", []),
        "projects": user_profile.get("projects", []),
        "experience": user_profile.get("experience", []),
        "education": user_profile.get("education", []),
        "certifications": user_profile.get("certifications", []),
        "github": user_profile.get("github", {}),
        "linkedin": user_profile.get("linkedin", "")
    }
    state_str = json.dumps(state_dict, sort_keys=True)
    return hashlib.sha256(state_str.encode('utf-8')).hexdigest()
@shared_task(name="talxbird.applicant_portfolio_agent.generate_applicant_portfolio")
def generate_applicant_portfolio(user_id: str):
    """
    Asynchronously generates the ApplicantPortfolio document from CareerAgent DNA.
    Triggered whenever profile, resume, or other DNA sources change.
    """
    async def process():
        async with AsyncSessionLocal() as db:
            user = (await db.execute(select(User).where(User.id == UUID(user_id)))).scalar_one_or_none()
            if not user:
                return

            profile = user.profile or {}
            
            # 1. Fetch Active Resume
            resume_result = await db.execute(select(Resume).where(Resume.user_id == UUID(user_id), Resume.is_active == True))
            active_resume = resume_result.scalar_one_or_none()
            resume_text = active_resume.extracted_text if active_resume else ""

            # 2. Compute State Hash
            current_hash = compute_state_hash(profile, resume_text)

            # 3. Check for existing active portfolio to avoid unnecessary LLM calls
            latest_portfolio_result = await db.execute(
                select(ApplicantPortfolio)
                .where(ApplicantPortfolio.user_id == UUID(user_id))
                .order_by(ApplicantPortfolio.version.desc())
            )
            latest_portfolio = latest_portfolio_result.scalars().first()

            if latest_portfolio and latest_portfolio.source_hash == current_hash and latest_portfolio.is_active:
                print(f"[ApplicantPortfolioAgent] No meaningful changes detected for {user_id}. Skipping LLM execution.")
                # Ensure needs_refresh is false if it matches
                if latest_portfolio.needs_refresh:
                    latest_portfolio.needs_refresh = False
                    await db.commit()
                return

            print(f"[ApplicantPortfolioAgent] Changes detected for {user_id}. Running AI analysis...")
            
            # 4. Aggregate Context
            context = {
                "profile": profile,
                "resume_text": resume_text,
                "previous_portfolio": latest_portfolio.content if latest_portfolio else None
            }

            # 5. Call AI Gateway
            try:
                ai_content = await AIGateway.generate_structured_json(
                    agent_name="applicant_portfolio_agent",
                    context=context,
                    schema=PORTFOLIO_SCHEMA,
                    feature_name="applicant_portfolio"
                )
            except Exception as e:
                print(f"[ApplicantPortfolioAgent] AI Generation failed: {e}")
                # Fallback to empty/basic structure
                ai_content = {
                    "careerLevel": "Unknown",
                    "primaryDomain": "Unknown",
                    "secondaryDomains": [],
                    "technicalStrengths": profile.get("career_agent", {}).get("skills", []),
                    "technicalWeaknesses": [],
                    "softSkills": [],
                    "leadershipScore": 50,
                    "communicationScore": 50,
                    "problemSolvingScore": 50,
                    "learningVelocity": "Average",
                    "careerSummary": f"Basic profile for {user.name}. Needs AI analysis retry.",
                    "recommendedJobRoles": [],
                    "recommendedIndustries": [],
                    "improvementAreas": ["Complete profile and upload resume"],
                    "confidenceScore": 0
                }

            # 6. Deactivate old portfolios
            await db.execute(
                update(ApplicantPortfolio)
                .where(ApplicantPortfolio.user_id == UUID(user_id))
                .values(is_active=False)
            )

            next_version = (latest_portfolio.version + 1) if latest_portfolio else 1

            # 7. Create new portfolio
            new_portfolio = ApplicantPortfolio(
                user_id=UUID(user_id),
                version=next_version,
                content=ai_content,
                is_active=True,
                source_hash=current_hash,
                last_source_update=datetime.now(timezone.utc),
                needs_refresh=False
            )
            db.add(new_portfolio)
            await db.commit()
            
            # 7.5 Create versioned CareerDNA mapping semantic components
            try:
                # In production, these semantic blocks come directly from LLM generation
                lite_components = {
                    "core_skills": ai_content.get("technicalStrengths", []),
                    "years_experience": profile.get("experience_years", 0),
                    "seniority": ai_content.get("careerLevel", "Unknown"),
                    "domain": ai_content.get("primaryDomain", "Unknown")
                }
                standard_components = {**lite_components, "experience_summary": ai_content.get("careerSummary", "")}
                
                new_career_dna = CareerDNA(
                    user_id=UUID(user_id),
                    version=next_version,
                    content_hash=current_hash,  # Tied to the same state hash
                    semantic_components={
                        "core_skills": lite_components["core_skills"],
                        "years_experience": lite_components["years_experience"],
                        "seniority": lite_components["seniority"],
                        "domain": lite_components["domain"],
                        "experience_summary": standard_components["experience_summary"]
                    },
                    is_active=True
                )
                db.add(new_career_dna)
                await db.commit()
            except Exception as e:
                print(f"[ApplicantPortfolioAgent] Failed to generate CareerDNA: {e}")
            
            # 8. Notify user
            from ..routes.notifications import broadcast_new_notification
            
            notif = Notification(
                user_id=UUID(user_id),
                title="AI Career Portfolio Updated",
                message=f"Your AI Career Portfolio (v{next_version}) has been regenerated based on your recent updates.",
                type="system",
                created_at=datetime.now(timezone.utc)
            )
            db.add(notif)
            await db.commit()
            
            try:
                await broadcast_new_notification(str(user_id), notif)
            except Exception as e:
                print(f"[ApplicantPortfolioAgent] Failed to broadcast notification: {e}")

    asyncio.run(process())



"""
@shared_task(name="talxbird.applicant_portfolio_agent.process_resume_upload")
def process_resume_upload(user_id: str, resume_id: str):
    """
    Phase 2: Modular Ingestion & Embeddings Pipeline
    Chunks the resume and generates embeddings for ApplicantMemoryChunk.
    """
    async def process():
        from ..models import ApplicantMemory, ApplicantMemoryChunk
        async with AsyncSessionLocal() as db:
            # 1. Fetch Resume
            resume_result = await db.execute(select(Resume).where(Resume.id == UUID(resume_id)))
            resume = resume_result.scalar_one_or_none()
            if not resume or not resume.extracted_text:
                print(f"[ProcessResumeUpload] Resume {resume_id} not found or empty.")
                return

            # 2. Ensure ApplicantMemory exists
            memory_result = await db.execute(select(ApplicantMemory).where(ApplicantMemory.user_id == UUID(user_id)))
            memory = memory_result.scalar_one_or_none()
            if not memory:
                memory = ApplicantMemory(user_id=UUID(user_id))
                db.add(memory)
                await db.commit()
                await db.refresh(memory)

            # 3. Simple semantic chunking (split by double newlines to simulate paragraph/section chunking)
            text_chunks = [c.strip() for c in resume.extracted_text.split('\n\n') if len(c.strip()) > 50]
            
            print(f"[ProcessResumeUpload] Chunking resume {resume_id} into {len(text_chunks)} semantic blocks.")


            # Phase 4 Refactor: Instead of unstructured chunks, parse into Graph and Timeline
            from app.models import ApplicantSkillNode, ApplicantTimelineEvent
            
            print(f"[ProcessResumeUpload] Orchestrating structured ingestion into Skill Graph and Career Timeline for {user_id}")
            
            # Call AIGateway to extract structured JSON of skills/jobs from the raw text
            extraction_context = {"resume_text": resume.extracted_text}
            
            try:
                extraction = await AIGateway.generate_structured_json(
                    agent_name="applicant_portfolio_agent",
                    context=extraction_context,
                    schema=STRUCTURED_EXTRACTION_SCHEMA,
                    feature_name="resume_extraction"
                )
                
                extracted_skills = extraction.get("skills", [])
                extracted_events = extraction.get("timeline_events", [])
            except Exception as e:
                print(f"[ProcessResumeUpload] AI Extraction failed: {e}")
                extracted_skills = []
                extracted_events = []
            
            for s in extracted_skills:
                skill_node = ApplicantSkillNode(
                    user_id=UUID(user_id),
                    skill_name=s.get("skill_name"),
                    domain=s.get("domain"),
                    proficiency=s.get("proficiency"),
                    years_experience=s.get("years_experience"),
                    confidence_score=s.get("confidence_score"),
                    verification_status='inferred',
                    evidence_references=[{"source": f"resume_{resume_id}"}]
                )
                db.add(skill_node)
                
            for j in extracted_events:
                event = ApplicantTimelineEvent(
                    user_id=UUID(user_id),
                    event_type=j.get("event_type"),
                    title=j.get("title"),
                    organization=j.get("organization"),
                    description=j.get("description"),
                    evidence_references=[{"source": f"resume_{resume_id}"}]
                )
                db.add(event)

            portfolio_data = extraction.get("portfolio_data", {})
            if portfolio_data:
                from app.models import ApplicantPortfolio, CareerDNA
                from datetime import datetime, timezone
                import hashlib
                
                state_hash = hashlib.sha256(resume.extracted_text.encode('utf-8')).hexdigest()
                
                # Create ApplicantPortfolio
                new_portfolio = ApplicantPortfolio(
                    user_id=UUID(user_id),
                    version=1,
                    content=portfolio_data,
                    is_active=True,
                    source_hash=state_hash,
                    last_source_update=datetime.now(timezone.utc),
                    needs_refresh=False
                )
                db.add(new_portfolio)
                
                # Create CareerDNA
                new_career_dna = CareerDNA(
                    user_id=UUID(user_id),
                    version=1,
                    content_hash=state_hash,
                    semantic_components={
                        "core_skills": [s.get("skill_name") for s in extracted_skills],
                        "years_experience": sum([s.get("years_experience", 0) for s in extracted_skills]),
                        "seniority": portfolio_data.get("careerLevel", "Unknown"),
                        "domain": portfolio_data.get("primaryDomain", "Unknown"),
                        "experience_summary": portfolio_data.get("careerSummary", "")
                    },
                    is_active=True
                )
                db.add(new_career_dna)
                
            await db.commit()

            
            await db.commit()
            print(f"[ProcessResumeUpload] Successfully processed embeddings for user {user_id}")

    asyncio.run(process())
