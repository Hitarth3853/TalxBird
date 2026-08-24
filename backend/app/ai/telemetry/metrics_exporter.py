import redis
import os
import logging
from sqlalchemy import select, func, cast, Integer
from app.database import AsyncSessionLocal
from app.models import ExecutionTelemetry, ExecutionContract
from app.security.secrets_manager import SecretsManager

logger = logging.getLogger(__name__)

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

class RuntimePolicyTelemetry:
    _in_memory_counters = {}

    @staticmethod
    def increment_counter(key: str, amount: int = 1):
        """Increments a metric counter."""
        client = get_redis_client()
        if client:
            try:
                client.incrby(f"telemetry:{key}", amount)
                return
            except Exception as e:
                logger.error(f"Failed to increment Redis key {key}: {e}")
        # In-memory fallback
        RuntimePolicyTelemetry._in_memory_counters[key] = RuntimePolicyTelemetry._in_memory_counters.get(key, 0) + amount

    @staticmethod
    def get_counter(key: str) -> int:
        """Retrieves a metric counter value."""
        client = get_redis_client()
        if client:
            try:
                val = client.get(f"telemetry:{key}")
                return int(val) if val else 0
            except Exception as e:
                logger.error(f"Failed to get Redis key {key}: {e}")
        return RuntimePolicyTelemetry._in_memory_counters.get(key, 0)

    @staticmethod
    async def get_metrics() -> dict:
        """
        Calculates and returns the aggregated runtime policy dashboard metrics.
        """
        # 1. Real-time metrics from Redis / memory
        rt_retry_attempts = RuntimePolicyTelemetry.get_counter("retry_attempts")
        rt_total_executions = RuntimePolicyTelemetry.get_counter("total_executions")
        
        rt_cache_hits = RuntimePolicyTelemetry.get_counter("cache_hit")
        rt_cache_misses = RuntimePolicyTelemetry.get_counter("cache_miss")
        
        cache_expired = RuntimePolicyTelemetry.get_counter("cache_expired")
        concurrency_rejected = RuntimePolicyTelemetry.get_counter("concurrency_rejected")
        grace_applied = RuntimePolicyTelemetry.get_counter("grace_applied")
        upgrade_recommended = RuntimePolicyTelemetry.get_counter("upgrade_recommended")
        
        # 2. Historical metrics from database
        db_total_runs = 0
        db_cache_hits = 0
        db_grace_applied = 0
        db_upgrade_recommended = 0
        
        try:
            async with AsyncSessionLocal() as session:
                # Query cache hit count and total execution runs from ExecutionTelemetry
                hits_res = await session.execute(
                    select(
                        func.count(ExecutionTelemetry.id),
                        func.sum(cast(ExecutionTelemetry.cache_hit, Integer))
                    )
                )
                db_total_runs, db_cache_hits = hits_res.first() or (0, 0)
                db_cache_hits = db_cache_hits or 0
                db_total_runs = db_total_runs or 0
                
                # Query grace policy usage count from ExecutionContracts
                grace_res = await session.execute(
                    select(func.count(ExecutionContract.id))
                    .where(ExecutionContract.decision_code == 'ALLOW_GRACE')
                )
                db_grace_applied = grace_res.scalar() or 0
                
                # Query upgrade recommendations count from ExecutionContracts
                upgrade_res = await session.execute(
                    select(func.count(ExecutionContract.id))
                    .where(ExecutionContract.decision_code.in_(['CREDIT_RECOMMENDATION', 'UPGRADE_RECOMMENDATION']))
                )
                db_upgrade_recommended = upgrade_res.scalar() or 0
        except Exception as e:
            logger.error(f"Failed to query historical telemetry: {e}")

        # 3. Aggregate metrics
        total_retry_attempts = rt_retry_attempts
        total_runs = rt_total_executions + db_total_runs
        
        retry_rate = round(total_retry_attempts / max(total_runs, 1), 4)
        
        total_cache_hits = rt_cache_hits + db_cache_hits
        total_cache_misses = rt_cache_misses + (db_total_runs - db_cache_hits)
        total_lookups = (total_cache_hits + total_cache_misses) or 1
        
        cache_hit_ratio = round(total_cache_hits / total_lookups, 4)
        total_grace = grace_applied + db_grace_applied
        total_upgrade = upgrade_recommended + db_upgrade_recommended
        
        return {
            "retry_rate": retry_rate,
            "cache_hit_ratio": cache_hit_ratio,
            "cache_expiration_count": cache_expired,
            "concurrent_execution_rejections": concurrency_rejected,
            "grace_policy_usage": total_grace,
            "upgrade_recommendation_frequency": total_upgrade
        }
