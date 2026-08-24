import sys
import os
import uuid

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend")))

from fastapi.testclient import TestClient
from app.main import app
from app.auth import create_access_token

client = TestClient(app)

# Generate token for the owner user
token = create_access_token(data={"id": "9398b00c-bddb-49d5-b325-ed5d7ec74a30"})

headers = {
    "Authorization": f"Bearer {token}",
    "X-Organization-ID": "867181b7-f66b-482e-928a-f134f98ee02f"
}

print("1. Simulating GET /api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/branches")
res1 = client.get("/api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/branches", headers=headers)
print("Status:", res1.status_code)
print("Response:", res1.text)

print("\n2. Simulating GET /api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/wallets")
res2 = client.get("/api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/wallets", headers=headers)
print("Status:", res2.status_code)
print("Response:", res2.text)

print("\n3. Simulating GET /api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/wallet-settings")
res3 = client.get("/api/v1/organization-management/867181b7-f66b-482e-928a-f134f98ee02f/wallet-settings", headers=headers)
print("Status:", res3.status_code)
print("Response:", res3.text)
