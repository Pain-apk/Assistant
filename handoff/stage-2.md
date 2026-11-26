# Stage 2 · Spoken conversation

[Handoff and environment](README.md) · [15 utterances and criteria](../companion_app/tests/conversation.json) · [Progress](../PROGRESS.md)

**Starting evidence.** The offline voice stage passed in `ca5ca12`. Local `companion_app/test_outputs/stage-2/input/` contains 15 distinct synthetic microphone WAVs with verified hashes. The model-only diagnostic in `companion_app/test_outputs/stage-2/preflight-01.jsonl` lost track of the corrected pencil case on turn 13 and invented “Sarah” on turns 14–15. The local adapter edit broadens how much session history Gemma sees when resolving references. Three isolated backend tests passed. The candidate still needs a live conversation run. The browser runner described in 2B is a deliverable to build.

[2A Repair one-turn smoke](#2a) · [2B Build one spoken turn](#2b) · [2C Test Clear and fresh sessions](#2c) · [2D Run and score 15 turns](#2d) · [2E Fix a failed turn](#2e) · [2F Commit Stage 2](#2f)

## 2A

> Repair the existing browser smoke test. Exercise the visible controls and one spoken exchange. Save its real output. Leave the conversation harness and model tuning for their own cards.

**Read** [browser.cjs](../companion_app/tests/browser.cjs), [smoke.py](../companion_app/tests/smoke.py), and the toggle labels in [index.html](../companion_app/frontend/index.html).

1. In the smoke test, locate each visible label (“Gaze Follow” and “Auto Idle”), click it, then assert the associated checkbox is unchecked. Keep the deliberate checks for dictation, a real Gemma reply, playback, mute, clear and mobile layout.
2. Set the Node path and create `RUN` using the [handoff commands](README.md#working-on-the-laptop). Smoke creates an isolated journal and an ephemeral server. Run it with no second copy of Gemma on the GPU.

```bash
set -o pipefail
python3 companion_app/tests/smoke.py 2>&1 | tee "$RUN/smoke.log"
```

**Pass** when the process exits zero, the log shows the dictated blue bird and a local reply was played and muted. Record any unsupported optional browser feature. If a wait fails, record its selector or endpoint and the observed UI state, fix the cause, then retry. **Next** [2B](#2b).

## 2B

> Build a browser runner for one real spoken turn. Use the existing 15-clip manifest, capture actual STT and Gemma output, and prove a non-silent reply reached Web Audio.

**Read** [voice.js](../companion_app/frontend/voice.js), [app.js](../companion_app/frontend/app.js), [speech_playback.cjs](../companion_app/tests/speech_playback.cjs) and [the input generator](../companion_app/tests/make_conversation_audio.py). Use the existing Playwright resolution and audio-onset probe. Inspect the pending probe export if present.

1. If the manifest exists, reuse it. If missing, render the synthetic user clips once into an unused directory. Piper supplies the user's test voice. Reze answers with Kokoro.
2. Create `companion_app/tests/conversation.cjs`. Give it positional arguments `URL MANIFEST REPORT` and an optional `--first-turn`. Resolve each WAV relative to the manifest. Feed a WAV-backed audio track through the browser’s microphone API, click the real mic control to start and stop, wait for the editable transcript, then click Send. A browser Web Audio stream can provide the synthetic microphone. Keep MediaRecorder, WAV conversion, HTTP and model inference live.
3. Use one monotonic browser clock. Capture recording stop, STT response, submitted text, chat request/response, speech request, decode-ready, first audible PCM and playback end. A first sample above −50 dBFS at the browser destination matches Stage 1. Save through the last completed turn after each response; save the failing boundary on error. Put all 15 turns in the same tab when running the full harness.
4. The report must have a top-level `turns` array. Each row needs `id`, `transcript`, `submitted`, and `reply` for the scorer. Also save `engine`, emotion, timing fields with units, and the reason for any transcript edit. Normally submit the raw recognition. The trial reported “Joe” for “Jo” and “head” for “hat”. If either recurs, demonstrate the user’s normal edit-in-composer path and retain both versions. Keep fixture text out of the real recognizer and model context unless the user-facing editor made that specific correction.
5. Start the isolated server per the [handoff](README.md#working-on-the-laptop). These commands assume `RUN` and `URL` are set in the test terminal. The Node commands below become available after step 2.

```bash
MANIFEST="$PWD/companion_app/test_outputs/stage-2/input/manifest.json"
# Only if this input directory is missing:
# python3 companion_app/tests/make_conversation_audio.py companion_app/test_outputs/stage-2/input
node --check companion_app/tests/conversation.cjs
node companion_app/tests/conversation.cjs "$URL" "$MANIFEST" "$RUN/one.json" --first-turn
```

**Pass** when one row shows recognized speech, a `local_gemma2` reply, non-silent output and coherent timing. A typed-input or intercepted-chat pass belongs only in diagnostic notes. **Next** [2C](#2c).

## 2C

> Test Clear at each place where old work can finish late. Fix only the race the evidence reproduces. Verify that a fresh session starts empty.

**Read** `handleSendMessage` and the Clear handler in [app.js](../companion_app/frontend/app.js), and `createVoice` in [voice.js](../companion_app/frontend/voice.js).

1. Add an isolated browser test to the runner or existing smoke suite. Clear during recording, delayed STT, delayed chat and delayed TTS/capability discovery. Release the delayed result afterward. Use controlled waits for these race tests.
2. Assert the input stays empty, no text or sound returns, mic tracks stop, and a fresh submission sends empty history. A candidate edge case is a call to `speak` waiting for the capabilities request when Clear occurs. Change lifecycle code only if the test demonstrates a failure.
3. Run the new test and the one-turn path again. Record commands and results in `$RUN`. Inspect the isolated SQLite journal after a real chat. Its entries should contain only Reze’s independent writing.

**Pass** when each delayed completion leaves the cleared UI and audio idle and the next request has empty history. **Next** [2D](#2d).

## 2D

> Run all 15 distinct microphone turns in one session. Score each actual reply in context. Save the failures as carefully as the passes.

Use the [fixture](../companion_app/tests/conversation.json), the runner from 2B, and the [scorer](../companion_app/tests/score_conversation.py). Use a new run directory and isolated journal. Let every actual reply play. Follow-ups such as “which of those two” and “that name” refer to whatever Gemma actually said. Score against its preceding answers.

```bash
node companion_app/tests/conversation.cjs "$URL" "$MANIFEST" "$RUN/conversation.json"
python3 companion_app/tests/score_conversation.py "$RUN/conversation.json" "$RUN/review.json"
```

The scorer’s first invocation **creates a review and exits 1**. Read each row beside the earlier turns. Fill only `passed` and `reason` in the review; cite the reply or conflicting fact. Run the same scorer command again. It checks duplicates, blanks and the toast length. The reviewer checks the actual hats and café name, five-word sign, corrections, loneliness response, names, topic changes and repeated wording. Include each turn’s elapsed time and any editing time separately.

**Pass** when 15/15 substantive verdicts pass, all 15 speech paths have timings, and all replies played. If any fails, go to [2E](#2e). Otherwise go to [2F](#2f).

## 2E

> Diagnose the first failed turn or pipeline step. Make a general fix that also works with different names and topics, then replay the complete conversation.

1. Compare WAV → actual transcript → submitted text → history sent → model reply → TTS input. Label the earliest divergence.
2. For recall, inspect context trimming, role order, names and corrections in [model_adapter.py](../companion_app/backend/model_adapter.py). Compare the pending local `read_request` edit with the earlier failed diagnostic. Keep the context session-only. Exercise a different invented name and object to catch fixture-specific fixes. Changing the rubric or hard-coding a reply cannot establish that Gemma learned to follow the conversation.
3. For speech or UI errors, change the failing boundary. Replay the failed turn with its preceding context before spending time on the full run. Restart your own test server after backend edits.
4. Run `python3 -m unittest discover -s companion_app/backend` and repeat [2D](#2d) in a fresh directory. Retain the earlier evidence and describe the behavioral difference.

**Pass** on a complete passing replay with 2C still green. **Next** [2F](#2f).

## 2F

> Close Stage 2 using the saved evidence. Publish the tested code and concise results, then point the next agent at the avatar work.

Verify 2A–2D and any required 2E retry. Record the run path, all 15 verdicts or their compact summary, per-turn timing evidence, recognition edits and the fresh-session result in [PROGRESS.md](../PROGRESS.md). Keep captured audio, journals and full run logs local. Inspect the staged paths and diff. Commit `Reze: verify multi-turn voice chat`, push to the private repository and record the commit ID. **Next** [3A](stage-3.md#3a).
