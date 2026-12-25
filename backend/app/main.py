import time
import logging
logger = logging.getLogger(__name__)
import os
import shutil
import subprocess
import tempfile

from starlette.background import BackgroundTask
from app.services.video_metadata import extract_video_metadata
from pathlib import Path

from uuid import uuid4
from app.services.storage import (
    upload_file,
    download_file,
    create_presigned_url,
    delete_file,
)
from fastapi import FastAPI, File, HTTPException, UploadFile, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.core.database import Base, engine, get_db
from app.services.job_runner import clip_processing_lock
from app.models import Video, Clip
from app.api.routes.clips import router as clips_router
from app.api.routes.captions import router as captions_router
from app.api.routes.reframe import router as reframe_router
from app.api.routes.ai_assistant import router as ai_assistant_router
from app.api.routes.slideshow import router as slideshow_router

app = FastAPI(
    title="GatewayHill AI Studio API",
    description="AI-powered video and content creation platform",
    version="1.0.0",
)

app.include_router(clips_router)
app.include_router(captions_router)
app.include_router(reframe_router)
app.include_router(ai_assistant_router)
app.include_router(slideshow_router)

FRONTEND_URL = os.getenv("FRONTEND_URL", "")

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

if FRONTEND_URL:
    ALLOWED_ORIGINS.append(FRONTEND_URL.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".mp4", ".mov"}
MAX_FILE_SIZE = 500 * 1024 * 1024


@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)


@app.get("/")
def root():
    return {
        "success": True,
        "application": "GatewayHill AI Studio",
        "message": "Welcome to GatewayHill AI Studio API",
        "version": "1.0.0",
    }


@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "status": "healthy",
        "service": "GatewayHill Backend",
    }



@app.post("/api/videos/upload")
async def upload_video(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only MP4 and MOV videos are supported.",
        )

    content_type = file.content_type or ""

    if content_type not in {
        "video/mp4",
        "video/quicktime",
        "application/octet-stream",
    }:
        raise HTTPException(
            status_code=400,
            detail="Invalid video content type.",
        )

    video_id = str(uuid4())
    saved_filename = f"{video_id}{extension}"
    object_key = f"videos/{saved_filename}"
    destination = UPLOAD_DIR / saved_filename
    total_size = 0
    uploaded_to_storage = False
    upload_started = time.perf_counter()
    disk_started = time.perf_counter()

    try:
        with destination.open("wb") as output:
            while chunk := await file.read(1024 * 1024):
                total_size += len(chunk)

                if total_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="Video exceeds the 500 MB upload limit.",
                    )


                output.write(chunk)

        logger.info(
            "UPLOAD TIMING | local disk write: %.2f seconds",
            time.perf_counter() - disk_started,
        )

        metadata_started = time.perf_counter()
        metadata = extract_video_metadata(str(destination))

        logger.info(
            "UPLOAD TIMING | metadata extraction: %.2f seconds",
            time.perf_counter() - metadata_started,
        )

        storage_started = time.perf_counter()
        upload_file(
            str(destination),
            object_key,
            content_type=(
                "video/mp4" if extension == ".mp4"
                else "video/quicktime"
            ),
        )

        logger.info(
            "UPLOAD TIMING | Supabase transfer: %.2f seconds",
            time.perf_counter() - storage_started,
        )

        uploaded_to_storage = True


        video = Video(
            id=video_id,
            original_filename=file.filename or "video",
            saved_filename=saved_filename,
            file_path=object_key,
            size_bytes=total_size,
            status="uploaded",
            duration_seconds=metadata["duration_seconds"],
            width=metadata["width"],
            height=metadata["height"],
            resolution=metadata["resolution"],
            frame_rate=metadata["frame_rate"],
            video_codec=metadata["video_codec"],
            audio_codec=metadata["audio_codec"],
            format=metadata["format"],
        )

        db.add(video)
        db.commit()
        db.refresh(video)

        logger.info(
            "UPLOAD TIMING | total: %.2f seconds | size: %.2f MB",
            time.perf_counter() - upload_started,
            total_size / (1024 * 1024),
        )

    except HTTPException:
        db.rollback()
        if uploaded_to_storage:
            delete_file(object_key)
        raise

    except Exception as exc:
        logger.exception("Video upload failed")
        db.rollback()
        if uploaded_to_storage:
            try:
                delete_file(object_key)
            except Exception:
                pass

        raise HTTPException(
            status_code=500,
            detail="Unable to upload video to storage or save its database record.",
        ) from exc

    finally:
        destination.unlink(missing_ok=True)
        await file.close()

    return {
        "success": True,
        "message": "Video uploaded successfully.",
        "video": {
            "id": video_id,
            "original_filename": video.original_filename,
            "saved_filename": saved_filename,
            "size_bytes": total_size,
            "status": "uploaded",
            "duration_seconds": video.duration_seconds,
            "width": video.width,
            "height": video.height,
            "resolution": video.resolution,
            "frame_rate": video.frame_rate,
            "video_codec": video.video_codec,
            "audio_codec": video.audio_codec,
            "format": video.format,
        },
    }


