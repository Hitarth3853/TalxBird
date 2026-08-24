"""
Wallet Event Bus — Phase 4
===========================
Publishes internal wallet lifecycle events for every credit movement.

Events emitted:
    wallet.reserved      — Credits locked before LLM execution.
    wallet.settled       — Credits permanently deducted after execution.
    wallet.refunded      — Reserved credits returned (failure / cache-hit).
    wallet.expired       — Abandoned reservation auto-refunded.
    wallet.grace_applied — Overdraft processed under grace policy.
    wallet.state_changed — Wallet state transition (e.g., ACTIVE -> GRACE).
    wallet.quota_deducted  — Feature quota unit consumed.
    wallet.quota_refreshed — Feature quota reset.
    wallet.purchased     — User credit purchase completed.
    wallet.promotional_granted — Promotional credits granted.

Channels:
    wallet.{event_type}            — global event feed
    wallet.{event_type}.{user_id}  — per-user feed (frontend / analytics)

Phase 4 uses in-process pub/sub (same pattern as BudgetEventBus).
Phase 6 will migrate hot paths to Celery / broker without changing publisher API.
"""
from __future__ import annotations

import asyncio
import logging
import uuid
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Event dataclass
# ---------------------------------------------------------------------------

@dataclass
class WalletEvent:
    """
    Emitted for every credit movement in the AI Wallet system.
    Consumed by analytics, frontend toasts, and Phase 8 BI dashboards.
    """
    event_type: str               # e.g., reserved | settled | refunded | expired
    user_id: Optional[str]
    wallet_id: Optional[str]
    amount: float                 # credits involved (positive = addition, negative = deduction)
    feature_name: str
    transaction_id: Optional[str] = None     # LedgerTransaction.id
    reservation_id: Optional[str] = None     # LedgerTransaction RESERVE row id
    contract_id: Optional[str] = None        # ExecutionContract.id
    wallet_balance_after: Optional[float] = None
    available_credits_after: Optional[float] = None
    reserved_credits_after: Optional[float] = None
    wallet_state: Optional[str] = None
    notes: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    event_id: str = field(default_factory=lambda: str(uuid.uuid4()))

    CHANNEL_ALL = "wallet.all"

    @property
    def channel_typed(self) -> str:
        return f"wallet.{self.event_type}"

    @property
    def channel_user(self) -> str:
        return f"wallet.{self.event_type}.{self.user_id}" if self.user_id else f"wallet.{self.event_type}.anonymous"

    def as_dict(self) -> Dict[str, Any]:
        return asdict(self)


# ---------------------------------------------------------------------------
# In-process pub/sub broker
# ---------------------------------------------------------------------------

_subscribers: Dict[str, List[Callable]] = {}
_lock = asyncio.Lock()


async def subscribe(channel: str, handler: Callable[[WalletEvent], Any]) -> None:
    """Register an async or sync handler on a named channel."""
    async with _lock:
        _subscribers.setdefault(channel, []).append(handler)
    logger.debug("[WalletEventBus] Handler registered on channel '%s'", channel)


async def publish(event: WalletEvent) -> None:
    """
    Publish a WalletEvent to all relevant channels.
    Fire-and-forget; exceptions are caught and logged.
    """
    channels = [
        WalletEvent.CHANNEL_ALL,
        event.channel_typed,
        event.channel_user,
    ]
    async with _lock:
        handlers = {c: list(_subscribers.get(c, [])) for c in channels}

    for channel, hs in handlers.items():
        for handler in hs:
            try:
                result = handler(event)
                if asyncio.iscoroutine(result):
                    await result
            except Exception as exc:
                logger.error("[WalletEventBus] Handler error on '%s': %s", channel, exc)

    logger.debug(
        "[WalletEventBus] Event published — type=%s user=%s amount=%+.4f feature=%s",
        event.event_type, event.user_id, event.amount, event.feature_name,
    )


