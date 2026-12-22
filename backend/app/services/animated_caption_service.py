
import re
import subprocess
from pathlib import Path


def _ass_time(seconds: float) -> str:
    centiseconds = max(0, round(seconds * 100))
    hours, remainder = divmod(centiseconds, 360000)
    minutes, remainder = divmod(remainder, 6000)
    whole_seconds, centiseconds = divmod(remainder, 100)

    return (
        f"{hours}:{minutes:02}:"
        f"{whole_seconds:02}.{centiseconds:02}"
    )


def _ass_escape(value: str) -> str:
    value = value.replace("\\", r"\\")
    value = value.replace("{", r"\{")
    value = value.replace("}", r"\}")
    return value.replace("\n", r"\N")


def _to_clip_time(
    timestamp: float,
    start_seconds: float,
    end_seconds: float,
    remove_start_seconds: float | None,
    remove_end_seconds: float | None,
) -> float | None:
    if timestamp < start_seconds or timestamp > end_seconds:
        return None

    if remove_start_seconds is None or remove_end_seconds is None:
        return timestamp - start_seconds

    removed_duration = remove_end_seconds - remove_start_seconds

    if timestamp >= remove_end_seconds:
        return timestamp - start_seconds - removed_duration

    if timestamp >= remove_start_seconds:
        return remove_start_seconds - start_seconds

    return timestamp - start_seconds


def _ass_color(hex_color: str) -> str:
    color = hex_color.lstrip("#")
    red, green, blue = (
        color[0:2],
        color[2:4],
        color[4:6],
    )
    return f"&H00{blue}{green}{red}"



def create_ass_subtitles(
    captions: list | None,
    output_path: str,
    video_width: int,
    video_height: int,
    start_seconds: float,
    end_seconds: float,
    remove_start_seconds: float | None = None,
    remove_end_seconds: float | None = None,
    font_size: int = 28,
    caption_color: str = "#FFFFFF",
    text_overlays: list | None = None,
) -> str:
    captions = captions or []
    text_overlays = text_overlays or []

    if not captions and not text_overlays:
        raise ValueError("No captions or text overlays were provided.")

    if video_width <= 0 or video_height <= 0:
        raise ValueError("Invalid video dimensions.")



    primary_color = _ass_color(caption_color)
    highlight_color = "&H0000D7FF"

    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {video_width}
