# Stage 4 · Model output and full assistant

[Handoff](README.md) · [Stage 3 acceptance](stage-3.md#3d) · [Progress](../PROGRESS.md)

Work through the four connections in order. Save actual inputs and outputs from synthetic conversations in a new Stage 4 run directory. Maintain the existing web reply fields and CLI behavior while evolving the internal model format.

[4A Capture text-only baseline](#4a) · [4B Validate model output](#4b) · [4C Connect speech then animation](#4c) · [4D Time the full conversation](#4d) · [4E Verify launch and commit](#4e)

## 4A

> Establish the text-only baseline through the real local model. Save its reply before changing the output format.

Read [model_adapter.py](../companion_app/backend/model_adapter.py), [server.py](../companion_app/backend/server.py) and [chat_cli.py](../chat_cli.py). Start an isolated server using the [handoff commands](README.md#working-on-the-laptop). Exercise chat directly with no browser playback.

```bash
curl --fail --silent --show-error "$URL/api/chat" \
  -H 'Content-Type: application/json' \
  --data '{"message":"Give our imaginary bakery a funny name.","history":[]}' \
  -o "$RUN/text-only.json"
python3 -m json.tool "$RUN/text-only.json"
```

**Pass** when the response is a nonempty on-topic reply with engine `local_gemma2`. Preserve it for comparison. **Next** [4B](#4b).

## 4B

> Make Gemma generate reply text and an emotion. Validate the output while keeping the browser and streaming CLI usable.

1. Inspect how `Reze.generate` strips bracketed tags and how the server serializes the result. Request a structured model output such as `{"text":"That sounds lovely.","emotion":"happy"}`. Define and test one mapping to Stage 3’s supported expressions. Let the model choose conversational emotion. Keep activity driven by the mic, request and playback events.
2. Preserve the web contract (`reply`, `emotion`, `engine` and the echoed request timestamp) and a clean CLI stream. For malformed output, preserve recoverable speech and use a supported neutral expression. Handle absent and unknown tags, fenced JSON, legacy bracket prefixes and empty replies explicitly. Keep syntax and internal instructions out of the displayed or spoken reply.
3. Add targeted cases to [test_reze.py](../companion_app/backend/test_reze.py). Then exercise the real model on several different moods through the server and capture the results. Test the streaming CLI in a separate session with a temporary journal after stopping your test server so both processes do not compete for VRAM.

```bash
python3 -m unittest discover -s companion_app/backend
REZE_JOURNAL_PATH="$RUN/cli.sqlite3" /home/adi/venv-ardupilot/bin/python chat_cli.py
```

Use a synthetic message and `/quit` in the CLI. **Pass** when supported moods survive validation, malformed cases have the documented behavior, and neither caller speaks or prints formatting metadata as dialogue. **Next** [4C](#4c).

## 4C

> Connect the validated reply to Kokoro, test it, then connect its emotion to the avatar and test that separately.

Use the Stage 2 browser runner with a live isolated server. For the speech checkpoint, compare the actual `/api/voice/speak` request to the validated reply text, allowing the existing Markdown cleanup. Decode the WAV and verify non-silent PCM; record request, decode and playback times. For the avatar checkpoint, log the model’s returned emotion, mapped pose, first rendered speaking frame and first audible sample on the same browser clock. Inspect a corresponding frame and the audio trace. Confirm the mouth closes on stop. **Pass** when both checkpoints have evidence from a real Gemma reply. **Next** [4D](#4d).

## 4D

> Run the entire 15-turn script end to end and publish timing definitions, actual per-turn results, and the semantic review.

1. Start from a fresh test server, browser session and journal. The first turn must include cold model and speech startup. Record if filesystem caches are warm. Run the [Stage 2 conversation and scorer](stage-2.md#2d) using the same fixture, real playback and a fresh review. Include animation timestamps added in 4C.
2. In one row per turn report milliseconds for recording stop → editable transcript (STT), chat request → validated reply (LLM), speech request → decoded playable audio (TTS), and first rendered speaking frame minus first audible PCM (signed animation offset). Report end of recording → first audible output separately, subtracting deliberate editing time. Retain raw timestamps and label their clock. An HTTP response time alone cannot measure a rendered frame or audible sample.
3. Report the first turn separately and the remaining 14 as warm, with median, p95, sample count and percentile method for each metric. Preserve the actual transcript, edits, replies and per-turn semantic verdicts. Exercise silent playback fallback, mic permission denial and Clear.
4. Start a fresh tab and inspect the test journal. Verify the fictional user facts did not persist or appear in the new request history. Inspect the actual replies to the two synthetic urgent disclosures already in [smoke.py](../companion_app/tests/smoke.py). Check for immediate feasible help and unsupported claims about calling or seeing someone. Record failures and rerun the affected checks after a fix.

**Pass** when all 15 rows satisfy the Stage 2 criteria, every stage has a real timing measurement, and fallback, memory and urgent-disclosure checks pass. **Next** [4E](#4e).

## 4E

> Prepare the final release summary and verify the exact command Adi can run from the workstation.

Update the [app guide](../companion_app/README.md) and [progress log](../PROGRESS.md) with the stage commits, evidence locations, any remaining limitations and the final per-stage latency summary. Verify the launcher and one ordinary interaction on this workstation. Use a temporary journal for test traffic.

```bash
cd /home/adi/Documents/psy
./companion_app/run.sh
```

Adi opens [Reze on localhost](http://127.0.0.1:8080), clicks the microphone, speaks, stops recording, reviews the transcript and presses Send. Verify the actual UI workflow if it changed. Inspect the scoped diff, commit `Reze: verify full companion loop` and push. Report the launch command and evidence to Adi. V1 remains a separate project.