def publish_sync(event: WalletEvent) -> None:
    """Synchronous wrapper — schedules publication on any running event loop."""
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.ensure_future(publish(event))
        else:
            loop.run_until_complete(publish(event))
    except RuntimeError:
        logger.warning(
            "[WalletEventBus] No event loop — event dropped: type=%s user=%s",
            event.event_type, event.user_id,
        )


# ---------------------------------------------------------------------------
# Convenience factories (one per event type)
# ---------------------------------------------------------------------------

def make_reserved_event(user_id, wallet_id, amount, feature_name, transaction_id,
                         reservation_id, contract_id, balance_after, available_after,
                         reserved_after, wallet_state) -> WalletEvent:
    return WalletEvent(
        event_type="reserved", user_id=user_id, wallet_id=wallet_id,
        amount=-amount, feature_name=feature_name,
        transaction_id=transaction_id, reservation_id=reservation_id,
        contract_id=contract_id, wallet_balance_after=balance_after,
        available_credits_after=available_after, reserved_credits_after=reserved_after,
        wallet_state=wallet_state,
    )


def make_settled_event(user_id, wallet_id, amount, feature_name, transaction_id,
                        reservation_id, contract_id, balance_after, available_after,
                        reserved_after, wallet_state) -> WalletEvent:
    return WalletEvent(
        event_type="settled", user_id=user_id, wallet_id=wallet_id,
        amount=-amount, feature_name=feature_name,
        transaction_id=transaction_id, reservation_id=reservation_id,
        contract_id=contract_id, wallet_balance_after=balance_after,
        available_credits_after=available_after, reserved_credits_after=reserved_after,
        wallet_state=wallet_state,
    )


def make_refunded_event(user_id, wallet_id, amount, feature_name, transaction_id,
                         reservation_id, contract_id, reason, balance_after,
                         available_after, reserved_after, wallet_state) -> WalletEvent:
    return WalletEvent(
        event_type="refunded", user_id=user_id, wallet_id=wallet_id,
        amount=+amount, feature_name=feature_name,
        transaction_id=transaction_id, reservation_id=reservation_id,
        contract_id=contract_id, notes=reason,
        wallet_balance_after=balance_after, available_credits_after=available_after,
        reserved_credits_after=reserved_after, wallet_state=wallet_state,
    )


def make_expired_event(user_id, wallet_id, amount, feature_name, reservation_id,
                        balance_after, available_after, reserved_after) -> WalletEvent:
    return WalletEvent(
        event_type="expired", user_id=user_id, wallet_id=wallet_id,
        amount=+amount, feature_name=feature_name,
        reservation_id=reservation_id,
        notes="Reservation expired and auto-refunded.",
        wallet_balance_after=balance_after, available_credits_after=available_after,
        reserved_credits_after=reserved_after,
    )


def make_grace_applied_event(user_id, wallet_id, amount, feature_name, contract_id,
                               overdraft_amount, grace_limit) -> WalletEvent:
    return WalletEvent(
        event_type="grace_applied", user_id=user_id, wallet_id=wallet_id,
        amount=-amount, feature_name=feature_name, contract_id=contract_id,
        notes=f"Grace overdraft applied: {overdraft_amount:.4f} of {grace_limit:.4f} limit.",
    )


def make_quota_deducted_event(user_id, feature_name, amount_deducted, quota_remaining) -> WalletEvent:
    return WalletEvent(
        event_type="quota_deducted", user_id=user_id, wallet_id=None,
        amount=-amount_deducted, feature_name=feature_name,
        metadata={"quota_remaining": quota_remaining},
    )


def make_quota_refreshed_event(user_id, feature_name, quota_before, quota_after,
                                 trigger, window_end) -> WalletEvent:
    return WalletEvent(
        event_type="quota_refreshed", user_id=user_id, wallet_id=None,
        amount=quota_after - quota_before, feature_name=feature_name,
        notes=f"Quota refreshed via {trigger}.",
        metadata={"quota_before": quota_before, "quota_after": quota_after, "window_end": str(window_end)},
    )
