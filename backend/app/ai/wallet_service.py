"""
AI Wallet Service — Phase 4
============================
The single authority for all AI Credit movements on the TalxBird platform.

Every credit mutation (reservation, settlement, refund, purchase, grant, grace
usage, quota deduction) MUST flow through this class. Raw wallet columns must
never be written directly from route handlers or other service layers.

Design principles
-----------------
1. Optimistic locking: Every balance mutation reads ``version``, increments it,
   and relies on the DB to reject concurrent writes with a stale version.
   Callers receive a ``WalletConflictError`` and may retry.
2. Reservation expiry: Reservations carry an ``expires_at`` timestamp.
   ``WalletService.expire_stale_reservations()`` is called by a periodic task
   (or lazily before any new reservation) to auto-refund abandoned in-flight
   reservations.
3. Complete auditability: Every balance change writes an immutable
   ``LedgerTransaction`` row and publishes a ``WalletEvent``.
4. Lazy quota refresh: Before deducting from a feature quota, the engine
   checks whether the quota window has expired and refreshes it in the same
   transaction if needed.
5. Shadow mode compatibility: When ``BUDGET_ENGINE_SHADOW_MODE=true``,
   ``reserve()`` / ``settle()`` / ``refund()`` are still called but write
   ``shadow_usage``-type ledger rows and never modify the actual balance
   columns. The wallet balance remains at 0 / default.

Credit conversion
-----------------
The credit-to-USD ratio is PLACEHOLDER until Phase 8.
Current formula: 1 credit = $0.01 USD  (i.e., 100 credits per $1).
This is stored in ``CREDITS_PER_USD`` and must be replaced in Phase 8 via
the Production AI Configuration.
"""
from __future__ import annotations

import logging
import os
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone, timedelta
from typing import Optional

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.security.secrets_manager import SecretsManager

from app.database import AsyncSessionLocal
from app.models import AIWallet, LedgerTransaction, FeatureQuotaRecord
from .wallet_events import (
    publish_sync,
    make_reserved_event, make_settled_event, make_refunded_event,
    make_expired_event, make_grace_applied_event,
    make_quota_deducted_event,
)
from .quota_registry import QuotaRegistry
from .quota_refresh_engine import QuotaRefreshEngine
from app.ai.department_budget_engine import DepartmentBudgetEngine

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants & Configuration (PLACEHOLDER until Phase 8)
# ---------------------------------------------------------------------------

CREDITS_PER_USD: float = 100.0          # 1 credit = $0.01 USD
SHADOW_MODE: bool = SecretsManager.get_secret("BUDGET_ENGINE_SHADOW_MODE", "false").lower() == "true"

# Reservation expiry: abandoned reservations older than this are auto-refunded.
RESERVATION_TTL_SECONDS: int = 1800     # 30 minutes


# ---------------------------------------------------------------------------
# Custom exceptions
# ---------------------------------------------------------------------------

class WalletNotFoundError(RuntimeError):
    pass

class WalletConflictError(RuntimeError):
    """Raised when an optimistic lock conflict is detected."""
    pass

class InsufficientCreditsError(RuntimeError):
    pass


# ---------------------------------------------------------------------------
# Snapshot dataclasses (read-only view returned to callers)
# ---------------------------------------------------------------------------

@dataclass
class WalletSnapshot:
    """
    Read-only view of wallet state returned by ``get_wallet_snapshot()``.
    ``available_credits`` is the only field callers should use for budget checks.
    """
    wallet_id: str
    user_id: str
    wallet_state: str
    balance_credits: float
    reserved_credits: float
    grace_credits: float
    promotional_credits: float
    lifetime_consumed: float
    available_credits: float             # balance_credits - reserved_credits
    version: int
    last_refresh_at: Optional[datetime]
    next_refresh_at: Optional[datetime]


@dataclass
class QuotaSnapshot:
    """Read-only view of a feature quota record returned to callers."""
    feature_name: str
    quota_type: str
    quota_limit: Optional[float]         # None = UNLIMITED
    quota_used: float
    quota_remaining: Optional[float]     # None = UNLIMITED
    is_unlimited: bool
    is_exhausted: bool
    has_grace: bool
    grace_used: float
    window_start: Optional[datetime]
    window_end: Optional[datetime]
    needs_refresh: bool


