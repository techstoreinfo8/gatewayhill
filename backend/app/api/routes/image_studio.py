
import threading
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.services.image_studio_jobs import (
    create_image_job,
    get_image_job,
)
from app.services.image_studio_worker import process_image_job
from app.services.image_studio_service import IMAGE_STUDIO_DIR


router = APIRouter(
    prefix="/api/image-studio",
    tags=["AI Image Studio"],
)


class ImageStudioRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)
    style: str = Field(default="realistic", max_length=50)
    aspect_ratio: str = Field(default="1:1", max_length=10)


@router.post("/generate")
def create_image(request: ImageStudioRequest):
    prompt = request.prompt.strip()

    if not prompt:
        raise HTTPException(
            status_code=400,
            detail="Image prompt cannot be empty.",
        )

    allowed_styles = {
        "realistic",
        "cinematic",
        "anime",
        "digital-art",
        "3d-render",
    }

    allowed_ratios = {
        "1:1",
        "16:9",
        "9:16",
        "4:3",
    }

    if request.style not in allowed_styles:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image style.",
        )

    if request.aspect_ratio not in allowed_ratios:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image aspect ratio.",
        )

    job_id = create_image_job(
        prompt,
        request.style,
        request.aspect_ratio,
    )

    worker = threading.Thread(
        target=process_image_job,
        args=(
            job_id,
            prompt,
            request.style,
            request.aspect_ratio,
        ),
        daemon=True,
    )

    worker.start()

    return {
        "success": True,
        "message": "Image generation job created successfully.",
        "job": {
            "job_id": job_id,
            "status": "queued",
            "progress": 0,
            "provider": "demo",
            "status_url": f"/api/image-studio/{job_id}",
            "preview_url": f"/api/image-studio/{job_id}/preview",
            "download_url": f"/api/image-studio/{job_id}/download",
        },
    }


@router.get("/{job_id}")
def get_image_job_status(job_id: str):
    try:
        valid_id = str(UUID(job_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid job ID.",
        )

    job = get_image_job(valid_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Image generation job not found.",
        )

    return {
        "success": True,
        "job": job,
    }


def get_completed_image_path(job_id: str) -> Path:
    try:
        valid_id = str(UUID(job_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid job ID.",
        )

    job = get_image_job(valid_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Image generation job not found.",
        )

    if job["status"] != "completed":
        raise HTTPException(
            status_code=409,
            detail="Image generation is not completed yet.",
        )

    filename = job.get("output_filename")

    if not filename or Path(filename).name != filename:
        raise HTTPException(
            status_code=404,
            detail="Generated image not found.",
        )

    image_path = (IMAGE_STUDIO_DIR / filename).resolve()

    if image_path.parent != IMAGE_STUDIO_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid image path.",
        )

    if not image_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Generated image file not found.",
        )

    return image_path


@router.get("/{job_id}/preview")
def preview_image(job_id: str):
    image_path = get_completed_image_path(job_id)

    return FileResponse(
        path=str(image_path),
        media_type="image/png",
        headers={
            "Content-Disposition": f'inline; filename="{image_path.name}"'
        },
    )


@router.get("/{job_id}/download")
def download_image(job_id: str):
    image_path = get_completed_image_path(job_id)

    return FileResponse(
        path=str(image_path),
        media_type="image/png",
        filename=image_path.name,
    )
