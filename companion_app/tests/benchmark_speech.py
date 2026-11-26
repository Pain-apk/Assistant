"""Compare local voices on the same ten synthetic lines. See --help for usage."""
import argparse
from array import array
import io
import json
import math
import multiprocessing
import os
from pathlib import Path
import platform
import random
import resource
import statistics
import sys
import time
import wave

APP = Path(__file__).resolve().parents[1]
VOICES = {"piper": "en_US-lessac-medium", "kokoro": "af_heart"}
LINES = [
    ("greeting", "Hey, it's good to hear you."),
    ("reassurance", "I'm here. We can sit quietly for a minute."),
    ("excitement", "You finished the whole thing? That's amazing!"),
    ("question", "Which part of the song did you like best?"),
    ("long", "When the rain finally stops, let's take the long way home, past the little bookstore, and see whether the cat is still asleep in the window."),
    ("correction", "No, I meant Thursday. Friday is when the library closes early."),
    ("decimal", "The receipt says twelve dollars, but I only spent $8.75."),
    ("date-time", "Meet me on July 14th at 4:05 in the afternoon."),
    ("names", "Adi, meet Mira. She's the one who painted the blue clouds."),
    ("punchline", "I asked my pencil for advice. It said I had a point."),
]


def inspect_wav(data):
    with wave.open(io.BytesIO(data)) as clip:
        frames, rate = clip.getnframes(), clip.getframerate()
        if frames == 0 or clip.getnchannels() != 1 or clip.getsampwidth() != 2:
            raise ValueError("Expected nonempty mono 16-bit PCM audio")
        samples = array("h")
        samples.frombytes(clip.readframes(frames))
    if sys.byteorder == "big":
        samples.byteswap()
    if len(samples) != frames:
        raise ValueError("Truncated WAV")
    peak = max(abs(sample) for sample in samples)
    rms = math.sqrt(sum(sample * sample for sample in samples) / frames)
    clipped = sum(sample in (-32768, 32767) for sample in samples)
    # Use a -50 dBFS threshold for the offset from the scheduled start to speech.
    first = next((i for i, sample in enumerate(samples) if abs(sample) >= 104), None)
    return {
        "seconds": round(frames / rate, 4), "sample_rate_hz": rate, "frames": frames,
        "peak_pcm": peak, "rms_dbfs": round(20 * math.log10(rms / 32768), 2) if rms else None,
        "clipped_samples": clipped, "clipped_fraction": clipped / frames,
        "first_audible_sample_ms": round(first * 1000 / rate, 2) if first is not None else None,
        "passed": first is not None and rms > 32.768 and clipped / frames < 0.001,
    }


def proc_kib(file, field):
    try:
        for line in Path(file).read_text().splitlines():
            if line.startswith(field + ":"):
                return int(line.split()[1])
    except (FileNotFoundError, PermissionError, ProcessLookupError):
        return None


def memory_snapshot(gemma_pid):
    children = Path(f"/proc/self/task/{os.getpid()}/children").read_text().split()
    live_voice_peaks = [proc_kib(f"/proc/{pid}/status", "VmHWM") or 0 for pid in children]
    reaped_peak = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
    result = {
        "largest_voice_child_peak_kib": max([reaped_peak, *live_voice_peaks]),
        "system_available_kib": proc_kib("/proc/meminfo", "MemAvailable"),
    }
    if gemma_pid is not None:
        result["gemma_rss_kib"] = proc_kib(f"/proc/{gemma_pid}/status", "VmRSS")
        result["gemma_peak_kib"] = proc_kib(f"/proc/{gemma_pid}/status", "VmHWM")
    return result


