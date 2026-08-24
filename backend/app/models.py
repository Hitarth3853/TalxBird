from __future__ import annotations

import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, CheckConstraint, Column, DateTime, Date, ForeignKey, Float, Integer, String, Text, UniqueConstraint, JSON

utcnow_aware = lambda: datetime.now(timezone.utc)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import declarative_base, relationship
import enum

Base = declarative_base()

class Organization(Base):
    __tablename__ = 'organizations'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(Text, nullable=False)
    domain = Column(Text, nullable=False, unique=True)
    billing_email = Column(Text, nullable=True)
    stripe_customer_id = Column(Text, nullable=True)
    logo = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    industry = Column(Text, nullable=True)
    location = Column(Text, nullable=True)
    website = Column(Text, nullable=True)
    company_type = Column(Text, nullable=False, default='Startup')
    team_size = Column(Text, nullable=True)
    founders = Column(Text, nullable=True)
    funding_stage = Column(Text, nullable=True)
    verification_status = Column(String(30), nullable=False, default='COMMUNITY')
    trust_score = Column(Integer, nullable=False, default=50)
    hiring_health_score = Column(Integer, nullable=True, default=75)
    hiring_velocity_metrics = Column(JSON, nullable=True)
    profile_views = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    
    # Subscription and AI Wallet Policies
    subscription_plan = Column(String(50), nullable=False, default='basic')
    ai_wallet_policy = Column(String(50), nullable=False, default='SHARED_ORGANIZATION') # SHARED_ORGANIZATION, BRANCH_ALLOCATION, SHARED_WITH_BRANCH_TOPUP
    ai_purchase_authorization = Column(String(50), nullable=False, default='OWNER_ONLY') # OWNER_ONLY, BRANCH_ADMINS, FINANCE_MANAGERS

    # Public branding properties
    banner = Column(Text, nullable=True)
    mission = Column(Text, nullable=True)
    vision = Column(Text, nullable=True)
    culture = Column(Text, nullable=True)
    tech_stack = Column(Text, nullable=True)
    hiring_philosophy = Column(Text, nullable=True)
    work_environment = Column(Text, nullable=True)
    benefits = Column(Text, nullable=True)
    growth_opportunities = Column(Text, nullable=True)
    established_year = Column(Integer, nullable=True)
    show_symbol_publicly = Column(Boolean, nullable=False, default=True)

    @property
    def is_independent(self) -> bool:
        return self.company_type in ("Independent", "Personal Workspace")

    members = relationship('OrganizationMember', back_populates='organization', cascade='all, delete-orphan')
    branches = relationship('Branch', back_populates='organization', cascade='all, delete-orphan')
    departments = relationship('Department', back_populates='organization', cascade='all, delete-orphan')

class Branch(Base):
    __tablename__ = 'branches'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    name = Column(Text, nullable=False)
    location = Column(Text, nullable=False)
    timezone = Column(Text, nullable=True)

    organization = relationship('Organization', back_populates='branches')
    departments = relationship('Department', back_populates='branch', cascade='all, delete-orphan')
    members = relationship('OrganizationMember', back_populates='branch')

class Department(Base):
    __tablename__ = 'departments'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    branch_id = Column(UUID(as_uuid=True), ForeignKey('branches.id', ondelete='CASCADE'), nullable=True)
    name = Column(Text, nullable=False)
    budget_allocation = Column(Float, nullable=True)

    organization = relationship('Organization', back_populates='departments')
    branch = relationship('Branch', back_populates='departments')
    members = relationship('OrganizationMember', back_populates='department')
    teams = relationship('Team', back_populates='department')

class Team(Base):
    __tablename__ = 'teams'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='CASCADE'), nullable=False)
    name = Column(Text, nullable=False)

    organization = relationship('Organization')
    department = relationship('Department', back_populates='teams')
    members = relationship('OrganizationMember', back_populates='team')

class OrganizationMember(Base):
    __tablename__ = 'organization_members'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    branch_id = Column(UUID(as_uuid=True), ForeignKey('branches.id', ondelete='SET NULL'), nullable=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    team_id = Column(UUID(as_uuid=True), ForeignKey('teams.id', ondelete='SET NULL'), nullable=True)
    role_id = Column(Text, nullable=False)
    status = Column(String(50), nullable=False, default='ACTIVE') # ACTIVE, PENDING_INVITATION, SUSPENDED, DISABLED, ARCHIVED

    __table_args__ = (
        UniqueConstraint('organization_id', 'user_id', name='uq_org_user'),
    )

    organization = relationship('Organization', back_populates='members')
    user = relationship('User', back_populates='organization_memberships')
    branch = relationship('Branch', back_populates='members')
    department = relationship('Department', back_populates='members')
    team = relationship('Team', back_populates='members')

class OrganizationJoinRequest(Base):
    __tablename__ = 'organization_join_requests'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    
    status = Column(String(50), nullable=False, default='SUBMITTED') # DRAFT, SUBMITTED, PENDING_REVIEW, INFO_REQUIRED, APPROVED, REJECTED, CANCELLED, EXPIRED
    
    requested_role = Column(Text, nullable=True)
    requested_branch_id = Column(UUID(as_uuid=True), ForeignKey('branches.id', ondelete='SET NULL'), nullable=True)
    requested_department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    
    message = Column(Text, nullable=False)
    resume_url = Column(Text, nullable=True)
    linkedin_url = Column(Text, nullable=True)
    portfolio_url = Column(Text, nullable=True)
    current_job_title = Column(Text, nullable=True)
    current_employer = Column(Text, nullable=True)
    years_of_experience = Column(Integer, nullable=True)
    employee_id = Column(Text, nullable=True)
    work_location = Column(Text, nullable=True)
    
    confidence_score = Column(String(50), nullable=True) # VERY_HIGH, HIGH, MEDIUM, LOW, VERY_LOW
    confidence_signals = Column(JSON, nullable=True)
    review_notes = Column(Text, nullable=True)
    
    reviewed_by = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    organization = relationship('Organization')
    user = relationship('User', foreign_keys=[user_id])
    reviewer = relationship('User', foreign_keys=[reviewed_by])
    branch = relationship('Branch')
    department = relationship('Department')

class OrganizationInvitation(Base):
    __tablename__ = 'organization_invitations'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    branch_id = Column(UUID(as_uuid=True), ForeignKey('branches.id', ondelete='SET NULL'), nullable=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    team_id = Column(UUID(as_uuid=True), ForeignKey('teams.id', ondelete='SET NULL'), nullable=True)
    role_id = Column(Text, nullable=False)
    inviter_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    email = Column(String(255), nullable=False, index=True)
    status = Column(String(50), nullable=False, default='PENDING') # PENDING, ACCEPTED, DECLINED, EXPIRED, CANCELLED, REVOKED
    token = Column(String(255), nullable=False, unique=True, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    organization = relationship('Organization')
    branch = relationship('Branch')
    department = relationship('Department')
    team = relationship('Team')
    inviter = relationship('User')

class User(Base):
    __tablename__ = 'users'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(Text, nullable=False)
    email = Column(Text, nullable=False, unique=True)
    password = Column(Text, nullable=False)
    role = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    profile = Column(JSON, nullable=True)
    verification_status = Column(String, nullable=False, default='UNVERIFIED')
    
    preferred_workspace_branch_id = Column(UUID(as_uuid=True), ForeignKey('branches.id', ondelete='SET NULL'), nullable=True)
    preferred_workspace_department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    preferred_workspace_team_id = Column(UUID(as_uuid=True), ForeignKey('teams.id', ondelete='SET NULL'), nullable=True)

    jobs = relationship('Job', back_populates='recruiter', cascade='all, delete-orphan')
    applications = relationship('Application', back_populates='applicant', cascade='all, delete-orphan')
    notifications = relationship('Notification', back_populates='user', cascade='all, delete-orphan')
    payments = relationship('Payment', back_populates='user', cascade='all, delete-orphan')
    matches = relationship('Match', back_populates='applicant', cascade='all, delete-orphan')
    projects = relationship('Project', back_populates='recruiter', cascade='all, delete-orphan')
    organization_memberships = relationship('OrganizationMember', back_populates='user', cascade='all, delete-orphan')
    resumes = relationship('Resume', back_populates='user', cascade='all, delete-orphan')
    agent_activities = relationship('CareerAgentActivity', back_populates='user', cascade='all, delete-orphan')

class Resume(Base):
    __tablename__ = 'resumes'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    file_name = Column(Text, nullable=False)
    file_url = Column(Text, nullable=True)
    extracted_text = Column(Text, nullable=True)
    parsed_data = Column(JSON, nullable=True)
    embedding = Column(JSON, nullable=True)
    version = Column(Integer, nullable=False, default=1)
    is_active = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)

    user = relationship('User', back_populates='resumes')

class ApplicantPortfolio(Base):
    __tablename__ = 'applicant_portfolios'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    version = Column(Integer, nullable=False, default=1)
    content = Column(JSON, nullable=False)
    is_active = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    source_hash = Column(String(255), nullable=True)
    last_source_update = Column(DateTime(timezone=True), default=utcnow_aware)
    needs_refresh = Column(Boolean, nullable=False, default=False)

    user = relationship('User')

class ApplicantConnectedSource(Base):
    __tablename__ = 'applicant_connected_sources'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    provider_name = Column(String(50), nullable=False) # e.g. 'linkedin', 'github', 'portfolio'
    connected_status = Column(Boolean, nullable=False, default=False)
    details = Column(Text, nullable=True)
    last_sync = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    user = relationship('User')

class AIHiringSheet(Base):
    __tablename__ = 'ai_hiring_sheets'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    application_id = Column(UUID(as_uuid=True), ForeignKey('applications.id', ondelete='CASCADE'), nullable=False, unique=True)
    content = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)

    application = relationship('Application', backref='ai_hiring_sheet')

class CareerAgentActivity(Base):
    __tablename__ = 'career_agent_activities'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    job_id = Column(UUID(as_uuid=True), ForeignKey('jobs.id', ondelete='SET NULL'), nullable=True)
    action_type = Column(String(50), nullable=False)
    title = Column(Text, nullable=False)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)

    user = relationship('User', back_populates='agent_activities')
    job = relationship('Job')

