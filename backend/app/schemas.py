from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, List, Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field

class Role(str, Enum):
    applicant = 'applicant'
    recruiter = 'recruiter'
    admin = 'admin'
    super_admin = 'super_admin'
    ops_support = 'ops_support'
    moderator = 'moderator'
    advertiser = 'advertiser'
    independent_recruiter = 'independent_recruiter'
    org_owner = 'org_owner'
    org_admin = 'org_admin'
    recruiter_member = 'recruiter_member'

class UserBase(BaseModel):
    name: str = Field(..., min_length=1)
    email: EmailStr

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)
    role: Role
    profile: dict[str, Any] | None = None

class OrganizationResponse(BaseModel):
    id: UUID
    name: str
    domain: str
    billing_email: str | None = None
    stripe_customer_id: str | None = None
    logo: str | None = None
    description: str | None = None
    industry: str | None = None
    location: str | None = None
    website: str | None = None
    company_type: str
    team_size: str | None = None
    founders: str | None = None
    verification_status: str
    trust_score: int
    profile_views: int
    created_at: datetime | None = None

    class Config:
        from_attributes = True

class BranchResponse(BaseModel):
    id: UUID
    organization_id: UUID
    name: str
    location: str
    timezone: str | None = None

    class Config:
        from_attributes = True

class DepartmentResponse(BaseModel):
    id: UUID
    organization_id: UUID
    branch_id: UUID | None = None
    name: str
    budget_allocation: float | None = None

    class Config:
        from_attributes = True

class UserResponse(UserBase):
    id: UUID
    role: Role
    created_at: datetime
    profile: dict[str, Any] | None = None
    organization_id: UUID | None = None

    @property
    def company_id(self) -> UUID | None:
        return self.organization_id

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'

class JobBase(BaseModel):
    title: str
    organization_id: UUID | None = None
    branch_id: UUID | None = None
    department_id: UUID | None = None
    company: str | None = None  # Backward compatibility
    department: str | None = None  # Backward compatibility
    location: str
    type: str
    salary: str
    description: str
    requirements: list[str]
    must_have_skills: list[str] = []
    nice_to_have_skills: list[str] = []
    minimum_years_experience: int | None = None
    responsibilities: list[str]
    benefits: list[str]
    deadline: datetime
    max_applicants: int | None = None

class JobCreate(JobBase):
    pass

class JobResponse(JobBase):
    id: UUID
    recruiter_id: UUID
    posted_at: datetime
    status: str
    engagement_state: str = 'Actively Hiring'
    last_activity_at: datetime | None = None
    hiring_health_score: int | None = None
    intelligence: dict[str, Any] | None = None
    applicants_count: int = 0

    class Config:
        from_attributes = True

class JobViewCreate(BaseModel):
    source: str | None = None
    campaign: str | None = None
    visitor_hash: str | None = None

class JobSourceAnalyticsResponse(BaseModel):
    source: str
    campaign: str | None
    impressions: int
    clicks: int
    applications: int
    interviews: int
    offers: int
    hires: int
    conversion_rate: float
    avg_match_score: float | None

class ResumeData(BaseModel):
    file_name: str
    content: str
    uploaded_at: datetime
    file_url: str | None = None

class StorageUploadRequest(BaseModel):
    file_name: str
    file_type: str

class StorageUploadResponse(BaseModel):
    upload_url: str
    file_url: str
    encrypted_file_name: str
    key: str

class ApplicationCreate(BaseModel):
    job_id: UUID
    cover_letter: str
    resume: ResumeData | None = None
    source: str | None = None
    campaign: str | None = None

class ApplicationResponse(BaseModel):
    id: UUID
    job_id: UUID
    applicant_id: UUID
    status: str
    applied_at: datetime
    cover_letter: str | None
    resume: dict[str, Any] | None
    resume_version: int | None = None
    portfolio_version: int | None = None
    recruiter_notes: str | None = None
    hiring_manager_notes: str | None = None
    hired_at: datetime | None = None
    source: str | None = None
    campaign: str | None = None

    class Config:
        from_attributes = True

class ApplicationUpdate(BaseModel):
    status: str | None = None
    recruiter_notes: str | None = None
    hiring_manager_notes: str | None = None

