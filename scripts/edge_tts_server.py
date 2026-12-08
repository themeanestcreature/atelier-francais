#!/usr/bin/env python3
"""Local Edge Neural TTS proxy + static server for Atelier Français.

Browsers cannot talk to Microsoft's Edge TTS endpoint directly (it needs special
WebSocket headers), and claude.ai's artifact CSP blocks outside fetches. So run
this on your own machine and open the app from it:

    pip install edge-tts
    python3 scripts/edge_tts_server.py            # then open http://localhost:8787/

GET /tts?voice=fr-FR-HenriNeural&rate=%2B10%25&pitch=-14Hz&text=Bonjour  ->  audio/mpeg
Audio is cached on disk (.tts-cache/), so repeats are instant and offline.
Binds to 127.0.0.1 only; only the three whitelisted voices are accepted.
--mock returns a short test tone instead of calling Microsoft (for QA).
"""
import argparse, asyncio, hashlib, io, math, re, struct, sys, wave
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parent.parent
VOICES = {"fr-FR-HenriNeural", "fr-FR-RemyMultilingualNeural", "fr-CA-AntoineNeural"}
RATE_RE = re.compile(r"^[+-]\d{1,3}%$")
PITCH_RE = re.compile(r"^[+-]\d{1,3}Hz$")
MAX_TEXT = 600
MOCK = False
CACHE = ROOT / ".tts-cache"


def mock_wav(text: str) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
        n = int(16000 * min(0.6, 0.1 + len(text) * 0.01))
        w.writeframes(b"".join(struct.pack("<h", int(3000 * math.sin(i / 12))) for i in range(n)))
    return buf.getvalue()


async def synth(text, voice, rate, pitch) -> bytes:
    import edge_tts
    out = bytearray()
    async for ch in edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).stream():
        if ch["type"] == "audio":
            out += ch["data"]
    return bytes(out)


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT / "app"), **k)

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")

    def do_OPTIONS(self):
        self.send_response(204); self._cors()
        self.send_header("Access-Control-Allow-Headers", "*"); self.end_headers()

    def _err(self, code, msg):
        self.send_response(code); self._cors(); self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers(); self.wfile.write(msg.encode())

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/tts/ping":
            self.send_response(200); self._cors(); self.end_headers(); self.wfile.write(b"ok"); return
        if u.path != "/tts":
            return super().do_GET()
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        text = (q.get("text") or "").strip()[:MAX_TEXT]
        voice, rate, pitch = q.get("voice", ""), q.get("rate", "+0%"), q.get("pitch", "+0Hz")
        if not text or voice not in VOICES or not RATE_RE.match(rate) or not PITCH_RE.match(pitch):
            return self._err(400, "bad request")
        key = hashlib.sha1("|".join([voice, rate, pitch, text, "mock" if MOCK else ""]).encode()).hexdigest()
        f = CACHE / (key + (".wav" if MOCK else ".mp3"))
        try:
            if not f.exists():
                data = mock_wav(text) if MOCK else asyncio.run(synth(text, voice, rate, pitch))
                if not data:
                    return self._err(502, "empty audio")
                CACHE.mkdir(exist_ok=True); f.write_bytes(data)
            data = f.read_bytes()
        except Exception as e:  # network down, edge-tts missing, etc.
            return self._err(502, f"edge-tts failed: {e}")
        self.send_response(200); self._cors()
        self.send_header("Content-Type", "audio/wav" if MOCK else "audio/mpeg")
        self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)

    def log_message(self, fmt, *a):
        if "/tts" in (a[0] if a else ""):
            sys.stderr.write("tts " + (a[0] if a else "") + "\n")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8787)
    ap.add_argument("--mock", action="store_true")
    a = ap.parse_args(); MOCK = a.mock
    print(f"Atelier Français on http://localhost:{a.port}/  (TTS: {'MOCK' if MOCK else 'Edge Neural'})")
    ThreadingHTTPServer(("127.0.0.1", a.port), H).serve_forever()