class Job(Base):
    __tablename__ = 'jobs'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title = Column(Text, nullable=False)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    branch_id = Column(UUID(as_uuid=True), ForeignKey('branches.id', ondelete='SET NULL'), nullable=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    location = Column(Text, nullable=False)
    type = Column(Text, nullable=False)
    salary = Column(Text, nullable=False)
    description = Column(Text, nullable=False)
    requirements = Column(JSON, nullable=False)
    responsibilities = Column(JSON, nullable=False)
    benefits = Column(JSON, nullable=False)
    embedding = Column(JSON, nullable=True)
    intelligence = Column(JSON, nullable=True)
    posted_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    deadline = Column(DateTime(timezone=True), nullable=False)
    max_applicants = Column(Integer, nullable=True)
    status = Column(Text, nullable=False)
    engagement_state = Column(String(50), nullable=False, default='Actively Hiring')
    last_activity_at = Column(DateTime(timezone=True), nullable=True, default=datetime.utcnow)
    hiring_health_score = Column(Integer, nullable=True, default=75)
    hiring_velocity_metrics = Column(JSON, nullable=True)

    recruiter = relationship('User', back_populates='jobs')
    organization = relationship('Organization', lazy='selectin')
    branch = relationship('Branch', lazy='selectin')
    department = relationship('Department', lazy='selectin')
    applications = relationship('Application', back_populates='job', cascade='all, delete-orphan')
    matches = relationship('Match', back_populates='job', cascade='all, delete-orphan')
    activity_events = relationship('JobActivityEvent', back_populates='job', cascade='all, delete-orphan')

    __table_args__ = (
        CheckConstraint("status IN ('active','closed')", name='jobs_status_check'),
    )

class JobViewEvent(Base):
    __tablename__ = 'job_view_events'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(UUID(as_uuid=True), ForeignKey('jobs.id', ondelete='CASCADE'), nullable=False)
    source = Column(String(100), nullable=True)
    campaign = Column(String(100), nullable=True)
    visitor_hash = Column(String(64), nullable=True) # Hashed IP + User-Agent
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    job = relationship('Job')

class JobActivityEvent(Base):
    __tablename__ = 'job_activity_events'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(UUID(as_uuid=True), ForeignKey('jobs.id', ondelete='CASCADE'), nullable=False)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    action_type = Column(String(50), nullable=False)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    job = relationship('Job', back_populates='activity_events')
    recruiter = relationship('User')

class Application(Base):
    __tablename__ = 'applications'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(UUID(as_uuid=True), ForeignKey('jobs.id', ondelete='CASCADE'), nullable=False)
    applicant_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    status = Column(Text, nullable=False, default='applied')
    applied_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    cover_letter = Column(Text, nullable=True)
    resume = Column(JSON, nullable=True)  # Legacy support
    resume_version = Column(Integer, nullable=True)
    portfolio_version = Column(Integer, nullable=True)
    recruiter_notes = Column(Text, nullable=True)
    hiring_manager_notes = Column(Text, nullable=True)
    hired_at = Column(DateTime(timezone=True), nullable=True)
    source = Column(String(100), nullable=True)
    campaign = Column(String(100), nullable=True)

    job = relationship('Job', back_populates='applications')
    applicant = relationship('User', back_populates='applications')

    __table_args__ = (
        CheckConstraint(
            "status IN ('pending','applied','reviewed','shortlisted','interviewed','selected','rejected','hired')",
            name='applications_status_check'
        ),
    )

class Notification(Base):
    __tablename__ = 'notifications'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title = Column(Text, nullable=False)
    message = Column(Text, nullable=False)
    read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    type = Column(Text, nullable=False)

    user = relationship('User', back_populates='notifications')

    __table_args__ = (
        CheckConstraint("type IN ('application','job','system')", name='notifications_type_check'),
    )

class Match(Base):
    __tablename__ = 'matches'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    applicant_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    job_id = Column(UUID(as_uuid=True), ForeignKey('jobs.id', ondelete='CASCADE'), nullable=False)
    score = Column(Float, nullable=False)
    reason = Column(JSON, nullable=True)
    recommendation = Column(Text, nullable=False, default='maybe')
    decision_status = Column(Text, nullable=False, default='new')
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Recruiter Outcomes for model evolution
    recruiter_outcome = Column(Text, nullable=True) # e.g. 'rejected', 'interviewed', 'hired'
    is_interviewed = Column(Boolean, nullable=False, default=False)
    is_hired = Column(Boolean, nullable=False, default=False)

    applicant = relationship('User', back_populates='matches')
    job = relationship('Job', back_populates='matches')

    __table_args__ = (
        UniqueConstraint('applicant_id', 'job_id', name='unique_applicant_job_match'),
        CheckConstraint("recommendation IN ('strong_match','good_match','maybe','reject')", name='matches_recommendation_check'),
        CheckConstraint("decision_status IN ('new','shortlisted','rejected','hold')", name='matches_decision_status_check'),
    )

class ProcessingJob(Base):
    __tablename__ = 'processing_jobs'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    job_id = Column(UUID(as_uuid=True), ForeignKey('jobs.id', ondelete='CASCADE'), nullable=False)
    type = Column(Text, nullable=False, default='bulk_resume_matching')
    celery_task_id = Column(Text, nullable=True)
    status = Column(Text, nullable=False, default='queued')
    total = Column(Integer, nullable=False, default=0)
    processed = Column(Integer, nullable=False, default=0)
    matched = Column(Integer, nullable=False, default=0)
    failed = Column(Integer, nullable=False, default=0)
    error = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    # Recruiter Agent & Advanced tracking columns
    progress_percentage = Column(Integer, nullable=False, default=0)
    estimated_completion_time = Column(DateTime(timezone=True), nullable=True)
    retry_count = Column(Integer, nullable=False, default=0)
    execution_duration = Column(Float, nullable=True)
    ai_token_usage = Column(JSON, nullable=True)
    results = Column(JSON, nullable=True)
    queue_wait_time = Column(Float, nullable=True)
    ai_latency = Column(Float, nullable=True)
    success_rate = Column(Float, nullable=True)
    retry_statistics = Column(JSON, nullable=True)
    failure_reasons = Column(JSON, nullable=True)

    __table_args__ = (
        CheckConstraint("type IN ('bulk_resume_matching', 'recruiter_agent')", name='processing_jobs_type_check'),
        CheckConstraint("status IN ('queued','processing','running','completed','failed','cancelled')", name='processing_jobs_status_check'),
    )

class Payment(Base):
    __tablename__ = 'payments'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    invoice_id = Column(UUID(as_uuid=True), ForeignKey('invoices.id', ondelete='SET NULL'), nullable=True) # Phase 5 link
    plan = Column(Text, nullable=False)
    amount = Column(Text, nullable=False)
    currency = Column(Text, nullable=False, default='usd')
    status = Column(Text, nullable=False, default='pending')
    stripe_session_id = Column(Text, nullable=True, unique=True)
    stripe_payment_intent_id = Column(Text, nullable=True, unique=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship('User', back_populates='payments')
    invoice = relationship('Invoice', back_populates='payments')


class Project(Base):
    __tablename__ = 'projects'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    title = Column(Text, nullable=False)
    description = Column(Text, nullable=False)
    budget = Column(Float, nullable=False)
    duration_days = Column(Integer, nullable=False, default=5)
    visibility_mode = Column(String(30), nullable=False, default='invite_only')
    status = Column(String(20), nullable=False, default='ACTIVE')
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    target_requirements = Column(JSON, nullable=True)
    
    organization = relationship('Organization')
    recruiter = relationship('User', back_populates='projects')
    invites = relationship('ProjectInvite', back_populates='project', cascade='all, delete-orphan')
    interests = relationship('ProjectInterest', back_populates='project', cascade='all, delete-orphan')
    reviews = relationship('ProjectReview', back_populates='project', cascade='all, delete-orphan')


class ProjectInvite(Base):
    __tablename__ = 'project_invites'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    wave_number = Column(Integer, nullable=False, default=1)
    skills_score = Column(Float, nullable=False)
    experience_score = Column(Float, nullable=False)
    education_score = Column(Float, nullable=False)
    availability_score = Column(Float, nullable=False)
    semantic_score = Column(Float, nullable=False)
    overall_match_score = Column(Float, nullable=False)
    status = Column(String(30), nullable=False, default='INVITED')
    is_active = Column(Boolean, nullable=False, default=True)
    invite_sent_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    viewed_at = Column(DateTime(timezone=True), nullable=True)
    interest_submitted_at = Column(DateTime(timezone=True), nullable=True)
    hired_at = Column(DateTime(timezone=True), nullable=True)

    project = relationship('Project', back_populates='invites')
    candidate = relationship('User')


class ProjectInterest(Base):
    __tablename__ = 'project_interests'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    availability = Column(DateTime(timezone=True), nullable=True)
    hours_per_day = Column(Integer, nullable=False)
    start_date = Column(DateTime(timezone=True), nullable=False)
    pitch = Column(Text, nullable=False)
    supporting_links = Column(JSON, nullable=True)
    status = Column(String(20), nullable=False, default='PENDING')
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    project = relationship('Project', back_populates='interests')
    candidate = relationship('User')


class ProjectReview(Base):
    __tablename__ = 'project_reviews'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id = Column(UUID(as_uuid=True), ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)
    reviewer_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    reviewee_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    rating = Column(Integer, nullable=False)
    feedback = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    project = relationship('Project', back_populates='reviews')
    reviewer = relationship('User', foreign_keys=[reviewer_id])
    reviewee = relationship('User', foreign_keys=[reviewee_id])


class OrganizationFollow(Base):
    __tablename__ = 'organization_follows'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    notify_jobs = Column(Boolean, nullable=False, default=True)
    notify_projects = Column(Boolean, nullable=False, default=True)
    notify_internships = Column(Boolean, nullable=False, default=True)
    notify_updates = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint('candidate_id', 'organization_id', name='unique_candidate_organization_follow'),
    )


class OrganizationReview(Base):
    __tablename__ = 'organization_reviews'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    reviewer_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    rating = Column(Integer, nullable=False)
    professionalism = Column(Integer, nullable=False)
    communication = Column(Integer, nullable=False)
    hiring_experience = Column(Integer, nullable=False)
    payment_reliability = Column(Integer, nullable=False)
    project_clarity = Column(Integer, nullable=False)
    feedback = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    organization = relationship('Organization')
    reviewer = relationship('User')


class VerificationRequest(Base):
    __tablename__ = 'verification_requests'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    requester_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    target_status = Column(String(30), nullable=False)
    supporting_docs = Column(Text, nullable=True)
    status = Column(String(30), nullable=False, default='SUBMITTED') # SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, ADDITIONAL_INFO_REQUIRED
    reviewer_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    review_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    organization = relationship('Organization')
    requester = relationship('User', foreign_keys=[requester_id])
    reviewer = relationship('User', foreign_keys=[reviewer_id])


class TalentPool(Base):
    __tablename__ = 'talent_pools'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    skills = Column(JSON, nullable=True)
    interest_notes = Column(Text, nullable=True)
    joined_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    organization = relationship('Organization')
    candidate = relationship('User')

    __table_args__ = (
        UniqueConstraint('candidate_id', 'organization_id', name='unique_candidate_organization_talent_pool'),
    )


class OTPVerification(Base):
    __tablename__ = 'otp_verifications'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=True)
    identifier = Column(Text, nullable=False)
    otp_hash = Column(Text, nullable=False)
    channel = Column(String(20), nullable=False)  # 'email', 'sms', 'whatsapp'
    is_verified = Column(Boolean, nullable=False, default=False)
    failed_attempts = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    expires_at = Column(DateTime(timezone=True), nullable=False)

    user = relationship('User')


