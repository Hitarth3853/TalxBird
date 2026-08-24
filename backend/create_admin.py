import asyncio
import sys
import os
import uuid
from pathlib import Path
from dotenv import load_dotenv

# Load env before importing app modules
load_dotenv(Path(__file__).parent / '.env')

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

sys.path.append(os.getcwd())
try:
    from app.database import engine
    from app.models import User
    from app.auth import hash_password
except ImportError as e:
    print('Import error:', e)
    sys.exit(1)

async def create_admin():
    async with AsyncSession(engine) as session:
        target_email = 'shahhitarth75@gmail.com'
        target_password = '07013853'
        
        result = await session.execute(select(User).where(User.email == target_email))
        existing_user = result.scalar_one_or_none()
        
        if existing_user:
            # Update password and role if user exists
            existing_user.password = hash_password(target_password)
            existing_user.role = 'admin'
            session.add(existing_user)
            await session.commit()
            print(f'Admin updated: {target_email} / {target_password}')
        else:
            try:
                hashed = hash_password(target_password)
                user = User(
                    id=uuid.uuid4(),
                    name='Hitarth Shah',
                    email=target_email,
                    password=hashed,
                    role='admin',
                    verification_status='VERIFIED',
                    profile={'status': 'active'}
                )
                session.add(user)
                await session.commit()
                print(f'Admin created: {target_email} / {target_password}')
            except Exception as e:
                print('Failed to create admin. Check constraints:', e)

asyncio.run(create_admin())
