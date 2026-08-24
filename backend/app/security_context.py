import uuid
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from fastapi import Request
from app.ai.telemetry.security_classification import SecurityEventType, SecuritySeverity

class SecurityContext(BaseModel):
    user_id: Optional[str] = None
    organization_id: Optional[str] = None
    active_branch_id: Optional[str] = None
    active_department_id: Optional[str] = None
    active_team_id: Optional[str] = None
    active_roles: List[str] = Field(default_factory=list)
    resolved_permissions: List[str] = Field(default_factory=list)
    device_id: Optional[str] = None
    session_id: Optional[str] = None
    ip_address: Optional[str] = None
    correlation_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    request_id: Optional[str] = None
    auth_method: Optional[str] = None
    security_classification: Optional[str] = None

async def get_security_context(request: Request) -> SecurityContext:
    # A lightweight dependency that extracts IP and correlation ID initially
    # In Phase 2, this will be enriched with user/auth details
    ip = request.client.host if request.client else "unknown"
    correlation_id = request.headers.get("X-Correlation-ID", str(uuid.uuid4()))
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    
    return SecurityContext(
        ip_address=ip,
        correlation_id=correlation_id,
        request_id=request_id
    )