@dataclass
class ReservationResult:
    """Returned by ``reserve()``."""
    reservation_id: str
    transaction_id: str
    amount_reserved: float
    wallet_snapshot: WalletSnapshot
    is_shadow: bool = False


@dataclass
class SettlementResult:
    """Returned by ``settle()``."""
    settlement_transaction_id: str
    amount_settled: float
    delta_refunded: float                # Amount returned if actual < reserved
    wallet_snapshot: WalletSnapshot
    is_shadow: bool = False


# ---------------------------------------------------------------------------
# WalletService
# ---------------------------------------------------------------------------

class WalletService:
    """
    Central authority for all AI Credit operations.
    All public methods are async and operate inside their own DB transactions.
    """

    # -------------------------------------------------------------------------
    # Wallet reads
    # -------------------------------------------------------------------------

    @classmethod
    async def get_wallet_snapshot(cls, user_id: str) -> WalletSnapshot:
        """
        Return the current WalletSnapshot for a user.
        Creates the wallet lazily if it does not yet exist.
        """
        async with AsyncSessionLocal() as session:
            wallet = await cls._get_or_create_wallet(session, user_id)
            return cls._to_snapshot(wallet)

    @classmethod
    async def get_available_balance_usd(cls, user_id: str) -> float:
        """
        Return the available balance in USD (for Decision Matrix comparison).
        available_credits / CREDITS_PER_USD
        In shadow mode returns inf so no executions are ever blocked.
        """
        if SHADOW_MODE:
            return float("inf")
        snap = await cls.get_wallet_snapshot(user_id)
        return snap.available_credits / CREDITS_PER_USD

    @classmethod
    async def check_feature_quota(cls, user_id: str, feature_name: str) -> QuotaSnapshot:
        """
        Return the current QuotaSnapshot for a user/feature pair.
        Applies lazy refresh inline if the quota window has expired.
        """
        async with AsyncSessionLocal() as session:
            async with session.begin():
                quota = await cls._get_or_create_quota(session, user_id, feature_name)

                # Lazy refresh
                if QuotaRefreshEngine.needs_refresh(quota):
                    QuotaRefreshEngine.refresh(quota, session, trigger="LAZY")

                return cls._to_quota_snapshot(quota)

    # -------------------------------------------------------------------------
    # Credit lifecycle: Reserve → Settle | Refund
    # -------------------------------------------------------------------------

    @classmethod
    async def reserve(
        cls,
        user_id: str,
        estimated_cost_usd: float,
        contract_id: Optional[str],
        feature_name: str,
    ) -> ReservationResult:
        """
        Lock credits for an in-flight execution.

        Steps:
          1. Expire any stale reservations first.
          2. Load wallet with optimistic locking.
          3. Check available balance (shadow mode: always passes).
          4. Write LedgerTransaction(type=RESERVE, state=ACTIVE).
          5. Increment reserved_credits on wallet.
          6. Publish wallet.reserved event.

        Returns a ReservationResult containing the reservation_id for later
        settlement or refund.
        """
        amount_credits = estimated_cost_usd * CREDITS_PER_USD

        async with AsyncSessionLocal() as session:
            async with session.begin():
                # Expire stale reservations before checking balance
                await cls._expire_stale_reservations(session, user_id)

                wallet = await cls._get_or_create_wallet(session, user_id)

                available = wallet.balance_credits - wallet.reserved_credits

                if not SHADOW_MODE and available < amount_credits:
                    if wallet.grace_credits < amount_credits - available:
                        raise InsufficientCreditsError(
                            f"Insufficient credits: available={available:.2f} "
                            f"required={amount_credits:.2f}"
                        )

                reservation_id = uuid.uuid4()
                expires_at = datetime.now(timezone.utc) + timedelta(seconds=RESERVATION_TTL_SECONDS)

                tx_type = "shadow_usage" if SHADOW_MODE else "RESERVE"
                tx = LedgerTransaction(
                    id=uuid.uuid4(),
                    wallet_id=wallet.id,
                    user_id=uuid.UUID(user_id) if user_id else None,
                    transaction_type=tx_type,
                    amount=-amount_credits,
                    feature_name=feature_name,
                    contract_id=uuid.UUID(contract_id) if contract_id else None,
                    reservation_id=reservation_id,
                    reservation_state="ACTIVE" if not SHADOW_MODE else None,
                    expires_at=expires_at if not SHADOW_MODE else None,
                    estimated_cost=estimated_cost_usd,
                    notes=f"{'Shadow r' if SHADOW_MODE else 'R'}eservation for {feature_name}",
                )
                session.add(tx)

                if not SHADOW_MODE:
                    # Optimistic lock: increment version
                    new_version = wallet.version + 1
                    result = await session.execute(
                        update(AIWallet)
                        .where(AIWallet.id == wallet.id, AIWallet.version == wallet.version)
                        .values(
                            reserved_credits=wallet.reserved_credits + amount_credits,
                            version=new_version,
                        )
                    )
                    if result.rowcount == 0:
                        raise WalletConflictError(
                            f"Optimistic lock conflict on wallet for user {user_id}. Please retry."
                        )
                    wallet.reserved_credits += amount_credits
                    wallet.version = new_version

                snap = cls._to_snapshot(wallet)

        publish_sync(make_reserved_event(
            user_id=user_id, wallet_id=str(wallet.id),
            amount=amount_credits, feature_name=feature_name,
            transaction_id=str(tx.id), reservation_id=str(reservation_id),
            contract_id=contract_id,
            balance_after=snap.balance_credits,
            available_after=snap.available_credits,
            reserved_after=snap.reserved_credits,
            wallet_state=snap.wallet_state,
        ))

        logger.info(
            "[WalletService] Reserved %.4f credits for user=%s feature=%s contract=%s shadow=%s",
            amount_credits, user_id, feature_name, contract_id, SHADOW_MODE,
        )
        return ReservationResult(
            reservation_id=str(reservation_id),
            transaction_id=str(tx.id),
            amount_reserved=amount_credits,
            wallet_snapshot=snap,
            is_shadow=SHADOW_MODE,
        )

    @classmethod
    async def settle(
        cls,
        reservation_id: str,
        actual_cost_usd: float,
        contract_id: Optional[str] = None,
        provider: Optional[str] = None,
        model: Optional[str] = None,
        actual_input_tokens: int = 0,
        actual_output_tokens: int = 0,
    ) -> SettlementResult:
        """
        Finalise a reservation after successful execution.

        Steps:
          1. Load the RESERVE transaction by reservation_id.
          2. Compute delta (reserved - actual); build SETTLE tx.
          3. Deduct from balance_credits, release reserved_credits.
          4. If actual < reserved: write a partial REFUND for the delta.
          5. Update quota usage.
          6. Publish wallet.settled event.
        """
        actual_credits = actual_cost_usd * CREDITS_PER_USD

        async with AsyncSessionLocal() as session:
            async with session.begin():
                # Load reservation row
                res = await session.execute(
                    select(LedgerTransaction).where(
                        LedgerTransaction.reservation_id == uuid.UUID(reservation_id),
                        LedgerTransaction.transaction_type.in_(["RESERVE", "shadow_usage"]),
                    )
                )
                reserve_tx: Optional[LedgerTransaction] = res.scalar_one_or_none()

                if reserve_tx is None:
                    logger.warning(
                        "[WalletService] settle() called with unknown reservation_id=%s — no-op.",
                        reservation_id,
                    )
                    # Return a dummy result in shadow/no-op cases
                    snap = await cls.get_wallet_snapshot(
                        str(reserve_tx.user_id) if reserve_tx else "unknown"
                    )
                    return SettlementResult(
                        settlement_transaction_id=str(uuid.uuid4()),
                        amount_settled=actual_credits,
                        delta_refunded=0.0,
                        wallet_snapshot=snap,
                        is_shadow=SHADOW_MODE,
                    )

                reserved_credits = abs(reserve_tx.amount)
                delta = reserved_credits - actual_credits  # > 0 means we over-reserved

                wallet = await cls._get_or_create_wallet(session, str(reserve_tx.user_id))
                settle_id = uuid.uuid4()

                settle_tx = LedgerTransaction(
                    id=settle_id,
                    wallet_id=wallet.id,
                    user_id=reserve_tx.user_id,
                    transaction_type="SETTLE" if not SHADOW_MODE else "shadow_usage",
                    amount=-actual_credits,
                    feature_name=reserve_tx.feature_name,
                    contract_id=uuid.UUID(contract_id) if contract_id else reserve_tx.contract_id,
                    reservation_id=uuid.UUID(reservation_id),
                    settlement_id=settle_id,
                    reservation_state="SETTLED",
                    provider=provider,
                    model=model,
                    input_tokens=actual_input_tokens,
                    output_tokens=actual_output_tokens,
                    cost_usd=actual_cost_usd,
                    notes=f"Settlement for reservation {reservation_id}",
                )
                session.add(settle_tx)

                if not SHADOW_MODE:
                    new_version = wallet.version + 1
                    result = await session.execute(
                        update(AIWallet)
                        .where(AIWallet.id == wallet.id, AIWallet.version == wallet.version)
                        .values(
                            balance_credits=AIWallet.balance_credits - actual_credits,
                            reserved_credits=AIWallet.reserved_credits - reserved_credits,
                            total_consumed=AIWallet.total_consumed + actual_credits,
                            lifetime_consumed=AIWallet.lifetime_consumed + actual_credits,
                            version=new_version,
                        )
                    )
                    if result.rowcount == 0:
                        raise WalletConflictError("Optimistic lock conflict during settle.")
                    wallet.balance_credits -= actual_credits
                    wallet.reserved_credits -= reserved_credits
                    wallet.lifetime_consumed += actual_credits
                    wallet.version = new_version

                    # Mark reserve row as settled
                    await session.execute(
                        update(LedgerTransaction)
                        .where(LedgerTransaction.reservation_id == uuid.UUID(reservation_id),
                               LedgerTransaction.transaction_type == "RESERVE")
                        .values(reservation_state="SETTLED")
                    )

                # Deduct feature quota
                await cls._deduct_feature_quota(session, str(reserve_tx.user_id),
                                                 reserve_tx.feature_name, 1.0)

                snap = cls._to_snapshot(wallet)

        publish_sync(make_settled_event(
            user_id=str(reserve_tx.user_id), wallet_id=str(wallet.id),
            amount=actual_credits, feature_name=reserve_tx.feature_name,
            transaction_id=str(settle_id), reservation_id=reservation_id,
            contract_id=contract_id,
            balance_after=snap.balance_credits, available_after=snap.available_credits,
            reserved_after=snap.reserved_credits, wallet_state=snap.wallet_state,
        ))

        logger.info(
            "[WalletService] Settled reservation=%s actual=%.4f credits delta=%.4f credits shadow=%s",
            reservation_id, actual_credits, delta, SHADOW_MODE,
        )
        return SettlementResult(
            settlement_transaction_id=str(settle_id),
            amount_settled=actual_credits,
            delta_refunded=max(0.0, delta),
            wallet_snapshot=snap,
            is_shadow=SHADOW_MODE,
        )

    @classmethod
    async def refund(
        cls,
        reservation_id: str,
        reason: str = "execution_failed",
        contract_id: Optional[str] = None,
    ) -> WalletSnapshot:
        """
        Reverse a reservation — called on failure, cache-hit, or cancellation.

        Steps:
          1. Load the RESERVE transaction by reservation_id.
          2. Write REFUND LedgerTransaction restoring credits to available.
          3. Release reserved_credits.
          4. Publish wallet.refunded event.
        """
        async with AsyncSessionLocal() as session:
            async with session.begin():
                res = await session.execute(
                    select(LedgerTransaction).where(
                        LedgerTransaction.reservation_id == uuid.UUID(reservation_id),
                        LedgerTransaction.transaction_type.in_(["RESERVE", "shadow_usage"]),
                    )
                )
                reserve_tx: Optional[LedgerTransaction] = res.scalar_one_or_none()

                if reserve_tx is None:
                    logger.warning(
                        "[WalletService] refund() called with unknown reservation_id=%s — no-op.",
                        reservation_id,
                    )
                    snap = await cls.get_wallet_snapshot("unknown")
                    return snap

                reserved_credits = abs(reserve_tx.amount)
                wallet = await cls._get_or_create_wallet(session, str(reserve_tx.user_id))

                refund_tx = LedgerTransaction(
                    wallet_id=wallet.id,
                    user_id=reserve_tx.user_id,
                    transaction_type="REFUND" if not SHADOW_MODE else "shadow_usage",
                    amount=+reserved_credits,
                    feature_name=reserve_tx.feature_name,
                    contract_id=uuid.UUID(contract_id) if contract_id else reserve_tx.contract_id,
                    reservation_id=uuid.UUID(reservation_id),
                    reservation_state="REFUNDED",
                    notes=f"Refund: {reason}",
                )
                session.add(refund_tx)

                if not SHADOW_MODE:
                    new_version = wallet.version + 1
                    result = await session.execute(
                        update(AIWallet)
                        .where(AIWallet.id == wallet.id, AIWallet.version == wallet.version)
                        .values(
                            reserved_credits=AIWallet.reserved_credits - reserved_credits,
                            version=new_version,
                        )
                    )
                    if result.rowcount == 0:
                        raise WalletConflictError("Optimistic lock conflict during refund.")
                    wallet.reserved_credits -= reserved_credits
                    wallet.version = new_version

                    await session.execute(
                        update(LedgerTransaction)
                        .where(LedgerTransaction.reservation_id == uuid.UUID(reservation_id),
                               LedgerTransaction.transaction_type == "RESERVE")
                        .values(reservation_state="REFUNDED")
                    )

                snap = cls._to_snapshot(wallet)

        publish_sync(make_refunded_event(
            user_id=str(reserve_tx.user_id), wallet_id=str(wallet.id),
            amount=reserved_credits, feature_name=reserve_tx.feature_name,
            transaction_id=str(refund_tx.id), reservation_id=reservation_id,
            contract_id=contract_id, reason=reason,
            balance_after=snap.balance_credits, available_after=snap.available_credits,
            reserved_after=snap.reserved_credits, wallet_state=snap.wallet_state,
        ))

        logger.info(
            "[WalletService] Refunded reservation=%s credits=%.4f reason=%s shadow=%s",
            reservation_id, reserved_credits, reason, SHADOW_MODE,
        )
        return snap

    # -------------------------------------------------------------------------
    # Feature Quota operations
    # -------------------------------------------------------------------------

    @classmethod
    async def _deduct_feature_quota(
        cls,
        session: AsyncSession,
        user_id: str,
        feature_name: str,
        amount: float = 1.0,
    ) -> None:
        """Deduct from feature quota inside an existing session transaction."""
        quota = await cls._get_or_create_quota(session, user_id, feature_name)

        # Lazy refresh if window expired
        if QuotaRefreshEngine.needs_refresh(quota):
            QuotaRefreshEngine.refresh(quota, session, trigger="LAZY")

        quota.quota_used += amount

        publish_sync(make_quota_deducted_event(
            user_id=user_id, feature_name=feature_name,
            amount_deducted=amount,
            quota_remaining=(
                (quota.quota_limit - quota.quota_used)
                if quota.quota_limit is not None else None
            ),
        ))

    # -------------------------------------------------------------------------
    # Reservation expiry (auto-refund abandoned in-flight reservations)
    # -------------------------------------------------------------------------

    @classmethod
    async def _expire_stale_reservations(cls, session: AsyncSession, user_id: str) -> int:
        """
        Find RESERVE transactions that have exceeded their ``expires_at`` deadline
        and write EXPIRED_RESERVATION refunds for each.

        Returns the count of expired reservations processed.
        """
        if SHADOW_MODE:
            return 0

        now = datetime.now(timezone.utc)

        res = await session.execute(
            select(LedgerTransaction).where(
                LedgerTransaction.user_id == uuid.UUID(user_id),
                LedgerTransaction.transaction_type == "RESERVE",
                LedgerTransaction.reservation_state == "ACTIVE",
                LedgerTransaction.expires_at <= now,
            )
        )
        stale_txs = res.scalars().all()

        if not stale_txs:
            return 0

        wallet = await cls._get_or_create_wallet(session, user_id)
        total_refunded = 0.0

        for stale_tx in stale_txs:
            amount = abs(stale_tx.amount)
            total_refunded += amount

            session.add(LedgerTransaction(
                wallet_id=wallet.id,
                user_id=stale_tx.user_id,
                transaction_type="EXPIRED_RESERVATION",
                amount=+amount,
                feature_name=stale_tx.feature_name,
                reservation_id=stale_tx.reservation_id,
                reservation_state="EXPIRED",
                notes=f"Auto-refund: reservation expired at {stale_tx.expires_at}",
            ))
            stale_tx.reservation_state = "EXPIRED"

            publish_sync(make_expired_event(
                user_id=user_id, wallet_id=str(wallet.id),
                amount=amount, feature_name=stale_tx.feature_name,
                reservation_id=str(stale_tx.reservation_id),
                balance_after=wallet.balance_credits,
                available_after=wallet.balance_credits - (wallet.reserved_credits - amount),
                reserved_after=wallet.reserved_credits - amount,
            ))

        if total_refunded > 0:
            new_version = wallet.version + 1
            await session.execute(
                update(AIWallet)
                .where(AIWallet.id == wallet.id, AIWallet.version == wallet.version)
                .values(
                    reserved_credits=AIWallet.reserved_credits - total_refunded,
                    version=new_version,
                )
            )
            wallet.reserved_credits -= total_refunded
            wallet.version = new_version

        logger.info(
            "[WalletService] Expired %d stale reservations for user=%s, total_refunded=%.4f credits",
            len(stale_txs), user_id, total_refunded,
        )
        return len(stale_txs)

    # -------------------------------------------------------------------------
    # Internal helpers
    # -------------------------------------------------------------------------

    @classmethod
    async def _get_or_create_wallet(cls, session: AsyncSession, user_id: str) -> AIWallet:
        """
        Fetch wallet hierarchically based on Organization AI Wallet Policy.
        """
        try:
            uid = uuid.UUID(user_id)
        except (ValueError, AttributeError):
            uid = None

        def fallback_user_wallet():
            return AIWallet(
                id=uuid.uuid4(), user_id=uid or uuid.uuid4(),
                balance_credits=0.0, reserved_credits=0.0,
                grace_credits=0.0, promotional_credits=0.0,
                lifetime_consumed=0.0, wallet_state="ACTIVE", version=0,
            )

        if not uid:
            return fallback_user_wallet()

        from app.models import OrganizationMember, Organization
        
        # 1. Fetch active OrganizationMember to determine context
        mem_res = await session.execute(
            select(OrganizationMember, Organization)
            .join(Organization, OrganizationMember.organization_id == Organization.id)
            .where(
                OrganizationMember.user_id == uid,
                OrganizationMember.status == 'ACTIVE'
            )
            .limit(1)
        )
        row = mem_res.first()
        
        if not row:
            # Fallback to User Wallet if not in an org
            res = await session.execute(select(AIWallet).where(AIWallet.user_id == uid, AIWallet.wallet_type == 'USER'))
            user_wallet = res.scalar_one_or_none()
            if not user_wallet:
                user_wallet = fallback_user_wallet()
                session.add(user_wallet)
                await session.flush()
            return user_wallet
            
        member, org = row.OrganizationMember, row.Organization
        
        # 2. Apply Organization Wallet Policy
        policy = org.ai_wallet_policy
        org_id = org.id
        branch_id = member.branch_id
        
        # Fetch Org and Branch Wallets
        wallets_res = await session.execute(
            select(AIWallet).where(
                AIWallet.organization_id == org_id,
                AIWallet.wallet_type.in_(['ORGANIZATION', 'BRANCH'])
            )
        )
        wallets = wallets_res.scalars().all()
        
        org_wallet = next((w for w in wallets if w.wallet_type == 'ORGANIZATION'), None)
        branch_wallet = next((w for w in wallets if w.wallet_type == 'BRANCH' and w.branch_id == branch_id), None)
        
        if policy == 'SHARED_ORGANIZATION':
            if org_wallet: return org_wallet
            
        elif policy == 'BRANCH_ALLOCATION':
            if branch_wallet: return branch_wallet
            # If no branch wallet or branch_id is None, fallback to org for now to prevent fatal errors, 
            # though it should ideally reject if strict.
            if org_wallet: return org_wallet
            
        elif policy == 'SHARED_WITH_BRANCH_TOPUP':
            if branch_wallet:
                available = branch_wallet.balance_credits - branch_wallet.reserved_credits
                if available > 0:
                    return branch_wallet
            if org_wallet: return org_wallet
            
        # 3. Ultimate Fallback (Should not reach here if auto-provisioned correctly)
        if org_wallet: return org_wallet
        
        # Just return dummy if everything fails
        return fallback_user_wallet()

    @classmethod
    async def _get_or_create_quota(
        cls, session: AsyncSession, user_id: str, feature_name: str
    ) -> FeatureQuotaRecord:
        """Fetch or lazily create a FeatureQuotaRecord for a user/feature pair."""
        try:
            uid = uuid.UUID(user_id)
        except (ValueError, AttributeError):
            uid = None

        wallet = await cls._get_or_create_wallet(session, user_id)

        if uid:
            res = await session.execute(
                select(FeatureQuotaRecord).where(
                    FeatureQuotaRecord.wallet_id == wallet.id,
                    FeatureQuotaRecord.feature_name == feature_name,
                )
            )
            quota = res.scalar_one_or_none()
        else:
            quota = None

        if quota is None:
            defn = QuotaRegistry.get(feature_name)
            qt = defn.quota_type.resolve(fallback="UNLIMITED") if defn else "UNLIMITED"
            ql = defn.quota_limit.resolve(fallback=None) if defn else None
            if isinstance(ql, str):
                ql = None  # PLACEHOLDER -> UNLIMITED

            # Derive actual refresh policy
            refresh_policy = {"status": "ACTIVE"}
            if defn:
                interval = defn.refresh_interval_days.resolve(fallback=None)
                if not isinstance(interval, str) and interval is not None:
                    refresh_policy["refresh_interval_days"] = interval

            quota = FeatureQuotaRecord(
                wallet_id=wallet.id,
                user_id=uid or uuid.uuid4(),
                feature_name=feature_name,
                quota_type=qt,
                quota_limit=ql,
                quota_used=0.0,
                refresh_policy=refresh_policy,
            )
            session.add(quota)
            await session.flush()

        return quota

    @staticmethod
    def _to_snapshot(wallet: AIWallet) -> WalletSnapshot:
        available = wallet.balance_credits - wallet.reserved_credits
        return WalletSnapshot(
            wallet_id=str(wallet.id),
            user_id=str(wallet.user_id),
            wallet_state=wallet.wallet_state or "ACTIVE",
            balance_credits=wallet.balance_credits,
            reserved_credits=wallet.reserved_credits,
            grace_credits=wallet.grace_credits,
            promotional_credits=wallet.promotional_credits,
            lifetime_consumed=wallet.lifetime_consumed,
            available_credits=available,
            version=wallet.version,
            last_refresh_at=wallet.last_refresh_at,
            next_refresh_at=wallet.next_refresh_at,
        )

    @staticmethod
    def _to_quota_snapshot(quota: FeatureQuotaRecord) -> QuotaSnapshot:
        is_unlimited = quota.quota_limit is None or quota.quota_type == "UNLIMITED"
        remaining = None if is_unlimited else max(0.0, quota.quota_limit - quota.quota_used)
        is_exhausted = (not is_unlimited) and (remaining is not None) and remaining <= 0

        # Dynamic Grace Allowance from QuotaRegistry
        grace_pct = 0.10
        defn = QuotaRegistry.get(quota.feature_name)
        if defn:
            val = defn.grace_allowance.resolve(fallback=None)
            if not isinstance(val, str) and val is not None:
                grace_pct = float(val)

        return QuotaSnapshot(
            feature_name=quota.feature_name,
            quota_type=quota.quota_type,
            quota_limit=quota.quota_limit,
            quota_used=quota.quota_used,
            quota_remaining=remaining,
            is_unlimited=is_unlimited,
            is_exhausted=is_exhausted,
            has_grace=quota.grace_used < (quota.quota_limit or 0) * grace_pct,
            grace_used=quota.grace_used,
            window_start=quota.window_start,
            window_end=quota.window_end,
            needs_refresh=QuotaRefreshEngine.needs_refresh(quota),
        )
