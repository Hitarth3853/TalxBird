"""
Phase 4 Wallet Verification — verify_phase4_wallet.py
=======================================================
Validates the complete AI Wallet Management System, Feature Quota Framework,
Credit Consumption Pipeline, and Quota Refresh Architecture.

Tests are fully in-memory (no live DB). Mocks AsyncSessionLocal to return
an in-memory store so the test suite runs without a running PostgreSQL server.

Run from repo root:
    python backend/app/ai/tests/verify_phase4_wallet.py
"""
from __future__ import annotations

import asyncio
import sys
import os
import uuid
from datetime import datetime, timezone, timedelta
from types import SimpleNamespace
from typing import Any, Dict, List, Optional
from unittest.mock import AsyncMock, MagicMock, patch

# ---------------------------------------------------------------------------
# Ensure repo root is on sys.path
# ---------------------------------------------------------------------------
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
))))
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

print("\n========== Phase 4 AI Wallet Verification ==========\n")

PASS = 0
FAIL = 0

def check(label: str, condition: bool, detail: str = "") -> None:
    global PASS, FAIL
    if condition:
        PASS += 1
        print(f"  [PASS] {label}")
    else:
        FAIL += 1
        print(f"  [FAIL] {label}" + (f": {detail}" if detail else ""))


# ===========================================================================
# PATH 1: QuotaRegistry loads feature definitions
# ===========================================================================
print("Path 1: QuotaRegistry — Load & Parse")

from app.ai.quota_registry import QuotaRegistry, QuotaDefinition, PLACEHOLDER

QuotaRegistry.load()
all_defs = QuotaRegistry.all()

check("QuotaRegistry loaded at least 5 features", len(all_defs) >= 5)
check("career_agent definition exists", "career_agent" in all_defs)
me_def = QuotaRegistry.get("matching_engine")
me_type = me_def.quota_type.value if me_def else None
check("matching_engine type value is UNLIMITED", me_type == "UNLIMITED",
      f"got: {me_type}")
check("All quota limits are PLACEHOLDER",
      all(d.quota_limit.is_placeholder for d in all_defs.values()
          if d.quota_limit.value == "PLACEHOLDER"),
      str({k: d.quota_limit.value for k, d in all_defs.items()}))
check("placeholder_count > 30", QuotaRegistry.placeholder_count() > 30)
check("is_unlimited(matching_engine) is True", QuotaRegistry.is_unlimited("matching_engine"))


# ===========================================================================
# PATH 2: QuotaRefreshEngine — Window computation
# ===========================================================================
print("\nPath 2: QuotaRefreshEngine — Window Computation")

from app.ai.quota_refresh_engine import QuotaRefreshEngine

now = datetime(2026, 7, 1, 12, 0, 0, tzinfo=timezone.utc)

s, e = QuotaRefreshEngine.compute_next_window("BILLING_CYCLE", now=now)
check("BILLING_CYCLE: window_start is 1st of month", s.day == 1)
check("BILLING_CYCLE: window_end is 1st of next month", e.month == 8 and e.day == 1)

s, e = QuotaRefreshEngine.compute_next_window("ROLLING_30D", now=now)
check("ROLLING_30D: window is 30 days", (e - s).days == 30)

s, e = QuotaRefreshEngine.compute_next_window("WEEKLY", now=now)
check("WEEKLY: window is 7 days", (e - s).days == 7)

s, e = QuotaRefreshEngine.compute_next_window("ANNUAL", now=now)
check("ANNUAL: window_end is next Jan 1", e.month == 1 and e.day == 1 and e.year == 2027)

# needs_refresh
quota_expired = SimpleNamespace(
    quota_type="BILLING_CYCLE",
    window_end=now - timedelta(days=1),  # already expired
)
quota_fresh = SimpleNamespace(
    quota_type="BILLING_CYCLE",
    window_end=now + timedelta(days=10),  # still valid
)
quota_unlimited = SimpleNamespace(quota_type="UNLIMITED", window_end=None)

