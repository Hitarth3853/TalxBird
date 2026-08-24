from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, desc
from uuid import UUID
from ..database import get_db
from sqlalchemy.ext.asyncio import AsyncSession
from ..models import OrganizationIntelligence, OrganizationIntelligenceHistory
from ..dependencies import get_current_user
from ..authorization import require_permissions

router = APIRouter(prefix="/organization-intelligence", tags=["organization-intelligence"])

@router.get("/{organization_id}")
async def get_company_intelligence(
    organization_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
    context = Depends(require_permissions(['organization:read']))
):
    """Get the latest intelligence profile for a organization."""
    if str(context.organization_id) != str(organization_id):
        raise HTTPException(status_code=403, detail="Forbidden")
    intel = (await db.execute(select(OrganizationIntelligence).where(OrganizationIntelligence.organization_id == organization_id))).scalar_one_or_none()
    if not intel:
        raise HTTPException(status_code=404, detail="Intelligence not found for this organization")
        
    return {
        "id": intel.id,
        "organization_id": intel.organization_id,
        "summary": intel.summary,
        "products": intel.products,
        "engineering_domains": intel.engineering_domains,
        "hiring_focus": intel.hiring_focus,
        "growth_stage": intel.growth_stage,
        "work_model": intel.work_model,
        "culture_summary": intel.culture_summary,
        "ideal_candidate_profile": intel.ideal_candidate_profile,
        "recent_significant_changes": intel.recent_significant_changes,
        "ai_generated_insights": intel.ai_generated_insights,
        "confidence_score": intel.confidence_score,
        "last_analysis_timestamp": intel.last_analysis_timestamp,
        "next_recommended_review": intel.next_recommended_review
    }

@router.get("/{organization_id}/history")
async def get_company_intelligence_history(
    organization_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
    context = Depends(require_permissions(['organization:read']))
):
    """Retrieve the analysis history and detected changes for a organization."""
    if str(context.organization_id) != str(organization_id):
        raise HTTPException(status_code=403, detail="Forbidden")
    history = (await db.execute(
        select(OrganizationIntelligenceHistory)
        .where(OrganizationIntelligenceHistory.organization_id == organization_id)
        .order_by(desc(OrganizationIntelligenceHistory.timestamp))
    )).scalars().all()
    
    return [
        {
            "id": h.id,
            "detected_changes": h.detected_changes,
            "reasoning": h.reasoning,
            "confidence_score": h.confidence_score,
            "timestamp": h.timestamp
        }
        for h in history
    ]

@router.post("/{organization_id}/trigger-analysis")
async def trigger_company_analysis(
    organization_id: UUID,
    current_user: dict = Depends(get_current_user),
    context = Depends(require_permissions(['organization:update']))
):
    """Manually trigger the Organization Intelligence Agent for a specific organization."""
    if str(context.organization_id) != str(organization_id):
        raise HTTPException(status_code=403, detail="Forbidden")
    # This requires admin or specific roles in production
    from ..services.agent_orchestrator import handle_company_event
    
    handle_company_event.delay(str(organization_id), "Manual Trigger")
    return {"message": f"Organization intelligence analysis queued for {organization_id}"}
