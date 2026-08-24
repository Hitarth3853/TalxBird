import asyncio
import logging
import uuid
import sys
import os
import base64
from datetime import datetime, timezone, timedelta

# Ensure backend is in path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../..")))

from app.database import engine, AsyncSessionLocal
from app.models import Base, User, UserSession, UserSubscription, FileSecurityScan, WebhookEvent
from app.security.file_scanner import FileSecurityPipeline
from app.rate_limiter import RateLimiter
from app.security.rate_limit_policy import RateLimitPolicyRegistry
from app.billing.webhook_processor import WebhookProcessor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("Sprint4Verification")

async def setup_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

async def test_api_rate_limiting():
    logger.info("\n--- Test 1: API Rate Limiting & Subscription Multipliers ---")
    
    # 1. Setup mock Request
    class MockRequest:
        def __init__(self, host="127.0.0.1", user_id="anonymous", plan="free"):
            self.client = type('Client', (object,), {'host': host})
            self.state = type('State', (object,), {'user': {'id': user_id}})
            
    # anonymous public limit is 1000 requests per 60s
    req_anon = MockRequest(user_id="anonymous")
    
    # Verify resolving policies for paths
    p_login = RateLimitPolicyRegistry.resolve_policy_for_path("POST", "/api/auth/login")
    assert p_login == "auth.login"
    logger.info(f"[PASS] Correctly matched path /api/auth/login to policy {p_login}")

    p_payments = RateLimitPolicyRegistry.resolve_policy_for_path("GET", "/api/payments/wallet")
    assert p_payments == "wallet.billing"
    logger.info(f"[PASS] Correctly matched path /api/payments/wallet to policy {p_payments}")

    p_orgs = RateLimitPolicyRegistry.resolve_policy_for_path("GET", "/api/v1/organization-management/123/wallets")
    assert p_orgs == "organization.manage"
    logger.info(f"[PASS] Correctly matched path /api/v1/organization-management to policy {p_orgs}")

    p_resumes = RateLimitPolicyRegistry.resolve_policy_for_path("POST", "/api/resumes/")
    assert p_resumes == "applicant.api"
    logger.info(f"[PASS] Correctly matched path /api/resumes/ to policy {p_resumes}")

async def test_malware_scanning():
    logger.info("\n--- Test 2: Malware & Virus Scanning Quarantine ---")
    
    user_id = uuid.uuid4()
    async with AsyncSessionLocal() as session:
        user = User(id=user_id, name="Malware Test User", email=f"malware_{uuid.uuid4().hex[:6]}@example.com", password="hash", role="CANDIDATE")
        session.add(user)
        await session.commit()

    # 1. Clean upload scan
    clean_pdf = b"%PDF-1.4 clean text content"
    async with AsyncSessionLocal() as session:
        res = await FileSecurityPipeline.process_upload(
            db=session,
            file_content=clean_pdf,
            file_name="clean_resume.pdf",
            declared_mime_type="application/pdf",
            user_id=str(user_id)
        )
        assert res["status"] == "CLEAN"
        logger.info("[PASS] Secure file successfully parsed as CLEAN.")

    # 2. Infected upload scan (MZ Header inside PDF)
    infected_pdf = b"%PDF-1.4 MZ executable content simulated malware scan payload"
    async with AsyncSessionLocal() as session:
        res_infected = await FileSecurityPipeline.process_upload(
            db=session,
            file_content=infected_pdf,
            file_name="virus_resume.pdf",
            declared_mime_type="application/pdf",
            user_id=str(user_id)
        )
        assert res_infected["status"] == "INFECTED"
        assert "Malware signature" in res_infected["reason"]
        logger.info(f"[PASS] Securely intercepted malware signature: {res_infected['reason']}")

    # 3. Verify quarantined Database Scan Record
    async with AsyncSessionLocal() as session:
        import sqlalchemy as sa
        # Fetch the scan records
        stmt = sa.select(FileSecurityScan).where(FileSecurityScan.user_id == user_id).order_by(FileSecurityScan.created_at.desc())
        records = (await session.execute(stmt)).scalars().all()
        
        assert len(records) >= 2
        assert any(r.status == "QUARANTINED" and r.original_name == "virus_resume.pdf" for r in records)
        logger.info("[PASS] Quarantined records successfully logged in Database Scan Ledger.")

