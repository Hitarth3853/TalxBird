import asyncio
from backend.app.database import engine
from backend.app.auth import hash_password
from sqlalchemy import text

async def main():
    email = 'shahhitarth22@gmail.com'
    pwd = 'password123'
    hashed = hash_password(pwd)
    
    async with engine.begin() as conn:
        await conn.execute(
            text("UPDATE users SET password = :pwd WHERE email = :email"),
            {"pwd": hashed, "email": email}
        )
        print(f"Password for {email} reset to {pwd} successfully!")

if __name__ == '__main__':
    asyncio.run(main())
