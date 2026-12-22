
import re
import subprocess
from pathlib import Path


def analyze_scenes(
    input_path: str,
    duration_seconds: float,
    threshold: float = 0.30,
    min_clip_seconds: float = 10.0,
    max_clip_seconds: float = 30.0,
) -> list[dict]:
    """
    Detect scene changes with FFmpeg and return suggested clip intervals.
    """

    video_path = Path(input_path)

    if not video_path.is_file():
        raise FileNotFoundError("Source video file was not found.")

    if duration_seconds <= 0:
        raise ValueError("Video duration must be greater than zero.")

    command = [
        "ffmpeg",
        "-hide_banner",
        "-i", str(video_path),
        "-vf", f"fps=1,select='gt(scene,{threshold})',showinfo",
        "-an",
        "-f", "null",
        "-"
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        timeout=600,
        check=False,
    )

    if result.returncode != 0:
        raise RuntimeError(
            "FFmpeg scene detection failed: "
            + result.stderr[-1500:]
        )

    timestamps = [
        float(match)
        for match in re.findall(
            r"pts_time:([0-9]+(?:\.[0-9]+)?)",
            result.stderr,
        )
    ]

    timestamps = sorted(
        set(
            timestamp
            for timestamp in timestamps
            if 0 < timestamp < duration_seconds
        )
    )

    candidates = []

    for timestamp in timestamps:
        start = max(0.0, timestamp - (min_clip_seconds / 2))
        end = min(duration_seconds, start + max_clip_seconds)

        if end - start < min_clip_seconds:
            start = max(0.0, end - min_clip_seconds)

        if end - start >= min_clip_seconds:
            candidates.append({
                "start_seconds": round(start, 2),
                "end_seconds": round(end, 2),
                "duration_seconds": round(end - start, 2),
                "score": 1,
                "label": f"Scene change at {timestamp:.1f}s",
            })

    # Remove overlapping suggestions.
    filtered = []

    for candidate in candidates:
        if filtered and candidate["start_seconds"] < filtered[-1]["end_seconds"]:
            continue

        filtered.append(candidate)

    return filtered[:20]
