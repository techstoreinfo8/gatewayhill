
import logging
import tempfile
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Video, Clip
from app.schemas.clip import ClipCreateRequest
from app.services.job_runner import clip_processing_lock
from app.services.video_clipper import create_video_clip
from app.services.animated_caption_service import (
    create_ass_subtitles,
    check_ass_support,
)
from app.services.video_metadata import extract_video_metadata
from app.services.storage import (
    download_file,
    upload_file,
    create_presigned_url,
    delete_file,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/clips",
    tags=["Video Clips"],
)


@router.post("/create")
def create_clip(
    request: ClipCreateRequest,
    db: Session = Depends(get_db),
):
    video = db.get(Video, request.video_id)

    if not video:
        raise HTTPException(
            status_code=404,
            detail="Original video not found.",
        )

    if not video.file_path.startswith("videos/"):
        raise HTTPException(
            status_code=400,
            detail="Original video storage reference is invalid.",
        )

    if video.duration_seconds is not None:
        if request.end_seconds > video.duration_seconds:
            raise HTTPException(
                status_code=400,
                detail="Clip end time exceeds original video duration.",
            )

    clip_id = str(uuid4())
    filename = f"{clip_id}.mp4"
    object_key = f"clips/{filename}"
    uploaded_to_storage = False

    try:
        with clip_processing_lock:
            with tempfile.TemporaryDirectory() as temp_dir:
                temp_path = Path(temp_dir)
                source_path = temp_path / video.saved_filename
                output_path = temp_path / filename

                download_file(video.file_path, source_path)

                subtitle_path = None

                if request.captions or request.text_overlays:
                    if not check_ass_support():
                        raise HTTPException(
                            status_code=503,
                            detail="Animated captions are unavailable in this FFmpeg build.",
                        )

                    metadata = extract_video_metadata(str(source_path))

                    if not metadata.get("width") or not metadata.get("height"):
                        raise HTTPException(
                            status_code=400,
                            detail="Unable to determine original video dimensions.",
                        )

                    subtitle_path = temp_path / "captions.ass"

                    create_ass_subtitles(
                        captions=[
                            caption.model_dump()
                            for caption in (request.captions or [])
                        ],
                        output_path=str(subtitle_path),
                        video_width=metadata["width"],
                        video_height=metadata["height"],
                        start_seconds=request.start_seconds,
                        end_seconds=request.end_seconds,
                        remove_start_seconds=request.remove_start_seconds,
                        remove_end_seconds=request.remove_end_seconds,
                        font_size=request.caption_font_size,
                        caption_color=request.caption_color,
                        text_overlays=[
                            overlay.model_dump()
                            for overlay in request.text_overlays
                        ],
                    )

                result = create_video_clip(
                    input_path=str(source_path),
                    output_path=str(output_path),
                    start_seconds=request.start_seconds,
                    end_seconds=request.end_seconds,
                    remove_start_seconds=request.remove_start_seconds,
                    remove_end_seconds=request.remove_end_seconds,
                    subtitle_path=(
                        str(subtitle_path) if subtitle_path else None
                    ),
                )

                upload_file(
                    str(output_path),
                    object_key,
                    content_type="video/mp4",
                )
                uploaded_to_storage = True

                clip = Clip(
                    id=clip_id,
                    video_id=video.id,
                    filename=filename,
                    file_path=object_key,
                    start_seconds=request.start_seconds,
                    end_seconds=request.end_seconds,
                    duration_seconds=result["duration_seconds"],
                    size_bytes=result["size_bytes"],
                    status="completed",
                )

                db.add(clip)
                db.commit()
                db.refresh(clip)

        return {
            "success": True,
            "message": "Video clip created successfully.",
            "clip": {
                "id": clip.id,
                "video_id": clip.video_id,
                "filename": clip.filename,
                "start_seconds": clip.start_seconds,
                "end_seconds": clip.end_seconds,
                "duration_seconds": clip.duration_seconds,
                "size_bytes": clip.size_bytes,
                "status": clip.status,
            },
        }

    except HTTPException:
        db.rollback()

        if uploaded_to_storage:
            delete_file(object_key)

        raise

    except Exception as exc:
        logger.exception("Clip creation failed")
        db.rollback()

        if uploaded_to_storage:
            try:
                delete_file(object_key)
            except Exception:
                pass

        raise HTTPException(
            status_code=500,
            detail="Unable to create or save video clip.",
        ) from exc


@router.get("")
def get_clips(db: Session = Depends(get_db)):
    clips = db.query(Clip).order_by(Clip.created_at.desc()).all()

    return {
        "success": True,
        "total": len(clips),
        "clips": [
            {
                "id": clip.id,
                "video_id": clip.video_id,
                "filename": clip.filename,
                "start_seconds": clip.start_seconds,
                "end_seconds": clip.end_seconds,
                "duration_seconds": clip.duration_seconds,
                "size_bytes": clip.size_bytes,
                "status": clip.status,
                "created_at": clip.created_at.isoformat(),
            }
            for clip in clips
        ],
    }


@router.get("/{clip_id}/stream")
def stream_clip(
    clip_id: str,
    db: Session = Depends(get_db),
):
    clip = db.get(Clip, clip_id)

    if not clip:
        raise HTTPException(
            status_code=404,
            detail="Clip not found.",
        )

    if not clip.file_path.startswith("clips/"):
        raise HTTPException(
            status_code=400,
            detail="Clip storage reference is invalid.",
        )

    try:
        signed_url = create_presigned_url(
            clip.file_path,
            expires_in=3600,
        )

        return RedirectResponse(
            url=signed_url,
            status_code=307,
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate clip streaming link.",
        ) from exc


@router.get("/{clip_id}/download")
def download_clip(
    clip_id: str,
    db: Session = Depends(get_db),
):
    clip = db.get(Clip, clip_id)

    if not clip:
        raise HTTPException(
            status_code=404,
            detail="Clip not found.",
        )

    if not clip.file_path.startswith("clips/"):
        raise HTTPException(
            status_code=400,
            detail="Clip storage reference is invalid.",
        )

    try:
        signed_url = create_presigned_url(
            clip.file_path,
            expires_in=3600,
            download_filename=clip.filename,
        )

        return RedirectResponse(
            url=signed_url,
            status_code=307,
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate clip download link.",
        ) from exc
