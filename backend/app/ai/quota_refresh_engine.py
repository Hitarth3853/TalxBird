"""
Quota Refresh Engine — Phase 4
================================
Executes quota refresh policies for every feature and every user.

Supports two refresh triggers:
  SCHEDULED — called by a periodic background job (future Celery task).
  LAZY      — called inline when a user activity is detected and the quota
              window has expired. This avoids the need for an always-on
              scheduler during Phase 4.

Supported quota_type values and their refresh behaviours:
  ROLLING_30D   : Window advances by 30 days from the last reset.
  ROLLING_7D    : Window advances by 7 days.
  BILLING_CYCLE : Resets to the start of the user's current billing period.
  MONTHLY       : Resets on the 1st of each month.
  WEEKLY        : Resets on Monday of each week.
  ANNUAL        : Resets on January 1.
  ONE_TIME      : Never refreshes.
  UNLIMITED     : No-op (no quota to reset).
  ENTERPRISE    : Custom policy defined in refresh_policy JSON (Phase 7 hook).
  PLACEHOLDER   : Treated as UNLIMITED during Phase 4.

All refresh events are written to QuotaRefreshLog for full auditability.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone, timedelta
from typing import Optional

from .quota_registry import QuotaRegistry
from .wallet_events import make_quota_refreshed_event, publish_sync

logger = logging.getLogger(__name__)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class QuotaRefreshEngine:
    """
    Stateless engine. All operations accept a DB session directly.
    The caller (WalletService) is responsible for transaction management.
    """

    @classmethod
    def needs_refresh(cls, quota_record, *, now: Optional[datetime] = None) -> bool:
        """
        Return True if the quota record's window has expired and a refresh
        is required before the next deduction.

        Called inline (LAZY trigger) to avoid requiring a scheduled job.
        """
        now = now or _utcnow()
        qt = (quota_record.quota_type or "UNLIMITED").upper()

        if qt in ("UNLIMITED", "ONE_TIME", "ENTERPRISE"):
            return False

        if quota_record.window_end is None:
            # No window set yet — needs initialization (treat as refresh needed).
            return True

        window_end = quota_record.window_end
        if window_end.tzinfo is None:
            window_end = window_end.replace(tzinfo=timezone.utc)

        return now >= window_end

    @classmethod
    def compute_next_window(
        cls,
        quota_type: str,
        refresh_interval_days: Optional[int] = None,
        now: Optional[datetime] = None,
    ):
        """
        Compute (window_start, window_end) for the new quota period.
        Returns a (datetime, datetime) tuple.
        """
        now = now or _utcnow()
        qt = (quota_type or "BILLING_CYCLE").upper()

        if qt == "ROLLING_30D":
            days = refresh_interval_days or 30
            return now, now + timedelta(days=days)

        if qt == "ROLLING_7D":
            days = refresh_interval_days or 7
            return now, now + timedelta(days=days)

        if qt in ("BILLING_CYCLE", "MONTHLY"):
            # Start on the 1st of the current month, end on the 1st of the next.
            start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            if now.month == 12:
                end = start.replace(year=now.year + 1, month=1)
            else:
                end = start.replace(month=now.month + 1)
            return start, end

        if qt == "WEEKLY":
            # Monday of the current week.
            start = (now - timedelta(days=now.weekday())).replace(
                hour=0, minute=0, second=0, microsecond=0
            )
            end = start + timedelta(weeks=1)
            return start, end

        if qt == "ANNUAL":
            start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
            end = start.replace(year=now.year + 1)
            return start, end

        # Fallback: 30-day rolling
        return now, now + timedelta(days=30)

    @classmethod
    def refresh(
        cls,
        quota_record,
        db_session,
        trigger: str = "LAZY",
        now: Optional[datetime] = None,
    ) -> Optional[object]:
        """
        Execute a refresh for ``quota_record`` and write an immutable
        ``QuotaRefreshLog`` entry.

        Must be called inside an active DB transaction (the caller commits).

        Returns the QuotaRefreshLog row, or None if no refresh was needed.
        """
        from app.models import QuotaRefreshLog  # local import avoids circular dep

        now = now or _utcnow()
        defn = QuotaRegistry.get(quota_record.feature_name)
        qt = (quota_record.quota_type or "UNLIMITED").upper()

        # UNLIMITED and ONE_TIME never refresh
        if qt in ("UNLIMITED", "ONE_TIME"):
            logger.debug(
                "[QuotaRefreshEngine] Skipping refresh for '%s' (type=%s).",
                quota_record.feature_name, qt,
            )
            return None

        refresh_interval = None
        if defn:
            raw = defn.refresh_interval_days.resolve(fallback=None)
            if isinstance(raw, int):
                refresh_interval = raw

        quota_before = quota_record.quota_used
        window_start, window_end = cls.compute_next_window(qt, refresh_interval, now)

        # Reset usage counter
        quota_record.quota_used = 0.0
        quota_record.grace_used = 0.0
        quota_record.window_start = window_start
        quota_record.window_end = window_end
        quota_record.last_refresh_at = now
        quota_record.next_refresh_at = window_end

        log = QuotaRefreshLog(
            quota_record_id=quota_record.id,
            user_id=quota_record.user_id,
            feature_name=quota_record.feature_name,
            refresh_trigger=trigger,
            quota_before=quota_before,
            quota_after=0.0,
            window_start=window_start,
            window_end=window_end,
            notes=f"Refresh triggered by {trigger} at {now.isoformat()}",
        )
        db_session.add(log)

        # Emit wallet event (fire-and-forget)
        event = make_quota_refreshed_event(
            user_id=str(quota_record.user_id) if quota_record.user_id else None,
            feature_name=quota_record.feature_name,
            quota_before=quota_before,
            quota_after=0.0,
            trigger=trigger,
            window_end=window_end,
        )
        publish_sync(event)

        logger.info(
            "[QuotaRefreshEngine] Refreshed quota for user=%s feature=%s trigger=%s window=[%s, %s]",
            quota_record.user_id, quota_record.feature_name, trigger,
            window_start.isoformat(), window_end.isoformat(),
        )
        return log
