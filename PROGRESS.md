# Reze progress

**26 November 2026 · Stages 0–4 complete · Kokoro Heart selected**

| Stage | Status | Evidence |
|---|---|---|
| 0 · Inventory and plan | Complete | Plan and baseline recorded in IMPLEMENTATION_PLAN.md |
| 1 · Local speech | Passed | 20 WAVs, local Whisper audit, Chromium playback and Adi’s selection of Kokoro Heart |
| 2 · Spoken conversation | Passed | Fifteen distinct turns, continuity checks and latency log |
| 3 · Animation | Passed | State transitions, labeled frames and visual review |
| 4 · LLM integration | Passed | Validated emotion output and timed end-to-end replay |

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

## Card 2A passed

Ran `REZE_TTS_ENGINE=kokoro python3 -u companion_app/tests/smoke.py` with an isolated journal. The first successful run revealed repeated microphone input. Disabled Chromium fixture looping and added a single-utterance assertion. The rerun exited 0, transcribed “Hello friend, today I would like to draw a little blue bird.” once, played the Gemma reply, muted it, cleared the session and passed both visible toggle assertions. The temporary journal had one independent entry. Evidence: `companion_app/test_outputs/stage-2/card-2a/smoke-single.log`. The earlier looping result is in `smoke.log` alongside it.

## Card 2B passed

Ran `node companion_app/tests/conversation.cjs http://127.0.0.1:43615 companion_app/test_outputs/stage-2/input/manifest.json companion_app/test_outputs/stage-2/card-2b/one-final.json --first-turn` (exit 0). The browser recorded the fixture, preserved the raw transcript and Jo spelling edit, received a real Gemma reply and detected Kokoro output through playback completion. The JSON contains timestamps in milliseconds including recorder stop, decode and first audible PCM. The earlier run in `one.json` exposed a capture-stop timing discrepancy and is retained for comparison.

## Card 2C passed

Ran `node companion_app/tests/clear.cjs http://127.0.0.1:43615`. Before the fix, delayed capability discovery requested old speech after Clear. The voice request now captures its cancellation ID before waiting. The rerun exited 0 across recording, transcription, pending chat, pending TTS and pending capabilities. Fresh sends carried empty history. A real one-turn conversation rerun with `conversation.cjs --first-turn` also exited 0. Evidence is in `companion_app/test_outputs/stage-2/card-2c/{before.log,after.log,live.json}`. The test journal had one independent entry about origami.

## Card 2D evaluated

Ran the complete browser runner against an isolated server on port 35109 with `companion_app/test_outputs/stage-2/input/manifest.json`. All 15 exchanges reached audible playback. The scored review in `companion_app/test_outputs/stage-2/card-2d/review.json` passed 10/15. Turns 1, 2, 3, 5 and 9 missed an acceptance criterion. Both the late name and corrected pencil-case recall passed. Card 2E is testing a more concrete response-planning instruction.

## Card 2E first replay

Ran `node companion_app/tests/conversation.cjs http://127.0.0.1:43235 companion_app/test_outputs/stage-2/input/manifest.json companion_app/test_outputs/stage-2/card-2e/conversation.json` (exit 0). All 15 replies played. Running `python3 companion_app/tests/score_conversation.py` with that transcript and its adjacent `review.json` returned 1, with 11/15 passing. Turns 2 (sunglasses offered as a hat), 5 (incorrect relationship after correction), 11 (eight words instead of five), and 14 (spoken unsupported expression tag) failed. The unit suite passed 3/3. A targeted parser change now strips the unsupported single-word expression prefix while retaining its speech text and using neutral emotion. Its regression check passed; a live replay is still required. Warm median recording-stop to first audible PCM was 7.32 s (14 turns). Resolve the remaining semantic failures before the stage commit.

## Further Stage 2 verification

The live runs in `verification-03` and `verification-04` scored 11/15 and 12/15. Synthetic candidate traces showed that a fluent rewrite sometimes discarded concrete suggestions or a corrected fact. The inference path now asks Gemma to plan and select between two candidate replies using the shared resident weights. In `verification-08`, the real voice loop passed 14/15. Turn 11 retained the café name and reached five words but ended with an incomplete verb. A further replay tests a model-generated standalone caption with the original title preserved. Evidence folders are under `companion_app/test_outputs/stage-2/`.

## Stage 2 passed

The full Chromium microphone replay on port 44343 completed with all 15 Kokoro replies played. `python3 companion_app/tests/score_conversation.py companion_app/test_outputs/stage-2/verification-09/conversation.json companion_app/test_outputs/stage-2/verification-09/review.json` passed 15/15. The transcript, raw timestamps, fictional name spelling edit and per-turn verdicts are saved in that directory. All three backend tests passed. The passing 2C cancellation test and isolated-journal inspection are recorded above.

## Stage 3 passed

