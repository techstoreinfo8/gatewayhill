
import json
import logging
import re
import tempfile
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.services.slideshow_service import create_slideshow
from app.services.slideshow_overlay_service import create_overlay
from app.services.storage import upload_file, create_presigned_url

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/slideshows", tags=["Slideshows"])

MAX_PHOTOS = 20
MAX_PHOTO_SIZE = 20 * 1024 * 1024
MAX_MUSIC_SIZE = 50 * 1024 * 1024

ALLOWED_PHOTO_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}


@router.post("/create")
async def generate_slideshow(
    photos: list[UploadFile] = File(...),
    duration: int = Form(3),
    music: UploadFile | None = File(None),
    music_volume: int = Form(50),
    custom_text: str = Form(""),
    text_color: str = Form("#ffffff"),
    text_size: int = Form(36),
    text_position: str = Form("bottom"),
    stickers_json: str = Form("[]"),
):
    if not 1 <= len(photos) <= MAX_PHOTOS:
        raise HTTPException(
            status_code=400,
            detail="Upload between 1 and 20 photos.",
        )

    if duration not in (2, 3, 4, 5, 7, 10):
        raise HTTPException(status_code=400, detail="Invalid photo duration.")

    if not 0 <= music_volume <= 100:
        raise HTTPException(status_code=400, detail="Invalid music volume.")

    if len(custom_text) > 100:
        raise HTTPException(status_code=400, detail="Text must be 100 characters or fewer.")

    if not re.fullmatch(r"#[0-9a-fA-F]{6}", text_color):
        raise HTTPException(status_code=400, detail="Invalid text color.")

    if not 18 <= text_size <= 72:
        raise HTTPException(status_code=400, detail="Invalid text size.")

    if text_position not in ("top", "center", "bottom"):
        raise HTTPException(status_code=400, detail="Invalid text position.")

    for photo in photos:
        if photo.content_type not in ALLOWED_PHOTO_TYPES:
            raise HTTPException(
                status_code=400,
                detail="Only JPG, PNG, and WebP photos are allowed.",
            )

    if music and music.content_type not in {
        "audio/mpeg",
        "audio/mp3",
        "audio/wav",
        "audio/x-wav",
        "audio/mp4",
        "audio/aac",
    }:
        raise HTTPException(
            status_code=400,
            detail="Unsupported music format.",
        )

    slideshow_id = str(uuid4())
    object_key = f"slideshows/{slideshow_id}.mp4"

    try:
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)

            image_paths = []
            photo_extensions = {
                "image/jpeg": ".jpg",
                "image/png": ".png",
                "image/webp": ".webp",
            }

            for index, photo in enumerate(photos):
                image_path = temp_path / (
                    f"photo_{index}{photo_extensions[photo.content_type]}"
                )

                total_size = 0

                with image_path.open("wb") as image_file:
                    while True:
                        chunk = await photo.read(1024 * 1024)

                        if not chunk:
                            break

                        total_size += len(chunk)

                        if total_size > MAX_PHOTO_SIZE:
                            raise HTTPException(
                                status_code=413,
                                detail="Each photo must be 20 MB or smaller.",
                            )

                        image_file.write(chunk)

                image_paths.append(str(image_path))

            music_path = None

            if music:
                music_path = str(temp_path / "music_upload")
                total_size = 0

                with Path(music_path).open("wb") as music_file:
                    while True:
                        chunk = await music.read(1024 * 1024)

                        if not chunk:
                            break

                        total_size += len(chunk)

                        if total_size > MAX_MUSIC_SIZE:
                            raise HTTPException(
                                status_code=413,
                                detail="Music file must be 50 MB or smaller.",
                            )

                        music_file.write(chunk)
        
            try:
                stickers = json.loads(stickers_json)
            except json.JSONDecodeError:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid sticker data.",
                )

            if not isinstance(stickers, list) or len(stickers) > 30:
                raise HTTPException(
                    status_code=400,
                    detail="Maximum 30 stickers are allowed.",
                )

            allowed_stickers = {
                "arrow_right", "arrow_up", "arrow_down",
                "like", "thumbs_up", "follow", "subscribe",
                "comment", "share", "fire", "tap_here",
                "shop_now", "link_below", "love", "wow",
                "trending", "clap", "laugh", "get_yours",
                "featured", "celebrate", "sparkles", "hundred",
            }

            for sticker in stickers:
                if not isinstance(sticker, dict):
                    raise HTTPException(
                        status_code=400,
                        detail="Invalid sticker.",
                    )

                if sticker.get("type") not in allowed_stickers:
                    raise HTTPException(
                        status_code=400,
                        detail="Unsupported sticker.",
                    )

                try:
                    x = float(sticker["x"])
                    y = float(sticker["y"])
                except (KeyError, TypeError, ValueError):
                    raise HTTPException(
                        status_code=400,
                        detail="Invalid sticker position.",
                    )

                if not 0 <= x <= 1 or not 0 <= y <= 1:
                    raise HTTPException(
                        status_code=400,
                        detail="Sticker position is out of range.",
                    )

            has_overlay = bool(custom_text.strip() or stickers)


            overlay_path = None

            if has_overlay:
                overlay_path = str(temp_path / "overlay.png")

                create_overlay(
    output_path=overlay_path,
    custom_text=custom_text.strip(),
    text_color=text_color,
    text_size=text_size,
    text_position=text_position,
    stickers=stickers,
)

            output_path = temp_path / "slideshow.mp4"
            logger.info(
            "SLIDESHOW: Starting FFmpeg processing. Photos=%s, duration=%s",
            len(image_paths),
            duration,
            )
            result = create_slideshow(
                image_paths=image_paths,
                output_path=str(output_path),
                image_duration=duration,
                music_path=music_path,
                music_volume=music_volume / 100,
                overlay_path=overlay_path,
            )
            logger.info(
            "SLIDESHOW: FFmpeg completed. Output size=%s bytes",
             output_path.stat().st_size,
            )
            upload_file(
                str(output_path),
                object_key,
                "video/mp4",
            )

        video_url = create_presigned_url(
            object_key,
            expires_in=3600,
        )

        return {
            "id": slideshow_id,
            "filename": f"slideshow_{slideshow_id}.mp4",
            "duration_seconds": result["duration_seconds"],
            "size_bytes": result["size_bytes"],
            "video_url": video_url,
        }

    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Slideshow generation failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to generate slideshow video.",
        ) from exc
    finally:
        for photo in photos:
            await photo.close()

        if music:
            await music.close()
