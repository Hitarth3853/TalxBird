import asyncio
import logging
from typing import Any, Callable

logger = logging.getLogger("app.ai.retry")

def resolve_retry_count(agent_name: str) -> int:
    """
    Resolves the effective retry count for a given agent name with registry precedence:
    1. retry_policy.max_retries
    2. limits.retries
    3. Fallback default of 3
    """
    from app.ai.registry.resource_profiles import ResourceProfileRegistry
    profile = ResourceProfileRegistry.get(agent_name)
    if not profile:
        return 3

    # Precedence: retry_policy.max_retries first
    max_retries_val = profile.retry_policy.max_retries.resolve(fallback=None)
    if max_retries_val is not None and not isinstance(max_retries_val, str):
        return int(max_retries_val)

    # limits.retries second
    retries_val = profile.limits.retries.resolve(fallback=None)
    if retries_val is not None and not isinstance(retries_val, str):
        return int(retries_val)

    return 3

def log_retry(agent_name: str, attempt_num: int, max_attempts: int, delay: float, reason: str, outcome: str):
    """Logs the retry attempts in the required structured format."""
    logger.info(
        f"[RUNTIME_POLICY_RETRY]\n"
        f"  Agent: {agent_name}\n"
        f"  Attempt Number: {attempt_num}\n"
        f"  Maximum Attempts: {max_attempts}\n"
        f"  Delay: {delay:.2f}s\n"
        f"  Failure Reason: {reason}\n"
        f"  Final Outcome: {outcome}"
    )

async def execute_with_retry(agent_name: str, func: Callable, *args, **kwargs) -> Any:
    """
    Executes an async function with standard registry-driven retries and exponential backoff.
    """
    from app.ai.registry.resource_profiles import ResourceProfileRegistry
    from app.ai.telemetry.metrics_exporter import RuntimePolicyTelemetry
    
    max_retries = resolve_retry_count(agent_name)
    max_attempts = max_retries + 1
    
    profile = ResourceProfileRegistry.get(agent_name)
    backoff_strategy = "exponential"
    if profile:
        backoff_strategy = getattr(profile.retry_policy, "backoff_strategy", "exponential")
        
    base_delay = 2.0
    
    for attempt in range(1, max_attempts + 1):
        # Record execution attempt for metrics
        RuntimePolicyTelemetry.increment_counter("total_executions")
        
        try:
            return await func(*args, **kwargs)
        except Exception as e:
            if attempt == max_attempts:
                log_retry(
                    agent_name=agent_name,
                    attempt_num=attempt,
                    max_attempts=max_attempts,
                    delay=0.0,
                    reason=str(e),
                    outcome="FAILED"
                )
                raise e
            
            # Calculate delay based on strategy
            if backoff_strategy == "exponential":
                delay = base_delay * (2 ** (attempt - 1))
            else:
                delay = base_delay
                
            log_retry(
                agent_name=agent_name,
                attempt_num=attempt,
                max_attempts=max_attempts,
                delay=delay,
                reason=str(e),
                outcome="RETRYING"
            )
            
            # Record retry attempt for metrics
            RuntimePolicyTelemetry.increment_counter("retry_attempts")
            
            await asyncio.sleep(delay)
