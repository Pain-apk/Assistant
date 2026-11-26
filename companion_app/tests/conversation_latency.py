"""Summarize a complete browser replay. Input times share the page's monotonic clock."""
import json
import math
import statistics
import sys
from pathlib import Path

turns = json.loads(Path(sys.argv[1]).read_text())["turns"]
if len(turns) != 15 or any("timingMs" not in turn for turn in turns):
    raise ValueError("A complete timed 15-turn run is required")
print("All times in milliseconds. Cold is turn 1; warm p95 uses nearest rank across turns 2–15.")
print("| Turn | STT | LLM | TTS | First speaking draw − audio | Composer delay | Stop → audio excluding composer |")
print("|---|---:|---:|---:|---:|---:|---:|")
rows = []
for turn in turns:
    t = turn["timingMs"]
    edit = t["chatRequest"] - t["transcript"]
    row = [t["transcript"] - t["stop"], t["validatedReply"] - t["chatRequest"],
           t["decodeReady"] - t["speakRequest"], t["animationFrame"] - t["outputMs"],
           edit, t["outputMs"] - t["stop"] - edit]
    rows.append(row)
    print("|", turn["id"], "|", " | ".join(f"{x:.0f}" for x in row), "|")
for label, measure in [("Warm median", statistics.median),
                       ("Warm p95", lambda v: sorted(v)[math.ceil(.95 * len(v))-1])]:
    print("|", label, "|", " | ".join(f"{measure(values):.0f}" for values in zip(*rows[1:])), "|")
