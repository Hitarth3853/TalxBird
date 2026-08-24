import os
from cryptography.fernet import Fernet
os.environ['ENCRYPTION_KEY'] = Fernet.generate_key().decode()
import time
from unittest import mock
from app.security.secrets_manager import SecretsManager

def test_secrets_manager():
    print("Testing SecretsManager...")

    # Clear cache
    SecretsManager.clear_cache()
    
    # 1. Test Masking
    assert SecretsManager.mask_secret("12345") == "***"
    assert SecretsManager.mask_secret("my-super-secret-key") == "my***ey"
    print("Masking: OK")
    
    # 2. Test Env Fallback
    os.environ["TEST_SECRET"] = "env-secret-value"
    # Ensure provider is env for this part
    original_provider = SecretsManager._PROVIDER
    SecretsManager._PROVIDER = "env"
    
    val = SecretsManager.get_secret("TEST_SECRET")
    assert val == "env-secret-value", f"Got {val}"
    print("Env Fallback: OK")
    
    # 3. Test Caching
    # Even if env is changed, it should return cached value
    os.environ["TEST_SECRET"] = "new-env-secret-value"
    val = SecretsManager.get_secret("TEST_SECRET")
    assert val == "env-secret-value", "Cache failed, read new env"
    print("Caching: OK")
    
    # 4. Test TTL
    # Artificially expire the cache
    SecretsManager._CACHE["TEST_SECRET"]["timestamp"] = time.time() - 400 # 400 seconds ago, TTL is 300
    val = SecretsManager.get_secret("TEST_SECRET")
    assert val == "new-env-secret-value", "TTL rotation failed"
    print("TTL Rotation: OK")
    
    # 5. Test Mock AWS Fetch
    SecretsManager.clear_cache()
    SecretsManager._PROVIDER = "aws"
    
    mock_client = mock.MagicMock()
    mock_client.get_secret_value.return_value = {"SecretString": "aws-secret-value"}
    
    with mock.patch.object(SecretsManager, '_get_aws_client', return_value=mock_client):
        val = SecretsManager.get_secret("MOCK_AWS_SECRET")
        assert val == "aws-secret-value", "AWS fetch failed"
        
        # Test JSON extraction
        mock_client.get_secret_value.return_value = {"SecretString": '{"JSON_KEY": "json-secret-value"}'}
        val = SecretsManager.get_secret("JSON_KEY")
        assert val == "json-secret-value", "AWS JSON parsing failed"
    print("AWS Secrets Manager Integration: OK")
    
    SecretsManager._PROVIDER = original_provider
    print("All SecretsManager tests passed successfully!")

if __name__ == "__main__":
    test_secrets_manager()
