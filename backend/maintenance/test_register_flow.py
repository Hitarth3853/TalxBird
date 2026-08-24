import asyncio, sys, traceback
sys.path.insert(0, '.')

async def test():
    try:
        from app.database import AsyncSessionLocal
        from app.models import User, Company, UserSession
        from app.auth import hash_password, create_access_token, generate_refresh_token, hash_refresh_token, REFRESH_TOKEN_EXPIRE_DAYS
        from app.email import send_welcome_email_task
        from sqlalchemy import select, or_, func
        from uuid import uuid4
        from datetime import datetime, timedelta
        
        profile = {
            'companyName': 'TestCo2',
            'companyPhone': '1234567890',
            'companyEmail': 'test@testco2.com',
            'companySize': '1-10',
            'industry': 'Tech',
            'location': 'Remote',
            'website': 'https://testco2.com',
            'about': 'Test',
            'registrationNumber': 'N/A',
            'foundedYear': '',
            'linkedIn': ''
        }
        
        async with AsyncSessionLocal() as db:
            email = 'testrec_debug@example.com'
            existing = await db.execute(select(User).filter_by(email=email))
            if existing.scalar_one_or_none():
                print('Already exists')
                return
                
            company_name = profile.get('companyName')
            website = profile.get('website', '')
            
            # Extract domain
            email_domain = ''
            domain = email_domain
            if not domain and website:
                clean_web = website.replace('https://','').replace('http://','').replace('www.','')
                domain = clean_web.split('/')[0].strip().lower()
            if not domain:
                domain = company_name.lower().replace(' ', '') + '.com'
            
            print('Domain:', domain)
            
            existing_company_res = await db.execute(
                select(Company).where(
                    or_(
                        func.lower(Company.name) == company_name.lower(),
                        func.lower(Company.domain) == domain.lower()
                    )
                )
            )
            existing_company = existing_company_res.scalar_one_or_none()
            
            company_id = None
            if existing_company:
                company_id = existing_company.id
                print('Existing company found:', company_id)
            else:
                new_comp = Company(
                    id=uuid4(),
                    name=company_name,
                    domain=domain,
                    description=profile.get('about'),
                    industry=profile.get('industry'),
                    location=profile.get('location'),
                    website=website,
                    company_type=profile.get('company_type', 'Startup'),
                    team_size=profile.get('companySize', '1-10'),
                    founders=profile.get('founders', ''),
                    verification_status='COMMUNITY',
                    trust_score=50,
                    created_at=datetime.utcnow()
                )
                db.add(new_comp)
                await db.commit()
                await db.refresh(new_comp)
                company_id = new_comp.id
                print('Company created:', company_id)
            
            user = User(
                name='Test Rec',
                email=email,
                password=hash_password('password123'),
                role='recruiter',
                profile=profile,
                company_id=company_id
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
            print('User created OK:', user.id)
            
            # Test email task
            try:
                send_welcome_email_task.delay(user.name, user.email)
                print('Email task queued OK')
            except Exception as e:
                print('Email task error:', e)
            
            # Test access token
            access_token = create_access_token({'id': str(user.id), 'role': user.role})
            print('Access token created OK')
            
            # Test refresh token + session
            refresh_token = generate_refresh_token()
            session = UserSession(
                user_id=user.id,
                refresh_token_hash=hash_refresh_token(refresh_token),
                ip_address='127.0.0.1',
                device_info='test',
                expires_at=datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
            )
            db.add(session)
            await db.commit()
            print('Session stored OK')
            print('FULL FLOW SUCCESS')
            
    except Exception as e:
        traceback.print_exc()

asyncio.run(test())
