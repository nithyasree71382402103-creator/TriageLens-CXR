import jwt

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from google.auth.exceptions import GoogleAuthError

from .database import get_db
from .user_model import User
from .user_service import save_google_user

from .auth_service import (
    verify_google_token,
    create_access_token,
    verify_access_token
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)

security = HTTPBearer(auto_error=False)


class GoogleLoginRequest(BaseModel):
    credential: str = Field(
        min_length=1,
        max_length=20000
    )


@router.get("/health")
def auth_health():
    return {
        "status": "available",
        "provider": "Google",
        "user_database": "enabled"
    }


@router.post("/google")
def google_login(
    data: GoogleLoginRequest,
    db: Session = Depends(get_db)
):
    try:
        profile = verify_google_token(data.credential)

        user = save_google_user(db, profile)

        token = create_access_token(user)

        db.commit()

        return {
            "status": "success",
            "access_token": token,
            "token_type": "bearer",
            "user": user
        }

    except (ValueError, GoogleAuthError):
        db.rollback()

        raise HTTPException(
            status_code=401,
            detail="Google authentication failed"
        )

    except PermissionError:
        db.rollback()

        raise HTTPException(
            status_code=403,
            detail="Account is disabled"
        )

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Account registration conflict"
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=503,
            detail="Authentication service unavailable"
        )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    try:
        payload = verify_access_token(
            credentials.credentials
        )

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session"
        )

    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="Authentication unavailable"
        )

    user = db.get(User, payload["sub"])

    if user is None or not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account unavailable"
        )

    return {
        "sub": user.id,
        "email": user.email,
        "name": user.name,
        "picture": user.picture or "",
        "role": user.role,
        "provider": user.provider,
        "created_at": user.created_at.isoformat(),
        "last_login": user.last_login.isoformat()
    }


@router.get("/me")
def get_profile(
    user: dict = Depends(get_current_user)
):
    return {
        "id": user["sub"],
        "email": user["email"],
        "name": user["name"],
        "picture": user["picture"],
        "role": user["role"],
        "provider": user["provider"],
        "created_at": user["created_at"],
        "last_login": user["last_login"]
    }