class PasswordRecoveryAuditLog(Base):
    __tablename__ = 'password_recovery_audit_logs'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    identifier = Column(Text, nullable=False)
    ip_address = Column(Text, nullable=False)
    action = Column(Text, nullable=False)  # 'otp_send', 'otp_verify', 'password_reset'
    channel = Column(String(20), nullable=True)
    status = Column(String(20), nullable=False)  # 'success', 'failure'
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware)

    user = relationship('User')


class ChatMessage(Base):
    __tablename__ = 'chat_messages'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    room = Column(Text, nullable=False)
    sender_name = Column(Text, nullable=False)
    message = Column(Text, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware)


class Report(Base):
    __tablename__ = 'reports'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reporter_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    target_type = Column(String(30), nullable=False)  # 'company', 'job', 'user'
    target_id = Column(UUID(as_uuid=True), nullable=False)
    reason = Column(String(50), nullable=False)  # 'spam', 'fraud', 'harassment', 'inappropriate', 'other'
    description = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default='pending')  # 'pending', 'resolved', 'dismissed'
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    resolved_by_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)

    reporter = relationship('User', foreign_keys=[reporter_id])
    resolved_by = relationship('User', foreign_keys=[resolved_by_id])

class OrganizationIntelligence(Base):
    __tablename__ = 'organization_intelligence'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False, unique=True)
    summary = Column(Text, nullable=True)
    products = Column(JSON, nullable=True)
    engineering_domains = Column(JSON, nullable=True)
    hiring_focus = Column(JSON, nullable=True)
    growth_stage = Column(String(50), nullable=True)
    work_model = Column(String(50), nullable=True)
    culture_summary = Column(Text, nullable=True)
    ideal_candidate_profile = Column(JSON, nullable=True)
    recent_significant_changes = Column(JSON, nullable=True)
    ai_generated_insights = Column(JSON, nullable=True)
    embeddings = Column(JSON, nullable=True)
    confidence_score = Column(Float, nullable=False, default=0.0)
    last_analysis_timestamp = Column(DateTime(timezone=True), default=utcnow_aware)
    next_recommended_review = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)
    source_hash = Column(String(255), nullable=True)
    version = Column(Integer, nullable=False, default=1)

    organization = relationship('Organization')

class OrganizationIntelligenceHistory(Base):
    __tablename__ = 'organization_intelligence_history'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    detected_changes = Column(JSON, nullable=False)
    previous_intelligence = Column(JSON, nullable=True)
    new_intelligence = Column(JSON, nullable=False)
    reasoning = Column(Text, nullable=True)
    signals_used = Column(JSON, nullable=True)
    confidence_score = Column(Float, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware)

    organization = relationship('Organization')

class EventQueue(Base):
    __tablename__ = 'event_queue'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event_type = Column(String(100), nullable=False) # e.g., 'company_update', 'job_post'
    priority = Column(String(20), nullable=False, default='Medium') # Critical, High, Medium, Low
    payload = Column(JSON, nullable=False)
    status = Column(String(20), nullable=False, default='Pending') # Pending, Processing, Completed, Failed
    retries = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

class AgentLifecycleState(Base):
    __tablename__ = 'agent_lifecycle_states'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    target_id = Column(UUID(as_uuid=True), nullable=False) # Could be user_id, company_id, etc.
    target_type = Column(String(50), nullable=False) # 'user', 'company', 'system'
    agent_type = Column(String(100), nullable=False) # e.g., 'ApplicantCareerAgent', 'CompanyIntelligenceAgent'
    current_state = Column(String(50), nullable=False, default='Sleeping')
    last_wake_time = Column(DateTime(timezone=True), nullable=True)
    last_sleep_time = Column(DateTime(timezone=True), nullable=True)
    last_processed_event_id = Column(UUID(as_uuid=True), ForeignKey('event_queue.id', ondelete='SET NULL'), nullable=True)
    config = Column(JSON, nullable=False, default={}) # thresholds, notification prefs, auto-apply permissions
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)
    
    __table_args__ = (UniqueConstraint('target_id', 'agent_type', name='uix_target_agent'),)
    last_processed_event = relationship('EventQueue')

class AgentEventLog(Base):
    __tablename__ = 'agent_event_logs'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    state_id = Column(UUID(as_uuid=True), ForeignKey('agent_lifecycle_states.id', ondelete='CASCADE'), nullable=False)
    event_id = Column(UUID(as_uuid=True), ForeignKey('event_queue.id', ondelete='SET NULL'), nullable=True)
    event_type = Column(String(100), nullable=False)
    trigger_source = Column(String(100), nullable=False)
    confidence_score = Column(Float, nullable=True)
    previous_state = Column(String(50), nullable=False)
    new_state = Column(String(50), nullable=False)
    execution_duration_ms = Column(Integer, nullable=True)
    actions_performed = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)

    state_record = relationship('AgentLifecycleState')
    event = relationship('EventQueue')

class AITokenBudget(Base):
    __tablename__ = 'ai_token_budgets'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    target_id = Column(UUID(as_uuid=True), nullable=False, unique=True)
    target_type = Column(String(50), nullable=False, default='user')
    tier = Column(String(50), nullable=False, default='Free')
    
    daily_executions = Column(Integer, default=0)
    monthly_tokens_used = Column(Integer, default=0)
    monthly_limit = Column(Integer, default=100000)
    
    resume_optimizations_count = Column(Integer, default=0)
    cover_letters_generated_count = Column(Integer, default=0)
    applications_prepared_count = Column(Integer, default=0)
    successful_applications_count = Column(Integer, default=0)
    
    cost_estimate = Column(Float, default=0.0)
    reset_date = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

class ApplicantMemory(Base):
    __tablename__ = 'applicant_memory'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    resume_embeddings = Column(JSON, nullable=True)
    verified_skills = Column(JSON, nullable=True)
    experience_summary = Column(Text, nullable=True)
    projects_summary = Column(Text, nullable=True)
    preferences = Column(JSON, nullable=True) # industries, companies, locations, salary
    career_goals = Column(Text, nullable=True)
    ai_generated_summary = Column(Text, nullable=True)
    previous_reasoning_results = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    user = relationship('User')

class ApplicantMemoryChunk(Base):
    __tablename__ = 'applicant_memory_chunks'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    memory_id = Column(UUID(as_uuid=True), ForeignKey('applicant_memory.id', ondelete='CASCADE'), nullable=False)
    chunk_type = Column(String(50), nullable=False) # e.g., 'skill', 'experience', 'education'
    content = Column(Text, nullable=False)
    embedding = Column(JSON, nullable=True) # Array of floats (simulated vector)
    source_hash = Column(String(255), nullable=True)
    
    # Phase 3.5 Metadata Enhancements
    version = Column(Integer, nullable=False, default=1)
    confidence_score = Column(Float, nullable=True)
    verification_status = Column(String(50), nullable=True, default='unverified')
    evidence_references = Column(JSON, nullable=True)
    importance_score = Column(Float, nullable=True)
    source_provenance = Column(String(255), nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)

    memory = relationship('ApplicantMemory')



