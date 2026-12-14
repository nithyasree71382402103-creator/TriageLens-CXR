
import hashlib
import json

from datetime import datetime, timezone
from uuid import uuid4
from urllib.request import Request, urlopen
from urllib.error import HTTPError


BASE_URL = "http://127.0.0.1:8000"
STUDY_ID = str(uuid4())
GENESIS_HASH = "0" * 64

records = []


def create_record(action, details):

    previous_hash = (
        records[-1]["hash"]
        if records
        else GENESIS_HASH
    )

    record = {
        "id": str(uuid4()),
        "studyId": STUDY_ID,
        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),
        "action": action,
        "details": details,
        "previousHash": previous_hash
    }

    payload = json.dumps(
        [
            record["id"],
            record["studyId"],
            record["timestamp"],
            record["action"],
            record["details"],
            record["previousHash"]
        ],
        ensure_ascii=False,
        separators=(",", ":")
    )

    record["hash"] = hashlib.sha256(
        payload.encode("utf-8")
    ).hexdigest()

    records.append(record)


def send_request(path, data=None):

    body = (
        json.dumps(data).encode("utf-8")
        if data is not None
        else None
    )

    request = Request(
        BASE_URL + path,
        data=body,
        headers={
            "Content-Type": "application/json"
        },
        method="POST" if data is not None else "GET"
    )

    with urlopen(request, timeout=15) as response:

        return json.loads(
            response.read().decode("utf-8")
        )


create_record(
    "IMAGE_UPLOADED",
    "Sample chest X-ray uploaded"
)

create_record(
    "QUALITY_GATE",
    "Simulated quality status: PASS"
)

create_record(
    "PREFERENCES_CONFIRMED",
    "Standard | Doctor-First"
)

create_record(
    "DOCTOR_FEEDBACK",
    "Sample finding reviewed"
)

create_record(
    "DOCTOR_REVIEW_FINALIZED",
    "Research demonstration completed"
)


batch = {
    "studyId": STUDY_ID,
    "records": records
}


print("\nSTUDY ID:", STUDY_ID)


# TEST 1

print("\nTEST 1: SAVE AUDIT RECORDS")

result = send_request(
    "/api/audit/save",
    batch
)

assert result["savedRecords"] == 5
assert result["verification"]["valid"] is True

print("PASS: Five audit records saved")


# TEST 2

print("\nTEST 2: RETRIEVE AUDIT HISTORY")

history = send_request(
    f"/api/audit/history/{STUDY_ID}"
)

assert history["totalRecords"] == 5
assert history["records"] == records

print("PASS: Audit history retrieved")


# TEST 3

print("\nTEST 3: VERIFY SHA-256 CHAIN")

verification = send_request(
    f"/api/audit/verify/{STUDY_ID}"
)

assert verification["valid"] is True
assert verification["verifiedRecords"] == 5

print("PASS: SHA-256 integrity verified")


# TEST 4

print("\nTEST 4: DUPLICATE PREVENTION")

duplicate = send_request(
    "/api/audit/save",
    batch
)

assert duplicate["savedRecords"] == 0
assert duplicate["totalRecords"] == 5

print("PASS: Duplicate records prevented")


# TEST 5

print("\nTEST 5: TAMPERING DETECTION")

tampered_batch = json.loads(
    json.dumps(batch)
)

tampered_batch["records"][1]["details"] = (
    "Modified audit information"
)

try:

    send_request(
        "/api/audit/save",
        tampered_batch
    )

except HTTPError as error:

    print("HTTP Status:", error.code)

    if error.code != 400:
        raise

    print("PASS: Tampered record rejected")

else:

    raise AssertionError(
        "Tampered record incorrectly accepted"
    )


# Confirm original records remain unchanged

final_history = send_request(
    f"/api/audit/history/{STUDY_ID}"
)

assert final_history["records"] == records
assert final_history["verification"]["valid"] is True


print("\nALL AUDIT TESTS PASSED")

print("Study ID:", STUDY_ID)

print(
    "History URL:",
    f"{BASE_URL}/api/audit/history/{STUDY_ID}"
)

print(
    "Verification URL:",
    f"{BASE_URL}/api/audit/verify/{STUDY_ID}"
)
