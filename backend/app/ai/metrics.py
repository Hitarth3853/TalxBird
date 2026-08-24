import logging
import time

logger = logging.getLogger("ai_metrics")
logger.setLevel(logging.INFO)

class AIMetrics:
    """Record AI latency, token usage, and request counts."""
    
    @staticmethod
    def record_request(provider: str, model: str, duration_ms: int, success: bool, tokens: int = 0):
        # In a real system, this could write to DataDog, Prometheus, or the database.
        status = "success" if success else "error"
        logger.info(f"AI Request: provider={provider}, model={model}, duration={duration_ms}ms, status={status}, tokens={tokens}")
