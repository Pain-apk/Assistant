# Reze progress

**26 November 2026 · Stage 0 complete · Stage 2 in progress · Kokoro Heart selected**

| Stage | Status | Evidence still required |
|---|---|---|
| 0 · Inventory and plan | Complete | Plan and baseline recorded in IMPLEMENTATION_PLAN.md |
| 1 · Local speech | Passed | 20 WAVs, local Whisper audit, Chromium playback and Adi’s selection of Kokoro Heart |
| 2 · Spoken conversation | In progress | Fifteen distinct turns, continuity checks and latency log |
| 3 · Animation | Pending | State transitions, labeled frames and visual review |
| 4 · LLM integration | Pending | Validated emotion output and timed end-to-end replay |

## Inherited evidence

Before the Stage 0 request, Gemma produced local replies, Chromium rendered Reze and exercised picture-in-picture, and a synthetic Piper sentence was correctly transcribed by local Whisper. Three backend checks passed for memory isolation, journal rollover and audio input validation. Audio and transcripts from those checks were synthetic. These component checks predate the stage acceptance suite.

## Known failures and gaps

- The in-flight browser smoke run from before Stage 0 stopped at Playwright's attempt to uncheck the hidden input behind the styled gaze switch. The browser voice and mobile assertions later in that run were never reached. The failure identifies a test interaction problem; the visible control itself needs verification.
- An earlier dictation run hit an incompatible audio-decoder argument. The existing PCM path subsequently passed the one-sentence round trip.
- Earlier live conversations sometimes drifted back to a previous task, omitted a preferred name, or implied the assistant could place a call. More recent model-side changes still require end-to-end evaluation.
- The Reze baseline was pushed as `a0e7436` on `main` in the private GitHub repository [Pain-apk/Assistant](https://github.com/Pain-apk/Assistant). The local-only avatar, models, data and self-journal are excluded.

## Stage 1 results

Adi chose Kokoro Heart after comparing the same spoken reassurance. Both candidates ran on the CPU with Gemma resident on the RTX 5050. Speech synthesis reuses a worker across replies. A Piper-only installation retains Lessac.

| Engine | WAVs passed | First synthesis | Median of 9 warm lines | Peak voice worker RSS |
|---|---:|---:|---:|---:|
| Kokoro Heart (int8, 24 kHz) | 10/10 | 1.38 s | 0.70 s | 396 MiB |
| Piper Lessac (22.05 kHz) | 10/10 | 0.75 s | 0.13 s | 312 MiB |

All 20 WAVs passed duration, signal and clipping checks. Unprompted local Whisper recovered the amounts, date, time and Thursday/Friday correction for both engines. It heard “Adi” as “Addie” for Kokoro and “Eddie” for Piper. Spelling a name from audio is ambiguous.

Chromium reached the first rendered Kokoro speech sample 1.69 s after the first Send gesture, then 1.32 s and 1.11 s on two longer warm replies. Full playback completed, mute interrupted speech, a muted reply stayed silent, and Clear stopped playback. This test supplied a fixed chat response to isolate speech latency. Peak whole-GPU usage was 7,533 of 8,151 MiB, and peak summed server/worker RSS was 2,874 MiB. Playback was measured at the browser output, before physical speakers.

Local evidence is under `companion_app/test_outputs/stage-1/comparison-01/`: both WAV sets, `blind/listen.m3u`, `benchmark.json`, `intelligibility.json` and `browser-kokoro.json`. Reproduce the comparison with `python3 companion_app/tests/benchmark_speech.py NEW_RUN_DIR --gemma-pid PID` and the transcription audit with `companion_app/.voice-env/bin/python companion_app/tests/audit_speech.py NEW_RUN_DIR`. All three existing backend unit tests passed.

## Stage 2 handoff

- **Ready.** The 15-turn fixture, WAV generator and scoring tool are on GitHub in `eba4550`. On the original workstation, all 15 existing WAVs in `companion_app/test_outputs/stage-2/input/` match their recorded SHA-256 hashes and the planned utterances. An offline recognition preflight heard “Joe” for “Jo” and “head” for “hat.” Save real browser recognition separately.
- **Failed diagnostic.** In `companion_app/test_outputs/stage-2/preflight-01.jsonl` the model remembered the pencil colors, then offered two guesses for Pip on turn 13 and called Jo “Sarah” on turns 14 and 15. This was a text-only run.
- **Local work in progress.** Inspect the diffs in `companion_app/backend/model_adapter.py` (broader context for resolving references) and `companion_app/tests/speech_playback.cjs` (reusable audio probe). The backend unit suite passed 3/3. The browser conversation runner, corrected smoke controls, full scored run, and fresh-session checks are outstanding. Stage 2 is open.

## Next

Start at [card 2A, repair the one-turn browser smoke test](handoff/stage-2.md#2a). The [starter prompt](handoff/README.md#starter-prompt) can be pasted into a new agent on this workstation. Update this link when the card passes. V1 is deferred.
