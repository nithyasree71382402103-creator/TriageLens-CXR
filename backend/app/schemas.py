
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


REQUIRED_FINDINGS = {
    "Pneumothorax",
    "Pleural Effusion",
    "Consolidation",
    "Pulmonary Oedema",
    "Cardiomegaly"
}


class FindingFeedback(BaseModel):

    decision: Literal[
        "Accepted",
        "Edited",
        "Rejected"
    ]

    note: str = Field(
        default="",
        max_length=5000
    )


class ReportRequest(BaseModel):

    study_id: UUID

    image_name: str = Field(
        min_length=1,
        max_length=255
    )

    dimensions: str = Field(
        default="Not available",
        max_length=100
    )

    quality_status: Literal["PASS", "WARN"]

    assistance_level: Literal[
        "Concise",
        "Standard",
        "Detailed"
    ]

    workflow_mode: Literal[
        "Doctor-First",
        "Blind-First"
    ]

    feedback: dict[str, FindingFeedback]

    final_notes: str = Field(
        min_length=1,
        max_length=10000
    )

    @field_validator("feedback")
    @classmethod
    def validate_feedback(cls, value):

        if set(value.keys()) != REQUIRED_FINDINGS:

            raise ValueError(
                "All five findings must be reviewed."
            )

        for name, item in value.items():

            if item.decision == "Edited" and not item.note.strip():

                raise ValueError(
                    f"Edited finding requires a note: {name}"
                )

        return value

    @field_validator("final_notes")
    @classmethod
    def validate_notes(cls, value):

        if not value.strip():

            raise ValueError(
                "Final review notes cannot be empty."
            )

        return value.strip()
