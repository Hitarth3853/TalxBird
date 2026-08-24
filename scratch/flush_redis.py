import asyncio
import redis.asyncio as aioredis

async def clear():
    r = aioredis.from_url('redis://localhost:6379/0')
    await r.flushdb()
    print('Redis flushed')

asyncio.run(clear())
