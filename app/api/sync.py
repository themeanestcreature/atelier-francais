"""Vercel Python function: /api/sync  — passcode cloud sync backed by Upstash Redis (REST).

GET  /api/sync                       -> {"configured": bool}
POST /api/sync {code, since, items}  -> {"ok":true,"mx":<server clock>,"items":{key:{ts,sv,d}}}
  items: {key: {ts:<client ms>, d:<json | null for delete>}}; the newest ts per key wins (server merge in Lua).
Redis layout: one hash per passcode (key = sha256(salt + code)); field = item key; value = "ts|sv|json"; field "_mx" = last write clock.
The passcode itself is never stored. Env: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL / KV_REST_API_TOKEN), optional SYNC_SALT.
"""
import hashlib, json, os, re, time, urllib.request
from http.server import BaseHTTPRequestHandler

KEY_RE = re.compile(r"^[cspmrv]:[A-Za-z0-9_.:-]{1,80}$")  # c cards, s statuses, p prefs, m songs, r review schedule, v Mistake Vault
MAX_ITEMS, MAX_ITEM, MAX_BODY = 200, 250_000, 900_000
LUA = """
local sv=tonumber(ARGV[1]); local mx=tonumber(redis.call('HGET',KEYS[1],'_mx') or '0') or 0
if sv<=mx then sv=mx+1 end
local i=2; local wrote=false
while i<=#ARGV do
  local ts=tonumber(ARGV[i+1]); local cur=redis.call('HGET',KEYS[1],ARGV[i]); local ok=true
  if cur then local cts=tonumber(string.match(cur,'^(%d+)|')); if cts and cts>=ts then ok=false end end
  if ok then redis.call('HSET',KEYS[1],ARGV[i],ARGV[i+1]..'|'..string.format('%.0f',sv)..'|'..ARGV[i+2]); wrote=true end
  i=i+3
end
if wrote then redis.call('HSET',KEYS[1],'_mx',string.format('%.0f',sv)); return sv end
return mx
"""


def _cfg():
    u = os.environ.get("UPSTASH_REDIS_REST_URL") or os.environ.get("KV_REST_API_URL")
    t = os.environ.get("UPSTASH_REDIS_REST_TOKEN") or os.environ.get("KV_REST_API_TOKEN")
    return (u.rstrip("/"), t) if u and t else None


def _redis(cmd):
    u, t = _cfg()
    req = urllib.request.Request(u, data=json.dumps(cmd).encode(), method="POST",
                                 headers={"Authorization": "Bearer " + t, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=8) as r:
        j = json.loads(r.read())
    if "error" in j:
        raise RuntimeError(j["error"])
    return j.get("result")


def _send(h, code, obj):
    b = json.dumps(obj, separators=(",", ":")).encode()
    h.send_response(code)
    h.send_header("Content-Type", "application/json")
    h.send_header("Content-Length", str(len(b)))
    h.send_header("Cache-Control", "no-store")
    h.end_headers()
    h.wfile.write(b)


def handle_get(h):
    _send(h, 200, {"configured": _cfg() is not None})


def handle_post(h):
    if not _cfg():
        return _send(h, 503, {"error": "not_configured"})
    try:
        n = int(h.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            return _send(h, 413, {"error": "too_large"})
        body = json.loads(h.rfile.read(n) or b"{}")
        code = re.sub(r"[^a-z0-9]", "", str(body.get("code", "")).lower())
        if len(code) < 12:
            return _send(h, 400, {"error": "code_too_short"})
        since = int(body.get("since") or 0)
        items = body.get("items") or {}
        if not isinstance(items, dict) or len(items) > MAX_ITEMS:
            return _send(h, 400, {"error": "bad_items"})
        now = int(time.time() * 1000)
        args = []
        for k, v in items.items():
            if not KEY_RE.match(k) or not isinstance(v, dict):
                return _send(h, 400, {"error": "bad_key"})
            j = json.dumps(v.get("d"), separators=(",", ":"), ensure_ascii=False)
            if len(j) > MAX_ITEM:
                return _send(h, 413, {"error": "item_too_large", "key": k})
            args += [k, str(min(int(v.get("ts") or 0), now + 600_000)), j]
        rk = "af:v1:" + hashlib.sha256((os.environ.get("SYNC_SALT", "") + ":" + code).encode()).hexdigest()[:40]
        if args:
            mx = int(_redis(["EVAL", LUA, 1, rk, str(now)] + args))
        else:
            mx = int(_redis(["HGET", rk, "_mx"]) or 0)
        out = {}
        if mx > since:
            flat = _redis(["HGETALL", rk]) or []
            for i in range(0, len(flat), 2):
                f, v = flat[i], flat[i + 1]
                if f == "_mx":
                    continue
                ts, sv, j = v.split("|", 2)
                if int(sv) > since:
                    out[f] = {"ts": int(ts), "sv": int(sv), "d": json.loads(j)}
        _send(h, 200, {"ok": True, "mx": mx, "items": out})
    except Exception as e:
        _send(h, 502, {"error": "backend_failed", "detail": str(e)[:200]})


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        handle_get(self)

    def do_POST(self):
        handle_post(self)
