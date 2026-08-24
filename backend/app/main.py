from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from pathlib import Path
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parents[1] / '.env')

from .routes import auth as auth_router
from .security_middleware import SecurityHeadersMiddleware
from .authorization_middleware import AuthorizationMiddleware
from .security.rate_limit_middleware import RateLimitMiddleware
from .routes import applications as applications_router
from .routes import ai as ai_router
from .routes import chat as chat_router
from .routes import jobs as jobs_router
from .routes import notifications as notifications_router
from .routes import payments as payments_router
from .routes import storage as storage_router
from .routes import projects as projects_router
from .routes import organizations as organizations_router
from .routes import reports as reports_router
from .routes import admin as admin_router
from .routes import ads as ads_router
from .routes import job_creation_agent as job_creation_agent_router
from .routes import portfolios as portfolios_router
from .routes import organization_intelligence as organization_intelligence_router
from .routes import agent_lifecycle as agent_lifecycle_router
from .routes import saved_jobs as saved_jobs_router
from .routes import saved_organizations as saved_organizations_router
from .routes import security_health as security_health_router
from .routes import organization_management as organization_management_router
from .routes import invitations as invitations_router
from .routes import advertiser_campaigns as advertiser_campaigns_router
from .routes import advertisement_delivery as advertisement_delivery_router
from .database import engine
from .models import Base

app = FastAPI(title='TalxBird Backend')