@app.get("/api/videos")
def get_videos(db: Session = Depends(get_db)):
    videos = db.scalars(
        select(Video).order_by(Video.created_at.desc())
    ).all()

    return {
        "success": True,
        "total": len(videos),
        "videos": [
            {
                "id": video.id,
                "original_filename": video.original_filename,
                "saved_filename": video.saved_filename,
                "size_bytes": video.size_bytes,
                "status": video.status,
                "duration_seconds": video.duration_seconds,
                "width": video.width,
                "height": video.height,
                "resolution": video.resolution,
                "frame_rate": video.frame_rate,
                "video_codec": video.video_codec,
                "audio_codec": video.audio_codec,
                "format": video.format,
                "created_at": video.created_at.isoformat(),
            }
            for video in videos
        ],
    }



@app.delete("/api/videos/{video_id}")
def delete_video(
    video_id: str,
    db: Session = Depends(get_db),
):
    video = db.get(Video, video_id)

    if not video:
        raise HTTPException(
            status_code=404,
            detail="Project not found.",
        )

    clips = db.scalars(
        select(Clip).where(Clip.video_id == video_id)
    ).all()

    def resolve_asset(storage_path, object_prefix, local_root):
        value = str(storage_path or "").strip()

        # New Supabase Storage object keys.
        if value.startswith(f"{object_prefix}/"):
            parts = value.replace("\\", "/").split("/")

            if any(part in {"", ".", ".."} for part in parts[1:]):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid storage reference.",
                )

            return ("storage", value)

        # Legacy files stored locally on the backend.
        local_path = Path(value).resolve()
        allowed_root = Path(local_root).resolve()

        try:
            local_path.relative_to(allowed_root)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="Local file is outside the permitted storage directory.",
            )

        if local_path == allowed_root:
            raise HTTPException(
                status_code=400,
                detail="Invalid local file reference.",
            )

        return ("local", local_path)

    # Validate all paths before deleting any files.
    assets = [
        resolve_asset(video.file_path, "videos", UPLOAD_DIR)
    ]

    assets.extend(
        resolve_asset(
            clip.file_path,
            "clips",
            BASE_DIR / "processed",
        )
        for clip in clips
    )

    # Delete files from their respective storage locations.
    try:
        for storage_type, target in assets:
            if storage_type == "storage":
                delete_file(target)
            else:
                target.unlink(missing_ok=True)

    except Exception as exc:
        logger.exception("Unable to delete project storage files")
        raise HTTPException(
            status_code=502,
            detail="Unable to delete project files. Database records were preserved.",
        ) from exc

    # Delete associated database records.
    try:
        for clip in clips:
            db.delete(clip)

        db.delete(video)
        db.commit()

    except Exception as exc:
        db.rollback()
        logger.exception("Unable to delete project database records")
        raise HTTPException(
            status_code=500,
            detail="Unable to delete project database records.",
        ) from exc

    return {
        "success": True,
        "message": "Project deleted successfully.",
        "video_id": video_id,
        "deleted_clips": len(clips),
    }



