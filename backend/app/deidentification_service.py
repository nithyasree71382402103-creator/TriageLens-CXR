from copy import deepcopy
from pydicom.dataset import Dataset
from pydicom.uid import generate_uid

SENSITIVE_TAGS = {
    "PatientName",
    "PatientID",
    "PatientBirthDate",
    "PatientBirthTime",
    "PatientSex",
    "PatientAddress",
    "PatientTelephoneNumbers",
    "OtherPatientIDs",
    "OtherPatientNames",
    "PatientComments",
    "InstitutionName",
    "InstitutionAddress",
    "ReferringPhysicianName",
    "PerformingPhysicianName",
    "OperatorsName",
    "AccessionNumber",
    "StudyDescription",
    "SeriesDescription",
    "StudyDate",
    "StudyTime",
    "DeviceSerialNumber"
}

def deidentify_dicom(dataset: Dataset):
    cleaned = deepcopy(dataset)
    removed = 0

    def remove_sensitive(current, element):
        nonlocal removed
        if element.keyword in SENSITIVE_TAGS or element.VR == "PN":
            del current[element.tag]
            removed += 1

    cleaned.walk(remove_sensitive)

    private_count = sum(1 for e in cleaned.iterall() if e.tag.is_private)
    cleaned.remove_private_tags()

    cleaned.PatientName = "ANONYMOUS"
    cleaned.PatientID = generate_uid()

    report = {
        "metadata_tags_removed": removed,
        "private_tags_removed": private_count,
        "deidentification_verified": False,
        "pixel_privacy_verified": False,
        "research_only": True
    }

    return cleaned, report

def check_privacy(dataset: Dataset):
    remaining = [
        e.keyword for e in dataset.iterall()
        if e.keyword in SENSITIVE_TAGS
        and e.keyword not in {"PatientName", "PatientID"}
    ]

    return {
        "remaining_sensitive_tags": remaining,
        "selected_metadata_check_passed": not remaining,
        "deidentification_verified": False,
        "pixel_privacy_verified": False,
        "research_only": True
    }