@app.on_event('startup')
async def on_startup():
    import asyncio
    from .routes.notifications import redis_listener
    from .ai.telemetry.pipeline import TelemetryIntelligencePipeline
    asyncio.create_task(redis_listener())
    
    # Start Phase 6 Telemetry Pipeline
    await TelemetryIntelligencePipeline.start()

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE jobs ADD COLUMN IF NOT EXISTS intelligence JSONB"))
        await conn.execute(text("ALTER TABLE jobs ADD COLUMN IF NOT EXISTS max_applicants INTEGER NULL"))
        await conn.execute(text("ALTER TABLE matches ADD COLUMN IF NOT EXISTS recommendation TEXT NOT NULL DEFAULT 'maybe'"))
        await conn.execute(text("ALTER TABLE matches ADD COLUMN IF NOT EXISTS decision_status TEXT NOT NULL DEFAULT 'new'"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED'"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS organization_id UUID NULL"))
        await conn.execute(text("ALTER TABLE applications ADD COLUMN IF NOT EXISTS recruiter_notes TEXT NULL"))
        await conn.execute(text("ALTER TABLE applications ADD COLUMN IF NOT EXISTS hiring_manager_notes TEXT NULL"))
        await conn.execute(text("ALTER TABLE applications ADD COLUMN IF NOT EXISTS hired_at TIMESTAMP NULL"))
        await conn.execute(text("ALTER TABLE applications ADD COLUMN IF NOT EXISTS resume_version INTEGER NULL"))
        await conn.execute(text("ALTER TABLE applications ADD COLUMN IF NOT EXISTS portfolio_version INTEGER NULL"))
        
        # Phase 8: Subscription and AI Wallet Policies
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS subscription_plan VARCHAR(50) NOT NULL DEFAULT 'basic'"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS ai_wallet_policy VARCHAR(50) NOT NULL DEFAULT 'SHARED_ORGANIZATION'"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS ai_purchase_authorization VARCHAR(50) NOT NULL DEFAULT 'OWNER_ONLY'"))
        
        # Branch wallets
        await conn.execute(text("ALTER TABLE ai_wallets ADD COLUMN IF NOT EXISTS branch_id UUID NULL REFERENCES branches(id) ON DELETE CASCADE"))

        # Recruiter Agent & Advanced tracking columns on processing_jobs
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS progress_percentage INTEGER NOT NULL DEFAULT 0"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS estimated_completion_time TIMESTAMP WITH TIME ZONE NULL"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS execution_duration FLOAT NULL"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS ai_token_usage JSONB NULL"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS results JSONB NULL"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS queue_wait_time FLOAT NULL"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS ai_latency FLOAT NULL"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS success_rate FLOAT NULL"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS retry_statistics JSONB NULL"))
        await conn.execute(text("ALTER TABLE processing_jobs ADD COLUMN IF NOT EXISTS failure_reasons JSONB NULL"))

        # Update check constraints
        try:
            await conn.execute(text("ALTER TABLE processing_jobs DROP CONSTRAINT IF EXISTS processing_jobs_type_check"))
            await conn.execute(text("ALTER TABLE processing_jobs ADD CONSTRAINT processing_jobs_type_check CHECK (type IN ('bulk_resume_matching', 'recruiter_agent'))"))
        except Exception:
            pass

        try:
            await conn.execute(text("ALTER TABLE processing_jobs DROP CONSTRAINT IF EXISTS processing_jobs_status_check"))
            await conn.execute(text("ALTER TABLE processing_jobs ADD CONSTRAINT processing_jobs_status_check CHECK (status IN ('queued', 'processing', 'running', 'completed', 'failed', 'cancelled'))"))
        except Exception:
            pass

        # Advertiser campaign extensions
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS campaign_type VARCHAR(100) NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS bidding_strategy VARCHAR(50) NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS target_audience VARCHAR(50) NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS autosave_draft JSONB NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS notes TEXT NULL"))
        
        # Scheduling & Reservation Extensions
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS queue_position INTEGER NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS estimated_start_date TIMESTAMP WITH TIME ZONE NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS estimated_wait_time INTEGER NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS expected_daily_impressions INTEGER NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS expected_duration INTEGER NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS reservation_id VARCHAR(255) NULL"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) NOT NULL DEFAULT 'unpaid'"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS confirmed_by_advertiser BOOLEAN NOT NULL DEFAULT FALSE"))
        await conn.execute(text("ALTER TABLE advertisement_campaigns ADD COLUMN IF NOT EXISTS pacing_mode VARCHAR(50) NOT NULL DEFAULT 'even'"))

        # Advertiser profile extensions
        await conn.execute(text("ALTER TABLE advertiser_profiles ADD COLUMN IF NOT EXISTS verification_tier VARCHAR(50) NOT NULL DEFAULT 'UNVERIFIED'"))
        await conn.execute(text("ALTER TABLE advertiser_profiles ADD COLUMN IF NOT EXISTS tax_id VARCHAR(100) NULL"))
        await conn.execute(text("ALTER TABLE advertiser_profiles ADD COLUMN IF NOT EXISTS verification_documents JSONB NULL"))
        await conn.execute(text("ALTER TABLE advertiser_profiles ADD COLUMN IF NOT EXISTS business_email_verified BOOLEAN NOT NULL DEFAULT FALSE"))
        await conn.execute(text("ALTER TABLE advertiser_profiles ADD COLUMN IF NOT EXISTS website_verified BOOLEAN NOT NULL DEFAULT FALSE"))

        # Seed default placements
        await conn.execute(text("""
            INSERT INTO advertisement_inventory_placements (placement_key, name, daily_impression_capacity, concurrent_campaign_limit, frequency_cap, priority, created_at, updated_at)
            VALUES 
            ('homepage_hero', 'Homepage Hero Banner', 50000, 5, 3, 10, timezone('utc', now()), timezone('utc', now())),
            ('homepage_sidebar', 'Homepage Sidebar Square', 20000, 3, 3, 5, timezone('utc', now()), timezone('utc', now())),
            ('applicant_dashboard', 'Applicant Dashboard Banner', 30000, 4, 2, 8, timezone('utc', now()), timezone('utc', now())),
            ('recruiter_dashboard', 'Recruiter Dashboard Sidebar', 15000, 2, 2, 8, timezone('utc', now()), timezone('utc', now())),
            ('organization_pages', 'Organization Branding Spotlight', 10000, 2, 1, 6, timezone('utc', now()), timezone('utc', now())),
            ('company_profiles', 'Company Profile Banner', 15000, 3, 2, 6, timezone('utc', now()), timezone('utc', now())),
            ('job_details', 'Job Detail Embedded Ad', 40000, 5, 3, 7, timezone('utc', now()), timezone('utc', now())),
            ('search_results', 'Search Results Sponsored Spot', 35000, 4, 3, 9, timezone('utc', now()), timezone('utc', now())),
            ('featured_organizations', 'Featured Organization Grid Spot', 25000, 5, 2, 7, timezone('utc', now()), timezone('utc', now())),
            ('newsletter_sponsorships', 'Newsletter Dedicated Spot', 5000, 1, 1, 10, timezone('utc', now()), timezone('utc', now()))
            ON CONFLICT (placement_key) DO NOTHING;
        """))


        # Create applicant_portfolios table if it doesn't exist
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS applicant_portfolios (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                version INTEGER NOT NULL DEFAULT 1,
                content JSONB NOT NULL,
                is_active BOOLEAN NOT NULL DEFAULT FALSE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
            )
        """))

        # Create ai_hiring_sheets table if it doesn't exist
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS ai_hiring_sheets (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                application_id UUID NOT NULL UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
                content JSONB NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
            )
        """))
        
        # Create organization intelligence tables if they don't exist
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS organization_intelligence (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                organization_id UUID NOT NULL UNIQUE REFERENCES organizations(id) ON DELETE CASCADE,
                summary TEXT NULL,
                products JSONB NULL,
                engineering_domains JSONB NULL,
                hiring_focus JSONB NULL,
                growth_stage VARCHAR(50) NULL,
                work_model VARCHAR(50) NULL,
                culture_summary TEXT NULL,
                ideal_candidate_profile JSONB NULL,
                recent_significant_changes JSONB NULL,
                ai_generated_insights JSONB NULL,
                embeddings JSONB NULL,
                confidence_score FLOAT NOT NULL DEFAULT 0.0,
                last_analysis_timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
                next_recommended_review TIMESTAMP WITH TIME ZONE NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
            )
        """))
        
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS organization_intelligence_history (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
                detected_changes JSONB NOT NULL,
                previous_intelligence JSONB NULL,
                new_intelligence JSONB NOT NULL,
                reasoning TEXT NULL,
                signals_used JSONB NULL,
                confidence_score FLOAT NOT NULL,
                timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
            )
        """))

        # Create advertisement_ai_evaluations table if it doesn't exist
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS advertisement_ai_evaluations (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                campaign_id UUID NOT NULL UNIQUE REFERENCES advertisement_campaigns(id) ON DELETE CASCADE,
                health_score FLOAT NOT NULL DEFAULT 100.0,
                audience_match_score FLOAT NOT NULL DEFAULT 100.0,
                safety_score FLOAT NOT NULL DEFAULT 100.0,
                budget_efficiency FLOAT NOT NULL DEFAULT 100.0,
                predicted_ctr FLOAT NOT NULL DEFAULT 0.0,
                estimated_reach INTEGER NOT NULL DEFAULT 0,
                predicted_performance JSONB NULL,
                optimization_suggestions JSONB NULL,
                audience_insights JSONB NULL,
                campaign_quality_analysis JSONB NULL,
                is_approved_by_ai BOOLEAN NOT NULL DEFAULT TRUE,
                explanation TEXT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
            )
        """))

        # Update the check constraint for applications status
        await conn.execute(text("ALTER TABLE applications DROP CONSTRAINT IF EXISTS applications_status_check"))
        await conn.execute(text("""
            ALTER TABLE applications ADD CONSTRAINT applications_status_check 
            CHECK (status IN ('pending', 'applied', 'reviewed', 'shortlisted', 'interviewed', 'selected', 'rejected', 'hired'))
        """))

        # Add organization branding columns
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS banner TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS mission TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS vision TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS culture TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS tech_stack TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS hiring_philosophy TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS work_environment TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS benefits TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS growth_opportunities TEXT NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS established_year INTEGER NULL"))
        await conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS show_symbol_publicly BOOLEAN NOT NULL DEFAULT TRUE"))

        # Create standard cosine similarity function
        await conn.execute(text("""
            CREATE OR REPLACE FUNCTION cosine_similarity(a float[], b float[])
            RETURNS float AS $$
            DECLARE
                dot_product float := 0;
                norm_a float := 0;
                norm_b float := 0;
                i int;
            BEGIN
                IF array_length(a, 1) IS NULL OR array_length(b, 1) IS NULL OR array_length(a, 1) != array_length(b, 1) THEN
                    RETURN 0;
                END IF;
                FOR i IN 1..array_length(a, 1) LOOP
                    dot_product := dot_product + (a[i] * b[i]);
                    norm_a := norm_a + (a[i] * a[i]);
                    norm_b := norm_b + (b[i] * b[i]);
                END LOOP;
                IF norm_a = 0 OR norm_b = 0 THEN
                    RETURN 0;
                END IF;
                RETURN dot_product / (sqrt(norm_a) * sqrt(norm_b));
            END;
            $$ LANGUAGE plpgsql IMMUTABLE;
        """))

        # Create JSONB wrapper cosine similarity function
        await conn.execute(text("""
            CREATE OR REPLACE FUNCTION cosine_similarity_json(a jsonb, b jsonb)
            RETURNS float AS $$
            DECLARE
                arr_a float[];
                arr_b float[];
            BEGIN
                IF a IS NULL OR b IS NULL THEN
                    RETURN 0;
                END IF;
                arr_a := ARRAY(SELECT jsonb_array_elements_text(a)::float);
                arr_b := ARRAY(SELECT jsonb_array_elements_text(b)::float);
                RETURN cosine_similarity(arr_a, arr_b);
            EXCEPTION
                WHEN OTHERS THEN
                    RETURN 0;
            END;
            $$ LANGUAGE plpgsql IMMUTABLE;
        """))

app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://localhost:3000', 'http://127.0.0.1:3000'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(AuthorizationMiddleware)
app.add_middleware(RateLimitMiddleware)

app.include_router(auth_router.router, prefix='/api')
app.include_router(jobs_router.router, prefix='/api')
app.include_router(applications_router.router, prefix='/api')
app.include_router(notifications_router.router, prefix='/api')
app.include_router(payments_router.router, prefix='/api')
app.include_router(storage_router.router, prefix='/api')
app.include_router(ai_router.router, prefix='/api')
app.include_router(chat_router.router, prefix='/api')
app.include_router(projects_router.router, prefix='/api')
app.include_router(organizations_router.router, prefix='/api')
app.include_router(reports_router.router, prefix='/api')
app.include_router(admin_router.router, prefix='/api')
app.include_router(ads_router.router, prefix='/api')
app.include_router(job_creation_agent_router.router, prefix='/api/v1')
app.include_router(portfolios_router.router, prefix='/api/v1')
app.include_router(organization_intelligence_router.router, prefix='/api/v1')
app.include_router(agent_lifecycle_router.router, prefix='/api/v1')
app.include_router(saved_jobs_router.router, prefix='/api/v1')
app.include_router(saved_organizations_router.router, prefix='/api/v1')
app.include_router(security_health_router.router, prefix='/api/v1')
app.include_router(organization_management_router.router, prefix='/api/v1')
app.include_router(invitations_router.router, prefix='/api/v1')
app.include_router(advertiser_campaigns_router.router, prefix='/api')
app.include_router(advertisement_delivery_router.router, prefix='/api')
from .routes import security as security_router
from .routes import privacy as privacy_router
app.include_router(security_router.router, prefix='/api/v1')
app.include_router(privacy_router.router, prefix='/api/v1')
from .routers import analytics as analytics_router
app.include_router(analytics_router.router, prefix='/api')

@app.get('/')
async def health_check():
    return {'message': 'TalxBird FastAPI backend is running'}
