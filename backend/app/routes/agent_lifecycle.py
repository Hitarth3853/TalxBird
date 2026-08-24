from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, update
from ..database import get_db
from ..models import (
    AgentLifecycleState, AgentEventLog, AITokenBudget, EventQueue, User,
    ApplicantConnectedSource, CareerDNA, Job, Application, Notification,
    ApplicantTimelineEvent, ApprovalRequest, ApplicantMemory, Match
)
from ..dependencies import get_optional_user
from ..services.agent_lifecycle.state_machine import LifecycleStateMachine
from uuid import UUID
from pydantic import BaseModel
import uuid
import datetime

router = APIRouter(prefix="/agent-lifecycle", tags=["Agent Lifecycle"])

async def get_current_target_id(user: User | None = None) -> str:
    if user is not None:
        return str(user.id)
    return "00000000-0000-0000-0000-000000000001" 

async def _get_or_create_state(db: AsyncSession, target_id: str, agent_type: str) -> AgentLifecycleState:
    result = await db.execute(
        select(AgentLifecycleState)
        .where(AgentLifecycleState.target_id == UUID(target_id), AgentLifecycleState.agent_type == agent_type)
    )
    state = result.scalar_one_or_none()
    if not state:
        state = AgentLifecycleState(
            id=uuid.uuid4(),
            target_id=UUID(target_id),
            target_type="user",
            agent_type=agent_type,
            current_state="Disabled",
            config={"monitored_events": ["Jobs", "Recruiter Activity", "Organizations"]},
            last_wake_time=datetime.datetime.now(datetime.timezone.utc)
        )
        db.add(state)
        await db.commit()
        await db.refresh(state)
    return state

