
from datetime import datetime
from uuid import UUID

from pydantic import (
    BaseModel,
    Field,
    field_validator,
    model_validator
)


class AuditRecordRequest(BaseModel):

    id: str = Field(
        min_length=1,
        max_length=100
    )

    studyId: str = Field(
        min_length=1,
        max_length=100
    )

    timestamp: str = Field(
        min_length=1,
        max_length=50
    )

    action: str = Field(
        min_length=1,
        max_length=100
    )

    details: str = Field(
        max_length=20000
    )

    previousHash: str = Field(
        pattern=r"^[a-f0-9]{64}$"
    )

    hash: str = Field(
        pattern=r"^[a-f0-9]{64}$"
    )

    @field_validator("id", "studyId")
    @classmethod
    def validate_uuid(cls, value):

        UUID(value)

        return value

    @field_validator("timestamp")
    @classmethod
    def validate_timestamp(cls, value):

        parsed = datetime.fromisoformat(
            value.replace("Z", "+00:00")
        )

        if parsed.tzinfo is None:

            raise ValueError(
                "Timestamp must include timezone"
            )

        return value


class AuditBatchRequest(BaseModel):

    studyId: str = Field(
        min_length=1,
        max_length=100
    )

    records: list[AuditRecordRequest] = Field(
        min_length=1,
        max_length=1000
    )

    @model_validator(mode="after")
    def validate_records(self):

        UUID(self.studyId)

        record_ids = set()

        for record in self.records:

            if record.studyId != self.studyId:

                raise ValueError(
                    "Study ID mismatch"
                )

            if record.id in record_ids:

                raise ValueError(
                    "Duplicate audit record ID"
                )

            record_ids.add(record.id)

        return self


class AuditVerificationResponse(BaseModel):

    valid: bool

    totalRecords: int

    verifiedRecords: int

    invalidRecordIndex: int | None = None

    message: str


class AuditSaveResponse(BaseModel):

    status: str

    studyId: str

    savedRecords: int

    totalRecords: int

    verification: AuditVerificationResponse
