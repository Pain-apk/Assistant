"""Local CPU voice worker. PCM and text are exchanged in memory."""
import atexit
import io
import json
from multiprocessing.connection import Connection
import os
from pathlib import Path
import socket
import subprocess
import sys
from threading import BoundedSemaphore
import wave

APP = Path(__file__).resolve().parents[1]
PYTHON = APP / ".voice-env/bin/python"
VOICE = APP / "voice_models/piper/en/en_US/lessac/medium/en_US-lessac-medium.onnx"
KOKORO = APP / "voice_models/kokoro/kokoro-v1.0.int8.onnx"
STYLES = KOKORO.with_name("voices-v1.0.bin")
WHISPER = APP / "voice_models/whisper"
SLOTS = BoundedSemaphore(1)
MAX_SECONDS = 30


def tts_engine():
    # Existing Piper-only installations continue to work after an update.
    return os.getenv("REZE_TTS_ENGINE") or ("kokoro" if KOKORO.is_file() and STYLES.is_file() else "piper")


def available():
    assets = {"kokoro": (KOKORO, STYLES), "piper": (VOICE, Path(str(VOICE) + ".json"))}.get(tts_engine())
    return {"speak": bool(PYTHON.is_file() and assets and all(p.is_file() for p in assets)),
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


class SpeechWorker:
    """Keep one CPU voice loaded in its dedicated Python environment."""
    def __init__(self):
        self.process = None
        self.channel = None

    def close(self):
        if self.channel is not None:
            self.channel.close()
            self.channel = None
        if self.process is not None:
            if self.process.poll() is None:
                self.process.kill()
            self.process.wait()
            self.process = None

    def render(self, data):
        if self.process is None or self.process.poll() is not None:
            self.close()
            parent, child = socket.socketpair()
            with parent, child:
                self.process = subprocess.Popen(
                    [str(PYTHON), __file__, "serve", str(child.fileno())],
                    pass_fds=(child.fileno(),), stdin=subprocess.DEVNULL,
                    env=worker_environment(),
                )
                self.channel = Connection(parent.detach())
        try:
            self.channel.send_bytes(data)
            if not self.channel.poll(90):
                raise TimeoutError("Speech synthesis timed out.")
            result = self.channel.recv_bytes(64 * 1024 * 1024)
            if not result.startswith(b"RIFF"):
                raise ValueError("Invalid audio response.")
            return result
        except (OSError, EOFError, ValueError) as error:
            self.close()
            raise RuntimeError("Local speech synthesis failed.") from error


def worker_environment():
    return {**os.environ, "HF_HUB_OFFLINE": "1", "OMP_NUM_THREADS": "2", "OPENBLAS_NUM_THREADS": "1"}


speech_worker = SpeechWorker()
atexit.register(speech_worker.close)


def run(operation, data):
    if operation == "transcribe":
        validate_audio(data)
    if not available()[operation]:
        raise RuntimeError("Local voice is unavailable. Run companion_app/setup_voice.sh.")
    with SLOTS:
        if operation == "speak":
            return speech_worker.render(data)
        process = subprocess.run([str(PYTHON), __file__, operation], input=data,
                                 capture_output=True, timeout=90, env=worker_environment())
    if process.returncode:
        raise RuntimeError("Local voice processing failed.")
    return process.stdout


def synthesizer():
    import onnxruntime as ort
    settings = ort.SessionOptions()
    settings.intra_op_num_threads = 4
    path = KOKORO if tts_engine() == "kokoro" else VOICE
    session = ort.InferenceSession(str(path), sess_options=settings, providers=["CPUExecutionProvider"])
    if tts_engine() == "kokoro":
        import textwrap
        import numpy as np
        from kokoro_onnx import Kokoro
        from kokoro_onnx.config import MAX_PHONEME_LENGTH, SAMPLE_RATE
        model = Kokoro.from_session(session, str(STYLES))

        def synthesize(text, output):
            phonemes = model.tokenizer.phonemize(text, "en-us")
            if not phonemes:
                raise ValueError("No pronounceable text.")
            output.setparams((1, 2, SAMPLE_RATE, 0, "NONE", "PCM"))
            for chunk in textwrap.wrap(phonemes, width=MAX_PHONEME_LENGTH - 2):
                samples, _ = model.create(chunk, voice="af_heart", is_phonemes=True)
                pcm = (np.clip(samples, -1, 1) * 32767).round().astype("<i2")
                output.writeframes(pcm.tobytes())
        return synthesize

    from piper import PiperConfig, PiperVoice
    config = PiperConfig.from_dict(json.loads(Path(str(VOICE) + ".json").read_text()))
    return PiperVoice(session=session, config=config).synthesize_wav


def serve_speech(fd):
    with Connection(fd) as channel:
        synthesize = synthesizer()
        while True:
            try:
                text = channel.recv_bytes(4 * 4096).decode()
            except EOFError:
                return
            audio = io.BytesIO()
            try:
                with wave.open(audio, "wb") as output:
                    synthesize(text, output)
            except Exception:
                channel.send_bytes(b"")
                continue
            channel.send_bytes(audio.getvalue())


if __name__ == "__main__":
    import onnxruntime
    onnxruntime.disable_telemetry_events()
    if sys.argv[1] == "serve":
        serve_speech(int(sys.argv[2]))
    elif sys.argv[1] == "transcribe":
        data = sys.stdin.buffer.read()
        import numpy as np
        from faster_whisper import WhisperModel
        with wave.open(io.BytesIO(data)) as clip:
            samples = np.frombuffer(clip.readframes(clip.getnframes()), dtype="<i2").astype(np.float32) / 32768
        model = WhisperModel(str(WHISPER), device="cpu", compute_type="int8", cpu_threads=2)
        segments, _ = model.transcribe(samples, language="en", beam_size=3,
                                       vad_filter=True, condition_on_previous_text=False)
        sys.stdout.write(" ".join(s.text.strip() for s in segments).strip())
