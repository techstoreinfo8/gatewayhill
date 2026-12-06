import os
from app.services.video_metadata import extract_video_metadata
from pathlib import Path

from uuid import uuid4

from fastapi import FastAPI, File, HTTPException, UploadFile, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.core.database import Base, engine, get_db
from app.models import Video, Clip
from app.api.routes.clips import router as clips_router
from app.api.routes.captions import router as captions_router
from app.api.routes.reframe import router as reframe_router
from app.api.routes.ai_assistant import router as ai_assistant_router

app = FastAPI(
    title="GatewayHill AI Studio API",
    description="AI-powered video and content creation platform",
    version="1.0.0",
)

app.include_router(clips_router)
app.include_router(captions_router)
app.include_router(reframe_router)
app.include_router(ai_assistant_router)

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
    destination = UPLOAD_DIR / saved_filename
    total_size = 0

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
        metadata = extract_video_metadata(str(destination))
        video = Video(
            id=video_id,
            original_filename=file.filename or "video",
            saved_filename=saved_filename,
            file_path=str(destination),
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

    except HTTPException:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise

    except Exception as exc:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail="Unable to save video or its database record.",
        ) from exc

    finally:
        await file.close()

    return {
        "success": True,
        "message": "Video uploaded successfully.",
        "video": {
            "id": video_id,
            "original_filename": file.filename,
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

    file_path = Path(video.file_path).resolve()
    upload_directory = UPLOAD_DIR.resolve()

    # Ensure the requested file belongs to the uploads directory.
    if file_path.parent != upload_directory:
        raise HTTPException(
            status_code=403,
            detail="Invalid video file path.",
        )

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Video file not found.",
        )

    media_type = (
        "video/mp4"
        if file_path.suffix.lower() == ".mp4"
        else "video/quicktime"
    )

    return FileResponse(
        path=str(file_path),
        media_type=media_type,
    )

from app.api.routes.voiceover import router as voiceover_router

app.include_router(voiceover_router)

from app.api.routes.text_to_video import router as text_to_video_router
from app.api.routes.image_studio import router as image_studio_router

app.include_router(text_to_video_router)
app.include_router(image_studio_router)