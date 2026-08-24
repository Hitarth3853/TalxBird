import os
import re

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\routes\auth.py"

with open(filepath, "r", encoding="utf-8") as f:
    content = f.read()

new_register = """@router.post('/register', response_model=TokenResponse, status_code=201)
async def register_user(data: UserCreate, background_tasks: BackgroundTasks, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    from datetime import datetime
    if data.role == Role.admin:
        raise HTTPException(status_code=403, detail='Registration of admin accounts is restricted')
    existing = await db.execute(select(User).filter_by(email=data.email))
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
            email_domain = extract_email_domain(data.email)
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
            pass # No org creation needed

    user = User(
        name=data.name,
        email=data.email,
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
            business_email=data.profile.get('businessEmail', data.email),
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
                    created_at=datetime.utcnow()
                )
                db.add(notif)
            await db.commit()

    send_welcome_email_task.delay(user.name, user.email)

    access_token = create_access_token({'id': str(user.id), 'role': user.role})
    refresh_token = generate_refresh_token()"""

# Find the start of the register_user function
start_pattern = r"@router\.post\('/register', response_model=TokenResponse, status_code=201\)\s*async def register_user\(.*?\):"
start_match = re.search(start_pattern, content)

if not start_match:
    print("Could not find register_user function")
    exit(1)

start_idx = start_match.start()

# Find the end of the register_user function (where the next route starts or it ends)
end_pattern = r"\n@router\.get\('/me', response_model=UserResponse\)"
end_match = re.search(end_pattern, content[start_idx:])

if not end_match:
    print("Could not find end of register_user function")
    exit(1)

end_idx = start_idx + end_match.start()

# Also need to grab the session logic which is at the end of register_user
session_logic = """
    # Store refresh session
    client_ip = request.client.host if request.client else "unknown"
    session = UserSession(
        user_id=user.id,
        refresh_token_hash=hash_refresh_token(refresh_token),
        ip_address=client_ip,
        device_info=request.headers.get("User-Agent"),
        expires_at=datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    )
    db.add(session)
    await db.commit()
    
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=True, 
        samesite="strict",
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    )
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=True, 
        samesite="strict",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    return {'access_token': access_token, 'token_type': 'bearer'}
"""

new_register_full = new_register + session_logic

new_content = content[:start_idx] + new_register_full + content[end_idx:]

with open(filepath, "w", encoding="utf-8") as f:
    f.write(new_content)

print("Successfully refactored register_user")
