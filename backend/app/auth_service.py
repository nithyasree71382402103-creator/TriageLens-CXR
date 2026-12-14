import os
import jwt
from pathlib import Path
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from google.oauth2 import id_token
from google.auth.transport import requests

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", encoding="utf-8-sig")

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")

def verify_google_token(token: str):
    if not GOOGLE_CLIENT_ID:
        raise RuntimeError("Google authentication is not configured")

    info = id_token.verify_oauth2_token(
        token,
        requests.Request(),
        GOOGLE_CLIENT_ID
    )

    if info.get("email_verified") is not True:
        raise ValueError("Google email is not verified")

    if not info.get("sub") or not info.get("email"):
        raise ValueError("Invalid Google identity")

    return {
        "id": info["sub"],
        "email": info["email"],
        "name": info.get("name", "User"),
        "picture": info.get("picture", "")
    }

def create_access_token(user: dict):
    if len(JWT_SECRET_KEY) < 32:
        raise RuntimeError("Session key is not configured")

    now = datetime.now(timezone.utc)
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "name": user["name"],
        "picture": user["picture"],
        "iat": now,
        "exp": now + timedelta(hours=2),
        "iss": "triagelens-cxr",
        "aud": "triagelens-web"
    }

    return jwt.encode(payload, JWT_SECRET_KEY, algorithm="HS256")

def verify_access_token(token: str):
    if len(JWT_SECRET_KEY) < 32:
        raise RuntimeError("Session key is not configured")

    return jwt.decode(
        token,
        JWT_SECRET_KEY,
        algorithms=["HS256"],
        issuer="triagelens-cxr",
        audience="triagelens-web",
        options={"require": ["sub", "iat", "exp", "iss", "aud"]}
    )
