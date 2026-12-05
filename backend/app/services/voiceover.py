import subprocess
import uuid
from pathlib import Path

import pythoncom
import win32com.client


BASE_DIR = Path(__file__).resolve().parents[2]
VOICEOVER_DIR = BASE_DIR / "generated" / "voiceovers"
VOICEOVER_DIR.mkdir(parents=True, exist_ok=True)

AVAILABLE_VOICES = {
    "zira": "Microsoft Zira Desktop",
    "hazel": "Microsoft Hazel Desktop",
}


def generate_voiceover(
    text: str,
    voice: str = "zira",
    speed: int = 0,
) -> dict:
    if not text or not text.strip():
        raise ValueError("Speech text cannot be empty.")

    if len(text) > 10000:
        raise ValueError("Text cannot exceed 10,000 characters.")

    voice_key = voice.lower()

    if voice_key not in AVAILABLE_VOICES:
        raise ValueError("Unsupported voice. Choose zira or hazel.")

    if not -5 <= speed <= 5:
        raise ValueError("Speech speed must be between -5 and 5.")

    audio_id = str(uuid.uuid4())
    wav_path = VOICEOVER_DIR / f"{audio_id}.wav"
    mp3_path = VOICEOVER_DIR / f"{audio_id}.mp3"

    pythoncom.CoInitialize()

    try:
        speaker = win32com.client.Dispatch("SAPI.SpVoice")
        voices = speaker.GetVoices()
        selected_voice = None

        for index in range(voices.Count):
            candidate = voices.Item(index)
            if AVAILABLE_VOICES[voice_key] in candidate.GetDescription():
                selected_voice = candidate
                break

        if selected_voice is None:
            raise RuntimeError("Selected Windows speech voice is unavailable.")

        speaker.Voice = selected_voice
        speaker.Rate = speed

        stream = win32com.client.Dispatch("SAPI.SpFileStream")
        stream.Open(str(wav_path), 3, False)

        try:
            speaker.AudioOutputStream = stream
            speaker.Speak(text)
        finally:
            stream.Close()
            speaker.AudioOutputStream = None

        if not wav_path.is_file() or wav_path.stat().st_size == 0:
            raise RuntimeError("Windows speech generation produced no audio.")

        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(wav_path),
                "-codec:a", "libmp3lame", "-q:a", "2",
                str(mp3_path),
            ],
            check=True,
            capture_output=True,
            text=True,
        )

        if not mp3_path.is_file() or mp3_path.stat().st_size == 0:
            raise RuntimeError("MP3 conversion produced no audio.")

        return {
            "audio_id": audio_id,
            "filename": mp3_path.name,
            "file_path": str(mp3_path),
            "voice": voice_key,
            "speed": speed,
            "size_bytes": mp3_path.stat().st_size,
        }

    except Exception:
        mp3_path.unlink(missing_ok=True)
        raise

    finally:
        wav_path.unlink(missing_ok=True)
        pythoncom.CoUninitialize()
