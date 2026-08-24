from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete, text
from typing import List, Optional, Dict, Any
from uuid import UUID, uuid4
from datetime import datetime, date, timedelta
from pydantic import BaseModel

from ..database import get_db
from ..dependencies import get_current_user
from ..models import (
    User, AdvertiserProfile, AdvertisementCampaign, 
    AdvertisementCreative, AdvertisementTargeting, 
    AdvertisementPlacement, AdvertisementAnalytics, 
    AdvertisementRiskAssessment, AdvertisementAIEvaluation,
    AdvertisementModerationQueue, AIWallet, LedgerTransaction,
    Invoice, AdvertisementAuditLog, AdvertisementInventoryPlacement,
    AdvertisementDeliverySchedule
)
from ..ai.gateway import AIGateway
from ..utils.campaign_safety_engine import CampaignSafetyEngine

router = APIRouter(prefix="/advertisers", tags=["advertisers"])

# --- PYDANTIC SCHEMAS ---

class CampaignCreate(BaseModel):
    name: str
    campaign_type: str
    bidding_strategy: str
    target_audience: str
    total_budget: float
    daily_budget: float
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    headline: str
    description: str
    destination_url: str
    cta_text: str
    banner_url: Optional[str] = None
    video_url: Optional[str] = None
    banner_size: Optional[str] = None
    target_countries: Optional[List[str]] = None
    industries: Optional[List[str]] = None
    skills: Optional[List[str]] = None
    departments: Optional[List[str]] = None
    target_applicant: bool = True
    target_recruiter: bool = False
    is_draft: bool = False
    autosave_draft: Optional[Dict[str, Any]] = None

class CampaignUpdate(BaseModel):
    name: Optional[str] = None
    campaign_type: Optional[str] = None
    bidding_strategy: Optional[str] = None
    target_audience: Optional[str] = None
    total_budget: Optional[float] = None
    daily_budget: Optional[float] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    headline: Optional[str] = None
    description: Optional[str] = None
    destination_url: Optional[str] = None
    cta_text: Optional[str] = None
    banner_url: Optional[str] = None
    video_url: Optional[str] = None
    banner_size: Optional[str] = None
    target_countries: Optional[List[str]] = None
    industries: Optional[List[str]] = None
    skills: Optional[List[str]] = None
    departments: Optional[List[str]] = None
    target_applicant: Optional[bool] = None
    target_recruiter: Optional[bool] = None
    status: Optional[str] = None
    autosave_draft: Optional[Dict[str, Any]] = None

class CopyGenerateRequest(BaseModel):
    objective: str
    campaign_type: str
    target_audience: Optional[str] = None
    key_highlights: Optional[str] = None

class BulkActionRequest(BaseModel):
    campaign_ids: List[UUID]
    action: str

class SuggestImprovementsRequest(BaseModel):
    name: str
    campaign_type: str
    bidding_strategy: str
    target_audience: str
    total_budget: float
    daily_budget: float
    headline: str
    description: str
    cta_text: str
    destination_url: str
    target_countries: Optional[List[str]] = None
    industries: Optional[List[str]] = None

class ApplyOptimizationRequest(BaseModel):
    optimization_id: str
    field: str
    value: str

# --- HELPERS ---

async def get_advertiser_profile(user: User, db: AsyncSession) -> AdvertiserProfile:
    if user.role != "advertiser":
        raise HTTPException(status_code=403, detail="Only advertisers can perform this action.")
    
    result = await db.execute(select(AdvertiserProfile).where(AdvertiserProfile.user_id == user.id))
    profile = result.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Advertiser profile not found. Please complete onboarding.")
    
    return profile

def generate_mock_campaign_evaluation(campaign: AdvertisementCampaign, creative: AdvertisementCreative, targeting: AdvertisementTargeting) -> Dict[str, Any]:
    # Renders realistic metrics based on inputs
    headline_len = len(creative.headline or "")
    desc_len = len(creative.description or "")
    
    # Health score checks
    has_banner = creative.banner_url is not None or campaign.campaign_type != "banner"
    has_cta = creative.cta_text is not None
    has_dest = creative.destination_url is not None
    
    health = 90.0
    if headline_len < 10 or headline_len > 45: health -= 10
    if desc_len < 20 or desc_len > 120: health -= 10
    if not has_banner: health -= 15
    if not has_cta: health -= 10
    if not has_dest: health -= 15
    
    health = max(40.0, health)
    
    # Match score based on targeting depth
    match_score = 75.0
    if targeting and targeting.target_countries: match_score += 10
    if targeting and targeting.industries: match_score += 15
    match_score = min(100.0, match_score)
    
    # Safety score
    safety = 100.0
    bad_words = ["money", "crypto", "free", "guaranteed", "earn", "cash"]
    for w in bad_words:
        if w in (creative.headline or "").lower() or w in (creative.description or "").lower():
            safety -= 20
    
    # Budget Efficiency
    efficiency = 80.0
    if campaign.daily_budget > 0:
        ratio = campaign.total_budget / campaign.daily_budget
        if ratio < 5: efficiency -= 20
        elif ratio > 60: efficiency -= 10
        
    # Reach and CTR
    est_reach = int(campaign.total_budget * 150)
    pred_ctr = 3.50
    if "developer" in (creative.headline or "").lower() or "engineer" in (creative.headline or "").lower():
        pred_ctr += 0.8
    if has_cta and "apply" in (creative.cta_text or "").lower():
        pred_ctr += 0.4
        
    # Suggestions list
    suggestions = []
    if headline_len < 15:
        suggestions.append({
            "id": "opt_headline_length",
            "field": "headline",
            "impact": "medium",
            "recommendation": "Expand headline to include targeted keywords (e.g. 'Software Architect').",
            "applied_value": f"{creative.headline or 'Core Dev'} at scale"
        })
    if campaign.daily_budget < 20:
        suggestions.append({
            "id": "opt_increase_budget",
            "field": "daily_budget",
            "impact": "high",
            "recommendation": "Increase daily cap to $50 to capture peak candidate search traffic.",
            "applied_value": "50"
        })
    if targeting and not targeting.industries:
        suggestions.append({
            "id": "opt_add_industries",
            "field": "targeting",
            "impact": "high",
            "recommendation": "Select industry categories to match specific recruiter indices.",
            "applied_value": "Technology"
        })
        
    # Predicted performance coordinate data
    perf = []
    today = date.today()
    for i in range(7):
        d = today + timedelta(days=i)
        perf.append({
            "day": d.strftime("%a"),
            "impressions": int(campaign.daily_budget * 12 + i * 20),
            "clicks": int(campaign.daily_budget * 0.4 + i * 2)
        })
        
    return {
        "health_score": health,
        "audience_match_score": match_score,
        "safety_score": safety,
        "budget_efficiency": efficiency,
        "predicted_ctr": round(pred_ctr, 2),
        "estimated_reach": est_reach,
        "explanation": "Campaign parameters analyze well. Key audience matches technology sectors. Review suggestions for optimal reach.",
        "predicted_performance": perf,
        "optimization_suggestions": suggestions,
        "audience_insights": [
            "Matches active talent in Software Development.",
            "Strong search density in Northeast region.",
            "High CTR probability between Monday and Wednesday."
        ],
        "campaign_quality_analysis": {
            "grammar_ok": True,
            "cta_alignment": "Optimized",
            "policy_violations": ["Low risk" if safety > 80 else "Flagged keywords detected"]
        }
    }

