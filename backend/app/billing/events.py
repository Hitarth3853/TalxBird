"""
Billing Events
==============
Publishes billing lifecycle events for analytics and downstream systems.
Events:
- subscription.created
- subscription.renewed
- subscription.upgraded
- subscription.downgraded
- subscription.canceled
- subscription.expired
- trial.started
- trial.expired
- invoice.paid
- invoice.failed
"""
from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional

logger = logging.getLogger(__name__)

@dataclass
class BillingEvent:
    event_type: str
    user_id: str
    organization_id: Optional[str] = None
    
    plan_id: Optional[str] = None
    previous_plan_id: Optional[str] = None
    
    amount_cents: Optional[int] = None
    currency: Optional[str] = None
    
    metadata: Dict[str, Any] = field(default_factory=dict)
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    @property
    def channel_global(self) -> str:
        return "billing.all"
        
    @property
    def channel_typed(self) -> str:
        return f"billing.{self.event_type}"
        
    @property
    def channel_user(self) -> str:
        return f"billing.user.{self.user_id}"

_subscribers: Dict[str, List[Callable]] = {}
_lock = asyncio.Lock()

async def subscribe(channel: str, handler: Callable[[BillingEvent], Any]) -> None:
    async with _lock:
        _subscribers.setdefault(channel, []).append(handler)

async def publish(event: BillingEvent) -> None:
    channels = [event.channel_global, event.channel_typed, event.channel_user]
    async with _lock:
        handlers_by_channel = {c: list(_subscribers.get(c, [])) for c in channels}

    for channel, handlers in handlers_by_channel.items():
        for handler in handlers:
            try:
                result = handler(event)
                if asyncio.iscoroutine(result):
                    await result
            except Exception as exc:
                logger.error("[BillingEventBus] Handler error on channel '%s': %s", channel, exc)

    logger.debug("[BillingEventBus] Published %s for user %s", event.event_type, event.user_id)
