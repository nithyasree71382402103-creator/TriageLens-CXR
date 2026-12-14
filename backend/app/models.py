
from datetime import datetime, timezone

from sqlalchemy import Column, String, Integer, Text

from .database import Base


def current_time():
    return datetime.now(timezone.utc).isoformat()


# Study information table

class Study(Base):

    __tablename__ = "studies"

    id = Column(
        String(100),
        primary_key=True
    )

    image_name = Column(
        String(255),
        nullable=False
    )

    quality_status = Column(
        String(20),
        default="PENDING"
    )

    assistance_level = Column(
        String(30),
        default="Standard"
    )

    workflow_mode = Column(
        String(30),
        default="Doctor-First"
    )

    created_at = Column(
        String(50),
        default=current_time
    )


# Doctor review table

class DoctorReview(Base):

    __tablename__ = "doctor_reviews"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    study_id = Column(
        String(100),
        nullable=False,
        unique=True
    )

    feedback = Column(
        Text,
        nullable=False
    )

    final_notes = Column(
        Text,
        nullable=False
    )

    created_at = Column(
        String(50),
        default=current_time
    )


# SHA-256 audit record table

class AuditRecord(Base):

    __tablename__ = "audit_records"

    id = Column(
        String(100),
        primary_key=True
    )

    study_id = Column(
        String(100),
        nullable=False,
        index=True
    )

    timestamp = Column(
        String(50),
        nullable=False
    )

    action = Column(
        String(100),
        nullable=False
    )

    details = Column(
        Text,
        nullable=False
    )

    previous_hash = Column(
        String(64),
        nullable=False
    )

    hash = Column(
        String(64),
        nullable=False
    )