# --- ENDPOINTS ---

@router.get("/campaigns")
async def list_campaigns(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    result = await db.execute(
        select(AdvertisementCampaign)
        .where(AdvertisementCampaign.advertiser_id == profile.id)
        .order_by(AdvertisementCampaign.created_at.desc())
    )
    campaigns = result.scalars().all()
    
    res = []
    for c in campaigns:
        cr_result = await db.execute(select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == c.id))
        creatives = cr_result.scalars().all()
        
        tg_result = await db.execute(select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == c.id))
        targeting = tg_result.scalar_one_or_none()
        
        # Aggregate analytics sums
        an_result = await db.execute(select(AdvertisementAnalytics).where(AdvertisementAnalytics.campaign_id == c.id))
        analytics = an_result.scalars().all()
        
        total_impressions = sum(an.impressions for an in analytics)
        total_clicks = sum(an.clicks for an in analytics)
        total_conversions = sum(an.conversions for an in analytics)
        total_spent = sum(an.spend for an in analytics)
        
        # Fallback to campaign field spent_budget if db analytics are empty
        spent_val = total_spent if total_spent > 0 else c.spent_budget
        
        res.append({
            "id": str(c.id),
            "name": c.name,
            "status": c.status,
            "campaign_type": c.campaign_type or "banner",
            "bidding_strategy": c.bidding_strategy or "CPC",
            "target_audience": c.target_audience or "applicants",
            "version": c.version,
            "notes": c.notes,
            "autosave_draft": c.autosave_draft,
            "start_date": c.start_date.isoformat() if c.start_date else None,
            "end_date": c.end_date.isoformat() if c.end_date else None,
            "total_budget": c.total_budget,
            "daily_budget": c.daily_budget,
            "spent_budget": spent_val,
            "created_at": c.created_at.isoformat(),
            "creatives": [{
                "id": str(cr.id),
                "headline": cr.headline,
                "description": cr.description,
                "destination_url": cr.destination_url,
                "cta_text": cr.cta_text,
                "banner_url": cr.banner_url,
                "video_url": cr.video_url,
                "banner_size": cr.banner_size
            } for cr in creatives],
            "targeting": {
                "target_countries": targeting.target_countries if targeting else [],
                "industries": targeting.industries if targeting else [],
                "skills": targeting.skills if targeting else [],
                "departments": targeting.departments if targeting else [],
                "target_applicant": targeting.target_applicant if targeting else True,
                "target_recruiter": targeting.target_recruiter if targeting else False
            },
            "analytics": {
                "impressions": total_impressions,
                "clicks": total_clicks,
                "conversions": total_conversions,
                "ctr": round((total_clicks / total_impressions) * 100, 2) if total_impressions > 0 else 0.0
            }
        })
        
    return res

@router.get("/campaigns/{campaign_id}")
async def get_campaign(campaign_id: UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    result = await db.execute(
        select(AdvertisementCampaign)
        .where(AdvertisementCampaign.id == campaign_id, AdvertisementCampaign.advertiser_id == profile.id)
    )
    c = result.scalar_one_or_none()
    
    if not c:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    cr_result = await db.execute(select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == c.id))
    creatives = cr_result.scalars().all()
    
    tg_result = await db.execute(select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == c.id))
    targeting = tg_result.scalar_one_or_none()
    
    return {
        "id": str(c.id),
        "name": c.name,
        "status": c.status,
        "campaign_type": c.campaign_type or "banner",
        "bidding_strategy": c.bidding_strategy or "CPC",
        "target_audience": c.target_audience or "applicants",
        "version": c.version,
        "notes": c.notes,
        "autosave_draft": c.autosave_draft,
        "start_date": c.start_date.isoformat() if c.start_date else None,
        "end_date": c.end_date.isoformat() if c.end_date else None,
        "total_budget": c.total_budget,
        "daily_budget": c.daily_budget,
        "spent_budget": c.spent_budget,
        "created_at": c.created_at.isoformat(),
        "creatives": [{
            "id": str(cr.id),
            "headline": cr.headline,
            "description": cr.description,
            "destination_url": cr.destination_url,
            "cta_text": cr.cta_text,
            "banner_url": cr.banner_url,
            "video_url": cr.video_url,
            "banner_size": cr.banner_size
        } for cr in creatives],
        "targeting": {
            "target_countries": targeting.target_countries if targeting else [],
            "industries": targeting.industries if targeting else [],
            "skills": targeting.skills if targeting else [],
            "departments": targeting.departments if targeting else [],
            "target_applicant": targeting.target_applicant if targeting else True,
            "target_recruiter": targeting.target_recruiter if targeting else False
        }
    }

