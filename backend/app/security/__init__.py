from __future__ import annotations

import os
from pathlib import Path
from cryptography.fernet import Fernet
from app.security.secrets_manager import SecretsManager

# Used for symmetric encryption in AES endpoints (if needed)
ENCRYPTION_KEY = SecretsManager.get_secret('ENCRYPTION_KEY', '')
if not ENCRYPTION_KEY:
    raise RuntimeError('ENCRYPTION_KEY is required for data encryption')

fernet = Fernet(ENCRYPTION_KEY.encode())


def encrypt_data(value: str) -> str:
    return fernet.encrypt(value.encode()).decode()


def decrypt_data(token: str) -> str:
    return fernet.decrypt(token.encode()).decode()
