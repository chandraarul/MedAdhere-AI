from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
from backend.config import SECRET_KEY

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)

ALGO = "HS256"

def hash_password(password: str) -> str:
    # bcrypt limit = 72 bytes
    pwd_bytes = password.encode("utf-8")
    pwd_bytes = pwd_bytes[:72]  # always truncate safely
    return pwd_context.hash(pwd_bytes)

def verify_password(password: str, hashed: str) -> bool:
    pwd_bytes = password.encode("utf-8")
    pwd_bytes = pwd_bytes[:72]
    return pwd_context.verify(pwd_bytes, hashed)

def create_token(email: str, role: str) -> str:
    payload = {
        "sub": email,
        "role": role,
        "exp": datetime.utcnow() + timedelta(hours=6)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGO)
