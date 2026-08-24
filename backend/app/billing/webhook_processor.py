"""
Webhook Processing Framework
============================
Ensures idempotent processing of all external billing events.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.models import WebhookEvent
from app.billing.subscription_service import SubscriptionManagementService
from app.billing import events

logger = logging.getLogger(__name__)

class WebhookProcessor:
    @classmethod
    async def process_event(cls, db: AsyncSession, provider: str, event_id: str, event_type: str, payload: Dict[str, Any]) -> bool:
        """
        Processes a webhook event idempotently.
        Returns True if processed successfully, False if already processed or error.
        """
        # 1. Attempt to acquire idempotency lock by inserting WebhookEvent
        webhook = WebhookEvent(
            provider=provider,
            provider_event_id=event_id,
            event_type=event_type,
            payload=payload,
            status='PENDING'
        )
        
        try:
            db.add(webhook)
            await db.commit()
        except IntegrityError:
            await db.rollback()
            logger.info("[WebhookProcessor] Event %s already received. Skipping.", event_id)
            return False

        # 2. Dispatch
        try:
            if provider == 'stripe':
                await cls._dispatch_stripe(db, event_type, payload)
                
            # 3. Mark processed
            webhook.status = 'PROCESSED'
            webhook.processed_at = datetime.now(timezone.utc)
            await db.commit()
            return True
            
        except Exception as e:
            await db.rollback()
            # Re-fetch the webhook to update status to failed
            res = await db.execute(select(WebhookEvent).filter_by(provider_event_id=event_id))
            wh = res.scalar_one_or_none()
            if wh:
                wh.status = 'FAILED'
                wh.error_message = str(e)
                await db.commit()
            logger.exception("[WebhookProcessor] Failed to process event %s", event_id)
            return False

    @classmethod
    async def _dispatch_stripe(cls, db: AsyncSession, event_type: str, payload: Dict[str, Any]) -> None:
        """Routes Stripe events to the appropriate handlers."""
        data_obj = payload.get('data', {}).get('object', {})
        
        if event_type == 'checkout.session.completed':
            # E.g. New subscription purchased
            user_id_str = data_obj.get('metadata', {}).get('user_id')
            plan_id = data_obj.get('metadata', {}).get('plan_id')
            sub_id = data_obj.get('subscription')
            
            if user_id_str and plan_id:
                user_id = UUID(user_id_str)
                await SubscriptionManagementService.change_plan(db, user_id, plan_id, 'ACTIVE', provider_sub_id=sub_id)
                print(f"[BILLING_TELEMETRY] [SUBSCRIPTION_ACTIVATED] User {user_id} upgraded to {plan_id} (Stripe Sub: {sub_id}).")
                
        elif event_type == 'invoice.paid':
            sub_id = data_obj.get('subscription')
            if sub_id:
                # Find matching user subscription
                from app.models import UserSubscription
                res = await db.execute(select(UserSubscription).where(UserSubscription.provider_subscription_id == sub_id))
                sub = res.scalar_one_or_none()
                if sub:
                    print(f"[BILLING_TELEMETRY] [INVOICE_PAID] Renewal processed for user {sub.user_id} plan {sub.plan_id}.")
            
        elif event_type == 'customer.subscription.deleted':
            sub_id = data_obj.get('id')
            if sub_id:
                from app.models import UserSubscription
                res = await db.execute(select(UserSubscription).where(UserSubscription.provider_subscription_id == sub_id))
                sub = res.scalar_one_or_none()
                if sub:
                    await SubscriptionManagementService.change_plan(db, sub.user_id, sub.plan_id, 'CANCELLED')
                    print(f"[BILLING_TELEMETRY] [SUBSCRIPTION_CANCELLED] Stripe subscription deleted/cancelled for user {sub.user_id} (Stripe Sub: {sub_id}).")
            else:
                print("[SECURITY_VIOLATION] [WEBHOOK_ERROR] Received customer.subscription.deleted without a subscription ID payload.")
