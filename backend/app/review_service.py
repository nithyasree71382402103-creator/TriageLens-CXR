
import json

from sqlalchemy.orm import Session

from .models import Study, DoctorReview
from .schemas import ReportRequest


def save_doctor_review(
    db: Session,
    data: ReportRequest
):

    study_id = str(data.study_id)

    study = db.query(Study).filter(
        Study.id == study_id
    ).first()

    if study is None:

        study = Study(
            id=study_id,
            image_name=data.image_name
        )

        db.add(study)

    study.image_name = data.image_name
    study.quality_status = data.quality_status
    study.assistance_level = data.assistance_level
    study.workflow_mode = data.workflow_mode

    feedback_json = json.dumps(
        {
            name: item.model_dump()
            for name, item in data.feedback.items()
        },
        ensure_ascii=False
    )

    review = db.query(DoctorReview).filter(
        DoctorReview.study_id == study_id
    ).first()

    if review is None:

        review = DoctorReview(
            study_id=study_id,
            feedback=feedback_json,
            final_notes=data.final_notes
        )

        db.add(review)

    else:

        review.feedback = feedback_json
        review.final_notes = data.final_notes

    db.flush()

    return {
        "study_id": study_id,
        "review_id": review.id,
        "database_saved": True
    }


def get_all_reviews(db: Session):

    reviews = db.query(DoctorReview).order_by(
        DoctorReview.id.desc()
    ).all()

    results = []

    for review in reviews:

        study = db.query(Study).filter(
            Study.id == review.study_id
        ).first()

        if study is None:
            continue

        results.append({
            "review_id": review.id,
            "study_id": review.study_id,
            "image_name": study.image_name,
            "quality_status": study.quality_status,
            "assistance_level": study.assistance_level,
            "workflow_mode": study.workflow_mode,
            "feedback": json.loads(review.feedback),
            "final_notes": review.final_notes,
            "created_at": review.created_at
        })

    return results
