import asyncio
from backend.app.database import engine
from backend.app.models import Base

async def main():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        print('Schema created successfully')

if __name__ == '__main__':
    asyncio.run(main())
