import subprocess
from pathlib import Path


def create_video_clip(
    input_path: str,
    output_path: str,
    start_seconds: float,
    end_seconds: float,
) -> dict:
    source = Path(input_path).resolve()
    destination = Path(output_path).resolve()

    if not source.is_file():
        raise FileNotFoundError("Original video file not found.")

    if start_seconds < 0:
        raise ValueError("Start time cannot be negative.")

    if end_seconds <= start_seconds:
        raise ValueError("End time must be greater than start time.")

    duration = end_seconds - start_seconds

    destination.parent.mkdir(parents=True, exist_ok=True)

    command = [
        "ffmpeg",
        "-y",
        "-ss", str(start_seconds),
        "-i", str(source),
        "-t", str(duration),
        "-map", "0:v:0",
        "-map", "0:a?",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "23",
        "-c:a", "aac",
        "-movflags", "+faststart",
        str(destination),
    ]

    try:
        subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=600,
            check=True,
        )

        if not destination.is_file() or destination.stat().st_size == 0:
            raise RuntimeError("FFmpeg did not generate a valid clip.")

        return {
            "file_path": str(destination),
            "duration_seconds": round(duration, 2),
            "size_bytes": destination.stat().st_size,
        }

    except subprocess.TimeoutExpired as exc:
        destination.unlink(missing_ok=True)
        raise RuntimeError("Video processing timed out.") from exc

    except subprocess.CalledProcessError as exc:
        destination.unlink(missing_ok=True)
        raise RuntimeError(
            f"FFmpeg processing failed: {exc.stderr[-2000:]}"
        ) from exc