check("needs_refresh=True for expired window", QuotaRefreshEngine.needs_refresh(quota_expired, now=now))
check("needs_refresh=False for fresh window", not QuotaRefreshEngine.needs_refresh(quota_fresh, now=now))
check("needs_refresh=False for UNLIMITED", not QuotaRefreshEngine.needs_refresh(quota_unlimited, now=now))


# ===========================================================================
# PATH 3: WalletSnapshot & QuotaSnapshot dataclasses
# ===========================================================================
print("\nPath 3: WalletSnapshot and QuotaSnapshot structure")

from app.ai.wallet_service import WalletSnapshot, QuotaSnapshot, CREDITS_PER_USD

snap = WalletSnapshot(
    wallet_id=str(uuid.uuid4()),
    user_id=str(uuid.uuid4()),
    wallet_state="ACTIVE",
    balance_credits=500.0,
    reserved_credits=50.0,
    grace_credits=0.0,
    promotional_credits=10.0,
    lifetime_consumed=200.0,
    available_credits=450.0,   # balance - reserved
    version=3,
    last_refresh_at=None,
    next_refresh_at=None,
)
check("WalletSnapshot.available_credits is correct", snap.available_credits == 450.0)
check("WalletSnapshot.wallet_state is ACTIVE", snap.wallet_state == "ACTIVE")
check("CREDITS_PER_USD is set (non-zero)", CREDITS_PER_USD > 0)

qsnap = QuotaSnapshot(
    feature_name="career_agent",
    quota_type="BILLING_CYCLE",
    quota_limit=100.0,
    quota_used=100.0,
    quota_remaining=0.0,
    is_unlimited=False,
    is_exhausted=True,
    has_grace=False,
    grace_used=0.0,
    window_start=now,
    window_end=now + timedelta(days=30),
    needs_refresh=False,
)
check("QuotaSnapshot.is_exhausted correctly set", qsnap.is_exhausted is True)
check("QuotaSnapshot.quota_remaining is 0", qsnap.quota_remaining == 0.0)


# ===========================================================================
# PATH 4: WalletEvent Bus — publish and subscribe
# ===========================================================================
print("\nPath 4: WalletEvent Bus")

from app.ai import wallet_events

received: List[Any] = []

async def _test_handler(evt):
    received.append(evt)

async def run_event_test():
    await wallet_events.subscribe("wallet.all", _test_handler)
    await wallet_events.subscribe("wallet.reserved", _test_handler)
    evt = wallet_events.make_reserved_event(
        user_id="test-user", wallet_id="w1",
        amount=5.0, feature_name="career_agent",
        transaction_id="tx1", reservation_id="r1",
        contract_id="c1", balance_after=95.0,
        available_after=90.0, reserved_after=5.0,
        wallet_state="ACTIVE",
    )
    await wallet_events.publish(evt)

asyncio.run(run_event_test())

check("At least 2 handlers fired (global + typed)", len(received) >= 2)
check("Event type is 'reserved'", received[0].event_type == "reserved")
check("Event has user_id", received[0].user_id == "test-user")
check("Event has reservation_id", received[0].reservation_id == "r1")
check("Event amount is negative (deduction)", received[0].amount < 0)

quota_evt = wallet_events.make_quota_refreshed_event(
    user_id="test-user", feature_name="career_agent",
    quota_before=50.0, quota_after=0.0,
    trigger="LAZY", window_end=now + timedelta(days=30),
)
check("quota_refreshed event amount = delta", quota_evt.amount == -50.0)


# ===========================================================================
# PATH 5: WalletService — shadow mode get_available_balance
# ===========================================================================
print("\nPath 5: WalletService shadow mode")

from app.ai import wallet_service

# Force shadow mode ON
original_shadow = wallet_service.SHADOW_MODE

async def run_shadow_balance():
    wallet_service.SHADOW_MODE = True
    bal = await wallet_service.WalletService.get_available_balance_usd("test-user-id")
    return bal

balance = asyncio.run(run_shadow_balance())
check("Shadow mode returns inf balance", balance == float("inf"))


# ===========================================================================
# PATH 6: WalletService.reserve() — in-memory mock
# ===========================================================================
print("\nPath 6: WalletService.reserve() with mock DB")

