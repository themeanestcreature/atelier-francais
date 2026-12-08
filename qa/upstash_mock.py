#!/usr/bin/env python3
"""Mock Upstash Redis REST (POST / with a JSON command array) backed by fakeredis WITH real Lua, for qa/sync-qa.*"""
import json, sys
import fakeredis
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
R = fakeredis.FakeStrictRedis(decode_responses=True)
class H(BaseHTTPRequestHandler):
    def do_POST(self):
        cmd = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.headers.get("Authorization") != "Bearer testtoken":
            out, code = {"error": "Unauthorized"}, 401
        else:
            try:
                res = R.execute_command(*cmd)
                if isinstance(res, dict): res = [x for kv in res.items() for x in kv]  # real Upstash returns a flat array
                out, code = {"result": res}, 200
            except Exception as e: out, code = {"error": str(e)}, 400
        b = json.dumps(out).encode(); self.send_response(code); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def log_message(self, *a): pass
ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8790), H).serve_forever()
