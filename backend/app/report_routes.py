
import logging

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from .database import get_db
from .schemas import ReportRequest
from .report_generator import generate_pdf

from .review_service import (
    save_doctor_review,
    get_all_reviews
)


router = APIRouter(
    prefix="/api/reports",
    tags=["Reports"]
)

logger = logging.getLogger(__name__)


# Generate PDF and save doctor review

@router.post("/generate")
def create_report(
    data: ReportRequest,
    db: Session = Depends(get_db)
):

    file_path = None

    try:

        # Generate PDF report

        file_path = generate_pdf(data)

        if not file_path.is_file():

            raise RuntimeError(
                "PDF file was not created."
            )

        file_size = file_path.stat().st_size

        if file_size == 0:

            raise RuntimeError(
                "Generated PDF is empty."
            )

        # Save doctor review to SQLite

        saved_review = save_doctor_review(
            db,
            data
        )

        db.commit()

        return {
            "status": "success",
            "message": (
                "PDF report and doctor review "
                "saved successfully"
            ),
            "filename": file_path.name,
            "file_path": str(file_path),
            "file_size": file_size,
            "database_saved": True,
            "study_id": saved_review["study_id"],
            "review_id": saved_review["review_id"]
        }

    except Exception:

        db.rollback()

        if file_path is not None:

            try:

                file_path.unlink(missing_ok=True)

            except OSError:

                logger.exception(
                    "Unable to remove incomplete report"
                )

        logger.exception(
            "Report or database saving failed"
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Report saving failed. "
                "Check the backend terminal."
            )
        )


# Retrieve saved doctor reviews

@router.get("/history")
def review_history(
    db: Session = Depends(get_db)
):

    try:

        reviews = get_all_reviews(db)

        return {
            "status": "success",
            "total_reviews": len(reviews),
            "reviews": reviews
        }

    except Exception:

        logger.exception(
            "Unable to retrieve review history"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve review history."
        )
