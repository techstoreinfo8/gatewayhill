
from PIL import Image, ImageDraw, ImageFont

WIDTH = 1280
HEIGHT = 720

STICKER_STYLES = {
    "arrow_right": (">", "#D97706", "ARROW"),
    "arrow_up": ("^", "#D97706", "UP"),
    "arrow_down": ("v", "#D97706", "DOWN"),
    "like": ("+", "#E11D48", "LIKE"),
    "thumbs_up": ("+", "#2563EB", "LIKE"),
    "follow": ("+", "#7C3AED", "FOLLOW"),
    "subscribe": ("!", "#DC2626", "SUBSCRIBE"),
    "comment": ("", "#0891B2", "COMMENT"),
    "share": ("", "#0D9488", "SHARE"),
    "fire": ("*", "#EA580C", "FIRE"),
    "tap_here": ("^", "#7C3AED", "TAP HERE"),
    "shop_now": ("$", "#059669", "SHOP NOW"),
    "link_below": ("v", "#2563EB", "LINK BELOW"),
    "love": ("+", "#DB2777", "LOVE"),
    "wow": ("!", "#D97706", "WOW"),
    "trending": ("*", "#7C3AED", "TRENDING"),
    "clap": ("+", "#CA8A04", "CLAP"),
    "laugh": (":)", "#D97706", "LAUGH"),
    "get_yours": ("$", "#059669", "GET YOURS"),
    "featured": ("*", "#CA8A04", "FEATURED"),
    "celebrate": ("*", "#9333EA", "CELEBRATE"),
    "sparkles": ("*", "#A16207", "SPARKLES"),
    "hundred": ("100", "#DC2626", "100%"),
}


def create_overlay(
    output_path: str,
    custom_text: str = "",
    text_color: str = "#ffffff",
    text_size: int = 36,
    text_position: str = "bottom",
    show_arrow: bool = False,
    show_like: bool = False,
    show_follow: bool = False,
    show_subscribe: bool = False,
    stickers: list[dict] | None = None,
) -> str:
    image = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    try:
        font = ImageFont.truetype("arial.ttf", text_size)
        sticker_font = ImageFont.truetype("arial.ttf", 28)
    except OSError:
        font = ImageFont.load_default()
        sticker_font = ImageFont.load_default()

    if custom_text:
        text_box = draw.textbbox((0, 0), custom_text, font=font)
        text_width = text_box[2] - text_box[0]
        text_height = text_box[3] - text_box[1]

        x = max(20, (WIDTH - text_width) // 2)

        if text_position == "top":
            y = 45
        elif text_position == "center":
            y = (HEIGHT - text_height) // 2
        else:
            y = HEIGHT - text_height - 55

        padding = 14

        draw.rounded_rectangle(
            (
                x - padding,
                y - padding,
                x + text_width + padding,
                y + text_height + padding,
            ),
            radius=12,
            fill=(0, 0, 0, 150),
        )

        draw.text(
            (x, y),
            custom_text,
            font=font,
            fill=text_color,
            stroke_width=2,
            stroke_fill=(0, 0, 0, 180),
        )

    # Preserve the original four sticker options.
    legacy_stickers = []

    if show_arrow:
        legacy_stickers.append({"type": "arrow_right", "x": 0.85, "y": 0.75})
    if show_like:
        legacy_stickers.append({"type": "like", "x": 0.12, "y": 0.85})
    if show_follow:
        legacy_stickers.append({"type": "follow", "x": 0.28, "y": 0.85})
    if show_subscribe:
        legacy_stickers.append({"type": "subscribe", "x": 0.48, "y": 0.85})

    all_stickers = legacy_stickers + (stickers or [])

    for sticker in all_stickers:
        sticker_type = sticker.get("type")

        if sticker_type not in STICKER_STYLES:
            continue

        try:
            x = float(sticker.get("x", 0.5))
            y = float(sticker.get("y", 0.5))
        except (TypeError, ValueError):
            continue

        if not 0 <= x <= 1 or not 0 <= y <= 1:
            continue

        symbol, background, label = STICKER_STYLES[sticker_type]

        center_x = int(x * WIDTH)
        center_y = int(y * HEIGHT)

        display_text = f"{symbol}  {label}".strip()
        text_box = draw.textbbox((0, 0), display_text, font=sticker_font)

        text_width = text_box[2] - text_box[0]
        text_height = text_box[3] - text_box[1]

        padding_x = 22
        padding_y = 14

        box_width = text_width + padding_x * 2
        box_height = text_height + padding_y * 2

        left = max(0, min(WIDTH - box_width, center_x - box_width // 2))
        top = max(0, min(HEIGHT - box_height, center_y - box_height // 2))

        draw.rounded_rectangle(
            (left, top, left + box_width, top + box_height),
            radius=18,
            fill=background,
            outline=(255, 255, 255, 220),
            width=2,
        )

        draw.text(
            (left + padding_x, top + padding_y),
            display_text,
            font=sticker_font,
            fill="white",
        )

    image.save(output_path, "PNG")
    return output_path
