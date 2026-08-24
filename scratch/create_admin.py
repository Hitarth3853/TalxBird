import asyncio
import uuid
import sys
import os

# Add backend to path so imports work
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
from app.auth import hash_password

DATABASE_URL = 'postgresql+asyncpg://postgres:password@localhost:5432/talentbridge'
engine = create_async_engine(DATABASE_URL)
AsyncSessionLocal = sessionmaker(bind=engine, class_=AsyncSession)

async def seed_admin():
    async with AsyncSessionLocal() as session:
        admin_id = str(uuid.uuid4())
        hashed_pw = hash_password("123456")
        
        # Insert the admin user
        query = text("""
            INSERT INTO users (id, name, email, password, role, verification_status) 
            VALUES (:id, :name, :email, :password, :role, :verification_status)
        """)
        
        await session.execute(query, {
            "id": admin_id,
            "name": "Admin",
            "email": "shahhetal3853@gmail.com",
            "password": hashed_pw,
            "role": "admin",
            "verification_status": "VERIFIED"
        })
        
        await session.commit()
        print("Admin user created successfully! Email: shahhetal3853@gmail.com | Password: 123456")

if __name__ == "__main__":
    asyncio.run(seed_admin())
