import asyncio
import httpx
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend")))

from app.auth import create_access_token

token = create_access_token(data={"id": "9398b00c-bddb-49d5-b325-ed5d7ec74a30"})

async def test_create():
    headers = {
        "Authorization": f"Bearer {token}",
        "X-Organization-ID": "867181b7-f66b-482e-928a-f134f98ee02f",
        "Content-Type": "application/json"
    }
    
    async with httpx.AsyncClient() as client:
        url = "http://localhost:4001/api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/branches"
        payload = {
            "name": "Delhi Branch",
            "location": "Delhi",
            "timezone": "IST"
        }
        
        print(f"Sending POST to {url}...")
        try:
            res = await client.post(url, headers=headers, json=payload)
            print("Status:", res.status_code)
            print("Response:", res.text)
        except Exception as e:
            print("HTTP Request failed:", e)

if __name__ == '__main__':
    asyncio.run(test_create())
