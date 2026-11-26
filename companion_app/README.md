# Reze

Reze is a local AI friend with a persistent journal of her own interests. The web app and streaming console share the Gemma 2 9B model, the trained LoRA adapter, and one conversation implementation.

## Run

From the project root, use `./companion_app/run.sh` and open [Reze](http://127.0.0.1:8080). For streaming terminal chat, run `/home/adi/venv-ardupilot/bin/python chat_cli.py`. Use one interface at a time on the 8 GB GPU. The web server starts immediately and loads the cached model on its first chat request. The console supports `/clear` and `/quit`.

**Alongside other activities.** In browsers that support canvas capture and video picture-in-picture, use **Float Reze over other windows** in the chat header. The floating window mirrors the animated avatar. Chat, microphone input, and voice playback stay in the original tab. Return there to send messages. The **Coach me** starter sends a normal message to Gemma. You can describe your task and ask for a coaching cue or a preferred form of address. Reze receives the context you share in conversation.

## Architecture

```mermaid
flowchart LR
    T[Typed text or local Whisper dictation] --> W[Web session in tab memory]
    C[CLI session in process memory] --> P[Persona and context builder]
    W -->|POST /api/chat| P
    J[(Reze's SQLite journal)] -->|Recent entries| P
    J -->|Prior entries only| R[Independent daily writing prompt]
    R --> G[Local Gemma 2 with trained adapter]
    G -->|Daily self-entry only| J
    P --> G
    G -->|Reply and expression| A[Chat UI and WebGL avatar]
    A --> V[Local Kokoro speech and audio-driven mouth animation]
    G -->|Streamed reply| C
```

**Conversation.** Every conversational reply comes from the local model. Each request includes Reze’s identity, her recent journal entries, and as many recent complete exchanges as fit within 2,048 tokens, reserving 256 tokens for her answer. Gemma’s chat template expects alternating roles, so the header travels with the oldest included user turn. If the newest message alone exceeds the budget, the caller gets an input error. Inference requests within one server process share a lock and one loaded model.

**Expression and voice.** Gemma chooses a facial expression after finalizing the web reply. The backend validates the text and emotion together and maps them to the existing rig. Malformed metadata falls back to neutral. Mic capture, chat generation and audible playback independently drive listening, thinking and speaking poses. The browser records the microphone and sends mono 16 kHz audio to local Whisper. Review the transcript and press Send. Reze speaks through Kokoro Heart on the CPU. Web Audio drives the mouth from the generated waveform. Mute or Clear stops playback.

Run `./companion_app/setup_voice.sh` once to install the speech dependencies and download the local voices. Subsequent synthesis works offline. The first reply starts a worker that keeps the selected voice loaded. Kokoro Heart is the default on a full installation. A Piper-only installation uses Lessac. Start with `REZE_TTS_ENGINE=piper ./companion_app/run.sh` to select the faster voice or `REZE_TTS_ENGINE=kokoro ./companion_app/run.sh` to require Heart. The browser can use an installed local English system voice if the server has no speech assets.

**Two memory lifetimes.** The tab or console owns the transcript in RAM. Clearing the chat or starting a fresh session removes that context. The server processes requests without storing a user profile, embeddings, transcripts, or chat summaries. Once per local calendar day on first use, Reze generates a short independent entry about a creative interest. That call receives only earlier self-entries. Only its output can enter SQLite. A unique date and transaction prevent duplicate daily entries. Reads and writes retain the five most recent entries. Chat can refer to an entry, but has no operation to edit it. This also means a preference invented during a chat is session-only.

**Storage.** The default journal is `companion_app/state/reze.sqlite3`, outside the static frontend. Set `REZE_JOURNAL_PATH` to choose a separate character journal or a temporary test path. The web and CLI defaults point to the same file.

**Runtime.** The backend loads the locally cached four-bit base named in the adapter config and attaches `finetuned_gemma2_therapy`. At inference, each LoRA layer contributes half its trained update. The `ADAPTER_STRENGTH` constant in `backend/model_adapter.py` controls the multiplier. A value of 1.0 restores full strength. An inference failure surfaces as a system error. `GET /api/status` reports the configured engine and whether weights are loaded. The legacy launcher option `--local-model` is accepted.

**Behavior evaluation.** A local GPU comparison used nine turns across six conversations at full and half adapter strength, with the same prompts and sampling seed and an isolated journal per run. At half strength, Reze answered both perception questions directly and gave a vocabulary-card coaching cue using the requested title. Both runs drifted back to a previous task after a request to change topics. These observations guided the default setting. The staged acceptance results, observed latency and limitations are in [the project progress log](../PROGRESS.md).
