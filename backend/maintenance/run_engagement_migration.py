import asyncio
from sqlalchemy import text
from app.database import AsyncSessionLocal, engine
from app.models import Base

async def run_migration():
    async with engine.begin() as conn:
        # Create new table if not exists
        await conn.run_sync(Base.metadata.create_all)
        print("Ensured job_activity_events exists.")
        
        # Add columns to jobs if they don't exist
        try:
            await conn.execute(text("ALTER TABLE jobs ADD COLUMN engagement_state TEXT NOT NULL DEFAULT 'Actively Hiring';"))
            print("Added engagement_state to jobs.")
        except Exception as e:
            print(f"engagement_state might already exist: {e}")

        try:
            await conn.execute(text("ALTER TABLE jobs ADD COLUMN last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();"))
            print("Added last_activity_at to jobs.")
        except Exception as e:
            print(f"last_activity_at might already exist: {e}")

if __name__ == "__main__":
    asyncio.run(run_migration())
