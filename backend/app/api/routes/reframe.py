import logging
from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    BackgroundTasks,
)
from app.services.tracking_jobs import (
    create_tracking_job,
    update_tracking_job,
    get_tracking_job,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Video
from app.services.video_reframer import create_vertical_video
from app.services.subject_tracker import create_subject_tracked_video

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/reframe",
    tags=["Smart Reframing"],
)

BASE_DIR = Path(__file__).resolve().parents[3]
UPLOAD_DIR = BASE_DIR / "uploads"
REFRAMED_DIR = BASE_DIR / "processed" / "reframed"

REFRAMED_DIR.mkdir(parents=True, exist_ok=True)
def process_tracking_job(
    job_id: str,
    video_id: str,
    video_path: Path,
    output_path: Path,
    output_filename: str,
):
    try:
        update_tracking_job(
            job_id,
            {
                "status": "processing",
                "stage": "initializing",
                "progress": 0,
            },
        )

        def report_progress(progress_data: dict):
            update_tracking_job(job_id, progress_data)

        result = create_subject_tracked_video(
            str(video_path),
            str(output_path),
            progress_callback=report_progress,
        )

        update_tracking_job(
            job_id,
            {
                "status": "completed",
                "stage": "completed",
                "progress": 100,
                "processed_frames": result["total_frames"],
                "total_frames": result["total_frames"],
                "detected_frames": result["detected_frames"],
                "output_filename": output_filename,
                "video": {
                    "video_id": video_id,
                    "filename": output_filename,
                    "width": result["width"],
                    "height": result["height"],
                    "resolution": result["resolution"],
                    "size_bytes": result["size_bytes"],
                    "detected_frames": result["detected_frames"],
                    "total_frames": result["total_frames"],
                    "processing_started_at": result["processing_started_at"],
                    "processing_completed_at": result["processing_completed_at"],
                    "processing_time_seconds": result["processing_time_seconds"],
                    "stream_url": f"/api/reframe/{output_filename}/stream",
                    "download_url": f"/api/reframe/{output_filename}/download",
                },
            },
        )

    except Exception:
        output_path.unlink(missing_ok=True)
        logger.exception("Background AI subject tracking failed")

        update_tracking_job(
            job_id,
            {
                "status": "failed",
                "stage": "failed",
                "error": "Unable to create subject-tracked video.",
            },
        )


@router.post("/create/{video_id}")
def create_reframed_video(
    video_id: str,
    db: Session = Depends(get_db),
):
    video = db.get(Video, video_id)

    if not video:
        raise HTTPException(
            status_code=404,
            detail="Video not found.",
        )

    video_path = Path(video.file_path).resolve()

    if video_path.parent != UPLOAD_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid video file path.",
        )

    if not video_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Video file not found.",
        )

    output_filename = f"{uuid4()}.mp4"
    output_path = REFRAMED_DIR / output_filename

    try:
        result = create_vertical_video(
            str(video_path),
            str(output_path),
        )

        return {
            "success": True,
            "message": "Vertical video created successfully.",
            "video": {
                "video_id": video_id,
                "filename": output_filename,
                "width": result["width"],
                "height": result["height"],
                "resolution": result["resolution"],
                "size_bytes": result["size_bytes"],
                "stream_url": (
                    f"/api/reframe/{output_filename}/stream"
                ),
                "download_url": (
                    f"/api/reframe/{output_filename}/download"
                ),
            },
        }

    except Exception as exc:
        output_path.unlink(missing_ok=True)
        logger.exception("Video reframing failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to create vertical video.",
        ) from exc

@router.post("/track/{video_id}/start")
def start_subject_tracking(
    video_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    video = db.get(Video, video_id)

    if not video:
        raise HTTPException(
            status_code=404,
            detail="Video not found.",
        )

    video_path = Path(video.file_path).resolve()

    if video_path.parent != UPLOAD_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid video file path.",
        )

    if not video_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Video file not found.",
        )

    output_filename = f"{uuid4()}.mp4"
    output_path = REFRAMED_DIR / output_filename

    job_id = create_tracking_job(video_id)

    background_tasks.add_task(
        process_tracking_job,
        job_id,
        video_id,
        video_path,
        output_path,
        output_filename,
    )

    return {
        "success": True,
        "message": "AI subject tracking started.",
        "job_id": job_id,
        "status": "queued",
        "progress": 0,
    }

@router.post("/track/{video_id}")
def create_subject_tracked_reframe(
    video_id: str,
    db: Session = Depends(get_db),
):
    video = db.get(Video, video_id)

    if not video:
        raise HTTPException(
            status_code=404,
            detail="Video not found.",
        )

    video_path = Path(video.file_path).resolve()

    if video_path.parent != UPLOAD_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid video file path.",
        )

    if not video_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Video file not found.",
        )

    output_filename = f"{uuid4()}.mp4"
    output_path = REFRAMED_DIR / output_filename

    try:
        result = create_subject_tracked_video(
            str(video_path),
            str(output_path),
        )

        return {
            "success": True,
            "message": "AI subject tracking completed successfully.",
            "video": {
                "video_id": video_id,
                "filename": output_filename,
                "width": result["width"],
                "height": result["height"],
                "resolution": result["resolution"],
                "size_bytes": result["size_bytes"],
                "detected_frames": result["detected_frames"],
                "total_frames": result["total_frames"],
                "processing_started_at": result["processing_started_at"],
                "processing_completed_at": result["processing_completed_at"],
                "processing_time_seconds": result["processing_time_seconds"],
                "stream_url": (
                    f"/api/reframe/{output_filename}/stream"
                ),
                "download_url": (
                    f"/api/reframe/{output_filename}/download"
                ),
            },
        }

    except Exception as exc:
        output_path.unlink(missing_ok=True)

        logger.exception("AI subject tracking failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to create subject-tracked video.",
        ) from exc

@router.get("/track/status/{job_id}")
def get_subject_tracking_status(job_id: str):
    job = get_tracking_job(job_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Tracking job not found.",
        )

    return {
        "success": True,
        "job": job,
    }
    
def get_reframed_file(filename: str) -> Path:
    if (
        Path(filename).name != filename
        or not filename.lower().endswith(".mp4")
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid filename.",
        )

    file_path = (REFRAMED_DIR / filename).resolve()

    if file_path.parent != REFRAMED_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid file path.",
        )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Reframed video not found.",
        )

    return file_path


@router.get("/{filename}/stream")
def stream_reframed_video(filename: str):
    file_path = get_reframed_file(filename)

    return FileResponse(
        path=str(file_path),
        media_type="video/mp4",
    )


@router.get("/{filename}/download")
def download_reframed_video(filename: str):
    file_path = get_reframed_file(filename)

    return FileResponse(
        path=str(file_path),
        media_type="video/mp4",
        filename=filename,
    )