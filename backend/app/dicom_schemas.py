
from typing import Literal
from pydantic import BaseModel, Field


QualityStatus = Literal["PASS", "WARN", "FAIL"]


class DicomMetadata(BaseModel):

    modality: str
    rows: int
    columns: int
    view_position: str
    body_part: str
    bits_allocated: int
    bits_stored: int
    photometric_interpretation: str
    burned_in_annotation: str


class PrivacyInformation(BaseModel):

    patient_metadata_returned: bool
    original_dicom_saved: bool
    deidentification_verified: bool
    pixel_privacy_verified: bool


class QualityCheck(BaseModel):

    name: str
    status: QualityStatus

    value: str | int | float | dict[str, float]

    message: str


class QualityAssessment(BaseModel):

    status: QualityStatus

    quality_score: float = Field(
        ge=0,
        le=100
    )

    message: str

    total_checks: int
    passed_checks: int
    warning_checks: int
    failed_checks: int

    checks: list[QualityCheck]

    requires_manual_review: bool
    processing_allowed: bool
    clinical_quality_validated: bool
    research_only: bool


class DicomProcessResponse(BaseModel):

    status: Literal["success"]

    processing_id: str

    metadata: DicomMetadata

    dimensions: str

    preview: str

    png_size: int

    privacy: PrivacyInformation

    warnings: list[str]

    quality: QualityAssessment

    research_only: bool
