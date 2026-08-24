"""
Stripe Billing Provider
=======================
Implements BillingProvider for Stripe.
"""
import os
import stripe
from typing import Any, Dict, Optional
from .provider import BillingProvider
from .plan_registry import CommercialPlanRegistry

class StripeBillingProvider(BillingProvider):
    def __init__(self):
        from app.security.secrets_manager import SecretsManager
        stripe.api_key = SecretsManager.get_secret('STRIPE_API_KEY', '')

    @property
    def name(self) -> str:
        return "stripe"

    async def create_customer(self, email: str, name: Optional[str] = None) -> str:
        if not stripe.api_key:
            raise ValueError("Stripe API key not configured")
        
        customer = stripe.Customer.create(email=email, name=name)
        return customer.id

    async def create_checkout_session(
        self, 
        customer_id: str, 
        plan_id: str, 
        success_url: str, 
        cancel_url: str
    ) -> str:
        plan = CommercialPlanRegistry.get(plan_id)
        if not plan:
            raise ValueError(f"Plan {plan_id} not found in registry")
            
        session = stripe.checkout.Session.create(
            customer=customer_id,
            payment_method_types=['card'],
            mode='subscription',
            line_items=[{
                'price_data': {
                    'currency': plan.currency,
                    'product_data': {'name': f"TalxBird {plan.display_name}"},
                    'unit_amount': plan.amount_cents.value,
                    'recurring': {'interval': 'month' if plan.billing_interval == 'monthly' else 'year'}
                },
                'quantity': 1,
            }],
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={
                'plan_id': plan_id
            }
        )
        return session.url

    async def cancel_subscription(self, subscription_id: str, at_period_end: bool = True) -> None:
        if at_period_end:
            stripe.Subscription.modify(subscription_id, cancel_at_period_end=True)
        else:
            stripe.Subscription.delete(subscription_id)
            
    async def get_subscription_status(self, subscription_id: str) -> Dict[str, Any]:
        sub = stripe.Subscription.retrieve(subscription_id)
        return {
            "status": sub.status,
            "current_period_end": sub.current_period_end,
            "cancel_at_period_end": sub.cancel_at_period_end
        }
