
from io import BytesIO
from uuid import uuid4
import base64

import numpy as np
import pydicom

from PIL import Image
from pydicom.errors import InvalidDicomError
from pydicom.pixels import apply_modality_lut, apply_voi_lut


MAX_FILE_SIZE = 50 * 1024 * 1024
MAX_PIXELS = 16_000_000

SUPPORTED_MODALITIES = {"CR", "DX"}


def read_dicom(file_bytes: bytes):

    if not file_bytes:
        raise ValueError("The uploaded file is empty.")

    if len(file_bytes) > MAX_FILE_SIZE:
        raise ValueError("DICOM file exceeds 50 MB.")

    try:
        dataset = pydicom.dcmread(
            BytesIO(file_bytes),
            force=False
        )

    except InvalidDicomError:
        raise ValueError("Invalid DICOM file.")

    except Exception:
        raise ValueError("Unable to read DICOM file.")

    if "PixelData" not in dataset:
        raise ValueError("DICOM pixel data is missing.")

    modality = str(
        dataset.get("Modality", "")
    ).upper()

    if modality not in SUPPORTED_MODALITIES:
        raise ValueError(
            "Only CR and DX radiography images "
            "are supported."
        )

    transfer_syntax = getattr(
        dataset.file_meta,
        "TransferSyntaxUID",
        None
    )

    if transfer_syntax is None:
        raise ValueError("Transfer syntax is missing.")

    if transfer_syntax.is_compressed:
        raise ValueError(
            "Compressed DICOM is not supported "
            "in this prototype."
        )

    rows = int(dataset.get("Rows", 0))
    columns = int(dataset.get("Columns", 0))

    if rows <= 0 or columns <= 0:
        raise ValueError("Invalid image dimensions.")

    if rows * columns > MAX_PIXELS:
        raise ValueError("Image resolution is too large.")

    if int(dataset.get("NumberOfFrames", 1)) != 1:
        raise ValueError(
            "Only single-frame DICOM is supported."
        )

    if int(dataset.get("SamplesPerPixel", 1)) != 1:
        raise ValueError(
            "Only grayscale images are supported."
        )

    photometric = str(
        dataset.get("PhotometricInterpretation", "")
    )

    if photometric not in {
        "MONOCHROME1",
        "MONOCHROME2"
    }:
        raise ValueError(
            "Unsupported photometric interpretation."
        )

    return dataset


def extract_metadata(dataset):

    view = str(
        dataset.get("ViewPosition", "")
    ).strip().upper()

    allowed_views = {
        "PA", "AP", "LATERAL",
        "LL", "RL", "AP SUPINE"
    }

    if view not in allowed_views:
        view = "UNKNOWN"

    body_part = str(
        dataset.get("BodyPartExamined", "")
    ).strip().upper()

    if body_part not in {"CHEST", "THORAX"}:
        body_part = "UNKNOWN"

    burned_in = str(
        dataset.get("BurnedInAnnotation", "")
    ).strip().upper()

    if burned_in not in {"YES", "NO"}:
        burned_in = "UNKNOWN"

    return {
        "modality": str(dataset.Modality),
        "rows": int(dataset.Rows),
        "columns": int(dataset.Columns),
        "view_position": view,
        "body_part": body_part,
        "bits_allocated": int(
            dataset.get("BitsAllocated", 0)
        ),
        "bits_stored": int(
            dataset.get("BitsStored", 0)
        ),
        "photometric_interpretation": str(
            dataset.PhotometricInterpretation
        ),
        "burned_in_annotation": burned_in
    }


def normalize_pixels(dataset):

    try:
        pixels = dataset.pixel_array

        if pixels.ndim != 2:
            raise ValueError(
                "Expected a two-dimensional image."
            )

        pixels = apply_modality_lut(
            pixels,
            dataset
        )

        pixels = apply_voi_lut(
            pixels,
            dataset
        )

        pixels = np.asarray(
            pixels,
            dtype=np.float32
        )

    except Exception:
        raise ValueError(
            "Unable to decode DICOM pixel data."
        )

    if not np.isfinite(pixels).all():
        raise ValueError(
            "Image contains invalid pixel values."
        )

    minimum = float(np.min(pixels))
    maximum = float(np.max(pixels))

    if maximum <= minimum:
        raise ValueError(
            "Image has no usable intensity variation."
        )

    pixels = (
        (pixels - minimum)
        / (maximum - minimum)
    ) * 255.0

    pixels = np.clip(
        pixels,
        0,
        255
    ).astype(np.uint8)

    if dataset.PhotometricInterpretation == "MONOCHROME1":
        pixels = 255 - pixels

    return pixels


def convert_to_png(pixels):

    image = Image.fromarray(pixels)

    buffer = BytesIO()

    image.save(
        buffer,
        format="PNG"
    )

    return buffer.getvalue()


def encode_preview(png_bytes):

    encoded = base64.b64encode(
        png_bytes
    ).decode("ascii")

    return f"data:image/png;base64,{encoded}"


def process_dicom(file_bytes: bytes):

    dataset = read_dicom(file_bytes)

    metadata = extract_metadata(dataset)

    if metadata["burned_in_annotation"] == "YES":
        raise ValueError(
            "Image declares burned-in annotations. "
            "Upload a suitable research image."
        )

    pixels = normalize_pixels(dataset)

    png_bytes = convert_to_png(pixels)

    warnings = []

    if metadata["burned_in_annotation"] == "UNKNOWN":
        warnings.append(
            "Burned-in annotation status is unknown."
        )

    if metadata["body_part"] == "UNKNOWN":
        warnings.append(
            "Chest anatomy could not be confirmed "
            "from metadata."
        )

    if metadata["view_position"] == "UNKNOWN":
        warnings.append(
            "View position is unavailable."
        )

    return {
        "status": "success",
        "processing_id": str(uuid4()),
        "metadata": metadata,
        "dimensions": (
            f"{metadata['columns']} x "
            f"{metadata['rows']}"
        ),
        "preview": encode_preview(png_bytes),
        "png_size": len(png_bytes),
        "privacy": {
            "patient_metadata_returned": False,
            "original_dicom_saved": False,
            "deidentification_verified": False,
            "pixel_privacy_verified": False
        },
        "warnings": warnings,
        "research_only": True
    }
