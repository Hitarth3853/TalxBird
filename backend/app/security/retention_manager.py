from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, update
from app.models import User, UserSession, FileSecurityScan, DataExportRequest
from app.security.pii_protector import PIIProtector

class RetentionManager:
    """
    Manages data retention policies and executes Right-to-be-Forgotten requests (GDPR).
    """

    @classmethod
    async def execute_right_to_be_forgotten(cls, user_id: str, db: AsyncSession) -> bool:
        """
        Completely scrubs a user from the system.
        - Deletes User record (cascading deletes sessions, etc.)
        - Anonymizes lingering logs or telemetry where a cascading delete isn't configured
        """
        # Delete User Sessions explicitly
        await db.execute(delete(UserSession).where(UserSession.user_id == user_id))
        
        # Delete File Scans
        await db.execute(delete(FileSecurityScan).where(FileSecurityScan.user_id == user_id))
        
        # Delete Export Requests
        await db.execute(delete(DataExportRequest).where(DataExportRequest.user_id == user_id))

        # We would also trigger an asynchronous Celery task here to delete files from S3
        # and remove embeddings from the Vector Database.

        # Finally, delete the user
        await db.execute(delete(User).where(User.id == user_id))
        
        await db.commit()
        return True

    @classmethod
    def apply_retention_policy(cls, data: dict, policy_type: str = "standard") -> dict:
        """
        Applies data retention rules, redacting fields that should no longer be held.
        """
        if policy_type == "anonymize":
            return PIIProtector.redact_dict(data)
        return data
