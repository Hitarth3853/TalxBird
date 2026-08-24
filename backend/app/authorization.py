from typing import List, Optional, Set
from fastapi import Request, HTTPException, Depends
from app.models import User
from app.security_context import SecurityContext

class PermissionEngine:
    # Enterprise Role to Permission Mappings
    ROLE_PERMISSIONS = {
        "admin": [ # Global platform admin
            "global:admin"
        ],
        "OWNER": [
            "org:manage", "org:delete",
            "branch:manage", "dept:manage",
            "members:manage", "members:invite", "members:remove",
            "roles:manage", "billing:manage",
            "job:create", "job:read", "job:update", "job:delete",
            "candidate:read", "candidate:update", "candidate:delete",
            "audit:read"
        ],
        "ORG_ADMIN": [
            "org:manage", 
            "branch:manage", "dept:manage",
            "members:manage", "members:invite", "members:remove",
            "roles:manage",
            "job:create", "job:read", "job:update", "job:delete",
            "candidate:read", "candidate:update", "candidate:delete",
            "audit:read"
        ],
        "BRANCH_ADMIN": [
            "branch:manage", "dept:manage",
            "members:invite", "members:manage",
            "job:create", "job:read", "job:update", "job:delete",
            "candidate:read", "candidate:update", "candidate:delete"
        ],
        "DEPT_MANAGER": [
            "dept:manage",
            "members:invite",
            "job:create", "job:read", "job:update", "job:delete",
            "candidate:read", "candidate:update", "candidate:delete"
        ],
        "RECRUITER": [
            "job:create", "job:read", "job:update", "job:delete",
            "candidate:read", "candidate:update", "candidate:delete",
            "interviews:manage"
        ],
        "HIRING_MANAGER": [
            "job:read",
            "candidate:read", "candidate:update",
            "interviews:manage", "interviews:read"
        ],
        "INTERVIEWER": [
            "job:read",
            "candidate:read",
            "interviews:read", "interviews:update"
        ],
        "VIEWER": [
            "job:read", "candidate:read", "interviews:read"
        ],
        "AGENCY": [
            "job:read_assigned",
            "candidate:submit", "candidate:read_assigned"
        ],
        "applicant": [
            "job:read",
            "candidate:read", "candidate:update",
            "resume:create", "resume:read", "resume:update", "resume:delete"
        ]
    }

    @classmethod
    def get_permissions_for_roles(cls, roles: List[str]) -> List[str]:
        permissions: Set[str] = set()
        for role in roles:
            # Handle legacy roles implicitly
            role_key = role.upper() if role.upper() in cls.ROLE_PERMISSIONS else role
            permissions.update(cls.ROLE_PERMISSIONS.get(role_key, []))
        return list(permissions)

    @classmethod
    def has_permission(cls, context: SecurityContext, required_permission: str) -> bool:
        """
        Check if the context has the required permission via its roles.
        """
        if "global:admin" in context.resolved_permissions:
            return True
        return required_permission in context.resolved_permissions

    @classmethod
    def has_any_permission(cls, context: SecurityContext, required_permissions: List[str]) -> bool:
        if "global:admin" in context.resolved_permissions:
            return True
        return any(p in context.resolved_permissions for p in required_permissions)

    @classmethod
    def owns_resource(cls, context: SecurityContext, resource_owner_id: str) -> bool:
        """
        Check if the current context is the owner of the resource.
        """
        return context.user_id == str(resource_owner_id)

    @classmethod
    def check_access(cls, context: SecurityContext, required_permission: str, resource_owner_id: Optional[str] = None) -> bool:
        has_perm = cls.has_permission(context, required_permission)
        if not has_perm:
            return False
            
        if resource_owner_id:
            if "global:admin" in context.resolved_permissions:
                return True
            return cls.owns_resource(context, resource_owner_id)
            
        return True

def require_permissions(permissions: List[str]):
    """
    FastAPI Dependency to check if the current user/context has at least one of the required permissions.
    """
    def permission_checker(request: Request):
        context = getattr(request.state, 'security_context', None)
        if not context:
            raise HTTPException(status_code=401, detail='Authentication required')
            
        if not PermissionEngine.has_any_permission(context, permissions):
            raise HTTPException(
                status_code=403, 
                detail=f'Insufficient permissions. Required one of: {permissions}'
            )
        return context
    return permission_checker
