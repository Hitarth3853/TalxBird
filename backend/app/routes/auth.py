from __future__ import annotations

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_, func, desc
from uuid import uuid4, UUID
import random
from datetime import datetime, timedelta, timezone

from ..database import get_db
from ..dependencies import get_current_user
from ..email import send_welcome_email_task
from ..models import User, Organization, OTPVerification, PasswordRecoveryAuditLog, Notification, UserSession, AdvertiserProfile
from ..auth import generate_refresh_token, hash_refresh_token, REFRESH_TOKEN_EXPIRE_DAYS
from fastapi import Response
from ..schemas import UserCreate, UserResponse, TokenResponse, Role
from ..auth import create_access_token, hash_password, verify_password, decode_access_token, ACCESS_TOKEN_EXPIRE_MINUTES
from ..rate_limiter import RateLimiter

router = APIRouter(prefix='/auth', tags=['auth'])

def extract_email_domain(email: str) -> str:
    if '@' not in email:
        return ''
    parts = email.split('@')
    domain = parts[-1].strip().lower()
    common_providers = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'aol.com', 'icloud.com', 'mail.com']
    if domain in common_providers:
        return ''
    return domain

@router.post('/register', response_model=TokenResponse, status_code=201)
async def register_user(data: UserCreate, background_tasks: BackgroundTasks, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    from datetime import datetime
    if data.role == Role.admin:
        raise HTTPException(status_code=403, detail='Registration of admin accounts is restricted')
    normalized_email = data.email.strip().lower()
    existing = await db.execute(select(User).filter_by(email=normalized_email))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(status_code=409, detail='Email already registered')

    org_member_data = None
    new_organization_id = None

    if data.role.value == 'recruiter' and data.profile:
        intent = data.profile.get('intent', 'independent')
        
        if intent == 'create_org':
            company_name = data.profile.get('companyName')
            website = data.profile.get('website', '')
            
            # Extract domain
            email_domain = extract_email_domain(normalized_email)
            domain = email_domain
            if not domain and website:
                clean_web = website.replace('https://', '').replace('http://', '').replace('www.', '')
                domain = clean_web.split('/')[0].strip().lower()
                
            if not domain:
                domain = f"{company_name.lower().replace(' ', '')}.com" if company_name else f"temp-{uuid4().hex[:8]}.com"
                
            # Check if organization already exists
            existing_company_res = await db.execute(
                select(Organization).where(
                    or_(
                        func.lower(Organization.name) == company_name.lower(),
                        func.lower(Organization.domain) == domain.lower()
                    )
                )
            )
            existing_company = existing_company_res.scalar_one_or_none()
            
            if existing_company:
                raise HTTPException(status_code=409, detail='An organization with this name or domain already exists. Please select "Join Existing Organization" instead.')
            else:
                # Create a new Organization profile
                est_yr = data.profile.get('establishedYear', data.profile.get('established_year', data.profile.get('foundedYear')))
                est_yr_val = int(est_yr) if est_yr and str(est_yr).isdigit() else None
                new_comp = Organization(
                    id=uuid4(),
                    name=company_name,
                    domain=domain,
                    logo=data.profile.get('logo'),
                    description=data.profile.get('about'),
                    industry=data.profile.get('industry'),
                    location=data.profile.get('location'),
                    website=website,
                    company_type=data.profile.get('company_type', 'Startup'),
                    team_size=data.profile.get('companySize', '1-10'),
                    founders=data.profile.get('founders', ''),
                    banner=data.profile.get('banner'),
                    mission=data.profile.get('mission'),
                    vision=data.profile.get('vision'),
                    culture=data.profile.get('culture'),
                    tech_stack=data.profile.get('techStack') or data.profile.get('tech_stack'),
                    hiring_philosophy=data.profile.get('hiringPhilosophy') or data.profile.get('hiring_philosophy'),
                    work_environment=data.profile.get('workEnvironment') or data.profile.get('work_environment'),
                    benefits=data.profile.get('benefits') or data.profile.get('benefits_offered'),
                    growth_opportunities=data.profile.get('growthOpportunities') or data.profile.get('growth_opportunities'),
                    established_year=est_yr_val,
                    show_symbol_publicly=data.profile.get('showSymbolPublicly', True) if isinstance(data.profile.get('showSymbolPublicly'), bool) else True,
                    verification_status='COMMUNITY',
                    trust_score=50,
                    created_at=datetime.utcnow()
                )
                db.add(new_comp)
                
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
                db.add(org_wallet)
                await db.commit()
                await db.refresh(new_comp)
                new_organization_id = new_comp.id
                
                # Also create default Branch and Department
                from ..models import Branch, Department
                default_branch = Branch(
                    id=uuid4(),
                    organization_id=new_comp.id,
                    name="Headquarters",
                    location=new_comp.location or "Main Office",
                    timezone="UTC"
                )
                db.add(default_branch)
                await db.commit()
                await db.refresh(default_branch)
                
                default_dept = Department(
                    id=uuid4(),
                    organization_id=new_comp.id,
                    branch_id=default_branch.id,
                    name="General",
                    budget_allocation=0.0
                )
                db.add(default_dept)
                await db.commit()
                await db.refresh(default_dept)
                
                org_member_data = {
                    'organization_id': new_organization_id,
                    'branch_id': default_branch.id,
                    'department_id': default_dept.id,
                    'role_id': 'OWNER',
                    'status': 'ACTIVE'
                }
                
        elif intent == 'join_org':
            join_org_id = data.profile.get('organization_id')
            if not join_org_id:
                raise HTTPException(status_code=400, detail='organization_id is required to join an organization')
            
            # Check if org exists
            org_res = await db.execute(select(Organization).where(Organization.id == join_org_id))
            org = org_res.scalar_one_or_none()
            if not org:
                raise HTTPException(status_code=404, detail='Organization not found')
                
            org_member_data = {
                'organization_id': org.id,
                'branch_id': data.profile.get('branch_id'),
                'department_id': data.profile.get('department_id'),
                'role_id': data.profile.get('requested_role', 'MEMBER'),
                'status': 'PENDING'
            }
            
        elif intent == 'independent':
            # Auto-provision a Personal Workspace
            domain = f"personal-{uuid4().hex[:8]}.com"
            company_name = f"{data.name}'s Workspace"
            
            new_comp = Organization(
                id=uuid4(),
                name=company_name,
                domain=domain,
                company_type='Personal Workspace',
                verification_status='UNVERIFIED',
                trust_score=50,
                created_at=datetime.utcnow()
            )
            db.add(new_comp)
            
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
            db.add(org_wallet)
            await db.commit()
            await db.refresh(new_comp)
            new_organization_id = new_comp.id
            
            from ..models import Branch, Department
            default_branch = Branch(
                id=uuid4(),
                organization_id=new_comp.id,
                name="Personal Branch",
                location="Remote",
                timezone="UTC"
            )
            db.add(default_branch)
            await db.commit()
            await db.refresh(default_branch)
            
            default_dept = Department(
                id=uuid4(),
                organization_id=new_comp.id,
                branch_id=default_branch.id,
                name="Recruitment",
                budget_allocation=0.0
            )
            db.add(default_dept)
            await db.commit()
            await db.refresh(default_dept)
            
            org_member_data = {
                'organization_id': new_organization_id,
                'branch_id': default_branch.id,
                'department_id': default_dept.id,
                'role_id': 'OWNER',
                'status': 'ACTIVE'
            }

    user = User(
        name=data.name,
        email=normalized_email,
        password=hash_password(data.password),
        role=data.role.value,
        profile=data.profile,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    if data.role.value == 'advertiser' and data.profile:
        new_advertiser = AdvertiserProfile(
            id=uuid4(),
            user_id=user.id,
            company_name=data.profile.get('companyName', ''),
            business_email=data.profile.get('businessEmail', normalized_email),
            website=data.profile.get('website', ''),
            phone_number=data.profile.get('phoneNumber', ''),
            business_category=data.profile.get('businessCategory', ''),
            country=data.profile.get('country', ''),
            trust_score=50.0,
            verification_status='UNVERIFIED',
            is_active=True
        )
        db.add(new_advertiser)
        await db.commit()

    if org_member_data:
        from ..models import OrganizationMember
        org_member = OrganizationMember(
            user_id=user.id,
            organization_id=org_member_data['organization_id'],
            branch_id=org_member_data.get('branch_id'),
            department_id=org_member_data.get('department_id'),
            role_id=org_member_data['role_id'],
            status=org_member_data['status']
        )
        db.add(org_member)
        await db.commit()
        
        if org_member_data['status'] == 'PENDING':
            # Create a notification for owners/admins
            from ..models import Notification
            
            # Find owners
            owners_res = await db.execute(
                select(OrganizationMember)
                .where(and_(
                    OrganizationMember.organization_id == org_member_data['organization_id'],
                    OrganizationMember.role_id.in_(['OWNER', 'ORG_ADMIN']),
                    OrganizationMember.status == 'ACTIVE'
                ))
            )
            owners = owners_res.scalars().all()
            
            for owner in owners:
                notif = Notification(
                    id=uuid4(),
                    user_id=owner.user_id,
                    type='org_join_request',
                    title='New Organization Join Request',
                    content=f"{user.name} has requested to join your organization.",
                    data={'user_id': str(user.id), 'organization_id': str(org_member_data['organization_id'])},
                    is_read=False,
                    created_at=datetime.now(timezone.utc)
                )
                db.add(notif)
            await db.commit()

    send_welcome_email_task.delay(user.name, user.email)

    access_token = create_access_token({'id': str(user.id), 'role': user.role})
    refresh_token = generate_refresh_token()
    # Store refresh session
    client_ip = request.client.host if request.client else "unknown"
    session = UserSession(
        user_id=user.id,
        refresh_token_hash=hash_refresh_token(refresh_token),
        ip_address=client_ip,
        device_info=request.headers.get("User-Agent"),
        expires_at=datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(session)
    await db.commit()
    
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=False, 
        samesite="lax",
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    )
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=False, 
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    return {'access_token': access_token, 'token_type': 'bearer'}

@router.get('/me', response_model=UserResponse)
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
    return user_dict


class ProfileUpdate(BaseModel):
    profile: dict


@router.patch('/profile', response_model=UserResponse)
async def update_user_profile(
    data: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    profile = current_user.profile or {}
    for key, val in data.profile.items():
        profile[key] = val
        
    current_user.profile = profile
    
    # Also update user.name if provided
    if 'name' in data.profile and data.profile['name']:
        current_user.name = data.profile['name']
    
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(current_user, 'profile')
    
    db.add(current_user)
    await db.commit()

    
    if current_user.role == 'applicant':
        from ..services.applicant_portfolio_agent import generate_applicant_portfolio
        generate_applicant_portfolio.delay(str(current_user.id))
    
    # Sync recruiter organization details if linked
    if current_user.role == 'recruiter':
        from ..models import OrganizationMember
        mem_res = await db.execute(
            select(OrganizationMember)
            .where(and_(
                OrganizationMember.user_id == current_user.id,
                OrganizationMember.status == 'ACTIVE',
                OrganizationMember.role_id.in_(['OWNER', 'ORG_ADMIN'])
            ))
        )
        org_member = mem_res.scalars().first()
        if org_member:
            organization_id = org_member.organization_id
            comp_res = await db.execute(select(Organization).where(Organization.id == organization_id))
            comp = comp_res.scalar_one_or_none()
            if comp:
                comp.name = data.profile.get('companyName', comp.name)
                comp.logo = data.profile.get('logo', comp.logo)
                comp.description = data.profile.get('about', comp.description)
                comp.industry = data.profile.get('industry', comp.industry)
                comp.location = data.profile.get('location', comp.location)
                comp.website = data.profile.get('website', comp.website)
                comp.company_type = data.profile.get('company_type', comp.company_type)
                comp.team_size = data.profile.get('companySize', comp.team_size)
                comp.founders = data.profile.get('founders', comp.founders)
                
                # Sync branding customization
                comp.banner = data.profile.get('banner', comp.banner)
                comp.mission = data.profile.get('mission', comp.mission)
                comp.vision = data.profile.get('vision', comp.vision)
                comp.culture = data.profile.get('culture', comp.culture)
                comp.tech_stack = data.profile.get('techStack', data.profile.get('tech_stack', comp.tech_stack))
                comp.hiring_philosophy = data.profile.get('hiringPhilosophy', data.profile.get('hiring_philosophy', comp.hiring_philosophy))
                comp.work_environment = data.profile.get('workEnvironment', data.profile.get('work_environment', comp.work_environment))
                comp.benefits = data.profile.get('benefits', comp.benefits)
                comp.growth_opportunities = data.profile.get('growthOpportunities', data.profile.get('growth_opportunities', comp.growth_opportunities))
                
                if 'showSymbolPublicly' in data.profile:
                    comp.show_symbol_publicly = bool(data.profile['showSymbolPublicly'])
                
                est_yr = data.profile.get('establishedYear', data.profile.get('established_year', data.profile.get('foundedYear')))
                if est_yr and str(est_yr).isdigit():
                    comp.established_year = int(est_yr)
            
            # Check domain collision if domain is changed
            if 'website' in data.profile:
                website = data.profile['website']
                clean_web = website.replace('https://', '').replace('http://', '').replace('www.', '')
                new_domain = clean_web.split('/')[0].strip().lower()
                if new_domain and new_domain != comp.domain:
                    coll_res = await db.execute(select(Organization).where(and_(Organization.domain == new_domain, Organization.id != organization_id)))
                    if coll_res.scalar_one_or_none() is not None:
                        raise HTTPException(status_code=400, detail="A organization with this website domain already exists.")
                    comp.domain = new_domain
            db.add(comp)
            await db.commit()
            
            # Update trust score cache
            try:
                from .organizations import update_company_trust_score
                await update_company_trust_score(organization_id, db)
            except Exception:
                pass # avoid circular import or other runtime issues
            
    await db.refresh(current_user)
    return current_user


@router.delete('/profile')
async def delete_user_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    organization_id = None
    if current_user.role == 'recruiter':
        from ..models import OrganizationMember
        mem_res = await db.execute(
            select(OrganizationMember)
            .where(and_(
                OrganizationMember.user_id == current_user.id,
                OrganizationMember.role_id == 'OWNER'
            ))
        )
        org_member = mem_res.scalars().first()
        if org_member:
            organization_id = org_member.organization_id
            
            from sqlalchemy import func
            other_members_res = await db.execute(
                select(func.count(OrganizationMember.id)).where(OrganizationMember.organization_id == organization_id)
            )
            total_members = other_members_res.scalar()
            
            if total_members > 1:
                owners_count_res = await db.execute(
                    select(func.count(OrganizationMember.id)).where(and_(
                        OrganizationMember.organization_id == organization_id,
                        OrganizationMember.role_id == 'OWNER',
                        OrganizationMember.status == 'ACTIVE'
                    ))
                )
                owners_count = owners_count_res.scalar()
                
                if owners_count <= 1:
                    raise HTTPException(
                        status_code=400, 
                        detail="Cannot delete account: You are the final owner of your organization. Please transfer ownership before deleting your account."
                    )

    # Delete the user
    await db.delete(current_user)
    await db.commit()
    
    # If the user was a recruiter and owned an organization, check if the organization should also be deleted
    if organization_id:
        from ..models import OrganizationMember, Organization
        # Check if there are other members left in the organization
        other_members_res = await db.execute(
            select(OrganizationMember).where(OrganizationMember.organization_id == organization_id)
        )
        other_members = other_members_res.scalars().all()
        
        if not other_members:
            # Delete the organization profile since no members are left
            comp_res = await db.execute(
                select(Organization).where(Organization.id == organization_id)
            )
            comp = comp_res.scalar_one_or_none()
            if comp:
                await db.delete(comp)
                await db.commit()
                
    return {'status': 'success', 'message': 'Account deleted successfully'}



class LoginRequest(BaseModel):
    email: str
    password: str

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class OTPSendRequest(BaseModel):
    identifier: str
    channel: str  # 'email', 'sms', 'whatsapp'

class OTPVerifyRequest(BaseModel):
    identifier: str
    otp_code: str

async def check_otp_rate_limit(identifier: str, db: AsyncSession) -> tuple[bool, str]:
    now = datetime.now(timezone.utc)
    fifteen_mins_ago = now - timedelta(minutes=15)
    twenty_four_hours_ago = now - timedelta(hours=24)

    # 15 minutes limit: max 3 requests
    fifteen_mins_count_res = await db.execute(
        select(func.count(PasswordRecoveryAuditLog.id))
        .where(
            and_(
                PasswordRecoveryAuditLog.identifier == identifier,
                PasswordRecoveryAuditLog.action == 'otp_send',
                PasswordRecoveryAuditLog.timestamp >= fifteen_mins_ago
            )
        )
    )
    fifteen_mins_count = fifteen_mins_count_res.scalar() or 0
    if fifteen_mins_count >= 3:
        return False, "Too many OTP requests. Maximum of 3 requests allowed within 15 minutes."

    # 24 hours limit: max 10 requests
    twenty_four_hours_count_res = await db.execute(
        select(func.count(PasswordRecoveryAuditLog.id))
        .where(
            and_(
                PasswordRecoveryAuditLog.identifier == identifier,
                PasswordRecoveryAuditLog.action == 'otp_send',
                PasswordRecoveryAuditLog.timestamp >= twenty_four_hours_ago
            )
        )
    )
    twenty_four_hours_count = twenty_four_hours_count_res.scalar() or 0
    if twenty_four_hours_count >= 10:
        return False, "Too many OTP requests. Maximum of 10 requests allowed within 24 hours."

    return True, ""

@router.post('/login', response_model=TokenResponse)
async def login_user(data: LoginRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    normalized_email = data.email.strip().lower()
    result = await db.execute(select(User).filter_by(email=normalized_email))
    user = result.scalar_one_or_none()
    if user is None:
        print(f"DEBUG LOGIN: User not found for email: '{normalized_email}'")
        raise HTTPException(status_code=401, detail='Invalid email or password')
    
    if not verify_password(data.password, user.password):
        print(f"DEBUG LOGIN: Password verification failed for email: '{normalized_email}'")
        raise HTTPException(status_code=401, detail='Invalid email or password')

    access_token = create_access_token({'id': str(user.id), 'role': user.role})
    refresh_token = generate_refresh_token()
    
    # Store refresh session
    client_ip = request.client.host if request.client else "unknown"
    session = UserSession(
        user_id=user.id,
        refresh_token_hash=hash_refresh_token(refresh_token),
        ip_address=client_ip,
        device_info=request.headers.get("User-Agent"),
        expires_at=datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(session)
    await db.commit()
    
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=False, 
        samesite="lax",
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    )
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=False, 
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    return {'access_token': access_token, 'token_type': 'bearer'}

@router.post('/forgot-password', response_model=dict)
async def forgot_password(
    data: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    normalized_email = data.email.strip().lower()
    result = await db.execute(select(User).filter_by(email=normalized_email))
    user = result.scalar_one_or_none()
    
    if not user:
        return {'status': 'success', 'message': 'If the email exists, a reset link has been sent.'}
        
    from datetime import timedelta
    token = create_access_token(
        {'id': str(user.id), 'action': 'reset_password'},
        expires_delta=timedelta(minutes=15)
    )
    
    reset_link = f"http://localhost:3000/login/reset-password?token={token}"
    from ..email import send_password_reset_email_task
    send_password_reset_email_task.delay(user.name, user.email, reset_link)
    
    return {
        'status': 'success',
        'message': 'Password reset link has been dispatched.',
        'dev_link': reset_link
    }

@router.post('/otp/send', response_model=dict)
async def send_otp(
    data: OTPSendRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    identifier = data.identifier.strip()
    channel = data.channel.strip().lower()
    client_ip = request.client.host if request.client else "unknown"

    if channel not in ['email', 'sms', 'whatsapp']:
        raise HTTPException(status_code=400, detail="Invalid delivery channel")

    allowed, limit_message = await check_otp_rate_limit(identifier, db)
    if not allowed:
        audit = PasswordRecoveryAuditLog(
            identifier=identifier,
            ip_address=client_ip,
            action='otp_send',
            channel=channel,
            status='failure',
            details=limit_message
        )
        db.add(audit)
        await db.commit()
        raise HTTPException(status_code=429, detail=limit_message)

    user_res = await db.execute(select(User).where(func.lower(User.email) == identifier.lower()))
    user = user_res.scalar_one_or_none()

    if not user:
        try:
            phone_res = await db.execute(
                select(User).where(User.profile['phone'].astext == identifier)
            )
            user = phone_res.scalar_one_or_none()
        except Exception:
            pass

    otp_code = "".join(random.choices("0123456789", k=6))
    otp_hash = hash_password(otp_code)

    now = datetime.now(timezone.utc)
    expires = now + timedelta(minutes=5)

    if user:
        verification = OTPVerification(
            user_id=user.id,
            identifier=identifier,
            otp_hash=otp_hash,
            channel=channel,
            created_at=now,
            expires_at=expires,
            failed_attempts=0,
            is_verified=False
        )
        db.add(verification)

        audit = PasswordRecoveryAuditLog(
            user_id=user.id,
            identifier=identifier,
            ip_address=client_ip,
            action='otp_send',
            channel=channel,
            status='success',
            details=f"OTP generated and queued for delivery via {channel}"
        )
        db.add(audit)
        await db.commit()

        if channel == 'email':
            from ..email import send_password_reset_email_task
            send_password_reset_email_task.delay(user.name, user.email, f"Code: {otp_code}")
        elif channel == 'sms':
            print(f"[SMS OTP] Sending OTP code {otp_code} to phone {identifier}")
        elif channel == 'whatsapp':
            print(f"[WhatsApp OTP] Sending OTP code {otp_code} to phone {identifier}")

        return {
            'status': 'success',
            'message': 'If an account exists, an OTP has been sent.',
            'dev_otp': otp_code
        }
    else:
        dummy_verification = OTPVerification(
            user_id=None,
            identifier=identifier,
            otp_hash=otp_hash,
            channel=channel,
            created_at=now,
            expires_at=expires,
            failed_attempts=0,
            is_verified=False
        )
        db.add(dummy_verification)

        audit = PasswordRecoveryAuditLog(
            user_id=None,
            identifier=identifier,
            ip_address=client_ip,
            action='otp_send',
            channel=channel,
            status='success',
            details=f"Mock OTP generated for non-existent identifier"
        )
        db.add(audit)
        await db.commit()

        import time
        time.sleep(0.1)

        return {
            'status': 'success',
            'message': 'If an account exists, an OTP has been sent.',
            'dev_otp': otp_code
        }

@router.post('/otp/verify', response_model=dict)
async def verify_otp(
    data: OTPVerifyRequest,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    identifier = data.identifier.strip()
    otp_code = data.otp_code.strip()
    client_ip = request.client.host if request.client else "unknown"

    result = await db.execute(
        select(OTPVerification)
        .where(
            and_(
                OTPVerification.identifier == identifier,
                OTPVerification.is_verified == False
            )
        )
        .order_by(desc(OTPVerification.created_at))
    )
    verification = result.scalars().first()

    now = datetime.now(timezone.utc)

    if not verification:
        audit = PasswordRecoveryAuditLog(
            identifier=identifier,
            ip_address=client_ip,
            action='otp_verify',
            status='failure',
            details="No active OTP verification session found"
        )
        db.add(audit)
        await db.commit()
        raise HTTPException(status_code=400, detail="Invalid or expired verification session")

    if verification.expires_at < now:
        audit = PasswordRecoveryAuditLog(
            user_id=verification.user_id,
            identifier=identifier,
            ip_address=client_ip,
            action='otp_verify',
            channel=verification.channel,
            status='failure',
            details="OTP code expired"
        )
        db.add(audit)
        await db.commit()
        raise HTTPException(status_code=400, detail="Verification code has expired. Please request a new one.")

    if verification.failed_attempts >= 5:
        audit = PasswordRecoveryAuditLog(
            user_id=verification.user_id,
            identifier=identifier,
            ip_address=client_ip,
            action='otp_verify',
            channel=verification.channel,
            status='failure',
            details="Maximum verification attempts exceeded"
        )
        db.add(audit)
        await db.commit()
        raise HTTPException(status_code=400, detail="This code has been invalidated due to too many failed attempts. Please request a new code.")

    is_valid = verify_password(otp_code, verification.otp_hash)

    if is_valid:
        verification.is_verified = True
        db.add(verification)

        audit = PasswordRecoveryAuditLog(
            user_id=verification.user_id,
            identifier=identifier,
            ip_address=client_ip,
            action='otp_verify',
            channel=verification.channel,
            status='success',
            details="OTP successfully verified"
        )
        db.add(audit)
        await db.commit()

        user_id_str = str(verification.user_id) if verification.user_id else ""
        reset_token = create_access_token(
            {'id': user_id_str, 'action': 'reset_password_otp', 'identifier': identifier},
            expires_delta=timedelta(minutes=10)
        )

        return {
            'status': 'success',
            'token': reset_token,
            'message': 'Verification successful.'
        }
    else:
        verification.failed_attempts += 1
        db.add(verification)

        audit = PasswordRecoveryAuditLog(
            user_id=verification.user_id,
            identifier=identifier,
            ip_address=client_ip,
            action='otp_verify',
            channel=verification.channel,
            status='failure',
            details=f"Incorrect code entry. Attempt {verification.failed_attempts}/5"
        )
        db.add(audit)
        await db.commit()

        remaining = max(0, 5 - verification.failed_attempts)
        if remaining == 0:
            raise HTTPException(status_code=400, detail="This code has been invalidated due to too many failed attempts. Please request a new code.")
        else:
            raise HTTPException(status_code=400, detail=f"Invalid verification code. {remaining} attempts remaining.")

@router.post('/reset-password', response_model=dict)
async def reset_password(
    data: ResetPasswordRequest,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    client_ip = request.client.host if request.client else "unknown"

    payload = decode_access_token(data.token)
    if not payload or payload.get('action') not in ['reset_password', 'reset_password_otp']:
        raise HTTPException(status_code=400, detail='Invalid or expired password reset token')

    user_id = payload.get('id')
    identifier = payload.get('identifier', 'unknown')

    if not user_id:
        audit = PasswordRecoveryAuditLog(
            user_id=None,
            identifier=identifier,
            ip_address=client_ip,
            action='password_reset',
            status='success',
            details="Mock password reset completed for privacy"
        )
        db.add(audit)
        await db.commit()
        import time
        time.sleep(0.05)
        return {'status': 'success', 'message': 'Password has been reset successfully.'}

    result = await db.execute(select(User).filter_by(id=UUID(user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail='User not found')

    user.password = hash_password(data.new_password)
    db.add(user)

    audit = PasswordRecoveryAuditLog(
        user_id=user.id,
        identifier=user.email,
        ip_address=client_ip,
        action='password_reset',
        status='success',
        details="Password successfully changed using reset token"
    )
    db.add(audit)
    await db.commit()

    return {'status': 'success', 'message': 'Password has been reset successfully.'}


class RecoverDetailsRequest(BaseModel):
    token: str

@router.post('/recover-details', response_model=dict)
async def recover_details(
    data: RecoverDetailsRequest,
    db: AsyncSession = Depends(get_db)
):
    payload = decode_access_token(data.token)
    if not payload or payload.get('action') not in ['reset_password', 'reset_password_otp']:
        raise HTTPException(status_code=400, detail='Invalid or expired verification token')

    identifier = payload.get('identifier')
    if not identifier:
        raise HTTPException(status_code=400, detail='Missing verification details')

    # Look up user by email or phone
    user_res = await db.execute(select(User).where(func.lower(User.email) == identifier.lower()))
    user = user_res.scalar_one_or_none()

    if not user:
        try:
            phone_res = await db.execute(
                select(User).where(User.profile['phone'].astext == identifier)
            )
            user = phone_res.scalar_one_or_none()
        except Exception:
            pass

    if not user:
        raise HTTPException(status_code=404, detail='Account details not found')

    return {
        'status': 'success',
        'email': user.email,
        'name': user.name,
        'role': user.role
    }


@router.get('/users/{user_id}', response_model=UserResponse)
async def get_user_by_id(
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User).filter_by(id=user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail='User not found')

    # Trigger profile viewed notification for applicant when viewed by a recruiter
    if current_user.role == 'recruiter' and user.role == 'applicant' and current_user.id != user.id:
        profile = current_user.profile or {}
        company_name = profile.get('companyName') or profile.get('company_name') or "a recruiter"
        
        # Check to avoid spamming the same notification multiple times in an hour
        one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)
        existing_notif_query = await db.execute(
            select(Notification).where(
                Notification.user_id == user.id,
                Notification.type == 'system',
                Notification.title == 'Profile Viewed',
                Notification.created_at >= one_hour_ago
            )
        )
        existing_notif = existing_notif_query.scalars().first()

        if not existing_notif:
            notif = Notification(
                user_id=user.id,
                title="Profile Viewed",
                message=f"Your profile was viewed by a recruiter from {company_name}.",
                type="system"
            )
            db.add(notif)
            await db.commit()
            await db.refresh(notif)
            try:
                from .notifications import broadcast_new_notification
                await broadcast_new_notification(str(user.id), notif)
            except Exception as e:
                print(f"[WS NOTIFICATION] Error broadcasting profile view: {e}")

    return user


@router.post('/refresh', response_model=TokenResponse)
async def refresh_token(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh token missing")
        
    hashed = hash_refresh_token(refresh_token)
    res = await db.execute(select(UserSession).where(UserSession.refresh_token_hash == hashed))
    session = res.scalar_one_or_none()
    
    if not session:
        response.delete_cookie("refresh_token")
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")
        
    # Check for replay attack / token reuse
    if session.is_revoked:
        # Revoke ALL sessions of this user immediately to protect their account
        print(f"[SECURITY_VIOLATION] [TOKEN_REPLAY_ATTACK] Revoked refresh token presented for user {session.user_id}! Revoking all sessions to prevent hijacking.")
        from sqlalchemy import update
        await db.execute(
            update(UserSession).where(UserSession.user_id == session.user_id).values(is_revoked=True)
        )
        await db.commit()
        response.delete_cookie("refresh_token")
        raise HTTPException(status_code=401, detail="Replay attack detected. Session invalidated.")

    if session.expires_at < datetime.now(timezone.utc):
        response.delete_cookie("refresh_token")
        raise HTTPException(status_code=401, detail="Expired refresh token")
        
    res_user = await db.execute(select(User).where(User.id == session.user_id))
    user = res_user.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
        
    # Rotate refresh token
    new_refresh_token = generate_refresh_token()
    session.refresh_token_hash = hash_refresh_token(new_refresh_token)
    session.expires_at = datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    session.last_active = datetime.now(timezone.utc)
    db.add(session)
    await db.commit()
    
    response.set_cookie(
        key="refresh_token",
        value=new_refresh_token,
        httponly=True,
        secure=False, 
        samesite="lax",
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    )
    
    access_token = create_access_token({'id': str(user.id), 'role': user.role})
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=False, 
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    return {'access_token': access_token, 'token_type': 'bearer'}

@router.post('/logout')
async def logout(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    refresh_token = request.cookies.get("refresh_token")
    if refresh_token:
        hashed = hash_refresh_token(refresh_token)
        res = await db.execute(select(UserSession).where(UserSession.refresh_token_hash == hashed))
        session = res.scalar_one_or_none()
        if session:
            session.is_revoked = True
            db.add(session)
            await db.commit()
    
    response.delete_cookie("refresh_token")
    response.delete_cookie("access_token")
    return {"message": "Successfully logged out"}

@router.post('/logout-all')
async def logout_all(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(UserSession).where(UserSession.user_id == current_user.id))
    sessions = res.scalars().all()
    for s in sessions:
        s.is_revoked = True
        db.add(s)
    await db.commit()
    return {"message": "All sessions revoked"}
