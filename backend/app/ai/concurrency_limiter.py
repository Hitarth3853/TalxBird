import redis
import os
import uuid
import logging
import json
import time
from app.ai.registry.resource_profiles import ResourceProfileRegistry
from app.ai.telemetry.metrics_exporter import RuntimePolicyTelemetry

logger = logging.getLogger("app.ai.concurrency")
from app.security.secrets_manager import SecretsManager
REDIS_URL = SecretsManager.get_secret('REDIS_URL', 'redis://localhost:6379/0')
_redis_client = None

def get_redis_client():
    global _redis_client
    if _redis_client is None:
        try:
            _redis_client = redis.Redis.from_url(REDIS_URL, decode_responses=True)
            _redis_client.ping()
        except Exception:
            _redis_client = False
    return _redis_client

class ConcurrencyLimiter:
    _in_memory_slots = {}  # (user_id, agent_name, execution_id) -> expiration_timestamp

    @staticmethod
    def _clean_in_memory():
        now = time.time()
        expired_keys = [k for k, v in ConcurrencyLimiter._in_memory_slots.items() if now > v]
        for k in expired_keys:
            ConcurrencyLimiter._in_memory_slots.pop(k, None)

    @staticmethod
    async def acquire_slot(user_id: str, agent_name: str) -> str:
        """
        Acquires a concurrency slot for the execution.
        Raises PermissionError (with JSON details) if limit is reached.
        """
        # Resolve limit
        profile = ResourceProfileRegistry.get(agent_name)
        max_allowed = 10
        if profile:
            resolved_limit = profile.permissions.concurrent_executions_max.resolve(fallback=10)
            if not isinstance(resolved_limit, str):
                max_allowed = int(resolved_limit)
                
        execution_id = str(uuid.uuid4())
        client = get_redis_client()
        
        if client:
            try:
                # Count current executions for the agent
                agent_keys = client.keys(f"active_exec:*:{agent_name}:*")
                active_count = len(agent_keys)
                
                if active_count >= max_allowed:
                    logger.info(
                        f"[RUNTIME_POLICY_CONCURRENCY]\n"
                        f"  User: {user_id}\n"
                        f"  Agent: {agent_name}\n"
                        f"  Active Count: {active_count}\n"
                        f"  Maximum Allowed: {max_allowed}\n"
                        f"  Request Status: REJECTED"
                    )
                    RuntimePolicyTelemetry.increment_counter("concurrency_rejected")
                    error_details = {
                        "user": user_id,
                        "ai_agent": agent_name,
                        "active_count": active_count,
                        "maximum_allowed": max_allowed,
                        "request_status": "REJECTED",
                        "error": "Concurrent execution limit exceeded"
                    }
                    raise PermissionError(json.dumps(error_details))
                
                # Register new execution with TTL (for crash recovery)
                timeout_sec = 60
                if profile:
                    resolved_timeout = profile.limits.timeout_ms.resolve(fallback=60000)
                    if not isinstance(resolved_timeout, str):
                        timeout_sec = int(resolved_timeout / 1000) + 15  # buffer of 15s
                        
                client.setex(f"active_exec:{user_id}:{agent_name}:{execution_id}", timeout_sec, "active")
                
                logger.info(
                    f"[RUNTIME_POLICY_CONCURRENCY]\n"
                    f"  User: {user_id}\n"
                    f"  Agent: {agent_name}\n"
                    f"  Active Count: {active_count + 1}\n"
                    f"  Maximum Allowed: {max_allowed}\n"
                    f"  Request Status: APPROVED"
                )
                return execution_id
            except PermissionError:
                raise
            except Exception as e:
                logger.error(f"Redis concurrency check error: {e}. Falling back to in-memory tracking.")
                
        # In-memory fallback
        ConcurrencyLimiter._clean_in_memory()
        active_count = sum(1 for k in ConcurrencyLimiter._in_memory_slots.keys() if k[1] == agent_name)
        
        if active_count >= max_allowed:
            logger.info(
                f"[RUNTIME_POLICY_CONCURRENCY]\n"
                f"  User: {user_id}\n"
                f"  Agent: {agent_name}\n"
                f"  Active Count: {active_count}\n"
                f"  Maximum Allowed: {max_allowed}\n"
                f"  Request Status: REJECTED"
            )
            RuntimePolicyTelemetry.increment_counter("concurrency_rejected")
            error_details = {
                "user": user_id,
                "ai_agent": agent_name,
                "active_count": active_count,
                "maximum_allowed": max_allowed,
                "request_status": "REJECTED",
                "error": "Concurrent execution limit exceeded"
            }
            raise PermissionError(json.dumps(error_details))
            
        timeout_sec = 60
        if profile:
            resolved_timeout = profile.limits.timeout_ms.resolve(fallback=60000)
            if not isinstance(resolved_timeout, str):
                timeout_sec = int(resolved_timeout / 1000) + 15
                
        ConcurrencyLimiter._in_memory_slots[(user_id, agent_name, execution_id)] = time.time() + timeout_sec
        
        logger.info(
            f"[RUNTIME_POLICY_CONCURRENCY]\n"
            f"  User: {user_id}\n"
            f"  Agent: {agent_name}\n"
            f"  Active Count: {active_count + 1}\n"
            f"  Maximum Allowed: {max_allowed}\n"
            f"  Request Status: APPROVED"
        )
        return execution_id

    @staticmethod
    def release_slot(user_id: str, agent_name: str, execution_id: str):
        """Releases a concurrency slot."""
        client = get_redis_client()
        if client:
            try:
                client.delete(f"active_exec:{user_id}:{agent_name}:{execution_id}")
                return
            except Exception as e:
                logger.error(f"Redis release slot error: {e}")
                
        # In-memory release
        ConcurrencyLimiter._in_memory_slots.pop((user_id, agent_name, execution_id), None)