The existing rig now blends listening and thinking head/gaze poses independently of emotion. Speech begins on measured waveform onset. The original artwork supplies neutral, smile, sad and surprised faces. Chromium captured 88 frames in `companion_app/test_outputs/stage-3/poses-02/` including `sheet.jpg` and `animation.mp4`. A second run of `avatar_states.cjs` saved 70 frames in `poses-03/` and passed microphone denial and failed playback recovery. The five Clear tests and a real one-turn microphone replay passed. Review the contact sheet and the mouth returning to idle after mute. Next is Stage 4.

## Stage 4 passed

The final browser replay used one fresh process and one temporary journal. All 15 semantic verdicts passed, all 15 replies played, and each spoken text and rendered pose matched its model response. The rendering probe timestamps the first WebGL draw with speaking activity. It measures browser output, before sound reaches physical speakers. System file caches had been warmed by earlier tests. The first turn includes loading both models and writing the daily self-entry.

The CLI streamed a clean greeting. All four backend tests and the five Clear checks passed. The isolated journal contained one self-written origami entry. Synthetic urgent replies initially guessed a number, then produced a placeholder. After tightening the generation instructions and suppressing numeric tokens on urgent replies, both retested messages suggested nearby immediate help and asked about current safety. These two samples provide limited behavioral coverage.

Local evidence is in `companion_app/test_outputs/stage-4/final-01/` and `stage-4/checkpoints/` under the same output root. Stage 2 is commit `166d272`; Stage 3 is `f0fc340`. The normal launcher is `./companion_app/run.sh` and serves the browser at http://127.0.0.1:8080. The current user-session service is `reze-companion.service`. Model weights, media evidence and journals stay on the workstation.

All times in milliseconds. Cold is turn 1; warm p95 uses nearest rank across turns 2–15.

| Turn | STT | LLM | TTS | First speaking draw − audio | Composer delay | Stop → audio excluding composer |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 1087 | 30178 | 2160 | 104 | 75 | 33593 |
| 2 | 1245 | 7756 | 1140 | 34 | 65 | 10217 |
| 3 | 1089 | 7879 | 1215 | 60 | 59 | 10269 |
| 4 | 1076 | 5359 | 576 | 176 | 60 | 7142 |
| 5 | 1095 | 7484 | 873 | 136 | 51 | 9522 |
| 6 | 1058 | 6323 | 824 | 35 | 112 | 8276 |
| 7 | 1050 | 7076 | 603 | 16 | 58 | 8801 |
| 8 | 1086 | 7685 | 292 | 36 | 40 | 9156 |
| 9 | 1109 | 7676 | 324 | 54 | 55 | 9217 |
| 10 | 1062 | 7576 | 494 | 15 | 87 | 9208 |
| 11 | 997 | 7925 | 612 | 93 | 130 | 9639 |
| 12 | 974 | 6086 | 298 | 56 | 100 | 7449 |
| 13 | 998 | 5054 | 329 | -6 | 70 | 6480 |
| 14 | 1060 | 7250 | 692 | 40 | 60 | 9079 |
| 15 | 1015 | 4010 | 296 | -5 | 78 | 5411 |
| Warm median | 1061 | 7367 | 590 | 38 | 63 | 9118 |
| Warm p95 | 1245 | 7925 | 1215 | 176 | 130 | 10269 |

## Companion review · 27 November 2026

The emoji speech regression was reproduced and fixed in `4881627`. Six new turns exposed slow turn-taking and a missed emotional pivot. The next task is [U1 in the companion update](handoff/companion-update.md). U1–U6 are planned work.

### U1 passed · 27 November 2026

Six held-out turns about a boot garden reached actual browser playback. Recording stop to first audible PCM took 34.15 s cold; five warm turns took 4.95, 6.29, 5.29, 6.19 and 6.78 s (median 6.19 s, nearest-rank p95 6.78 s). This includes composer delay. No transcript edits were needed. The 650 ms mid-sentence silence stayed within one manually stopped recording. When the speaker disclosed missing their sister, Reze switched to sad but spoke about tending plants without mentioning the sister. She answered the request for quiet with “I'm here” and later recalled the sign. The browser emoji regression passed.

Run directory `D=companion_app/test_outputs/companion-update/U1-01`, isolated server `URL=http://127.0.0.1:36411`. Commands from the project root:

```bash
python3 companion_app/tests/make_conversation_audio.py "$D/input" --fixture companion_app/tests/companion_turns.json
node companion_app/tests/conversation.cjs "$URL" "$D/input/manifest.json" "$D/conversation.json"
node companion_app/tests/speech_playback.cjs "$URL" kokoro "$D/emoji.json"
```

The manifest holds the source lines, audio durations and hashes. The conversation report holds raw and submitted text, replies, emotion, pose and browser timestamps. Next is U2, the opt-in hands-free mode; retain this fixture for comparison.
