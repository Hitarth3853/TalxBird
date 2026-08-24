from __future__ import annotations

import os
import secrets
from datetime import datetime, timedelta
from typing import Any

import bcrypt
from jose import JWTError, jwt
from dotenv import load_dotenv
from pydantic import BaseModel
import hashlib
from app.security.secrets_manager import SecretsManager

load_dotenv()

SECRET_KEY = SecretsManager.get_secret('JWT_SECRET', 'replace_with_secret')
ALGORITHM = 'HS256'
ACCESS_TOKEN_EXPIRE_MINUTES = int(SecretsManager.get_secret('JWT_EXPIRES_IN_MINUTES', '15')) # Short-lived access token
REFRESH_TOKEN_EXPIRE_DAYS = int(SecretsManager.get_secret('JWT_REFRESH_EXPIRES_IN_DAYS', '7'))

class TokenData(BaseModel):
    id: str
    role: str

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False

def create_access_token(data: dict[str, Any], expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({'exp': expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def decode_access_token(token: str) -> dict[str, Any] | None:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None

def generate_refresh_token() -> str:
    """Generates a cryptographically secure random token for refresh."""
    return secrets.token_urlsafe(64)

def hash_refresh_token(token: str) -> str:
    """Hashes the refresh token for safe storage in the database."""
    return hashlib.sha256(token.encode('utf-8')).hexdigest()
