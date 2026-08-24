from __future__ import annotations

from fastapi import Depends, HTTPException, Security, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .database import get_db
from .models import User

security = HTTPBearer(auto_error=False)

async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Security(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    context = getattr(request.state, 'security_context', None)
    if not context or not context.user_id:
        raise HTTPException(status_code=401, detail='Invalid authentication credentials')

    result = await db.execute(
        select(User).where(User.id == context.user_id)
    )
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=401, detail='User not found')
    return user


security_optional = HTTPBearer(auto_error=False)

async def get_optional_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Security(security_optional),
    db: AsyncSession = Depends(get_db),
) -> User | None:
    context = getattr(request.state, 'security_context', None)
    if not context or not context.user_id:
        return None
        
    try:
        result = await db.execute(
            select(User).where(User.id == context.user_id)
        )
        return result.scalar_one_or_none()
    except Exception:
        return None

async def require_premium_recruiter(
    current_user: User = Depends(get_current_user)
) -> User:
    if current_user.role not in ('recruiter', 'admin'):
        raise HTTPException(status_code=403, detail='Only recruiters can access this resource.')
    
    # Check if the user has a premium plan in their profile
    plan = current_user.profile.get('plan', '').lower() if current_user.profile else ''
    
    # Allow admins, or users with a valid premium plan
    if current_user.role != 'admin' and plan not in ('pro', 'enterprise', 'recruiter_plus'):
        raise HTTPException(status_code=403, detail='Premium subscription (Pro/Enterprise) required for this feature.')
        
    return current_user
