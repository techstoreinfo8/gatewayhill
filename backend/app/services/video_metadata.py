
import json
import subprocess
from pathlib import Path


def extract_video_metadata(file_path: str) -> dict:
    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(f"Video file not found: {path}")

    command = [
        "ffprobe",
        "-v", "error",
        "-show_entries",
        "format=duration,size,format_name:stream=codec_type,codec_name,width,height,r_frame_rate",
        "-of", "json",
        str(path),
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        timeout=60,
        check=True,
    )

    data = json.loads(result.stdout)

    streams = data.get("streams", [])

    video_stream = next(
        (stream for stream in streams if stream.get("codec_type") == "video"),
        {},
    )

    audio_stream = next(
        (stream for stream in streams if stream.get("codec_type") == "audio"),
        {},
    )

    width = video_stream.get("width")
    height = video_stream.get("height")

    duration = float(data.get("format", {}).get("duration", 0))

    return {
        "duration_seconds": round(duration, 2),
        "width": width,
        "height": height,
        "resolution": (
            f"{width}x{height}" if width and height else None
        ),
        "frame_rate": video_stream.get("r_frame_rate"),
        "video_codec": video_stream.get("codec_name"),
        "audio_codec": audio_stream.get("codec_name"),
        "format": data.get("format", {}).get("format_name"),
        "size_bytes": int(data.get("format", {}).get("size", 0)),
    }
