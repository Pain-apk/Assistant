#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ -x .voice-env/bin/python ]] || python3 -m venv .voice-env
.voice-env/bin/python -m pip install --disable-pip-version-check 'piper-tts==1.3.0' 'faster-whisper==1.2.1' 'kokoro-onnx==0.4.9'
HF_HUB_DISABLE_XET=1 .voice-env/bin/python - <<'PY'
from huggingface_hub import snapshot_download
snapshot_download("Systran/faster-whisper-tiny.en", local_dir="voice_models/whisper",
                  allow_patterns=["model.bin","config.json","tokenizer.json","vocabulary.*","preprocessor_config.json","README.md"])
snapshot_download("rhasspy/piper-voices", local_dir="voice_models/piper",
                  allow_patterns=["en/en_US/lessac/medium/en_US-lessac-medium.onnx*",
                                  "en/en_US/lessac/medium/MODEL_CARD"])
PY

mkdir -p voice_models/kokoro
cd voice_models/kokoro
get_asset() {
    local name="$1" expected="$2"
    if [[ ! -e "$name" ]]; then
        local temp
        temp=$(mktemp ".${name}.XXXXXX")
        if curl --fail --location --retry 2 --output "$temp" \
            "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$name" \
            && echo "$expected  $temp" | sha256sum --check --status; then
            mv -n "$temp" "$name"
        fi
        rm -f -- "$temp"
    fi
    echo "$expected  $name" | sha256sum --check
}
get_asset kokoro-v1.0.int8.onnx 6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb
get_asset voices-v1.0.bin bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d
