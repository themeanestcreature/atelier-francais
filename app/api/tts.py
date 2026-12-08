"""Vercel Python function: GET /api/tts?text=&voice=&rate=&pitch=  ->  audio/mpeg (Microsoft Edge neural TTS).

Only three whitelisted voices; short text only. The response is immutable, so Vercel's CDN and the browser
cache every distinct phrase after the first request (repeat plays cost nothing).
Set AF_TTS_MOCK=1 to return a test tone instead of calling Microsoft (used by qa/); AF_TTS_PROXY is only for sandboxes that force an HTTP proxy.
"""
import asyncio, io, json, math, os, re, struct, wave
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

VOICES = {"fr-FR-HenriNeural", "fr-FR-RemyMultilingualNeural", "fr-CA-AntoineNeural"}
RATE_RE = re.compile(r"^[+-]\d{1,3}%$")
PITCH_RE = re.compile(r"^[+-]\d{1,3}Hz$")
MAX_TEXT = 400


def _mock_wav(text):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
        n = int(16000 * min(0.6, 0.1 + len(text) * 0.01))
        w.writeframes(b"".join(struct.pack("<h", int(3000 * math.sin(i / 12))) for i in range(n)))
    return buf.getvalue()


async def _synth(text, voice, rate, pitch):
    import edge_tts
    out = bytearray()
    async for ch in edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=os.environ.get("AF_TTS_PROXY") or None).stream():
        if ch["type"] == "audio":
            out += ch["data"]
    return bytes(out)


def _send(h, code, body, ctype, cache="no-store"):
    h.send_response(code)
    h.send_header("Content-Type", ctype)
    h.send_header("Content-Length", str(len(body)))
    h.send_header("Cache-Control", cache)
    h.send_header("Access-Control-Allow-Origin", "*")
    h.end_headers()
    h.wfile.write(body)


def handle_get(h):
    q = {k: v[0] for k, v in parse_qs(urlparse(h.path).query).items()}
    text = (q.get("text") or "").strip()[:MAX_TEXT]
    voice, rate, pitch = q.get("voice", ""), q.get("rate", "+0%"), q.get("pitch", "+0Hz")
    if not text or voice not in VOICES or not RATE_RE.match(rate) or not PITCH_RE.match(pitch):
        return _send(h, 400, b'{"error":"bad_request"}', "application/json")
    mock = os.environ.get("AF_TTS_MOCK") == "1"
    try:
        data = _mock_wav(text) if mock else None
        err = None
        for _ in range(2 if not mock else 0):  # one retry: Microsoft sometimes drops the first socket
            try:
                data = asyncio.run(_synth(text, voice, rate, pitch))
                if data:
                    break
            except Exception as e:  # noqa
                err = e
        if not data:
            raise RuntimeError(err or "empty audio")
    except Exception as e:
        return _send(h, 502, json.dumps({"error": "edge_failed", "detail": str(e)[:200]}).encode(), "application/json")
    _send(h, 200, data, "audio/wav" if mock else "audio/mpeg", "public, max-age=31536000, s-maxage=31536000, immutable")


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        handle_get(self)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()
