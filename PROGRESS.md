# Reze progress

**26 November 2026 · Stage 0 complete · Stage 1 approved and in progress**

| Stage | Status | Evidence still required |
|---|---|---|
| 0 · Inventory and plan | Complete | Plan and baseline recorded in IMPLEMENTATION_PLAN.md |
| 1 · Local speech | In progress | Ten-sentence evidence, timings and voice selection |
| 2 · Spoken conversation | Pending | Fifteen distinct turns, continuity checks and latency log |
| 3 · Animation | Pending | State transitions, labeled frames and visual review |
| 4 · LLM integration | Pending | Validated emotion output and timed end-to-end replay |

## Inherited evidence

Before the Stage 0 request, Gemma produced local replies, Chromium rendered Reze and exercised picture-in-picture, and a synthetic Piper sentence was correctly transcribed by local Whisper. Three backend checks passed for memory isolation, journal rollover and audio input validation. Audio and transcripts from those checks were synthetic. These component checks predate the stage acceptance suite.

## Known failures and gaps

- The in-flight browser smoke run from before Stage 0 stopped at Playwright's attempt to uncheck the hidden input behind the styled gaze switch. The browser voice and mobile assertions later in that run were never reached. The failure identifies a test interaction problem; the visible control itself needs verification.
- An earlier dictation run hit an incompatible audio-decoder argument. The existing PCM path subsequently passed the one-sentence round trip.
- Earlier live conversations sometimes drifted back to a previous task, omitted a preferred name, or implied the assistant could place a call. More recent model-side changes still require end-to-end evaluation.
- The voice worker starts a new subprocess per request. Cold/warm measurements and naturalness comparisons are outstanding. The README predates the local voice changes.
- The Reze baseline was pushed as `a0e7436` on `main` in the private GitHub repository [Pain-apk/Assistant](https://github.com/Pain-apk/Assistant). The local-only avatar, models, data and self-journal are excluded.

## Next

Compare the two voices with Gemma resident, verify browser playback and save the ten-sentence results. V1 development is deferred.
