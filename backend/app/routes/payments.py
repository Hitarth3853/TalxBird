from __future__ import annotations

import os
from datetime import datetime, date, timedelta
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Header, Request, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import stripe

from ..database import get_db
from ..dependencies import get_current_user
from ..email import send_payment_receipt_task
from ..models import Payment, User, Invoice, AIWallet, LedgerTransaction

from app.billing.stripe_provider import StripeBillingProvider
from app.billing.mock_provider import MockBillingProvider
from app.billing.webhook_processor import WebhookProcessor
from app.billing.plan_registry import CommercialPlanRegistry
from app.security.secrets_manager import SecretsManager

router = APIRouter(prefix='/payments', tags=['payments'])

STRIPE_API_KEY = SecretsManager.get_secret('STRIPE_API_KEY', '')
STRIPE_WEBHOOK_SECRET = SecretsManager.get_secret('STRIPE_WEBHOOK_SECRET', '')
FRONTEND_URL = SecretsManager.get_secret('FRONTEND_URL', 'http://localhost:3000')

if STRIPE_API_KEY and STRIPE_API_KEY != 'your-stripe-key-here':
    provider = StripeBillingProvider()
else:
    provider = MockBillingProvider()

# --- SCHEMAS ---

class PaymentSessionCreate(BaseModel):
    plan: str

class PaymentSessionResponse(BaseModel):
    checkout_url: str

class TopupRequest(BaseModel):
    amount: float

class AutoTopupRequest(BaseModel):
    enabled: bool
    threshold: float
    amount: float

class CouponRequest(BaseModel):
    code: str

# --- EXISTING SUBSCRIPTION ROUTES ---

