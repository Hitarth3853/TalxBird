import uuid
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import OrganizationAuditLog
from app.security_context import SecurityContext

class OrganizationAuditService:
    @classmethod
    async def log_action(
        cls,
        db: AsyncSession,
        organization_id: str,
        action: str,
        context: Optional[SecurityContext] = None,
        target_resource: Optional[str] = None,
        target_resource_id: Optional[str] = None,
        old_values: Optional[Dict[str, Any]] = None,
        new_values: Optional[Dict[str, Any]] = None
    ) -> OrganizationAuditLog:
        """
        Record an administrative action within the organization.
        """
        actor_id = None
        ip_address = None
        
        if context:
            if context.user_id:
                actor_id = uuid.UUID(context.user_id)
            ip_address = context.ip_address

        log_entry = OrganizationAuditLog(
            id=uuid.uuid4(),
            organization_id=uuid.UUID(organization_id),
            actor_id=actor_id,
            action=action,
            target_resource=target_resource,
            target_resource_id=uuid.UUID(target_resource_id) if target_resource_id else None,
            old_values=old_values,
            new_values=new_values,
            ip_address=ip_address
        )
        
        db.add(log_entry)
        # We don't commit here, we let the parent transaction commit this so it's atomic
        # with the administrative action itself.
        return log_entry
