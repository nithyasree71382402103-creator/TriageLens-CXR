
import hashlib
import json

from sqlalchemy.orm import Session

from .models import AuditRecord
from .audit_schemas import (
    AuditRecordRequest,
    AuditBatchRequest
)


GENESIS_HASH = "0" * 64


def generate_hash(record: AuditRecordRequest):

    payload = json.dumps(
        [
            record.id,
            record.studyId,
            record.timestamp,
            record.action,
            record.details,
            record.previousHash
        ],
        ensure_ascii=False,
        separators=(",", ":")
    )

    return hashlib.sha256(
        payload.encode("utf-8")
    ).hexdigest()


def verify_audit_chain(records):

    total = len(records)

    if total == 0:
        return {
            "valid": False,
            "totalRecords": 0,
            "verifiedRecords": 0,
            "invalidRecordIndex": None,
            "message": "No audit records available."
        }

    previous_hash = GENESIS_HASH
    seen_ids = set()
    study_id = records[0].studyId

    for index, record in enumerate(records):

        error = None

        if record.id in seen_ids:
            error = "Duplicate record ID"

        elif record.studyId != study_id:
            error = "Study ID mismatch"

        elif record.previousHash != previous_hash:
            error = "Previous hash mismatch"

        elif generate_hash(record) != record.hash:
            error = "Record hash mismatch"

        if error:
            return {
                "valid": False,
                "totalRecords": total,
                "verifiedRecords": index,
                "invalidRecordIndex": index,
                "message": f"{error} at record {index + 1}"
            }

        seen_ids.add(record.id)
        previous_hash = record.hash

    return {
        "valid": True,
        "totalRecords": total,
        "verifiedRecords": total,
        "invalidRecordIndex": None,
        "message": "All audit records passed SHA-256 verification."
    }


def convert_record(record):

    return AuditRecordRequest(
        id=record.id,
        studyId=record.study_id,
        timestamp=record.timestamp,
        action=record.action,
        details=record.details,
        previousHash=record.previous_hash,
        hash=record.hash
    )


def get_audit_records(
    db: Session,
    study_id: str
):

    rows = db.query(AuditRecord).filter(
        AuditRecord.study_id == study_id
    ).all()

    if not rows:
        return []

    links = {}

    for row in rows:

        if row.previous_hash in links:
            raise ValueError(
                "Duplicate audit chain link detected."
            )

        links[row.previous_hash] = row

    ordered = []
    visited = set()
    current_hash = GENESIS_HASH

    while current_hash in links:

        row = links[current_hash]

        if row.id in visited:
            raise ValueError(
                "Audit chain cycle detected."
            )

        visited.add(row.id)

        ordered.append(
            convert_record(row)
        )

        current_hash = row.hash

    if len(ordered) != len(rows):
        raise ValueError(
            "Disconnected audit records detected."
        )

    return ordered


def save_audit_records(
    db: Session,
    data: AuditBatchRequest
):

    verification = verify_audit_chain(
        data.records
    )

    if not verification["valid"]:
        raise ValueError(
            verification["message"]
        )

    existing_records = get_audit_records(
        db,
        data.studyId
    )

    if existing_records:

        existing_verification = verify_audit_chain(
            existing_records
        )

        if not existing_verification["valid"]:
            raise ValueError(
                "Stored audit chain failed verification."
            )

    if len(data.records) < len(existing_records):
        raise ValueError(
            "Incoming audit chain is incomplete."
        )

    for index, existing in enumerate(existing_records):

        incoming = data.records[index]

        if existing.model_dump() != incoming.model_dump():
            raise ValueError(
                "Existing audit records cannot be changed."
            )

    saved_count = 0

    for record in data.records[len(existing_records):]:

        duplicate = db.get(
            AuditRecord,
            record.id
        )

        if duplicate is not None:
            raise ValueError(
                "Audit record ID already exists."
            )

        new_record = AuditRecord(
            id=record.id,
            study_id=record.studyId,
            timestamp=record.timestamp,
            action=record.action,
            details=record.details,
            previous_hash=record.previousHash,
            hash=record.hash
        )

        db.add(new_record)

        saved_count += 1

    db.flush()

    return {
        "status": "success",
        "studyId": data.studyId,
        "savedRecords": saved_count,
        "totalRecords": len(data.records),
        "verification": verification
    }


def get_audit_history(
    db: Session,
    study_id: str
):

    records = get_audit_records(
        db,
        study_id
    )

    verification = verify_audit_chain(
        records
    )

    return {
        "status": "success",
        "studyId": study_id,
        "totalRecords": len(records),
        "verification": verification,
        "records": [
            record.model_dump()
            for record in records
        ]
    }