class ApplicantSkillNode(Base):
    __tablename__ = 'applicant_skill_nodes'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    skill_name = Column(String(100), nullable=False)
    domain = Column(String(100), nullable=True)
    proficiency = Column(Integer, nullable=True)
    years_experience = Column(Float, nullable=True)
    
    # Metadata and Graph properties
    confidence_score = Column(Float, nullable=True)
    verification_status = Column(String(50), nullable=True, default='unverified')
    relationships = Column(JSON, nullable=True) # Graph linking to other nodes
    evidence_references = Column(JSON, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    user = relationship('User')

class ApplicantTimelineEvent(Base):
    __tablename__ = 'applicant_timeline_events'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    event_type = Column(String(50), nullable=False) # e.g., 'job', 'education', 'project', 'certification'
    
    start_date = Column(DateTime(timezone=True), nullable=True)
    end_date = Column(DateTime(timezone=True), nullable=True)
    title = Column(String(255), nullable=False)
    organization = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    
    skills_used = Column(JSON, nullable=True) # array of skill_names
    evidence_references = Column(JSON, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    user = relationship('User')

class SavedJob(Base):
    __tablename__ = 'saved_jobs'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    job_id = Column(UUID(as_uuid=True), ForeignKey('jobs.id', ondelete='CASCADE'), nullable=False)
    status = Column(String(50), nullable=False, default='Watching') # Watching, Archived, Applied, Closed, Expired, Removed by User
    baseline_snapshot = Column(JSON, nullable=False)
    current_match_score = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    user = relationship('User')
    job = relationship('Job')

class SavedJobEvent(Base):
    __tablename__ = 'saved_job_events'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    saved_job_id = Column(UUID(as_uuid=True), ForeignKey('saved_jobs.id', ondelete='CASCADE'), nullable=False)
    event_type = Column(String(100), nullable=False)
    previous_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    trigger_source = Column(String(50), nullable=False) # recruiter, system, ai
    ai_explanation = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)

    saved_job = relationship('SavedJob', backref='events')

class SavedOrganization(Base):
    __tablename__ = 'saved_organizations'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    status = Column(String(50), nullable=False, default='Watching') # Watching, Archived, Closed, Removed by User
    baseline_snapshot = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    user = relationship('User')
    organization = relationship('Organization')

class SavedOrganizationEvent(Base):
    __tablename__ = 'saved_organization_events'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    saved_organization_id = Column(UUID(as_uuid=True), ForeignKey('saved_organizations.id', ondelete='CASCADE'), nullable=False)
    event_type = Column(String(100), nullable=False)
    previous_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    trigger_source = Column(String(50), nullable=False) # recruiter, system, ai
    ai_explanation = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)

    saved_organization = relationship('SavedOrganization', backref='events')

# ---------------------------------------------------------
# AI Budget Engine & Subscription Management Models
# ---------------------------------------------------------

# ---------------------------------------------------------
# Phase 5: Subscription Management & Billing Framework
# ---------------------------------------------------------

class UserSubscription(Base):
    """
    Central state machine for a user's subscription lifecycle.
    States: TRIAL -> ACTIVE -> PAST_DUE -> GRACE_PERIOD -> SUSPENDED -> CANCELLED -> EXPIRED
    """
    __tablename__ = 'user_subscriptions'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, unique=True)
    
    # Phase 7 Prep: Enterprise seat licensing
    organization_id = Column(UUID(as_uuid=True), nullable=True, index=True)
    seats_allocated = Column(Integer, nullable=False, default=1)

    plan_id = Column(String(50), nullable=False) # e.g. 'basic', 'pro', 'enterprise'
    status = Column(String(30), nullable=False, default='TRIAL') 
    
    # Billing Periods
    current_period_start = Column(DateTime(timezone=True), nullable=True)
    current_period_end = Column(DateTime(timezone=True), nullable=True)
    trial_start = Column(DateTime(timezone=True), nullable=True)
    trial_end = Column(DateTime(timezone=True), nullable=True)
    cancel_at_period_end = Column(Boolean, nullable=False, default=False)
    canceled_at = Column(DateTime(timezone=True), nullable=True)
    
    # External Provider Links
    provider = Column(String(50), nullable=False, default='mock') # 'stripe', 'mock'
    provider_subscription_id = Column(String(100), nullable=True, unique=True)
    provider_customer_id = Column(String(100), nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    user = relationship('User')
    history = relationship('SubscriptionHistory', back_populates='subscription', cascade='all, delete-orphan')


class SubscriptionHistory(Base):
    """
    Immutable audit log of all subscription state transitions.
    """
    __tablename__ = 'subscription_history'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    subscription_id = Column(UUID(as_uuid=True), ForeignKey('user_subscriptions.id', ondelete='CASCADE'), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    
    event_type = Column(String(50), nullable=False) # 'created', 'renewed', 'upgraded', 'canceled', 'suspended', 'trial_ended'
    previous_plan_id = Column(String(50), nullable=True)
    new_plan_id = Column(String(50), nullable=False)
    previous_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=False)
    
    notes = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware, index=True)

    subscription = relationship('UserSubscription', back_populates='history')


class Invoice(Base):
    """
    Billing receipts and payment reconciliation.
    """
    __tablename__ = 'invoices'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    provider_invoice_id = Column(String(100), nullable=True, unique=True)
    
    amount_due = Column(Float, nullable=False)
    amount_paid = Column(Float, nullable=False)
    currency = Column(String(10), nullable=False, default='usd')
    
    status = Column(String(30), nullable=False) # 'draft', 'open', 'paid', 'uncollectible', 'void'
    hosted_invoice_url = Column(Text, nullable=True)
    pdf_url = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    paid_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship('User')
    payments = relationship('Payment', back_populates='invoice')


class WebhookEvent(Base):
    """
    Idempotency lock for webhook processing. Guarantees each external event is processed exactly once.
    """
    __tablename__ = 'webhook_events'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    provider = Column(String(50), nullable=False) # 'stripe'
    provider_event_id = Column(String(100), nullable=False, unique=True, index=True)
    event_type = Column(String(100), nullable=False)
    
    status = Column(String(30), nullable=False, default='PENDING') # 'PENDING', 'PROCESSED', 'FAILED', 'IGNORED'
    error_message = Column(Text, nullable=True)
    
    payload = Column(JSON, nullable=False)
    
    received_at = Column(DateTime(timezone=True), default=utcnow_aware)
    processed_at = Column(DateTime(timezone=True), nullable=True)

class AIWallet(Base):
    """
    Central AI Credit Wallet for every user and (future) organization.

    Balance fields
    --------------
    balance_credits     : Purchased + granted credits (gross balance).
    reserved_credits    : Credits locked by in-flight reservations (not yet settled).
    grace_credits       : Temporary overdraft credits tracked separately from purchased credits.
    promotional_credits : Non-purchasable credits from campaigns / platform grants.
    lifetime_consumed   : Immutable running total for BI / Phase 8 analytics.

    available_credits (computed) = balance_credits - reserved_credits

    Concurrency
    -----------
    version column is used for optimistic locking (SQLAlchemy with_for_update / version_id_col).
    All wallet mutations must reload the row inside an atomic transaction and compare versions.

    Wallet States
    -------------
    ACTIVE             : Normal operation.
    GRACE              : Balance is 0 but grace overdraft is active.
    SUSPENDED          : Wallet frozen (admin action or payment failure).
    RESTRICTED         : Limited feature access (policy violation).
    PENDING_REFRESH    : Billing cycle refresh is queued.
    ENTERPRISE_MANAGED : Credits controlled by organization wallet.
    PROMOTIONAL        : Special promotional allocation active.
    """
    __tablename__ = 'ai_wallets'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=True, unique=True)
    organization_id = Column(UUID(as_uuid=True), nullable=True, index=True)
    branch_id = Column(UUID(as_uuid=True), ForeignKey('branches.id', ondelete='CASCADE'), nullable=True, index=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='CASCADE'), nullable=True, index=True)
    wallet_type = Column(String(50), nullable=False, default='USER') # USER, DEPARTMENT, ORGANIZATION, BRANCH

    # Credit balance components
    balance_credits      = Column(Float, nullable=False, default=0.0)   # Gross balance
    reserved_credits     = Column(Float, nullable=False, default=0.0)   # Locked by in-flight reservations
    grace_credits        = Column(Float, nullable=False, default=0.0)   # Temporary overdraft
    promotional_credits  = Column(Float, nullable=False, default=0.0)   # Campaign / grant credits
    lifetime_consumed    = Column(Float, nullable=False, default=0.0)   # Immutable BI total

    # Historical totals (Phase 1 compat fields preserved)
    total_purchased  = Column(Float, nullable=False, default=0.0)
    total_consumed   = Column(Float, nullable=False, default=0.0)  # Alias for lifetime_consumed (compat)

    # Wallet state
    wallet_state = Column(String(30), nullable=False, default='ACTIVE', index=True)
    # ACTIVE | GRACE | SUSPENDED | RESTRICTED | PENDING_REFRESH | ENTERPRISE_MANAGED | PROMOTIONAL

    # Optimistic locking — increment on every balance mutation
    version = Column(Integer, nullable=False, default=0)

    # Quota refresh tracking
    last_refresh_at = Column(DateTime(timezone=True), nullable=True)
    next_refresh_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    user = relationship('User')
    transactions = relationship('LedgerTransaction', back_populates='wallet', cascade='all, delete-orphan')
    quota_records = relationship('FeatureQuotaRecord', back_populates='wallet', cascade='all, delete-orphan')

