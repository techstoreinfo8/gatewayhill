
import logging
from pathlib import Path


from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from fastapi.responses import Response

from app.core.database import get_db
from app.models import Video
from app.services.caption_service import generate_captions, format_srt

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/captions",
    tags=["Auto Captions"],
)

BASE_DIR = Path(__file__).resolve().parents[3]
UPLOAD_DIR = BASE_DIR / "uploads"


@router.post("/generate/{video_id}")
def create_captions(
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

    try:
        result = generate_captions(str(video_path))

        return {
            "success": True,
            "video_id": video_id,
            "language": result["language"],
            "language_probability": result["language_probability"],
            "total_segments": result["total_segments"],
            "captions": result["captions"],
        }

    except Exception as exc:
        logger.exception("Caption generation failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to generate captions.",
        ) from exc
@router.post("/download-srt/{video_id}")
def download_srt(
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

    try:
        result = generate_captions(str(video_path))

        srt_content = format_srt(result["captions"])

        if not srt_content.strip():
            raise HTTPException(
                status_code=422,
                detail="No captions available to export.",
            )

        return Response(
            content="\ufeff" + srt_content,
            media_type="application/x-subrip; charset=utf-8",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{video_id}.srt"'
                )
            },
        )

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception("SRT export failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to export SRT subtitles.",
        ) from exc