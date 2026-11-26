# Implement Reze one task at a time

Start on Adi’s workstation in `/home/adi/Documents/psy`. The private GitHub repository carries source and test fixtures. This workstation also has the trained adapter, base model, avatar, speech models and unfinished local edits.

| Order | Task sheet | Start when |
|---|---|---|
| 0–1 | [Accepted plan](../IMPLEMENTATION_PLAN.md) and [measured results](../PROGRESS.md#stage-1-results) | Already passed. Adi selected Kokoro Heart. |
| 2 | [Spoken conversation, cards 2A–2F](stage-2.md#2a) | **Start at 2A** for this handoff. |
| 3 | [Avatar behavior, cards 3A–3D](stage-3.md#3a) | Stage 2 has a passing scored run and a stage commit. |
| 4 | [LLM integration and release, cards 4A–4E](stage-4.md#4a) | Stage 3 has passing visual evidence and a stage commit. |

## Starter prompt

```text
Work in /home/adi/Documents/psy on the Reze companion. Read PROGRESS.md and handoff/README.md, then open the first unfinished card linked in PROGRESS.md. The starting card at handoff is 2A in handoff/stage-2.md. Execute that card now. Inspect existing changes first, reuse working code, run the specified test, and record the actual result, evidence path and next card in PROGRESS.md. Fix a failed check before advancing. Preserve the local models, avatar, data and other people's edits. Keep chat history in RAM and use an isolated journal for tests. Gemma writes every conversational reply. Leave V1 for later. Continue one card at a time after its checks pass. If you must stop, leave the exact next card and evidence path. Commit each passing stage separately and push to Pain-apk/Assistant.
```

Reuse this prompt for the next agent. For a single focused job, append the quoted prompt from the selected card. Each card gives the minimum files to read, the work to do, and the proof to save.

## Working on the laptop

1. Run the commands below from the project root. Inspect `git diff` and `git status` before editing. At handoff the local model adapter has a candidate recall fix and the playback test exports its audio probe. Inspect those diffs before reusing either. The [Stage 2 sheet](stage-2.md) also works from the last published source if those edits are absent.
2. Create a new evidence directory for each attempt. Substitute the current stage number. Run shell blocks in the same terminal, or set `RUN` to its printed absolute path again in a new shell. Record that path in the progress line. Keep earlier failures available for comparison.
3. For GPU tests use one model server. `smoke.py` starts and stops its own. For a multi-turn test, launch a separate loopback server using the command below after smoke exits. Use only the journal created for that run. If the GPU is already occupied, identify the process before launching another copy. Stop your own foreground test server with Ctrl-C when finished.
4. Open only the files named in the current card. Work through the app entry point a person actually uses. A stubbed reply is useful for an isolated UI test. A conversation pass requires real STT, Gemma, Kokoro and browser playback.
5. Keep user conversations in session RAM and the persistent journal limited to Reze’s independently generated interests. Preserve the original weights, avatar and training data. Keep local media, journals and corpora out of Git. Use new files for derived assets. Limit changes to Reze.

```bash
cd /home/adi/Documents/psy
git status --short --branch
git log -4 --oneline
python3 -m unittest discover -s companion_app/backend
export PATH="/home/adi/.unsloth/node/bin:$PATH"
node --version
nvidia-smi --query-gpu=name,memory.used,memory.total --format=csv,noheader
```

**Create an evidence directory** (Stage 2 example).

```bash
mkdir -p companion_app/test_outputs/stage-2
RUN=$(mktemp -d "$PWD/companion_app/test_outputs/stage-2/run-XXXXXXXX")
echo "$RUN"
```

**Start a test server** only for cards that use a running server. Run this in its own terminal and leave it open. Set `RUN` to the evidence directory first. In the test terminal set `URL` to the actual loopback address it prints. Port zero chooses a free port.

```bash
REZE_TTS_ENGINE=kokoro REZE_JOURNAL_PATH="$RUN/self.sqlite3" \
  HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 ./companion_app/run.sh --port 0
```

```bash
curl --fail --silent --show-error "$URL/api/status"
```

Expect `voice.speak` and `voice.transcribe` to be true. `loaded` becomes true after the first chat. A fresh checkout needs the workstation’s private assets before integration tests will work. The [app guide](../companion_app/README.md) explains setup.

## Close a card

Append a short entry to [PROGRESS.md](../PROGRESS.md). Use the actual paths that the next agent can open.

```text
Card / pass or fail:
Files changed:
Command actually run and exit status:
Observed result (include failing turn or frame):
Evidence directory and filenames:
Next card, or smallest fix to retry:
```

On failure, preserve the run, identify the first failing boundary, fix it, and rerun into a new directory. State a blocker if hardware, an asset or a real preference prevents progress. On a stage pass, update the stage table, stage only named related files, inspect the staged diff, commit and push. The stage sheets give commit messages. Update the next-card link in PROGRESS.md after each passed card.
