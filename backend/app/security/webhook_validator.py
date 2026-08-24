import hmac
import hashlib
from app.security.secrets_manager import SecretsManager

class WebhookValidator:
    """
    Validates incoming webhook signatures (e.g. Stripe, external ATS integrations)
    to ensure the payload hasn't been tampered with.
    """
    
    @classmethod
    def verify_signature(cls, payload: bytes, signature_header: str, secret_key: str = "WEBHOOK_SECRET") -> bool:
        """
        Verifies a standard HMAC SHA-256 signature.
        """
        secret = SecretsManager.get_secret(secret_key, "")
        if not secret or not signature_header:
            return False
            
        expected_signature = hmac.new(
            secret.encode('utf-8'),
            payload,
            hashlib.sha256
        ).hexdigest()
        
        return hmac.compare_digest(expected_signature, signature_header)
