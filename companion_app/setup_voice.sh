#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .voice-env
.voice-env/bin/python -m pip install --disable-pip-version-check 'piper-tts==1.3.0' 'faster-whisper==1.2.1'
HF_HUB_DISABLE_XET=1 .voice-env/bin/python - <<'PY'
from huggingface_hub import snapshot_download
snapshot_download("Systran/faster-whisper-tiny.en", local_dir="voice_models/whisper",
                  allow_patterns=["model.bin","config.json","tokenizer.json","vocabulary.*","preprocessor_config.json","README.md"])
snapshot_download("rhasspy/piper-voices", local_dir="voice_models/piper",
                  allow_patterns=["en/en_US/lessac/medium/en_US-lessac-medium.onnx*",
                                  "en/en_US/lessac/medium/MODEL_CARD"])
PY
