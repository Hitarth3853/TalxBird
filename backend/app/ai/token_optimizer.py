from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
import hashlib
import json
import logging
from .embedding_storage import StorageRouter
from app.models import ApplicantMemoryChunk, SharedAIArtifact
from .budget_engine import BudgetEngine
from .context_engine import DynamicContextAssembler
from .prompt_manager import DatabasePromptManager
from .router import PolicyDrivenModelRouter
from app.models import AIRoutingLog, AIModelRegistry

logger = logging.getLogger(__name__)

class TokenOptimizer:
    """
    Optimizes AI execution by intercepting requests and exhausting deterministic,
    cached, and local vector searches before allowing LLM invocation.
    """

    @staticmethod
    def _compute_state_hash(context: Dict[str, Any]) -> str:
        serialized = json.dumps(context, sort_keys=True)
        return hashlib.sha256(serialized.encode('utf-8')).hexdigest()

    @staticmethod
    async def optimize_and_execute(
        db: Session,
        user_id: str,
        feature_name: str,
        agent_name: str,
        context: Dict[str, Any],
        schema: Dict[str, Any] = None,
        force_ai: bool = False,
        action_type: str = "json"  # json, text, embedding
    ) -> Any:
        """
        The central interceptor for ALL AI generation requests (json, text, embeddings).
        Enforces governance: Context -> Budget -> Wallet -> DB Prompt -> Router -> LLM -> Settlement.
        """
        # For embeddings, we just pass string text in context['text'] typically.
        # But we still hash it for caching.
        profile = None
        context_hash = TokenOptimizer._compute_state_hash(context)
        
        if not force_ai:
            # 1. Cache Check (SharedAIArtifacts)
            cached = await DynamicContextAssembler.get_cached_artifact(db, feature_name, user_id, context_hash)
            if cached:
                logger.info(f"[TokenOptimizer] Cache HIT for {feature_name} (User: {user_id})")
                return cached.payload
 
            # 2. Deterministic Metric Check
            if feature_name == "career_health_score" and action_type == "json":
                score = TokenOptimizer._compute_deterministic_health_score(context)
                await DynamicContextAssembler.save_artifact(
                    db, feature_name, user_id, {"score": score}, context_hash, source_model="deterministic_engine"
                )
                return {"score": score}

        # Concurrency Limiter Slot Acquisition
        from app.ai.concurrency_limiter import ConcurrencyLimiter
        execution_id = None
        try:
            execution_id = await ConcurrencyLimiter.acquire_slot(user_id, agent_name)
        except PermissionError as concurrency_err:
            # Log concurrency rejection
            reg_vals = {}
            if profile:
                reg_vals = {
                    "max_input_tokens": profile.limits.max_input_tokens.resolve(fallback=None),
                    "max_output_tokens": profile.limits.max_output_tokens.resolve(fallback=None),
                    "max_execution_cost_usd": profile.limits.max_execution_cost_usd.resolve(fallback=None),
                    "timeout_ms": profile.limits.timeout_ms.resolve(fallback=None),
                    "retries": profile.limits.retries.resolve(fallback=None),
                    "cache_ttl_seconds": profile.limits.cache_ttl_seconds.resolve(fallback=None),
                    "concurrent_executions_max": profile.permissions.concurrent_executions_max.resolve(fallback=None),
                    "eligible_for_grace": profile.grace_policy.eligible_for_grace,
                    "overdraft_limit_usd": profile.grace_policy.overdraft_limit_usd.resolve(fallback=None),
                    "tolerance_percentage": profile.grace_policy.tolerance_percentage.resolve(fallback=None),
                    "enterprise_override": profile.grace_policy.enterprise_override.resolve(fallback=None),
                    "upgrade_paths": profile.recommendation_policy.upgrade_paths.resolve(fallback=None)
                }
            from datetime import datetime, timezone
            logger.info(
                f"[RUNTIME_POLICY_DECISION]\n"
                f"  AI Agent: {agent_name}\n"
                f"  User: {user_id}\n"
                f"  Policy Applied: Registry-Driven Runtime Policy\n"
                f"  Registry Values: {json.dumps(reg_vals)}\n"
                f"  Decision: REJECT_CONCURRENCY\n"
                f"  Execution Result: FAILED\n"
                f"  Timestamp: {datetime.now(timezone.utc).isoformat()}"
            )
            raise concurrency_err

        result = None
        dec_code = "UNKNOWN"
        try:
            # 3. Dynamic Subscription Gating
            user_plan = "free"
            if user_id != "system":
                try:
                    from sqlalchemy import select
                    from app.models import User
                    user_res = await db.execute(select(User).where(User.id == user_id))
                    user = user_res.scalar_one_or_none()
                    if user and user.profile:
                        user_plan = user.profile.get("plan", "free")
                except Exception as e:
                    logger.error(f"[TokenOptimizer] Failed to fetch user plan: {e}")
                    
            from .authorization import AIAuthorization
            try:
                AIAuthorization.authorize_agent(user_plan, agent_name)
            except PermissionError as auth_err:
                logger.error(f"[TokenOptimizer] Subscription gate REJECTED for {agent_name}: {auth_err}")
                raise auth_err

            # 4. Budget Validation & Execution Contract
            from .budget_engine import BudgetEngine
            from .wallet_service import WalletService
            from .budget_engine import DecisionCode
            from app.services.hiring_intelligence_engine import HiringIntelligenceEngine
            
            # Check Job Engagement Engine if a job_id is present in context
            job_id = context.get('job_id')
            if job_id:
                engagement = await HiringIntelligenceEngine.get_job_engagement(db, str(job_id))
                if engagement and engagement['state'] in ['Dormant', 'Paused', 'Closed', 'Expired', 'Archived', 'Filled']:
                    logger.warning(f"[TokenOptimizer] Blocking AI execution for Job {job_id} due to engagement state: {engagement['state']}")
                    raise PermissionError(f"AI Execution Rejected: Job is {engagement['state']}")
            
            # Estimate cost dynamically based on context length
            estimated_input_chars = len(json.dumps(context))
            
            # Generate the execution contract
            contract = await BudgetEngine.evaluate_budget(
                agent_name=agent_name,
                feature_name=feature_name,
                user_id=user_id if user_id != "system" else None,
                estimated_input_chars=estimated_input_chars,
                context_configuration={} # Agent templates are already resolved
            )
            dec_code = contract.decision_code
            
            # 5. Decision Matrix Enforcement
            if not contract.is_approved:
                logger.error(f"[TokenOptimizer] Execution rejected: {contract.decision_code}")
                # If rejected due to cost limit breach, raise structured policy error
                if contract.decision_code == DecisionCode.REJECT_POLICY and "Cost Limit Breach" in (contract.decision_reasoning or ""):
                    from .registry.resource_profiles import ResourceProfileRegistry
                    profile = ResourceProfileRegistry.get(agent_name)
                    max_exec_cost = profile.limits.max_execution_cost_usd.resolve(fallback=0.0) if profile else 0.0
                    if isinstance(max_exec_cost, str): max_exec_cost = 0.0
                    error_details = {
                        "estimated_cost": contract.estimated_cost_usd or 0.0,
                        "maximum_allowed_cost": max_exec_cost,
                        "ai_agent": agent_name,
                        "requested_operation": feature_name,
                        "reason_for_rejection": contract.decision_reasoning
                    }
                    raise PermissionError(json.dumps(error_details))
                raise PermissionError(f"AI Execution Rejected: {contract.decision_code}")
                
            if contract.decision_code == DecisionCode.CACHE_HIT:
                logger.warning(f"[TokenOptimizer] Cache miss, but ALLOW_CACHE_ONLY enforced.")
                raise PermissionError("Cache miss on ALLOW_CACHE_ONLY policy")

            # 6. Wallet Reservation
            reservation_id = None
            try:
                if user_id != "system":
                    cost_estimate = contract.estimated_cost_usd or 0.01
                    res_val = await WalletService.reserve(user_id, cost_estimate, contract.contract_id, feature_name)
                    reservation_id = res_val.reservation_id
            except Exception as e:
                logger.error(f"[TokenOptimizer] Wallet reservation failed: {e}")
                raise PermissionError(f"Wallet funding unavailable: {e}")

            # 7. Dynamic Input Token Reduction & Enforcement
            from .registry.resource_profiles import ResourceProfileRegistry
            profile = ResourceProfileRegistry.get(agent_name)
            
            max_in_limit = 20000
            if profile:
                resolved_max_in = profile.limits.max_input_tokens.resolve(fallback=20000)
                if not isinstance(resolved_max_in, str):
                    max_in_limit = resolved_max_in
                    
            estimated_tokens = estimated_input_chars // 4
            final_tokens = estimated_tokens
            reduction_strategies = []
            execution_status = "PROCEEDED"
            
            if estimated_tokens > max_in_limit:
                context, reduction_strategies = TokenOptimizer._reduce_context(context, agent_name, max_in_limit)
                final_tokens = max(1, len(json.dumps(context)) // 4)
                if final_tokens > max_in_limit:
                    execution_status = "REJECTED"
                    logger.error(
                        f"[INPUT_TOKEN_ENFORCEMENT] Agent: {agent_name} | "
                        f"Limit: {max_in_limit} | Est: {estimated_tokens} | Final: {final_tokens} | "
                        f"Strategies: {reduction_strategies} | Status: {execution_status}"
                    )
                    if user_id != "system" and reservation_id:
                        await WalletService.refund(str(reservation_id), reason="input_token_limit_breached", contract_id=contract.contract_id)
                    await BudgetEngine.finalize_contract(contract.contract_id, final_cost=0.0, success=False, error_details="Input tokens limit breached after reduction")
                    raise PermissionError(
                        f"AI Context Exceeded: Est input tokens {final_tokens} exceeds hard limit {max_in_limit} "
                        f"after attempting reduction strategies: {reduction_strategies}"
                    )
                
                logger.info(
                    f"[INPUT_TOKEN_ENFORCEMENT] Agent: {agent_name} | "
                    f"Limit: {max_in_limit} | Est: {estimated_tokens} | Final: {final_tokens} | "
                    f"Strategies: {reduction_strategies} | Status: {execution_status}"
                )

            # 8. Prompt Fetching & Routing Chain Construction
            system_prompt = None
            if action_type in ("json", "text"):
                system_prompt = await DatabasePromptManager.get_system_prompt(agent_name, db)
                
            preferred_provider = "openai"
            preferred_model = "gpt-4o-mini"
            fallback_provider = "openai"
            fallback_model = "gpt-4o-mini"
            if profile:
                preferred_provider = profile.preferred.provider.resolve(fallback="openai")
                preferred_model = profile.preferred.model.resolve(fallback="gpt-4o-mini")
                fallback_provider = profile.fallback.provider.resolve(fallback="openai")
                fallback_model = profile.fallback.model.resolve(fallback="gpt-4o-mini")

            # Construct sequential priority failover chain
            chain = []
            chain.append((preferred_provider, preferred_model))
            if (fallback_provider, fallback_model) not in chain:
                chain.append((fallback_provider, fallback_model))
            
            # Add secondary alternates if not already tried
            tried_providers = {p for p, m in chain}
            all_possible = [
                ("openai", "gpt-4o-mini"),
                ("gemini", "gemini-1.5-flash"),
                ("anthropic", "claude-3-5-sonnet")
            ]
            for p, m in all_possible:
                if p not in tried_providers:
                    chain.append((p, m))

            # 9. Execute through Priority Failover Loop
            from .gateway import AIGateway
            import time
            start_time = time.time()
            result = None
            actual_provider = None
            actual_model = None
            last_error = None
            fallback_occurred = False
            override_reason = "normal execution"

            # Resolve output and timeout configurations
            max_out = None
            timeout_sec = None
            resolved_timeout = 30000
            if profile:
                resolved_max_out = profile.limits.max_output_tokens.resolve(fallback=2048)
                if not isinstance(resolved_max_out, str):
                    max_out = resolved_max_out
                resolved_timeout_val = profile.limits.timeout_ms.resolve(fallback=30000)
                if not isinstance(resolved_timeout_val, str):
                    resolved_timeout = resolved_timeout_val
                    timeout_sec = float(resolved_timeout_val) / 1000.0
            
            async def invoke_gateway(prov: str, mod: str) -> Any:
                logger.info(f"[TokenOptimizer] Invoking LLM ({prov}/{mod}) for {feature_name} (Contract: {contract.contract_id}).")
                if action_type == "json":
                    return await AIGateway._internal_generate_structured_json(
                        agent_name=agent_name,
                        context=context,
                        schema=schema,
                        model=mod,
                        provider_name=prov,
                        system_prompt=system_prompt,
                        max_output_tokens=max_out,
                        timeout=timeout_sec
                    )
                elif action_type == "text":
                    return await AIGateway._internal_generate_text(
                        agent_name=agent_name,
                        context=context,
                        model=mod,
                        provider_name=prov,
                        system_prompt=system_prompt,
                        max_output_tokens=max_out,
                        timeout=timeout_sec
                    )
                elif action_type == "embedding":
                    text = context.get('text', '')
                    return await AIGateway._internal_generate_embedding(
                        text=text,
                        model=mod,
                        provider_name=prov,
                        timeout=timeout_sec
                    )
                else:
                    raise ValueError(f"Unknown action_type: {action_type}")

            def get_sub_tier_req():
                if profile:
                    return profile.permissions.minimum_subscription_tier.resolve(fallback="free")
                return "free"

            for idx, (prov, mod) in enumerate(chain):
                # Health status validation from active DB Model Registry
                is_healthy = True
                try:
                    query = select(AIModelRegistry).where(
                        AIModelRegistry.provider == prov,
                        AIModelRegistry.model_id == mod
                    )
                    res = await db.execute(query)
                    reg_entry = res.scalar_one_or_none()
                    if reg_entry:
                        if not reg_entry.is_active or reg_entry.health_status != "HEALTHY":
                            is_healthy = False
                            logger.warning(f"[TokenOptimizer] Model {prov}/{mod} is unhealthy/inactive in DB registry.")
                except Exception as e:
                    logger.error(f"[TokenOptimizer] Health check lookup failed for {prov}/{mod}: {e}")

                if not is_healthy:
                    fallback_occurred = True
                    override_reason = f"Provider/Model {prov}/{mod} is unhealthy/inactive in registry."
                    continue

                if idx > 0:
                    fallback_occurred = True
                    override_reason = f"Failover triggered from previous failures."
                    from datetime import datetime, timezone
                    logger.warning(
                        f"[LLM_FAILOVER] Request: {contract.contract_id} | Original: {preferred_provider}/{preferred_model} | "
                        f"Fallback: {prov}/{mod} | Reason: {last_error or 'Registry Health Fail'} | Timestamp: {datetime.now(timezone.utc).isoformat()}"
                    )

                actual_provider = prov
                actual_model = mod

                # Recalculate cost for cost limit checks
                rates = {"input_per_1k": 0.005, "output_per_1k": 0.015}
                try:
                    q = select(AIModelRegistry).where(AIModelRegistry.provider == prov, AIModelRegistry.model_id == mod)
                    r = await db.execute(q)
                    entry = r.scalar_one_or_none()
                    if entry:
                        rates = {"input_per_1k": entry.cost_per_1k_in, "output_per_1k": entry.cost_per_1k_out}
                except Exception:
                    pass

                est_cost = (estimated_input_chars // 4 / 1000.0) * rates["input_per_1k"] + ((max_out or 2048) / 1000.0) * rates["output_per_1k"]
                
                # Enforce cost gate
                max_exec_cost = profile.limits.max_execution_cost_usd.resolve(fallback=0.0) if profile else 0.0
                if isinstance(max_exec_cost, str): max_exec_cost = 0.0
                
                if max_exec_cost > 0.0 and est_cost > max_exec_cost:
                    logger.warning(f"[TokenOptimizer] Failover candidate {prov}/{mod} exceeds maximum cost limit. Skipping.")
                    last_error = f"Candidate exceeds max cost limit (Est: {est_cost:.4f} USD)"
                    continue

                logger.info(
                    f"[COST_ENFORCEMENT_PERMITTED]\n"
                    f"  Estimated Cost: {est_cost:.6f} USD\n"
                    f"  Allowed Maximum: {max_exec_cost:.6f} USD\n"
                    f"  Remaining Wallet: {contract.available_credits_at_request or 0.0:.6f} USD\n"
                    f"  Decision Path: {contract.optimization_attempts}"
                )

                try:
                    # Invoke actual provider execution wrapper using retry helper
                    from app.ai.retry_policy import execute_with_retry
                    result, usage = await execute_with_retry(agent_name, invoke_gateway, prov, mod)

                    duration_ms = int((time.time() - start_time) * 1000)
                    actual_input = usage.get('input_tokens', estimated_input_chars // 4)
                    actual_output = usage.get('output_tokens', max_out or 2048)
                    actual_cost = (actual_input / 1000.0) * rates["input_per_1k"] + (actual_output / 1000.0) * rates["output_per_1k"]

                    TokenOptimizer._log_routing_metadata_log(
                        agent_name=agent_name,
                        preferred_provider=preferred_provider,
                        preferred_model=preferred_model,
                        actual_provider=actual_provider,
                        actual_model=actual_model,
                        fallback_occurred=fallback_occurred,
                        override_reason=override_reason,
                        estimated_cost=contract.estimated_cost_usd or 0.0,
                        actual_cost=actual_cost,
                        duration_ms=duration_ms
                    )

                    TokenOptimizer._log_production_runtime_metrics(
                        agent_name=agent_name,
                        pref_provider=preferred_provider,
                        pref_model=preferred_model,
                        max_in=max_in_limit,
                        est_in=estimated_tokens,
                        max_out=max_out or 2048,
                        est_cost=contract.estimated_cost_usd or 0.0,
                        max_cost=max_exec_cost,
                        req_tier=get_sub_tier_req(),
                        user_sub=user_plan,
                        timeout_ms=resolved_timeout,
                        decision=contract.decision_code,
                        exec_status="PROCEEDED",
                        duration_ms=duration_ms
                    )

                    # Persist Routing Decision to DB
                    routing_log = AIRoutingLog(
                        request_id=str(contract.contract_id),
                        selected_model_id=actual_model,
                        routing_reason=f"Routing: {override_reason}",
                        execution_time_ms=duration_ms
                    )
                    db.add(routing_log)
                    await db.commit()

                    # Success Settlement
                    if user_id != "system" and reservation_id:
                        await WalletService.settle(
                            reservation_id=str(reservation_id),
                            actual_cost_usd=actual_cost,
                            contract_id=str(contract.contract_id),
                            provider=actual_provider,
                            model=actual_model,
                            actual_input_tokens=actual_input,
                            actual_output_tokens=actual_output
                        )
                    await BudgetEngine.finalize_contract(
                        str(contract.contract_id),
                        actual_input_tokens=actual_input,
                        actual_output_tokens=actual_output,
                        actual_cost_usd=actual_cost,
                        execution_latency_ms=duration_ms
                    )
                    break # Success, break execution chain

                except Exception as e:
                    last_error = str(e)
                    logger.error(f"[TokenOptimizer] Invocation of {prov}/{mod} failed: {e}")
                    # Continue looping to next failover provider

            if result is None:
                # All candidates in the execution chain failed
                duration_ms = int((time.time() - start_time) * 1000)
                TokenOptimizer._log_routing_metadata_log(
                    agent_name=agent_name,
                    preferred_provider=preferred_provider,
                    preferred_model=preferred_model,
                    actual_provider=actual_provider or preferred_provider,
                    actual_model=actual_model or preferred_model,
                    fallback_occurred=True,
                    override_reason=f"All providers failed. Last error: {last_error}",
                    estimated_cost=contract.estimated_cost_usd or 0.0,
                    actual_cost=0.0,
                    duration_ms=duration_ms
                )
                
                # Active reservation rollback
                if user_id != "system" and reservation_id:
                    await WalletService.refund(str(reservation_id), reason=f"All executions failed: {last_error}", contract_id=str(contract.contract_id))
                await BudgetEngine.finalize_contract(
                    str(contract.contract_id),
                    actual_input_tokens=0,
                    actual_output_tokens=0,
                    actual_cost_usd=0.0,
                    execution_latency_ms=duration_ms
                )
                raise PermissionError(f"AI Gateway invocation failed on all configured providers: {last_error}")

            # 10. Cache Result
            if result:
                await DynamicContextAssembler.save_artifact(
                    db, feature_name, user_id, result, context_hash, source_model=actual_model
                )
                
        except Exception as optimize_err:
            raise optimize_err
        finally:
            # Release concurrent execution slot
            ConcurrencyLimiter.release_slot(user_id, agent_name, execution_id)
            
            # Structured decision log
            reg_vals = {}
            if profile:
                reg_vals = {
                    "max_input_tokens": profile.limits.max_input_tokens.resolve(fallback=None),
                    "max_output_tokens": profile.limits.max_output_tokens.resolve(fallback=None),
                    "max_execution_cost_usd": profile.limits.max_execution_cost_usd.resolve(fallback=None),
                    "timeout_ms": profile.limits.timeout_ms.resolve(fallback=None),
                    "retries": profile.limits.retries.resolve(fallback=None),
                    "cache_ttl_seconds": profile.limits.cache_ttl_seconds.resolve(fallback=None),
                    "concurrent_executions_max": profile.permissions.concurrent_executions_max.resolve(fallback=None),
                    "eligible_for_grace": profile.grace_policy.eligible_for_grace,
                    "overdraft_limit_usd": profile.grace_policy.overdraft_limit_usd.resolve(fallback=None),
                    "tolerance_percentage": profile.grace_policy.tolerance_percentage.resolve(fallback=None),
                    "enterprise_override": profile.grace_policy.enterprise_override.resolve(fallback=None),
                    "upgrade_paths": profile.recommendation_policy.upgrade_paths.resolve(fallback=None)
                }
            
            from datetime import datetime, timezone
            dec_log_code = dec_code
            if 'auth_err' in locals():
                dec_log_code = "REJECT_SUBSCRIPTION"
            elif 'primary_exc' in locals() and 'fallback_exc' in locals():
                dec_log_code = "FAILED"
                
            logger.info(
                f"[RUNTIME_POLICY_DECISION]\n"
                f"  AI Agent: {agent_name}\n"
                f"  User: {user_id}\n"
                f"  Policy Applied: Registry-Driven Runtime Policy\n"
                f"  Registry Values: {json.dumps(reg_vals)}\n"
                f"  Decision: {dec_log_code}\n"
                f"  Execution Result: {'SUCCESS' if result else 'FAILED'}\n"
                f"  Timestamp: {datetime.now(timezone.utc).isoformat()}"
            )
            
        return result

    @staticmethod
    def _reduce_context(context: Dict[str, Any], agent_name: str, max_tokens: int) -> tuple[Dict[str, Any], List[str]]:
        import copy
        import json
        
        ctx = copy.deepcopy(context)
        strategies = []
        
        def tokens(c):
            return max(1, len(json.dumps(c)) // 4)
            
        current_tokens = tokens(ctx)
        if current_tokens <= max_tokens:
            return ctx, strategies
            
        # Strategy 1: Remove optional context
        optional_keys = ["optional_context", "additional_metadata", "metadata", "extra_info", "about_section", "company_culture"]
        for key in optional_keys:
            if key in ctx:
                del ctx[key]
                strategies.append("REMOVE_OPTIONAL_CONTEXT")
                current_tokens = tokens(ctx)
                if current_tokens <= max_tokens:
                    return ctx, strategies
                    
        # Strategy 2: Compress historical conversation
        history_keys = ["history", "messages", "conversations", "chat_history", "raw_history"]
        for key in history_keys:
            if key in ctx and isinstance(ctx[key], list):
                if len(ctx[key]) > 3:
                    ctx[key] = ctx[key][-3:]
                    strategies.append("COMPRESS_HISTORY")
                    current_tokens = tokens(ctx)
                    if current_tokens <= max_tokens:
                        return ctx, strategies
                if current_tokens > max_tokens:
                    ctx[key] = []
                    strategies.append("CLEAR_HISTORY")
                    current_tokens = tokens(ctx)
                    if current_tokens <= max_tokens:
                        return ctx, strategies
                        
        # Strategy 3: Remove duplicate/redundant candidate details
        candidate_keys = ["candidates", "applicants", "candidate_pool", "resumes"]
        for key in candidate_keys:
            if key in ctx and isinstance(ctx[key], list):
                modified = False
                for cand in ctx[key]:
                    if isinstance(cand, dict):
                        redundant_keys = ["work_history", "projects", "education", "hobbies", "summary", "raw_text", "reasons", "risks", "why", "interview_questions"]
                        for rkey in redundant_keys:
                            if rkey in cand:
                                del cand[rkey]
                                modified = True
                if modified:
                    strategies.append("STRIP_CANDIDATE_DETAILS")
                    current_tokens = tokens(ctx)
                    if current_tokens <= max_tokens:
                        return ctx, strategies
                        
        # Strategy 4: Reduce batch size when applicable
        for key in candidate_keys:
            if key in ctx and isinstance(ctx[key], list) and len(ctx[key]) > 1:
                modified = False
                while len(ctx[key]) > 1 and current_tokens > max_tokens:
                    ctx[key].pop()
                    modified = True
                if modified:
                    strategies.append("REDUCE_BATCH_SIZE")
                    current_tokens = tokens(ctx)
                    if current_tokens <= max_tokens:
                        return ctx, strategies
                        
        return ctx, strategies

    @staticmethod
    def _log_production_runtime_metrics(
        agent_name: str,
        pref_provider: str,
        pref_model: str,
        max_in: int,
        est_in: int,
        max_out: int,
        est_cost: float,
        max_cost: float,
        req_tier: str,
        user_sub: str,
        timeout_ms: int,
        decision: str,
        exec_status: str,
        duration_ms: int
    ):
        logger.info(
            f"[PRODUCTION_RUNTIME_METRICS]\n"
            f"  AI Agent: {agent_name}\n"
            f"  Preferred Provider: {pref_provider}\n"
            f"  Preferred Model: {pref_model}\n"
            f"  Input Token Limit: {max_in}\n"
            f"  Estimated Input Tokens: {est_in}\n"
            f"  Output Token Limit: {max_out}\n"
            f"  Estimated Cost: {est_cost:.6f} USD\n"
            f"  Maximum Allowed Cost: {max_cost:.6f} USD\n"
            f"  Subscription Tier Required: {req_tier}\n"
            f"  User Subscription: {user_sub}\n"
            f"  Timeout: {timeout_ms} ms\n"
            f"  Decision: {decision}\n"
            f"  Execution Status: {exec_status}\n"
            f"  Request Duration: {duration_ms} ms"
        )

    @staticmethod
    def _log_routing_metadata_log(
        agent_name: str,
        preferred_provider: str,
        preferred_model: str,
        actual_provider: str,
        actual_model: str,
        fallback_occurred: bool,
        override_reason: str,
        estimated_cost: float,
        actual_cost: float,
        duration_ms: int
    ):
        logger.info(
            f"[AI_ROUTING_METADATA]\n"
            f"  AI Agent: {agent_name}\n"
            f"  Preferred Provider: {preferred_provider}\n"
            f"  Preferred Model: {preferred_model}\n"
            f"  Actual Provider Used: {actual_provider}\n"
            f"  Actual Model Used: {actual_model}\n"
            f"  Whether a fallback occurred: {fallback_occurred}\n"
            f"  Reason for override: {override_reason}\n"
            f"  Estimated cost: {estimated_cost:.6f} USD\n"
            f"  Actual cost: {actual_cost:.6f} USD\n"
            f"  Execution duration: {duration_ms} ms"
        )

    @staticmethod
    def _compute_deterministic_health_score(context: Dict[str, Any]) -> int:
        # Simple heuristic
        score = 50
        applicant = context.get('applicant', {})
        if applicant.get('core_skills'): score += 20
        if applicant.get('years_experience', 0) > 2: score += 10
        if applicant.get('domain') != 'Unknown': score += 20
        return min(score, 100)
