"""Local CPU voice worker. PCM and text are exchanged in memory."""
import io
import os
from pathlib import Path
import subprocess
import sys
from threading import BoundedSemaphore
import wave

APP = Path(__file__).resolve().parents[1]
PYTHON = APP / ".voice-env/bin/python"
VOICE = APP / "voice_models/piper/en/en_US/lessac/medium/en_US-lessac-medium.onnx"
WHISPER = APP / "voice_models/whisper"
SLOTS = BoundedSemaphore(1)
MAX_SECONDS = 30


def available():
    return {"speak": PYTHON.is_file() and VOICE.is_file() and Path(str(VOICE) + ".json").is_file(),
            "transcribe": PYTHON.is_file() and all((WHISPER / f).is_file()
                                                    for f in ("model.bin", "tokenizer.json", "config.json"))}


def validate_audio(data):
    try:
        with wave.open(io.BytesIO(data)) as clip:
            frames = clip.getnframes()
            if (clip.getnchannels(), clip.getsampwidth(), clip.getframerate()) != (1, 2, 16000):
                raise ValueError("Dictation requires mono 16 kHz PCM.")
            if not 0 < frames <= MAX_SECONDS * 16000 or len(clip.readframes(frames)) != 2 * frames:
                raise ValueError("Record up to 30 seconds and try again.")
    except (wave.Error, EOFError) as exc:
        raise ValueError("Invalid recording.") from exc


def run(operation, data):
    if operation == "transcribe":
        validate_audio(data)
    if not available()[operation]:
        raise RuntimeError("Local voice is unavailable. Run companion_app/setup_voice.sh.")
    with SLOTS:
        process = subprocess.run([str(PYTHON), str(Path(__file__).resolve()), operation],
                                 input=data, capture_output=True, timeout=90,
                                 env={**os.environ, "HF_HUB_OFFLINE": "1", "OMP_NUM_THREADS": "2"})
    if process.returncode or (operation == "speak" and not process.stdout.startswith(b"RIFF")):
        raise RuntimeError("Local voice processing failed.")
    return process.stdout


if __name__ == "__main__":
    import onnxruntime
    onnxruntime.disable_telemetry_events()
    data = sys.stdin.buffer.read()
    if sys.argv[1] == "speak":
        from piper import PiperVoice
        model = PiperVoice.load(str(VOICE))
        audio = io.BytesIO()
        with wave.open(audio, "wb") as output:
            model.synthesize_wav(data.decode(), output)
        sys.stdout.buffer.write(audio.getvalue())
    elif sys.argv[1] == "transcribe":
        import numpy as np
        from faster_whisper import WhisperModel
        with wave.open(io.BytesIO(data)) as clip:
            samples = np.frombuffer(clip.readframes(clip.getnframes()), dtype="<i2").astype(np.float32) / 32768
        model = WhisperModel(str(WHISPER), device="cpu", compute_type="int8", cpu_threads=2)
        segments, _ = model.transcribe(samples, language="en", beam_size=3,
                                       vad_filter=True, condition_on_previous_text=False)
        sys.stdout.write(" ".join(s.text.strip() for s in segments).strip())
