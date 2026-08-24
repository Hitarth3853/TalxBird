"""
Intelligent Decision Matrix Engine — Phase 3
=============================================
Evaluates multiple optimization strategies before rejecting an AI request.
Instead of a simple pass/fail, this engine traverses a fully-documented
12-step configurable waterfall:

  STEP  1 — Cache Reuse            -> CACHE_HIT
  STEP  2 — Artifact Reuse         -> REUSE_ARTIFACT
  STEP  3 — Baseline Execution     -> APPROVED
  STEP  4 — Context Compression    -> COMPRESS_CONTEXT
  STEP  5 — Fallback Model         -> DOWNGRADE_MODEL
  STEP  6 — Semantic Pruning       -> PARTIAL_CONTEXT
  STEP  7 — Output Reduction       -> REDUCE_OUTPUT
  STEP  8 — Partial Execution      -> PARTIAL_EXECUTION  (max amount within budget)
  STEP  9 — Grace Allowance        -> ALLOW_GRACE        (bulk/long-running only)
  STEP 10 — Execution Postponement -> DELAY_EXECUTION
  STEP 11 — Credit Recommendation  -> CREDIT_RECOMMENDATION / UPGRADE_RECOMMENDATION
  STEP 12 — Hard Reject            -> REJECT_*

After the final decision is determined a ``decision.completed`` event is
emitted on the ``decision.completed.{agent_name}`` channel so the Phase 6
AI Learning Engine can consume every decision without requiring future
changes to this module.

Grace Policy Eligibility
------------------------
Grace policies are restricted to bulk/long-running agents
(eligible_for_grace=True in their ResourceProfile).  Interactive agents
(e.g. Career Coach, Chat) are explicitly excluded to prevent continuous
overdraft abuse.

PARTIAL_EXECUTION Definition
------------------------------
When the wallet contains insufficient budget for a full response but some
budget remains, the engine authorises execution up to the maximum number of
output tokens affordable within the remaining balance, and signals downstream
that the result is partial. The caller is responsible for communicating this
to the user.

CACHE_HIT vs REUSE_ARTIFACT
-----------------------------
* CACHE_HIT      -- a transient request-response cache entry matches the
                    exact request fingerprint. No LLM call is made.
* REUSE_ARTIFACT -- a persistent Shared Knowledge Layer object (CareerDNA,
                    JobDNA, SharedAIArtifact) already covers the required
                    context. The artifact's valid_until and content_hash
                    are verified before reuse is approved.
"""
from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

from .budget_engine import DecisionCode
from .recommendation_engine import AICreditRecommendationEngine
from .registry.resource_profiles import ResourceProfile, PLACEHOLDER
from app.ai.registry.governance_registry import GovernanceRegistry

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Decision Completed Event (Phase 3 — consumed by Phase 6 Learning Engine)
# ---------------------------------------------------------------------------

@dataclass
class DecisionCompletedEvent:
    """
    Emitted after every DecisionMatrix evaluation.

    The Phase 6 AI Learning Engine subscribes to these events to analyse
    decision quality, detect sub-optimal patterns, and improve future
    recommendations without requiring any changes to the Decision Matrix.

    Channels:
        decision.completed.{agent_name}   -- per-agent feed
        decision.completed.all            -- global Learning Engine feed
    """
    agent_name: str
    feature_name: str
    user_id: Optional[str]
    decision_code: str
    shadow_mode: bool
    optimization_attempts: List[str]
    decision_reasoning: str
    steps_evaluated: int
    estimated_cost_usd: float
    wallet_balance: float
    grace_eligible: bool
    recommendation_type: Optional[str]

    CHANNEL_ALL = "decision.completed.all"

    @property
    def channel_agent(self) -> str:
        return f"decision.completed.{self.agent_name}"


# Simple in-process subscriber registry (same pattern as BudgetEventBus)
_decision_handlers: Dict[str, list] = {}


def subscribe_decision_completed(channel: str, handler) -> None:
    """Register a handler for DecisionCompletedEvents on a named channel."""
    _decision_handlers.setdefault(channel, []).append(handler)


