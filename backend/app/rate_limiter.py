from __future__ import annotations

import os
import time
from fastapi import Request, HTTPException
from app.security.secrets_manager import SecretsManager
import redis.asyncio as aioredis
from typing import Dict, List, Optional
from app.security.rate_limit_policy import RateLimitPolicyRegistry, RateLimitPolicy

# Emergency in-memory fallback to prevent outage if Redis fails
_FALLBACK_CACHE: Dict[str, List[float]] = {}
_FALLBACK_BUCKET: Dict[str, Dict[str, float]] = {}

class RateLimiter:
    """
    TrafficGovernanceEngine implementation acting as a drop-in replacement for the
    original RateLimiter dependency to ensure full backward compatibility.
    """
    
    # Class-level redis connection pool
    _redis_url = SecretsManager.get_secret("REDIS_URL", "redis://localhost:6379/0")
    _redis = None

    def __init__(self, policy_name: str = "public.api", limit: Optional[int] = None, window: Optional[int] = None, allow_fallback: bool = True):
        self.policy_name = policy_name
        self.allow_fallback = allow_fallback
        self.policy = RateLimitPolicyRegistry.get_policy(policy_name)
        
        # Backward compatibility for existing direct limits
        self.limit = limit if limit is not None else self.policy.limit
        self.window = window if window is not None else self.policy.window_seconds

    @classmethod
    async def _get_redis(cls) -> aioredis.Redis:
        if cls._redis is None:
            cls._redis = aioredis.from_url(
                cls._redis_url, 
                encoding="utf-8", 
                decode_responses=True
            )
        return cls._redis

    @classmethod
    async def check_rate_limit(cls, request: Request, policy_name: str, allow_fallback: bool = True) -> None:
        """
        Execute rate limit check for middleware without instantiating the Depends class.
        """
        policy = RateLimitPolicyRegistry.get_policy(policy_name)
        client_ip = request.client.host if request.client else "unknown"
        
        user_id = "anonymous"
        user_role = "anonymous"
        user_plan = "free"
        
        if hasattr(request.state, "security_context") and request.state.security_context:
            ctx = request.state.security_context
            if ctx.user_id:
                user_id = ctx.user_id
            if ctx.active_roles:
                user_role = ctx.active_roles[0] if isinstance(ctx.active_roles, list) and ctx.active_roles else str(ctx.active_roles)
        
        # Resolve user subscription tier if active to apply multiplier
        from app.database import AsyncSessionLocal
        from app.billing.subscription_service import SubscriptionManagementService
        from uuid import UUID
        
        if user_id != "anonymous":
            try:
                # Retrieve subscription plan
                async with AsyncSessionLocal() as session:
                    sub = await SubscriptionManagementService.get_user_subscription(session, UUID(user_id))
                    if sub:
                        user_plan = sub.plan_id or "free"
            except Exception:
                pass

        # Calculate subscription multiplier
        multiplier = 1
        if user_plan == "pro":
            multiplier = 2
        elif user_plan == "enterprise":
            multiplier = 5
            
        effective_limit = policy.limit * multiplier
        
        if hasattr(request.state, "security_context") and request.state.security_context:
            ctx = request.state.security_context
            trust_level = getattr(ctx, "trust_level", None) or "NORMAL"
            if trust_level == "LOW":
                effective_limit = max(1, effective_limit // 2)
            elif trust_level == "HIGH" or policy.burst_allowance > 0:
                effective_limit += policy.burst_allowance

        key = f"rate_limit:{policy_name}:{user_id}:{client_ip}"
        current_time = time.time()
        
        try:
            r = await cls._get_redis()
            if not r:
                raise RuntimeError("Redis client uninitialized")
                
            if policy.strategy == "fixed_window":
                await cls._fixed_window(r, key, effective_limit, policy.window_seconds, current_time)
            elif policy.strategy == "token_bucket":
                await cls._token_bucket(r, key, effective_limit, policy.window_seconds, current_time)
            else:
                await cls._sliding_window(r, key, effective_limit, policy.window_seconds, current_time)
                
        except HTTPException:
            raise
        except Exception as e:
            if not allow_fallback or policy.fail_closed:
                print(f"[SECURITY_VIOLATION] [RATE_LIMIT_ERROR] TrafficGovernanceEngine Redis error: {e}. Denying request (Fail-Closed).")
                raise HTTPException(
                    status_code=503,
                    detail="Service temporarily unavailable due to rate limiter outage."
                )
            # fallback to in-memory check
            cls._apply_fallback(key, effective_limit, policy.window_seconds, current_time)
            return

    async def __call__(self, request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        user_id = "anonymous"
        user_plan = "free"
        
        if hasattr(request.state, "security_context") and request.state.security_context:
            ctx = request.state.security_context
            if ctx.user_id:
                user_id = ctx.user_id

        from app.database import AsyncSessionLocal
        from app.billing.subscription_service import SubscriptionManagementService
        from uuid import UUID
        
        if user_id != "anonymous":
            try:
                async with AsyncSessionLocal() as session:
                    sub = await SubscriptionManagementService.get_user_subscription(session, UUID(user_id))
                    if sub:
                        user_plan = sub.plan_id or "free"
            except Exception:
                pass

        multiplier = 1
        if user_plan == "pro":
            multiplier = 2
        elif user_plan == "enterprise":
            multiplier = 5

        effective_limit = self.limit * multiplier
        if hasattr(request.state, "security_context") and request.state.security_context:
            ctx = request.state.security_context
            trust_level = getattr(ctx, "trust_level", None) or "NORMAL"
            if trust_level == "LOW":
                effective_limit = max(1, effective_limit // 2)
            elif trust_level == "HIGH" or self.policy.burst_allowance > 0:
                effective_limit += self.policy.burst_allowance

        key = f"rate_limit:{self.policy_name}:{user_id}:{client_ip}"
        current_time = time.time()
        
        try:
            r = await self._get_redis()
            if not r:
                raise RuntimeError("Redis client uninitialized")
                
            if self.policy.strategy == "fixed_window":
                await self._fixed_window(r, key, effective_limit, self.window, current_time)
            elif self.policy.strategy == "token_bucket":
                await self._token_bucket(r, key, effective_limit, self.window, current_time)
            else:
                await self._sliding_window(r, key, effective_limit, self.window, current_time)
                
        except HTTPException:
            raise
        except Exception as e:
            if not self.allow_fallback or self.policy.fail_closed:
                print(f"[SECURITY_VIOLATION] [RATE_LIMIT_ERROR] TrafficGovernanceEngine Redis error: {e}. Denying request (Fail-Closed).")
                raise HTTPException(
                    status_code=503,
                    detail="Service temporarily unavailable due to rate limiter outage."
                )
            self._apply_fallback(key, effective_limit, self.window, current_time)
            return

    @classmethod
    async def _sliding_window(cls, r: aioredis.Redis, key: str, limit: int, window: int, current_time: float):
        async with r.pipeline(transaction=True) as pipe:
            pipe.zremrangebyscore(key, 0, current_time - window)
            pipe.zcard(key)
            pipe.zadd(key, {str(current_time): current_time})
            pipe.expire(key, window)
            
            _, count, _, _ = await pipe.execute()
            
        if count >= limit:
            # Emit Security Event
            cls._log_throttle(key, "sliding_window")
            raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")

    @classmethod
    async def _fixed_window(cls, r: aioredis.Redis, key: str, limit: int, window: int, current_time: float):
        window_key = f"{key}:{int(current_time // window)}"
        
        async with r.pipeline(transaction=True) as pipe:
            pipe.incr(window_key)
            pipe.expire(window_key, window)
            count, _ = await pipe.execute()
            
        if count > limit:
            cls._log_throttle(key, "fixed_window")
            raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")

    @classmethod
    async def _token_bucket(cls, r: aioredis.Redis, key: str, limit: int, window: int, current_time: float):
        # A simple token bucket via Redis hash
        rate = limit / window
        
        async with r.pipeline(transaction=True) as pipe:
            pipe.hgetall(key)
            data = await pipe.execute()
            
        data = data[0] if data else {}
        tokens = float(data.get("tokens", limit))
        last_update = float(data.get("last_update", current_time))
        
        elapsed = current_time - last_update
        tokens = min(float(limit), tokens + (elapsed * rate))
        
        if tokens < 1.0:
            cls._log_throttle(key, "token_bucket")
            raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
            
        async with r.pipeline(transaction=True) as pipe:
            pipe.hset(key, mapping={"tokens": tokens - 1.0, "last_update": current_time})
            pipe.expire(key, window)
            await pipe.execute()

    @classmethod
    def _apply_fallback(cls, key: str, limit: int, window: int, current_time: float):
        print(f"[TrafficGovernanceEngine] Activating emergency in-memory fallback for {key}.")
        if key not in _FALLBACK_CACHE:
            _FALLBACK_CACHE[key] = []
            
        _FALLBACK_CACHE[key] = [t for t in _FALLBACK_CACHE[key] if current_time - t <= window]
        
        if len(_FALLBACK_CACHE[key]) >= limit:
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please try again later. (Fallback active)"
            )
        
        _FALLBACK_CACHE[key].append(current_time)
        if len(_FALLBACK_CACHE) > 100000:
            _FALLBACK_CACHE.clear()

    @classmethod
    def _log_throttle(cls, key: str, strategy: str):
        # Integration with SecurityEventPipeline goes here.
        print(f"[SECURITY EVENT] Rate Limit Exceeded - Key: {key}, Strategy: {strategy}")
