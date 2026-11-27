# Reze companion update

**Start at U1.** The earlier implementation passed its release suite. This update measures whether talking to Reze feels like spending time with a friend. Keep Gemma, the adapter, Kokoro Heart, the existing mesh and Reze’s self-only journal. V1 stays separate.

## What the live review found

On 27 November 2026 I ran six new spoken turns through Chromium, local Whisper, Gemma, Kokoro and WebGL, using a synthetic microphone and an isolated journal. The drawer joke carried across turns. When the speaker explained that the flat felt “weirdly quiet tonight,” Reze answered “It's nice to have something productive to do when things are quiet” and smiled. When invited to share something of her own, she said “Oh, nothing really.” Four replies rendered a smile; the other two used calm, which maps to neutral. She accurately said she could not see the editor. Whisper heard “medal” as “metal,” so the raw transcripts matter.

Recording stop to first audible output took **34.98 s cold and 7.08 s warm median** (five warm turns, including composer delay). The warm chat request alone took 5.03 s median. Today the user stops recording, reviews text and clicks Send. The app waits for an entire reply and WAV. The emotion tag drives the face; the voice receives only text. In my judgment, these behaviors fall short of the timing, emotional attunement and shared activity in Adi’s description of Isabella. The video metadata identifies Ezushi’s workout video; comparison of the performance relies on Adi’s description. [Isabella reference](https://www.youtube.com/watch?v=Et_4_ZER7HI)

Reze spontaneously wrote “You absolutely do! 🎉”. Local Whisper transcribed Kokoro’s audio as “You absolutely do. Party popper.” Commit `4881627` fixes the speech path while retaining emoji on screen. Chromium verified a mixed line with real Kokoro and an emoji-only line with zero synthesis requests. Local evidence lives in `companion_app/test_outputs/companion-review-AFmOcO/`: `conversation.json`, `emoji-roundtrip.json`, `first-reply.wav`, and `emoji-browser-after.json`.

## What to borrow

- **Open-LLM-VTuber** documents voice interruption, configurable initiative and optional scene input. Its implementation separates displayed text, spoken text and character actions at sentence boundaries. Use that separation for interruption and delivery. [Project overview](https://docs.llmvtuber.com/en/docs/intro/) · [Speech pipeline](https://github.com/Open-LLM-VTuber/Open-LLM-VTuber/blob/main/src/open_llm_vtuber/agent/transformers.py)
- **Project AIRI** documents voice activity detection, local Kokoro, avatar motion and game interaction. A character can have something specific to say because it shares an activity. Try that with one user-started focus session. [AIRI project](https://github.com/moeru-ai/airi#current-progress--roadmap)

These are documented features. Only Reze was run on this machine.

## Cards

Work from `/home/adi/Documents/psy`. Use one GPU server and a fresh `REZE_JOURNAL_PATH` for tests. Store synthetic evidence in a new `companion_app/test_outputs/companion-update/<card>-<run>/` directory. The thresholds below are proposed targets. Log misses honestly. For each card append the exact command, observation, evidence path and next card to [PROGRESS.md](../PROGRESS.md). Commit and push passing cards individually.

| Card | Prompt to execute | Done test |
|---|---|---|
| **U1 · Measure turn-taking** | Extend `companion_app/tests/conversation.cjs` or reuse its timing probe. Add a held-out fixture covering a joke, an emotional pivot, a request for quiet company and a return to an earlier activity. Include a short silence mid-sentence. Use the current app first. | Save the raw transcript, edits, actual reply, expression, recording-stop and first audible PCM for every turn. Record cold separately from at least five warm turns. Confirm the emoji regression still passes. |
| **U2 · Hands-free turns** | In `frontend/voice.js` and `app.js`, add an explicit conversation-mode toggle. Use local voice activity detection to end a turn and submit it automatically. Retain editable dictation. Stop all capture when the user exits. | Browser audio injection demonstrates two automatic turns, a brief mid-sentence pause that stays in one turn, and silence with no submission. Denial, Clear and exit release the microphone. |
| **U3 · Interruption** | Keep listening during playback in conversation mode. On user speech, cancel queued audio and stale generation. Track which words or chunks were actually played so future history reflects what the user heard. Handle self-echo. | Speak over Reze at early and late points. Target playback stop within 300 ms of detected user onset. Assert zero resumed stale chunks, zero self-triggered turns in the echo fixture and one valid response to the interruption. Log any physical speaker/mic behavior still unverified. |
| **U4 · Reduce dead air** | Instrument `backend/model_adapter.py`, `backend/server.py` and `backend/voice.py`. Identify which model passes cost time. Stream finalized, speakable clauses to Kokoro while later clauses are produced. Preserve urgent handling, clean text, cancellation and existing API callers. | Compare the same U1 fixture before/after. Target warm median end-of-speech to first meaningful reply audio under 2.5 s, excluding deliberate edits. Report p95 and sample count. Filler audio does not satisfy onset. Repeat the earlier 15-turn recall suite. |
| **U5 · Character and delivery** | Give Reze a consistent conversational voice. Reuse her journal when relevant. Allow quiet company, a personal opinion, or a callback. Coordinate face and vocal pacing per clause; preserve the speech-only emoji filter. | On unfamiliar prompts, review actual words, audio and frames together. A cheerful-to-lonely pivot gets a fitting response and expression; an invitation to share produces a specific self-grounded thought; silence can remain quiet. Review paraphrases, score failures and avoid scripted replies. Adi’s listening verdict is the final check on taste. |
| **U6 · Shared presence** | Implement one opt-in focus session, with start, quiet and stop. Give Gemma only observed session events such as elapsed time or a user-reported milestone. Schedule an agreed check-in; let Gemma write it. | Check-in occurs once at the agreed time, stays silent when paused, and never returns after stop. Reze distinguishes timer events from what she can actually see. A fresh session retains no user activity. Replay U1–U5 and document the launch command. |

## Paste into the smaller agent

```text
Work in /home/adi/Documents/psy. Read handoff/companion-update.md and the latest PROGRESS.md entry. Start at U1 unless the progress log records a later passing card. Implement one card at a time. Run its real test with an isolated journal, record the evidence and next card, and fix failures before advancing. Push each passing card separately. Keep Reze’s existing models, avatar, editable dictation and self-only memory. Leave V1 separate. Never hard-code a conversational reply to pass a fixture.
```
