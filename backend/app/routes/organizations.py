from __future__ import annotations

import json
from datetime import datetime
from typing import List, Dict, Any
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, func, and_, or_, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..database import get_db
from ..dependencies import get_current_user, get_optional_user
from ..authorization import require_permissions
from ..security_context import SecurityContext
from ..models import Organization, User, OrganizationFollow, OrganizationReview, VerificationRequest, TalentPool, Job, Project, ProjectInvite, Application, ProjectInterest

router = APIRouter(prefix='/companies', tags=['organizations'])

class CompanyCreate(BaseModel):
    name: str
    website: str
    logo: str | None = None
    description: str | None = None
    industry: str | None = None
    location: str | None = None
    company_type: str = "Startup"
    team_size: str = "1-10"
    founders: str | None = None
    banner: str | None = None
    mission: str | None = None
    vision: str | None = None
    culture: str | None = None
    tech_stack: str | None = None
    hiring_philosophy: str | None = None
    work_environment: str | None = None
    benefits: str | None = None
    growth_opportunities: str | None = None
    established_year: int | None = None
    funding_stage: str | None = None

class CompanyUpdate(BaseModel):
    name: str
    website: str
    logo: str | None = None
    description: str | None = None
    industry: str | None = None
    location: str | None = None
    company_type: str = "Startup"
    team_size: str = "1-10"
    founders: str | None = None
    banner: str | None = None
    mission: str | None = None
    vision: str | None = None
    culture: str | None = None
    tech_stack: str | None = None
    hiring_philosophy: str | None = None
    work_environment: str | None = None
    benefits: str | None = None
    growth_opportunities: str | None = None
    established_year: int | None = None
    funding_stage: str | None = None
    show_symbol_publicly: bool = True
    metadata: dict[str, Any] | None = None

class CompanyFollowToggle(BaseModel):
    notify_jobs: bool = True
    notify_projects: bool = True
    notify_internships: bool = True
    notify_updates: bool = True

class TalentPoolJoin(BaseModel):
    skills: list[str] = []
    interest_notes: str | None = None

class VerificationRequestCreate(BaseModel):
    target_status: str  # 'VERIFIED' or 'ENTERPRISE'
    supporting_docs: str | None = None

class JoinRequestCreate(BaseModel):
    requested_role: str | None = None
    requested_branch_id: str | None = None
    requested_department_id: str | None = None
    message: str
    resume_url: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    current_job_title: str | None = None
    current_employer: str | None = None
    years_of_experience: int | None = None
    employee_id: str | None = None
    work_location: str | None = None

class RequestInfoParams(BaseModel):
    review_notes: str


class CompanyReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    professionalism: int = Field(..., ge=1, le=5)
    communication: int = Field(..., ge=1, le=5)
    hiring_experience: int = Field(..., ge=1, le=5)
    payment_reliability: int = Field(..., ge=1, le=5)
    project_clarity: int = Field(..., ge=1, le=5)
    feedback: str


async def update_company_trust_score(organization_id: UUID, db: AsyncSession) -> int:
    from datetime import datetime
    from ..models import OrganizationMember, Project, ProjectInvite, OrganizationReview, VerificationRequest, Report
    
    comp_res = await db.execute(select(Organization).where(Organization.id == organization_id))
    organization = comp_res.scalar_one_or_none()
    if not organization:
        return 0

    base_score = 0
    
    # 1. Reviews (Max 40 points)
    reviews_res = await db.execute(select(func.avg(OrganizationReview.rating), func.count(OrganizationReview.id)).where(OrganizationReview.organization_id == organization_id))
    avg_rating, review_count = reviews_res.first()
    
    avg_rating = float(avg_rating or 0.0)
    review_count = int(review_count or 0)
    
    if review_count > 0:
        raw_review_score = avg_rating * 8.0 # 5.0 * 8 = 40 max
        if review_count == 1:
            base_score += int(raw_review_score * 0.5)
        elif review_count == 2:
            base_score += int(raw_review_score * 0.75)
        else:
            base_score += int(raw_review_score)
            
    # 2. Verification Status (Max 25 points)
    if organization.verification_status == 'ENTERPRISE':
        base_score += 25
    elif organization.verification_status == 'VERIFIED':
        base_score += 15

    # 3. Profile Completeness (Max 20 points, 2 pts per field)
    fields_to_check = [
        organization.name, organization.description, organization.industry,
        organization.location, organization.website, organization.logo,
        organization.banner, organization.mission, organization.vision,
        organization.tech_stack
    ]
    completed_fields = sum(1 for f in fields_to_check if f and str(f).strip())
    base_score += min(20, completed_fields * 2)
    
    # 4. Hiring Activity (Max 15 points)
    member_res = await db.execute(select(OrganizationMember.user_id).where(OrganizationMember.organization_id == organization_id))
    member_ids = [m[0] for m in member_res.all()]
    
    hiring_score = 0
    if member_ids:
        hires_res = await db.execute(
            select(func.count(ProjectInvite.id))
            .join(Project, Project.id == ProjectInvite.project_id)
            .where(and_(Project.recruiter_id.in_(member_ids), ProjectInvite.status == 'HIRED'))
        )
        total_hires = hires_res.scalar() or 0
        hiring_score += (total_hires * 5)
        
        completed_projects_res = await db.execute(
            select(func.count(Project.id))
            .where(and_(Project.recruiter_id.in_(member_ids), Project.status == 'COMPLETED'))
        )
        completed_projects = completed_projects_res.scalar() or 0
        hiring_score += (completed_projects * 5)
        
    base_score += min(15, hiring_score)
    
    # 5. Company Account Age (Max 10 points)
    if organization.created_at:
        # created_at is typically naive UTC or timezone-aware UTC depending on setup.
        now = datetime.utcnow()
        if organization.created_at.tzinfo:
            now = now.replace(tzinfo=organization.created_at.tzinfo)
        age_days = (now - organization.created_at).days
        if age_days >= 365:
            base_score += 10
        elif age_days >= 180:
            base_score += 5
        elif age_days >= 90:
            base_score += 2
            
    # 6. Penalties
    penalties = 0
    
    # Rejected Verifications (Max -20)
    rejected_req_res = await db.execute(
        select(func.count(VerificationRequest.id))
        .where(and_(VerificationRequest.organization_id == organization_id, VerificationRequest.status == 'REJECTED'))
    )
    rejected_count = rejected_req_res.scalar() or 0
    penalties += min(20, rejected_count * 10)
    
    # Unresolved Reports (Max -20)
    reports_res = await db.execute(
        select(func.count(Report.id))
        .where(and_(Report.target_type.in_(['company', 'organization']), Report.target_id == organization_id, Report.status == 'pending'))
    )
    pending_reports = reports_res.scalar() or 0
    penalties += min(20, pending_reports * 5)
    
    final_score = max(0, min(100, base_score - penalties))
    organization.trust_score = final_score
    db.add(organization)
    await db.commit()
    return final_score