def write_json(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def run_engine(engine, output, gemma_pid):
    os.environ.update(REZE_TTS_ENGINE=engine, HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1")
    sys.path.insert(0, str(APP / "backend"))
    import voice

    folder = output / engine
    folder.mkdir()
    rows = []
    for index, (kind, line) in enumerate(LINES, 1):
        row = {"id": index, "kind": kind, "text": line, "engine": engine,
               "voice": VOICES[engine], "device": "cpu", "state": "cold" if index == 1 else "warm"}
        try:
            start = time.perf_counter()
            data = voice.run("speak", line.encode())
            row["synthesis_ms"] = round((time.perf_counter() - start) * 1000, 2)
            path = folder / f"{index:02}-{kind}.wav"
            path.write_bytes(data)
            row["wav"] = str(path.relative_to(output))
            row.update(inspect_wav(data))
            row["real_time_factor"] = round(row["synthesis_ms"] / (1000 * row["seconds"]), 3)
        except Exception as exc:
            row.update(passed=False, error=f"{type(exc).__name__}: {exc}")
        row["memory"] = memory_snapshot(gemma_pid)
        rows.append(row)
        write_json(folder / "measurements.json", rows)
        print(f"{engine} {index:02}: {row.get('synthesis_ms', 'failed')} ms, pass={row['passed']}", flush=True)


def listening_playlist(output, results):
    blind = output / "blind"
    blind.mkdir()
    key = []
    playlist = ["#EXTM3U"]
    for index, (kind, _) in enumerate(LINES, 1):
        clips = [rows[index - 1] for rows in results.values()
                 if len(rows) >= index and rows[index - 1].get("passed")]
        random.SystemRandom().shuffle(clips)
        for offset, row in enumerate(clips):
            stem = f"{index:02}-{kind}-{chr(65 + offset)}"
            alias = blind / (stem + ".wav")
            os.link(output / row["wav"], alias)
            key.append({"clip": stem, "engine": row["engine"], "voice": row["voice"]})
            playlist.extend([f"#EXTINF:-1,{stem}", alias.name])
    (blind / "listen.m3u").write_text("\n".join(playlist) + "\n")
    write_json(output / "listening-key.json", key)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Run directory. Existing evidence is preserved.")
    parser.add_argument("--engines", choices=VOICES, nargs="+", default=list(VOICES))
    parser.add_argument("--gemma-pid", type=int, help="PID of an already loaded Gemma server for RSS samples")
    args = parser.parse_args()
    engines = list(dict.fromkeys(args.engines))
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    artifacts = ["benchmark.json", "listening-key.json", "blind", *engines]
    if any((output / path).exists() for path in artifacts):
        parser.error("Use a new output directory to preserve existing evidence")
    if args.gemma_pid and not proc_kib(f"/proc/{args.gemma_pid}/status", "VmRSS"):
        parser.error("Gemma PID has no readable resident-memory measurement")
    results = {}
    summary = {}
    for engine in engines:
        process = multiprocessing.get_context("spawn").Process(target=run_engine, args=(engine, output, args.gemma_pid))
        process.start()
        process.join()
        path = output / engine / "measurements.json"
        rows = json.loads(path.read_text()) if path.exists() else []
        results[engine] = rows
        warm = [r["synthesis_ms"] for r in rows[1:] if r["passed"]]
        summary[engine] = {
            "completed": len(rows), "passed": sum(r["passed"] for r in rows),
            "process_exit_code": process.exitcode,
            "cold_ms": rows[0].get("synthesis_ms") if rows else None,
            "warm_median_ms": statistics.median(warm) if warm else None,
            "peak_voice_child_kib": max((r["memory"]["largest_voice_child_peak_kib"] for r in rows), default=None),
        }
    listening_playlist(output, results)
    passed = all(s["passed"] == len(LINES) and s["process_exit_code"] == 0 for s in summary.values())
    write_json(output / "benchmark.json", {
        "passed": passed, "platform": platform.platform(), "python": sys.version.split()[0],
        "gemma_pid": args.gemma_pid, "summary": summary, "measurements": results,
        "method": "First request in a fresh backend process is cold. Requests 2–10 reuse the same process. Synthesis measures voice.run wall time through complete WAV bytes. WAV pass requires mono 16-bit PCM, RMS above -60 dBFS, a sample at or above -50 dBFS and fewer than 0.1% samples at the PCM limits. Child memory is Linux peak RSS for the largest voice child.",
    })
    print(json.dumps(summary, indent=2))
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
