
_model = None


def get_whisper_model():
    global _model

    if _model is None:
        from faster_whisper import WhisperModel

        _model = WhisperModel(
            "base",
            device="cpu",
            compute_type="int8",
        )

    return _model



def generate_captions(video_path: str) -> dict:
    model = get_whisper_model()

    segments, info = model.transcribe(
        video_path,
        beam_size=5,
        vad_filter=False,
        word_timestamps=True,
    )

    captions = []

    for segment in segments:
        words = []

        if segment.words:
            for word in segment.words:
                words.append({
                    "start": round(word.start, 2),
                    "end": round(word.end, 2),
                    "text": word.word.strip(),
                })

        captions.append({
            "start": round(segment.start, 2),
            "end": round(segment.end, 2),
            "text": segment.text.strip(),
            "words": words,
        })

    return {
        "language": info.language,
        "language_probability": round(
            info.language_probability, 3
        ),
        "total_segments": len(captions),
        "captions": captions,
    }



def format_srt(captions: list) -> str:
    """Convert Whisper caption segments into SRT subtitle format."""

    def format_timestamp(seconds: float) -> str:
        milliseconds = round(seconds * 1000)

        hours = milliseconds // 3600000
        milliseconds %= 3600000

        minutes = milliseconds // 60000
        milliseconds %= 60000

        secs = milliseconds // 1000
        milliseconds %= 1000

        return (
            f"{hours:02}:{minutes:02}:{secs:02},"
            f"{milliseconds:03}"
        )

    srt_lines = []

    for index, caption in enumerate(captions, start=1):
        start = format_timestamp(caption["start"])
        end = format_timestamp(caption["end"])
        text = caption["text"].strip()

        if not text:
            continue

        srt_lines.extend([
            str(index),
            f"{start} --> {end}",
            text,
            "",
        ])

    return "\n".join(srt_lines)
