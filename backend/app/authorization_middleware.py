from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request
from app.auth import decode_access_token
from app.security_context import SecurityContext
from app.authorization import PermissionEngine
from app.database import AsyncSessionLocal
from sqlalchemy import select, and_
from app.models import User, OrganizationMember
import uuid

class AuthorizationMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS":
            return await call_next(request)
            
        # 1. Initialize empty context with just IP and correlation ID
        ip = request.client.host if request.client else "unknown"
        correlation_id = request.headers.get("X-Correlation-ID", str(uuid.uuid4()))
        request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
        
        # Read explicit workspace overrides from headers
        req_branch_id = request.headers.get("X-Active-Branch-ID")
        req_dept_id = request.headers.get("X-Active-Department-ID")
        req_team_id = request.headers.get("X-Active-Team-ID")
        
        context = SecurityContext(
            ip_address=ip,
            correlation_id=correlation_id,
            request_id=request_id
        )
        
        # 2. Extract Auth Token
        token = None
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
        
        # Fallback to cookie
        if not token:
            token = request.cookies.get("access_token")
            
        if token:
            payload = decode_access_token(token)
            
            if payload and 'id' in payload:
                user_id = payload['id']
                async with AsyncSessionLocal() as db:
                    res = await db.execute(select(User).where(User.id == user_id))
                    user = res.scalar_one_or_none()
                    if user:
                        context.user_id = str(user.id)
                        context.auth_method = "JWT"
                        
                        roles_to_resolve = []
                        if user.role:
                            roles_to_resolve.append(user.role)

                        # Determine target organization (from header or fallback to first membership)
                        req_org_id = request.headers.get("X-Organization-ID")
                        target_org_id = req_org_id
                        
                        if not target_org_id:
                            # Fallback to the first active membership
                            org_res = await db.execute(select(OrganizationMember).where(and_(OrganizationMember.user_id == user.id, OrganizationMember.status == 'ACTIVE')))
                            first_mem = org_res.scalars().first()
                            if first_mem:
                                target_org_id = str(first_mem.organization_id)
                                
                        if target_org_id:
                            context.organization_id = target_org_id
                            
                            # Resolve target workspace
                            # If no explicit header is provided, fallback to the user's persisted preferences
                            target_branch = req_branch_id if req_branch_id else (str(user.preferred_workspace_branch_id) if user.preferred_workspace_branch_id else None)
                            target_dept = req_dept_id if req_dept_id else (str(user.preferred_workspace_department_id) if user.preferred_workspace_department_id else None)
                            target_team = req_team_id if req_team_id else (str(user.preferred_workspace_team_id) if user.preferred_workspace_team_id else None)

                            query = select(OrganizationMember).where(
                                and_(
                                    OrganizationMember.user_id == user.id,
                                    OrganizationMember.organization_id == uuid.UUID(target_org_id),
                                    OrganizationMember.status == 'ACTIVE'
                                )
                            )
                            
                            # Apply targets if they exist (strict match if requested)
                            if target_branch:
                                try:
                                    query = query.where(OrganizationMember.branch_id == uuid.UUID(target_branch))
                                except ValueError:
                                    pass
                            if target_dept:
                                try:
                                    query = query.where(OrganizationMember.department_id == uuid.UUID(target_dept))
                                except ValueError:
                                    pass
                            if target_team:
                                try:
                                    query = query.where(OrganizationMember.team_id == uuid.UUID(target_team))
                                except ValueError:
                                    pass
                                    
                            members_res = await db.execute(query)
                            active_member = members_res.scalars().first()
                            
                            if active_member:
                                context.active_branch_id = str(active_member.branch_id) if active_member.branch_id else None
                                context.active_department_id = str(active_member.department_id) if active_member.department_id else None
                                context.active_team_id = str(active_member.team_id) if active_member.team_id else None
                                if active_member.role_id:
                                    roles_to_resolve.append(active_member.role_id)
                                    
                        context.active_roles = roles_to_resolve
                        context.resolved_permissions = PermissionEngine.get_permissions_for_roles(roles_to_resolve)
        
        # Attach to request state
        request.state.security_context = context
        
        response = await call_next(request)
        return response