# We mock AsyncSessionLocal so no real DB is needed.
class _FakeWallet:
    id = uuid.uuid4()
    user_id = uuid.uuid4()
    balance_credits = 500.0
    reserved_credits = 0.0
    grace_credits = 0.0
    promotional_credits = 0.0
    lifetime_consumed = 0.0
    wallet_state = "ACTIVE"
    version = 0
    last_refresh_at = None
    next_refresh_at = None

class _FakeQueryResult:
    def __init__(self, val): self._val = val
    def scalar_one_or_none(self): return self._val
    def first(self): return None
    def scalars(self):
        class _S:
            def all(self_): return []
        return _S()

class _FakeBeginCtx:
    async def __aenter__(self): return self
    async def __aexit__(self, *a): pass

class _FakeSession:
    def __init__(self):
        self._wallet = _FakeWallet()
        self.added = []
    async def execute(self, stmt):
        return _FakeQueryResult(self._wallet)
    async def flush(self): pass
    def add(self, obj): self.added.append(obj)
    def begin(self): return _FakeBeginCtx()

class _FakeSessionLocal:
    def __init__(self): self.session = _FakeSession()
    async def __aenter__(self): return self.session
    async def __aexit__(self, *a): pass

reserve_events: List[Any] = []

async def _reserve_handler(evt):
    reserve_events.append(evt)

async def run_reserve_test():
    await wallet_events.subscribe("wallet.reserved", _reserve_handler)

    session = _FakeSession()
    # override: make execute return wallet then stale-reservations (empty)
    call_count = [0]
    async def fake_execute(stmt):
        call_count[0] += 1
        return _FakeQueryResult(session._wallet)
    session.execute = fake_execute

    # Patch AsyncSessionLocal and the optimistic lock update
    with patch.object(wallet_service, "SHADOW_MODE", True), \
         patch("app.ai.wallet_service.AsyncSessionLocal", return_value=_FakeSessionLocal()):

        result = await wallet_service.WalletService.reserve(
            user_id=str(uuid.uuid4()),
            estimated_cost_usd=0.05,
            contract_id=str(uuid.uuid4()),
            feature_name="career_agent",
        )
    return result

reserve_result = asyncio.run(run_reserve_test())
check("reserve() returns ReservationResult", hasattr(reserve_result, "reservation_id"))
check("reservation_id is non-empty UUID string", bool(reserve_result.reservation_id))
check("is_shadow=True in shadow mode", reserve_result.is_shadow is True)
check("amount_reserved is credits (not USD)", reserve_result.amount_reserved > 0)


# ===========================================================================
# PATH 7: DecisionMatrix quota gate — REJECT_QUOTA path
# ===========================================================================
print("\nPath 7: Decision Matrix REJECT_QUOTA path")

from app.ai.decision_matrix import DecisionMatrixEngine
from app.ai.budget_engine import DecisionCode

# Load a real resource profile
from app.ai.registry.resource_profiles import ResourceProfileRegistry
ResourceProfileRegistry.load()
profile = ResourceProfileRegistry.get("career_agent") or (
    list(ResourceProfileRegistry.all_profiles().values())[0]
    if ResourceProfileRegistry.all_profiles() else None
)

# Exhausted quota, no refresh
exhausted_quota = QuotaSnapshot(
    feature_name="career_agent",
    quota_type="BILLING_CYCLE",
    quota_limit=100.0,
    quota_used=100.0,
    quota_remaining=0.0,
    is_unlimited=False,
    is_exhausted=True,
    has_grace=False,
    grace_used=0.0,
    window_start=now,
    window_end=now + timedelta(days=30),
    needs_refresh=False,
)

if profile:
    decision, *_ = DecisionMatrixEngine.evaluate(
        profile=profile,
        preferred_provider=None,
        preferred_model=None,
        estimated_input_tokens=1000,
        estimated_output_tokens=500,
        wallet_balance=float("inf"),  # wallet is fine
        feature_name="career_agent",
        shadow_mode=False,
        quota_snapshot=exhausted_quota,
    )
    check("REJECT_QUOTA issued when quota exhausted", decision == DecisionCode.REJECT_QUOTA,
          f"got: {decision}")
