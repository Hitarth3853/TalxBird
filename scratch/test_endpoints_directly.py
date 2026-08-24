import sys
import os

# Add backend app directory to python path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))

from fastapi.testclient import TestClient
from app.main import app
from app.auth import create_access_token

client = TestClient(app)

# Generate a valid token for Zarna Shah (70bc317c-43ce-40f4-83a6-40dd3d2d8a1d)
token = create_access_token({"id": "70bc317c-43ce-40f4-83a6-40dd3d2d8a1d"})
headers = {"Authorization": f"Bearer {token}"}

import traceback

import traceback

with open("scratch/test_error.txt", "w") as f_err:
    f_err.write("1. Testing GET /api/v1/agent-lifecycle/profile/career-dna...\n")
    try:
        client1 = TestClient(app)
        response = client1.get("/api/v1/agent-lifecycle/profile/career-dna", headers=headers)
        f_err.write(f"Status: {response.status_code}\n")
        f_err.write(f"Response: {response.text}\n")
    except Exception as e:
        f_err.write("Failed with exception:\n")
        f_err.write(traceback.format_exc() + "\n")

    f_err.write("\n2. Testing GET /api/v1/agent-lifecycle/pending-approvals...\n")
    try:
        client2 = TestClient(app)
        response = client2.get("/api/v1/agent-lifecycle/pending-approvals?agent_type=ApplicantCareerAgent", headers=headers)
        f_err.write(f"Status: {response.status_code}\n")
        f_err.write(f"Response: {response.text}\n")
    except Exception as e:
        f_err.write("Failed with exception:\n")
        f_err.write(traceback.format_exc() + "\n")

    f_err.write("\n3. Testing GET /api/applications/applicant/70bc317c-43ce-40f4-83a6-40dd3d2d8a1d...\n")
    try:
        client3 = TestClient(app)
        response = client3.get("/api/applications/applicant/70bc317c-43ce-40f4-83a6-40dd3d2d8a1d", headers=headers)
        f_err.write(f"Status: {response.status_code}\n")
        f_err.write(f"Response: {response.text}\n")
    except Exception as e:
        f_err.write("Failed with exception:\n")
        f_err.write(traceback.format_exc() + "\n")


