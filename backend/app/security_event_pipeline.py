import logging
import json
import uuid
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import SecurityAuditLog
from app.security_context import SecurityContext
from app.ai.telemetry.security_classification import SecurityEventType, SecuritySeverity
from app.security.pii_protector import PIIProtector

# Configure standard logger to output to SIEM format (JSON)
logger = logging.getLogger("security_event_pipeline")
logger.setLevel(logging.INFO)

handler = logging.StreamHandler()
formatter = logging.Formatter('%(message)s')
handler.setFormatter(formatter)
if not logger.handlers:
    logger.addHandler(handler)

class SecurityEventPipeline:
    @staticmethod
    async def publish(
        db: AsyncSession,
        event_type: SecurityEventType,
        context: SecurityContext,
        severity: SecuritySeverity = SecuritySeverity.INFO,
        action_result: str = "SUCCESS",
        risk_score: float = 0.0,
        target_resource_id: Optional[str] = None,
        resource_type: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """
        Publishes a security event to DB, stdout (SIEM), and Sentry hooks.
        """
        event_id = str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat()
        
        # Scrub PII from metadata
        safe_metadata = PIIProtector.sanitize_log_payload(metadata or {})
        
        # 1. Output to stdout in structured JSON (for SIEM like Datadog/Splunk)
        log_entry = {
            "event_id": event_id,
            "timestamp": timestamp,
            "event_type": event_type.value,
            "severity_level": severity.value,
            "action_result": action_result,
            "risk_score": risk_score,
            "actor_id": context.user_id,
            "organization_id": context.organization_id,
            "department_id": context.department_id,
            "session_id": context.session_id,
            "device_id": context.device_id,
            "correlation_id": context.correlation_id,
            "ip_address": context.ip_address,
            "target_resource_id": str(target_resource_id) if target_resource_id else None,
            "resource_type": resource_type,
            "metadata": safe_metadata
        }
        logger.info(json.dumps(log_entry))

        # Optional: Send to Sentry if severity is HIGH or CRITICAL
        if severity in (SecuritySeverity.HIGH, SecuritySeverity.CRITICAL):
            # import sentry_sdk
            # sentry_sdk.capture_message(f"Security Alert: {event_type.value}", level="warning", extras=log_entry)
            pass

        # 2. Cryptographic Hash Chain Calculation
        import hashlib
        from sqlalchemy import select
        
        try:
            prev_stmt = select(SecurityAuditLog.trace_id).order_by(SecurityAuditLog.timestamp.desc()).limit(1)
            prev_res = await db.execute(prev_stmt)
            prev_hash = prev_res.scalar() or "GENESIS_BLOCK"
        except Exception:
            prev_hash = "GENESIS_BLOCK"
            
        hash_input = f"{event_id}|{timestamp}|{event_type.value}|{context.user_id or ''}|{action_result}|{prev_hash}"
        current_hash = hashlib.sha256(hash_input.encode('utf-8')).hexdigest()

        # 3. Persist to Database Audit Table
        audit_log = SecurityAuditLog(
            event_id=uuid.UUID(event_id),
            event_type=event_type.value,
            actor_id=uuid.UUID(context.user_id) if context.user_id else None,
            organization_id=uuid.UUID(context.organization_id) if context.organization_id else None,
            department_id=uuid.UUID(context.department_id) if context.department_id else None,
            session_id=context.session_id,
            device_id=context.device_id,
            correlation_id=context.correlation_id,
            target_resource_id=uuid.UUID(target_resource_id) if target_resource_id else None,
            resource_type=resource_type,
            ip_address=context.ip_address,
            action_result=action_result,
            risk_score=risk_score,
            severity_level=severity.value,
            metadata_payload=safe_metadata,
            trace_id=current_hash
        )
        db.add(audit_log)
        await db.commit()