class LedgerTransaction(Base):
    """
    Immutable ledger of every AI credit movement.

    transaction_type values
    -----------------------
    Phase 1 (Shadow Accounting):
      shadow_usage       : User-attributed AI call; observed, not enforced.
      system_overhead    : Background / platform-attributed AI call.

    Phase 4 (Enforcement):
      RESERVE            : Credits locked before LLM execution begins.
      SETTLE             : Final deduction after successful execution (closes RESERVE).
      REFUND             : Reservation reversal on failure / cache-hit / cancellation.
      PURCHASE           : User buys a credit pack.
      PROMOTIONAL_GRANT  : Platform / campaign credit grant.
      GRACE_USAGE        : Overdraft under grace policy.
      GRACE_RECOVERY     : Grace overdraft repaid.
      QUOTA_REFRESH_GRANT: Credits added at billing-cycle refresh.
      ENTERPRISE_ALLOCATION: Org-level credit assignment (Phase 7).
      ADMIN_ADJUSTMENT   : Manual administrative change.
      SYSTEM_OVERHEAD    : Background / platform-attributed cost.
      CACHE_SAVING       : Credit saved because a cache-hit avoided an LLM call (informational).
      EXPIRED_RESERVATION: Auto-refund of an abandoned in-flight reservation.

    reservation_state values (for RESERVE-type rows)
    -------------------------------------------------
    PENDING   : Reservation created; execution not yet started.
    ACTIVE    : Execution in progress.
    SETTLED   : Closed by a matching SETTLE transaction.
    REFUNDED  : Reversed by a REFUND or EXPIRED_RESERVATION transaction.
    EXPIRED   : Timed out and auto-refunded.
    """
    __tablename__ = 'ledger_transactions'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    wallet_id   = Column(UUID(as_uuid=True), ForeignKey('ai_wallets.id', ondelete='CASCADE'), nullable=True, index=True)
    user_id     = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    transaction_type = Column(String(50), nullable=False, index=True)
    amount      = Column(Float, nullable=False)   # negative = deduction; positive = addition
    feature_name = Column(String(100), nullable=False)

    # ── End-to-end transaction linking ──────────────────────────────────────
    # Enables full auditability: Contract → Reservation → Settlement / Refund
    contract_id     = Column(UUID(as_uuid=True), nullable=True, index=True)   # ExecutionContract.id
    reservation_id  = Column(UUID(as_uuid=True), nullable=True, index=True)   # Links SETTLE/REFUND back to RESERVE
    settlement_id   = Column(UUID(as_uuid=True), nullable=True, index=True)   # UUID of the SETTLE tx (on REFUND rows)

    # ── Reservation lifecycle (on RESERVE-type rows) ─────────────────────────
    reservation_state = Column(String(20), nullable=True)   # PENDING|ACTIVE|SETTLED|REFUNDED|EXPIRED
    expires_at        = Column(DateTime(timezone=True), nullable=True)  # Reservation expiry time

    # ── Actual execution values (populated post-inference) ──────────────────
    provider      = Column(String(50), nullable=True)
    model         = Column(String(100), nullable=True)
    input_tokens  = Column(Integer, nullable=False, default=0)
    output_tokens = Column(Integer, nullable=False, default=0)
    cost_usd      = Column(Float, nullable=False, default=0.0)

    # ── Pre-execution estimation values (for forecasting accuracy tracking) ─
    estimated_provider = Column(String(50), nullable=True)
    estimated_model    = Column(String(100), nullable=True)
    estimated_tokens   = Column(Integer, nullable=True)
    estimated_cost     = Column(Float, nullable=True)

    context_id = Column(String(255), nullable=True)  # Optional: job_id, application_id, etc.
    notes      = Column(Text, nullable=True)          # Human-readable reason for REFUND / ADJUSTMENT
    timestamp  = Column(DateTime(timezone=True), default=utcnow_aware, index=True)

    wallet = relationship('AIWallet', back_populates='transactions')
    user   = relationship('User')


# ---------------------------------------------------------
# AI Budget Engine Phase 4 — Feature Quota Records
# ---------------------------------------------------------

class FeatureQuotaRecord(Base):
    """
    Per-feature-per-user quota tracking.
    Replaces the hardcoded columns on the old FeatureQuota table with an
    extensible row-per-feature design.

    quota_type values
    -----------------
    ROLLING_30D    : 30-day rolling window (resets lazily on activity).
    ROLLING_7D     : 7-day rolling window.
    BILLING_CYCLE  : Resets at the start of each billing period.
    MONTHLY        : First-of-month reset.
    WEEKLY         : Monday reset.
    ANNUAL         : Annual reset.
    ONE_TIME       : Never refreshes.
    UNLIMITED      : No limit enforced.
    ENTERPRISE     : Custom enterprise policy (refresh_policy JSON defines behaviour).
    """
    __tablename__ = 'feature_quota_records'
    __table_args__ = (UniqueConstraint('wallet_id', 'feature_name', name='uq_wallet_feature'),)

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    wallet_id    = Column(UUID(as_uuid=True), ForeignKey('ai_wallets.id', ondelete='CASCADE'), nullable=False, index=True)
    user_id      = Column(UUID(as_uuid=True), ForeignKey('users.id',  ondelete='CASCADE'), nullable=False, index=True)
    feature_name = Column(String(100), nullable=False, index=True)

    # Quota definition (values are PLACEHOLDER until Phase 8)
    quota_type   = Column(String(30),  nullable=False, default='BILLING_CYCLE')
    quota_limit  = Column(Float,       nullable=True)   # NULL = UNLIMITED
    quota_used   = Column(Float,       nullable=False, default=0.0)
    refresh_policy = Column(JSON,      nullable=True)   # PLACEHOLDER configurable refresh rules

    # Current window
    window_start = Column(DateTime(timezone=True), nullable=True)
    window_end   = Column(DateTime(timezone=True), nullable=True)

    # Grace & overrides
    grace_used          = Column(Float, nullable=False, default=0.0)
    enterprise_override = Column(Boolean, nullable=False, default=False)

    # Timestamps
    last_refresh_at = Column(DateTime(timezone=True), nullable=True)
    next_refresh_at = Column(DateTime(timezone=True), nullable=True)
    created_at      = Column(DateTime(timezone=True), default=utcnow_aware)
    updated_at      = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware)

    wallet = relationship('AIWallet', back_populates='quota_records')
    user   = relationship('User')


class QuotaRefreshLog(Base):
    """
    Immutable audit record of every quota refresh event.
    Supports both scheduled (billing cycle) and lazy (on-activity) refreshes.
    """
    __tablename__ = 'quota_refresh_logs'

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    quota_record_id = Column(UUID(as_uuid=True), ForeignKey('feature_quota_records.id', ondelete='CASCADE'), nullable=False, index=True)
    user_id         = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    feature_name    = Column(String(100), nullable=False)
    refresh_trigger = Column(String(50), nullable=False)   # SCHEDULED | LAZY | MANUAL | PROMOTIONAL
    quota_before    = Column(Float, nullable=False)
    quota_after     = Column(Float, nullable=False)
    window_start    = Column(DateTime(timezone=True), nullable=True)
    window_end      = Column(DateTime(timezone=True), nullable=True)
    notes           = Column(Text, nullable=True)
    timestamp       = Column(DateTime(timezone=True), default=utcnow_aware, index=True)

    quota_record = relationship('FeatureQuotaRecord')

# ---------------------------------------------------------
# AI Knowledge Graph & Context Optimization Models
# ---------------------------------------------------------

class CareerDNA(Base):
    __tablename__ = 'career_dna'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    version = Column(Integer, nullable=False, default=1)
    content_hash = Column(String(255), nullable=False, unique=True)
    semantic_components = Column(JSON, nullable=False) # e.g. core_skills, normalized_experience
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    is_active = Column(Boolean, nullable=False, default=True)

    user = relationship('User')

class JobDNA(Base):
    __tablename__ = 'job_dna'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(UUID(as_uuid=True), ForeignKey('jobs.id', ondelete='CASCADE'), nullable=False)
    version = Column(Integer, nullable=False, default=1)
    content_hash = Column(String(255), nullable=False, unique=True)
    semantic_components = Column(JSON, nullable=False) # e.g. required_skills, culture_fit
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)
    is_active = Column(Boolean, nullable=False, default=True)

    job = relationship('Job')

class SharedAIArtifact(Base):
    __tablename__ = 'shared_ai_artifacts'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    artifact_type = Column(String(100), nullable=False) # e.g., 'interview_summary', 'hiring_sheet', 'career_dna'
    target_id = Column(UUID(as_uuid=True), nullable=False) # e.g., job_id, application_id, user_id
    content_hash = Column(String(255), nullable=False, unique=True)
    payload = Column(JSON, nullable=False)
    
    # Provenance
    source_model = Column(String(100), nullable=True)
    generation_timestamp = Column(DateTime(timezone=True), default=utcnow_aware)
    prompt_hash = Column(String(255), nullable=True)
    evidence_references = Column(JSON, nullable=True) # URIs to original resume, portfolio, etc.
    
    # Quality Metrics
    quality_score = Column(Float, nullable=True)
    confidence_level = Column(Float, nullable=True)

class AIKnowledgeDependency(Base):
    __tablename__ = 'ai_knowledge_dependencies'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    parent_artifact_id = Column(UUID(as_uuid=True), ForeignKey('shared_ai_artifacts.id', ondelete='CASCADE'), nullable=False)
    child_artifact_id = Column(UUID(as_uuid=True), ForeignKey('shared_ai_artifacts.id', ondelete='CASCADE'), nullable=False)
    dependency_type = Column(String(50), nullable=False) # 'derived_from', 'composed_of'
    created_at = Column(DateTime(timezone=True), default=utcnow_aware)

    parent_artifact = relationship('SharedAIArtifact', foreign_keys=[parent_artifact_id])
    child_artifact = relationship('SharedAIArtifact', foreign_keys=[child_artifact_id])


# ---------------------------------------------------------
# AI Budget Engine Phase 2 — Execution Contracts
# ---------------------------------------------------------

