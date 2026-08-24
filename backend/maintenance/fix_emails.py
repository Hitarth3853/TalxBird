import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from dotenv import load_dotenv
load_dotenv()
from app.database import engine

async def fix():
    async with engine.begin() as conn:
        await conn.execute(text("UPDATE users SET email = LOWER(TRIM(email))"))

if __name__ == '__main__':
    from dotenv import load_dotenv
    load_dotenv()
    asyncio.run(fix())
