#!/usr/bin/env bash
# ==============================================================================
# Reze local web launcher
# ==============================================================================
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

# Python interpreter selection
if [ -f "/home/adi/venv-ardupilot/bin/python" ]; then
    PY_BIN="/home/adi/venv-ardupilot/bin/python"
elif [ -f "/home/adi/Documents/psy/.venv/bin/python" ]; then
    PY_BIN="/home/adi/Documents/psy/.venv/bin/python"
else
    PY_BIN="$(command -v python3)"
fi

exec "$PY_BIN" "$DIR/backend/server.py" "$@"