class ExecutionContract(Base):
    """
    Immutable record of every budget evaluation made by the AI Budget Engine.
    Generated BEFORE every LLM call. Patched with actuals AFTER execution.

    Decision codes:
      APPROVED              – request proceeds as-is on preferred model
      COMPRESS_CONTEXT      – context pruned to fit budget; proceeds
      DOWNGRADE_MODEL       – switched to fallback model to fit budget; proceeds
      USE_CACHE             – served from Shared Knowledge Layer; no LLM call
      USE_FALLBACK          – deterministic fallback engine used; no LLM call
      ALLOW_GRACE           – over budget but within grace allowance; proceeds
      WOULD_REJECT_QUOTA    – shadow mode: would reject but allowed through
      WOULD_REJECT_WALLET   – shadow mode: would reject but allowed through
      REJECT_QUOTA          – hard reject: feature quota exhausted
      REJECT_WALLET         – hard reject: AI wallet balance insufficient
      REJECT_SUBSCRIPTION   – hard reject: subscription tier too low
      REJECT_CONTEXT        – hard reject: context exceeds all safe limits
      REJECT_RESOURCE_PROFILE – hard reject: agent has no valid resource profile
    """
    __tablename__ = 'execution_contracts'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    request_id = Column(UUID(as_uuid=True), nullable=False, default=uuid.uuid4, index=True)

    # Identity
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True, index=True)
    organization_id = Column(UUID(as_uuid=True), nullable=True)
    agent_name = Column(String(100), nullable=False, index=True)
    feature_name = Column(String(100), nullable=False)

    # Model selection (post-waterfall)
    provider = Column(String(50), nullable=True)   # Null when PLACEHOLDER status in profile
    model = Column(String(100), nullable=True)     # Null when PLACEHOLDER status in profile
    resource_profile_version = Column(String(50), nullable=False, default='PLACEHOLDER')

    # Pre-execution estimates
    estimated_input_tokens = Column(Integer, nullable=True)
    estimated_output_tokens = Column(Integer, nullable=True)
    estimated_total_tokens = Column(Integer, nullable=True)
    estimated_cost_usd = Column(Float, nullable=True)

    # Post-execution actuals (populated by BudgetEngine.finalize_contract)
    actual_input_tokens = Column(Integer, nullable=True)
    actual_output_tokens = Column(Integer, nullable=True)
    actual_cost_usd = Column(Float, nullable=True)
    execution_latency_ms = Column(Integer, nullable=True)
    compression_ratio = Column(Float, nullable=True)

    # Budget decision
    decision_code = Column(String(50), nullable=False, index=True)
    shadow_mode = Column(Boolean, nullable=False, default=True)  # Phase 2A/2B = True
    context_configuration = Column(JSON, nullable=True)   # Authorized component list

    # Phase 3: Intelligent Decision Matrix Observability
    optimization_attempts = Column(JSON, nullable=True)   # List of strategies tried before final decision
    decision_reasoning = Column(Text, nullable=True)      # Detailed reasoning for AI Learning Engine
    recommendation_payload = Column(JSON, nullable=True)  # Required credits/upgrades if rejected
    grace_policy_applied = Column(JSON, nullable=True)    # Overdraft details if ALLOW_GRACE used

    # Subscription & wallet snapshot at time of request
    subscription_tier = Column(String(50), nullable=True)
    wallet_balance_at_request = Column(Float, nullable=True)
    reserved_credits_at_request = Column(Float, nullable=True)   # Phase 4: reserved snapshot
    available_credits_at_request = Column(Float, nullable=True)  # Phase 4: available snapshot
    grace_allowance_used = Column(Boolean, nullable=False, default=False)

    # Phase 4: End-to-end transaction linking
    reservation_id = Column(UUID(as_uuid=True), nullable=True, index=True)   # LedgerTransaction RESERVE id
    settlement_id  = Column(UUID(as_uuid=True), nullable=True, index=True)   # LedgerTransaction SETTLE id

    timestamp = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False, index=True)

    user = relationship('User')

# ---------------------------------------------------------------------------
# PHASE 6: AI Learning Engine, Optimization Framework & Telemetry
# ---------------------------------------------------------------------------

class ExecutionTelemetry(Base):
    """
    Phase 6: Granular execution metrics collected without blocking the AI Gateway.
    """
    __tablename__ = 'execution_telemetry'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True, index=True)
    contract_id = Column(UUID(as_uuid=True), nullable=True, index=True)
    
    agent_name = Column(String, nullable=False, index=True)
    provider_used = Column(String, nullable=True)
    model_used = Column(String, nullable=True)
    
    estimated_cost_usd = Column(Float, nullable=True)
    actual_cost_usd = Column(Float, nullable=True)
    
    estimated_tokens = Column(Integer, nullable=True)
    actual_tokens = Column(Integer, nullable=True)
    
    latency_ms = Column(Integer, nullable=True)
    cache_hit = Column(Boolean, nullable=True)
    fallback_triggered = Column(Boolean, default=False)
    success = Column(Boolean, default=True)
    
    # Store dynamic contexts/features for pattern analysis
    context_features_used = Column(JSON, nullable=True) 
    
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False, index=True)

class OptimizationHistory(Base):
    """
    Phase 6: Immutable ledger of optimization recommendations.
    Recommendations are advisory and do NOT auto-apply.
    """
    __tablename__ = 'optimization_history'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    agent_name = Column(String, nullable=True, index=True) # None = global platform recommendation
    recommendation_type = Column(String, nullable=False) # e.g., 'TOKEN_REDUCTION', 'PROVIDER_SWITCH'
    
    confidence_score = Column(Float, nullable=False)
    expected_savings_usd = Column(Float, nullable=True)
    expected_latency_improvement_ms = Column(Integer, nullable=True)
    
    details = Column(JSON, nullable=False) # Supporting telemetry/justification
    status = Column(String, nullable=False, default="ADVISORY") # ADVISORY, APPROVED, REJECTED
    
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False, index=True)

class LearningHistory(Base):
    """
    Phase 6: Tracks historical telemetry aggregations and efficiency scores.
    """
    __tablename__ = 'learning_history'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    agent_name = Column(String, nullable=True, index=True) 
    window_start = Column(DateTime(timezone=True), nullable=False)
    window_end = Column(DateTime(timezone=True), nullable=False)
    
    execution_count = Column(Integer, nullable=False, default=0)
    avg_latency_ms = Column(Float, nullable=True)
    cache_hit_ratio = Column(Float, nullable=True)
    token_efficiency_ratio = Column(Float, nullable=True) # actual / estimated
    
    efficiency_score = Column(Float, nullable=True)
    reliability_score = Column(Float, nullable=True)
    
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)


# =====================================================================
# =====================================================================
# Phase 7: Enterprise Governance, Multi-Tenant Orgs & RBAC
# =====================================================================

class EnterpriseRole(str, enum.Enum):
    ORG_ADMIN = "ORG_ADMIN"
    DEPT_MANAGER = "DEPT_MANAGER"
    RECRUITER = "RECRUITER"
    BILLING_ADMIN = "BILLING_ADMIN"


class GovernancePolicy(Base):
    __tablename__ = 'governance_policies'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='CASCADE'), nullable=True) # If null, applies to whole Org
    
    # Overrides (JSON structure for max flexibility before Phase 8)
    allowed_models = Column(JSON, nullable=True)
    banned_models = Column(JSON, nullable=True)
    max_tokens_per_day = Column(Integer, nullable=True)
    max_spend_per_day_usd = Column(Float, nullable=True)
    require_approval_over_usd = Column(Float, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)


class ApprovalStatus(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    DENIED = "DENIED"


class ApprovalRequest(Base):
    __tablename__ = 'approval_requests'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    requester_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    approver_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='CASCADE'), nullable=True)
    
    contract_id = Column(UUID(as_uuid=True), nullable=True) # Linked to an execution contract if applicable
    requested_amount_usd = Column(Float, nullable=True)
    reason = Column(String(500), nullable=True)
    status = Column(String(50), nullable=False, default=ApprovalStatus.PENDING.value)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)


# =====================================================================
# Phase 8: Business Intelligence, Analytics, Forecasting & Anomaly
# =====================================================================

class ProfitabilitySnapshot(Base):
    __tablename__ = 'profitability_snapshots'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey('departments.id', ondelete='CASCADE'), nullable=True)
    agent_name = Column(String(100), nullable=True) # E.g., 'matching_engine'
    
    # Financials
    total_revenue_usd = Column(Float, nullable=False, default=0.0)
    provider_cost_usd = Column(Float, nullable=False, default=0.0)
    infrastructure_cost_usd = Column(Float, nullable=False, default=0.0)
    gross_margin_usd = Column(Float, nullable=False, default=0.0)
    
    # Operation metrics
    total_executions = Column(Integer, nullable=False, default=0)
    cache_savings_usd = Column(Float, nullable=False, default=0.0)
    
    window_start = Column(DateTime(timezone=True), nullable=False)
    window_end = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)


class ForecastedDemand(Base):
    __tablename__ = 'forecasted_demand'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    wallet_id = Column(UUID(as_uuid=True), ForeignKey('ai_wallets.id', ondelete='CASCADE'), nullable=False)
    
    forecast_date = Column(DateTime(timezone=True), nullable=False)
    projected_credits_consumed = Column(Float, nullable=False)
    projected_infrastructure_cost_usd = Column(Float, nullable=False)
    
    exhaustion_date = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)