@router.post("/campaigns")
async def create_campaign(data: CampaignCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    start_dt = datetime.fromisoformat(data.start_date.replace("Z", "+00:00")) if data.start_date else None
    end_dt = datetime.fromisoformat(data.end_date.replace("Z", "+00:00")) if data.end_date else None
    
    # Run Campaign Safety Engine Checks
    safety_report = await CampaignSafetyEngine.evaluate_campaign_safety(
        db=db,
        advertiser_id=str(profile.id),
        headline=data.headline,
        description=data.description,
        destination_url=data.destination_url,
        banner_url=data.banner_url,
        advertiser_website=profile.website
    )
    
    is_approved = safety_report["is_approved_by_ai"]
    
    if data.is_draft:
        initial_status = "DRAFT"
    elif is_approved:
        initial_status = "ACTIVE"
    else:
        initial_status = "PENDING_REVIEW"
    
    campaign = AdvertisementCampaign(
        advertiser_id=profile.id,
        name=data.name,
        total_budget=data.total_budget,
        daily_budget=data.daily_budget,
        start_date=start_dt,
        end_date=end_dt,
        campaign_type=data.campaign_type,
        bidding_strategy=data.bidding_strategy,
        target_audience=data.target_audience,
        status=initial_status,
        version=1,
        autosave_draft=data.autosave_draft
    )
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)
    
    creative = AdvertisementCreative(
        campaign_id=campaign.id,
        headline=data.headline,
        description=data.description,
        destination_url=data.destination_url,
        cta_text=data.cta_text,
        banner_url=data.banner_url,
        video_url=data.video_url,
        banner_size=data.banner_size
    )
    db.add(creative)
    
    targeting = AdvertisementTargeting(
        campaign_id=campaign.id,
        target_countries=data.target_countries or [],
        industries=data.industries or [],
        skills=data.skills or [],
        departments=data.departments or [],
        target_applicant=data.target_applicant,
        target_recruiter=data.target_recruiter
    )
    db.add(targeting)
    
    placement = AdvertisementPlacement(
        campaign_id=campaign.id,
        placement_type=data.campaign_type
    )
    db.add(placement)
    
    risk = AdvertisementRiskAssessment(
        campaign_id=campaign.id,
        risk_score=100.0 - safety_report["safety_score"],
        risk_level=safety_report["risk_level"],
        flags=safety_report["flags"]
    )
    db.add(risk)
    
    # If high-risk and publishing, push to manual admin review
    if not data.is_draft and not is_approved:
        mod = AdvertisementModerationQueue(
            campaign_id=campaign.id,
            status="PENDING",
            notes=f"AI Campaign Safety Engine flagged. Flags: {', '.join(safety_report['flags'])}. Score: {safety_report['safety_score']}"
        )
        db.add(mod)
        
    await db.commit()
    
    return {"message": "Campaign successfully registered", "id": str(campaign.id), "status": initial_status}

@router.put("/campaigns/{campaign_id}")
async def update_campaign(campaign_id: UUID, data: CampaignUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    # Fetch campaign
    c_query = select(AdvertisementCampaign).where(AdvertisementCampaign.id == campaign_id, AdvertisementCampaign.advertiser_id == profile.id)
    c_res = await db.execute(c_query)
    campaign = c_res.scalar_one_or_none()
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    # Check if we should increment version (only if actual creative content changes)
    creative_changed = False
    if data.headline is not None or data.description is not None or data.banner_url is not None or data.destination_url is not None:
        creative_changed = True
        
    # Update campaign metadata
    if data.name is not None: campaign.name = data.name
    if data.campaign_type is not None: campaign.campaign_type = data.campaign_type
    if data.bidding_strategy is not None: campaign.bidding_strategy = data.bidding_strategy
    if data.target_audience is not None: campaign.target_audience = data.target_audience
    if data.total_budget is not None: campaign.total_budget = data.total_budget
    if data.daily_budget is not None: campaign.daily_budget = data.daily_budget
    if data.autosave_draft is not None: campaign.autosave_draft = data.autosave_draft
    
    if data.start_date is not None:
        campaign.start_date = datetime.fromisoformat(data.start_date.replace("Z", "+00:00")) if data.start_date else None
    if data.end_date is not None:
        campaign.end_date = datetime.fromisoformat(data.end_date.replace("Z", "+00:00")) if data.end_date else None
        
    # Set status logic
    if data.status is not None:
        campaign.status = data.status
    elif creative_changed and campaign.status not in ["DRAFT", "PAUSED"]:
        # Re-submit for review if active creative is altered
        campaign.status = "PENDING_REVIEW"
        
    if creative_changed:
        campaign.version += 1
        
    # Update creative fields
    cr_query = select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == campaign_id)
    cr_res = await db.execute(cr_query)
    creative = cr_res.scalar_one_or_none()
    
    if creative:
        if data.headline is not None: creative.headline = data.headline
        if data.description is not None: creative.description = data.description
        if data.destination_url is not None: creative.destination_url = data.destination_url
        if data.cta_text is not None: creative.cta_text = data.cta_text
        if data.banner_url is not None: creative.banner_url = data.banner_url
        if data.video_url is not None: creative.video_url = data.video_url
        if data.banner_size is not None: creative.banner_size = data.banner_size
        
    # Update targeting fields
    tg_query = select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == campaign_id)
    tg_res = await db.execute(tg_query)
    targeting = tg_res.scalar_one_or_none()
    
    if targeting:
        if data.target_countries is not None: targeting.target_countries = data.target_countries
        if data.industries is not None: targeting.industries = data.industries
        if data.skills is not None: targeting.skills = data.skills
        if data.departments is not None: targeting.departments = data.departments
        if data.target_applicant is not None: targeting.target_applicant = data.target_applicant
        if data.target_recruiter is not None: targeting.target_recruiter = data.target_recruiter
        
    # Re-evaluate campaign safety on active creative alterations
    if creative_changed:
        safety_report = await CampaignSafetyEngine.evaluate_campaign_safety(
            db=db,
            advertiser_id=str(profile.id),
            headline=creative.headline,
            description=creative.description,
            destination_url=creative.destination_url,
            banner_url=creative.banner_url,
            advertiser_website=profile.website
        )
        is_approved = safety_report["is_approved_by_ai"]
        
        # Update risk assessment record
        risk_res = await db.execute(select(AdvertisementRiskAssessment).where(AdvertisementRiskAssessment.campaign_id == campaign_id))
        risk = risk_res.scalar_one_or_none()
        if risk:
            risk.risk_score = 100.0 - safety_report["safety_score"]
            risk.risk_level = safety_report["risk_level"]
            risk.flags = safety_report["flags"]
            
        if not is_approved and campaign.status not in ["DRAFT", "PAUSED"]:
            campaign.status = "PENDING_REVIEW"
            mod_res = await db.execute(select(AdvertisementModerationQueue).where(AdvertisementModerationQueue.campaign_id == campaign_id))
            mod = mod_res.scalar_one_or_none()
            if mod:
                mod.status = "PENDING"
                mod.notes = f"AI Campaign Safety Engine flagged. Flags: {', '.join(safety_report['flags'])}. Score: {safety_report['safety_score']}"
            else:
                mod = AdvertisementModerationQueue(
                    campaign_id=campaign_id,
                    status="PENDING",
                    notes=f"AI Campaign Safety Engine flagged. Flags: {', '.join(safety_report['flags'])}. Score: {safety_report['safety_score']}"
                )
                db.add(mod)
                
    await db.commit()
    
    return {"message": "Campaign updated successfully", "status": campaign.status, "version": campaign.version}

