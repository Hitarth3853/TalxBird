from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from app.database import get_db
from app.security.secrets_manager import SecretsManager
from app.security.policy_registry import SecurityPolicyRegistry

router = APIRouter(prefix="/security", tags=["security"])

@router.get("/health")
async def security_health_check(db: AsyncSession = Depends(get_db)):
    """
    Production Security Operations: Health Check endpoint for SIEM/Datadog monitoring.
    Verifies that the database is reachable, secrets are loaded, and policies are active.
    """
    status = {
        "database_connected": False,
        "secrets_loaded": False,
        "policies_active": False,
        "environment": SecretsManager.get_secret("ENVIRONMENT", "development")
    }
    
    # 1. Test Database
    try:
        await db.execute(text("SELECT 1"))
        status["database_connected"] = True
    except Exception:
        pass
        
    # 2. Test SecretsManager
    jwt_secret = SecretsManager.get_secret("JWT_SECRET")
    if jwt_secret and jwt_secret != "replace_with_secret":
        status["secrets_loaded"] = True
        
    # 3. Test Policy Registry
    if SecurityPolicyRegistry.get("auth.max_failed_logins") is not None:
        status["policies_active"] = True
        
    # Overall Status
    if all(status.values()):
        return {"status": "healthy", "details": status}
    else:
        raise HTTPException(status_code=503, detail={"status": "unhealthy", "details": status})
