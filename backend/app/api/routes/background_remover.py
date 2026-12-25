
import logging

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import Response

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/background-remover",
    tags=["AI Background Remover"],
)

MAX_IMAGE_SIZE = 10 * 1024 * 1024

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}


@router.post("/remove")
async def remove_background(
    file: UploadFile = File(...),
):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG, and WebP images are supported.",
        )

    image_bytes = await file.read(MAX_IMAGE_SIZE + 1)

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Please upload an image.",
        )

    if len(image_bytes) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must not exceed 10 MB.",
        )

    try:
        from app.services.background_remover_service import remove_image_background

        output_bytes = remove_image_background(image_bytes)

        return Response(
            content=output_bytes,
            media_type="image/png",
            headers={
                "Content-Disposition": 'attachment; filename="background-removed.png"',
            },
        )

    except Exception:
        logger.exception("AI background removal failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to remove the image background.",
        )
