from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.services.voiceover import generate_voiceover, VOICEOVER_DIR


router = APIRouter(prefix="/api/voiceover", tags=["AI Voiceover"])


class VoiceoverRequest(BaseModel):
    text: str = Field(min_length=1, max_length=10000)
    voice: str = Field(default="zira")
    speed: int = Field(default=0, ge=-5, le=5)


@router.post("/generate")
def create_voiceover(request: VoiceoverRequest):
    try:
        result = generate_voiceover(
            text=request.text,
            voice=request.voice,
            speed=request.speed,
        )

        return {
            "success": True,
            "message": "Voiceover generated successfully.",
            "audio": {
                "audio_id": result["audio_id"],
                "filename": result["filename"],
                "voice": result["voice"],
                "speed": result["speed"],
                "size_bytes": result["size_bytes"],
                "preview_url": f"/api/voiceover/{result['audio_id']}/preview",
                "download_url": f"/api/voiceover/{result['audio_id']}/download",
            },
        }

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate voiceover.",
        ) from exc


def get_audio_file(audio_id: str) -> Path:
    try:
        valid_id = str(UUID(audio_id))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid audio ID.")

    audio_path = (VOICEOVER_DIR / f"{valid_id}.mp3").resolve()

    if audio_path.parent != VOICEOVER_DIR.resolve():
        raise HTTPException(status_code=403, detail="Invalid audio path.")

    if not audio_path.is_file():
        raise HTTPException(status_code=404, detail="Audio file not found.")

    return audio_path


@router.get("/{audio_id}/preview")
def preview_voiceover(audio_id: str):
    audio_path = get_audio_file(audio_id)

    return FileResponse(
        path=str(audio_path),
        media_type="audio/mpeg",
        headers={
            "Content-Disposition": f'inline; filename="{audio_path.name}"'
        },
    )

@router.get("/{audio_id}/download")
def download_voiceover(audio_id: str):
    audio_path = get_audio_file(audio_id)

    return FileResponse(
        path=str(audio_path),
        media_type="audio/mpeg",
        filename=audio_path.name,
        headers={"Content-Disposition": f'attachment; filename="{audio_path.name}"'},
    )
