from datetime import datetime, timezone
from sqlalchemy.orm import Session
from .user_model import User


def save_google_user(db: Session, profile: dict):

    user = db.get(User, profile["id"])
    now = datetime.now(timezone.utc)

    if user is None:
        user = User(
            id=profile["id"],
            email=profile["email"],
            name=profile["name"],
            picture=profile.get("picture", ""),
            provider="Google",
            role="researcher",
            is_active=True,
            created_at=now,
            last_login=now
        )

        db.add(user)

    else:
        if not user.is_active:
            raise PermissionError("Account is disabled")

        user.email = profile["email"]
        user.name = profile["name"]
        user.picture = profile.get("picture", "")
        user.last_login = now

    db.flush()

    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "picture": user.picture or "",
        "provider": user.provider,
        "role": user.role,
        "created_at": user.created_at.isoformat(),
        "last_login": user.last_login.isoformat()
    }