@app.get("/api/videos/{video_id}/stream")
def stream_video(
    video_id: str,
    db: Session = Depends(get_db),
):
    video = db.get(Video, video_id)

    if not video:
        raise HTTPException(
            status_code=404,
            detail="Video not found.",
        )

    if not video.file_path.startswith("videos/"):
        raise HTTPException(
            status_code=400,
            detail="Video storage reference is invalid.",
        )

    try:
        signed_url = create_presigned_url(
            video.file_path,
            expires_in=3600,
        )

        return RedirectResponse(
            url=signed_url,
            status_code=307,
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate video streaming link.",
        ) from exc



@app.get("/api/videos/{video_id}/audio")
def get_video_audio(
    video_id: str,
    db: Session = Depends(get_db),
):
    video = db.get(Video, video_id)

    if not video:
        raise HTTPException(
            status_code=404,
            detail="Video not found.",
        )

    if not video.file_path.startswith("videos/"):
        raise HTTPException(
            status_code=400,
            detail="Video storage reference is invalid.",
        )

    with clip_processing_lock:
        temp_dir = tempfile.mkdtemp(
            prefix="gatewayhill-audio-"
        )

        input_path = Path(temp_dir) / "input_video"
        output_path = Path(temp_dir) / "audio.wav"

        try:
            download_file(
                video.file_path,
                input_path,
            )

            probe = subprocess.run(
                [
                    "ffprobe",
                    "-v", "error",
                    "-show_entries", "stream=codec_type,codec_name",
                    "-of", "json",
                    str(input_path),
                ],
                capture_output=True,
                text=True,
                timeout=30,
                check=True,
            )

            logger.info(
                "Downloaded video streams: %s",
                probe.stdout,
            )

            import json

            streams = json.loads(
                probe.stdout or "{}"
            ).get("streams", [])

            has_audio = any(
                stream.get("codec_type") == "audio"
                for stream in streams
            )

            if not has_audio:
                raise HTTPException(
                    status_code=400,
                    detail="This video does not contain an audio track.",
                )

            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i", str(input_path),
                    "-vn",
                    "-ac", "1",
                    "-ar", "16000",
                    "-c:a", "pcm_s16le",
                    str(output_path),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
                text=True,
                timeout=300,
            )

            if not output_path.exists():
                raise RuntimeError("Audio extraction failed.")

            return FileResponse(
                path=output_path,
                media_type="audio/wav",
                filename="audio.wav",
                background=BackgroundTask(
                    shutil.rmtree,
                    temp_dir,
                    ignore_errors=True,
                ),
            )

        except Exception as exc:
            shutil.rmtree(
                temp_dir,
                ignore_errors=True,
            )

            if isinstance(exc, HTTPException):
                raise

            if isinstance(exc, subprocess.CalledProcessError):
                logger.error(
                    "FFmpeg error details: %s",
                    exc.stderr,
                )

            logger.exception(
                "Audio extraction failed for video %s",
                video_id,
            )

            raise HTTPException(
                status_code=500,
                detail="Unable to extract video audio.",
            ) from exc

from app.api.routes.voiceover import router as voiceover_router

app.include_router(voiceover_router)

from app.api.routes.text_to_video import router as text_to_video_router
from app.api.routes.image_studio import router as image_studio_router
from app.api.routes.background_remover import router as background_remover_router
app.include_router(text_to_video_router)
app.include_router(image_studio_router)
app.include_router(background_remover_router)
from app.api.routes.autocut import router as autocut_router
app.include_router(autocut_router)
