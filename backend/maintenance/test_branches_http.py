import asyncio
import httpx
import sys
import os

# We need to generate a token for user ID: 9398b00c-bddb-49d5-b325-ed5d7ec74a30
# Let's find how tokens are generated in backend
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend")))

from app.auth import create_access_token

token = create_access_token(data={"id": "9398b00c-bddb-49d5-b325-ed5d7ec74a30"})

async def run_request():
    headers = {
        "Authorization": f"Bearer {token}",
        "X-Organization-ID": "867181b7-f66b-482e-928a-f134f98ee02f"
    }
    
    async with httpx.AsyncClient() as client:
        # 1. Test GET /branches
        url = "http://localhost:4001/api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/branches"
        print(f"Requesting GET {url}...")
        try:
            res = await client.get(url, headers=headers)
            print("Status:", res.status_code)
            print("Response:", res.text)
        except Exception as e:
            print("HTTP Request failed:", e)

        # 2. Test GET /wallets
        url = "http://localhost:4001/api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/wallets"
        print(f"\nRequesting GET {url}...")
        try:
            res = await client.get(url, headers=headers)
            print("Status:", res.status_code)
            print("Response:", res.text)
        except Exception as e:
            print("HTTP Request failed:", e)

        # 3. Test GET /wallet-settings
        url = "http://localhost:4001/api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/wallet-settings"
        print(f"\nRequesting GET {url}...")
        try:
            res = await client.get(url, headers=headers)
            print("Status:", res.status_code)
            print("Response:", res.text)
        except Exception as e:
            print("HTTP Request failed:", e)

if __name__ == '__main__':
    asyncio.run(run_request())
