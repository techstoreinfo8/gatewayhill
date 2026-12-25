import subprocess
from pathlib import Path

from PIL import Image, ImageOps


def optimize_image(image_path: str, output_path: str) -> None:
    """Resize and optimize an image before FFmpeg processing."""
    with Image.open(image_path) as source:
        image = ImageOps.exif_transpose(source)
        image.thumbnail(
            (1280, 720),
            Image.Resampling.LANCZOS,
        )

        background = Image.new("RGB", (1280, 720), "black")

        x = (1280 - image.width) // 2
        y = (720 - image.height) // 2

        if image.mode == "RGBA":
            background.paste(image, (x, y), image)
        else:
            background.paste(image.convert("RGB"), (x, y))

        background.save(
            output_path,
            "JPEG",
            quality=85,
            optimize=True,
        )


def create_slideshow(
    image_paths: list[str],
    output_path: str,
    image_duration: int = 3,
    music_path: str | None = None,
    music_volume: float = 0.5,
    overlay_path: str | None = None,
) -> dict:
    if not image_paths:
        raise ValueError("At least one photo is required.")

    if len(image_paths) > 20:
        raise ValueError("Maximum 20 photos are allowed.")

    if image_duration not in (2, 3, 4, 5, 7, 10):
        raise ValueError("Invalid photo duration.")

    destination = Path(output_path).resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)

    for image in image_paths:
        if not Path(image).is_file():
            raise FileNotFoundError(f"Photo not found: {image}")

    # Preprocess images to reduce FFmpeg memory usage.
    optimized_dir = destination.parent / "optimized_images"
    optimized_dir.mkdir(parents=True, exist_ok=True)

    optimized_paths = []

    for index, image in enumerate(image_paths):
        optimized_path = optimized_dir / f"photo_{index}.jpg"

        optimize_image(image, str(optimized_path))
        optimized_paths.append(str(optimized_path))

    duration = len(image_paths) * image_duration

    command = ["ffmpeg", "-y"]

    for image in optimized_paths:
        command.extend([
            "-loop", "1",
            "-framerate", "30",
            "-t", str(image_duration),
            "-i", image,
        ])

    overlay_index = None

    if overlay_path:
        if not Path(overlay_path).is_file():
            raise FileNotFoundError("Overlay image not found.")

        overlay_index = len(optimized_paths)

        command.extend([
            "-loop", "1",
            "-framerate", "30",
            "-t", str(duration),
            "-i", overlay_path,
        ])

    music_index = None

    if music_path:
        if not Path(music_path).is_file():
            raise FileNotFoundError("Music file not found.")

        music_index = len(optimized_paths) + (
            1 if overlay_path else 0
        )

        command.extend(["-i", music_path])

    filters = []

    for index in range(len(optimized_paths)):
        filters.append(
            f"[{index}:v]"
            "scale=1280:720,"
            "setsar=1,fps=30,format=yuv420p"
            f"[v{index}]"
        )

    inputs = "".join(
        f"[v{i}]" for i in range(len(optimized_paths))
    )

    filters.append(
        f"{inputs}concat=n={len(optimized_paths)}:v=1:a=0[basev]"
    )

    if overlay_index is not None:
        filters.append(
            f"[basev][{overlay_index}:v]"
            "overlay=0:0:format=auto,"
            "format=yuv420p[outv]"
        )
    else:
        filters.append("[basev]format=yuv420p[outv]")

    if music_index is not None:
        filters.append(
            f"[{music_index}:a]"
            f"volume={music_volume},"
            f"atrim=duration={duration},"
            "asetpts=PTS-STARTPTS[outa]"
        )

    command.extend(["-filter_complex", ";".join(filters)])
    command.extend(["-map", "[outv]"])

    if music_index is not None:
        command.extend(["-map", "[outa]", "-c:a", "aac"])
    else:
        command.extend(["-an"])

    command.extend([
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-threads", "1",
        "-crf", "23",
        "-t", str(duration),
        "-movflags", "+faststart",
        str(destination),
    ])

    subprocess.run(
        command,
        check=True,
        capture_output=True,
        text=True,
    )

    return {
        "duration_seconds": duration,
        "size_bytes": destination.stat().st_size,
    }
