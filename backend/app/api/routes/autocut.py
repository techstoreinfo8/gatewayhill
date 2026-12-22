
import os
import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.video import Video
from app.services.autocut_service import analyze_scenes
from app.services.storage import download_file


router = APIRouter(prefix="/api/autocut", tags=["AI AutoCut"])


@router.post("/analyze/{video_id}")
def analyze_video_for_autocut(
    video_id: str,
    clip_duration_seconds: int = 15,
    db: Session = Depends(get_db),
):
    video = db.query(Video).filter(Video.id == video_id).first()

    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")

    if not video.file_path or not video.file_path.startswith("videos/"):
        raise HTTPException(
            status_code=400,
            detail="Invalid video storage path.",
        )

    if not video.duration_seconds or video.duration_seconds <= 0:
        raise HTTPException(
            status_code=400,
            detail="Video duration is unavailable.",
        )

    if video.duration_seconds > 900:
        raise HTTPException(
            status_code=400,
            detail="AI AutoCut currently supports videos up to 15 minutes.",
        )

    temp_path = None

    try:
        suffix = Path(video.original_filename).suffix or ".mp4"

        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False,
        ) as temp_file:
            temp_path = temp_file.name

        download_file(video.file_path, temp_path)

        candidates = analyze_scenes(
            input_path=temp_path,
            duration_seconds=video.duration_seconds,
            min_clip_seconds=min(
                clip_duration_seconds,
                video.duration_seconds,
            ),
            max_clip_seconds=clip_duration_seconds,
        )

        return {
            "success": True,
            "video_id": video.id,
            "video_name": video.original_filename,
            "total_scenes": len(candidates),
            "candidates": candidates,
            "message": (
                "Scene analysis completed."
                if candidates
                else "No significant scene changes detected."
            ),
        }

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"AutoCut analysis failed: {str(exc)}",
        )

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
