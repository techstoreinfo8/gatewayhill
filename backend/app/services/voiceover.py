
import subprocess
import uuid
import wave
from pathlib import Path




BASE_DIR = Path(__file__).resolve().parents[2]
VOICEOVER_DIR = BASE_DIR / "generated" / "voiceovers"
MODEL_DIR = BASE_DIR / "models" / "piper"

VOICE_MODEL = MODEL_DIR / "en_US-lessac-medium.onnx"
VOICE_CONFIG = MODEL_DIR / "en_US-lessac-medium.onnx.json"

AVAILABLE_VOICES = {
    "lessac": "en_US-lessac-medium",
}

def generate_voiceover(
    text: str,
    voice: str = "lessac",
    speed: int = 0,
) -> dict:
    from piper_tts import PiperVoice
    from piper_tts.config import SynthesisConfig
    if not text or not text.strip():
        raise ValueError("Speech text cannot be empty.")

    if len(text) > 10000:
        raise ValueError("Text cannot exceed 10,000 characters.")

    voice_key = voice.lower()

    if voice_key not in AVAILABLE_VOICES:
        raise ValueError("Unsupported voice. Choose lessac.")

    if not -5 <= speed <= 5:
        raise ValueError("Speech speed must be between -5 and 5.")

    if not VOICE_MODEL.is_file() or not VOICE_CONFIG.is_file():
        raise RuntimeError("Piper voice model is not installed.")

    VOICEOVER_DIR.mkdir(parents=True, exist_ok=True)

    audio_id = str(uuid.uuid4())
    wav_path = VOICEOVER_DIR / f"{audio_id}.wav"
    mp3_path = VOICEOVER_DIR / f"{audio_id}.mp3"

    try:
        piper_voice = PiperVoice.load(
            VOICE_MODEL,
            config_path=VOICE_CONFIG,
        )

        length_scale = 1.0 / (1.0 + speed * 0.1)
        synthesis_config = SynthesisConfig(length_scale=length_scale)

        with wave.open(str(wav_path), "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(piper_voice.config.sample_rate)

            for chunk in piper_voice.synthesize(
                text,
                syn_config=synthesis_config,
            ):
                wav_file.writeframes(chunk.audio_int16_bytes)

        if not wav_path.is_file() or wav_path.stat().st_size == 0:
            raise RuntimeError("Piper produced no audio.")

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
