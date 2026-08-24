import asyncio, sys
sys.path.insert(0, '.')

async def delete_user():
    from app.database import AsyncSessionLocal
    from app.models import User, Company
    from sqlalchemy import select

    async with AsyncSessionLocal() as db:
        # Delete shahhemal500 so they can register fresh from browser
        result = await db.execute(select(User).filter_by(email='shahhemal500@gmail.com'))
        u = result.scalar_one_or_none()
        if u:
            await db.delete(u)
            await db.commit()
            print('Deleted test account - user can now register fresh from browser')
        else:
            print('No account found to delete - all clear')

asyncio.run(delete_user())
