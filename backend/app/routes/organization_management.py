from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from uuid import UUID, uuid4
from datetime import datetime

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User, Organization, Branch, Department, OrganizationMember, OrganizationAuditLog, AIWallet
from app.schemas import BranchResponse, DepartmentResponse, UserResponse
from app.authorization import require_permissions
from app.services.audit_service import OrganizationAuditService

router = APIRouter(prefix="/organization-management", tags=["Organization Management"])

# Schemas
class BranchCreate(BaseModel):
    name: str
    location: str
    timezone: Optional[str] = "UTC"

class DepartmentCreate(BaseModel):
    name: str
    budget_allocation: Optional[float] = 0.0

class BranchUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    timezone: Optional[str] = None

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    branch_id: Optional[UUID] = None
    budget_allocation: Optional[float] = None

class MemberInvite(BaseModel):
    email: str
    role_id: str
    branch_id: Optional[UUID] = None
    department_id: Optional[UUID] = None

class RoleUpdate(BaseModel):
    role_id: str

class TransferUpdate(BaseModel):
    branch_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    team_id: Optional[UUID] = None

class WorkspaceSwitch(BaseModel):
    branch_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    team_id: Optional[UUID] = None

class MemberStatusUpdate(BaseModel):
    status: str # ACTIVE, SUSPENDED, DISABLED, ARCHIVED

class WalletPolicyUpdate(BaseModel):
    ai_wallet_policy: str
    ai_purchase_authorization: str

class CreditAllocation(BaseModel):
    amount: float

class CreditTopUp(BaseModel):
    amount: float
    payment_token: Optional[str] = None

# --- WORKSPACE & CONTEXT ---