@router.post("/campaigns/{campaign_id}/duplicate")
async def duplicate_campaign(campaign_id: UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    # Fetch source campaign
    c_query = select(AdvertisementCampaign).where(AdvertisementCampaign.id == campaign_id, AdvertisementCampaign.advertiser_id == profile.id)
    c_res = await db.execute(c_query)
    source = c_res.scalar_one_or_none()
    
    if not source:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    # Fetch source creative
    cr_query = select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == campaign_id)
    cr_res = await db.execute(cr_query)
    source_cr = cr_res.scalar_one_or_none()
    
    # Fetch source targeting
    tg_query = select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == campaign_id)
    tg_res = await db.execute(tg_query)
    source_tg = tg_res.scalar_one_or_none()
    
    # Create duplicate Campaign
    duplicate = AdvertisementCampaign(
        advertiser_id=profile.id,
        name=f"{source.name} (Copy)",
        campaign_type=source.campaign_type,
        bidding_strategy=source.bidding_strategy,
        target_audience=source.target_audience,
        total_budget=source.total_budget,
        daily_budget=source.daily_budget,
        spent_budget=0.0,
        status="DRAFT",
        start_date=source.start_date,
        end_date=source.end_date,
        version=1
    )
    db.add(duplicate)
    await db.commit()
    await db.refresh(duplicate)
    
    if source_cr:
        dup_cr = AdvertisementCreative(
            campaign_id=duplicate.id,
            headline=source_cr.headline,
            description=source_cr.description,
            destination_url=source_cr.destination_url,
            cta_text=source_cr.cta_text,
            banner_url=source_cr.banner_url,
            video_url=source_cr.video_url,
            banner_size=source_cr.banner_size
        )
        db.add(dup_cr)
        
    if source_tg:
        dup_tg = AdvertisementTargeting(
            campaign_id=duplicate.id,
            target_countries=source_tg.target_countries,
            industries=source_tg.industries,
            skills=source_tg.skills,
            departments=source_tg.departments,
            target_applicant=source_tg.target_applicant,
            target_recruiter=source_tg.target_recruiter
        )
        db.add(dup_tg)
        
    dup_pl = AdvertisementPlacement(
        campaign_id=duplicate.id,
        placement_type=source.campaign_type
    )
    db.add(dup_pl)
    
    dup_risk = AdvertisementRiskAssessment(
        campaign_id=duplicate.id,
        risk_score=10.0,
        risk_level="LOW",
        flags=[]
    )
    db.add(dup_risk)
    
    await db.commit()
    
    return {"message": "Campaign duplicated successfully", "id": str(duplicate.id)}

