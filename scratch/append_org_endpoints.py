import os

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\routes\organizations.py"

new_endpoints = """

@router.get('/{id}/pending-requests')
async def get_pending_requests(
    id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")

    from ..models import OrganizationMember
    query = select(OrganizationMember).where(
        and_(
            OrganizationMember.organization_id == id,
            OrganizationMember.status == 'PENDING'
        )
    ).options(selectinload(OrganizationMember.user))
    
    res = await db.execute(query)
    members = res.scalars().all()
    
    return [
        {
            'user_id': str(m.user.id),
            'name': m.user.name,
            'email': m.user.email,
            'requested_role': m.role_id,
            'branch_id': str(m.branch_id) if m.branch_id else None,
            'department_id': str(m.department_id) if m.department_id else None
        }
        for m in members if m.user
    ]


class ApproveRequestParams(BaseModel):
    role_id: str
    branch_id: str | None = None
    department_id: str | None = None


@router.post('/{id}/requests/{user_id}/approve')
async def approve_join_request(
    id: UUID,
    user_id: UUID,
    data: ApproveRequestParams,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")
        
    from ..models import OrganizationMember, Notification
    
    res = await db.execute(
        select(OrganizationMember)
        .where(and_(
            OrganizationMember.organization_id == id,
            OrganizationMember.user_id == user_id,
            OrganizationMember.status == 'PENDING'
        ))
    )
    member = res.scalar_one_or_none()
    
    if not member:
        raise HTTPException(status_code=404, detail="Pending request not found")
        
    member.status = 'ACTIVE'
    member.role_id = data.role_id
    
    if data.branch_id:
        member.branch_id = UUID(data.branch_id)
    if data.department_id:
        member.department_id = UUID(data.department_id)
        
    db.add(member)
    
    # Notify user
    notif = Notification(
        id=uuid4(),
        user_id=user_id,
        type='org_join_approved',
        title='Organization Request Approved',
        content='Your request to join the organization has been approved.',
        data={'organization_id': str(id)},
        is_read=False,
        created_at=datetime.utcnow()
    )
    db.add(notif)
    
    await db.commit()
    
    return {'status': 'success', 'message': 'Request approved'}


@router.post('/{id}/requests/{user_id}/reject')
async def reject_join_request(
    id: UUID,
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    context = Depends(require_permissions(['org:manage']))
):
    if str(context.organization_id) != str(id):
        raise HTTPException(status_code=403, detail="Forbidden")
        
    from ..models import OrganizationMember, Notification
    
    res = await db.execute(
        select(OrganizationMember)
        .where(and_(
            OrganizationMember.organization_id == id,
            OrganizationMember.user_id == user_id,
            OrganizationMember.status == 'PENDING'
        ))
    )
    member = res.scalar_one_or_none()
    
    if not member:
        raise HTTPException(status_code=404, detail="Pending request not found")
        
    await db.delete(member)
    
    # Notify user
    notif = Notification(
        id=uuid4(),
        user_id=user_id,
        type='org_join_rejected',
        title='Organization Request Rejected',
        content='Your request to join the organization has been declined.',
        data={'organization_id': str(id)},
        is_read=False,
        created_at=datetime.utcnow()
    )
    db.add(notif)
    
    await db.commit()
    
    return {'status': 'success', 'message': 'Request rejected'}

"""

with open(filepath, "a", encoding="utf-8") as f:
    f.write(new_endpoints)

print("Appended pending request endpoints.")
