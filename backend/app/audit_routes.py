
import logging

from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from .database import get_db

from .audit_schemas import (
    AuditBatchRequest,
    AuditSaveResponse
)

from .audit_service import (
    save_audit_records,
    get_audit_history
)


router = APIRouter(
    prefix="/api/audit",
    tags=["Audit Ledger"]
)

logger = logging.getLogger(__name__)


@router.post(
    "/save",
    response_model=AuditSaveResponse
)
def save_audit(
    data: AuditBatchRequest,
    db: Session = Depends(get_db)
):

    try:

        result = save_audit_records(
            db,
            data
        )

        db.commit()

        return result

    except ValueError as error:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Audit record conflict."
        )

    except Exception:

        db.rollback()

        logger.exception(
            "Audit storage failed"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save audit records."
        )


@router.get("/history/{study_id}")
def audit_history(
    study_id: UUID,
    db: Session = Depends(get_db)
):

    try:

        return get_audit_history(
            db,
            str(study_id)
        )

    except ValueError as error:

        raise HTTPException(
            status_code=409,
            detail=str(error)
        )

    except Exception:

        logger.exception(
            "Audit history retrieval failed"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve audit history."
        )


@router.get("/verify/{study_id}")
def verify_audit(
    study_id: UUID,
    db: Session = Depends(get_db)
):

    try:

        result = get_audit_history(
            db,
            str(study_id)
        )

        return {
            "status": "success",
            "studyId": str(study_id),
            **result["verification"]
        }

    except ValueError as error:

        return {
            "status": "success",
            "studyId": str(study_id),
            "valid": False,
            "message": str(error)
        }

    except Exception:

        logger.exception(
            "Audit verification failed"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to verify audit records."
        )