@router.post('/', status_code=201)
async def create_company(
    data: CompanyCreate,
    force_create: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != 'recruiter':
        raise HTTPException(status_code=403, detail="Only recruiters can create organization profiles")

    # Domain check
    clean_web = data.website.replace('https://', '').replace('http://', '').replace('www.', '')
    domain = clean_web.split('/')[0].strip().lower()

    # Restricted brand names duplication check
    restricted_names = ['nvidia', 'google', 'microsoft', 'openai', 'amazon', 'apple']
    if any(r == data.name.lower().strip() for r in restricted_names) or domain in ['nvidia.com', 'google.com', 'microsoft.com', 'openai.com', 'amazon.com', 'apple.com']:
        # Restricted domains need admin approval. 
        # Check if an existing profile is already verified
        existing_comp_res = await db.execute(
            select(Organization).where(
                or_(
                    func.lower(Organization.name) == data.name.lower(),
                    func.lower(Organization.domain) == domain.lower()
                )
            )
        )
        existing = existing_comp_res.scalar_one_or_none()
        if existing and existing.verification_status in ['VERIFIED', 'ENTERPRISE']:
            raise HTTPException(
                status_code=400,
                detail="A verified organization profile for this brand already exists. Duplicate profiles are not allowed to prevent impersonation."
            )

    # Check hard website collision
    existing_domain_res = await db.execute(select(Organization).where(Organization.domain == domain))
    if existing_domain_res.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=400, 
            detail="An organization profile using this exact website domain already exists."
        )

    # Intelligent Duplicate Detection
    if not force_create:
        search_name = f"%{data.name.strip().lower()}%"
        duplicates_res = await db.execute(
            select(Organization).where(
                or_(
                    func.lower(Organization.name).like(search_name),
                    Organization.domain == domain,
                    and_(
                        Organization.industry == data.industry,
                        Organization.location == data.location,
                        Organization.industry.is_not(None),
                        Organization.location.is_not(None)
                    )
                )
            ).limit(5)
        )
        duplicates = duplicates_res.scalars().all()
        if duplicates:
            matches = []
            for d in duplicates:
                matches.append({
                    "id": str(d.id),
                    "name": d.name,
                    "domain": d.domain,
                    "industry": d.industry,
                    "location": d.location,
                    "verification_status": d.verification_status,
                    "logo": d.logo
                })
            raise HTTPException(
                status_code=409, 
                detail={"message": "Duplicate organization detected.", "matches": matches}
            )

    organization = Organization(
        id=uuid4(),
        name=data.name,
        domain=domain,
        logo=data.logo,
        description=data.description,
        industry=data.industry,
        location=data.location,
        website=data.website,
        company_type=data.company_type,
        team_size=data.team_size,
        founders=data.founders,
        banner=data.banner,
        mission=data.mission,
        vision=data.vision,
        culture=data.culture,
        tech_stack=data.tech_stack,
        hiring_philosophy=data.hiring_philosophy,
        work_environment=data.work_environment,
        benefits=data.benefits,
        growth_opportunities=data.growth_opportunities,
        established_year=data.established_year,
        funding_stage=data.funding_stage,
        verification_status='COMMUNITY',
        trust_score=50,
        created_at=datetime.utcnow()
    )
    db.add(organization)
    
    # Auto-provision Organization AI Wallet
    from ..models import AIWallet
    org_wallet = AIWallet(
        id=uuid4(),
        organization_id=organization.id,
        wallet_type='ORGANIZATION',
        balance_credits=0.0,
        reserved_credits=0.0,
        grace_credits=0.0,
        promotional_credits=0.0,
        lifetime_consumed=0.0,
        wallet_state='ACTIVE',
        version=0
    )
    db.add(org_wallet)
    await db.commit()
    await db.refresh(organization)
    
    # Auto-provision default Branch and Department
    from ..models import Branch, Department
    default_branch = Branch(
        id=uuid4(),
        organization_id=organization.id,
        name="Headquarters",
        location=organization.location or "Main Office",
        timezone="UTC"
    )
    db.add(default_branch)
    await db.commit()
    await db.refresh(default_branch)
    
    default_dept = Department(
        id=uuid4(),
        organization_id=organization.id,
        branch_id=default_branch.id,
        name="General",
        budget_allocation=0.0
    )
    db.add(default_dept)
    await db.commit()
    await db.refresh(default_dept)
    
    # Link recruiter
    from ..models import OrganizationMember
    org_member = OrganizationMember(
        user_id=current_user.id,
        organization_id=organization.id,
        branch_id=default_branch.id,
        department_id=default_dept.id,
        role_id='OWNER',
        status='ACTIVE'
    )
    db.add(org_member)
    await db.commit()
    
    # Update trust score
    await update_company_trust_score(organization.id, db)
    
    if force_create:
        from ..models import OrganizationAuditLog
        audit = OrganizationAuditLog(
            organization_id=organization.id,
            actor_id=current_user.id,
            action="DUPLICATE_OVERRIDE",
            target_resource="Organization",
            target_resource_id=organization.id,
            new_values={"force_create_used": True}
        )
        db.add(audit)
        await db.commit()

    return {"status": "success", "id": str(organization.id)}

