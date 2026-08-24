from typing import Any, Dict
from pydantic import BaseModel

class RateLimitPolicy(BaseModel):
    name: str
    strategy: str  # 'sliding_window', 'fixed_window', 'token_bucket'
    limit: int
    window_seconds: int
    burst_allowance: int = 0
    fail_closed: bool = False

class RateLimitPolicyRegistry:
    """
    Centralized registry for defining traffic governance policies.
    """
    _POLICIES: Dict[str, RateLimitPolicy] = {
        "auth.login": RateLimitPolicy(
            name="auth.login",
            strategy="sliding_window",
            limit=100,
            window_seconds=60,
            fail_closed=False
        ),
        "auth.register": RateLimitPolicy(
            name="auth.register",
            strategy="sliding_window",
            limit=30,
            window_seconds=3600,
            fail_closed=False
        ),
        "auth.otp": RateLimitPolicy(
            name="auth.otp",
            strategy="sliding_window",
            limit=5,
            window_seconds=300,
            fail_closed=False
        ),
        "ai.generation": RateLimitPolicy(
            name="ai.generation",
            strategy="token_bucket",
            limit=10,
            window_seconds=60,
            burst_allowance=5,
            fail_closed=True  # Strictly protect AI resources
        ),
        "ai.embedding": RateLimitPolicy(
            name="ai.embedding",
            strategy="fixed_window",
            limit=50,
            window_seconds=60,
            fail_closed=True
        ),
        "webhook.receive": RateLimitPolicy(
            name="webhook.receive",
            strategy="sliding_window",
            limit=100,
            window_seconds=60,
            fail_closed=False
        ),
        "public.api": RateLimitPolicy(
            name="public.api",
            strategy="sliding_window",
            limit=1000,
            window_seconds=60,
            fail_closed=False
        ),
        "wallet.billing": RateLimitPolicy(
            name="wallet.billing",
            strategy="token_bucket",
            limit=20,
            window_seconds=60,
            burst_allowance=5,
            fail_closed=True
        ),
        "organization.manage": RateLimitPolicy(
            name="organization.manage",
            strategy="sliding_window",
            limit=50,
            window_seconds=60,
            fail_closed=False
        ),
        "recruiter.api": RateLimitPolicy(
            name="recruiter.api",
            strategy="sliding_window",
            limit=150,
            window_seconds=60,
            fail_closed=False
        ),
        "applicant.api": RateLimitPolicy(
            name="applicant.api",
            strategy="sliding_window",
            limit=150,
            window_seconds=60,
            fail_closed=False
        ),
        "admin.api": RateLimitPolicy(
            name="admin.api",
            strategy="fixed_window",
            limit=30,
            window_seconds=60,
            fail_closed=True
        )
    }

    @classmethod
    def get_policy(cls, name: str) -> RateLimitPolicy:
        return cls._POLICIES.get(name, cls._POLICIES["public.api"])

    @classmethod
    def update_policy(cls, name: str, policy: RateLimitPolicy):
        cls._POLICIES[name] = policy

    @classmethod
    def resolve_policy_for_path(cls, method: str, path: str) -> str:
        """
        Dynamically match a request path to a rate limit policy name.
        """
        path = path.lower()
        
        # Authentication routes
        if path.startswith("/api/auth/login"):
            return "auth.login"
        if path.startswith("/api/auth/register"):
            return "auth.register"
        if path.startswith("/api/auth/otp/send"):
            return "auth.otp"
            
        # AI routes
        if path.startswith("/api/ai/embeddings"):
            return "ai.embedding"
        if path.startswith("/api/ai"):
            return "ai.generation"
            
        # Webhooks
        if path.startswith("/api/webhooks") or path.startswith("/api/payments/webhook"):
            return "webhook.receive"

        # Wallet & Billing
        if path.startswith("/api/payments"):
            return "wallet.billing"

        # Organization Management
        if path.startswith("/api/v1/organization-management") or path.startswith("/api/organizations"):
            return "organization.manage"

        # Admin route
        if path.startswith("/api/admin"):
            return "admin.api"

        # Recruiter specific routes
        if "/recruiter" in path:
            return "recruiter.api"

        # Applicant specific routes
        if "/applicant" in path or "/resumes" in path:
            return "applicant.api"
            
        # Default for all other APIs
        return "public.api"
