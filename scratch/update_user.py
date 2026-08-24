import asyncio
import asyncpg
import json

async def main():
    try:
        conn = await asyncpg.connect('postgresql://postgres:password@localhost:5432/talentbridge')
        
        row = await conn.fetchrow("SELECT id, profile FROM users WHERE email = 'shahhitarth35@gmail.com'")
        if row:
            user_id = row['id']
            profile_data = json.loads(row['profile']) if row['profile'] and isinstance(row['profile'], str) else row['profile']
            print('Current Profile:', json.dumps(profile_data, indent=2) if profile_data else 'None')
            
            if not profile_data:
                profile_data = {}
                
            profile_data['plan'] = 'premium'
            profile_data['is_premium'] = True
            
            # Update the database
            await conn.execute("UPDATE users SET profile = $1 WHERE id = $2", json.dumps(profile_data), user_id)
            print('Successfully updated profile to premium.')
        else:
            print('User not found in DB.')
        
        await conn.close()
    except Exception as e:
        print('Error:', e)

if __name__ == '__main__':
    asyncio.run(main())
