import os

def patch_auth():
    filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\routes\auth.py"
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()

    # Find where Organization is added to session
    old_code = "db.add(new_comp)"
    new_code = """db.add(new_comp)
                
                # Auto-provision Organization AI Wallet
                from ..models import AIWallet
                org_wallet = AIWallet(
                    id=uuid4(),
                    organization_id=new_comp.id,
                    wallet_type='ORGANIZATION',
                    balance_credits=0.0,
                    reserved_credits=0.0,
                    grace_credits=0.0,
                    promotional_credits=0.0,
                    lifetime_consumed=0.0,
                    wallet_state='ACTIVE',
                    version=0
                )
                db.add(org_wallet)"""

    if "org_wallet = AIWallet" not in content and old_code in content:
        content = content.replace(old_code, new_code)
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(content)
        print("Patched auth.py")
    else:
        print("auth.py already patched or code not found")

def patch_org_management():
    filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\routes\organization_management.py"
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()

    # Find where Branch is created
    old_code = "db.add(branch)"
    new_code = """db.add(branch)
    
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
    db.add(branch_wallet)"""

    if "branch_wallet = AIWallet" not in content and old_code in content:
        content = content.replace(old_code, new_code)
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(content)
        print("Patched organization_management.py")
    else:
        print("organization_management.py already patched or code not found")

patch_auth()
patch_org_management()
