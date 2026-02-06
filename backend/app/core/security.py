import bcrypt
from datetime import datetime, timedelta
from typing import Any, Union, Optional
from jose import jwt
from cryptography.fernet import Fernet
import hashlib
from app.core.config import settings

def get_password_hash(password: str) -> str:
    # bcrypt.hashpw expects bytes
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    pwd_bytes = plain_password.encode('utf-8')
    hashed_bytes = hashed_password.encode('utf-8')
    return bcrypt.checkpw(pwd_bytes, hashed_bytes)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

# Passport Utilities
def hash_passport(passport_no: str) -> str:
    return hashlib.sha256(passport_no.encode()).hexdigest()

def encrypt_passport(passport_no: str) -> bytes:
    # In practice, use a proper AES-GCM implementation. 
    # For MVP, Fernet (AES-128-CBC) is a good abstraction if the key is handled correctly.
    # Note: Fernet requires a 32-byte base64 encoded key.
    # We should ensure PASSPORT_ENCRYPTION_KEY is compatible.
    f = Fernet(settings.PASSPORT_ENCRYPTION_KEY)
    return f.encrypt(passport_no.encode())

def decrypt_passport(encrypted_passport: bytes) -> str:
    f = Fernet(settings.PASSPORT_ENCRYPTION_KEY)
    return f.decrypt(encrypted_passport).decode()
