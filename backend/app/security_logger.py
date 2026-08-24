import logging
import json
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import SecurityAuditLog
import uuid

# Configure standard logger to output to SIEM format (JSON)
logger = logging.getLogger("security_events")
logger.setLevel(logging.INFO)

handler = logging.StreamHandler()
formatter = logging.Formatter('%(message)s')
handler.setFormatter(formatter)
if not logger.handlers:
    logger.addHandler(handler)

class SecurityLogger:
    @staticmethod
    async def log_event(
        db: AsyncSession,
        event_type: str,
        actor_id: Optional[str] = None,
        target_resource_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """
        Logs a security event to both the database and the SIEM-compatible stdout stream.
        """
        # 1. Output to stdout in structured JSON (for SIEM like Datadog/Splunk)
        log_entry = {
            "timestamp": datetime.utcnow().isoformat(),
            "event_type": event_type,
            "actor_id": str(actor_id) if actor_id else None,
            "target_resource_id": str(target_resource_id) if target_resource_id else None,
            "ip_address": ip_address,
            "metadata": metadata or {}
        }
        logger.info(json.dumps(log_entry))

        # 2. Persist to Database Audit Table
        audit_log = SecurityAuditLog(
            event_type=event_type,
            actor_id=uuid.UUID(actor_id) if actor_id else None,
            target_resource_id=uuid.UUID(target_resource_id) if target_resource_id else None,
            ip_address=ip_address,
            metadata_payload=metadata or {}
        )
        db.add(audit_log)
        await db.commit()