class AnomalyEvent(Base):
    __tablename__ = 'anomaly_events'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    entity_id = Column(UUID(as_uuid=True), nullable=False) # Can be user, dept, org, or wallet
    entity_type = Column(String(50), nullable=False)
    
    metric_name = Column(String(100), nullable=False) # e.g., 'token_consumption_spike'
    metric_value = Column(Float, nullable=False)
    threshold_value = Column(Float, nullable=False)
    
    severity = Column(String(50), nullable=False, default='LOW')
    recommendation = Column(String(500), nullable=True)
    status = Column(String(50), nullable=False, default='OPEN') # OPEN, ACKNOWLEDGED, RESOLVED
    
    detected_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)


# =========================================================================
# Phase 0.5: Prompt & Model Governance Architecture Models
# =========================================================================
import enum
from sqlalchemy import Enum
from sqlalchemy.dialects.postgresql import JSONB

class PromptLifecycle(str, enum.Enum):
    DRAFT = "DRAFT"
    INTERNAL = "INTERNAL"
    TESTING = "TESTING"
    SHADOW = "SHADOW"
    PRODUCTION = "PRODUCTION"
    DEPRECATED = "DEPRECATED"
    ARCHIVED = "ARCHIVED"

class AIPromptTemplate(Base):
    __tablename__ = 'ai_prompt_templates'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, unique=True, nullable=False)
    description = Column(String)
    owner = Column(String)
    dependency_graph = Column(JSONB, default=list)  # List of other templates it composes
    quality_score = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

class AIPromptVariable(Base):
    __tablename__ = 'ai_prompt_variables'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    template_id = Column(UUID(as_uuid=True), ForeignKey('ai_prompt_templates.id'), nullable=False)
    name = Column(String, nullable=False)
    description = Column(String)
    is_required = Column(Boolean, default=True)

class AIPromptVersion(Base):
    __tablename__ = 'ai_prompt_versions'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    template_id = Column(UUID(as_uuid=True), ForeignKey('ai_prompt_templates.id'), nullable=False)
    version_number = Column(String, nullable=False)  # e.g. "1.0.0"
    content = Column(String, nullable=False)
    composition_layers = Column(JSONB, default=list)
    status = Column(Enum(PromptLifecycle), default=PromptLifecycle.DRAFT, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    approved_by = Column(String)
    is_ab_test_variant = Column(Boolean, default=False)
    
    # Optional constraint: A template can only have one PRODUCTION version active, enforced at app layer

class AIModelRegistry(Base):
    __tablename__ = 'ai_model_registry'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    model_id = Column(String, unique=True, nullable=False)  # e.g. "gpt-4o"
    provider = Column(String, nullable=False)
    context_window = Column(Integer, nullable=False)
    cost_per_1k_in = Column(Float, nullable=False)
    cost_per_1k_out = Column(Float, nullable=False)
    
    # Capability flags
    supports_structured_json = Column(Boolean, default=True)
    supports_embedding = Column(Boolean, default=False)
    supports_streaming = Column(Boolean, default=False)
    
    # Health and Routing status
    health_status = Column(String, default="HEALTHY")
    availability_status = Column(String, default="AVAILABLE")
    is_active = Column(Boolean, default=True)
    
    # Advanced metadata
    routing_priority = Column(Integer, default=1)
    capability_tags = Column(JSONB, default=list)
    latency_classification = Column(String, default="STANDARD")
    cost_classification = Column(String, default="STANDARD")
    deprecation_flags = Column(JSONB, default=dict)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

class AISchemaRegistry(Base):
    __tablename__ = 'ai_schema_registry'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    schema_name = Column(String, nullable=False)
    version = Column(String, nullable=False)
    json_schema = Column(JSONB, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

class AIPromptEvaluation(Base):
    __tablename__ = 'ai_prompt_evaluations'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    version_id = Column(UUID(as_uuid=True), ForeignKey('ai_prompt_versions.id'), nullable=False)
    dataset_id = Column(String, nullable=False)
    success_rate = Column(Float, nullable=False)
    latency_ms = Column(Integer, nullable=False)
    token_usage = Column(Integer, nullable=False)
    security_violations = Column(Integer, default=0)
    evaluated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

class AIRoutingLog(Base):
    __tablename__ = 'ai_routing_logs'
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    request_id = Column(String, nullable=False)
    selected_model_id = Column(String, nullable=False)
    routing_reason = Column(String, nullable=False)
    execution_time_ms = Column(Integer)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class SecurityAuditLog(Base):
    __tablename__ = 'security_audit_logs'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event_id = Column(UUID(as_uuid=True), unique=True, default=uuid.uuid4)
    event_type = Column(String(100), nullable=False)
    actor_id = Column(UUID(as_uuid=True), nullable=True) # None for anonymous/unauthenticated
    organization_id = Column(UUID(as_uuid=True), nullable=True)
    department_id = Column(UUID(as_uuid=True), nullable=True)
    session_id = Column(String(255), nullable=True)
    device_id = Column(String(255), nullable=True)
    user_agent = Column(Text, nullable=True)
    correlation_id = Column(String(100), nullable=True)
    target_resource_id = Column(UUID(as_uuid=True), nullable=True)
    resource_type = Column(String(100), nullable=True)
    ip_address = Column(String(45), nullable=True)
    action_result = Column(String(50), nullable=True)
    risk_score = Column(Float, nullable=True)
    severity_level = Column(String(50), nullable=True)
    trace_id = Column(String(100), nullable=True)
    metadata_payload = Column(JSON, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)


class UserSession(Base):
    __tablename__ = 'user_sessions'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    refresh_token_hash = Column(String(255), nullable=False, unique=True)
    device_info = Column(JSON, nullable=True) # browser, os, device
    ip_address = Column(String(45), nullable=True)
    is_revoked = Column(Boolean, default=False, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    last_active = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    
    user = relationship('User', backref='sessions')


class FileSecurityScan(Base):
    __tablename__ = 'file_security_scans'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    file_key = Column(String(500), nullable=False)
    original_name = Column(String(255), nullable=False)
    status = Column(String(50), nullable=False, default='PENDING') # PENDING, CLEAN, INFECTED, QUARANTINED
    mime_type = Column(String(100), nullable=True)
    checksum = Column(String(255), nullable=True) # SHA-256
    scanned_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)

class DataExportRequest(Base):
    __tablename__ = 'data_export_requests'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    status = Column(String(50), nullable=False, default='PENDING') # PENDING, PROCESSING, COMPLETED, FAILED
    export_url = Column(String(1000), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)

class OrganizationAuditLog(Base):
    """
    Enterprise Audit Log for organization management actions.
    Records creation, branch/dept changes, member invitations, and role assignments.
    """
    __tablename__ = 'organization_audit_logs'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    organization_id = Column(UUID(as_uuid=True), ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False, index=True)
    actor_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True, index=True)
    action = Column(String(100), nullable=False)  # e.g., 'MEMBER_INVITED', 'BRANCH_CREATED', 'ROLE_CHANGED'
    target_resource = Column(String(100), nullable=True) # e.g., 'User', 'Branch', 'Department'
    target_resource_id = Column(UUID(as_uuid=True), nullable=True)
    old_values = Column(JSON, nullable=True)
    new_values = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False, index=True)

    organization = relationship('Organization')
    actor = relationship('User')



# ==========================================
# Advertising Platform Models
# ==========================================

class AdvertiserProfile(Base):
    __tablename__ = 'advertiser_profiles'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, unique=True)
    company_name = Column(String(255), nullable=False)
    business_email = Column(String(255), nullable=False)
    website = Column(String(255), nullable=True)
    phone_number = Column(String(50), nullable=True)
    business_category = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    
    trust_score = Column(Float, default=50.0)
    verification_status = Column(String(50), default='UNVERIFIED') # UNVERIFIED, PENDING, VERIFIED, REJECTED
    verification_tier = Column(String(50), default='UNVERIFIED') # UNVERIFIED, BUSINESS_VERIFIED, PREMIUM_ADVERTISER, ENTERPRISE_VERIFIED
    tax_id = Column(String(100), nullable=True)
    verification_documents = Column(JSON, default=[]) # list of document paths
    business_email_verified = Column(Boolean, default=False)
    website_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)

    user = relationship('User', backref='advertiser_profile')


class AdvertisementCampaign(Base):
    __tablename__ = 'advertisement_campaigns'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    advertiser_id = Column(UUID(as_uuid=True), ForeignKey('advertiser_profiles.id', ondelete='CASCADE'), nullable=False)
    name = Column(String(255), nullable=False)
    
    status = Column(String(50), default='DRAFT') # DRAFT, SUBMITTED, AI_REVIEW, ADMIN_REVIEW, APPROVED, WAITING_CONFIRMATION, WAITING_PAYMENT, SCHEDULED, ACTIVE, COMPLETED, ARCHIVED, CANCELLED
    
    start_date = Column(DateTime(timezone=True), nullable=True)
    end_date = Column(DateTime(timezone=True), nullable=True)
    
    total_budget = Column(Float, nullable=False, default=0.0)
    daily_budget = Column(Float, nullable=False, default=0.0)
    spent_budget = Column(Float, nullable=False, default=0.0)
    
    campaign_type = Column(String(100), nullable=True)
    bidding_strategy = Column(String(50), nullable=True)
    target_audience = Column(String(50), nullable=True)
    version = Column(Integer, nullable=False, default=1)
    autosave_draft = Column(JSON, nullable=True)
    notes = Column(Text, nullable=True)

    # Queue & Delivery Scheduling fields
    queue_position = Column(Integer, nullable=True)
    estimated_start_date = Column(DateTime(timezone=True), nullable=True)
    estimated_wait_time = Column(Integer, nullable=True) # wait time in seconds
    expected_daily_impressions = Column(Integer, nullable=True)
    expected_duration = Column(Integer, nullable=True) # duration in days
    reservation_id = Column(String(255), nullable=True)
    payment_status = Column(String(50), default='unpaid') # unpaid, reserved, paid
    confirmed_by_advertiser = Column(Boolean, default=False)
    pacing_mode = Column(String(50), default='even') # even, accelerated
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)

    advertiser = relationship('AdvertiserProfile', backref='campaigns')


