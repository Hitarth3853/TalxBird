import asyncio
import os
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine
from dotenv import load_dotenv

load_dotenv('backend/.env')

DATABASE_URL = os.getenv('DATABASE_URL')
if DATABASE_URL and DATABASE_URL.startswith('postgresql://'):
    DATABASE_URL = DATABASE_URL.replace('postgresql://', 'postgresql+asyncpg://', 1)

async def main():
    if not DATABASE_URL:
        print("DATABASE_URL not found.")
        return
        
    engine = create_async_engine(DATABASE_URL)
    async with engine.begin() as conn:
        print("Adding target_requirements column to projects table...")
        await conn.execute(text("ALTER TABLE projects ADD COLUMN IF NOT EXISTS target_requirements JSONB"))
        print("Column added successfully!")
    await engine.dispose()

if __name__ == '__main__':
    asyncio.run(main())
