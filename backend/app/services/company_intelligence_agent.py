from celery import shared_task
import asyncio
import hashlib
import json
from typing import Dict, Any, List, Optional
from uuid import UUID
from datetime import datetime, timezone
from sqlalchemy import select
from ..database import AsyncSessionLocal
from ..models import Organization, OrganizationIntelligence, OrganizationIntelligenceHistory, User, Job
from ..ai.gateway import AIGateway

COMPANY_INTEL_SCHEMA = {
    "name": "CompanyIntelligenceProfile",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "companyStage": {"type": "string"},
            "companyType": {"type": "string"},
            "industryClassification": {"type": "string"},
            "engineeringDomains": {"type": "array", "items": {"type": "string"}},
            "primaryTechnologyStack": {"type": "array", "items": {"type": "string"}},
            "hiringFocus": {"type": "array", "items": {"type": "string"}},
            "workModel": {"type": "string"},
            "cultureSummary": {"type": "string"},
            "engineeringMaturity": {"type": "string"},
            "aiAdoptionLevel": {"type": "string"},
            "innovationScore": {"type": "number"},
            "companySummary": {"type": "string"},
            "recommendedCandidateProfiles": {"type": "array", "items": {"type": "string"}},
            "confidenceScore": {"type": "number"}
        },
        "required": [
            "companyStage", "companyType", "industryClassification", "engineeringDomains",
            "primaryTechnologyStack", "hiringFocus", "workModel", "cultureSummary",
            "engineeringMaturity", "aiAdoptionLevel", "innovationScore", "companySummary",
            "recommendedCandidateProfiles", "confidenceScore"
        ],
        "additionalProperties": False
    }
}

async def collect_company_data(db, organization_id: UUID) -> Dict[str, Any]:
    """Collect deep context for the organization."""
    organization = (await db.execute(select(Organization).where(Organization.id == organization_id))).scalar_one_or_none()
    if not organization:
        raise ValueError(f"Organization {organization_id} not found")
        
    jobs_result = await db.execute(select(Job).where(Job.organization == organization.name).order_by(Job.posted_at.desc()).limit(50))
    jobs = jobs_result.scalars().all()
    
    jobs_context = []
    for j in jobs:
        reqs = j.requirements if isinstance(j.requirements, dict) else {}
        jobs_context.append({
            "title": j.title,
            "department": j.department,
            "type": j.type,
            "skills": reqs.get("mustHaveSkills", [])
        })
        
    return {
        "organization": {
            "id": str(organization.id),
            "name": organization.name,
            "industry": organization.industry,
            "tech_stack": organization.tech_stack,
            "team_size": organization.team_size,
            "location": organization.location,
            "company_type": organization.company_type,
            "description": organization.description
        },
        "active_jobs_count": len(jobs),
        "active_jobs_sample": jobs_context
    }

def compute_source_hash(data: Dict[str, Any]) -> str:
    """Compute a SHA-256 hash of the organization context to detect meaningful changes."""
    state_str = json.dumps(data, sort_keys=True)
    return hashlib.sha256(state_str.encode('utf-8')).hexdigest()

def get_fallback_intel(data: Dict[str, Any]) -> Dict[str, Any]:
    """Provide skeletal fallback profile if AI generation fails."""
    comp = data.get("organization", {})
    return {
        "companyStage": comp.get("company_type", "Unknown"),
        "companyType": comp.get("company_type", "Unknown"),
        "industryClassification": comp.get("industry", "Unknown"),
        "engineeringDomains": list(set([j.get("department", "Engineering") for j in data.get("active_jobs_sample", [])])),
        "primaryTechnologyStack": [comp.get("tech_stack", "Unknown")],
        "hiringFocus": ["General"],
        "workModel": "Hybrid",
        "cultureSummary": "Information currently unavailable due to processing timeout.",
        "engineeringMaturity": "Unknown",
        "aiAdoptionLevel": "Unknown",
        "innovationScore": 5.0,
        "companySummary": comp.get("description", "A organization in TalxBird."),
        "recommendedCandidateProfiles": ["Generalists"],
        "confidenceScore": 0.1
    }