@router.post('/create-checkout-session', response_model=PaymentSessionResponse)
async def create_checkout_session(
    data: PaymentSessionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    plan = CommercialPlanRegistry.get(data.plan)
    if not plan:
        raise HTTPException(status_code=400, detail='Invalid subscription plan')

    success_url = f"{FRONTEND_URL}/payment?success=true&plan={data.plan}"
    cancel_url = f"{FRONTEND_URL}/payment?canceled=true"

    try:
        customer_id = await provider.create_customer(email=current_user.email, name=current_user.name)
        checkout_url = await provider.create_checkout_session(
            customer_id=customer_id,
            plan_id=data.plan,
            success_url=success_url,
            cancel_url=cancel_url
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    return {'checkout_url': checkout_url}

@router.post('/webhook')
async def stripe_webhook(
    request: Request,
    stripe_signature: str | None = Header(None, alias='Stripe-Signature'),
    db: AsyncSession = Depends(get_db),
):
    payload = await request.body()

    try:
        event = stripe.Webhook.construct_event(payload, stripe_signature, STRIPE_WEBHOOK_SECRET)
    except (ValueError, stripe.error.SignatureVerificationError):
        raise HTTPException(status_code=400, detail='Invalid webhook payload or signature')

    if event['type'] == 'checkout.session.completed':
        session_obj = event['data']['object']
        event_id = event.get('id')
        event_type = event.get('type')
        
        success = await WebhookProcessor.process_event(db, provider.name, event_id, event_type, event)
        if not success:
            return {'status': 'received', 'msg': 'Already processed or failed'}

    return {'status': 'received'}

# --- ADVERTISER WALLET & BILLING ENDPOINTS ---

@router.get('/wallet')
async def get_wallet(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Fetch or create user credit wallet
    w_res = await db.execute(select(AIWallet).where(AIWallet.user_id == current_user.id))
    wallet = w_res.scalar_one_or_none()
    
    if not wallet:
        # Default initialization with $1,250.00 credits for advertiser testing sandbox
        wallet = AIWallet(
            user_id=current_user.id,
            balance_credits=1250.00,
            wallet_type='USER',
            wallet_state='ACTIVE'
        )
        db.add(wallet)
        await db.commit()
        await db.refresh(wallet)
        
    profile = current_user.profile or {}
    auto_topup = profile.get('auto_topup', {"enabled": False, "threshold": 50.0, "amount": 250.0})
    card = profile.get('billing_card', {"last4": "4242", "brand": "Visa"})
    
    return {
        "balance": wallet.balance_credits,
        "wallet_state": wallet.wallet_state,
        "auto_topup": auto_topup,
        "billing_card": card,
        "currency": "USD"
    }

@router.post('/topup')
async def wallet_topup(req: TopupRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if req.amount <= 0:
        raise HTTPException(status_code=400, detail="Topup amount must be positive")
        
    w_res = await db.execute(select(AIWallet).where(AIWallet.user_id == current_user.id))
    wallet = w_res.scalar_one_or_none()
    
    if not wallet:
        wallet = AIWallet(
            user_id=current_user.id,
            balance_credits=1250.0,
            wallet_type='USER',
            wallet_state='ACTIVE'
        )
        db.add(wallet)
        await db.commit()
        await db.refresh(wallet)
        
    wallet.balance_credits += req.amount
    
    txn = LedgerTransaction(
        wallet_id=wallet.id,
        user_id=current_user.id,
        transaction_type='PURCHASE',
        amount=req.amount,
        feature_name="credit_topup",
        notes=f"Ad balance topup via billing provider"
    )
    db.add(txn)
    
    # Save dummy Invoice log
    invoice = Invoice(
        user_id=current_user.id,
        plan=f"Credits Topup ${req.amount}",
        amount=str(req.amount),
        status="paid"
    )
    db.add(invoice)
    
    await db.commit()
    return {"message": "Wallet topped up successfully", "balance": wallet.balance_credits}

@router.post('/wallet/auto-topup')
async def configure_auto_topup(req: AutoTopupRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    profile = current_user.profile or {}
    profile["auto_topup"] = {
        "enabled": req.enabled,
        "threshold": req.threshold,
        "amount": req.amount
    }
    current_user.profile = profile
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(current_user, 'profile')
    
    db.add(current_user)
    await db.commit()
    return {"message": "Auto topup settings successfully updated", "auto_topup": profile["auto_topup"]}

@router.post('/coupon/apply')
async def apply_coupon(req: CouponRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    code = req.code.upper().strip()
    
    coupons = {
        "WELCOME50": 50.0,
        "TRIAL200": 200.0,
        "COSMICTALENT": 500.0
    }
    
    if code not in coupons:
        raise HTTPException(status_code=400, detail="Invalid or expired promo coupon code")
        
    credit_award = coupons[code]
    
    w_res = await db.execute(select(AIWallet).where(AIWallet.user_id == current_user.id))
    wallet = w_res.scalar_one_or_none()
    
    if not wallet:
        wallet = AIWallet(
            user_id=current_user.id,
            balance_credits=1250.0,
            wallet_type='USER',
            wallet_state='ACTIVE'
        )
        db.add(wallet)
        await db.commit()
        await db.refresh(wallet)
        
    wallet.balance_credits += credit_award
    
    txn = LedgerTransaction(
        wallet_id=wallet.id,
        user_id=current_user.id,
        transaction_type='REFUND',
        amount=credit_award,
        feature_name="coupon_award",
        notes=f"Coupon promo award code: {code}"
    )
    db.add(txn)
    await db.commit()
    
    return {"message": f"Coupon applied! awarded ${credit_award} credit", "balance": wallet.balance_credits}

@router.get('/invoices')
async def list_invoices(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Query database invoices
    inv_res = await db.execute(select(Invoice).where(Invoice.user_id == current_user.id).order_by(Invoice.created_at.desc()))
    invoices = inv_res.scalars().all()
    
    res = []
    for inv in invoices:
        try:
            amt = float(inv.amount)
        except ValueError:
            amt = 250.0
            
        subtotal = round(amt / 1.18, 2)
        gst = round(amt - subtotal, 2)
        
        res.append({
            "id": f"INV-{str(inv.id)[:8].upper()}",
            "plan": inv.plan,
            "amount": amt,
            "subtotal": subtotal,
            "taxation": gst, # GST 18% included
            "status": inv.status,
            "date": inv.created_at.strftime('%Y-%m-%d') if inv.created_at else date.today().isoformat()
        })
        
    if not res:
        # Default mock invoice if DB list is empty
        today = date.today()
        res.append({
            "id": "INV-SANDBOX1",
            "plan": "Initial Sandbox Credit Pack",
            "amount": 1250.0,
            "subtotal": 1059.32,
            "taxation": 190.68,
            "status": "paid",
            "date": (today - timedelta(days=5)).isoformat()
        })
        
    return res

@router.get('/transactions')
async def list_transactions(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    w_res = await db.execute(select(AIWallet).where(AIWallet.user_id == current_user.id))
    wallet = w_res.scalar_one_or_none()
    
    if not wallet:
        return []
        
    txn_res = await db.execute(select(LedgerTransaction).where(LedgerTransaction.wallet_id == wallet.id).order_by(LedgerTransaction.timestamp.desc()))
    transactions = txn_res.scalars().all()
    
    res = []
    current_running_bal = wallet.balance_credits
    for tx in transactions:
        res.append({
            "id": f"TXN-{str(tx.id)[:8].upper()}",
            "type": tx.transaction_type,
            "credits": abs(tx.amount),
            "balance_after": round(current_running_bal, 2),
            "notes": tx.notes or (f"Inference: {tx.provider}/{tx.model}" if tx.provider else "AI Credit Operation"),
            "date": tx.timestamp.strftime('%Y-%m-%d %H:%M') if tx.timestamp else "Just now"
        })
        current_running_bal -= tx.amount
        
    if not res:
        # Dummy transaction logs
        res.append({
            "id": "TXN-INITBAL",
            "type": "PURCHASE",
            "credits": 1250.0,
            "balance_after": 1250.0,
            "notes": "Initial Sandbox Credit topup",
            "date": (datetime.now() - timedelta(days=5)).strftime('%Y-%m-%d %H:%M')
        })
        
    return res
