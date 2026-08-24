"""
Mock Billing Provider
=====================
Used for Shadow Mode and local development.
"""
import uuid
from typing import Any, Dict, Optional
from datetime import datetime, timezone, timedelta
from .provider import BillingProvider

class MockBillingProvider(BillingProvider):
    @property
    def name(self) -> str:
        return "mock"

    async def create_customer(self, email: str, name: Optional[str] = None) -> str:
        return f"cus_mock_{uuid.uuid4().hex[:8]}"

    async def create_checkout_session(
        self, 
        customer_id: str, 
        plan_id: str, 
        success_url: str, 
        cancel_url: str
    ) -> str:
        session_id = f"cs_mock_{uuid.uuid4().hex[:8]}"
        # Normally this redirects. In mock, we just return the success URL for easy testing.
        return f"{success_url}&session_id={session_id}"

    async def cancel_subscription(self, subscription_id: str, at_period_end: bool = True) -> None:
        pass
        
    async def get_subscription_status(self, subscription_id: str) -> Dict[str, Any]:
        return {
            "status": "active",
            "current_period_end": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
            "cancel_at_period_end": False
        }