class MatchResponse(BaseModel):
    id: UUID
    applicant_id: UUID
    job_id: UUID
    score: float
    reason: dict[str, Any] | None
    recommendation: str = 'maybe'
    decision_status: str = 'new'
    job: JobResponse | None

    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    message: str
    read: bool
    created_at: datetime
    type: str

    class Config:
        from_attributes = True

class PaymentSessionCreate(BaseModel):
    plan: str

class PaymentSessionResponse(BaseModel):
    checkout_url: str

class PaymentResponse(BaseModel):
    id: UUID
    user_id: UUID
    plan: str
    amount: str
    currency: str
    status: str
    stripe_session_id: str | None
    stripe_payment_intent_id: str | None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ReportReason(str, Enum):
    spam = 'spam'
    fraud = 'fraud'
    harassment = 'harassment'
    inappropriate = 'inappropriate'
    other = 'other'

class ReportTargetType(str, Enum):
    organization = 'organization'
    job = 'job'
    user = 'user'

class ReportCreate(BaseModel):
    target_type: ReportTargetType
    target_id: UUID
    reason: ReportReason
    description: str | None = None

class ReportResponse(BaseModel):
    id: UUID
    reporter_id: UUID
    target_type: str
    target_id: UUID
    reason: str
    description: str | None
    status: str
    created_at: datetime
    resolved_at: datetime | None = None
    resolved_by_id: UUID | None = None

    class Config:
        from_attributes = True

class ReportUpdate(BaseModel):
    status: str  # 'resolved' or 'dismissed'

class ExportRequest(BaseModel):
    job_id: UUID | None = None
    project_id: UUID | None = None
    export_type: str  # 'all', 'shortlisted', 'selected'
    selected_applicant_ids: list[UUID] | None = None

class ProfileParseRequest(BaseModel):
    file_name: str
    content: str

class ParsedProfileResponse(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    title: str | None = None
    location: str | None = None
    about: str | None = None
    skills: list[str] = []
    experience: str | None = None
    education: str | None = None
    projects: list[str] = []
    certifications: list[str] = []
    github_profile: str | None = None
    linkedin_profile: str | None = None
    portfolio_link: str | None = None

class StandaloneResumeData(BaseModel):
    file_name: str
    content: str

class ScreenResumesRequest(BaseModel):
    resumes: list[StandaloneResumeData]
    job_description: str | None = None

class ScreenCandidateResponse(BaseModel):
    file_name: str
    candidate_name: str | None
    email: str | None
    phone: str | None
    title: str | None
    skills: list[str]
    experience_summary: str | None
    years_experience: int | None
    seniority: str | None
    education: list[str]
    projects: list[str]
    score: int
    summary: str | None
    recommendation: str | None = 'maybe'
    strengths: list[str]
    weaknesses: list[str]
    extracted_text: str | None = None

class ScreenResumesResponse(BaseModel):
    candidates: list[ScreenCandidateResponse]


class ResumeCreate(BaseModel):
    file_name: str
    content: str  # Base64 or plain text

class ResumeResponse(BaseModel):
    id: UUID
    user_id: UUID
    file_name: str
    file_url: Optional[str] = None
    version: int
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class ApplicantPortfolioResponse(BaseModel):
    id: UUID
    user_id: UUID
    version: int
    content: dict[str, Any]
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class CareerAgentActivityResponse(BaseModel):
    id: UUID
    job_id: Optional[UUID] = None
    action_type: str
    title: str
    details: Optional[dict] = None
    created_at: datetime
    
    class Config:
        orm_mode = True

# CareerDNA Semantic Components
class SkillNode(BaseModel):
    name: str
    proficiency: int
    years_experience: float
    verified: bool

class ExperienceTimeline(BaseModel):
    role_title: str
    organization_name: str
    duration_months: int
    impact_summary: str
    skills_used: List[str]

class CareerDNASchema(BaseModel):
    core_skills: List[SkillNode]
    experience_timeline: List[ExperienceTimeline]
    seniority: str
    primary_domain: str
    experience_summary: str
    
    class Config:
        orm_mode = True
