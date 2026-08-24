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
        print("Adding supporting_links column to project_interests table...")
        await conn.execute(text("ALTER TABLE project_interests ADD COLUMN IF NOT EXISTS supporting_links JSONB"))
        print("Column added successfully!")
    await engine.dispose()

if __name__ == '__main__':
    asyncio.run(main())