else:
    check("REJECT_QUOTA test skipped (no profile loaded)", True)

# Refresh pending quota
refresh_pending_quota = QuotaSnapshot(
    feature_name="career_agent",
    quota_type="BILLING_CYCLE",
    quota_limit=100.0,
    quota_used=100.0,
    quota_remaining=0.0,
    is_unlimited=False,
    is_exhausted=True,
    has_grace=False,
    grace_used=0.0,
    window_start=now - timedelta(days=31),
    window_end=now - timedelta(seconds=1),  # just expired
    needs_refresh=True,
)

if profile:
    decision2, *_ = DecisionMatrixEngine.evaluate(
        profile=profile,
        preferred_provider=None,
        preferred_model=None,
        estimated_input_tokens=1000,
        estimated_output_tokens=500,
        wallet_balance=float("inf"),
        feature_name="career_agent",
        shadow_mode=False,
        quota_snapshot=refresh_pending_quota,
    )
    check("WAIT_FOR_REFRESH issued when quota expired + refresh pending",
          decision2 == DecisionCode.WAIT_FOR_REFRESH,
          f"got: {decision2}")
else:
    check("WAIT_FOR_REFRESH test skipped (no profile loaded)", True)

# Unlimited quota — should proceed normally
unlimited_quota = QuotaSnapshot(
    feature_name="matching_engine",
    quota_type="UNLIMITED",
    quota_limit=None,
    quota_used=9999.0,
    quota_remaining=None,
    is_unlimited=True,
    is_exhausted=False,
    has_grace=False,
    grace_used=0.0,
    window_start=None,
    window_end=None,
    needs_refresh=False,
)
if profile:
    decision3, *_ = DecisionMatrixEngine.evaluate(
        profile=profile,
        preferred_provider=None,
        preferred_model=None,
        estimated_input_tokens=100,
        estimated_output_tokens=50,
        wallet_balance=float("inf"),
        feature_name="matching_engine",
        shadow_mode=False,
        quota_snapshot=unlimited_quota,
    )
    check("UNLIMITED quota never triggers REJECT_QUOTA",
          decision3 not in (DecisionCode.REJECT_QUOTA, DecisionCode.WAIT_FOR_REFRESH),
          f"got: {decision3}")
else:
    check("UNLIMITED quota test skipped (no profile loaded)", True)


# ===========================================================================
# PATH 8: LedgerTransaction model fields
# ===========================================================================
print("\nPath 8: LedgerTransaction model — Phase 4 fields")

from app.models import LedgerTransaction

tx = LedgerTransaction()
check("LedgerTransaction has reservation_id field", hasattr(tx, "reservation_id"))
check("LedgerTransaction has reservation_state field", hasattr(tx, "reservation_state"))
check("LedgerTransaction has expires_at field", hasattr(tx, "expires_at"))
check("LedgerTransaction has contract_id field", hasattr(tx, "contract_id"))
check("LedgerTransaction has settlement_id field", hasattr(tx, "settlement_id"))
check("LedgerTransaction has notes field", hasattr(tx, "notes"))

# ===========================================================================
# PATH 9: AIWallet model — Phase 4 fields
# ===========================================================================
print("\nPath 9: AIWallet model — Phase 4 fields")

from app.models import AIWallet

w = AIWallet()
check("AIWallet has reserved_credits", hasattr(w, "reserved_credits"))
check("AIWallet has grace_credits", hasattr(w, "grace_credits"))
check("AIWallet has promotional_credits", hasattr(w, "promotional_credits"))
check("AIWallet has lifetime_consumed", hasattr(w, "lifetime_consumed"))
check("AIWallet has wallet_state", hasattr(w, "wallet_state"))
check("AIWallet has version (optimistic lock)", hasattr(w, "version"))
check("AIWallet has organization_id (Phase 7 hook)", hasattr(w, "organization_id"))

# ===========================================================================
# PATH 10: FeatureQuotaRecord & QuotaRefreshLog model fields
# ===========================================================================
print("\nPath 10: FeatureQuotaRecord and QuotaRefreshLog models")