@router.delete("/campaigns/{campaign_id}")
async def delete_campaign(campaign_id: UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    c_query = select(AdvertisementCampaign).where(AdvertisementCampaign.id == campaign_id, AdvertisementCampaign.advertiser_id == profile.id)
    c_res = await db.execute(c_query)
    campaign = c_res.scalar_one_or_none()
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    # Instead of deleting completely from the analytics context, we can set status to ARCHIVED
    campaign.status = "ARCHIVED"
    await db.commit()
    
    return {"message": "Campaign archived successfully"}

@router.post("/campaigns/bulk-action")
async def bulk_action(data: BulkActionRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    if data.action not in ["PAUSE", "ACTIVATE", "ARCHIVE"]:
        raise HTTPException(status_code=400, detail="Invalid action name")
        
    status_map = {
        "PAUSE": "PAUSED",
        "ACTIVATE": "ACTIVE",
        "ARCHIVE": "ARCHIVED"
    }
    
    target_status = status_map[data.action]
    
    # Perform update statement for campaigns matching IDs and advertiser profile
    stmt = (
        update(AdvertisementCampaign)
        .where(AdvertisementCampaign.id.in_(data.campaign_ids), AdvertisementCampaign.advertiser_id == profile.id)
        .values(status=target_status)
    )
    await db.execute(stmt)
    await db.commit()
    
    return {"message": f"Bulk action {data.action} applied to {len(data.campaign_ids)} campaigns"}

@router.post("/campaigns/generate-copy")
async def generate_copy(data: CopyGenerateRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    context = {
        "company_name": profile.company_name,
        "business_category": profile.business_category or "general corporate",
        "website": profile.website or "",
        "campaign_objective": data.objective,
        "campaign_type": data.campaign_type,
        "target_audience": data.target_audience or "candidates",
        "key_highlights": data.key_highlights or ""
    }
    
    schema = {
        "type": "object",
        "properties": {
            "headline": {"type": "string", "description": "Punchy, attractive title (max 50 chars)."},
            "description": {"type": "string", "description": "Compelling call to value (max 150 chars)."},
            "cta_text": {"type": "string", "description": "Suitable CTA label like 'Apply Now', 'Learn More', 'Explore Hub'."}
        },
        "required": ["headline", "description", "cta_text"]
    }
    
    try:
        result = await AIGateway.generate_structured_json(
            agent_name="advertisement_copywriter",
            context=context,
            schema=schema,
            feature_name="advertisement",
            user_id=str(user.id)
        )
        return result
    except Exception as e:
        # Fallback to local deterministic templates if LLM errors
        return {
            "headline": f"Join our mission at {profile.company_name}",
            "description": f"We are actively seeking talented individuals to help shape the future of {profile.business_category or 'our industry'}. Explore roles today.",
            "cta_text": "Apply Now"
        }

@router.get("/campaigns/analytics")
async def get_analytics(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    # Gather all campaigns for this advertiser
    c_query = select(AdvertisementCampaign).where(AdvertisementCampaign.advertiser_id == profile.id)
    c_res = await db.execute(c_query)
    campaigns = c_res.scalars().all()
    c_ids = [c.id for c in campaigns]
    
    if not c_ids:
        # Return empty data points for charts
        today = date.today()
        dummy_data = []
        for i in range(7):
            d = today - timedelta(days=6-i)
            dummy_data.append({
                "date": d.isoformat(),
                "impressions": 0,
                "clicks": 0,
                "conversions": 0,
                "spend": 0.0
            })
        return dummy_data
        
    # Query database analytics records
    an_query = (
        select(AdvertisementAnalytics)
        .where(AdvertisementAnalytics.campaign_id.in_(c_ids))
        .order_by(AdvertisementAnalytics.date.asc())
    )
    an_res = await db.execute(an_query)
    records = an_res.scalars().all()
    
    # Aggregate records by date
    agg: Dict[date, Dict[str, Any]] = {}
    for r in records:
        if r.date not in agg:
            agg[r.date] = {"impressions": 0, "clicks": 0, "conversions": 0, "spend": 0.0}
        agg[r.date]["impressions"] += r.impressions
        agg[r.date]["clicks"] += r.clicks
        agg[r.date]["conversions"] += r.conversions
        agg[r.date]["spend"] += r.spend
        
    res = []
    for d, metrics in sorted(agg.items()):
        res.append({
            "date": d.isoformat(),
            "impressions": metrics["impressions"],
            "clicks": metrics["clicks"],
            "conversions": metrics["conversions"],
            "spend": round(metrics["spend"], 2)
        })
        
    return res

# --- AI CAMPAIGN ASSISTANT ENDPOINTS ---

@router.get("/campaigns/{campaign_id}/ai-evaluation")
async def get_campaign_ai_evaluation(campaign_id: UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    # Verify campaign owner
    c_res = await db.execute(select(AdvertisementCampaign).where(AdvertisementCampaign.id == campaign_id, AdvertisementCampaign.advertiser_id == profile.id))
    campaign = c_res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    # Get existing AI evaluation
    eval_res = await db.execute(select(AdvertisementAIEvaluation).where(AdvertisementAIEvaluation.campaign_id == campaign_id))
    evaluation = eval_res.scalar_one_or_none()
    
    if not evaluation:
        # Generate first auto-evaluation on-the-fly
        cr_res = await db.execute(select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == campaign_id))
        creative = cr_res.scalar_one_or_none()
        tg_res = await db.execute(select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == campaign_id))
        targeting = tg_res.scalar_one_or_none()
        
        if not creative:
            raise HTTPException(status_code=400, detail="Cannot evaluate campaign without creatives")
            
        mock_eval = generate_mock_campaign_evaluation(campaign, creative, targeting)
        
        evaluation = AdvertisementAIEvaluation(
            campaign_id=campaign_id,
            health_score=mock_eval["health_score"],
            audience_match_score=mock_eval["audience_match_score"],
            safety_score=mock_eval["safety_score"],
            budget_efficiency=mock_eval["budget_efficiency"],
            predicted_ctr=mock_eval["predicted_ctr"],
            estimated_reach=mock_eval["estimated_reach"],
            predicted_performance=mock_eval["predicted_performance"],
            optimization_suggestions=mock_eval["optimization_suggestions"],
            audience_insights=mock_eval["audience_insights"],
            campaign_quality_analysis=mock_eval["campaign_quality_analysis"],
            explanation=mock_eval["explanation"]
        )
        db.add(evaluation)
        await db.commit()
        await db.refresh(evaluation)
        
    return evaluation

@router.post("/campaigns/{campaign_id}/ai-evaluate")
async def trigger_campaign_ai_evaluate(campaign_id: UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    c_res = await db.execute(select(AdvertisementCampaign).where(AdvertisementCampaign.id == campaign_id, AdvertisementCampaign.advertiser_id == profile.id))
    campaign = c_res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    cr_res = await db.execute(select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == campaign_id))
    creative = cr_res.scalar_one_or_none()
    tg_res = await db.execute(select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == campaign_id))
    targeting = tg_res.scalar_one_or_none()
    
    if not creative:
        raise HTTPException(status_code=400, detail="Cannot evaluate campaign without creatives")
        
    context = {
        "campaign_name": campaign.name,
        "campaign_type": campaign.campaign_type,
        "daily_budget": campaign.daily_budget,
        "total_budget": campaign.total_budget,
        "bidding_strategy": campaign.bidding_strategy,
        "target_audience": campaign.target_audience,
        "headline": creative.headline,
        "description": creative.description,
        "cta_text": creative.cta_text,
        "destination_url": creative.destination_url,
        "target_countries": targeting.target_countries if targeting else [],
        "industries": targeting.industries if targeting else []
    }
    
    schema = {
        "type": "object",
        "properties": {
            "health_score": {"type": "number"},
            "audience_match_score": {"type": "number"},
            "safety_score": {"type": "number"},
            "budget_efficiency": {"type": "number"},
            "predicted_ctr": {"type": "number"},
            "estimated_reach": {"type": "integer"},
            "explanation": {"type": "string"},
            "predicted_performance": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "day": {"type": "string"},
                        "impressions": {"type": "integer"},
                        "clicks": {"type": "integer"}
                    },
                    "required": ["day", "impressions", "clicks"]
                }
            },
            "optimization_suggestions": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "id": {"type": "string"},
                        "field": {"type": "string"},
                        "impact": {"type": "string"},
                        "recommendation": {"type": "string"},
                        "applied_value": {"type": "string"}
                    },
                    "required": ["id", "field", "impact", "recommendation"]
                }
            },
            "audience_insights": {"type": "array", "items": {"type": "string"}},
            "campaign_quality_analysis": {
                "type": "object",
                "properties": {
                    "grammar_ok": {"type": "boolean"},
                    "cta_alignment": {"type": "string"},
                    "policy_violations": {"type": "array", "items": {"type": "string"}}
                },
                "required": ["grammar_ok", "cta_alignment", "policy_violations"]
            }
        },
        "required": [
            "health_score", "audience_match_score", "safety_score", "budget_efficiency", 
            "predicted_ctr", "estimated_reach", "explanation", "predicted_performance", 
            "optimization_suggestions", "audience_insights", "campaign_quality_analysis"
        ]
    }
    
    eval_result = None
    try:
        eval_result = await AIGateway.generate_structured_json(
            agent_name="campaign_evaluator",
            context=context,
            schema=schema,
            feature_name="advertisement",
            user_id=str(user.id)
        )
    except Exception as e:
        # Fallback to smart local template-based generation if LLM is down
        eval_result = generate_mock_campaign_evaluation(campaign, creative, targeting)
        
    # Check safety gating violations
    safety_violations = eval_result["campaign_quality_analysis"].get("policy_violations", [])
    is_approved_by_ai = True
    if eval_result.get("safety_score", 100.0) < 60.0 or len(safety_violations) > 0:
        if safety_violations and safety_violations[0] != "Low risk":
            is_approved_by_ai = False
            
    # Persist or update the evaluation in the database
    db_eval_res = await db.execute(select(AdvertisementAIEvaluation).where(AdvertisementAIEvaluation.campaign_id == campaign_id))
    db_eval = db_eval_res.scalar_one_or_none()
    
    if db_eval:
        db_eval.health_score = eval_result["health_score"]
        db_eval.audience_match_score = eval_result["audience_match_score"]
        db_eval.safety_score = eval_result["safety_score"]
        db_eval.budget_efficiency = eval_result["budget_efficiency"]
        db_eval.predicted_ctr = eval_result["predicted_ctr"]
        db_eval.estimated_reach = eval_result["estimated_reach"]
        db_eval.predicted_performance = eval_result["predicted_performance"]
        db_eval.optimization_suggestions = eval_result["optimization_suggestions"]
        db_eval.audience_insights = eval_result["audience_insights"]
        db_eval.campaign_quality_analysis = eval_result["campaign_quality_analysis"]
        db_eval.is_approved_by_ai = is_approved_by_ai
        db_eval.explanation = eval_result["explanation"]
    else:
        db_eval = AdvertisementAIEvaluation(
            campaign_id=campaign_id,
            health_score=eval_result["health_score"],
            audience_match_score=eval_result["audience_match_score"],
            safety_score=eval_result["safety_score"],
            budget_efficiency=eval_result["budget_efficiency"],
            predicted_ctr=eval_result["predicted_ctr"],
            estimated_reach=eval_result["estimated_reach"],
            predicted_performance=eval_result["predicted_performance"],
            optimization_suggestions=eval_result["optimization_suggestions"],
            audience_insights=eval_result["audience_insights"],
            campaign_quality_analysis=eval_result["campaign_quality_analysis"],
            is_approved_by_ai=is_approved_by_ai,
            explanation=eval_result["explanation"]
        )
        db.add(db_eval)
        
    await db.commit()
    await db.refresh(db_eval)
    
    return db_eval

