import os
import re

filepath = r"c:\Users\hitarth\OneDrive\Desktop\hitarth\backend\app\main.py"
with open(filepath, "r", encoding="utf-8") as f:
    content = f.read()

# Add imports if not present
if "from app.routes import security, privacy" not in content:
    content = content.replace(
        "from app.routes import auth, organizations, organization_management, advertisements", 
        "from app.routes import auth, organizations, organization_management, advertisements, security, privacy"
    )

# Add routers if not present
if "app.include_router(security.router" not in content:
    content = content.replace(
        'app.include_router(advertisements.router, prefix="/api/v1")',
        'app.include_router(advertisements.router, prefix="/api/v1")\napp.include_router(security.router, prefix="/api/v1")\napp.include_router(privacy.router, prefix="/api/v1")'
    )

with open(filepath, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated main.py")
