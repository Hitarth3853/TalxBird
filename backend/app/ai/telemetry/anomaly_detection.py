import logging
import uuid
from typing import Dict, Any, Optional, List
from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import AnomalyEvent, ExecutionTelemetry, AIWallet, LedgerTransaction
from app.ai.registry.bi_registry import BIRegistry

logger = logging.getLogger(__name__)

class AnomalyDetectionFramework:
    """
    Phase 8: Anomaly Detection
    Scans recent telemetry to detect spikes in usage, sudden failures, or suspicious budget activity.
    """

    @classmethod
    async def scan_for_token_spikes(cls, session: AsyncSession, agent_name: str, window_minutes: int = 60) -> Optional[AnomalyEvent]:
        """Detects if the last N minutes of token usage spiked significantly above historical average."""
        bi_rules = BIRegistry.get_rules()
        if bi_rules.spike_threshold_percent.is_placeholder:
            # If threshold is placeholder, skip detection to respect configuration boundaries
            return None
            
        threshold_pct = float(bi_rules.spike_threshold_percent.value)
        
        now = datetime.now(timezone.utc)
        recent_window = now - timedelta(minutes=window_minutes)
        baseline_window = now - timedelta(days=7) # Historical baseline over a week
        
        # 1. Get Baseline Averages (Per hour)
        res_base = await session.execute(
            select(func.sum(ExecutionTelemetry.estimated_tokens))
            .where(
                ExecutionTelemetry.agent_name == agent_name,
                ExecutionTelemetry.timestamp >= baseline_window,
                ExecutionTelemetry.timestamp < recent_window
            )
        )
        total_baseline_tokens = res_base.scalar() or 0
        baseline_hours = (7 * 24) - (window_minutes / 60)
        baseline_hourly_avg = total_baseline_tokens / max(baseline_hours, 1)
        
        # 2. Get Recent Window Total
        res_recent = await session.execute(
            select(func.sum(ExecutionTelemetry.estimated_tokens))
            .where(
                ExecutionTelemetry.agent_name == agent_name,
                ExecutionTelemetry.timestamp >= recent_window
            )
        )
        recent_tokens = res_recent.scalar() or 0
        
        # 3. Compare
        hourly_recent = recent_tokens * (60 / window_minutes)
        if baseline_hourly_avg > 0:
            spike_pct = ((hourly_recent - baseline_hourly_avg) / baseline_hourly_avg) * 100.0
            
            if spike_pct >= threshold_pct:
                event = AnomalyEvent(
                    entity_id=uuid.uuid4(), # System level anomaly
                    entity_type='SYSTEM',
                    metric_name=f'token_spike_{agent_name}',
                    metric_value=spike_pct,
                    threshold_value=threshold_pct,
                    severity='HIGH',
                    recommendation=f"Usage for {agent_name} spiked {spike_pct:.1f}%. Recommend enforcing Context Compression or Rate Limiting."
                )
                session.add(event)
                await session.flush()
                return event
                
        return None