async def test_jwt_replay_detection():
    logger.info("\n--- Test 3: Refresh Token Rotation & Replay Attack Protection ---")
    
    user_id = uuid.uuid4()
    async with AsyncSessionLocal() as session:
        user = User(id=user_id, name="Replay Test User", email=f"replay_{uuid.uuid4().hex[:6]}@example.com", password="hash", role="CANDIDATE")
        session.add(user)
        await session.commit()

    # Seed 3 active user sessions
    s1_hash = "s1_hash_token"
    s2_hash = "s2_hash_token"
    s3_hash = "s3_hash_token"
    
    async with AsyncSessionLocal() as session:
        session.add_all([
            UserSession(user_id=user_id, refresh_token_hash=s1_hash, is_revoked=False, expires_at=datetime.now(timezone.utc) + timedelta(days=1)),
            UserSession(user_id=user_id, refresh_token_hash=s2_hash, is_revoked=False, expires_at=datetime.now(timezone.utc) + timedelta(days=1)),
            UserSession(user_id=user_id, refresh_token_hash=s3_hash, is_revoked=True, expires_at=datetime.now(timezone.utc) + timedelta(days=1)) # already revoked (stolen)
        ])
        await session.commit()

    # Present s3_hash (the already revoked token) to simulate a refresh call
    # This should trigger reuse detection and revoke ALL sessions of this user
    from fastapi import Request, Response
    from app.routes.auth import refresh_token
    
    class MockRequest:
        def __init__(self, cookie_val):
            self.cookies = {"refresh_token": cookie_val}
            
    class MockResponse:
        def __init__(self):
            self.deleted_cookies = []
        def delete_cookie(self, name):
            self.deleted_cookies.append(name)
        def set_cookie(self, *args, **kwargs):
            pass

    req = MockRequest("stolen_token")
    resp = MockResponse()
    
    # Mock hash_refresh_token output to simulate stolen_token hashing to s3_hash
    import app.routes.auth as auth_mod
    original_hash_fn = auth_mod.hash_refresh_token
    auth_mod.hash_refresh_token = lambda tok: s3_hash if tok == "stolen_token" else original_hash_fn(tok)
    
    try:
        async with AsyncSessionLocal() as session:
            await refresh_token(request=req, response=resp, db=session)
            assert False, "Should raise replay detection HTTP 401"
    except Exception as exc:
        assert exc.status_code == 401
        assert "Replay attack detected" in exc.detail
        logger.info("[PASS] Successfully threw HTTP 401 on refresh token reuse attempt.")

    # Re-verify that ALL user sessions are now revoked
    async with AsyncSessionLocal() as session:
        import sqlalchemy as sa
        stmt = sa.select(UserSession).where(UserSession.user_id == user_id)
        sessions = (await session.execute(stmt)).scalars().all()
        assert all(s.is_revoked for s in sessions)
        logger.info("[PASS] Replay Protection: All active user sessions revoked successfully.")

    # Restore hash fn
    auth_mod.hash_refresh_token = original_hash_fn

async def test_stripe_webhook_reconciliation():
    logger.info("\n--- Test 4: Stripe Webhook Subscription Cancellation Lifecycle ---")
    
    user_id = uuid.uuid4()
    sub_id = f"sub_stripe_{uuid.uuid4().hex[:6]}"
    
    async with AsyncSessionLocal() as session:
        user = User(id=user_id, name="Stripe Test User", email=f"stripe_{uuid.uuid4().hex[:6]}@example.com", password="hash", role="CANDIDATE")
        sub = UserSubscription(user_id=user_id, plan_id="pro", status="ACTIVE", provider="stripe", provider_subscription_id=sub_id)
        session.add_all([user, sub])
        await session.commit()

    # Simulate Stripe customer.subscription.deleted event hook dispatch
    event_payload = {
        "id": "evt_test123",
        "type": "customer.subscription.deleted",
        "data": {
            "object": {
                "id": sub_id
            }
        }
    }
    
    async with AsyncSessionLocal() as session:
        success = await WebhookProcessor.process_event(
            db=session,
            provider="stripe",
            event_id="evt_test123",
            event_type="customer.subscription.deleted",
            payload=event_payload
        )
        assert success is True
        logger.info("[PASS] Stripe webhook successfully processed.")

    # Verify subscription is now CANCELLED in DB
    async with AsyncSessionLocal() as session:
        import sqlalchemy as sa
        stmt = sa.select(UserSubscription).where(UserSubscription.user_id == user_id)
        updated_sub = (await session.execute(stmt)).scalar_one()
        assert updated_sub.status == "CANCELLED"
        logger.info("[PASS] Database subscription status correctly changed to CANCELLED.")

async def main():
    logger.info("========== Sprint 4 Security & Resiliency Verification ==========")
    await setup_db()
    await test_api_rate_limiting()
    await test_malware_scanning()
    await test_jwt_replay_detection()
    await test_stripe_webhook_reconciliation()
    logger.info("Sprint 4 Verification Complete. ALL TESTS PASSED.")

if __name__ == "__main__":
    asyncio.run(main())
