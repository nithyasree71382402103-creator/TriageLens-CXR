
import logging

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    HTTPException
)

from starlette.concurrency import run_in_threadpool

from .dicom_service import (
    process_dicom,
    MAX_FILE_SIZE
)

from .quality_service import assess_image_quality

from .dicom_schemas import DicomProcessResponse


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/dicom",
    tags=["DICOM Processing"]
)


@router.get("/health")
def dicom_health():

    return {
        "status": "healthy",
        "dicom_service": "available",
        "quality_service": "available",
        "supported_modalities": ["CR", "DX"],
        "compressed_dicom_supported": False,
        "maximum_file_size_mb": 50,
        "research_only": True
    }


@router.post(
    "/process",
    response_model=DicomProcessResponse
)
async def process_dicom_file(
    file: UploadFile = File(...)
):

    try:

        file_bytes = await file.read(
            MAX_FILE_SIZE + 1
        )

        if not file_bytes:

            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty."
            )

        if len(file_bytes) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,
                detail="DICOM file exceeds 50 MB."
            )

        result = await run_in_threadpool(
            process_dicom,
            file_bytes
        )

        quality = await run_in_threadpool(
            assess_image_quality,
            result["preview"],
            result["metadata"]
        )

        result["quality"] = quality

        return result

    except HTTPException:

        raise

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error

    except Exception:

        logger.error(
            "Unexpected DICOM processing failure."
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to process the DICOM image."
        )

    finally:

        await file.close()
