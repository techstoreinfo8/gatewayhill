
import logging
import shutil
import tempfile
from pathlib import Path
from uuid import uuid4

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    BackgroundTasks,
)
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.job_runner import clip_processing_lock
from app.models import Video
from app.services.tracking_jobs import (
    create_tracking_job,
    update_tracking_job,
    get_tracking_job,
)
from app.services.video_reframer import create_vertical_video
from app.services.subject_tracker import create_subject_tracked_video
from app.services.storage import (
    download_file,
    upload_file,
    create_presigned_url,
    delete_file,
)
from app.services.video_reframer import create_vertical_video
from app.services.subject_tracker import create_subject_tracked_video

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/reframe",
    tags=["Smart Reframing"],
)


def download_source_video(video):
    if not video.file_path.startswith("videos/"):
        raise ValueError("Invalid video storage reference.")

    temp_dir = tempfile.mkdtemp()
    video_path = Path(temp_dir) / video.saved_filename

    try:
        download_file(video.file_path, video_path)
        return temp_dir, video_path
    except Exception:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise


def process_tracking_job(
    job_id: str,
    video_id: str,
    video_path: Path,
    output_path: Path,
    output_filename: str,
    temp_dir: str,
):
    object_key = f"reframed/{output_filename}"
    uploaded = False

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

        with clip_processing_lock:
            result = create_subject_tracked_video(
                str(video_path),
                str(output_path),
                progress_callback=report_progress,
            )

            upload_file(
                str(output_path),
                object_key,
                content_type="video/mp4",
            )
            uploaded = True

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
        logger.exception("Background AI subject tracking failed")

        if uploaded:
            try:
                delete_file(object_key)
            except Exception:
                logger.exception("Unable to remove failed tracking output")

        update_tracking_job(
            job_id,
            {
                "status": "failed",
                "stage": "failed",
                "error": "Unable to create subject-tracked video.",
            },
        )

    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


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

    temp_dir = None
    output_filename = f"{uuid4()}.mp4"
    object_key = f"reframed/{output_filename}"
    uploaded = False

    try:
        with clip_processing_lock:
            temp_dir, video_path = download_source_video(video)
            output_path = Path(temp_dir) / output_filename

            result = create_vertical_video(
                str(video_path),
                str(output_path),
            )

            upload_file(
                str(output_path),
                object_key,
                content_type="video/mp4",
            )
            uploaded = True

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
                "stream_url": f"/api/reframe/{output_filename}/stream",
                "download_url": f"/api/reframe/{output_filename}/download",
            },
        }

    except Exception as exc:
        if uploaded:
            try:
                delete_file(object_key)
            except Exception:
                logger.exception("Unable to remove failed reframed video")

        logger.exception("Video reframing failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to create vertical video.",
        ) from exc

    finally:
        if temp_dir:
            shutil.rmtree(temp_dir, ignore_errors=True)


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

    temp_dir = None

    try:
        temp_dir, video_path = download_source_video(video)

        output_filename = f"{uuid4()}.mp4"
        output_path = Path(temp_dir) / output_filename

        job_id = create_tracking_job(video_id)

        background_tasks.add_task(
            process_tracking_job,
            job_id,
            video_id,
            video_path,
            output_path,
            output_filename,
            temp_dir,
        )

        return {
            "success": True,
            "message": "AI subject tracking started.",
            "job_id": job_id,
            "status": "queued",
            "progress": 0,
        }

    except Exception as exc:
        if temp_dir:
            shutil.rmtree(temp_dir, ignore_errors=True)

        logger.exception("Unable to start subject tracking")

        raise HTTPException(
            status_code=500,
            detail="Unable to start subject tracking.",
        ) from exc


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

    temp_dir = None
    output_filename = f"{uuid4()}.mp4"
    object_key = f"reframed/{output_filename}"
    uploaded = False

    try:
        temp_dir, video_path = download_source_video(video)
        output_path = Path(temp_dir) / output_filename

        with clip_processing_lock:
            result = create_subject_tracked_video(
                str(video_path),
                str(output_path),
            )

            upload_file(
                str(output_path),
                object_key,
                content_type="video/mp4",
            )
            uploaded = True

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
                "stream_url": f"/api/reframe/{output_filename}/stream",
                "download_url": f"/api/reframe/{output_filename}/download",
            },
        }

    except Exception as exc:
        if uploaded:
            try:
                delete_file(object_key)
            except Exception:
                logger.exception("Unable to remove failed tracking output")

        logger.exception("AI subject tracking failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to create subject-tracked video.",
        ) from exc

    finally:
        if temp_dir:
            shutil.rmtree(temp_dir, ignore_errors=True)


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


def get_reframed_object_key(filename: str) -> str:
    if (
        Path(filename).name != filename
        or not filename.lower().endswith(".mp4")
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid filename.",
        )

    return f"reframed/{filename}"


@router.get("/{filename}/stream")
def stream_reframed_video(filename: str):
    object_key = get_reframed_object_key(filename)

    try:
        return RedirectResponse(
            url=create_presigned_url(object_key, expires_in=3600),
            status_code=307,
        )
    except Exception as exc:
        logger.exception("Unable to generate reframed video link")
        raise HTTPException(
            status_code=500,
            detail="Unable to stream reframed video.",
        ) from exc


@router.get("/{filename}/download")
def download_reframed_video(filename: str):
    object_key = get_reframed_object_key(filename)

    try:
        return RedirectResponse(
            url=create_presigned_url(
                object_key,
                expires_in=3600,
                download_filename=filename,
            ),
            status_code=307,
        )
    except Exception as exc:
        logger.exception("Unable to generate reframed download link")
        raise HTTPException(
            status_code=500,
            detail="Unable to download reframed video.",
        ) from exc
