#!/usr/bin/env python3
"""Local dev server: serves app/ and runs the SAME functions that Vercel runs (app/api/tts.py, app/api/sync.py).

    pip install edge-tts
    python3 scripts/edge_tts_server.py            # http://localhost:8787/
    --mock   return a test tone instead of calling Microsoft (QA)
Sync needs UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN in the environment (see docs/CLOUD.md).
"""
import argparse, os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "app" / "api"))
import tts, sync  # noqa: E402


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT / "app"), **k)

    def do_GET(self):
        p = urlparse(self.path).path
        if p in ("/api/tts", "/tts"):
            return tts.handle_get(self)
        if p == "/api/sync":
            return sync.handle_get(self)
        super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path == "/api/sync":
            return sync.handle_post(self)
        self.send_error(404)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()

    def log_message(self, fmt, *a):
        if "/api/" in (a[0] if a else ""):
            sys.stderr.write("api " + (a[0] if a else "") + "\n")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8787)
    ap.add_argument("--mock", action="store_true")
    a = ap.parse_args()
    if a.mock:
        os.environ["AF_TTS_MOCK"] = "1"
    print(f"Atelier Français on http://localhost:{a.port}/  (TTS: {'MOCK' if a.mock else 'Edge Neural'}; sync: {'on' if sync._cfg() else 'off - set Upstash env'})")
    ThreadingHTTPServer(("127.0.0.1", a.port), H).serve_forever()
