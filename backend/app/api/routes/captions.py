
import logging
import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from fastapi.responses import Response

from app.core.database import get_db
from app.models import Video
from app.services.caption_service import generate_captions, format_srt
from app.services.storage import download_file

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/captions",
    tags=["Auto Captions"],
)


def get_video_from_storage(video):
    if not video.file_path.startswith("videos/"):
        raise HTTPException(
            status_code=400,
            detail="Video storage reference is invalid.",
        )

    temp_dir = tempfile.TemporaryDirectory()
    video_path = Path(temp_dir.name) / video.saved_filename

    try:
        download_file(video.file_path, video_path)
    except Exception:
        temp_dir.cleanup()
        raise

    return temp_dir, video_path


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

    temp_dir = None

    try:
        temp_dir, video_path = get_video_from_storage(video)

        result = generate_captions(str(video_path))
        print("CAPTIONS GENERATED:", result["total_segments"])

        return {
            "success": True,
            "video_id": video_id,
            "language": result["language"],
            "language_probability": result["language_probability"],
            "total_segments": result["total_segments"],
            "captions": result["captions"],
        }

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception("Caption generation failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to generate captions.",
        ) from exc

    finally:
        if temp_dir:
            temp_dir.cleanup()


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

    temp_dir = None

    try:
        temp_dir, video_path = get_video_from_storage(video)

        result = generate_captions(str(video_path))
        print("CAPTIONS GENERATED:", result["total_segments"])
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

    finally:
        if temp_dir:
            temp_dir.cleanup()
