
from io import BytesIO
import base64

import numpy as np
from PIL import Image


MIN_RESOLUTION = 256
RECOMMENDED_RESOLUTION = 512
MAX_PIXELS = 16_000_000


def create_check(name, status, value, message):

    return {
        "name": name,
        "status": status,
        "value": value,
        "message": message
    }


def decode_preview(preview):

    if not preview.startswith("data:image/png;base64,"):
        raise ValueError("Invalid PNG preview.")

    try:

        encoded = preview.split(",", 1)[1]

        image_bytes = base64.b64decode(
            encoded,
            validate=True
        )

        with Image.open(BytesIO(image_bytes)) as image:

            width, height = image.size

            if width * height > MAX_PIXELS:
                raise ValueError("Image is too large.")

            pixels = np.asarray(
                image.convert("L"),
                dtype=np.float32
            )

        return pixels

    except Exception as error:

        raise ValueError(
            "Unable to decode image preview."
        ) from error


def check_resolution(pixels):

    height, width = pixels.shape

    value = f"{width} x {height}"

    if min(width, height) < MIN_RESOLUTION:

        return create_check(
            "Resolution",
            "FAIL",
            value,
            "Image resolution is below the minimum."
        )

    if min(width, height) < RECOMMENDED_RESOLUTION:

        return create_check(
            "Resolution",
            "WARN",
            value,
            "Image resolution is below the recommended size."
        )

    return create_check(
        "Resolution",
        "PASS",
        value,
        "Image meets prototype resolution requirements."
    )


def check_brightness(pixels):

    brightness = float(np.mean(pixels))

    if brightness < 15 or brightness > 240:

        status = "FAIL"
        message = "Extreme preview brightness detected."

    elif brightness < 45 or brightness > 210:

        status = "WARN"
        message = "Unusual preview brightness detected."

    else:

        status = "PASS"
        message = "Preview brightness is within the configured range."

    return create_check(
        "Brightness",
        status,
        round(brightness, 2),
        message
    )


def check_contrast(pixels):

    contrast = float(np.std(pixels))

    if contrast < 5:

        status = "FAIL"
        message = "Very low intensity variation."

    elif contrast < 25:

        status = "WARN"
        message = "Low preview contrast detected."

    else:

        status = "PASS"
        message = "Preview contrast meets the configured threshold."

    return create_check(
        "Contrast",
        status,
        round(contrast, 2),
        message
    )


def check_sharpness(pixels):

    if min(pixels.shape) < 3:

        return create_check(
            "Sharpness",
            "FAIL",
            0,
            "Image is too small for sharpness assessment."
        )

    laplacian = (
        pixels[:-2, 1:-1]
        + pixels[2:, 1:-1]
        + pixels[1:-1, :-2]
        + pixels[1:-1, 2:]
        - 4 * pixels[1:-1, 1:-1]
    )

    sharpness = float(np.var(laplacian))

    if sharpness < 20:

        status = "WARN"
        message = "Possible blur or low edge detail detected."

    else:

        status = "PASS"
        message = "Sharpness indicator meets the configured threshold."

    return create_check(
        "Sharpness",
        status,
        round(sharpness, 2),
        message
    )


def check_exposure(pixels):

    dark_ratio = float(
        np.mean(pixels <= 5) * 100
    )

    bright_ratio = float(
        np.mean(pixels >= 250) * 100
    )

    extreme_ratio = dark_ratio + bright_ratio

    if extreme_ratio > 95:

        status = "FAIL"
        message = "Most preview pixels have extreme intensities."

    elif extreme_ratio > 40:

        status = "WARN"
        message = "Large areas of extreme intensity detected."

    else:

        status = "PASS"
        message = "No excessive extreme-intensity regions detected."

    return create_check(
        "Exposure Indicators",
        status,
        {
            "dark_pixels_percent": round(dark_ratio, 2),
            "bright_pixels_percent": round(bright_ratio, 2),
            "extreme_pixels_percent": round(extreme_ratio, 2)
        },
        message
    )


def check_metadata(metadata):

    checks = []

    modality = metadata.get(
        "modality",
        "UNKNOWN"
    )

    if modality in {"CR", "DX"}:

        checks.append(
            create_check(
                "Modality",
                "PASS",
                modality,
                "Supported radiography modality."
            )
        )

    else:

        checks.append(
            create_check(
                "Modality",
                "FAIL",
                modality,
                "Unsupported imaging modality."
            )
        )

    body_part = metadata.get(
        "body_part",
        "UNKNOWN"
    )

    checks.append(
        create_check(
            "Body Part",
            "PASS" if body_part in {
                "CHEST", "THORAX"
            } else "WARN",
            body_part,
            "Chest anatomy metadata checked."
        )
    )

    view = metadata.get(
        "view_position",
        "UNKNOWN"
    )

    checks.append(
        create_check(
            "View Position",
            "PASS" if view in {
                "PA", "AP", "AP SUPINE"
            } else "WARN",
            view,
            "Frontal chest view metadata checked."
        )
    )

    burned_in = metadata.get(
        "burned_in_annotation",
        "UNKNOWN"
    )

    if burned_in == "YES":

        privacy_status = "FAIL"
        privacy_message = "Declared burned-in annotations detected."

    elif burned_in == "NO":

        privacy_status = "WARN"
        privacy_message = (
            "Metadata declares no burned-in annotations. "
            "Pixel privacy still requires manual verification."
        )

    else:

        privacy_status = "WARN"
        privacy_message = (
            "Burned-in annotation status is unknown. "
            "Manual privacy review required."
        )

    checks.append(
        create_check(
            "Pixel Privacy",
            privacy_status,
            burned_in,
            privacy_message
        )
    )

    return checks


def assess_image_quality(preview, metadata=None):

    pixels = decode_preview(preview)

    if pixels.ndim != 2 or pixels.size == 0:

        raise ValueError(
            "Invalid grayscale image."
        )

    checks = [
        check_resolution(pixels),
        check_brightness(pixels),
        check_contrast(pixels),
        check_sharpness(pixels),
        check_exposure(pixels)
    ]

    if metadata is not None:

        checks.extend(
            check_metadata(metadata)
        )

    else:

        checks.append(
            create_check(
                "Metadata and Privacy",
                "WARN",
                "Unavailable",
                "Manual metadata and privacy review required."
            )
        )

    passed = sum(
        check["status"] == "PASS"
        for check in checks
    )

    warnings = sum(
        check["status"] == "WARN"
        for check in checks
    )

    failed = sum(
        check["status"] == "FAIL"
        for check in checks
    )

    if failed > 0:

        overall_status = "FAIL"

        message = (
            "Image failed one or more prototype checks. "
            "Further processing is blocked."
        )

    elif warnings > 0:

        overall_status = "WARN"

        message = (
            "Manual review is required before continuing."
        )

    else:

        overall_status = "PASS"

        message = (
            "All configured prototype checks passed."
        )

    quality_score = round(
        ((passed + 0.5 * warnings) / len(checks)) * 100,
        2
    )

    return {
        "status": overall_status,
        "quality_score": quality_score,
        "message": message,
        "total_checks": len(checks),
        "passed_checks": passed,
        "warning_checks": warnings,
        "failed_checks": failed,
        "checks": checks,
        "requires_manual_review": warnings > 0,
        "processing_allowed": failed == 0,
        "clinical_quality_validated": False,
        "research_only": True
    }
