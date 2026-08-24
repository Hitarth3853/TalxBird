"""
Billing Provider Abstraction
============================
Provider-agnostic interface for subscription and payment operations.
"""
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional, Tuple

class BillingProvider(ABC):
    @property
    @abstractmethod
    def name(self) -> str:
        pass

    @abstractmethod
    async def create_customer(self, email: str, name: Optional[str] = None) -> str:
        """Returns the provider_customer_id."""
        pass

    @abstractmethod
    async def create_checkout_session(
        self, 
        customer_id: str, 
        plan_id: str, 
        success_url: str, 
        cancel_url: str
    ) -> str:
        """Returns the checkout session URL."""
        pass

    @abstractmethod
    async def cancel_subscription(self, subscription_id: str, at_period_end: bool = True) -> None:
        """Cancels an active subscription."""
        pass
        
    @abstractmethod
    async def get_subscription_status(self, subscription_id: str) -> Dict[str, Any]:
        """Returns current status, period_end, cancel_at_period_end, etc."""
        pass
