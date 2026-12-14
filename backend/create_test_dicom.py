
from pathlib import Path

import numpy as np

from pydicom.dataset import (
    FileDataset,
    FileMetaDataset
)

from pydicom.uid import (
    ExplicitVRLittleEndian,
    DigitalXRayImageStorageForPresentation,
    generate_uid
)


BASE_DIR = Path(__file__).resolve().parent

TEST_DIR = BASE_DIR / "test_data"

TEST_DIR.mkdir(
    parents=True,
    exist_ok=True
)


def create_test_dicom(
    filename,
    size=512,
    low_quality=False
):

    rng = np.random.default_rng(42)

    if low_quality:

        pixels = np.full(
            (size, size),
            1000,
            dtype=np.uint16
        )

    else:

        y, x = np.mgrid[
            -1:1:complex(0, size),
            -1:1:complex(0, size)
        ]

        background = (
            1800
            + 700 * np.sin(x * 8)
            + 500 * np.cos(y * 10)
        )

        noise = rng.normal(
            0,
            100,
            (size, size)
        )

        pixels = np.clip(
            background + noise,
            0,
            4095
        ).astype("<u2")


    file_meta = FileMetaDataset()

    file_meta.MediaStorageSOPClassUID = (
        DigitalXRayImageStorageForPresentation
    )

    file_meta.MediaStorageSOPInstanceUID = (
        generate_uid()
    )

    file_meta.TransferSyntaxUID = (
        ExplicitVRLittleEndian
    )

    file_meta.ImplementationClassUID = (
        generate_uid()
    )


    file_path = TEST_DIR / filename

    dataset = FileDataset(
        str(file_path),
        {},
        file_meta=file_meta,
        preamble=b"\0" * 128
    )


    # Synthetic patient information

    dataset.PatientName = "Synthetic^Test"

    dataset.PatientID = "TEST-001"

    dataset.StudyInstanceUID = generate_uid()

    dataset.SeriesInstanceUID = generate_uid()

    dataset.SOPInstanceUID = (
        file_meta.MediaStorageSOPInstanceUID
    )

    dataset.SOPClassUID = (
        file_meta.MediaStorageSOPClassUID
    )


    # Image metadata

    dataset.Modality = "DX"

    dataset.BodyPartExamined = "CHEST"

    dataset.ViewPosition = "PA"

    dataset.BurnedInAnnotation = "NO"

    dataset.Rows = size

    dataset.Columns = size

    dataset.SamplesPerPixel = 1

    dataset.PhotometricInterpretation = (
        "MONOCHROME2"
    )

    dataset.BitsAllocated = 16

    dataset.BitsStored = 12

    dataset.HighBit = 11

    dataset.PixelRepresentation = 0

    dataset.NumberOfFrames = 1

    dataset.PixelData = pixels.astype("<u2").tobytes()


    # Save DICOM file

    dataset.save_as(
        str(file_path),
        enforce_file_format=True
    )

    print("DICOM file created successfully")
    print("File:", file_path)
    print("Dimensions:", size, "x", size)
    print("File size:", file_path.stat().st_size)
    print("--------------------------------")


create_test_dicom(
    "synthetic_normal.dcm",
    size=512
)

create_test_dicom(
    "synthetic_low_resolution.dcm",
    size=128
)

create_test_dicom(
    "synthetic_low_quality.dcm",
    size=512,
    low_quality=True
)

print("All synthetic DICOM test files created.")
