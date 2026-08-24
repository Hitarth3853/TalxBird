import os

# 1. Update authorization_middleware.py
mw_path = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\authorization_middleware.py"
with open(mw_path, "r", encoding="utf-8") as f:
    mw_content = f.read()

mw_content = mw_content.replace(
    "org_res = await db.execute(select(OrganizationMember).where(OrganizationMember.user_id == user.id))",
    "org_res = await db.execute(select(OrganizationMember).where(and_(OrganizationMember.user_id == user.id, OrganizationMember.status == 'ACTIVE')))"
)
with open(mw_path, "w", encoding="utf-8") as f:
    f.write(mw_content)
    
# 2. Update auth.py get_current_user_route
auth_path = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\routes\auth.py"
with open(auth_path, "r", encoding="utf-8") as f:
    auth_content = f.read()

old_me = """@router.get('/me', response_model=UserResponse)
async def get_current_user_route(current_user: User = Depends(get_current_user)):
    return current_user"""

new_me = """@router.get('/me', response_model=UserResponse)
async def get_current_user_route(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy import select, and_
    from ..models import OrganizationMember
    
    # Try to find an ACTIVE membership
    org_res = await db.execute(
        select(OrganizationMember)
        .where(and_(
            OrganizationMember.user_id == current_user.id,
            OrganizationMember.status == 'ACTIVE'
        ))
    )
    first_mem = org_res.scalars().first()
    
    # Create a dynamic object or dict to pass to response_model
    # since User model doesn't have organization_id natively
    user_dict = {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
        "created_at": current_user.created_at,
        "profile": current_user.profile,
        "organization_id": first_mem.organization_id if first_mem else None
    }
    return user_dict"""

auth_content = auth_content.replace(old_me, new_me)
with open(auth_path, "w", encoding="utf-8") as f:
    f.write(auth_content)
    
print("Fixed /me endpoint and middleware fallback.")
