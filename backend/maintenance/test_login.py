import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
import sys
import os

from dotenv import load_dotenv
load_dotenv()
from app.models import User
from app.auth import verify_password
from app.database import engine

async def debug_login():
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as db:
        res = await db.execute(select(User).limit(5))
        users = res.scalars().all()
        for user in users:
            print(f"ID: {user.id}")
            print(f"Name: {user.name}")
            print(f"Email: {user.email}")
            print(f"Password hash: {user.password}")
            # Try to verify an arbitrary password just to see if bcrypt raises an error
            try:
                valid = verify_password("Password123!", user.password)
                print(f"Can verify? {valid}")
            except Exception as e:
                print(f"Error verifying: {e}")
            print("---")

if __name__ == '__main__':
    asyncio.run(debug_login())
