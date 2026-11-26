# Stage 3 · Avatar behavior

[Handoff](README.md) · [Stage 2 acceptance](stage-2.md#2f) · [Progress](../PROGRESS.md)

Use the existing WebGL rig. Local source assets live under `companion_app/frontend/avatar/`. The renderer is [mesh-avatar.js](../companion_app/frontend/assets/mesh-avatar.js). Inspect available controls before adding art. Keep original character images and generated visual proof on the workstation.

[3A Wire activity events](#3a) · [3B Blend poses and mouth motion](#3b) · [3C Capture frames and clip](#3c) · [3D Commit Stage 3](#3d)

## 3A

> Connect the four activity states to actual browser events. Give each transition a test and update the status label from the same state.

**Read** [app.js](../companion_app/frontend/app.js), [voice.js](../companion_app/frontend/voice.js) and [index.html](../companion_app/frontend/index.html). Start a loopback test server using the [handoff commands](README.md#working-on-the-laptop).

| Event | Expected activity |
|---|---|
| Avatar ready or editable transcript awaiting Send | Idle |
| Microphone actually starts recording | Listening |
| User submits a message | Thinking |
| Playable speech reaches the audio output | Speaking |
| Speech finishes, is interrupted, or fails after the reply appears | Idle |
| Clear or denied mic permission | Idle, with mouth closed |

Keep emotion as a separate value, so a sad reply can be speaking. Give each asynchronous operation ownership of its state changes so an old completion cannot override a newer activity. Exercise the whole cycle and repeat with mic denial, mute, clear and playback failure. Record expected and observed events with timestamps. **Pass** when all paths settle correctly and no stale event reopens the mouth. **Next** [3B](#3b).

## 3B

> Make the four activities and four named expressions visually distinguishable. Reuse the existing rig, then demonstrate each change.

1. Read `initAvatar`, `updateGazeLoop`, `setCompanionEmotion` and the mouth callback in [app.js](../companion_app/frontend/app.js). List existing poses and movement controls. Map neutral, happy, sad and surprised to the existing expressive poses. Use the listening, thinking and speaking activities from 3A.
2. Retain blink, breathing and small head motion during idle. Give listening and thinking distinct subtle poses. Interpolate the parameters that can blend over successive frames. Preserve the user’s idle and gaze switches.
3. Drive mouth openness from real Web Audio volume or visemes. Check a quiet passage, a loud one, silence and abrupt stop. Review frontal and turned poses. Confirm the lip sprites track the face and eyelids stay aligned.
4. If a shape is missing, first try a new combination of existing mesh parameters. If that is insufficient, generate a separate derived asset or procedural shape. Document the change and the exact frame to review. Preserve the packed original.

**Pass** when each named emotion/activity can be inspected, transitions are smooth, silence closes the mouth and mute immediately stops further mouth motion. **Next** [3C](#3c).

## 3C

> Build and run a repeatable visual test. Save actual rendered frames and a short clip of a speaking-to-silence transition.

Create `companion_app/tests/avatar_states.cjs` or extend an existing Playwright test with the same coverage. If creating it, support `URL OUTPUT_DIRECTORY`. Reuse the Stage 2 browser session and synthetic mic fixture where helpful. Use screenshots of the rendered canvas and log the corresponding activity, expression, mouth level and time. Capture each expression, an idle blink/breath/head movement, and the start, middle and end of each transition in 3A. Capture a short clip of speech, silence and interruption. A test clock can make pose inspection repeatable; the speech trace needs real audio.

After implementing the indicated entry point:

```bash
node --check companion_app/tests/avatar_states.cjs
node companion_app/tests/avatar_states.cjs "$URL" "$RUN"
```

Use a new Stage 3 run directory. Save labeled frames, a contact sheet, clip and transition log there. If using an existing test entry point, record its actual command instead. Inspect the contact sheet and watch the clip at normal speed. If two frames appear identical, check the pixel output, asset mapping and capture timing before marking the pose as covered.

**Pass** when every named state and transition has corresponding frame evidence, the idle sequence shows motion, and speech onset, silence and mute agree with visible mouth motion. **Next** [3D](#3d).

## 3D

> Close the animation stage with evidence that another person can inspect.

Record the exact image and clip paths, what was generated or changed procedurally, and what Adi should inspect. Re-run the Stage 2 one-turn audio and Clear tests after the animation changes. Update [PROGRESS.md](../PROGRESS.md), inspect the staged diff, commit `Reze: verify avatar transitions` and push. **Next** [4A](stage-4.md#4a).
