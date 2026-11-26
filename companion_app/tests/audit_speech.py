"""Round-trip the benchmark WAVs through the installed English Whisper model."""
import argparse
import importlib.metadata
import json
import os
from pathlib import Path
import re
import subprocess

APP = Path(__file__).resolve().parents[1]


def tokens(text):
    # Ignore punctuation and case. Keep number/currency formatting differences visible.
    return re.findall(r"[a-z]+(?:'[a-z]+)?|\d+", text.lower().replace("’", "'"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_dir", type=Path, help="Directory containing benchmark.json and the WAVs")
    args = parser.parse_args()
    report = args.run_dir / "intelligibility.json"
    if report.exists():
        parser.error(f"{report} already exists")
    os.environ.update(HF_HUB_OFFLINE="1", OMP_NUM_THREADS="2", OPENBLAS_NUM_THREADS="1")
    import numpy as np
    from faster_whisper import WhisperModel

    benchmark = json.loads((args.run_dir / "benchmark.json").read_text())
    model = WhisperModel(str(APP / "voice_models/whisper"), device="cpu", compute_type="int8",
                         cpu_threads=2, local_files_only=True)
    results = []
    for engine, rows in benchmark["measurements"].items():
        for row in rows:
            path = args.run_dir / row["wav"]
            converted = subprocess.run(
                ["ffmpeg", "-nostdin", "-v", "error", "-threads", "1", "-i", str(path),
                 "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                capture_output=True, check=True,
            )
            audio = np.frombuffer(converted.stdout, dtype="<f4")
            segments, _ = model.transcribe(audio, language="en", beam_size=3, temperature=0,
                                           vad_filter=True, condition_on_previous_text=False)
            transcript = " ".join(s.text.strip() for s in segments).strip()
            results.append({"engine": engine, "kind": row["kind"], "wav": row["wav"],
                            "reference": row["text"], "transcript": transcript,
                            "word_sequence_matches": tokens(row["text"]) == tokens(transcript)})
            print(f"{engine}, {row['kind']}: {transcript}", flush=True)
    metadata = {
        "model": "local faster-whisper-tiny.en",
        "faster_whisper": importlib.metadata.version("faster-whisper"),
        "device": "cpu", "compute_type": "int8", "cpu_threads": 2, "beam_size": 3,
        "temperature": 0, "vad_filter": True, "reference_hints": False, "transcripts": results,
    }
    with report.open("x") as output:
        json.dump(metadata, output, indent=2, ensure_ascii=False)
        output.write("\n")


if __name__ == "__main__":
    main()
