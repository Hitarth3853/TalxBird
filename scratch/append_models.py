import os

MODELS_CONTENT = """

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
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow_aware, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow_aware, onupdate=utcnow_aware, nullable=False)

    user = relationship('User', backref='advertiser_profile')


class AdvertisementCampaign(Base):
    __tablename__ = 'advertisement_campaigns'

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    advertiser_id = Column(UUID(as_uuid=True), ForeignKey('advertiser_profiles.id', ondelete='CASCADE'), nullable=False)
    name = Column(String(255), nullable=False)
    
    status = Column(String(50), default='DRAFT') # DRAFT, PENDING_REVIEW, ACTIVE, PAUSED, COMPLETED, REJECTED
    
    start_date = Column(DateTime(timezone=True), nullable=True)
    end_date = Column(DateTime(timezone=True), nullable=True)
    
    total_budget = Column(Float, nullable=False, default=0.0)
    daily_budget = Column(Float, nullable=False, default=0.0)
    spent_budget = Column(Float, nullable=False, default=0.0)
    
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

"""

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\models.py"

with open(filepath, "a", encoding="utf-8") as f:
    f.write(MODELS_CONTENT)
    
print("Appended successfully")
