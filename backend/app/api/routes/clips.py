from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Video, Clip
from app.schemas.clip import ClipCreateRequest
from app.services.video_clipper import create_video_clip


router = APIRouter(
    prefix="/api/clips",
    tags=["Video Clips"],
)

BASE_DIR = Path(__file__).resolve().parents[3]
UPLOAD_DIR = BASE_DIR / "uploads"
PROCESSED_DIR = BASE_DIR / "processed"

PROCESSED_DIR.mkdir(parents=True, exist_ok=True)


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

    source_path = Path(video.file_path).resolve()

    if source_path.parent != UPLOAD_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid original video path.",
        )

    if not source_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Original video file is missing.",
        )

    if video.duration_seconds is not None:
        if request.end_seconds > video.duration_seconds:
            raise HTTPException(
                status_code=400,
                detail="Clip end time exceeds original video duration.",
            )

    clip_id = str(uuid4())
    filename = f"{clip_id}.mp4"
    output_path = PROCESSED_DIR / filename

    try:
        result = create_video_clip(
            input_path=str(source_path),
            output_path=str(output_path),
            start_seconds=request.start_seconds,
            end_seconds=request.end_seconds,
        )

        clip = Clip(
            id=clip_id,
            video_id=video.id,
            filename=filename,
            file_path=result["file_path"],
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
        output_path.unlink(missing_ok=True)
        raise

    except Exception as exc:
        db.rollback()
        output_path.unlink(missing_ok=True)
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

    file_path = Path(clip.file_path).resolve()

    if file_path.parent != PROCESSED_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid clip file path.",
        )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Clip file not found.",
        )

    return FileResponse(
        path=str(file_path),
        media_type="video/mp4",
    )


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

    file_path = Path(clip.file_path).resolve()

    if file_path.parent != PROCESSED_DIR.resolve():
        raise HTTPException(
            status_code=403,
            detail="Invalid clip file path.",
        )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Clip file not found.",
        )

    return FileResponse(
        path=str(file_path),
        media_type="video/mp4",
        filename=clip.filename,
    )