@router.get("/workspaces/me")
async def get_my_organizations(
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Returns all organizations and workspaces the current user has access to.
    """
    context = getattr(request.state, 'security_context', None)
    if not context or not context.user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")

    mem_res = await db.execute(
        select(
            OrganizationMember,
            Branch.name.label('branch_name'),
            Department.name.label('department_name'),
            Organization
        )
        .outerjoin(Branch, OrganizationMember.branch_id == Branch.id)
        .outerjoin(Department, OrganizationMember.department_id == Department.id)
        .outerjoin(Organization, OrganizationMember.organization_id == Organization.id)
        .where(
            and_(
                OrganizationMember.user_id == UUID(context.user_id),
                OrganizationMember.status == 'ACTIVE'
            )
        )
    )
    rows = mem_res.all()
    
    active_org_id = context.organization_id
    is_active_org_independent = False
    
    memberships_list = []
    for row in rows:
        org_id_str = str(row.OrganizationMember.organization_id)
        is_ind = row.Organization.is_independent if row.Organization else False
        if active_org_id and str(active_org_id) == org_id_str:
            is_active_org_independent = is_ind
        
        memberships_list.append({
            "id": str(row.OrganizationMember.id),
            "organization_id": org_id_str,
            "branch_id": str(row.OrganizationMember.branch_id) if row.OrganizationMember.branch_id else None,
            "branch_name": row.branch_name,
            "department_id": str(row.OrganizationMember.department_id) if row.OrganizationMember.department_id else None,
            "department_name": row.department_name,
            "team_id": str(row.OrganizationMember.team_id) if row.OrganizationMember.team_id else None,
            "role": row.OrganizationMember.role_id,
            "is_independent": is_ind,
        })
        
    if active_org_id is None and memberships_list:
        is_active_org_independent = any(m["is_independent"] for m in memberships_list)
        
    return {
        "active_org_id": str(active_org_id) if active_org_id else None,
        "is_independent": is_active_org_independent,
        "memberships": memberships_list
    }

@router.get("/{org_id}/workspace")
async def get_my_workspace(
    org_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Returns the user's active workspace (Branch, Department) and all available scopes they have access to.
    """
    context = getattr(request.state, 'security_context', None)
    if not context or str(org_id) != context.organization_id:
        raise HTTPException(status_code=403, detail="Not a member of this organization")

    # Get all memberships for the user in this org
    mem_res = await db.execute(
        select(OrganizationMember)
        .where(
            and_(
                OrganizationMember.user_id == UUID(context.user_id),
                OrganizationMember.organization_id == org_id,
                OrganizationMember.status == 'ACTIVE'
            )
        )
    )
    memberships = mem_res.scalars().all()
    
    return {
        "active_workspace": {
            "branch_id": context.active_branch_id,
            "department_id": context.active_department_id,
            "team_id": context.active_team_id,
            "roles": context.active_roles,
            "permissions": context.resolved_permissions
        },
        "available_memberships": [
            {
                "id": str(m.id),
                "branch_id": str(m.branch_id) if m.branch_id else None,
                "department_id": str(m.department_id) if m.department_id else None,
                "team_id": str(m.team_id) if m.team_id else None,
                "role": m.role_id,
                "status": m.status
            } for m in memberships
        ]
    }

@router.post("/{org_id}/workspace/switch")
async def switch_workspace(
    org_id: UUID,
    data: WorkspaceSwitch,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Persists the user's workspace preferences.
    """
    context = request.state.security_context
    if not context or str(org_id) != context.organization_id:
        raise HTTPException(status_code=403, detail="Not a member of this organization")

    res = await db.execute(select(User).where(User.id == UUID(context.user_id)))
    user = res.scalar_one_or_none()
    
    if user:
        user.preferred_workspace_branch_id = data.branch_id
        user.preferred_workspace_department_id = data.department_id
        user.preferred_workspace_team_id = data.team_id
        db.add(user)
        
        serialized_data = {
            "branch_id": str(data.branch_id) if data.branch_id else None,
            "department_id": str(data.department_id) if data.department_id else None,
            "team_id": str(data.team_id) if data.team_id else None
        }
        await OrganizationAuditService.log_action(
            db, str(org_id), "WORKSPACE_SWITCHED", context, "User", str(user.id),
            new_values=serialized_data
        )
        await db.commit()
    
    return {"status": "success"}

# --- AI WALLET MANAGEMENT ---

@router.get("/{org_id}/wallet-settings")
async def get_wallet_settings(
    org_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage"]))
):
    res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = res.scalar_one_or_none()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
        
    return {
        "subscription_plan": org.subscription_plan,
        "ai_wallet_policy": org.ai_wallet_policy,
        "ai_purchase_authorization": org.ai_purchase_authorization
    }

@router.put("/{org_id}/wallet-settings")
async def update_wallet_settings(
    org_id: UUID,
    data: WalletPolicyUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage"]))
):
    context = request.state.security_context
    res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = res.scalar_one_or_none()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
        
    old_values = {
        "ai_wallet_policy": org.ai_wallet_policy,
        "ai_purchase_authorization": org.ai_purchase_authorization
    }
    
    org.ai_wallet_policy = data.ai_wallet_policy
    org.ai_purchase_authorization = data.ai_purchase_authorization
    
    db.add(org)
    await OrganizationAuditService.log_action(
        db, str(org_id), "WALLET_POLICY_UPDATED", context, "Organization", str(org.id), old_values=old_values, new_values=data.model_dump()
    )
    await db.commit()
    return {"status": "success"}

@router.get("/{org_id}/wallets")
async def get_wallets(
    org_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "branch:manage"]))
):
    # Fetch org wallet
    org_wallet_res = await db.execute(select(AIWallet).where(AIWallet.organization_id == org_id, AIWallet.wallet_type == 'ORGANIZATION'))
    org_wallet = org_wallet_res.scalar_one_or_none()
    
    # Fetch branch wallets
    branch_wallets_res = await db.execute(select(AIWallet).where(AIWallet.organization_id == org_id, AIWallet.wallet_type == 'BRANCH'))
    branch_wallets = branch_wallets_res.scalars().all()
    
    return {
        "organization_wallet": {
            "balance_credits": org_wallet.balance_credits if org_wallet else 0.0,
            "lifetime_consumed": org_wallet.lifetime_consumed if org_wallet else 0.0,
        },
        "branch_wallets": [
            {
                "branch_id": str(w.branch_id),
                "balance_credits": w.balance_credits,
                "lifetime_consumed": w.lifetime_consumed
            } for w in branch_wallets
        ]
    }

@router.post("/{org_id}/branches/{branch_id}/wallet/allocate")
async def allocate_credits(
    org_id: UUID,
    branch_id: UUID,
    data: CreditAllocation,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage"]))
):
    from sqlalchemy import update
    from app.models import LedgerTransaction
    import uuid
    
    context = request.state.security_context
    
    async with db.begin_nested():
        org_wallet = (await db.execute(select(AIWallet).where(AIWallet.organization_id == org_id, AIWallet.wallet_type == 'ORGANIZATION'))).scalar_one_or_none()
        branch_wallet = (await db.execute(select(AIWallet).where(AIWallet.branch_id == branch_id, AIWallet.wallet_type == 'BRANCH'))).scalar_one_or_none()
        
        if not org_wallet or not branch_wallet:
            raise HTTPException(status_code=404, detail="Wallet not found")
            
        if org_wallet.balance_credits - org_wallet.reserved_credits < data.amount:
            raise HTTPException(status_code=400, detail="Insufficient credits in organization wallet")
            
        # Deduct from Org
        org_wallet.balance_credits -= data.amount
        org_tx = LedgerTransaction(
            id=uuid.uuid4(),
            wallet_id=org_wallet.id,
            user_id=UUID(context.user_id),
            transaction_type='ENTERPRISE_ALLOCATION',
            amount=-data.amount,
            feature_name="enterprise_allocation",
            notes=f"Allocated to branch {branch_id}"
        )
        db.add(org_tx)
        
        # Add to Branch
        branch_wallet.balance_credits += data.amount
        branch_tx = LedgerTransaction(
            id=uuid.uuid4(),
            wallet_id=branch_wallet.id,
            user_id=UUID(context.user_id),
            transaction_type='ENTERPRISE_ALLOCATION',
            amount=data.amount,
            feature_name="enterprise_allocation",
            notes="Received allocation from organization"
        )
        db.add(branch_tx)
        
    await db.commit()
    return {"status": "success"}

@router.post("/{org_id}/branches/{branch_id}/wallet/topup")
async def topup_credits(
    org_id: UUID,
    branch_id: UUID,
    data: CreditTopUp,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["branch:manage"]))
):
    from app.models import LedgerTransaction
    import uuid
    
    context = request.state.security_context
    
    # Check purchase authorization
    org = (await db.execute(select(Organization).where(Organization.id == org_id))).scalar_one_or_none()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
        
    if org.ai_purchase_authorization == 'OWNER_ONLY' and 'OWNER' not in context.active_roles:
        raise HTTPException(status_code=403, detail="Only Organization Owners can purchase credits")
        
    async with db.begin_nested():
        branch_wallet = (await db.execute(select(AIWallet).where(AIWallet.branch_id == branch_id, AIWallet.wallet_type == 'BRANCH'))).scalar_one_or_none()
        if not branch_wallet:
            raise HTTPException(status_code=404, detail="Branch wallet not found")
            
        branch_wallet.balance_credits += data.amount
        branch_tx = LedgerTransaction(
            id=uuid.uuid4(),
            wallet_id=branch_wallet.id,
            user_id=UUID(context.user_id),
            transaction_type='PURCHASE',
            amount=data.amount,
            feature_name="branch_topup",
            notes="Branch Top-Up Purchase"
        )
        db.add(branch_tx)
        
    await db.commit()
    return {"status": "success"}

# --- BRANCH MANAGEMENT ---

@router.post("/{org_id}/branches", response_model=BranchResponse)
async def create_branch(
    org_id: UUID,
    data: BranchCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "branch:manage"]))
):
    context = request.state.security_context
    branch = Branch(
        id=uuid4(),
        organization_id=org_id,
        name=data.name,
        location=data.location,
        timezone=data.timezone
    )
    db.add(branch)
    await db.flush()
    
    # Auto-provision Branch AI Wallet
    branch_wallet = AIWallet(
        id=uuid4(),
        organization_id=org_id,
        branch_id=branch.id,
        wallet_type='BRANCH',
        balance_credits=0.0,
        reserved_credits=0.0,
        grace_credits=0.0,
        promotional_credits=0.0,
        lifetime_consumed=0.0,
        wallet_state='ACTIVE',
        version=0
    )
    db.add(branch_wallet)
    await OrganizationAuditService.log_action(
        db, str(org_id), "BRANCH_CREATED", context, "Branch", str(branch.id), new_values=data.model_dump()
    )
    await db.commit()
    await db.refresh(branch)
    return branch

@router.get("/{org_id}/branches", response_model=List[BranchResponse])
async def list_branches(
    org_id: UUID,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "branch:manage", "dept:manage", "job:read"]))
):
    res = await db.execute(select(Branch).where(Branch.organization_id == org_id))
    return res.scalars().all()

@router.put("/{org_id}/branches/{branch_id}", response_model=BranchResponse)
async def update_branch(
    org_id: UUID,
    branch_id: UUID,
    data: BranchUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "branch:manage"]))
):
    context = request.state.security_context
    res = await db.execute(select(Branch).where(Branch.id == branch_id, Branch.organization_id == org_id))
    branch = res.scalar_one_or_none()
    if not branch:
        raise HTTPException(status_code=404, detail="Branch not found")

    old_values = {"name": branch.name, "location": branch.location, "timezone": branch.timezone}
    
    if data.name is not None:
        branch.name = data.name
    if data.location is not None:
        branch.location = data.location
    if data.timezone is not None:
        branch.timezone = data.timezone

    db.add(branch)
    
    await OrganizationAuditService.log_action(
        db, str(org_id), "BRANCH_UPDATED", context, "Branch", str(branch.id), old_values=old_values, new_values=data.model_dump(exclude_unset=True)
    )
    await db.commit()
    await db.refresh(branch)
    return branch

@router.delete("/{org_id}/branches/{branch_id}")
async def delete_branch(
    org_id: UUID,
    branch_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "branch:manage"]))
):
    context = request.state.security_context
    res = await db.execute(select(Branch).where(Branch.id == branch_id, Branch.organization_id == org_id))
    branch = res.scalar_one_or_none()
    if not branch:
        raise HTTPException(status_code=404, detail="Branch not found")

    # Check if there are departments
    dept_res = await db.execute(select(Department).where(Department.branch_id == branch_id))
    if dept_res.first():
        raise HTTPException(status_code=400, detail="Cannot delete branch with existing departments")
        
    await db.delete(branch)
    await OrganizationAuditService.log_action(
        db, str(org_id), "BRANCH_DELETED", context, "Branch", str(branch.id)
    )
    await db.commit()
    return {"status": "success"}

# --- DEPARTMENT MANAGEMENT ---

@router.post("/{org_id}/branches/{branch_id}/departments", response_model=DepartmentResponse)
async def create_department(
    org_id: UUID,
    branch_id: UUID,
    data: DepartmentCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "branch:manage", "dept:manage"]))
):
    context = request.state.security_context
    dept = Department(
        id=uuid4(),
        organization_id=org_id,
        branch_id=branch_id,
        name=data.name,
        budget_allocation=data.budget_allocation
    )
    db.add(dept)
    await OrganizationAuditService.log_action(
        db, str(org_id), "DEPARTMENT_CREATED", context, "Department", str(dept.id), new_values=data.model_dump()
    )
    await db.commit()
    await db.refresh(dept)
    return dept

@router.get("/{org_id}/departments", response_model=List[DepartmentResponse])
async def list_departments(
    org_id: UUID,
    branch_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "branch:manage", "dept:manage", "job:read"]))
):
    query = select(Department).where(Department.organization_id == org_id)
    if branch_id:
        query = query.where(Department.branch_id == branch_id)
    res = await db.execute(query)
    return res.scalars().all()

@router.put("/{org_id}/departments/{department_id}", response_model=DepartmentResponse)
async def update_department(
    org_id: UUID,
    department_id: UUID,
    data: DepartmentUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "dept:manage"]))
):
    context = request.state.security_context
    res = await db.execute(select(Department).where(Department.id == department_id, Department.organization_id == org_id))
    dept = res.scalar_one_or_none()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")

    old_values = {"name": dept.name, "branch_id": str(dept.branch_id) if dept.branch_id else None, "budget_allocation": dept.budget_allocation}
    
    if data.name is not None:
        dept.name = data.name
    if data.branch_id is not None:
        dept.branch_id = data.branch_id
    if data.budget_allocation is not None:
        dept.budget_allocation = data.budget_allocation

    db.add(dept)
    await OrganizationAuditService.log_action(
        db, str(org_id), "DEPARTMENT_UPDATED", context, "Department", str(dept.id), old_values=old_values, new_values=data.model_dump(exclude_unset=True)
    )
    await db.commit()
    await db.refresh(dept)
    return dept

@router.delete("/{org_id}/departments/{department_id}")
async def delete_department(
    org_id: UUID,
    department_id: UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "dept:manage"]))
):
    context = request.state.security_context
    res = await db.execute(select(Department).where(Department.id == department_id, Department.organization_id == org_id))
    dept = res.scalar_one_or_none()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
        
    await db.delete(dept)
    await OrganizationAuditService.log_action(
        db, str(org_id), "DEPARTMENT_DELETED", context, "Department", str(dept.id)
    )
    await db.commit()
    return {"status": "success"}

# --- MEMBER MANAGEMENT ---

@router.get("/{org_id}/directory")
async def get_directory(
    org_id: UUID,
    branch_id: Optional[UUID] = None,
    department_id: Optional[UUID] = None,
    team_id: Optional[UUID] = None,
    role_id: Optional[str] = None,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["members:manage", "org:manage"]))
):
    query = select(OrganizationMember).where(OrganizationMember.organization_id == org_id)
    if branch_id:
        query = query.where(OrganizationMember.branch_id == branch_id)
    if department_id:
        query = query.where(OrganizationMember.department_id == department_id)
    if team_id:
        query = query.where(OrganizationMember.team_id == team_id)
    if role_id:
        query = query.where(OrganizationMember.role_id == role_id)
    if status:
        query = query.where(OrganizationMember.status == status)

    res = await db.execute(query)
    members = res.scalars().all()
    
    return [
        {
            "id": str(m.id),
            "user_id": str(m.user_id),
            "branch_id": str(m.branch_id) if m.branch_id else None,
            "department_id": str(m.department_id) if m.department_id else None,
            "team_id": str(m.team_id) if m.team_id else None,
            "role_id": m.role_id,
            "status": m.status
        } for m in members
    ]

@router.put("/{org_id}/members/{user_id}/role")
async def update_member_role(
    org_id: UUID,
    user_id: UUID,
    data: RoleUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "roles:manage"]))
):
    context = request.state.security_context
    res = await db.execute(
        select(OrganizationMember)
        .where(and_(OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user_id))
    )
    member = res.scalars().first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
        
    old_role = member.role_id
    if old_role == 'OWNER' and data.role_id != 'OWNER':
        from sqlalchemy import func
        owners_count_res = await db.execute(
            select(func.count(OrganizationMember.id))
            .where(and_(
                OrganizationMember.organization_id == org_id,
                OrganizationMember.role_id == 'OWNER',
                OrganizationMember.status == 'ACTIVE'
            ))
        )
        owners_count = owners_count_res.scalar()
        if owners_count <= 1:
            raise HTTPException(status_code=400, detail="Cannot demote the final Organization Owner. Please transfer ownership to another member first.")
            
    member.role_id = data.role_id
    db.add(member)
    
    await OrganizationAuditService.log_action(
        db, str(org_id), "ROLE_CHANGED", context, "OrganizationMember", str(member.id), 
        old_values={"role_id": old_role}, new_values={"role_id": data.role_id}
    )
    await db.commit()
    return {"status": "success"}

@router.put("/{org_id}/members/{user_id}/transfer")
async def transfer_member(
    org_id: UUID,
    user_id: UUID,
    data: TransferUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "members:manage"]))
):
    context = request.state.security_context
    res = await db.execute(
        select(OrganizationMember)
        .where(and_(OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user_id))
    )
    member = res.scalars().first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
        
    old_vals = {
        "branch_id": str(member.branch_id) if member.branch_id else None, 
        "department_id": str(member.department_id) if member.department_id else None,
        "team_id": str(member.team_id) if member.team_id else None
    }
    member.branch_id = data.branch_id
    member.department_id = data.department_id
    member.team_id = data.team_id
    db.add(member)
    
    await OrganizationAuditService.log_action(
        db, str(org_id), "MEMBER_TRANSFERRED", context, "OrganizationMember", str(member.id), 
        old_values=old_vals, new_values=data.model_dump()
    )
    await db.commit()
    return {"status": "success"}

@router.put("/{org_id}/members/{user_id}/status")
async def update_member_status(
    org_id: UUID,
    user_id: UUID,
    data: MemberStatusUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "members:manage"]))
):
    context = request.state.security_context
    res = await db.execute(
        select(OrganizationMember)
        .where(and_(OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user_id))
    )
    member = res.scalars().first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
        
    old_status = member.status
    if member.role_id == 'OWNER' and data.status != 'ACTIVE':
        from sqlalchemy import func
        owners_count_res = await db.execute(
            select(func.count(OrganizationMember.id))
            .where(and_(
                OrganizationMember.organization_id == org_id,
                OrganizationMember.role_id == 'OWNER',
                OrganizationMember.status == 'ACTIVE'
            ))
        )
        owners_count = owners_count_res.scalar()
        if owners_count <= 1:
            raise HTTPException(status_code=400, detail="Cannot suspend or disable the final Organization Owner. Please transfer ownership to another member first.")
            
    member.status = data.status
    db.add(member)
    
    await OrganizationAuditService.log_action(
        db, str(org_id), "MEMBER_STATUS_CHANGED", context, "OrganizationMember", str(member.id), 
        old_values={"status": old_status}, new_values={"status": data.status}
    )
    await db.commit()
    return {"status": "success"}

class TransferOwnershipRequest(BaseModel):
    target_user_id: UUID

@router.post("/{org_id}/members/transfer-ownership")
async def transfer_ownership(
    org_id: UUID,
    data: TransferOwnershipRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["org:manage", "roles:manage"]))
):
    context = request.state.security_context
    if 'OWNER' not in context.active_roles:
        raise HTTPException(status_code=403, detail="Only current Owners can transfer ownership.")
        
    res_current = await db.execute(
        select(OrganizationMember)
        .where(and_(OrganizationMember.organization_id == org_id, OrganizationMember.user_id == UUID(context.user_id)))
    )
    current_owner = res_current.scalars().first()
    
    res_target = await db.execute(
        select(OrganizationMember)
        .where(and_(OrganizationMember.organization_id == org_id, OrganizationMember.user_id == data.target_user_id))
    )
    target_member = res_target.scalars().first()
    
    if not current_owner or not target_member:
        raise HTTPException(status_code=404, detail="Member not found")
        
    if target_member.status != 'ACTIVE':
        raise HTTPException(status_code=400, detail="Target member must be active to receive ownership.")
        
    old_role_target = target_member.role_id
    current_owner.role_id = 'ORG_ADMIN'
    target_member.role_id = 'OWNER'
    
    db.add(current_owner)
    db.add(target_member)
    
    await OrganizationAuditService.log_action(
        db, str(org_id), "OWNERSHIP_TRANSFERRED", context, "OrganizationMember", str(target_member.id), 
        old_values={"role_id": old_role_target}, new_values={"role_id": "OWNER"}
    )
    
    from app.models import Notification
    from datetime import datetime
    notif = Notification(
        id=uuid4(),
        user_id=target_member.user_id,
        type='system',
        title='Ownership Transferred',
        message='You have been made the Organization Owner.',
        read=False,
        created_at=datetime.utcnow()
    )
    db.add(notif)
    
    await db.commit()
    return {"status": "success"}

# --- AUDIT LOGS ---

@router.get("/{org_id}/audit-logs")
async def get_audit_logs(
    org_id: UUID,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_permissions(["audit:read"]))
):
    res = await db.execute(
        select(OrganizationAuditLog)
        .where(OrganizationAuditLog.organization_id == org_id)
        .order_by(OrganizationAuditLog.timestamp.desc())
        .limit(limit)
    )
    logs = res.scalars().all()
    return [
        {
            "id": str(l.id),
            "actor_id": str(l.actor_id) if l.actor_id else None,
            "action": l.action,
            "target_resource": l.target_resource,
            "target_resource_id": str(l.target_resource_id) if l.target_resource_id else None,
            "old_values": l.old_values,
            "new_values": l.new_values,
            "timestamp": l.timestamp.isoformat()
        } for l in logs
    ]
