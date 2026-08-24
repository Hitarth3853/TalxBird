from datetime import datetime, timedelta
import time
from typing import Tuple, Dict
import redis.asyncio as aioredis
import os
from app.security.policy_registry import SecurityPolicyRegistry
from app.security.secrets_manager import SecretsManager

class ThreatDetectionEngine:
    """
    Actively monitors authentication and platform events to detect credential stuffing,
    bot traffic, and impossible travel, backed by Redis for multi-node scalability.
    """
    
    # Emergency fallback
    _FAILED_LOGINS_FALLBACK: Dict[str, list] = {}
    _redis_url = SecretsManager.get_secret("REDIS_URL", "redis://localhost:6379/0")
    _redis = None

    @classmethod
    async def _get_redis(cls) -> aioredis.Redis:
        if cls._redis is None:
            cls._redis = aioredis.from_url(cls._redis_url, encoding="utf-8", decode_responses=True)
        return cls._redis

    @classmethod
    async def record_failed_login(cls, ip_address: str) -> Tuple[bool, str]:
        """
        Records a failed login attempt from an IP.
        Blocks the IP if it exceeds the configured policy limit.
        Returns (is_allowed, reason)
        """
        if not ip_address:
            return True, ""
            
        now_ts = time.time()
        lockout_duration = SecurityPolicyRegistry.get("auth.lockout_duration_minutes", 15)
        max_failures = SecurityPolicyRegistry.get("auth.max_failed_logins", 5)
        window_seconds = lockout_duration * 60
        
        try:
            r = await cls._get_redis()
            key = f"threat:failed_logins:{ip_address}"
            
            async with r.pipeline(transaction=True) as pipe:
                pipe.zremrangebyscore(key, 0, now_ts - window_seconds)
                pipe.zadd(key, {str(now_ts): now_ts})
                pipe.zcard(key)
                pipe.expire(key, window_seconds)
                _, _, count, _ = await pipe.execute()
                
            if count >= max_failures:
                return False, f"IP {ip_address} is temporarily blocked due to excessive failed login attempts."
            
            return True, "Recorded"
            
        except Exception as e:
            # Fallback to in-memory dict
            print(f"[ThreatDetectionEngine] Redis error: {e}. Activating fallback.")
            if ip_address not in cls._FAILED_LOGINS_FALLBACK:
                cls._FAILED_LOGINS_FALLBACK[ip_address] = []
                
            cls._FAILED_LOGINS_FALLBACK[ip_address].append(now_ts)
            cutoff = now_ts - window_seconds
            cls._FAILED_LOGINS_FALLBACK[ip_address] = [t for t in cls._FAILED_LOGINS_FALLBACK[ip_address] if t > cutoff]
            
            if len(cls._FAILED_LOGINS_FALLBACK[ip_address]) >= max_failures:
                return False, f"IP {ip_address} is temporarily blocked due to excessive failed login attempts. (Fallback)"
                
            return True, "Recorded"
