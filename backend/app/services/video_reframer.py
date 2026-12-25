import subprocess
from pathlib import Path


def create_vertical_video(
    input_path: str,
    output_path: str,
) -> dict:
    source = Path(input_path).resolve()
    destination = Path(output_path).resolve()

    if not source.is_file():
        raise FileNotFoundError("Original video file not found.")

    destination.parent.mkdir(parents=True, exist_ok=True)

    command = [
        "ffmpeg",
        "-y",
        "-i", str(source),
        "-map", "0:v:0",
        "-map", "0:a?",
        "-vf",
        (
            "scale=1080:1920:"
            "force_original_aspect_ratio=increase,"
            "crop=1080:1920"
        ),
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-threads", "1",
        "-crf", "23",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-movflags", "+faststart",
        str(destination),
    ]

    try:
        subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=1200,
            check=True,
        )

        if not destination.is_file() or destination.stat().st_size == 0:
            raise RuntimeError("FFmpeg did not generate a valid vertical video.")

        return {
            "file_path": str(destination),
            "width": 1080,
            "height": 1920,
            "resolution": "1080x1920",
            "size_bytes": destination.stat().st_size,
        }

    except subprocess.TimeoutExpired as exc:
        destination.unlink(missing_ok=True)
        raise RuntimeError("Video reframing timed out.") from exc

    except subprocess.CalledProcessError as exc:
        destination.unlink(missing_ok=True)
        raise RuntimeError(
            f"FFmpeg reframing failed: {exc.stderr[-2000:]}"
        ) from exc