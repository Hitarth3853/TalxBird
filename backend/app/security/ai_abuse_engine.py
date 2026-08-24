import time
from typing import Tuple, Dict
import os
import redis.asyncio as aioredis
from app.security.policy_registry import SecurityPolicyRegistry
from app.security.secrets_manager import SecretsManager

class AIAabuseEngine:
    """
    Tracks and throttles abusive AI usage patterns, backed by Redis for multi-node scalability.
    """
    
    _VIOLATION_TRACKER_FALLBACK: Dict[str, list] = {}
    _redis_url = SecretsManager.get_secret("REDIS_URL", "redis://localhost:6379/0")
    _redis = None

    @classmethod
    async def _get_redis(cls) -> aioredis.Redis:
        if cls._redis is None:
            cls._redis = aioredis.from_url(cls._redis_url, encoding="utf-8", decode_responses=True)
        return cls._redis

    @classmethod
    async def record_violation(cls, user_id: str, violation_type: str) -> Tuple[bool, str]:
        """
        Records an AI security violation (e.g. Prompt Injection).
        If the user exceeds the threshold, their AI access is temporarily suspended.
        Returns (is_allowed, reason)
        """
        if not user_id:
            return True, ""
            
        now_ts = time.time()
        max_violations = SecurityPolicyRegistry.get("ai.max_violations_per_hour", 3)
        window_seconds = 3600
        
        try:
            r = await cls._get_redis()
            key = f"ai_abuse:violations:{user_id}"
            
            async with r.pipeline(transaction=True) as pipe:
                pipe.zremrangebyscore(key, 0, now_ts - window_seconds)
                pipe.zadd(key, {str(now_ts): now_ts})
                pipe.zcard(key)
                pipe.expire(key, window_seconds)
                _, _, count, _ = await pipe.execute()
                
            if count >= max_violations:
                # In production, we'd emit an event to SecurityEventPipeline here
                return False, "AI Access suspended due to repeated security policy violations."
                
            return True, "Recorded"
            
        except Exception as e:
            print(f"[AIAabuseEngine] Redis error: {e}. Activating fallback.")
            if user_id not in cls._VIOLATION_TRACKER_FALLBACK:
                cls._VIOLATION_TRACKER_FALLBACK[user_id] = []
                
            cls._VIOLATION_TRACKER_FALLBACK[user_id].append(now_ts)
            cutoff = now_ts - window_seconds
            cls._VIOLATION_TRACKER_FALLBACK[user_id] = [t for t in cls._VIOLATION_TRACKER_FALLBACK[user_id] if t > cutoff]
            
            if len(cls._VIOLATION_TRACKER_FALLBACK[user_id]) >= max_violations:
                return False, "AI Access suspended due to repeated security policy violations. (Fallback)"
                
            return True, "Recorded"
        
    @classmethod
    async def check_status(cls, user_id: str) -> Tuple[bool, str]:
        """
        Check if a user is currently suspended from using AI features.
        """
        if not user_id:
            return True, "OK"
            
        now_ts = time.time()
        max_violations = SecurityPolicyRegistry.get("ai.max_violations_per_hour", 3)
        window_seconds = 3600
        
        try:
            r = await cls._get_redis()
            key = f"ai_abuse:violations:{user_id}"
            
            async with r.pipeline(transaction=True) as pipe:
                pipe.zremrangebyscore(key, 0, now_ts - window_seconds)
                pipe.zcard(key)
                _, count = await pipe.execute()
                
            if count >= max_violations:
                return False, "AI Access currently suspended."
                
            return True, "OK"
            
        except Exception as e:
            if user_id not in cls._VIOLATION_TRACKER_FALLBACK:
                return True, "OK"
            cutoff = now_ts - window_seconds
            cls._VIOLATION_TRACKER_FALLBACK[user_id] = [t for t in cls._VIOLATION_TRACKER_FALLBACK[user_id] if t > cutoff]
            if len(cls._VIOLATION_TRACKER_FALLBACK[user_id]) >= max_violations:
                return False, "AI Access currently suspended. (Fallback)"
            return True, "OK"
