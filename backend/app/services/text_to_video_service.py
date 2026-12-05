
import subprocess
import uuid
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[2]
TEXT_TO_VIDEO_DIR = BASE_DIR / "generated" / "text_to_video"
TEXT_TO_VIDEO_DIR.mkdir(parents=True, exist_ok=True)



def generate_demo_video(prompt: str) -> dict:
    if not prompt or not prompt.strip():
        raise ValueError("Video prompt cannot be empty.")

    if len(prompt) > 2000:
        raise ValueError("Prompt cannot exceed 2,000 characters.")

    video_id = str(uuid.uuid4())
    output_path = TEXT_TO_VIDEO_DIR / f"{video_id}.mp4"

    # Demo provider: creates a placeholder video, not AI-generated footage.
    safe_prompt = prompt.strip().replace("\r", " ").replace("\n", " ")[:180]

    # Escape characters that have special meaning in FFmpeg filter syntax.
    escaped_prompt = (
        safe_prompt
        .replace("\\", "\\\\")
        .replace(":", "\\:")
        .replace("'", "\\'")
        .replace("%", "\\%")
        .replace(",", "\\,")
        .replace("[", "\\[")
        .replace("]", "\\]")
        .replace(";", "\\;")
    )

    command = [
        "ffmpeg",
        "-y",
        "-f", "lavfi",
        "-i", "color=c=0x101624:s=1280x720:r=24:d=5",
        "-vf",
        (
            "drawtext="
            "fontfile='C\\:/Windows/Fonts/arial.ttf':"
            f"text='{escaped_prompt}':"
            "fontcolor=white:fontsize=28:"
            "x=(w-text_w)/2:y=(h-text_h)/2:"
            "box=1:boxcolor=black@0.5:boxborderw=24"
        ),
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(output_path),
    ]

    try:
        subprocess.run(
            command,
            check=True,
            capture_output=True,
            text=True,
        )

        if not output_path.is_file() or output_path.stat().st_size == 0:
            raise RuntimeError("Demo video generation produced no output.")

        return {
            "video_id": video_id,
            "filename": output_path.name,
            "file_path": str(output_path),
            "size_bytes": output_path.stat().st_size,
            "duration_seconds": 5,
            "provider": "demo",
        }

    except Exception as exc:
        output_path.unlink(missing_ok=True)

        if isinstance(exc, subprocess.CalledProcessError):
            raise RuntimeError(
                f"FFmpeg video generation failed: {exc.stderr[-2000:]}"
            ) from exc

        raise