class AdvertisementCreative(Base):
    __tablename__ = 'advertisement_creatives'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False)
    
    headline = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    destination_url = Column(String(1000), nullable=False)
    cta_text = Column(String(50), nullable=True)
    
    banner_url = Column(String(1000), nullable=True)
    video_url = Column(String(1000), nullable=True)
    banner_size = Column(String(50), nullable=True) # e.g. 728x90, 300x250, responsive
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)

    campaign = relationship('AdvertisementCampaign', backref='creatives')


class AdvertisementTargeting(Base):
    __tablename__ = 'advertisement_targeting'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False, unique=True)
    
    target_countries = Column(JSON, nullable=True)
    industries = Column(JSON, nullable=True)
    skills = Column(JSON, nullable=True)
    departments = Column(JSON, nullable=True)
    
    target_applicant = Column(Boolean, default=True)
    target_recruiter = Column(Boolean, default=False)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)

    campaign = relationship('AdvertisementCampaign', backref='targeting')


class AdvertisementPlacement(Base):
    __tablename__ = 'advertisement_placements'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False)
    placement_type = Column(String(100), nullable=False) # e.g. 'applicant_dashboard', 'job_feed'
    
    campaign = relationship('AdvertisementCampaign', backref='placements')


class AdvertisementRiskAssessment(Base):
    __tablename__ = 'advertisement_risk_assessments'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False)
    
    risk_score = Column(Float, nullable=False, default=0.0) # 0 to 100
    risk_level = Column(String(50), nullable=False, default='LOW') # LOW, MEDIUM, HIGH
    flags = Column(JSON, nullable=True) # list of risk factors detected
    
    scanned_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    
    campaign = relationship('AdvertisementCampaign', backref='risk_assessments')


class AdvertisementModerationQueue(Base):
    __tablename__ = 'advertisement_moderation_queue'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False, unique=True)
    
    status = Column(String(50), default='PENDING') # PENDING, IN_REVIEW, APPROVED, REJECTED
    moderator_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)
    
    campaign = relationship('AdvertisementCampaign', backref='moderation')
    moderator = relationship('User')


class AdvertisementPayment(Base):
    __tablename__ = 'advertisement_payments'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    advertiser_id = Column(UUID(as_uuid=True), ForeignKey('advertiser_profiles.id', ondelete='CASCADE'), nullable=False)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='SET NULL'), nullable=True)
    
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default='USD')
    status = Column(String(50), default='PENDING') # PENDING, COMPLETED, FAILED, REFUNDED
    stripe_transaction_id = Column(String(255), nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)

    advertiser = relationship('AdvertiserProfile', backref='payments')


class AdvertisementAnalytics(Base):
    __tablename__ = 'advertisement_analytics'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False)
    date = Column(Date, nullable=False)
    
    impressions = Column(Integer, default=0)
    clicks = Column(Integer, default=0)
    conversions = Column(Integer, default=0)
    spend = Column(Float, default=0.0)
    
    __table_args__ = (
        UniqueConstraint('campaign_id', 'date', name='uq_ad_analytics_campaign_date'),
    )
    
    campaign = relationship('AdvertisementCampaign', backref='analytics')


class AdvertisementEvent(Base):
    __tablename__ = 'advertisement_events'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False)
    event_type = Column(String(50), nullable=False) # IMPRESSION, CLICK, CONVERSION
    
    viewer_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(Text, nullable=True)
    placement = Column(String(100), nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)


class AdvertisementVerification(Base):
    __tablename__ = 'advertisement_verifications'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    advertiser_id = Column(UUID(as_uuid=True), ForeignKey('advertiser_profiles.id', ondelete='CASCADE'), nullable=False)
    
    verification_type = Column(String(50), nullable=False) # BUSINESS, WEBSITE, EMAIL_DOMAIN, GST
    status = Column(String(50), default='PENDING') # PENDING, APPROVED, REJECTED
    document_url = Column(String(1000), nullable=True)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)


class AdvertisementAuditLog(Base):
    __tablename__ = 'advertisement_audit_logs'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    actor_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    advertiser_id = Column(UUID(as_uuid=True), ForeignKey('advertiser_profiles.id', ondelete='SET NULL'), nullable=True)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='SET NULL'), nullable=True)
    
    action = Column(String(100), nullable=False) # e.g. CAMPAIGN_APPROVED, ADVERTISER_SUSPENDED
    details = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)


class AdvertisementAIEvaluation(Base):
    __tablename__ = 'advertisement_ai_evaluations'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False, unique=True)
    
    health_score = Column(Float, nullable=False, default=100.0)
    audience_match_score = Column(Float, nullable=False, default=100.0)
    safety_score = Column(Float, nullable=False, default=100.0)
    budget_efficiency = Column(Float, nullable=False, default=100.0)
    predicted_ctr = Column(Float, nullable=False, default=0.0)
    estimated_reach = Column(Integer, nullable=False, default=0)
    
    predicted_performance = Column(JSON, nullable=True) # forecast data points
    optimization_suggestions = Column(JSON, nullable=True) # list of advisory edit items
    audience_insights = Column(JSON, nullable=True) # details on matching pools
    campaign_quality_analysis = Column(JSON, nullable=True) # checks on CTA, grammar, banner specs
    
    is_approved_by_ai = Column(Boolean, default=True)
    explanation = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)

    campaign = relationship('AdvertisementCampaign', backref='ai_evaluation')


class AdvertisementInventoryPlacement(Base):
    __tablename__ = 'advertisement_inventory_placements'

    placement_key = Column(String(100), primary_key=True)
    name = Column(String(255), nullable=False)
    daily_impression_capacity = Column(Integer, nullable=False, default=10000)
    concurrent_campaign_limit = Column(Integer, nullable=False, default=5)
    frequency_cap = Column(Integer, nullable=False, default=3)
    priority = Column(Integer, nullable=False, default=1)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)


class AdvertisementDeliverySchedule(Base):
    __tablename__ = 'advertisement_delivery_schedules'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey('advertisement_campaigns.id', ondelete='CASCADE'), nullable=False)
    placement_key = Column(String(100), nullable=False)
    date = Column(Date, nullable=False)
    impressions_delivered = Column(Integer, default=0, nullable=False)
    clicks_delivered = Column(Integer, default=0, nullable=False)
    spend_delivered = Column(Float, default=0.0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)

    __table_args__ = (
        UniqueConstraint('campaign_id', 'placement_key', 'date', name='uq_ad_delivery_campaign_placement_date'),
    )

    campaign = relationship('AdvertisementCampaign', backref='delivery_schedules')


class IPNetworkRule(Base):
    __tablename__ = 'ip_network_rules'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rule_name = Column(String(255), nullable=False)
    rule_type = Column(String(50), nullable=False)  # ALLOW, BLOCK, TEMP_BLOCK, COUNTRY, CIDR_ALLOW, CIDR_BLOCK
    target = Column(String(255), nullable=False)  # Single IP, CIDR, or Country Code
    scope = Column(String(50), nullable=False)  # platform, admin, recruiters, applicants, api, organization
    status = Column(String(50), default='ACTIVE', nullable=False)  # ACTIVE, DISABLED, SCHEDULED
    created_by_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    expiration = Column(DateTime(timezone=True), nullable=True)
    priority = Column(Integer, default=10, nullable=False)
    description = Column(Text, nullable=True)
    metadata_payload = Column(JSON, nullable=True)  # ASN, matching statistics

    created_by = relationship('User')


class EmergencyLockdown(Base):
    __tablename__ = 'emergency_lockdowns'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    is_active = Column(Boolean, default=False, nullable=False)
    lockdown_type = Column(String(50), default='NONE', nullable=False)  # NONE, ADMIN_ONLY, MAINTENANCE, READ_ONLY
    blocked_countries = Column(JSON, nullable=True)
    blocked_asns = Column(JSON, nullable=True)
    blocked_cidrs = Column(JSON, nullable=True)
    blocked_ips = Column(JSON, nullable=True)
    disable_external_api = Column(Boolean, default=False, nullable=False)
    reason = Column(Text, nullable=False)
    activated_by_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    activated_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    second_approval_by_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)

    activated_by = relationship('User', foreign_keys=[activated_by_id])
    second_approval_by = relationship('User', foreign_keys=[second_approval_by_id])


class FeatureFlag(Base):
    __tablename__ = 'feature_flags'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    flag_key = Column(String(100), unique=True, nullable=False, index=True)
    flag_name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(50), nullable=False, default='Experimental')  # AI, Recruiter, Applicant, Billing, Admin, Security, Experimental, Infrastructure
    status = Column(String(50), default='Disabled', nullable=False)  # Enabled, Disabled, Scheduled, Rolling Out, Archived
    environment = Column(String(50), default='Production', nullable=False)  # Development, Staging, Production
    rollout_percentage = Column(Integer, default=0, nullable=False)
    owner_id = Column(UUID(as_uuid=True), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    version = Column(Integer, default=1, nullable=False)
    is_archived = Column(Boolean, default=False, nullable=False)
    is_experiment = Column(Boolean, default=False, nullable=False)
    targeting_rules = Column(JSON, nullable=True)  # plans, orgs, users, countries, roles, devices, browsers
    dependencies = Column(JSON, nullable=True)  # required_flags, conflicting_flags, required_services
    experiment_config = Column(JSON, nullable=True)  # variants, metrics
    rollout_schedule = Column(JSON, nullable=True)  # scheduled_increases
    evaluation_count = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)

    owner = relationship('User')