PlayResY: {video_height}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Karaoke,Arial,{font_size},{primary_color},{highlight_color},&H00000000,&H80000000,1,0,1,2,1,2,40,40,60,1
Style: OverlayTop,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,1,2,1,8,40,40,40,1
Style: OverlayCenter,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,1,2,1,5,40,40,40,1
Style: OverlayBottom,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,1,2,1,2,40,40,60,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    dialogue_lines = []

    for caption in captions:
        segment_start = float(caption["start"])
        segment_end = float(caption["end"])

        if segment_end <= segment_start:
            continue

        clip_start = _to_clip_time(
            segment_start,
            start_seconds,
            end_seconds,
            remove_start_seconds,
            remove_end_seconds,
        )

        clip_end = _to_clip_time(
            segment_end,
            start_seconds,
            end_seconds,
            remove_start_seconds,
            remove_end_seconds,
        )

        if clip_start is None or clip_end is None:
            continue

        words = caption.get("words") or []

        if not words:
            text = _ass_escape(str(caption.get("text", "")).strip())

            if text and clip_end > clip_start:
                dialogue_lines.append(
                    f"Dialogue: 0,{_ass_time(clip_start)},"
                    f"{_ass_time(clip_end)},Karaoke,,0,0,0,,{text}"
                )
            continue

        visible_words = []

        for word in words:
            word_start = float(word["start"])
            word_end = float(word["end"])

            if word_end <= word_start:
                continue

            mapped_start = _to_clip_time(
                word_start,
                start_seconds,
                end_seconds,
                remove_start_seconds,
                remove_end_seconds,
            )
            mapped_end = _to_clip_time(
                word_end,
                start_seconds,
                end_seconds,
                remove_start_seconds,
                remove_end_seconds,
            )

            if (
                mapped_start is None
                or mapped_end is None
                or mapped_end <= mapped_start
            ):
                continue

            word_text = str(word.get("text", "")).strip()

            if not word_text:
                continue

            visible_words.append({
                "start": mapped_start,
                "end": mapped_end,
                "text": word_text,
            })

        if not visible_words:
            continue

        # Highlight each word until the next word begins.
        for index, word in enumerate(visible_words):
            if index + 1 < len(visible_words):
                next_start = visible_words[index + 1]["start"]
            else:
                next_start = word["end"]

            word["duration"] = max(
                1,
                round((next_start - word["start"]) * 100),
            )

        dialogue_start = visible_words[0]["start"]
        dialogue_end = min(
            clip_end,
            max(
                word["start"] + word["duration"] / 100
                for word in visible_words
            ),
        )

        karaoke_text = "".join(
            f"{{\\k{word['duration']}}}"
            f"{_ass_escape(word['text'])} "
            for word in visible_words
        ).strip()

        if dialogue_end > dialogue_start and karaoke_text:
            dialogue_lines.append(
                f"Dialogue: 0,{_ass_time(dialogue_start)},"
                f"{_ass_time(dialogue_end)},Karaoke,,0,0,0,,"
                f"{karaoke_text}"
            )

    # Add custom text overlay events.
    position_styles = {
        "top": "OverlayTop",
        "center": "OverlayCenter",
        "bottom": "OverlayBottom",
    }

    for overlay in text_overlays:
        overlay_start = float(overlay["start"])
        overlay_end = float(overlay["end"])

        visible_start = max(overlay_start, start_seconds)
        visible_end = min(overlay_end, end_seconds)

        if visible_end <= visible_start:
            continue

        clip_start = _to_clip_time(
            visible_start,
            start_seconds,
            end_seconds,
            remove_start_seconds,
            remove_end_seconds,
        )
        clip_end = _to_clip_time(
            visible_end,
            start_seconds,
            end_seconds,
            remove_start_seconds,
            remove_end_seconds,
        )

        if (
            clip_start is None
            or clip_end is None
            or clip_end <= clip_start
        ):
            continue

        position = overlay.get("position", "bottom")
        style = position_styles.get(position, "OverlayBottom")

        overlay_size = int(overlay.get("font_size", 36))
        overlay_color = _ass_color(
            overlay.get("color", "#FFFFFF")
        )
        overlay_text = _ass_escape(
            str(overlay.get("text", "")).strip()
        )

        if not overlay_text:
            continue

        styled_text = (
            "{\\fs" + str(overlay_size)
            + "\\c&H" + overlay_color[4:] + "&}"
            + overlay_text
        )

        dialogue_lines.append(
            f"Dialogue: 1,{_ass_time(clip_start)},"
            f"{_ass_time(clip_end)},{style},,0,0,0,,"
            f"{styled_text}"
        )

    if not dialogue_lines:
        raise ValueError(
            "No captions or text overlays overlap the selected clip range."
        )

    subtitle_path = Path(output_path).resolve()
    subtitle_path.parent.mkdir(parents=True, exist_ok=True)

    subtitle_path.write_text(
        header + "\n".join(dialogue_lines) + "\n",
        encoding="utf-8-sig",
    )

    return str(subtitle_path)


def check_ass_support() -> bool:
    result = subprocess.run(
        ["ffmpeg", "-hide_banner", "-filters"],
        capture_output=True,
        text=True,
        timeout=15,
        check=True,
    )

    return bool(
        re.search(
            r"^\s*\.\.\s+ass\s+V->V",
            result.stdout,
            re.MULTILINE,
        )
    )
