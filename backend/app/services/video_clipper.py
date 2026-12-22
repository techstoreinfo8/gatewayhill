
import subprocess
from pathlib import Path


def create_video_clip(
    input_path: str,
    output_path: str,
    start_seconds: float,
    end_seconds: float,
    remove_start_seconds: float | None = None,
    remove_end_seconds: float | None = None,
    subtitle_path: str | None = None,
) -> dict:
    source = Path(input_path).resolve()
    destination = Path(output_path).resolve()

    if not source.is_file():
        raise FileNotFoundError("Original video file not found.")

    if start_seconds < 0:
        raise ValueError("Start time cannot be negative.")

    if end_seconds <= start_seconds:
        raise ValueError("End time must be greater than start time.")

    destination.parent.mkdir(parents=True, exist_ok=True)

    subtitle_file = None
    if subtitle_path:
        subtitle_file = Path(subtitle_path).resolve()
        if not subtitle_file.is_file():
            raise FileNotFoundError("ASS subtitle file not found.")

    if remove_start_seconds is None and remove_end_seconds is None:
        segments = [(start_seconds, end_seconds)]
    elif remove_start_seconds is None or remove_end_seconds is None:
        raise ValueError("Both removal times must be provided.")
    else:
        if not (
            start_seconds <= remove_start_seconds
            < remove_end_seconds <= end_seconds
        ):
            raise ValueError("Invalid removal range.")

        segments = []

        if remove_start_seconds > start_seconds:
            segments.append((start_seconds, remove_start_seconds))

        if remove_end_seconds < end_seconds:
            segments.append((remove_end_seconds, end_seconds))

        if not segments:
            raise ValueError("Removal would leave no video.")

    duration = sum(end - start for start, end in segments)
    audio_check = subprocess.run(
        [
            "ffprobe",
            "-v", "error",
            "-select_streams", "a:0",
            "-show_entries", "stream=index",
            "-of", "csv=p=0",
            str(source),
        ],
        capture_output=True,
        text=True,
        check=True,
    )

    has_audio = bool(audio_check.stdout.strip())

    if len(segments) == 1:
        start, end = segments[0]

        command = [
            "ffmpeg", "-y",
            "-ss", str(start),
            "-i", str(source),
            "-t", str(end - start),
            "-map", "0:v:0",
            "-map", "0:a?",
        ]

        if subtitle_file:
            command.extend([
                "-vf", f"ass=filename='{subtitle_file.name}'",
            ])

        command.extend([
            "-c:v", "libx264",
            "-preset", "ultrafast",
            "-threads", "1",
            "-crf", "23",
            "-c:a", "aac",
            "-movflags", "+faststart",
            str(destination),
        ])

    else:
        filter_graph = (
            f"[0:v]trim=start={segments[0][0]}:end={segments[0][1]},"
            "setpts=PTS-STARTPTS[v0];"
            f"[0:v]trim=start={segments[1][0]}:end={segments[1][1]},"
            "setpts=PTS-STARTPTS[v1];"
        )

        if has_audio:
            filter_graph += (
                f"[0:a]atrim=start={segments[0][0]}:end={segments[0][1]},"
                "asetpts=PTS-STARTPTS[a0];"
                f"[0:a]atrim=start={segments[1][0]}:end={segments[1][1]},"
                "asetpts=PTS-STARTPTS[a1];"
                "[v0][a0][v1][a1]concat=n=2:v=1:a=1[outv][outa]"
            )
        else:
            filter_graph += (
                "[v0][v1]concat=n=2:v=1:a=0[outv]"
            )

        video_output = "[outv]"

        if subtitle_file:
            filter_graph += (
                f";[outv]ass=filename='{subtitle_file.name}'[captioned]"
            )
            video_output = "[captioned]"

        command = [
            "ffmpeg",
            "-filter_threads", "1",
            "-filter_complex_threads", "1",
            "-y",
            "-i", str(source),
            "-filter_complex", filter_graph,
            "-map", video_output,
        ]

        if has_audio:
            command.extend(["-map", "[outa]"])

        command.extend([
            "-c:v", "libx264",
            "-preset", "ultrafast",
            "-threads", "1",
            "-crf", "23",
            "-c:a", "aac",
            "-movflags", "+faststart",
            str(destination),
        ])

    try:
        subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=600,
            check=True,
            cwd=subtitle_file.parent if subtitle_file else None,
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
