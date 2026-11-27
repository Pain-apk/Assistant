"""Render a repeatable set of spoken user inputs for the conversation test."""
import argparse
import hashlib
import json
import io
import os
from pathlib import Path
import subprocess
import sys
import wave

APP = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--fixture", type=Path, default=Path(__file__).with_name("conversation.json"))
    args = parser.parse_args()
    rows = json.loads(args.fixture.read_text())["turns"]
    args.output.mkdir(parents=True, exist_ok=True)
    names = ["manifest.json", *(f"{row['id']:02}.wav" for row in rows)]
    if any((args.output / name).exists() for name in names):
        parser.error("Choose a fresh directory to preserve earlier recordings.")
    os.environ["REZE_TTS_ENGINE"] = "piper"
    sys.path.insert(0, str(APP / "backend"))
    import voice

    for row in rows:
        path = args.output / f"{row['id']:02}.wav"
        parts = row.get("parts", [row["text"]])
        joined = io.BytesIO()
        with wave.open(joined, "wb") as output:
            for index, part in enumerate(parts):
                with wave.open(io.BytesIO(voice.run("speak", part.encode()))) as clip:
                    if index == 0:
                        output.setparams(clip.getparams())
                    if index:
                        output.writeframes(bytes(round(clip.getframerate() * row["pause_ms"] / 1000)
                                                * clip.getsampwidth() * clip.getnchannels()))
                    output.writeframes(clip.readframes(clip.getnframes()))
        spoken = joined.getvalue()
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-n", "-i", "pipe:0",
                        "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", str(path)],
                       input=spoken, check=True)
        with wave.open(str(path)) as audio:
            assert (audio.getnchannels(), audio.getframerate(), audio.getsampwidth()) == (2, 48000, 2)
            row.update(audio=path.name, duration_s=audio.getnframes() / audio.getframerate(),
                       sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    with (args.output / "manifest.json").open("x") as f:
        json.dump({"voice": "Piper en_US-lessac-medium", "turns": rows}, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"{len(rows)} synthetic microphone WAVs ready in {args.output}")


if __name__ == "__main__":
    main()
