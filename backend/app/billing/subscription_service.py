"""
Subscription Management Service
===============================
Central orchestrator for the subscription lifecycle and State Machine.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Dict, Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models import UserSubscription, SubscriptionHistory
from app.billing.plan_registry import CommercialPlanRegistry
from app.billing import events
from app.database import AsyncSessionLocal

logger = logging.getLogger(__name__)

class SubscriptionManagementService:
    # Lightweight entitlement cache: {user_id: {plan_id, entitlements_dict}}
    # In production with multiple workers, this would be Redis. For now, in-memory is fine.
    _entitlement_cache: Dict[str, Dict[str, Any]] = {}

    @classmethod
    async def get_user_subscription(cls, db: AsyncSession, user_id: UUID) -> Optional[UserSubscription]:
        result = await db.execute(select(UserSubscription).filter_by(user_id=user_id))
        return result.scalar_one_or_none()

    @classmethod
    async def provision_default_subscription(cls, db: AsyncSession, user_id: UUID) -> UserSubscription:
        """Called when a user signs up. Provisions the default 'free' plan on TRIAL or ACTIVE."""
        sub = await cls.get_user_subscription(db, user_id)
        if sub:
            return sub
            
        sub = UserSubscription(
            user_id=user_id,
            plan_id="free",
            status="ACTIVE", # Free plan has no trial, it's just active
            provider="mock"
        )
        db.add(sub)
        
        history = SubscriptionHistory(
            user_id=user_id,
            subscription=sub,
            event_type="created",
            new_plan_id="free",
            new_status="ACTIVE",
            notes="Default provisioned"
        )
        db.add(history)
        await db.commit()
        await db.refresh(sub)
        
        # Publish event
        await events.publish(events.BillingEvent(
            event_type="subscription.created",
            user_id=str(user_id),
            plan_id="free"
        ))
        
        return sub

    @classmethod
    async def has_entitlement(cls, db: AsyncSession, user_id: UUID, feature_name: str) -> bool:
        """
        Fast path check using in-memory cache, falling back to DB.
        """
        uid = str(user_id)
        if uid in cls._entitlement_cache:
            return cls._entitlement_cache[uid].get(feature_name, False)
            
        sub = await cls.get_user_subscription(db, user_id)
        if not sub:
            return False
            
        # If suspended or expired or cancelled, no entitlements
        if sub.status in ["SUSPENDED", "EXPIRED", "CANCELLED"]:
            return False
            
        plan = CommercialPlanRegistry.get(sub.plan_id)
        if not plan:
            return False
            
        # Update cache
        cls._entitlement_cache[uid] = plan.entitlements
        
        return plan.has_entitlement(feature_name)

    @classmethod
    async def has_entitlement_standalone(cls, user_id: str, feature_name: str) -> bool:
        """
        Standalone version for BudgetEngine that opens its own DB session.
        """
        if user_id in cls._entitlement_cache:
            return cls._entitlement_cache[user_id].get(feature_name, False)
            
        uid = UUID(user_id) if isinstance(user_id, str) else user_id
        async with AsyncSessionLocal() as session:
            return await cls.has_entitlement(session, uid, feature_name)
        
    @classmethod
    def invalidate_cache(cls, user_id: UUID) -> None:
        cls._entitlement_cache.pop(str(user_id), None)

    @classmethod
    async def change_plan(cls, db: AsyncSession, user_id: UUID, new_plan_id: str, new_status: str, provider_sub_id: Optional[str] = None) -> UserSubscription:
        """Changes the user's plan and logs history."""
        sub = await cls.get_user_subscription(db, user_id)
        if not sub:
            sub = await cls.provision_default_subscription(db, user_id)
            
        old_plan = sub.plan_id
        old_status = sub.status
        
        sub.plan_id = new_plan_id
        sub.status = new_status
        if provider_sub_id:
            sub.provider_subscription_id = provider_sub_id
            
        history = SubscriptionHistory(
            user_id=user_id,
            subscription=sub,
            event_type="upgraded" if new_plan_id != old_plan else "status_changed",
            previous_plan_id=old_plan,
            new_plan_id=new_plan_id,
            previous_status=old_status,
            new_status=new_status
        )
        db.add(history)
        await db.commit()
        
        cls.invalidate_cache(user_id)
        
        await events.publish(events.BillingEvent(
            event_type=f"subscription.{history.event_type}",
            user_id=str(user_id),
            plan_id=new_plan_id,
            previous_plan_id=old_plan
        ))
        
        return sub