@router.put('/{id}')
async def update_company(
    id: UUID,
    data: CompanyUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from ..models import OrganizationMember
    mem_res = await db.execute(
        select(OrganizationMember)
        .where(and_(
            OrganizationMember.user_id == current_user.id,
            OrganizationMember.organization_id == id,
            OrganizationMember.status == 'ACTIVE',
            OrganizationMember.role_id.in_(['OWNER', 'ORG_ADMIN'])
        ))
    )
    org_member = mem_res.scalars().first()
    if not org_member:
        raise HTTPException(status_code=403, detail="You do not have permission to edit this organization profile.")

    comp_res = await db.execute(select(Organization).where(Organization.id == id))
    comp = comp_res.scalar_one_or_none()
    if not comp:
        raise HTTPException(status_code=404, detail="Organization not found")

    # Update fields
    comp.name = data.name
    comp.website = data.website
    comp.logo = data.logo
    comp.description = data.description
    comp.industry = data.industry
    comp.location = data.location
    comp.company_type = data.company_type
    comp.team_size = data.team_size
    comp.founders = data.founders
    comp.banner = data.banner
    comp.mission = data.mission
    comp.vision = data.vision
    comp.culture = data.culture
    comp.tech_stack = data.tech_stack
    comp.hiring_philosophy = data.hiring_philosophy
    comp.work_environment = data.work_environment
    comp.benefits = data.benefits
    comp.growth_opportunities = data.growth_opportunities
    comp.established_year = data.established_year
    comp.funding_stage = data.funding_stage
    comp.show_symbol_publicly = data.show_symbol_publicly
    
    if data.metadata is not None:
        if comp.metadata_payload is None:
            comp.metadata_payload = {}
        comp.metadata_payload.update(data.metadata)

    db.add(comp)
    await db.commit()
    await db.refresh(comp)

    # Recalculate trust score
    await update_company_trust_score(id, db)
    return comp


@router.get('/')
async def search_companies(
    search: str = None,
    industry: str = None,
    location: str = None,
    company_type: str = None,
    verification_status: str = None,
    min_trust_score: int = None,
    team_size: str = None,
    sort_by: str = None,
    db: AsyncSession = Depends(get_db)
):
    # Base query
    query = select(Organization).where(Organization.show_symbol_publicly != False)

    if search:
        query = query.where(Organization.name.ilike(f"%{search}%"))
    if industry:
        query = query.where(Organization.industry == industry)
    if location:
        query = query.where(Organization.location == location)
    if company_type:
        query = query.where(Organization.company_type == company_type)
    if verification_status:
        query = query.where(Organization.verification_status == verification_status)
    if min_trust_score:
        query = query.where(Organization.trust_score >= min_trust_score)
    if team_size:
        query = query.where(Organization.team_size == team_size)

    # Ranking logic: 
    # 1. Enterprise Verified first (⚪ Community -> 🟢 Verified -> ⭐ Enterprise Verified)
    order_clauses = [
        case(
            (Organization.verification_status == 'ENTERPRISE', 1),
            (Organization.verification_status == 'VERIFIED', 2),
            (Organization.verification_status == 'COMMUNITY', 3),
            else_=4
        )
    ]

    if sort_by == 'popularity':
        order_clauses.append(Organization.profile_views.desc())
    elif sort_by == 'trust':
        order_clauses.append(Organization.trust_score.desc())
    else:
        order_clauses.extend([Organization.trust_score.desc(), Organization.created_at.desc()])

    query = query.order_by(*order_clauses)

    result = await db.execute(query)
    organizations = result.scalars().all()

    resp = []
    for c in organizations:
        # get follower count
        f_count_res = await db.execute(select(func.count(OrganizationFollow.id)).where(OrganizationFollow.organization_id == c.id))
        f_count = f_count_res.scalar() or 0

        resp.append({
            'id': str(c.id),
            'name': c.name,
            'domain': c.domain,
            'logo': c.logo,
            'description': c.description,
            'industry': c.industry,
            'location': c.location,
            'website': c.website,
            'company_type': c.company_type,
            'team_size': c.team_size,
            'verification_status': c.verification_status,
            'trust_score': c.trust_score,
            'followers_count': f_count,
            'profile_views': c.profile_views,
            'show_symbol_publicly': c.show_symbol_publicly
        })
    return resp


@router.get('/filter-options')
async def get_filter_options():
    # Return robust static lists. In a real highly-scaled app, 
    # technologies and benefits could be aggregated from the DB, but static is preferred for speed and robustness here.
    return {
        "industries": [
            "Artificial Intelligence", "Information Technology", "Software Development", 
            "Financial Services", "Healthcare", "Biotechnology", "Pharmaceuticals", 
            "E-commerce", "Retail", "Consumer Goods", "Automotive", "Aerospace", 
            "Defense & Space", "Manufacturing", "Telecommunications", "Media & Entertainment", 
            "Real Estate", "Construction", "Education", "E-learning", "Energy", "Oil & Energy", 
            "Renewables & Environment", "Transportation", "Logistics & Supply Chain", 
            "Hospitality", "Food & Beverages", "Travel & Tourism", "Management Consulting", 
            "Legal Services", "Accounting", "Marketing & Advertising", "Public Relations", 
            "Staffing & Recruiting", "Human Resources", "Design", "Architecture & Planning", 
            "Insurance", "Banking", "Venture Capital", "Private Equity", "Non-profit Organization", 
            "Government Administration", "Civic & Social Organization", "Think Tanks", 
            "Semiconductors", "Computer Hardware", "Computer Networking", "Computer Games", 
            "Internet", "Cybersecurity", "Cloud Computing", "Blockchain", "Web3", 
            "Agritech", "Farming", "Mining & Metals", "Textiles", "Apparel & Fashion"
        ],
        "company_types": [
            "Startup", "Scale-up", "SMB (Small/Medium Business)", "Mid-size", "Enterprise", 
            "Public Company", "Private Company", "Government Agency", "Non-Profit", 
            "Consulting Firm", "Staffing Agency", "Product Company", "Service Company", 
            "Educational Institution"
        ],
        "remote_policies": [
            "On-site", "Hybrid", "Remote", "Remote First", "Remote Friendly", 
            "Flexible", "Distributed Team"
        ],
        "company_sizes": [
            "1-10", "11-50", "51-200", "201-500", "501-1000", 
            "1001-5000", "5001-10000", "10001+"
        ],
        "funding_stages": [
            "Bootstrapped", "Pre-Seed", "Seed", "Series A", "Series B", "Series C", 
            "Series D", "Series E+", "Late Stage Venture", "Private Equity", 
            "Public (IPO)", "Acquired"
        ],
        "verification_statuses": [
            "ENTERPRISE", "VERIFIED", "COMMUNITY"
        ],
        "technologies": [
            "JavaScript", "TypeScript", "Python", "Java", "C#", "C++", "Go", "Rust", "Ruby", "PHP", 
            "React", "Next.js", "Vue.js", "Angular", "Svelte", 
            "Node.js", "Django", "Flask", "Spring Boot", ".NET", "Ruby on Rails",
            "PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch", "Cassandra",
            "AWS", "Google Cloud", "Azure", "Docker", "Kubernetes", "Terraform",
            "TensorFlow", "PyTorch", "Scikit-learn", "OpenAI"
        ],
        "benefits": [
            "Health Insurance", "Dental Insurance", "Vision Insurance", "401(k) / Retirement", 
            "Unlimited PTO", "Paid Time Off", "Remote Work", "Flexible Hours", 
            "Equity / Stock Options", "Performance Bonus", "Gym Membership", 
            "Mental Health Benefits", "Learning & Development", "Parental Leave",
            "Home Office Stipend", "Four-Day Workweek"
        ]
    }

@router.get('/explorer')
async def explorer_companies(
    search: str = None,
    industry: str = None,
    location: str = None,
    company_type: str = None,
    verification_status: str = None,
    min_trust_score: int = None,
    team_size: str = None,
    hiring_status: str = None,
    remote_policy: str = None, # comma-separated
    is_ai_company: bool = False,
    founded_after: int = None,
    funding_stage: str = None, # comma-separated
    technologies: str = None, # comma-separated
    benefits: str = None, # comma-separated
    sort_by: str = "trust",
    page: int = 1,
    limit: int = 20,
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy.orm import aliased
    from ..models import OrganizationIntelligence, Job, User, OrganizationReview

    query = select(Organization, OrganizationIntelligence).outerjoin(
        OrganizationIntelligence, Organization.id == OrganizationIntelligence.organization_id
    ).where(Organization.show_symbol_publicly != False)

    if search:
        search_term = f"%{search}%"
        query = query.where(or_(
            Organization.name.ilike(search_term),
            Organization.description.ilike(search_term)
        ))
    if industry:
        inds = [i.strip() for i in industry.split(',')]
        query = query.where(or_(*(Organization.industry.ilike(f"%{i}%") for i in inds)))
    if location:
        query = query.where(Organization.location.ilike(f"%{location}%"))
    if company_type:
        types = [t.strip() for t in company_type.split(',')]
        query = query.where(Organization.company_type.in_(types))
    if verification_status:
        statuses = [s.strip() for s in verification_status.split(',')]
        query = query.where(Organization.verification_status.in_(statuses))
    if min_trust_score:
        query = query.where(Organization.trust_score >= min_trust_score)
    if team_size:
        sizes = [s.strip() for s in team_size.split(',')]
        query = query.where(Organization.team_size.in_(sizes))
    if founded_after:
        query = query.where(Organization.established_year >= founded_after)
    if funding_stage:
        stages = [s.strip() for s in funding_stage.split(',')]
        # check if model has funding_stage, otherwise fallback to matching description
        if hasattr(Organization, 'funding_stage'):
            query = query.where(Organization.funding_stage.in_(stages))
        else:
            query = query.where(or_(*(Organization.description.ilike(f"%{s}%") for s in stages)))
    if technologies:
        techs = [t.strip() for t in technologies.split(',')]
        query = query.where(or_(*(Organization.tech_stack.ilike(f"%{t}%") for t in techs)))
    if benefits:
        bens = [b.strip() for b in benefits.split(',')]
        query = query.where(or_(*(Organization.benefits.ilike(f"%{b}%") for b in bens)))
        
    if remote_policy:
        policies = [p.strip().lower() for p in remote_policy.split(',')]
        query = query.where(or_(*(OrganizationIntelligence.work_model.ilike(f"%{p}%") for p in policies)))
        
    if is_ai_company:
        query = query.where(or_(
            Organization.industry.ilike("%AI%"),
            Organization.industry.ilike("%Artificial Intelligence%"),
            Organization.tech_stack.ilike("%python%"),
            Organization.tech_stack.ilike("%tensorflow%"),
            Organization.tech_stack.ilike("%pytorch%")
        ))

    # We need to sort before pagination
    order_clauses = []
    if sort_by == 'newest':
        order_clauses.append(Organization.created_at.desc())
    elif sort_by == 'trust':
        order_clauses.append(Organization.trust_score.desc())
    else:
        order_clauses.extend([Organization.trust_score.desc(), Organization.created_at.desc()])

    query = query.order_by(*order_clauses)
    
    # Calculate total count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0
    
    # Pagination
    offset = (page - 1) * limit
    query = query.offset(offset).limit(limit)

    result = await db.execute(query)
    rows = result.all()
    
    resp = []
    for comp, intel in rows:
        # Get active jobs count
        # Note: In a real prod environment we'd use subqueries or group_by to avoid N+1, but for limit=20 this is acceptable
        from ..models import OrganizationMember
        mem_res = await db.execute(select(OrganizationMember.user_id).where(OrganizationMember.organization_id == comp.id))
        member_ids = [r[0] for r in mem_res.all()]
        
        jobs_count = 0
        if member_ids:
            j_res = await db.execute(select(func.count(Job.id)).where(and_(Job.recruiter_id.in_(member_ids), Job.status == 'active')))
            jobs_count = j_res.scalar() or 0
            
        if hiring_status == 'active' and jobs_count == 0:
            continue
            
        # Get review avg rating
        r_res = await db.execute(select(func.avg(OrganizationReview.rating)).where(OrganizationReview.organization_id == comp.id))
        rating = r_res.scalar() or 0.0

        resp.append({
            'id': str(comp.id),
            'name': comp.name,
            'domain': comp.domain,
            'logo': comp.logo,
            'description': comp.description,
            'industry': comp.industry,
            'location': comp.location,
            'website': comp.website,
            'company_type': comp.company_type,
            'team_size': comp.team_size,
            'verification_status': comp.verification_status,
            'trust_score': comp.trust_score,
            'followers_count': 0, # Could also query this if needed
            'profile_views': comp.profile_views,
            'jobs_count': jobs_count,
            'rating': round(rating, 1),
            'ai_intelligence': {
                'confidence_score': intel.confidence_score if intel else 0,
                'summary': intel.summary if intel else None,
                'hiring_focus': intel.hiring_focus if intel else None,
                'work_model': intel.work_model if intel else None,
                'engineering_domains': intel.engineering_domains if intel else None
            } if intel else None
        })

    return {
        "data": resp,
        "total": total,
        "page": page,
        "limit": limit
    }



@router.get('/{id_or_slug}')
async def get_company_details(
    id_or_slug: str,
    current_user: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db)
):
    organization = None
    # 1. Check if UUID
    try:
        company_uuid = UUID(id_or_slug)
        comp_res = await db.execute(select(Organization).where(Organization.id == company_uuid))
        organization = comp_res.scalar_one_or_none()
    except ValueError:
        pass

    # 2. Check if slug / name match
    if not organization:
        slug_cleaned = id_or_slug.replace('-', ' ').lower()
        comp_res = await db.execute(
            select(Organization).where(
                or_(
                    func.lower(Organization.name) == slug_cleaned,
                    func.lower(Organization.domain) == id_or_slug.lower(),
                    Organization.name.ilike(f"%{slug_cleaned}%")
                )
            )
        )
        organization = comp_res.scalars().first()

    if not organization:
        raise HTTPException(status_code=404, detail="Organization not found")

    id = organization.id

    # Increment view count
    organization.profile_views += 1
    db.add(organization)
    await db.commit()

    # Get members
    from ..models import OrganizationMember
    mem_res = await db.execute(select(OrganizationMember.user_id).where(OrganizationMember.organization_id == id))
    member_ids = [r[0] for r in mem_res.all()]

    # Fetch active public jobs by matching organization members' recruiter IDs OR matching organization name
    job_conditions = [func.lower(Job.organization) == organization.name.lower()]
    if member_ids:
        job_conditions.append(Job.recruiter_id.in_(member_ids))

    jobs_res = await db.execute(
        select(Job)
        .where(and_(or_(*job_conditions), Job.status == 'active'))
        .order_by(Job.posted_at.desc())
    )
    jobs = jobs_res.scalars().all()

    # Fetch active public project contributions (visibility_mode == 'public_hybrid' or status is ACTIVE but NOT invite_only)
    # Hidden if visibility_mode == 'invite_only'
    projects_res = await db.execute(
        select(Project)
        .where(
            and_(
                Project.recruiter_id.in_(member_ids), 
                Project.status == 'ACTIVE', 
                Project.visibility_mode != 'invite_only'
            )
        )
        .order_by(Project.created_at.desc())
    )
    projects = projects_res.scalars().all()

    # Fetch reviews
    reviews_res = await db.execute(
        select(OrganizationReview)
        .where(OrganizationReview.organization_id == id)
        .options(selectinload(OrganizationReview.reviewer))
        .order_by(OrganizationReview.created_at.desc())
    )
    reviews = reviews_res.scalars().all()

    # Followers count
    f_count_res = await db.execute(select(func.count(OrganizationFollow.id)).where(OrganizationFollow.organization_id == id))
    followers_count = f_count_res.scalar() or 0

    # Talent pool count
    tp_count_res = await db.execute(select(func.count(TalentPool.id)).where(TalentPool.organization_id == id))
    talent_pool_count = tp_count_res.scalar() or 0

    # Follow check
    is_following = False
    follow_prefs = None
    if current_user:
        follow_check_res = await db.execute(
            select(OrganizationFollow)
            .where(and_(OrganizationFollow.candidate_id == current_user.id, OrganizationFollow.organization_id == id))
        )
        follow_check = follow_check_res.scalar_one_or_none()
        if follow_check:
            is_following = True
            follow_prefs = {
                'notify_jobs': follow_check.notify_jobs,
                'notify_projects': follow_check.notify_projects,
                'notify_internships': follow_check.notify_internships,
                'notify_updates': follow_check.notify_updates,
            }

    # Hires count
    hires_res = await db.execute(
        select(func.count(ProjectInvite.id))
        .join(Project, Project.id == ProjectInvite.project_id)
        .where(and_(Project.recruiter_id.in_(member_ids), ProjectInvite.status == 'HIRED'))
    )
    total_hires = hires_res.scalar() or 0

    # Completed projects count
    completed_res = await db.execute(
        select(func.count(Project.id))
        .where(and_(Project.recruiter_id.in_(member_ids), Project.status == 'COMPLETED'))
    )
    completed_projects = completed_res.scalar() or 0

    # Calculate review averages
    avg_rating = sum(r.rating for r in reviews) / max(1, len(reviews)) if reviews else 0.0
    avg_prof = sum(r.professionalism for r in reviews) / max(1, len(reviews)) if reviews else 0.0
    avg_comm = sum(r.communication for r in reviews) / max(1, len(reviews)) if reviews else 0.0
    avg_experience = sum(r.hiring_experience for r in reviews) / max(1, len(reviews)) if reviews else 0.0
    avg_pay = sum(r.payment_reliability for r in reviews) / max(1, len(reviews)) if reviews else 0.0
    avg_clarity = sum(r.project_clarity for r in reviews) / max(1, len(reviews)) if reviews else 0.0

    return {
        'id': str(organization.id),
        'name': organization.name,
        'domain': organization.domain,
        'logo': organization.logo,
        'description': organization.description,
        'industry': organization.industry,
        'location': organization.location,
        'website': organization.website,
        'company_type': organization.company_type,
        'team_size': organization.team_size,
        'founders': organization.founders,
        'verification_status': organization.verification_status,
        'trust_score': organization.trust_score,
        'profile_views': organization.profile_views,
        'followers_count': followers_count,
        'talent_pool_count': talent_pool_count,
        'is_following': is_following,
        'follow_preferences': follow_prefs,
        'banner': organization.banner,
        'mission': organization.mission,
        'vision': organization.vision,
        'culture': organization.culture,
        'tech_stack': organization.tech_stack,
        'hiring_philosophy': organization.hiring_philosophy,
        'work_environment': organization.work_environment,
        'benefits': organization.benefits,
        'growth_opportunities': organization.growth_opportunities,
        'established_year': organization.established_year,
        'show_symbol_publicly': organization.show_symbol_publicly,
        'metadata': organization.metadata_payload,
        'hiring_statistics': {
            'total_hires': total_hires,
            'completed_projects': completed_projects
        },
        'jobs': [
            {
                'id': str(j.id),
                'title': j.title,
                'location': j.location,
                'salary': j.salary,
                'type': j.type,
                'posted_at': j.posted_at.isoformat(),
            } for j in jobs
        ],
        'projects': [
            {
                'id': str(p.id),
                'title': p.title,
                'budget': p.budget,
                'duration_days': p.duration_days,
                'created_at': p.created_at.isoformat(),
            } for p in projects
        ],
        'reviews': [
            {
                'id': str(r.id),
                'reviewer_name': r.reviewer.name if r.reviewer else "Anonymous",
                'rating': r.rating,
                'feedback': r.feedback,
                'created_at': r.created_at.isoformat(),
            } for r in reviews
        ],
        'review_metrics': {
            'avg_rating': round(avg_rating, 1),
            'professionalism': round(avg_prof, 1),
            'communication': round(avg_comm, 1),
            'hiring_experience': round(avg_experience, 1),
            'payment_reliability': round(avg_pay, 1),
            'project_clarity': round(avg_clarity, 1)
        }
    }


@router.post('/{id}/follow')
async def follow_company(
    id: UUID,
    data: CompanyFollowToggle,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    comp_res = await db.execute(select(Organization).where(Organization.id == id))
    organization = comp_res.scalar_one_or_none()
    if not organization:
        raise HTTPException(status_code=404, detail="Organization not found")

    # Check if already followed
    existing_res = await db.execute(
        select(OrganizationFollow)
        .where(and_(OrganizationFollow.candidate_id == current_user.id, OrganizationFollow.organization_id == id))
    )
    existing = existing_res.scalar_one_or_none()

    if existing:
        # Unfollow
        await db.delete(existing)
        await db.commit()
        await update_company_trust_score(id, db)
        return {'status': 'unfollowed'}
    else:
        # Follow
        follow = OrganizationFollow(
            id=uuid4(),
            candidate_id=current_user.id,
            organization_id=id,
            notify_jobs=data.notify_jobs,
            notify_projects=data.notify_projects,
            notify_internships=data.notify_internships,
            notify_updates=data.notify_updates,
            created_at=datetime.utcnow()
        )
        db.add(follow)
        await db.commit()
        await update_company_trust_score(id, db)
        return {'status': 'followed'}


@router.post('/{id}/join-pool')
async def join_talent_pool(
    id: UUID,
    data: TalentPoolJoin,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    comp_res = await db.execute(select(Organization).where(Organization.id == id))
    if comp_res.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Organization not found")

    existing_res = await db.execute(
        select(TalentPool)
        .where(and_(TalentPool.candidate_id == current_user.id, TalentPool.organization_id == id))
    )
    if existing_res.scalar_one_or_none() is not None:
        raise HTTPException(status_code=400, detail="You are already in this organization's talent pool")

    pool_entry = TalentPool(
        id=uuid4(),
        organization_id=id,
        candidate_id=current_user.id,
        skills=data.skills,
        interest_notes=data.interest_notes,
        joined_at=datetime.utcnow()
    )
    db.add(pool_entry)
    await db.commit()
    return {'status': 'success', 'message': 'Joined talent pool successfully'}

@router.post('/{id}/request-join')
async def request_join_organization(
    id: UUID,
    data: JoinRequestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    comp_res = await db.execute(select(Organization).where(Organization.id == id))
    organization = comp_res.scalar_one_or_none()
    if not organization:
        raise HTTPException(status_code=404, detail="Organization not found")
        
    from ..models import OrganizationMember, Notification, OrganizationJoinRequest
    existing_member_res = await db.execute(
        select(OrganizationMember)
        .where(and_(OrganizationMember.user_id == current_user.id, OrganizationMember.organization_id == id))
    )
    if existing_member_res.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You are already a member of this organization")

    existing_req_res = await db.execute(
        select(OrganizationJoinRequest)
        .where(and_(OrganizationJoinRequest.user_id == current_user.id, OrganizationJoinRequest.organization_id == id, OrganizationJoinRequest.status.in_(['SUBMITTED', 'PENDING_REVIEW', 'INFO_REQUIRED'])))
    )
    if existing_req_res.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You already have a pending request for this organization")
        
    confidence_signals = {}
    score_val = 0
    
    org_domain = organization.domain.lower() if organization.domain else ""
    user_email_domain = current_user.email.split('@')[-1].lower() if current_user.email else ""
    if org_domain and user_email_domain == org_domain:
        confidence_signals['email_domain_match'] = True
        score_val += 3
    else:
        confidence_signals['email_domain_match'] = False
        
    if data.linkedin_url:
        confidence_signals['linkedin_provided'] = True
        score_val += 1
    
    if data.current_employer and organization.name.lower() in data.current_employer.lower():
        confidence_signals['employer_match'] = True
        score_val += 2
        
    if score_val >= 4:
        confidence_score = "VERY_HIGH"
    elif score_val == 3:
        confidence_score = "HIGH"
    elif score_val == 2:
        confidence_score = "MEDIUM"
    elif score_val == 1:
        confidence_score = "LOW"
    else:
        confidence_score = "VERY_LOW"
        
    req = OrganizationJoinRequest(
        id=uuid4(),
        organization_id=id,
        user_id=current_user.id,
        status='SUBMITTED',
        requested_role=data.requested_role,
        requested_branch_id=UUID(data.requested_branch_id) if data.requested_branch_id and data.requested_branch_id != "none" else None,
        requested_department_id=UUID(data.requested_department_id) if data.requested_department_id and data.requested_department_id != "none" else None,
        message=data.message,
        resume_url=data.resume_url,
        linkedin_url=data.linkedin_url,
        portfolio_url=data.portfolio_url,
        current_job_title=data.current_job_title,
        current_employer=data.current_employer,
        years_of_experience=data.years_of_experience,
        employee_id=data.employee_id,
        work_location=data.work_location,
        confidence_score=confidence_score,
        confidence_signals=confidence_signals
    )
    db.add(req)
    
    owners_res = await db.execute(
        select(OrganizationMember.user_id)
        .where(and_(OrganizationMember.organization_id == id, OrganizationMember.role_id == 'OWNER', OrganizationMember.status == 'ACTIVE'))
    )
    owner_ids = [r[0] for r in owners_res.all()]
    
    for owner_id in owner_ids:
        notif = Notification(
            id=uuid4(),
            user_id=owner_id,
            type='system',
            title='New Membership Request',
            message=f'{current_user.name} has submitted a request to join your organization.',
            read=False,
            created_at=datetime.utcnow()
        )
        db.add(notif)
        
    await db.commit()
    return {'status': 'success', 'message': 'Access request submitted successfully'}


@router.get('/{id}/talent-pool')
async def list_talent_pool(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['candidate:read']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden: Recruiter access only")

    result = await db.execute(
        select(TalentPool)
        .where(TalentPool.organization_id == id)
        .options(selectinload(TalentPool.candidate))
        .order_by(TalentPool.joined_at.desc())
    )
    entries = result.scalars().all()

    resp = []
    for entry in entries:
        candidate = entry.candidate
        if not candidate: continue
        profile = candidate.profile or {}
        resp.append({
            'candidate_id': str(candidate.id),
            'name': candidate.name,
            'email': candidate.email,
            'skills': entry.skills or profile.get('skills', []),
            'interest_notes': entry.interest_notes,
            'joined_at': entry.joined_at.isoformat(),
        })
    return resp


@router.post('/{id}/verify-request')
async def create_verification_request(
    id: UUID,
    data: VerificationRequestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")

    comp_res = await db.execute(select(Organization).where(Organization.id == id))
    organization = comp_res.scalar_one_or_none()
    if not organization:
        raise HTTPException(status_code=404, detail="Organization not found")

    if data.target_status not in ['VERIFIED', 'ENTERPRISE']:
        raise HTTPException(status_code=400, detail="Invalid verification target level")
        
    # Check if there is already a pending verification request
    active_req_res = await db.execute(
        select(VerificationRequest)
        .where(and_(
            VerificationRequest.organization_id == id,
            VerificationRequest.status.in_(['SUBMITTED', 'UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED'])
        ))
    )
    if active_req_res.scalars().first():
        raise HTTPException(status_code=400, detail="An active verification request is already in progress.")

    req = VerificationRequest(
        id=uuid4(),
        organization_id=id,
        requester_id=current_user.id,
        target_status=data.target_status,
        supporting_docs=data.supporting_docs,
        status='SUBMITTED',
        created_at=datetime.utcnow()
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)

    return {'status': 'submitted', 'message': 'Verification request submitted. Admin review pending.'}

@router.get('/{id}/verification-status')
async def get_verification_status(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")
        
    req_res = await db.execute(
        select(VerificationRequest)
        .where(VerificationRequest.organization_id == id)
        .order_by(VerificationRequest.created_at.desc())
    )
    req = req_res.scalars().first()
    
    if not req:
        return {"active_request": None}
        
    return {
        "active_request": {
            "id": str(req.id),
            "status": req.status,
            "target_status": req.target_status,
            "supporting_docs": req.supporting_docs,
            "review_notes": req.review_notes,
            "created_at": req.created_at.isoformat() if req.created_at else None,
            "updated_at": req.updated_at.isoformat() if req.updated_at else None
        }
    }


@router.get('/{id}/analytics')
async def get_company_analytics(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage', 'audit:read']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")

    comp_res = await db.execute(select(Organization).where(Organization.id == id))
    organization = comp_res.scalar_one_or_none()
    if not organization:
        raise HTTPException(status_code=404, detail="Organization not found")

    # Get organization member user ids
    from ..models import OrganizationMember
    mem_query = select(OrganizationMember.user_id).where(OrganizationMember.organization_id == id)
    if context.active_branch_id:
        mem_query = mem_query.where(OrganizationMember.branch_id == context.active_branch_id)
    if context.active_department_id:
        mem_query = mem_query.where(OrganizationMember.department_id == context.active_department_id)
        
    mem_res = await db.execute(mem_query)
    member_ids = [r[0] for r in mem_res.all()]

    # Follower count
    f_count_res = await db.execute(select(func.count(OrganizationFollow.id)).where(OrganizationFollow.organization_id == id))
    followers_count = f_count_res.scalar() or 0

    # Talent pool count
    tp_count_res = await db.execute(select(func.count(TalentPool.id)).where(TalentPool.organization_id == id))
    talent_pool_count = tp_count_res.scalar() or 0

    # Job applications count
    jobs_count_res = await db.execute(
        select(func.count(Application.id))
        .join(Job, Job.id == Application.job_id)
        .where(Job.recruiter_id.in_(member_ids))
    )
    job_applications_count = jobs_count_res.scalar() or 0

    # Project interest count
    proj_interest_res = await db.execute(
        select(func.count(ProjectInterest.id))
        .join(Project, Project.id == ProjectInterest.project_id)
        .where(Project.recruiter_id.in_(member_ids))
    )
    project_interest_count = proj_interest_res.scalar() or 0

    # Engagement trend mock metrics
    return {
        'profile_views': organization.profile_views,
        'followers_count': followers_count,
        'talent_pool_count': talent_pool_count,
        'job_applications_count': job_applications_count,
        'project_interest_count': project_interest_count,
        'monthly_metrics': [
            {'month': 'Jan', 'views': 120, 'followers': 5},
            {'month': 'Feb', 'views': 150, 'followers': 8},
            {'month': 'Mar', 'views': 220, 'followers': 12},
            {'month': 'Apr', 'views': 310, 'followers': 20},
            {'month': 'May', 'views': organization.profile_views, 'followers': followers_count}
        ]
    }


@router.post('/{id}/review', status_code=201)
async def submit_company_review(
    id: UUID,
    data: CompanyReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    comp_res = await db.execute(select(Organization).where(Organization.id == id))
    if comp_res.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Organization not found")

    review = OrganizationReview(
        id=uuid4(),
        organization_id=id,
        reviewer_id=current_user.id,
        rating=data.rating,
        professionalism=data.professionalism,
        communication=data.communication,
        hiring_experience=data.hiring_experience,
        payment_reliability=data.payment_reliability,
        project_clarity=data.project_clarity,
        feedback=data.feedback,
        created_at=datetime.utcnow()
    )
    db.add(review)
    await db.commit()
    
    # Update trust score cache
    await update_company_trust_score(id, db)
    return {'status': 'success', 'message': 'Review submitted successfully'}


@router.get('/{id}/pending-requests')
async def get_pending_requests(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")

    from ..models import OrganizationJoinRequest
    query = select(OrganizationJoinRequest).where(
        and_(
            OrganizationJoinRequest.organization_id == id,
            OrganizationJoinRequest.status.in_(['SUBMITTED', 'PENDING_REVIEW', 'INFO_REQUIRED'])
        )
    ).options(selectinload(OrganizationJoinRequest.user))
    
    res = await db.execute(query)
    requests = res.scalars().all()
    
    return [
        {
            'user_id': str(req.user.id),
            'name': req.user.name,
            'email': req.user.email,
            'requested_role': req.requested_role,
            'branch_id': str(req.requested_branch_id) if req.requested_branch_id else None,
            'department_id': str(req.requested_department_id) if req.requested_department_id else None,
            'status': req.status,
            'message': req.message,
            'resume_url': req.resume_url,
            'linkedin_url': req.linkedin_url,
            'portfolio_url': req.portfolio_url,
            'current_job_title': req.current_job_title,
            'current_employer': req.current_employer,
            'years_of_experience': req.years_of_experience,
            'employee_id': req.employee_id,
            'work_location': req.work_location,
            'confidence_score': req.confidence_score,
            'confidence_signals': req.confidence_signals,
            'review_notes': req.review_notes,
            'created_at': req.created_at.isoformat() if req.created_at else None
        }
        for req in requests if req.user
    ]


class ApproveRequestParams(BaseModel):
    role_id: str
    branch_id: str | None = None
    department_id: str | None = None

@router.post('/{id}/requests/{user_id}/approve')
async def approve_join_request(
    id: UUID,
    user_id: UUID,
    data: ApproveRequestParams,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")
        
    from ..models import OrganizationJoinRequest, OrganizationMember, Notification, OrganizationAuditLog
    
    res = await db.execute(
        select(OrganizationJoinRequest)
        .where(and_(
            OrganizationJoinRequest.organization_id == id,
            OrganizationJoinRequest.user_id == user_id,
            OrganizationJoinRequest.status.in_(['SUBMITTED', 'PENDING_REVIEW', 'INFO_REQUIRED'])
        ))
    )
    req = res.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Pending request not found")
        
    req.status = 'APPROVED'
    req.reviewed_by = current_user.id
    req.reviewed_at = datetime.utcnow()
    
    member = OrganizationMember(
        id=uuid4(),
        organization_id=id,
        user_id=user_id,
        status='ACTIVE',
        role_id=data.role_id
    )
    if data.branch_id and data.branch_id != "none":
        member.branch_id = UUID(data.branch_id)
    if data.department_id and data.department_id != "none":
        member.department_id = UUID(data.department_id)
        
    db.add(member)
    
    audit_log = OrganizationAuditLog(
        id=uuid4(),
        organization_id=id,
        actor_id=current_user.id,
        action="MEMBER_APPROVED",
        resource_type="ORGANIZATION_MEMBER",
        resource_id=str(member.id),
        details={"user_id": str(user_id), "role_id": data.role_id}
    )
    db.add(audit_log)
    
    notif = Notification(
        id=uuid4(),
        user_id=user_id,
        type='org_join_approved',
        title='Organization Request Approved',
        message='Your request to join the organization has been approved.',
        read=False,
        created_at=datetime.utcnow()
    )
    db.add(notif)
    
    await db.commit()
    return {'status': 'success', 'message': 'Request approved'}

@router.post('/{id}/requests/{user_id}/reject')
async def reject_join_request(
    id: UUID,
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")
        
    from ..models import OrganizationJoinRequest, Notification
    
    res = await db.execute(
        select(OrganizationJoinRequest)
        .where(and_(
            OrganizationJoinRequest.organization_id == id,
            OrganizationJoinRequest.user_id == user_id,
            OrganizationJoinRequest.status.in_(['SUBMITTED', 'PENDING_REVIEW', 'INFO_REQUIRED'])
        ))
    )
    req = res.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Pending request not found")
        
    req.status = 'REJECTED'
    req.reviewed_by = current_user.id
    req.reviewed_at = datetime.utcnow()
    
    notif = Notification(
        id=uuid4(),
        user_id=user_id,
        type='org_join_rejected',
        title='Organization Request Declined',
        message='Your request to join the organization could not be approved at this time.',
        read=False,
        created_at=datetime.utcnow()
    )
    db.add(notif)
    
    await db.commit()
    return {'status': 'success', 'message': 'Request rejected'}

@router.post('/{id}/requests/{user_id}/request-info')
async def request_additional_info(
    id: UUID,
    user_id: UUID,
    data: RequestInfoParams,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")
        
    from ..models import OrganizationJoinRequest, Notification
    
    res = await db.execute(
        select(OrganizationJoinRequest)
        .where(and_(
            OrganizationJoinRequest.organization_id == id,
            OrganizationJoinRequest.user_id == user_id,
            OrganizationJoinRequest.status.in_(['SUBMITTED', 'PENDING_REVIEW'])
        ))
    )
    req = res.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Pending request not found")
        
    req.status = 'INFO_REQUIRED'
    req.review_notes = data.review_notes
    req.reviewed_by = current_user.id
    req.reviewed_at = datetime.utcnow()
    
    notif = Notification(
        id=uuid4(),
        user_id=user_id,
        type='org_join_info_required',
        title='Additional Information Required',
        message=f'The organization requires more information for your join request: {data.review_notes}',
        read=False,
        created_at=datetime.utcnow()
    )
    db.add(notif)
    
    await db.commit()
    return {'status': 'success', 'message': 'Additional information requested'}