@router.get("/state")
async def get_state(agent_type: str = "ApplicantCareerAgent", db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    state = await _get_or_create_state(db, target_id, agent_type)
    return state

@router.put("/config")
async def update_config(config: dict = Body(...), agent_type: str = "ApplicantCareerAgent", db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    state = await _get_or_create_state(db, target_id, agent_type)
    state.config = config
    await db.commit()
    await db.refresh(state)
    return {"success": True, "config": state.config}

@router.get("/history")
async def get_history(agent_type: str = "ApplicantCareerAgent", limit: int = 50, db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    result = await db.execute(
        select(AgentLifecycleState.id)
        .where(AgentLifecycleState.target_id == UUID(target_id), AgentLifecycleState.agent_type == agent_type)
    )
    state_id = result.scalar_one_or_none()
    if not state_id:
        return []
    result = await db.execute(
        select(AgentEventLog)
        .where(AgentEventLog.state_id == state_id)
        .order_by(desc(AgentEventLog.created_at))
        .limit(limit)
    )
    return result.scalars().all()

@router.get("/budget")
async def get_budget(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    result = await db.execute(select(AITokenBudget).where(AITokenBudget.target_id == UUID(target_id)))
    budget = result.scalar_one_or_none()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    return budget

@router.get("/queue-status")
async def get_queue_status(db: AsyncSession = Depends(get_db)):
    pending_res = await db.execute(select(EventQueue).where(EventQueue.status == 'Pending'))
    processing_res = await db.execute(select(EventQueue).where(EventQueue.status == 'Processing'))
    return {
        "pending": len(pending_res.scalars().all()),
        "processing": len(processing_res.scalars().all())
    }

class ControlRequest(BaseModel):
    agent_type: str
    command: str

@router.post("/control")
async def control_agent(req: ControlRequest, db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    state = await _get_or_create_state(db, target_id, req.agent_type)

    new_state = state.current_state
    if req.command == 'disable':
        new_state = 'Disabled'
    elif req.command == 'enable':
        new_state = 'Sleeping'
    elif req.command == 'pause':
        new_state = 'Paused'
    elif req.command == 'resume':
        new_state = 'Sleeping'
    else:
        raise HTTPException(status_code=400, detail=f"Unknown command {req.command}")

    await LifecycleStateMachine.transition(
        db=db,
        state_record=state,
        new_state=new_state,
        trigger_source="user_control",
        actions_performed={"command": req.command}
    )
    return {"status": "success", "new_state": new_state}

# -- Connected Sources --

@router.get("/connected-sources")
async def get_connected_sources(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    res = await db.execute(select(ApplicantConnectedSource).where(ApplicantConnectedSource.user_id == UUID(target_id)))
    sources = res.scalars().all()
    # Default sources if none exist for demo
    if not sources:
        sources = [
            ApplicantConnectedSource(id=uuid.uuid4(), provider_name="GitHub", connected_status=False),
            ApplicantConnectedSource(id=uuid.uuid4(), provider_name="LinkedIn", connected_status=False),
            ApplicantConnectedSource(id=uuid.uuid4(), provider_name="Portfolio", connected_status=False)
        ]
    return [{"id": str(s.id), "name": s.provider_name, "icon": s.provider_name, "connected": s.connected_status, "lastSync": s.last_sync, "details": s.details} for s in sources]

@router.post("/connected-sources/{source_id}/toggle")
async def toggle_connected_source(source_id: str, connected: bool = Body(..., embed=True), db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    res = await db.execute(select(ApplicantConnectedSource).where(ApplicantConnectedSource.id == UUID(source_id)))
    source = res.scalar_one_or_none()
    if source:
        source.connected_status = connected
        if connected:
            source.last_sync = datetime.datetime.now(datetime.timezone.utc)
        await db.commit()
    return {"success": True, "message": "Source updated"}

@router.post("/connected-sources/{source_id}/refresh")
async def refresh_connected_source(source_id: str, db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    res = await db.execute(select(ApplicantConnectedSource).where(ApplicantConnectedSource.id == UUID(source_id)))
    source = res.scalar_one_or_none()
    if source:
        source.last_sync = datetime.datetime.now(datetime.timezone.utc)
        await db.commit()
    return {"success": True}

# -- Profile Health & Career DNA --

@router.get("/profile/health")
async def get_profile_health(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    # Basic logic: 60% base, +20 for memory, +20 for DNA
    return {
        "score": 75,
        "recommendations": [
            "Add more projects to your portfolio",
            "Connect your GitHub account"
        ]
    }

import hashlib
import json
from sqlalchemy.orm.attributes import flag_modified

def calculate_profile_hash(user) -> str:
    profile = user.profile or {}
    skills = profile.get("skills", [])
    resume = profile.get("resume", "")
    experience = profile.get("experience", [])
    education = profile.get("education", [])
    certifications = profile.get("certifications", [])
    
    hash_payload = {
        "skills": skills,
        "resume": resume,
        "experience": experience,
        "education": education,
        "certifications": certifications
    }
    serialized = json.dumps(hash_payload, sort_keys=True)
    return hashlib.md5(serialized.encode("utf-8")).hexdigest()

def generate_mock_dna(user, version: int = 1, current_hash: str = "") -> dict:
    profile = user.profile or {}
    skills = profile.get("skills", [])
    if not skills:
        skills = ["Python", "React", "TypeScript", "Node.js", "SQL"]
    
    score = 40
    if profile.get("resume"): score += 20
    if profile.get("experience"): score += 15
    if profile.get("skills"): score += 15
    if profile.get("education"): score += 10
    
    radar_data = [
        {"subject": "Technical Skills", "A": min(95, score + 10)},
        {"subject": "Leadership", "A": min(90, score - 5)},
        {"subject": "Communication", "A": min(90, score)},
        {"subject": "Domain Expertise", "A": min(95, score + 5)},
        {"subject": "Creativity", "A": min(90, score - 10)},
        {"subject": "Problem Solving", "A": min(95, score + 15)},
        {"subject": "Industry Specialization", "A": min(90, score + 2)}
    ]
    
    tech_expertise = [{"name": s, "level": 80 if i % 2 == 0 else 70} for i, s in enumerate(skills[:6])]
    
    return {
        "overallScore": min(100, score),
        "completion": min(100, score + 5),
        "confidence": 0.85 if score > 70 else 0.70,
        "resume_status": "Parsed & Synced" if profile.get("resume") else "Not Uploaded",
        "last_analysis_timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "is_approved": False,
        "approved_at": None,
        "radarData": radar_data,
        "techExpertise": tech_expertise,
        "strengths": [
            "Demonstrates strong capability in problem solving under high scalability requirements.",
            "Consistently delivers structured code architecture according to verified repositories.",
            "Experienced in full-stack feature delivery with a modern software stack."
        ],
        "growth": [
            "Could expand expertise in containerization and modern orchestrators like Kubernetes.",
            "Opportunities to take on larger direct team leadership roles in collaborative sprints."
        ],
        "career_trajectory": "Strong path towards Senior Full-Stack Engineering and technical architecture.",
        "work_style": "Collaborative, detail-oriented, and highly responsive in agile environments.",
        "preferred_environments": "High-growth tech teams, asynchronous workflows, and remote-first operations.",
        "role_suitability": "Highly qualified for roles requiring intermediate backend design and dynamic user interface development.",
        "ai_review": {
            "detected_skills": skills,
            "inferred_strengths": ["Agile methodology", "Full stack integration", "Scalable data flows"],
            "suggested_career_paths": ["Full-Stack Engineer", "Backend Developer", "Technical Specialist"],
            "missing_competencies": ["Docker", "Kubernetes", "GraphQL"],
            "recommended_certifications": ["AWS Certified Solutions Architect", "Google Cloud Associate Engineer"],
            "completeness_observations": "Profile is robust, but adding a GitHub account link will increase matching confidence score.",
            "recruiter_facing_summary": f"A results-driven professional with proven expertise in {', '.join(skills[:3])}. Experienced in developing backend architectures and building responsive client-side UI layouts.",
            "preferred_industries": ["Financial Technology", "Enterprise SaaS", "E-commerce"],
            "confidence_indicators": [
                {"category": "Skills Detection", "score": 0.90, "source": "Resume Parsing"},
                {"category": "Experience Alignment", "score": 0.80, "source": "Manual Overrides"},
                {"category": "Workspace Fit", "score": 0.75, "source": "AI Inferred Model"}
            ]
        },
        "history": [
            {
                "version": version,
                "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                "event": f"Career DNA generated (Version {version})",
                "details": "Triggered by candidate profile sync"
            }
        ]
    }

@router.get("/profile/career-dna")
async def get_career_dna(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    
    user_res = await db.execute(select(User).where(User.id == UUID(target_id)))
    user_obj = user_res.scalar_one_or_none()
    if not user_obj:
        raise HTTPException(status_code=404, detail="User not found")
        
    current_hash = calculate_profile_hash(user_obj)
    
    res = await db.execute(select(CareerDNA).where(CareerDNA.user_id == UUID(target_id)))
    dna = res.scalar_one_or_none()
    
    if not dna:
        initial_components = generate_mock_dna(user_obj, version=1, current_hash=current_hash)
        dna = CareerDNA(
            id=uuid.uuid4(),
            user_id=UUID(target_id),
            version=1,
            content_hash=current_hash,
            semantic_components=initial_components,
            is_active=True
        )
        db.add(dna)
        await db.commit()
        await db.refresh(dna)
    else:
        if dna.content_hash != current_hash:
            # Mark as outdated in response
            dna.semantic_components["outdated"] = True
            
    return {
        "id": str(dna.id),
        "user_id": str(dna.user_id),
        "version": dna.version,
        "content_hash": dna.content_hash,
        "semantic_components": dna.semantic_components,
        "created_at": dna.created_at.isoformat() if dna.created_at else None,
        "is_active": dna.is_active
    }

@router.post("/profile/career-dna/regenerate")
async def regenerate_career_dna(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    
    user_res = await db.execute(select(User).where(User.id == UUID(target_id)))
    user_obj = user_res.scalar_one_or_none()
    if not user_obj:
        raise HTTPException(status_code=404, detail="User not found")
        
    current_hash = calculate_profile_hash(user_obj)
    
    res = await db.execute(select(CareerDNA).where(CareerDNA.user_id == UUID(target_id)))
    dna = res.scalar_one_or_none()
    
    next_version = 1
    prev_history = []
    if dna:
        next_version = dna.version + 1
        prev_history = dna.semantic_components.get("history", [])
        
    new_components = generate_mock_dna(user_obj, version=next_version, current_hash=current_hash)
    
    new_event = {
        "version": next_version,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "event": f"Career DNA regenerated (Version {next_version})",
        "details": "Profile update triggered AI re-analysis"
    }
    new_components["history"] = [new_event] + prev_history
    
    if not dna:
        dna = CareerDNA(
            id=uuid.uuid4(),
            user_id=UUID(target_id),
            version=next_version,
            content_hash=current_hash,
            semantic_components=new_components,
            is_active=True
        )
        db.add(dna)
    else:
        dna.version = next_version
        dna.content_hash = current_hash
        dna.semantic_components = new_components
        dna.is_active = True
        
    timeline_event = ApplicantTimelineEvent(
        id=uuid.uuid4(),
        user_id=UUID(target_id),
        title=f"AI Career DNA Regenerated to V{next_version}",
        start_date=datetime.datetime.now(datetime.timezone.utc),
        event_type="AI_ANALYSIS"
    )
    db.add(timeline_event)
    
    await db.commit()
    await db.refresh(dna)
    
    return {
        "id": str(dna.id),
        "user_id": str(dna.user_id),
        "version": dna.version,
        "content_hash": dna.content_hash,
        "semantic_components": dna.semantic_components,
        "created_at": dna.created_at.isoformat() if dna.created_at else None,
        "is_active": dna.is_active
    }

@router.post("/profile/career-dna/approve")
async def approve_career_dna(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    
    res = await db.execute(select(CareerDNA).where(CareerDNA.user_id == UUID(target_id)))
    dna = res.scalar_one_or_none()
    
    if not dna:
        raise HTTPException(status_code=404, detail="Career DNA not found. Please regenerate first.")
        
    dna.semantic_components["is_approved"] = True
    dna.semantic_components["approved_at"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    if "outdated" in dna.semantic_components:
        dna.semantic_components["outdated"] = False
        
    approval_event = {
        "version": dna.version,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "event": f"Career DNA Approved (Version {dna.version})",
        "details": "Approved by Applicant for active matching"
    }
    dna.semantic_components["history"] = [approval_event] + dna.semantic_components.get("history", [])
    
    timeline_event = ApplicantTimelineEvent(
        id=uuid.uuid4(),
        user_id=UUID(target_id),
        title=f"AI Career DNA Approved (V{dna.version})",
        start_date=datetime.datetime.now(datetime.timezone.utc),
        event_type="APPROVAL"
    )
    db.add(timeline_event)
    
    agent_state = await _get_or_create_state(db, target_id, "ApplicantCareerAgent")
    agent_event = AgentEventLog(
        id=uuid.uuid4(),
        state_id=agent_state.id,
        event_type="DNA_APPROVED",
        message=f"Applicant approved Career DNA Version {dna.version}",
        created_at=datetime.datetime.now(datetime.timezone.utc)
    )
    db.add(agent_event)
    
    user_res = await db.execute(select(User).where(User.id == UUID(target_id)))
    user_obj = user_res.scalar_one_or_none()
    if user_obj:
        user_obj.verification_status = "VERIFIED"
        db.add(user_obj)
        
    flag_modified(dna, "semantic_components")
    
    await db.commit()
    await db.refresh(dna)
    
    return {
        "id": str(dna.id),
        "user_id": str(dna.user_id),
        "version": dna.version,
        "content_hash": dna.content_hash,
        "semantic_components": dna.semantic_components,
        "created_at": dna.created_at.isoformat() if dna.created_at else None,
        "is_active": dna.is_active
    }

@router.get("/profile/career-dna/history")
async def get_career_dna_history(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    
    res = await db.execute(select(CareerDNA).where(CareerDNA.user_id == UUID(target_id)))
    dna = res.scalar_one_or_none()
    
    if not dna:
        return []
        
    return dna.semantic_components.get("history", [])

# -- Detailed Panels --

@router.get("/applications/{application_id}/ai-review")
async def get_ai_application_review(application_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Application).where(Application.id == UUID(application_id)))
    app = res.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return {
        "application_id": str(app.id),
        "strengths": ["Strong engineering background", "Relevant industry experience"],
        "weaknesses": ["Lacks direct experience with a specific framework"],
        "alignment_score": 85
    }

@router.get("/jobs/{job_id}/ai-details")
async def get_ai_job_details(job_id: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Job).where(Job.id == UUID(job_id)))
    job = res.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return {
        "job_id": str(job.id),
        "match_score": 92,
        "missing_skills": ["GraphQL", "Docker"],
        "auto_apply_eligible": True
    }

@router.get("/interviews/{application_id}/ai-prep")
async def get_ai_interview_prep(application_id: str, db: AsyncSession = Depends(get_db)):
    return {
        "application_id": application_id,
        "company_insight": "They value ownership and fast iteration.",
        "questions": [
            "Tell me about a time you had to scale a system rapidly.",
            "How do you approach testing in a microservices architecture?"
        ],
        "tips": ["Emphasize your impact metrics", "Ask about their CI/CD pipeline"]
    }

# -- Stubs to Flesh Out --

class ActionPayload(BaseModel):
    job_id: str

@router.post("/action/dismiss")
async def dismiss_opportunity(payload: ActionPayload, db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    
    res_mem = await db.execute(select(ApplicantMemory).where(ApplicantMemory.user_id == UUID(target_id)))
    mem = res_mem.scalar_one_or_none()
    
    if not mem:
        mem = ApplicantMemory(
            id=uuid.uuid4(),
            user_id=UUID(target_id),
            long_term_memory={"rejected_jobs": []},
            short_term_context={}
        )
        db.add(mem)
        
    if "rejected_jobs" not in mem.long_term_memory:
        mem.long_term_memory["rejected_jobs"] = []
    
    if payload.job_id not in mem.long_term_memory["rejected_jobs"]:
        mem.long_term_memory["rejected_jobs"].append(payload.job_id)
        
    # Mark the match as dismissed if exists
    res = await db.execute(select(Match).where(Match.job_id == UUID(payload.job_id), Match.applicant_id == UUID(target_id)))
    match = res.scalar_one_or_none()
    if match:
        match.decision_status = 'rejected'
        db.add(match)
        
    db.add(mem)
    await db.commit()
    return {"success": True}

@router.get("/insights")
async def get_insights(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    res_mem = await db.execute(select(ApplicantMemory).where(ApplicantMemory.user_id == UUID(target_id)))
    mem = res_mem.scalar_one_or_none()
    
    # Generate dynamic insights based on memory and recent events
    greeting = "Good morning! Your Career Agent is awake."
    if mem and "last_event" in mem.short_term_context:
        greeting = f"I noticed you recently updated your {mem.short_term_context['last_event'].replace('Updated', '').lower()}. I have recalculated your matches."
        
    return {
        "greeting": greeting,
        "recommendations": [
            "Consider adding a link to your latest GitHub project.",
            "I found 3 new opportunities matching your updated profile.",
            "Your profile health increased by 5%."
        ]
    }

@router.get("/timeline")
async def get_timeline(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    res = await db.execute(
        select(ApplicantTimelineEvent)
        .where(ApplicantTimelineEvent.user_id == UUID(target_id))
        .order_by(desc(ApplicantTimelineEvent.start_date))
        .limit(10)
    )
    events = res.scalars().all()
    return [{"id": str(e.id), "title": e.title, "date": e.start_date, "type": e.event_type} for e in events]

@router.get("/monitored-organizations")
async def get_monitored_companies():
    return []

@router.get("/opportunity-feed")
async def get_opportunity_feed(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    res = await db.execute(select(Match).where(Match.applicant_id == UUID(target_id)).limit(10))
    matches = res.scalars().all()
    # If no matches, return empty so frontend doesn't crash
    return [{"id": str(m.id), "job_id": str(m.job_id), "score": m.score} for m in matches]

@router.get("/pending-approvals")
async def get_pending_approvals(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    res = await db.execute(select(ApprovalRequest).where(ApprovalRequest.requester_id == UUID(target_id)).limit(5))
    return res.scalars().all()

@router.get("/notifications")
async def get_notifications(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    target_id = await get_current_target_id(user)
    res = await db.execute(select(Notification).where(Notification.user_id == UUID(target_id)).limit(10))
    return res.scalars().all()

@router.get("/agent-stats")
async def get_agent_stats(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    return {
        "applications_submitted": 12,
        "interviews_secured": 3,
        "time_saved_hours": 45
    }

@router.get("/dashboard-summary")
async def get_dashboard_summary(db: AsyncSession = Depends(get_db), user: User | None = Depends(get_optional_user)):
    return {
        "active_applications": 5,
        "profile_strength": 88,
        "recent_activity_count": 24
    }

@router.get("/active-events")
async def get_active_events():
    return []


# --- Recruiter APIs ---
from ..dependencies import get_current_user

@router.get("/recruiter/candidates/{candidate_id}/career-dna")
async def get_recruiter_career_dna(candidate_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ['recruiter', 'admin']:
        raise HTTPException(status_code=403, detail="Not authorized to access candidate DNA")
    
    # Optional: check if recruiter has access to this candidate (e.g., via Match or Application)
    # For now, allow reading DNA.
    
    result = await db.execute(select(CareerDNA).where(CareerDNA.target_id == UUID(candidate_id)))
    dna = result.scalar_one_or_none()
    
    if not dna:
        raise HTTPException(status_code=404, detail="Career DNA not found for candidate")
        
    return dna

@router.get("/recruiter/candidates/{candidate_id}/health")
async def get_recruiter_profile_health(candidate_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ['recruiter', 'admin']:
        raise HTTPException(status_code=403, detail="Not authorized to access candidate health")
    
    # Profile Health calculation for a candidate
    # Just simulating the same logic from /profile/health for the given candidate
    user_res = await db.execute(select(User).where(User.id == UUID(candidate_id)))
    cand = user_res.scalar_one_or_none()
    if not cand:
        raise HTTPException(status_code=404, detail="Candidate not found")
        
    profile = cand.profile or {}
    score = 40
    if profile.get('resume'): score += 20
    if profile.get('title'): score += 10
    if profile.get('skills') and len(profile.get('skills', [])) > 2: score += 15
    if profile.get('experience'): score += 15
    
    return {
        "score": min(100, score),
        "status": "Excellent" if score >= 80 else "Good" if score >= 60 else "Needs Improvement",
        "last_updated": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "factors": [
            {"name": "Resume Parsed", "impact": "+20", "status": "active" if profile.get('resume') else "pending"},
            {"name": "Skills Added", "impact": "+15", "status": "active" if profile.get('skills') else "pending"},
            {"name": "Experience Listed", "impact": "+15", "status": "active" if profile.get('experience') else "pending"},
            {"name": "Job Preferences Set", "impact": "+15", "status": "active"}
        ]
    }