async def generate_structured_company_intelligence(data: Dict[str, Any]) -> Dict[str, Any]:
    """Call AIGateway to generate structured profile."""
    try:
        result = await AIGateway.generate_structured_json(
            agent_name="company_intelligence_agent",
            context=data,
            schema=COMPANY_INTEL_SCHEMA,
            feature_name="company_intelligence"
        )
        return result
    except Exception as e:
        print(f"[Organization Intelligence] Generation failed: {e}. Using fallback.")
        return get_fallback_intel(data)

async def store_intelligence(db, organization_id: UUID, new_intel_data: Dict[str, Any], source_hash: str, previous_intel: Optional[OrganizationIntelligence]):
    """Persist intelligence, versioning, and analysis history."""
    
    new_version = (previous_intel.version + 1) if previous_intel else 1
    
    # Adapt API response to DB columns
    db_fields = {
        "summary": new_intel_data.get("companySummary"),
        "products": [], # Not explicitly in this schema iteration, could map
        "engineering_domains": new_intel_data.get("engineeringDomains", []),
        "hiring_focus": new_intel_data.get("hiringFocus", []),
        "growth_stage": new_intel_data.get("companyStage"),
        "work_model": new_intel_data.get("workModel"),
        "culture_summary": new_intel_data.get("cultureSummary"),
        "ideal_candidate_profile": {"recommended_profiles": new_intel_data.get("recommendedCandidateProfiles", [])},
        "recent_significant_changes": {},
        "ai_generated_insights": {
            "engineeringMaturity": new_intel_data.get("engineeringMaturity"),
            "aiAdoptionLevel": new_intel_data.get("aiAdoptionLevel"),
            "innovationScore": new_intel_data.get("innovationScore")
        },
        "embeddings": [],
        "confidence_score": new_intel_data.get("confidenceScore", 0.0),
        "source_hash": source_hash,
        "version": new_version
    }
    
    if previous_intel:
        for k, v in db_fields.items():
            setattr(previous_intel, k, v)
        previous_intel.last_analysis_timestamp = datetime.now(timezone.utc)
    else:
        new_intel = OrganizationIntelligence(
            organization_id=organization_id,
            **db_fields
        )
        new_intel.last_analysis_timestamp = datetime.now(timezone.utc)
        db.add(new_intel)
        
    # Create history record
    history = OrganizationIntelligenceHistory(
        organization_id=organization_id,
        detected_changes={"hash_changed": True, "new_version": new_version},
        previous_intelligence=previous_intel.summary if previous_intel else None,
        new_intelligence=new_intel_data,
        reasoning="Triggered by structural change detection",
        signals_used=["company_profile", "active_jobs"],
        confidence_score=new_intel_data.get("confidenceScore", 0.0),
        timestamp=datetime.now(timezone.utc)
    )
    db.add(history)
    await db.commit()

async def publish_intelligence_events(organization_id: UUID):
    """Emit events for downstream agents (e.g., Notification Agent, Matching Agent)."""
    print(f"[EVENT] CompanyIntelligenceUpdated for organization {organization_id}. Notifying downstream agents.")

@shared_task(name="talxbird.company_intelligence_agent.analyze_company")
def analyze_company(company_id_str: str, event_trigger: str):
    """
    Main entry point for the Organization Intelligence Agent.
    Executed asynchronously by Celery upon organization events.
    """
    async def pipeline():
        organization_id = UUID(company_id_str)
        async with AsyncSessionLocal() as db:
            # 1. Collect
            data = await collect_company_data(db, organization_id)
            
            # 2. Change Detection (Smart Delta)
            new_hash = compute_source_hash(data)
            previous_intel = (await db.execute(
                select(OrganizationIntelligence).where(OrganizationIntelligence.organization_id == organization_id)
            )).scalar_one_or_none()
            
            if previous_intel and previous_intel.source_hash == new_hash:
                print(f"[Organization Intelligence] Skipped {company_id_str}. Reason: No structural changes detected.")
                return
                
            print(f"[Organization Intelligence] Structural changes detected for {company_id_str}. Regenerating profile.")
            
            # 3. Generate Intelligence via AIGateway
            structured_intel = await generate_structured_company_intelligence(data)
            
            # 4. Store Intelligence and Update History
            await store_intelligence(db, organization_id, structured_intel, new_hash, previous_intel)
            
            # 5. Publish
            await publish_intelligence_events(organization_id)
            
    asyncio.run(pipeline())
