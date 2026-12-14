from datetime import datetime, timezone

from sqlalchemy import Column, String, Boolean, DateTime

from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class User(Base):

    __tablename__ = "users"

    id = Column(
        String(100),
        primary_key=True,
        index=True
    )

    email = Column(
        String(320),
        nullable=False,
        unique=True,
        index=True
    )

    name = Column(
        String(255),
        nullable=False
    )

    picture = Column(
        String(2048),
        nullable=True
    )

    provider = Column(
        String(50),
        default="Google",
        nullable=False
    )

    role = Column(
        String(50),
        default="researcher",
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False
    )

    last_login = Column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False
    )