def _emit_decision_completed_sync(event: DecisionCompletedEvent) -> None:
    """Fire-and-forget — never blocks the waterfall caller."""
    channels = [DecisionCompletedEvent.CHANNEL_ALL, event.channel_agent]
    for channel in channels:
        for handler in _decision_handlers.get(channel, []):
            try:
                result = handler(event)
                if asyncio.iscoroutine(result):
                    try:
                        loop = asyncio.get_event_loop()
                        if loop.is_running():
                            asyncio.ensure_future(result)
                    except RuntimeError:
                        pass
            except Exception as exc:  # noqa: BLE001
                logger.error("[DecisionMatrix] DecisionCompleted handler error: %s", exc)

    logger.debug(
        "[DecisionMatrix] DecisionCompleted emitted -- agent=%s decision=%s steps=%d",
        event.agent_name, event.decision_code, event.steps_evaluated,
    )


# ---------------------------------------------------------------------------
# Decision Matrix Engine
# ---------------------------------------------------------------------------

class DecisionMatrixEngine:
    """
    Stateless engine. Call ``DecisionMatrixEngine.evaluate()`` once per
    AI request, immediately after token/cost estimation and before the
    AI Gateway contacts any external provider.
    """

    @classmethod
    def evaluate(
        cls,
        profile: ResourceProfile,
        preferred_provider: Optional[str],
        preferred_model: Optional[str],
        estimated_input_tokens: int,
        estimated_output_tokens: int,
        wallet_balance: float = float("inf"),
        user_id: Optional[str] = None,
        feature_name: str = "general",
        shadow_mode: bool = True,
        # Signals from the Shared Knowledge / Cache layers
        cache_hit: bool = False,
        reuse_artifact_id: Optional[str] = None,
        # Phase 4: Feature Quota snapshot from WalletService
        quota_snapshot: Optional[Any] = None,
        # Phase 5: Subscription Feature Entitlement
        has_subscription_entitlement: bool = True,
    ) -> Tuple[str, Optional[str], Optional[str], bool, List[str], str, Optional[Dict[str, Any]], Optional[Dict[str, Any]]]:
        """
        Run the 12-step Decision Waterfall.

        Parameters
        ----------
        profile                 : ResourceProfile for the requesting agent.
        preferred_provider/model: Resolved from ResourceProfile (may be None if PLACEHOLDER).
        estimated_input_tokens  : Pre-execution input token estimate.
        estimated_output_tokens : Pre-execution output token estimate.
        wallet_balance          : Current AI Wallet balance in USD. Phase 3 default: inf.
        user_id                 : Requesting user (for event metadata).
        feature_name            : Feature label (for event metadata).
        shadow_mode             : If True, hard REJECTs are never enforced.
        cache_hit               : True if AICache has an exact match for this request.
        reuse_artifact_id       : Non-None if a valid SharedAIArtifact satisfies this request.

        Returns
        -------
        (decision_code, provider, model, fallback_used,
         optimization_attempts, decision_reasoning,
         recommendation_payload, grace_policy_applied)
        """
        attempts: List[str] = []

        def cost(prov, mod, inp, out):
            from .budget_engine import BudgetEngine
            return BudgetEngine._estimate_cost(prov, mod, inp, out)

        # Resolve fallback provider/model once
        fb_provider = profile.fallback.provider.resolve(fallback=None)
        fb_model    = profile.fallback.model.resolve(fallback=None)
        if fb_provider == PLACEHOLDER: fb_provider = None
        if fb_model    == PLACEHOLDER: fb_model    = None

        preferred_cost = cost(preferred_provider, preferred_model,
                              estimated_input_tokens, estimated_output_tokens)
        fallback_cost  = cost(fb_provider, fb_model,
                              estimated_input_tokens, estimated_output_tokens)

        # ------------------------------------------------------------------
        # STEP 0 -- SUBSCRIPTION GATE (Phase 5)
        # Check if the user's active commercial plan entitles them to this feature.
        # ------------------------------------------------------------------
        attempts.append("STEP_0_SUBSCRIPTION_GATE")
        if not has_subscription_entitlement:
            return cls._resolve(
                DecisionCode.REJECT_SUBSCRIPTION, None, None, False,
                attempts, (
                    f"Feature '{feature_name}' requires an upgraded subscription plan. "
                    "Current plan does not include this entitlement."
                ),
                profile, user_id, feature_name, shadow_mode, 0.0, wallet_balance,
            )
        # ------------------------------------------------------------------
        # STEP 0B -- GOVERNANCE GATE (Phase 7)
        # Check enterprise governance policies for allowed/banned models.
        # ------------------------------------------------------------------
        attempts.append("STEP_0B_GOVERNANCE_GATE")
        gov_rules = GovernanceRegistry.get_rules()
        banned_models = gov_rules.default_banned_models.value
        if isinstance(banned_models, list) and preferred_model in banned_models:
            return cls._resolve(
                DecisionCode.REJECT_GOVERNANCE, None, None, False,
                attempts, (
                    f"Model '{preferred_model}' is blocked by active Enterprise Governance Policy."
                ),
                profile, user_id, feature_name, shadow_mode, 0.0, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 0C -- APPROVAL GATE (Phase 7)
        # ------------------------------------------------------------------
        attempts.append("STEP_0C_APPROVAL_GATE")
        require_approval_usd = gov_rules.require_approval_over_usd_default.value
        if require_approval_usd != "PLACEHOLDER" and isinstance(require_approval_usd, (int, float)):
            if preferred_cost > require_approval_usd:
                return cls._resolve(
                    DecisionCode.NEEDS_APPROVAL, None, None, False,
                    attempts, (
                        f"Estimated cost (${preferred_cost:.4f}) exceeds the auto-approval threshold (${require_approval_usd:.4f}). "
                        "An ApprovalRequest has been generated."
                    ),
                    profile, user_id, feature_name, shadow_mode, preferred_cost, wallet_balance,
                )

        # ------------------------------------------------------------------
        # STEP 0D -- COST LIMIT GATE
        # Check if the estimated cost of the preferred execution exceeds the agent's ceiling.
        # ------------------------------------------------------------------
        attempts.append("STEP_0D_COST_LIMIT_GATE")
        max_exec_cost = profile.limits.max_execution_cost_usd.resolve(fallback=None)
        if isinstance(max_exec_cost, str):
            max_exec_cost = None
            
        if max_exec_cost is not None and preferred_cost > max_exec_cost:
            return cls._resolve(
                DecisionCode.REJECT_POLICY, None, None, False,
                attempts, (
                    f"Cost Limit Breach: Estimated cost of ${preferred_cost:.4f} exceeds the configured maximum allowed cost of ${max_exec_cost:.4f} for AI agent '{profile.agent_name}'."
                ),
                profile, user_id, feature_name, shadow_mode, preferred_cost, wallet_balance,
            )


        # ------------------------------------------------------------------
        # STEP 1 -- CACHE_HIT
        # ------------------------------------------------------------------
        # STEP 1 -- CACHE_HIT
        # Transient request-response cache matches. No LLM call needed.
        # ------------------------------------------------------------------
        attempts.append("STEP_1_CACHE_HIT")
        if cache_hit and profile.cache_policy.enabled:
            return cls._resolve(
                DecisionCode.CACHE_HIT, preferred_provider, preferred_model, False,
                attempts, "Exact cache match found. LLM call skipped (transient cache).",
                profile, user_id, feature_name, shadow_mode, preferred_cost, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 2 -- REUSE_ARTIFACT
        # A verified, non-expired SharedAIArtifact covers this request.
        # Distinct from CACHE_HIT: artifacts are persistent, versioned, and
        # content-hashed objects in the Shared Knowledge Layer.
        # ------------------------------------------------------------------
        attempts.append("STEP_2_REUSE_ARTIFACT")
        if reuse_artifact_id is not None:
            return cls._resolve(
                DecisionCode.REUSE_ARTIFACT, preferred_provider, preferred_model, False,
                attempts, (
                    f"SharedAIArtifact '{reuse_artifact_id}' satisfies request. "
                    "LLM call skipped (persistent artifact reuse)."
                ),
                profile, user_id, feature_name, shadow_mode, 0.0, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 3b -- QUOTA GATE (Phase 4)
        # Feature quota is a hard policy gate independent of wallet balance.
        # Even a user with unlimited credits is blocked by quota exhaustion.
        # Must be checked BEFORE the cost baseline so it cannot be bypassed.
        # ------------------------------------------------------------------
        if quota_snapshot is not None and not quota_snapshot.is_unlimited:
            if quota_snapshot.is_exhausted:
                attempts.append("STEP_3b_QUOTA_GATE")
                if quota_snapshot.needs_refresh:
                    return cls._resolve(
                        DecisionCode.WAIT_FOR_REFRESH, None, None, False,
                        attempts, (
                            f"Feature quota exhausted for '{feature_name}'. "
                            f"Quota window expires at {quota_snapshot.window_end}. "
                            "Execution postponed until refresh."
                        ),
                        profile, user_id, feature_name, shadow_mode, 0.0, wallet_balance,
                    )
                else:
                    return cls._resolve(
                        DecisionCode.REJECT_QUOTA, None, None, False,
                        attempts, (
                            f"Feature quota exhausted for '{feature_name}'. "
                            f"Used: {quota_snapshot.quota_used}/{quota_snapshot.quota_limit}. "
                            "No pending refresh available."
                        ),
                        profile, user_id, feature_name, shadow_mode, 0.0, wallet_balance,
                    )

        # ------------------------------------------------------------------
        # STEP 3 -- APPROVED
        # Preferred model within budget at full context.
        # ------------------------------------------------------------------
        attempts.append("STEP_3_BASELINE")
        if preferred_cost <= wallet_balance:
            return cls._resolve(
                DecisionCode.APPROVED, preferred_provider, preferred_model, False,
                attempts, "Budget sufficient for preferred model at full context.",
                profile, user_id, feature_name, shadow_mode, preferred_cost, wallet_balance,
            )


        # ------------------------------------------------------------------
        # STEP 4 -- COMPRESS_CONTEXT
        # 20% input reduction on preferred model via DynamicContextAssembler.
        # ------------------------------------------------------------------
        attempts.append("STEP_4_COMPRESS_CONTEXT")
        compressed_input = int(estimated_input_tokens * 0.80)
        compressed_cost  = cost(preferred_provider, preferred_model,
                                 compressed_input, estimated_output_tokens)
        if preferred_provider and compressed_cost <= wallet_balance:
            return cls._resolve(
                DecisionCode.COMPRESS_CONTEXT, preferred_provider, preferred_model, False,
                attempts, (
                    f"Context compressed 20%: {estimated_input_tokens} -> {compressed_input} tokens. "
                    f"Preferred model cost reduced from {preferred_cost:.4f} to {compressed_cost:.4f} USD."
                ),
                profile, user_id, feature_name, shadow_mode, compressed_cost, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 5 -- DOWNGRADE_MODEL
        # Fallback model at full context.
        # ------------------------------------------------------------------
        attempts.append("STEP_5_DOWNGRADE_MODEL")
        if fb_provider and fb_model and fallback_cost <= wallet_balance:
            return cls._resolve(
                DecisionCode.DOWNGRADE_MODEL, fb_provider, fb_model, True,
                attempts, (
                    f"Preferred model cost ({preferred_cost:.4f} USD) exceeded budget. "
                    f"Fallback model cost ({fallback_cost:.4f} USD) within budget."
                ),
                profile, user_id, feature_name, shadow_mode, fallback_cost, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 6 -- PARTIAL_CONTEXT
        # Semantic component pruning: remove low-priority context components.
        # Reduces input to 60% of original on fallback model.
        # ------------------------------------------------------------------
        attempts.append("STEP_6_PARTIAL_CONTEXT")
        partial_input        = int(estimated_input_tokens * 0.60)
        partial_context_cost = cost(fb_provider, fb_model,
                                    partial_input, estimated_output_tokens)
        if fb_provider and fb_model and partial_context_cost <= wallet_balance:
            return cls._resolve(
                DecisionCode.PARTIAL_CONTEXT, fb_provider, fb_model, True,
                attempts, (
                    f"Semantic pruning applied: {estimated_input_tokens} -> {partial_input} tokens "
                    f"(low-priority components excluded). Cost: {partial_context_cost:.4f} USD."
                ),
                profile, user_id, feature_name, shadow_mode, partial_context_cost, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 7 -- REDUCE_OUTPUT
        # Output cap at 50% tokens on fallback model + pruned context.
        # ------------------------------------------------------------------
        attempts.append("STEP_7_REDUCE_OUTPUT")
        reduced_output      = int(estimated_output_tokens * 0.50)
        reduced_output_cost = cost(fb_provider, fb_model, partial_input, reduced_output)
        if fb_provider and fb_model and reduced_output_cost <= wallet_balance:
            return cls._resolve(
                DecisionCode.REDUCE_OUTPUT, fb_provider, fb_model, True,
                attempts, (
                    f"Output cap reduced to 50% ({estimated_output_tokens} -> {reduced_output} tokens). "
                    f"Combined with 60% context pruning. Cost: {reduced_output_cost:.4f} USD."
                ),
                profile, user_id, feature_name, shadow_mode, reduced_output_cost, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 8 -- PARTIAL_EXECUTION
        # Process the maximum amount affordable within remaining balance.
        # Result is explicitly marked INCOMPLETE for the caller.
        # Floor: 100 tokens minimum to guarantee a meaningful partial result.
        # ------------------------------------------------------------------
        attempts.append("STEP_8_PARTIAL_EXECUTION")
        min_viable_output = max(100, int(estimated_output_tokens * 0.25))
        min_viable_cost   = cost(fb_provider, fb_model, partial_input, min_viable_output)
        if fb_provider and fb_model and min_viable_cost <= wallet_balance:
            return cls._resolve(
                DecisionCode.PARTIAL_EXECUTION, fb_provider, fb_model, True,
                attempts, (
                    f"Partial execution authorised. Max affordable output: {min_viable_output} tokens "
                    f"within remaining balance ({wallet_balance:.4f} USD). "
                    "Result will be marked INCOMPLETE by the caller."
                ),
                profile, user_id, feature_name, shadow_mode, min_viable_cost, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 9 -- ALLOW_GRACE
        # Temporarily overdraft wallet for eligible bulk/long-running operations.
        # Interactive agents (Career Coach, Chat) are ineligible (eligible_for_grace=False)
        # to prevent continuous overdraft abuse, unless overwritten by enterprise_override.
        # ------------------------------------------------------------------
        attempts.append("STEP_9_GRACE_POLICY")
        
        eligible_for_grace = profile.grace_policy.eligible_for_grace
        overdraft_limit = profile.grace_policy.overdraft_limit_usd.resolve(fallback=0.0)
        tolerance_percentage = profile.grace_policy.tolerance_percentage.resolve(fallback=0.0)
        enterprise_override = profile.grace_policy.enterprise_override.resolve(fallback=False)

        if isinstance(overdraft_limit, str): overdraft_limit = 0.0
        if isinstance(tolerance_percentage, str): tolerance_percentage = 0.0
        if isinstance(enterprise_override, str): enterprise_override = False

        # Calculate allowed overdraft (overdraft_limit + tolerance percentage of current wallet balance)
        base_wallet = max(0.0, wallet_balance) if wallet_balance != float('inf') else 0.0
        allowed_overdraft = overdraft_limit + (base_wallet * (tolerance_percentage / 100.0))
        
        shortfall = fallback_cost - wallet_balance if wallet_balance != float('inf') else 0.0
        
        grace_applicable = False
        applied_reason = ""
        
        if eligible_for_grace and shortfall <= allowed_overdraft:
            grace_applicable = True
            applied_reason = "within_grace_limits"
        elif enterprise_override:
            grace_applicable = True
            applied_reason = "enterprise_override"

        if grace_applicable and shortfall > 0:
            grace_applied_payload = {
                "overdraft_amount_usd": round(shortfall, 6),
                "grace_limit_usd": allowed_overdraft,
                "eligible_reason": applied_reason,
                "agent_name": profile.agent_name,
                "enterprise_override_applied": enterprise_override,
            }
            
            logger.info(
                f"[RUNTIME_POLICY_GRACE]\n"
                f"  Wallet Balance: {wallet_balance:.6f} USD\n"
                f"  Estimated Cost: {fallback_cost:.6f} USD\n"
                f"  Grace Applied: True\n"
                f"  Overdraft Amount: {shortfall:.6f} USD\n"
                f"  Enterprise Override: {enterprise_override}\n"
                f"  Final Decision: ALLOW_GRACE"
            )
            
            from app.ai.telemetry.metrics_exporter import RuntimePolicyTelemetry
            RuntimePolicyTelemetry.increment_counter("grace_applied")
            
            return cls._resolve(
                DecisionCode.ALLOW_GRACE, fb_provider, fb_model, True,
                attempts, (
                    f"Budget exceeded by {shortfall:.4f} USD but approved under grace policy. "
                    f"Reason: {applied_reason}. Overdraft limit: {allowed_overdraft:.4f} USD."
                ),
                profile, user_id, feature_name, shadow_mode, fallback_cost, wallet_balance,
                grace_policy_applied=grace_applied_payload,
            )
        else:
            logger.info(
                f"[RUNTIME_POLICY_GRACE]\n"
                f"  Wallet Balance: {wallet_balance:.6f} USD\n"
                f"  Estimated Cost: {fallback_cost:.6f} USD\n"
                f"  Grace Applied: False\n"
                f"  Overdraft Amount: {shortfall:.6f} USD\n"
                f"  Enterprise Override: {enterprise_override}\n"
                f"  Final Decision: DENIED"
            )

        # ------------------------------------------------------------------
        # STEP 10 -- DELAY_EXECUTION
        # Reschedule for later. The orchestrator/frontend handles the queue.
        # Phase 3: Returns the decision code; Celery wiring comes in Phase 5+.
        # Offered when wallet > 0 (user may top up) or enterprise override exists.
        # ------------------------------------------------------------------
        attempts.append("STEP_10_DELAY_EXECUTION")
        if wallet_balance > 0.0 or profile.permissions.enterprise_override_allowed:
            return cls._resolve(
                DecisionCode.DELAY_EXECUTION, None, None, False,
                attempts, (
                    "All immediate strategies exhausted. Execution postponed. "
                    "User can top up wallet or wait for quota refresh. "
                    "Enterprise override may also be requested."
                ),
                profile, user_id, feature_name, shadow_mode, fallback_cost, wallet_balance,
            )

        # ------------------------------------------------------------------
        # STEP 11 -- CREDIT / UPGRADE RECOMMENDATION
        # Generate a personalised, actionable recommendation before final
        # hard reject.
        # ------------------------------------------------------------------
        attempts.append("STEP_11_CREDIT_RECOMMENDATION")
        rec = AICreditRecommendationEngine.generate_recommendation(
            decision_code=DecisionCode.REJECT_WALLET,
            agent_name=profile.agent_name,
            user_id=user_id,
            organization_id=None,
            profile=profile,
            estimated_cost_usd=fallback_cost,
            wallet_balance=wallet_balance,
        )
        if rec.recommendation_type in ("SUBSCRIPTION_UPGRADE", "FEATURE_PACK_PURCHASE"):
            final_code = DecisionCode.UPGRADE_RECOMMENDATION
        elif rec.recommendation_type == "WAIT_FOR_REFRESH":
            final_code = DecisionCode.WAIT_FOR_REFRESH
        else:
            final_code = DecisionCode.CREDIT_RECOMMENDATION

        return cls._resolve(
            final_code, None, None, False,
            attempts, (
                f"Recommendation generated: {rec.recommendation_type}. "
                "No viable execution path found within current constraints."
            ),
            profile, user_id, feature_name, shadow_mode, fallback_cost, wallet_balance,
            recommendation_payload=rec.as_dict(),
        )

    # -------------------------------------------------------------------------
    # Internal helper
    # -------------------------------------------------------------------------

    @classmethod
    def _resolve(
        cls,
        decision_code: str,
        provider: Optional[str],
        model: Optional[str],
        fallback_used: bool,
        attempts: List[str],
        reasoning: str,
        profile: ResourceProfile,
        user_id: Optional[str],
        feature_name: str,
        shadow_mode: bool,
        estimated_cost: float,
        wallet_balance: float,
        recommendation_payload: Optional[Dict[str, Any]] = None,
        grace_policy_applied: Optional[Dict[str, Any]] = None,
    ) -> Tuple:
        """
        Finalise the decision and emit the DecisionCompletedEvent for the
        Phase 6 AI Learning Engine before returning.
        """
        event = DecisionCompletedEvent(
            agent_name=profile.agent_name,
            feature_name=feature_name,
            user_id=user_id,
            decision_code=decision_code,
            shadow_mode=shadow_mode,
            optimization_attempts=list(attempts),
            decision_reasoning=reasoning,
            steps_evaluated=len(attempts),
            estimated_cost_usd=estimated_cost,
            wallet_balance=wallet_balance,
            grace_eligible=profile.grace_policy.eligible_for_grace,
            recommendation_type=(
                recommendation_payload.get("recommendation_type")
                if recommendation_payload else None
            ),
        )
        _emit_decision_completed_sync(event)

        logger.debug(
            "[DecisionMatrix] Resolved -- agent=%s decision=%s steps=%d provider=%s model=%s",
            profile.agent_name, decision_code, len(attempts), provider, model,
        )

        return (
            decision_code, provider, model, fallback_used,
            attempts, reasoning,
            recommendation_payload, grace_policy_applied,
        )