@router.post("/campaigns/ai-suggest-improvements")
async def ai_suggest_improvements(data: SuggestImprovementsRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    # Perform instant inline copywriting or bidding tips using prompt helper
    context = {
        "company_name": profile.company_name,
        "campaign_name": data.name,
        "campaign_type": data.campaign_type,
        "headline": data.headline,
        "description": data.description,
        "cta_text": data.cta_text,
        "daily_budget": data.daily_budget,
        "total_budget": data.total_budget,
        "target_countries": data.target_countries or [],
        "industries": data.industries or []
    }
    
    schema = {
        "type": "object",
        "properties": {
            "headline_suggestion": {"type": "string"},
            "description_suggestion": {"type": "string"},
            "bidding_tip": {"type": "string"},
            "predicted_ctr": {"type": "number"},
            "estimated_reach": {"type": "integer"}
        },
        "required": ["headline_suggestion", "description_suggestion", "bidding_tip", "predicted_ctr", "estimated_reach"]
    }
    
    try:
        result = await AIGateway.generate_structured_json(
            agent_name="campaign_copy_optimizer",
            context=context,
            schema=schema,
            feature_name="advertisement",
            user_id=str(user.id)
        )
        return result
    except Exception:
        # Fallback suggestions
        word_count = len(data.headline.split())
        headline_opt = data.headline
        if word_count < 3:
            headline_opt = f"Join {profile.company_name} — {data.headline or 'Apply Today'}"
            
        return {
            "headline_suggestion": headline_opt,
            "description_suggestion": f"Discover top remote roles at {profile.company_name} in {data.industries[0] if data.industries else 'our core domain'}. Apply now.",
            "bidding_tip": "Increase your daily budget cap slightly to outperform competing recruiters.",
            "predicted_ctr": 4.10,
            "estimated_reach": int(data.total_budget * 160)
        }

@router.get("/ai-assistant/dashboard")
async def get_ai_assistant_dashboard(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    # Gather campaigns
    c_query = select(AdvertisementCampaign).where(AdvertisementCampaign.advertiser_id == profile.id, AdvertisementCampaign.status != "ARCHIVED")
    c_res = await db.execute(c_query)
    campaigns = c_res.scalars().all()
    c_ids = [c.id for c in campaigns]
    
    if not c_ids:
        return {
            "avg_health_score": 100.0,
            "avg_match_score": 100.0,
            "avg_safety_score": 100.0,
            "avg_efficiency_score": 100.0,
            "optimization_suggestions": [],
            "performance_forecast": []
        }
        
    # Get evaluations
    eval_query = select(AdvertisementAIEvaluation).where(AdvertisementAIEvaluation.campaign_id.in_(c_ids))
    eval_res = await db.execute(eval_query)
    evaluations = eval_res.scalars().all()
    
    # Map summaries
    total_evals = len(evaluations)
    
    avg_health = sum(ev.health_score for ev in evaluations) / total_evals if total_evals > 0 else 90.0
    avg_match = sum(ev.audience_match_score for ev in evaluations) / total_evals if total_evals > 0 else 85.0
    avg_safety = sum(ev.safety_score for ev in evaluations) / total_evals if total_evals > 0 else 100.0
    avg_efficiency = sum(ev.budget_efficiency for ev in evaluations) / total_evals if total_evals > 0 else 80.0
    
    # Collect all optimization suggestions
    all_suggestions = []
    for ev in evaluations:
        camp_name = next((c.name for c in campaigns if c.id == ev.campaign_id), "Campaign")
        if ev.optimization_suggestions:
            for s in ev.optimization_suggestions:
                all_suggestions.append({
                    "campaign_id": str(ev.campaign_id),
                    "campaign_name": camp_name,
                    "id": s.get("id"),
                    "field": s.get("field"),
                    "impact": s.get("impact"),
                    "recommendation": s.get("recommendation"),
                    "applied_value": s.get("applied_value")
                })
                
    # forecast telemetry
    forecast_days = {}
    today = date.today()
    for ev in evaluations:
        if ev.predicted_performance:
            for pt in ev.predicted_performance:
                day = pt.get("day", "Mon")
                if day not in forecast_days:
                    forecast_days[day] = {"impressions": 0, "clicks": 0}
                forecast_days[day]["impressions"] += pt.get("impressions", 0)
                forecast_days[day]["clicks"] += pt.get("clicks", 0)
                
    perf_forecast = []
    for day, metrics in forecast_days.items():
        perf_forecast.append({
            "day": day,
            "impressions": metrics["impressions"],
            "clicks": metrics["clicks"]
        })
        
    if not perf_forecast:
        # Default forecast coordinate fallback
        for i in range(7):
            d = today + timedelta(days=i)
            perf_forecast.append({
                "day": d.strftime("%a"),
                "impressions": 1500 + i * 200,
                "clicks": 60 + i * 8
            })
            
    return {
        "avg_health_score": round(avg_health, 1),
        "avg_match_score": round(avg_match, 1),
        "avg_safety_score": round(avg_safety, 1),
        "avg_efficiency_score": round(avg_efficiency, 1),
        "optimization_suggestions": all_suggestions,
        "performance_forecast": perf_forecast
    }

@router.post("/campaigns/{campaign_id}/apply-optimization")
async def apply_campaign_optimization(campaign_id: UUID, req: ApplyOptimizationRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = await get_advertiser_profile(user, db)
    
    # Fetch campaign
    c_res = await db.execute(select(AdvertisementCampaign).where(AdvertisementCampaign.id == campaign_id, AdvertisementCampaign.advertiser_id == profile.id))
    campaign = c_res.scalar_one_or_none()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    field = req.field
    value = req.value
    
    if field == "headline":
        cr_res = await db.execute(select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == campaign_id))
        creative = cr_res.scalar_one_or_none()
        if creative:
            creative.headline = value
            campaign.version += 1
    elif field == "daily_budget":
        campaign.daily_budget = float(value)
    elif field == "targeting":
        tg_res = await db.execute(select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == campaign_id))
        targeting = tg_res.scalar_one_or_none()
        if targeting:
            # Simple list replacement/appending
            targeting.industries = [value]
            
    # Trigger auto re-evaluate to update the optimization score
    await db.commit()
    
    # Call inline evaluate helper to refresh DB score
    cr_res = await db.execute(select(AdvertisementCreative).where(AdvertisementCreative.campaign_id == campaign_id))
    creative = cr_res.scalar_one_or_none()
    tg_res = await db.execute(select(AdvertisementTargeting).where(AdvertisementTargeting.campaign_id == campaign_id))
    targeting = tg_res.scalar_one_or_none()
    
    eval_result = generate_mock_campaign_evaluation(campaign, creative, targeting)
    
    db_eval_res = await db.execute(select(AdvertisementAIEvaluation).where(AdvertisementAIEvaluation.campaign_id == campaign_id))
    db_eval = db_eval_res.scalar_one_or_none()
    
    if db_eval:
        db_eval.health_score = eval_result["health_score"]
        db_eval.audience_match_score = eval_result["audience_match_score"]
        db_eval.safety_score = eval_result["safety_score"]
        db_eval.budget_efficiency = eval_result["budget_efficiency"]
        # Clear out the applied suggestion from suggestions list
        opts = [o for o in (db_eval.optimization_suggestions or []) if o.get("id") != req.optimization_id]
        db_eval.optimization_suggestions = opts
        await db.commit()
        
    return {"message": f"Optimization for field '{field}' applied successfully"}


@router.post("/campaigns/{campaign_id}/confirm-reservation")
async def confirm_campaign_reservation(
    campaign_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Reserve & Pay: Deducts the campaign budget from the advertiser's credit wallet,
    sets payment status to paid, assigns a reservation ID, and moves the campaign to SCHEDULED status.
    """
    # Fetch user's profile
    stmt_prof = select(AdvertiserProfile).where(AdvertiserProfile.user_id == user.id)
    res_prof = await db.execute(stmt_prof)
    profile = res_prof.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Advertiser profile not found")

    # Fetch campaign
    stmt_camp = select(AdvertisementCampaign).where(
        and_(
            AdvertisementCampaign.id == campaign_id,
            AdvertisementCampaign.advertiser_id == profile.id
        )
    )
    res_camp = await db.execute(stmt_camp)
    campaign = res_camp.scalar_one_or_none()
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
        
    if campaign.status not in ["APPROVED", "WAITING_CONFIRMATION", "WAITING_PAYMENT"]:
        raise HTTPException(status_code=400, detail=f"Campaign is in status {campaign.status} and cannot be reserved")

    # Fetch or create credit wallet
    stmt_wallet = select(AIWallet).where(AIWallet.user_id == user.id)
    res_wallet = await db.execute(stmt_wallet)
    wallet = res_wallet.scalar_one_or_none()
    
    if not wallet:
        # Default initialization for sandbox
        wallet = AIWallet(
            user_id=user.id,
            balance_credits=1250.0,
            wallet_type='USER',
            wallet_state='ACTIVE'
        )
        db.add(wallet)
        await db.flush()

    if wallet.balance_credits < campaign.total_budget:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient wallet balance. Campaign requires ${campaign.total_budget:.2f}, wallet balance is ${wallet.balance_credits:.2f}. Please top up."
        )

    # Deduct credits
    wallet.balance_credits -= campaign.total_budget
    
    # Create Ledger transaction
    txn = LedgerTransaction(
        wallet_id=wallet.id,
        user_id=user.id,
        transaction_type='RESERVE',
        amount=-campaign.total_budget,
        feature_name=f"Ad Reservation: {campaign.name}"
    )
    db.add(txn)
    
    # Create Invoice
    invoice = Invoice(
        user_id=user.id,
        plan=f"Ad Capacity Reservation: {campaign.name}",
        amount=str(campaign.total_budget),
        status="paid"
    )
    db.add(invoice)

    # Lock reservation
    reservation_id = f"res_{uuid4().hex[:12]}"
    campaign.reservation_id = reservation_id
    campaign.payment_status = "paid"
    campaign.confirmed_by_advertiser = True
    
    # Transition status to SCHEDULED or ACTIVE depending on start date
    now_utc = datetime.now(timezone.utc)
    if campaign.start_date and campaign.start_date <= now_utc:
        campaign.status = "ACTIVE"
    else:
        campaign.status = "SCHEDULED"

    # Add audit log
    audit = AdvertisementAuditLog(
        actor_id=user.id,
        advertiser_id=profile.id,
        campaign_id=campaign.id,
        action="RESERVATION_PAID",
        details={"reservation_id": reservation_id, "amount": campaign.total_budget}
    )
    db.add(audit)
    
    await db.commit()

    # Trigger queue re-calculation
    from ..utils.campaign_scheduler import CampaignScheduler
    await CampaignScheduler.re_rank_campaign_queue(db)

    return {
        "message": "Campaign reservation paid and scheduled successfully",
        "campaign_id": str(campaign.id),
        "status": campaign.status,
        "reservation_id": reservation_id
    }


@router.post("/campaigns/{campaign_id}/cancel-reservation")
async def cancel_campaign_reservation(
    campaign_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Cancel Reservation: Cancels the scheduling reservation, issues a refund to the
    advertiser's credit wallet if it was paid, and marks status as CANCELLED.
    """
    stmt_prof = select(AdvertiserProfile).where(AdvertiserProfile.user_id == user.id)
    res_prof = await db.execute(stmt_prof)
    profile = res_prof.scalar_one_or_none()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Advertiser profile not found")

    stmt_camp = select(AdvertisementCampaign).where(
        and_(
            AdvertisementCampaign.id == campaign_id,
            AdvertisementCampaign.advertiser_id == profile.id
        )
    )
    res_camp = await db.execute(stmt_camp)
    campaign = res_camp.scalar_one_or_none()
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    # If it was paid, refund to wallet
    if campaign.payment_status == "paid":
        stmt_wallet = select(AIWallet).where(AIWallet.user_id == user.id)
        res_wallet = await db.execute(stmt_wallet)
        wallet = res_wallet.scalar_one_or_none()
        
        if wallet:
            wallet.balance_credits += campaign.total_budget
            
            # Ledger txn
            txn = LedgerTransaction(
                wallet_id=wallet.id,
                user_id=user.id,
                transaction_type='REFUND',
                amount=campaign.total_budget,
                feature_name=f"Ad Reservation Refund: {campaign.name}"
            )
            db.add(txn)
            
            # Invoice refund log
            invoice = Invoice(
                user_id=user.id,
                plan=f"Refund Reservation: {campaign.name}",
                amount=str(-campaign.total_budget),
                status="refunded"
            )
            db.add(invoice)

    campaign.payment_status = "unpaid"
    campaign.confirmed_by_advertiser = False
    campaign.status = "CANCELLED"
    campaign.queue_position = None
    
    audit = AdvertisementAuditLog(
        actor_id=user.id,
        advertiser_id=profile.id,
        campaign_id=campaign.id,
        action="RESERVATION_CANCELLED",
        details={"refunded": campaign.total_budget if campaign.payment_status == "paid" else 0.0}
    )
    db.add(audit)
    
    await db.commit()

    # Re-rank queue to fill gap
    from ..utils.campaign_scheduler import CampaignScheduler
    await CampaignScheduler.re_rank_campaign_queue(db)

    return {
        "message": "Campaign reservation cancelled successfully",
        "campaign_id": str(campaign.id),
        "status": campaign.status
    }


@router.get("/campaigns/{campaign_id}/delivery-timeline")
async def get_campaign_delivery_timeline(
    campaign_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Returns a chronological event log representing the campaign's state transition timeline.
    """
    # Fetch campaign
    stmt_camp = select(AdvertisementCampaign).where(AdvertisementCampaign.id == campaign_id)
    res_camp = await db.execute(stmt_camp)
    campaign = res_camp.scalar_one_or_none()
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    # Construct baseline transition timeline
    timeline = []
    
    # 1. Draft
    timeline.append({
        "status": "DRAFT",
        "title": "Campaign Created",
        "description": "Campaign details entered as draft.",
        "timestamp": campaign.created_at.isoformat()
    })

    # Fetch audit logs for this campaign
    stmt_audit = select(AdvertisementAuditLog).where(
        AdvertisementAuditLog.campaign_id == campaign_id
    ).order_by(AdvertisementAuditLog.created_at.asc())
    res_audit = await db.execute(stmt_audit)
    audits = res_audit.scalars().all()

    # Fetch AI safety rating
    stmt_ai = select(AdvertisementAIEvaluation).where(AdvertisementAIEvaluation.campaign_id == campaign_id)
    res_ai = await db.execute(stmt_ai)
    ai_eval = res_ai.scalar_one_or_none()

    if ai_eval:
        timeline.append({
            "status": "AI_REVIEW",
            "title": "AI Safety & Content Audited",
            "description": f"AI evaluation complete. Safety Score: {ai_eval.safety_score}%. Approved: {ai_eval.is_approved_by_ai}.",
            "timestamp": ai_eval.created_at.isoformat()
        })

    # Track from audit logs
    for audit in audits:
        title = audit.action.replace("_", " ").title()
        desc = f"Action processed by platform security engine."
        if audit.action == "RESERVATION_PAID":
            desc = f"Budget of ${audit.details.get('amount')} charged to wallet. Reservation ID: {audit.details.get('reservation_id')}."
        elif audit.action == "RESERVATION_CANCELLED":
            desc = "Campaign reservation cancelled by advertiser."
        elif audit.action == "CAMPAIGN_APPROVED":
            desc = "Moderator reviewed and approved placement parameters."
            
        timeline.append({
            "status": audit.action,
            "title": title,
            "description": desc,
            "timestamp": audit.created_at.isoformat()
        })

    # Fallback/extrapolate active state if currently running
    if campaign.status == "ACTIVE" and not any(t["status"] == "ACTIVE" for t in timeline):
        timeline.append({
            "status": "ACTIVE",
            "title": "Active Delivery Running",
            "description": f"Campaign actively rendering. Expected daily impressions: {campaign.expected_daily_impressions or 'calculating...'}.",
            "timestamp": (campaign.estimated_start_date or campaign.updated_at).isoformat()
        })

    if campaign.status == "COMPLETED" and not any(t["status"] == "COMPLETED" for t in timeline):
        timeline.append({
            "status": "COMPLETED",
            "title": "Delivery Completed",
            "description": "Daily budgets or campaign end date conditions reached.",
            "timestamp": campaign.updated_at.isoformat()
        })

    return {"timeline": timeline}


@router.post("/campaigns/optimize-queue")
async def trigger_ai_queue_optimization(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Manually triggers the AI Queue Optimizer to align and overlap matching campaigns.
    """
    from ..utils.queue_optimizer import AIQueueOptimizer
    results = await AIQueueOptimizer.optimize_queue(db)
    return results

