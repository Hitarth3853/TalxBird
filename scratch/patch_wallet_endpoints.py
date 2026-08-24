import os
import re

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\routes\organization_management.py"
with open(filepath, "r", encoding="utf-8") as f:
    content = f.read()

# Add schemas for allocation and topup
schemas = """class WalletPolicyUpdate(BaseModel):
    ai_wallet_policy: str
    ai_purchase_authorization: str

class CreditAllocation(BaseModel):
    amount: float

class CreditTopUp(BaseModel):
    amount: float
    payment_token: Optional[str] = None"""

if "class CreditAllocation" not in content:
    content = content.replace("class WalletPolicyUpdate(BaseModel):\n    ai_wallet_policy: str\n    ai_purchase_authorization: str", schemas)


# Add the endpoints
new_endpoints = """@router.post("/{org_id}/branches/{branch_id}/wallet/allocate")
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
            notes="Branch Top-Up Purchase"
        )
        db.add(branch_tx)
        
    await db.commit()
    return {"status": "success"}
"""

if "allocate_credits" not in content:
    content = content.replace("# --- BRANCH MANAGEMENT ---", new_endpoints + "\n# --- BRANCH MANAGEMENT ---")
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)
    print("Patched organization_management.py endpoints")
else:
    print("Endpoints already patched")
