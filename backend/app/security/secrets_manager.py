import os
import json
import logging
import time
from typing import Optional, Dict, Any

try:
    import boto3
    from botocore.exceptions import ClientError
    BOTO3_AVAILABLE = True
except ImportError:
    BOTO3_AVAILABLE = False

logger = logging.getLogger(__name__)

class SecretsManager:
    """
    Centralized abstraction for credential loading.
    Fetches from AWS Secrets Manager in production, falls back to env for local dev.
    Includes memory caching with a TTL to reduce API calls while supporting rotation.
    """
    
    _CACHE: Dict[str, Dict[str, Any]] = {}
    _TTL_SECONDS = 300  # 5 minutes cache rotation
    
    # Can be configured via SECRETS_PROVIDER=aws or SECRETS_PROVIDER=env
    _PROVIDER = os.getenv("SECRETS_PROVIDER", "env").lower()
    
    _aws_client = None

    @classmethod
    def _get_aws_client(cls):
        if not cls._aws_client and BOTO3_AVAILABLE:
            region = os.getenv("AWS_REGION", "us-east-1")
            try:
                cls._aws_client = boto3.client('secretsmanager', region_name=region)
            except Exception:
                logger.error("Failed to initialize AWS Secrets Manager client.")
        return cls._aws_client

    @classmethod
    def get_secret(cls, key: str, default: Optional[str] = None) -> Optional[str]:
        """
        Retrieves a secret. If running in 'aws' mode, fetches from AWS Secrets Manager.
        Otherwise falls back to os.getenv.
        Supports caching with a 5-minute TTL.
        """
        now = time.time()
        
        # Check cache
        if key in cls._CACHE:
            cached_entry = cls._CACHE[key]
            if now - cached_entry["timestamp"] < cls._TTL_SECONDS:
                return cached_entry["value"]

        # Fetch from provider
        value = None
        if cls._PROVIDER == "aws" and BOTO3_AVAILABLE:
            client = cls._get_aws_client()
            if client:
                try:
                    response = client.get_secret_value(SecretId=key)
                    if 'SecretString' in response:
                        secret_string = response['SecretString']
                        try:
                            parsed = json.loads(secret_string)
                            if isinstance(parsed, dict) and key in parsed:
                                value = parsed[key]
                            else:
                                value = secret_string
                        except json.JSONDecodeError:
                            value = secret_string
                except ClientError as e:
                    # Fail safely, never expose secret name in user-facing logs, just debug
                    logger.debug(f"Could not retrieve secret from AWS: {e.response['Error']['Code']}")
        
        # Fallback to env if value still None
        if value is None:
            value = os.getenv(key, default)

        # Cache the result
        if value is not None:
            cls._CACHE[key] = {"value": value, "timestamp": now}
            
        return value

    @classmethod
    def mask_secret(cls, secret_value: Optional[str]) -> str:
        """
        Masks a credential for safe logging.
        """
        if not secret_value or len(secret_value) < 6:
            return "***"
        return f"{secret_value[:2]}***{secret_value[-2:]}"

    @classmethod
    def clear_cache(cls):
        """Forces a flush of the credential cache."""
        cls._CACHE.clear()
