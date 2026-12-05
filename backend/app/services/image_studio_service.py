
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import textwrap
import uuid


BASE_DIR = Path(__file__).resolve().parents[2]

IMAGE_STUDIO_DIR = BASE_DIR / "generated" / "image_studio"
IMAGE_STUDIO_DIR.mkdir(parents=True, exist_ok=True)


def generate_demo_image(
    prompt: str,
    style: str,
    aspect_ratio: str,
):
    dimensions = {
        "1:1": (1024, 1024),
        "16:9": (1280, 720),
        "9:16": (720, 1280),
        "4:3": (1024, 768),
    }

    width, height = dimensions.get(aspect_ratio, (1024, 1024))

    image = Image.new("RGB", (width, height), "#101624")
    draw = ImageDraw.Draw(image)

    # Background gradient
    top_color = (25, 35, 65)
    bottom_color = (70, 35, 100)

    for y in range(height):
        ratio = y / max(height - 1, 1)

        color = tuple(
            int(
                top_color[index] * (1 - ratio)
                + bottom_color[index] * ratio
            )
            for index in range(3)
        )

        draw.line((0, y, width, y), fill=color)

    # Decorative shapes
    center_x = width // 2
    center_y = height // 2

    radius = min(width, height) // 5

    draw.ellipse(
        (
            center_x - radius,
            center_y - radius,
            center_x + radius,
            center_y + radius,
        ),
        fill=(125, 85, 190),
        outline=(210, 180, 255),
        width=5,
    )

    try:
        font = ImageFont.truetype(
            "C:/Windows/Fonts/arial.ttf",
            max(20, width // 35),
        )
    except OSError:
        font = ImageFont.load_default()

    small_font = ImageFont.truetype(
        "C:/Windows/Fonts/arial.ttf",
        max(14, width // 65),
    ) if Path("C:/Windows/Fonts/arial.ttf").exists() else ImageFont.load_default()

    title = "GATEWAYHILL AI STUDIO"
    title_box = draw.textbbox((0, 0), title, font=font)

    draw.text(
        (
            (width - (title_box[2] - title_box[0])) // 2,
            height // 8,
        ),
        title,
        fill="white",
        font=font,
    )

    prompt_lines = textwrap.wrap(prompt, width=35)

    text_y = center_y + radius + height // 12

    for line in prompt_lines[:5]:
        line_box = draw.textbbox((0, 0), line, font=small_font)

        draw.text(
            (
                (width - (line_box[2] - line_box[0])) // 2,
                text_y,
            ),
            line,
            fill="white",
            font=small_font,
        )

        text_y += max(25, width // 30)

    footer = f"STYLE: {style.upper()} | DEMO PLACEHOLDER"

    draw.text(
        (30, height - 50),
        footer,
        fill=(210, 210, 230),
        font=small_font,
    )

    filename = f"{uuid.uuid4()}.png"
    output_path = IMAGE_STUDIO_DIR / filename

    image.save(output_path, format="PNG", optimize=True)

    return {
        "filename": filename,
        "file_path": str(output_path),
        "width": width,
        "height": height,
        "size_bytes": output_path.stat().st_size,
    }
