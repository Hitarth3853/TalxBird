import asyncio
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models import ExecutionTelemetry
from app.ai.budget_events import ExecutionCompletedEvent
from app.ai.budget_events import subscribe_completed as subscribe_budget
from app.ai.wallet_events import WalletEvent
from app.ai.wallet_events import subscribe as subscribe_wallet
from app.billing.events import BillingEvent
from app.billing.events import subscribe as subscribe_billing

logger = logging.getLogger(__name__)

class TelemetryIntelligencePipeline:
    """
    Consumes events from all event buses and aggregates them into the ExecutionTelemetry 
    table for Phase 6 optimization and learning.
    """
    
    _initialized: bool = False
    _queue: asyncio.Queue = asyncio.Queue()
    _task: asyncio.Task = None

    @classmethod
    async def start(cls) -> None:
        """Initialize subscriptions and start the background processor."""
        if cls._initialized:
            return
            
        logger.info("[TelemetryPipeline] Initializing Intelligence Pipeline subscriptions...")
        
        # Subscribe to AI Execution Events
        await subscribe_budget("execution.completed.all", cls._on_budget_event)
        
        # Subscribe to Wallet Events
        await subscribe_wallet("wallet.all", cls._on_wallet_event)
        
        # Subscribe to Billing Events
        await subscribe_billing("billing.all", cls._on_billing_event)
        
        cls._task = asyncio.create_task(cls._process_queue())
        cls._initialized = True
        logger.info("[TelemetryPipeline] Started successfully.")

    @classmethod
    async def _on_budget_event(cls, event: ExecutionCompletedEvent) -> None:
        """Handle execution completed events from the AI Gateway."""
        await cls._queue.put(("budget", event))

    @classmethod
    async def _on_wallet_event(cls, event: WalletEvent) -> None:
        """Handle wallet transaction events."""
        await cls._queue.put(("wallet", event))

    @classmethod
    async def _on_billing_event(cls, event: BillingEvent) -> None:
        """Handle subscription and billing events."""
        await cls._queue.put(("billing", event))

    @classmethod
    async def _process_queue(cls) -> None:
        """Background worker that flushes events to DB."""
        while True:
            try:
                source, event = await cls._queue.get()
                await cls._process_event(source, event)
                cls._queue.task_done()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"[TelemetryPipeline] Error processing event: {e}", exc_info=True)

    @classmethod
    async def _process_event(cls, source: str, event: Any) -> None:
        """
        Process the generic event. In a production system, this could batch inserts.
        """
        if source == "budget":
            await cls._handle_budget_event(event)
        elif source == "wallet":
            # For Phase 6, wallet and billing events could just be logged or sent to a time-series DB.
            # We'll just log them here for now to prove ingestion.
            pass
        elif source == "billing":
            pass

    @classmethod
    async def _handle_budget_event(cls, event: ExecutionCompletedEvent) -> None:
        async with AsyncSessionLocal() as session:
            try:
                telemetry = ExecutionTelemetry(
                    user_id=event.user_id,
                    contract_id=event.contract_id,
                    agent_name=event.agent_name,
                    provider_used=event.provider or "unknown",
                    model_used=event.model or "unknown",
                    estimated_cost_usd=event.estimated_cost_usd,
                    actual_cost_usd=event.actual_cost_usd,
                    estimated_tokens=event.estimated_tokens,
                    actual_tokens=event.actual_tokens,
                    latency_ms=event.latency_ms,
                    cache_hit=event.cache_hit,
                    fallback_triggered=event.fallback_used,
                    success=event.success,
                    context_features_used=event.context_features
                )
                session.add(telemetry)
                await session.commit()
            except Exception as e:
                logger.error(f"[TelemetryPipeline] Failed to save telemetry for contract {event.contract_id}: {e}")
                await session.rollback()
