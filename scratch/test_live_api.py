import requests
import sys
import os

# Add backend app directory to python path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))

from app.auth import create_access_token

# Generate a valid token for Zarna Shah (70bc317c-43ce-40f4-83a6-40dd3d2d8a1d)
token = create_access_token({"id": "70bc317c-43ce-40f4-83a6-40dd3d2d8a1d"})
headers = {"Authorization": f"Bearer {token}"}

print("1. Querying live GET /api/v1/agent-lifecycle/profile/career-dna...")
res = requests.get("http://localhost:4001/api/v1/agent-lifecycle/profile/career-dna", headers=headers)
print(f"Status: {res.status_code}")
print(f"Body: {res.text[:200]}...")

print("\n2. Querying live GET /api/v1/agent-lifecycle/pending-approvals...")
res = requests.get("http://localhost:4001/api/v1/agent-lifecycle/pending-approvals?agent_type=ApplicantCareerAgent", headers=headers)
print(f"Status: {res.status_code}")
print(f"Body: {res.text[:200]}...")

print("\n3. Querying live GET /api/applications/applicant/70bc317c-43ce-40f4-83a6-40dd3d2d8a1d...")
res = requests.get("http://localhost:4001/api/applications/applicant/70bc317c-43ce-40f4-83a6-40dd3d2d8a1d", headers=headers)
print(f"Status: {res.status_code}")
print(f"Body: {res.text[:200]}...")
