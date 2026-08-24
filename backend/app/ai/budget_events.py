"""
BudgetDecisionEvent Bus
========================
Publishes an internal budget decision event for **every** AI request,
including during Phase 2 shadow-enforcement mode where no request is
actually rejected.

Why emit during shadow mode?
  The frontend WebSocket channels and the Phase 6/8 analytics pipeline
  subscribe to these events NOW so the entire observability stack is wired
  and battle-tested before hard enforcement ever activates (Phase 2C).

Event channels:
  ``budget.decision.{agent_name}``   – per-agent firehose
  ``budget.decision.all``            – global firehose (analytics / BI)
  ``budget.decision.user.{user_id}`` – per-user channel (frontend toasts)

Phase 2 note:
  In-process pub/sub is used here (a lightweight asyncio Queue map) so there
  are zero external dependencies. Phase 6 will migrate hot paths to the Celery
  event bus or a dedicated message broker without changing the publisher API.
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
class BudgetDecisionEvent:
    """
    Emitted by the BudgetEngine for every evaluation — approved or rejected,
    shadow mode or enforced.
    """
    # Core identity
    request_id: str
    user_id: Optional[str]
    organization_id: Optional[str]
    agent_name: str
    feature_name: str

    # Decision
    decision_code: str   # APPROVED | COMPRESS_CONTEXT | DOWNGRADE_MODEL | ... | REJECT_WALLET
    shadow_mode: bool    # True → observed only, no enforcement

    # Model selection
    provider: Optional[str]
    model: Optional[str]
    fallback_used: bool = False

    # Cost estimates
    estimated_input_tokens: Optional[int] = None
    estimated_output_tokens: Optional[int] = None
    estimated_cost_usd: Optional[float] = None

    # Wallet state at decision time
    wallet_balance: Optional[float] = None
    grace_allowance_used: bool = False

    # Context
    context_configuration: Optional[Dict[str, Any]] = None
    compression_applied: bool = False
    compression_ratio: Optional[float] = None

    # Phase 3 Observability
    optimization_attempts: Optional[List[str]] = None
    decision_reasoning: Optional[str] = None
    recommendation_payload: Optional[Dict[str, Any]] = None
    grace_policy_applied: Optional[Dict[str, Any]] = None

    # Metadata
    resource_profile_version: str = "PLACEHOLDER"
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    def as_dict(self) -> Dict[str, Any]:
        return asdict(self)

    @property
    def channel_agent(self) -> str:
        return f"budget.decision.{self.agent_name}"

    @property
    def channel_user(self) -> str:
        return f"budget.decision.user.{self.user_id}" if self.user_id else "budget.decision.user.anonymous"

    CHANNEL_ALL = "budget.decision.all"


# ---------------------------------------------------------------------------
# In-process pub/sub broker (Phase 2 implementation)
# ---------------------------------------------------------------------------

_subscribers: Dict[str, List[Callable]] = {}
_lock = asyncio.Lock()


async def subscribe(channel: str, handler: Callable[[BudgetDecisionEvent], Any]) -> None:
    """Register an async or sync handler on a named channel."""
    async with _lock:
        _subscribers.setdefault(channel, []).append(handler)
    logger.debug("[BudgetEventBus] Handler registered on channel '%s'", channel)


async def publish(event: BudgetDecisionEvent) -> None:
    """
    Publish a BudgetDecisionEvent to all relevant channels.
    Handlers are called fire-and-forget; exceptions are caught and logged.
    """
    channels = [
        BudgetDecisionEvent.CHANNEL_ALL,
        event.channel_agent,
        event.channel_user,
    ]

    async with _lock:
        handlers_by_channel = {c: list(_subscribers.get(c, [])) for c in channels}

    for channel, handlers in handlers_by_channel.items():
        for handler in handlers:
            try:
                result = handler(event)
                if asyncio.iscoroutine(result):
                    await result
            except Exception as exc:  # noqa: BLE001
                logger.error(
                    "[BudgetEventBus] Handler error on channel '%s': %s", channel, exc
                )

    logger.debug(
        "[BudgetEventBus] Event published — agent=%s decision=%s shadow=%s request_id=%s",
        event.agent_name,
        event.decision_code,
        event.shadow_mode,
        event.request_id,
    )


def publish_sync(event: BudgetDecisionEvent) -> None:
    """
    Synchronous wrapper for contexts where an event loop is already running.
    Uses ``asyncio.ensure_future`` if a loop is running, otherwise falls back
    to ``asyncio.run``.
    """
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.ensure_future(publish(event))
        else:
            loop.run_until_complete(publish(event))
    except RuntimeError:
        logger.warning(
            "[BudgetEventBus] No running event loop found. "
            "Event dropped: %s / %s",
            event.agent_name, event.decision_code
        )

# ---------------------------------------------------------------------------
# Execution Completed Event (Phase 6)
# ---------------------------------------------------------------------------

@dataclass
class ExecutionCompletedEvent:
    """
    Emitted after actual LLM execution finishes and actual metrics are known.
    """
    contract_id: str
    user_id: Optional[str]
    agent_name: str
    
    provider: Optional[str]
    model: Optional[str]
    
    estimated_cost_usd: float
    actual_cost_usd: float
    
    estimated_tokens: int
    actual_tokens: int
    
    latency_ms: int
    
    success: bool
    fallback_used: bool
    cache_hit: bool
    
    context_features: Optional[Dict[str, Any]] = None
    
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

_completed_subscribers: Dict[str, List[Callable]] = {}

async def subscribe_completed(channel: str, handler: Callable[[ExecutionCompletedEvent], Any]) -> None:
    async with _lock:
        _completed_subscribers.setdefault(channel, []).append(handler)

async def publish_completed(event: ExecutionCompletedEvent) -> None:
    async with _lock:
        handlers = list(_completed_subscribers.get("execution.completed.all", []))
        
    for h in handlers:
        try:
            if asyncio.iscoroutinefunction(h):
                asyncio.create_task(h(event))
            else:
                h(event)
        except Exception as e:
            logger.error(f"Error in execution completed handler: {e}")

def publish_completed_sync(event: ExecutionCompletedEvent) -> None:
    try:
        loop = asyncio.get_event_loop()
        if loop.is_running():
            asyncio.ensure_future(publish_completed(event))
        else:
            loop.run_until_complete(publish_completed(event))
    except RuntimeError:
        logger.warning("[BudgetEventBus] No event loop - completed event dropped.")

# ---------------------------------------------------------------------------
# Phase 0.5 Observability Events (Routing & Schema)
# ---------------------------------------------------------------------------

async def publish_routing_event(request_id: str, selected_model_id: str, reason: str) -> None:
    """Publish a routing decision event for observability."""
    logger.info(f"[BudgetEventBus] Routing Event: {request_id} -> {selected_model_id} ({reason})")

async def publish_schema_validation_event(schema_name: str, passed: bool, errors: Optional[List[str]] = None) -> None:
    """Publish a schema validation event for observability."""
    logger.info(f"[BudgetEventBus] Schema Validation: {schema_name} Passed={passed} Errors={errors}")
