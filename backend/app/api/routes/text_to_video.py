
import threading
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.services.text_to_video_jobs import (
    create_text_to_video_job,
    get_text_to_video_job,
)
from app.services.text_to_video_worker import process_text_to_video_job
from app.services.text_to_video_service import TEXT_TO_VIDEO_DIR


router = APIRouter(
    prefix="/api/text-to-video",
    tags=["Text-to-Video"],
)


class TextToVideoRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)


@router.post("/generate")
def create_video(request: TextToVideoRequest):
    prompt = request.prompt.strip()

    if not prompt:
        raise HTTPException(
            status_code=400,
            detail="Video prompt cannot be empty.",
        )

    job_id = create_text_to_video_job(prompt)

    worker = threading.Thread(
        target=process_text_to_video_job,
        args=(job_id, prompt),
        daemon=True,
    )
    worker.start()

    return {
        "success": True,
        "message": "Text-to-Video job created successfully.",
        "job": {
            "job_id": job_id,
            "status": "queued",
            "progress": 0,
            "provider": "demo",
            "status_url": f"/api/text-to-video/{job_id}",
            "download_url": f"/api/text-to-video/{job_id}/download",
        },
    }


@router.get("/{job_id}")
def get_video_job(job_id: str):
    try:
        valid_id = str(UUID(job_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid job ID.",
        )

    job = get_text_to_video_job(valid_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Text-to-Video job not found.",
        )

    return {
        "success": True,
        "job": job,
    }

@router.get("/{job_id}/preview")
def preview_video(job_id: str):
    try:
        valid_id = str(UUID(job_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid job ID.",
        )

    job = get_text_to_video_job(valid_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Text-to-Video job not found.",
        )

    if job["status"] != "completed":
        raise HTTPException(
            status_code=409,
            detail="Video generation is not completed yet.",
        )

    filename = job.get("output_filename")

    if not filename or Path(filename).name != filename:
        raise HTTPException(
            status_code=404,
            detail="Generated video not found.",
        )

    video_path = (TEXT_TO_VIDEO_DIR / filename).resolve()

    if video_path.parent != TEXT_TO_VIDEO_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid video path.",
        )

    if not video_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Generated video file not found.",
        )

    return FileResponse(
        path=str(video_path),
        media_type="video/mp4",
        headers={
            "Content-Disposition": f'inline; filename="{video_path.name}"'
        },
    )

@router.get("/{job_id}/download")
def download_video(job_id: str):
    try:
        valid_id = str(UUID(job_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid job ID.",
        )

    job = get_text_to_video_job(valid_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Text-to-Video job not found.",
        )

    if job["status"] != "completed":
        raise HTTPException(
            status_code=409,
            detail="Video generation is not completed yet.",
        )

    filename = job.get("output_filename")

    if not filename or Path(filename).name != filename:
        raise HTTPException(
            status_code=404,
            detail="Generated video not found.",
        )

    video_path = (TEXT_TO_VIDEO_DIR / filename).resolve()

    if video_path.parent != TEXT_TO_VIDEO_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid video path.",
        )

    if not video_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Generated video file not found.",
        )

    return FileResponse(
        path=str(video_path),
        media_type="video/mp4",
        filename=video_path.name,
    )
