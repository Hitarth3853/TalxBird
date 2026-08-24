from typing import Any, Dict, Optional

class AICache:
    """Cache expensive AI responses to reduce API costs."""
    
    # Very simple in-memory cache for demonstration.
    # In production, this should connect to the Redis instance used by Celery.
    _memory_cache: Dict[str, Any] = {}
    
    @classmethod
    async def get(cls, key: str) -> Optional[Any]:
        return cls._memory_cache.get(key)
        
    @classmethod
    async def set(cls, key: str, value: Any, ttl: int = 3600):
        cls._memory_cache[key] = value
