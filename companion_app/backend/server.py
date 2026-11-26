#!/usr/bin/env python3
"""Serve the local Reze avatar and model-backed chat."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import json
from pathlib import Path
import sys

from model_adapter import Reze, InputError
import voice

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"


class CompanionHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mavatar": "application/octet-stream", ".js": "application/javascript"}

    def respond(self, status, data):
        body = json.dumps(data).encode()
        self.send_bytes(status, body, "application/json")

    def send_bytes(self, status, body, mime):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/status":
            self.respond(200, {"status": "online", "use_local_model": True, "engine": "local_gemma2",
                               "loaded": self.server.reze.model is not None, "avatar": "reze.mavatar", "voice": voice.available()})
        else:
            super().do_GET()

    def do_POST(self):
        if self.path not in {"/api/chat", "/api/voice/speak", "/api/voice/transcribe"}:
            self.send_error(404)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 2**20:
                raise InputError("Invalid request size.")
            body = self.rfile.read(size)
            if self.path == "/api/voice/transcribe":
                if self.headers.get_content_type() != "audio/wav":
                    raise InputError("Expected audio/wav.")
                self.respond(200, {"text": voice.run("transcribe", body).decode()})
                return
            if self.headers.get_content_type() != "application/json":
                raise InputError("Expected application/json.")
            data = json.loads(body)
            if not isinstance(data, dict):
                raise InputError("Expected a message object.")
            if self.path == "/api/voice/speak":
                text = data.get("text")
                if not isinstance(text, str) or not 0 < len(text.strip()) <= 4096:
                    raise InputError("Invalid speech text.")
                self.send_bytes(200, voice.run("speak", text.encode()), "audio/wav")
                return
            reply, emotion, engine = self.server.reze.generate(data.get("message"), data.get("history", []))
        except ValueError as error:
            self.respond(400, {"error": str(error)})
            return
        except Exception as error:
            if self.path.startswith("/api/voice/"):
                self.respond(503, {"error": "Local voice processing is unavailable."})
                return
            print(f"Local inference failed ({type(error).__name__})", file=sys.stderr, flush=True)
            self.respond(503, {"error": "Reze could not generate a reply. Check the local model runtime and GPU."})
            return
        self.respond(200, {"reply": reply, "emotion": emotion, "engine": engine, "timestamp": data.get("timestamp")})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--local-model", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    with ThreadingHTTPServer((args.host, args.port), partial(CompanionHandler, directory=str(FRONTEND))) as server:
        server.reze = Reze()
        print(f"Reze is listening at http://{args.host}:{server.server_port}", flush=True)
        server.serve_forever()
