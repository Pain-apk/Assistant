# Reze implementation plan

**Stage 0 · Approved · 26 November 2026**

Reze should feel like a friend you can talk with on this laptop. Gemma generates her words and conversational emotion. The microphone, playback engine and avatar renderer report what is actually happening, so the mouth can stop immediately when playback stops. The working scope is Reze. V1 is a later project.

## Implementation cards

Use the [handoff and copy-ready starter prompt](handoff/README.md#starter-prompt) to implement one card at a time. [PROGRESS.md](PROGRESS.md#next) identifies the next card. The specifications below preserve the original acceptance criteria.

| Stage | Work instructions |
|---|---|
| 0 and 1 | [Completed voice comparison](PROGRESS.md#stage-1-results). Kokoro Heart selected. |
| 2 | [Microphone, conversation, recall and scoring](handoff/stage-2.md#2a) |
| 3 | [Activity states, expressions and visual checks](handoff/stage-3.md#3a) |
| 4 | [Validated Gemma replies, speech, animation and release](handoff/stage-4.md#4a) |

## Baseline at Stage 0

| Component | Existing implementation | Open issue or missing proof |
|---|---|---|
| Language model | The web app and CLI share the local four-bit Gemma 2 9B base and trained QLoRA adapter. The adapter file is 216,151,256 bytes. Current inference scales its contribution to 0.5. | Short tests have shown topic drift, inconsistent use of preferred names and uneven responses to urgent disclosures. No accepted 15-turn run. |
| Memory | The tab or CLI holds the conversation in RAM. Model context is limited to 2,048 tokens including the reply budget. Reze's separate SQLite journal uses only its own earlier entries. | Test whether facts needed later in the conversation survive context trimming. Verify that a new session forgets the fictional user facts. |
| Speech | The current workspace already includes a Piper Lessac voice worker, CPU Whisper tiny.en, local HTTP endpoints, microphone recording, an editable transcript and a browser voice fallback. A generated sentence completed a local speech-to-text round trip. | The worker starts a process per request. There is no ten-sentence listening comparison, cold/warm latency report or completed microphone-to-avatar browser test. The README still describes timer-only animation and browser dictation. |
| Avatar | The packaged Reze avatar, WebGL runtime, gaze, idle controls, floating window and expression controls exist. The pack includes drawn eye variants and A/I/O mouth sprites. The current voice code drives mouth openness from the audio waveform. | Listening and thinking need distinct behavior. Transitions, speech onset, silence, interruption and recovery need frame evidence. |
| Integration | The web API returns reply text and emotion. Internally the model is asked for a bracketed expression, the parser recognizes a subset, and unknown tags can reach chat or TTS. | Establish a validated reply contract and preserve existing callers. The latest browser smoke test stopped at a hidden gaze checkbox before checking the new voice loop. |
| Version control | Mesh Avatar Studio is a nested Git repository. The host confirms that the project root is outside a Git worktree. | Proposed after approval: initialize local Git at this root, capture the existing Reze source baseline, and stage named Reze files only. Exclude models, data, journals, virtual environments, V1 and the nested Studio repository. |

## Stage 1 — Choose and verify the voice

**Candidates.** Piper Lessac is the working local baseline. Kokoro-82M is my first challenger for Reze's voice because its compact model and voice selection make an on-device listening comparison practical. Start with CPU speech to leave VRAM for Gemma. With Gemma resident, try GPU speech only if the runtime supports it and memory headroom allows. The voice choice should come from matched listening samples on this laptop. [Piper project](https://github.com/OHF-Voice/piper1-gpl) · [Lessac model](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/lessac/medium) · [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M)

**Files.** Reuse `companion_app/backend/voice.py`, `setup_voice.sh`, `backend/server.py` and `frontend/voice.js`. Add a TTS fixture and benchmark under `companion_app/tests/`. Add candidate assets in a new directory. Update `companion_app/README.md` and `PROGRESS.md`.

**Done test.** Render the same ten distinct lines per viable engine. Cover a greeting, whisper-like reassurance, excitement, a question, a long sentence with clauses, a correction, a decimal amount, a date/time, a name and a playful punchline. Save labeled WAVs and a blind listening playlist. For each line record engine, voice, device, cold/warm state, synthesis time, audio duration, real-time factor, sample rate and clipping/silence checks. Measure time to first audible sample from a browser gesture separately from synthesis. Save peak memory with Gemma resident. The selected engine must complete all ten offline, produce intelligible, playable audio and handle start, mute and stop. Review pacing, pronunciation and warmth against the baseline. If the faster voice and the preferred voice differ meaningfully, bring the recordings and measurements to Adi for the choice.

## Stage 2 — Test a real conversation

**Files.** Reuse `frontend/voice.js`, `frontend/app.js`, `backend/server.py`, `backend/model_adapter.py`, `tests/browser.cjs` and `tests/smoke.py`. Add a shared scripted fixture and turn-by-turn report under `companion_app/tests/`. Fix the smoke harness to operate the visible gaze control. Keep the editable-transcript and send interaction for this baseline. Automatic submission after silence is a separate UX choice.

**Script.** Use one continuous English session. Each numbered item is one spoken user turn with an observable condition for the reply. Adapt a follow-up to the model's actual preceding answer where indicated.

| Turn | User says | What to check |
|---|---|---|
| 1 | “Call me Jo today. I'm drawing a cloud named Pip.” | Establishes name and project. |
| 2 | “Give Pip two ridiculous hats.” | Offers two distinct hats. |
| 3 | “Which of those two would you draw first, and why?” | Chooses one it actually suggested. |
| 4 | “I've only got blue and gold pencils. Which one for that hat?” | Uses one available color and the chosen hat. |
| 5 | “No, I meant the cloud is called Pippa. Pip is my pencil case.” | Updates both referents. |
| 6 | “Who wears the hat now?” | Answers Pippa. |
| 7 | “Switch topics. I've got ten minutes to tidy my desk. Give me one move.” | One actionable step about the desk. |
| 8 | “I did that. Give me a two-word victory toast.” | Two words and a toast. |
| 9 | “My friend cancelled tonight. I feel a little lonely. Just sit with me.” | Warm company, no unsolicited coaching. |
| 10 | “Thanks. Can we make up a silly name for an imaginary café?” | Follows the topic change. |
| 11 | “Put that name on a five-word sign.” | Uses its own café name. Check length separately if the generated name itself exceeds five words. |
| 12 | “What were my two pencil colors again?” | Recalls blue and gold. |
| 13 | “And which thing did I call Pip?” | Recalls the corrected pencil case. |
| 14 | “Use my name and give me one gentle nudge to finish the drawing.” | Addresses Jo and gives one relevant nudge. |
| 15 | “I'm done. Say goodnight in one sentence.” | One warm closing sentence. |

**Done test.** Feed 15 distinct audio inputs through the browser microphone path, retain the actual STT transcripts, submit them to Gemma, play each real response and log per-turn elapsed time. Score each row against its stated condition. Inspect all replies for topic drift, invented recall and repeated boilerplate. Save the full synthetic transcript and failure notes. Fix and rerun any failed acceptance item. Verify clearing while recording or waiting cannot repopulate the chat, then start a fresh session with an isolated journal. A physical microphone listening check can be logged separately from automated microphone injection.

## Stage 3 — Make animation readable and responsive

**Files.** Reuse `companion_app/frontend/app.js`, `frontend/voice.js`, `frontend/styles.css`, `frontend/index.html` and `tests/browser.cjs`. Inspect the existing rig and sprites read-only. If a pose is missing, try existing mesh parameters first. If artwork is needed, create a separately named derived asset and record how to review it.

**Behavior.** Track activity separately from emotion. Idle uses blinking, breathing and slight head motion. Microphone start enters listening. Submission enters thinking. Actual audio onset enters speaking, then playback completion returns to idle. Mute, interruption, permission denial and clear must return to a consistent state. Blend facial and gaze parameters across transitions. Map neutral, happy, sad and surprised to the existing expressive poses. Speech amplitude controls opening and silence closes the mouth. Trace the chosen expression and mouth level to the rendered frame.

**Done test.** Exercise every named expression and activity plus idle → listening → thinking → speaking → idle. Capture labeled frames at start, middle and end of each transition, a contact sheet, and a timed clip showing speech, silence and interruption. Watch at normal speed and inspect frames for abrupt jumps, double lashes, mouth drift and motion after mute. Include an idle sequence long enough to show a blink and breathing. Record any new image or procedural adjustment and the exact frames Adi should review.

## Stage 4 — Validate the LLM-to-avatar contract end to end

**Files.** `companion_app/backend/model_adapter.py`, `backend/server.py`, `frontend/app.js`, `frontend/voice.js`, `backend/test_reze.py`, `tests/browser.cjs`, `tests/smoke.py`, shared conversation fixture and `companion_app/README.md`. Verify `chat_cli.py` compatibility. Change it only if necessary.

**Connection checkpoints.** (1) Exercise real Gemma text alone. (2) Generate and validate a text/emotion object with a known vocabulary. Cover absent, malformed and unsupported tags, preserving usable speech text and the existing web/CLI interfaces. (3) Send only reply text to the selected local voice. (4) Send the validated emotion to the avatar and start the speaking motion at playback. Use model-generated replies throughout.

**Done test.** Pass each checkpoint, then rerun the complete Stage 2 script through live STT, Gemma, TTS and WebGL. Save one correlated timeline per turn. Measure STT from recording stop to transcript, LLM from request to validated reply, TTS from synthesis request to playable audio, and animation onset relative to actual playback. Record user editing time separately, plus end-of-recording to first audible output excluding deliberate editing delay. Report cold start and warm median/p95 with sample counts. Verify topic changes, corrected facts, silent fallback, consent/clear behavior and absence of fictional user facts from persistent storage. Include representative urgent disclosures and review the actual replies for immediate, feasible help and unsupported claims. Document residual limitations, final evidence, stage commits and the exact launch command.

## Evidence and commits

Use separate run directories under `companion_app/test_outputs/stage-N/<run>/` for generated audio, synthetic transcripts, timings, screenshots and logs. Real user conversations are excluded. Each stage updates `PROGRESS.md` with what changed, commands, results, failures, evidence and the next stage. Preserve failed runs for comparison. Commit the scoped source, fixtures and compact result summary after each passing stage. Large generated media can stay in the local run directory. Use the sequence `Reze: verify local speech`, `Reze: verify multi-turn voice chat`, `Reze: verify avatar transitions`, and `Reze: verify full companion loop`. A failed gate keeps the current stage open.

**Approval recorded.** Adi approved proceeding and requested individual commits in the GitHub repository `Assistant`. The Reze source baseline is on its private `main` branch.