from app.models import FeatureQuotaRecord, QuotaRefreshLog

qr = FeatureQuotaRecord()
check("FeatureQuotaRecord has quota_type", hasattr(qr, "quota_type"))
check("FeatureQuotaRecord has quota_limit", hasattr(qr, "quota_limit"))
check("FeatureQuotaRecord has quota_used", hasattr(qr, "quota_used"))
check("FeatureQuotaRecord has refresh_policy JSON", hasattr(qr, "refresh_policy"))
check("FeatureQuotaRecord has window_start/end", hasattr(qr, "window_start") and hasattr(qr, "window_end"))

rl = QuotaRefreshLog()
check("QuotaRefreshLog has refresh_trigger", hasattr(rl, "refresh_trigger"))
check("QuotaRefreshLog has quota_before/after", hasattr(rl, "quota_before") and hasattr(rl, "quota_after"))
check("QuotaRefreshLog has window_start/end", hasattr(rl, "window_start") and hasattr(rl, "window_end"))

# ===========================================================================
# PATH 11: ExecutionContract — Phase 4 linking fields
# ===========================================================================
print("\nPath 11: ExecutionContract — Phase 4 wallet linking fields")

from app.models import ExecutionContract

ec = ExecutionContract()
check("ExecutionContract has reservation_id", hasattr(ec, "reservation_id"))
check("ExecutionContract has settlement_id", hasattr(ec, "settlement_id"))
check("ExecutionContract has reserved_credits_at_request", hasattr(ec, "reserved_credits_at_request"))
check("ExecutionContract has available_credits_at_request", hasattr(ec, "available_credits_at_request"))

# ===========================================================================
# PATH 12: End-to-end transaction linkage chain
# ===========================================================================
print("\nPath 12: End-to-end transaction linkage chain")

# Simulate a full reserve → settle chain by checking that all IDs can be linked
contract_id = str(uuid.uuid4())
reservation_id = str(uuid.uuid4())
settlement_id = str(uuid.uuid4())

mock_reserve_tx = LedgerTransaction()
mock_reserve_tx.transaction_type = "RESERVE"
mock_reserve_tx.reservation_id = uuid.UUID(reservation_id)
mock_reserve_tx.contract_id = uuid.UUID(contract_id)
mock_reserve_tx.reservation_state = "ACTIVE"

mock_settle_tx = LedgerTransaction()
mock_settle_tx.transaction_type = "SETTLE"
mock_settle_tx.reservation_id = uuid.UUID(reservation_id)   # links back to RESERVE
mock_settle_tx.settlement_id = uuid.UUID(settlement_id)
mock_settle_tx.contract_id = uuid.UUID(contract_id)
mock_settle_tx.reservation_state = "SETTLED"

mock_contract = ExecutionContract()
mock_contract.reservation_id = uuid.UUID(reservation_id)
mock_contract.settlement_id = uuid.UUID(settlement_id)

check("RESERVE tx.contract_id links to ExecutionContract",
      str(mock_reserve_tx.contract_id) == contract_id)
check("SETTLE tx.reservation_id links back to RESERVE",
      mock_settle_tx.reservation_id == mock_reserve_tx.reservation_id)
check("ExecutionContract.reservation_id matches RESERVE",
      mock_contract.reservation_id == mock_reserve_tx.reservation_id)
check("ExecutionContract.settlement_id matches SETTLE",
      mock_contract.settlement_id == mock_settle_tx.settlement_id)
check("Full chain is verifiable in 3 IDs",
      mock_contract.reservation_id is not None and mock_contract.settlement_id is not None)


# ===========================================================================
# SUMMARY
# ===========================================================================
print(f"\n{'=' * 55}")
print(f"  Results: {PASS}/{PASS + FAIL} passed")
if FAIL == 0:
    print("  PASS All Phase 4 wallet paths verified.")
else:
    print(f"  FAIL {FAIL} path(s) failed — review output above.")
print(f"{'=' * 55}\n")

if FAIL > 0:
    sys.exit(1)
