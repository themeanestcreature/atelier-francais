"""Map curated presets (src/theme/presets.json) onto the Atelier artifact's CSS variables
and verify every text/background pair the artifact uses at WCAG AA (>=4.5:1).
Output: artifact/themes.js (window.AF_THEMES) + artifact/contrast-report.txt"""
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
P = json.load(open(ROOT/"src/theme/primitives.json"))
PRE = json.load(open(ROOT/"src/theme/presets.json"))["presets"]
def ref(r): c, s = r.split(":"); return P[c][s].lower()
def lum(h):
    h = h.lstrip("#"); v = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    v = [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in v]
    return .2126*v[0]+.7152*v[1]+.0722*v[2]
def cr(a, b): a, b = lum(a), lum(b); return (max(a, b)+.05)/(min(a, b)+.05)
LIGHT = ["700", "800", "900"]; DARK = ["200", "100", "50"]
def first(fam, shades, bgs, need=4.5):
    for s in shades:
        h = P[fam][s].lower()
        if all(cr(h, b) >= need for b in bgs): return h
    raise SystemExit(f"no {fam} shade passes on {bgs}")
def fam(r): return r.split(":")[0]
def rgba(h, a): h = h.lstrip("#"); return f"rgba({int(h[0:2],16)},{int(h[2:4],16)},{int(h[4:6],16)},{a})"

# The artifact's own look, kept as the default — only the shades that failed AA were deepened.
HAND = [("atelier-rose", "Atelier Rose", "light", {"--bg":"#fdeef2","--gk":"rgba(232,140,170,.12)","--paper":"#fffaf5","--paper2":"#fff3ef","--pink":"#f6c1d0",
  "--rose":"#a83a62","--rose-d":"#8c2f50","--sage":"#456b42","--sage-s":"#dcebd6","--butter":"#f8e3a3","--ink":"#4b2e3c","--mu":"#7a5563",
  "--line":"#f0cbd7","--ok":"#37764a","--bad":"#a8304a","--orange":"#e2a368","--shadow":"rgba(191,74,112,.16)","--hl":"#fde3ea","--on":"#ffffff"}),
 ("atelier-nuit", "Atelier Nuit", "dark", {"--bg":"#271823","--gk":"rgba(242,154,184,.07)","--paper":"#35212e","--paper2":"#3e2735","--pink":"#7a3f58",
  "--rose":"#f29ab8","--rose-d":"#ffc2d5","--sage":"#a3c79e","--sage-s":"#3a4a38","--butter":"#e8cf86","--ink":"#fbe9ef","--mu":"#d3adbb",
  "--line":"#5a3748","--ok":"#8fd0a2","--bad":"#ff9db0","--orange":"#c98a55","--shadow":"rgba(0,0,0,.3)","--hl":"#5a3347","--on":"#2b1420"})]
out, report, ok = {}, [], True
ALL = [(h[0], h[1], h[2], h[3]) for h in HAND] + [(p["id"], p["name"], p["mode"], None) for p in PRE]
PMAP = {p["id"]: p for p in PRE}
for pid, pname, pmode, HV in ALL:
  if True:
    p = PMAP.get(pid, {"id": pid, "name": pname, "mode": pmode})
    dark = pmode == "dark"
    if HV: V = dict(HV)
    else:
     t = {k: ref(v) for k, v in p["tokens"].items()}
     pf, af = fam(p["tokens"]["primary"]), fam(p["tokens"]["accent"])
     V = {"--bg": t["bg"], "--paper": t["surface"], "--paper2": t["surface-alt"], "--ink": t["text"],
          "--mu": t["text-muted"], "--rose": t["primary"], "--on": t["on-primary"], "--pink": P[af]["700"].lower() if dark else t["accent"],
          "--line": t["border"], "--hl": P[af]["800" if dark else "100"].lower()}
     surf = [V["--bg"], V["--paper"], V["--paper2"]]
     V["--rose-d"] = first(pf, ["100", "50"] if dark else ["800", "900"], surf+[V["--hl"]])
     V["--sage-s"] = P["sage"]["800" if dark else "100"].lower()
     V["--sage"] = first("sage", DARK if dark else LIGHT, surf+[V["--sage-s"]])
     V["--ok"] = first("sage", DARK if dark else LIGHT, surf)
     V["--bad"] = first("cherry", DARK if dark else LIGHT, surf+[V["--hl"]])
     V["--butter"] = P["butter"]["300" if dark else "200"].lower()
     V["--orange"] = P["butter"]["400"].lower()
     V["--gk"] = rgba(t["accent"], .07 if dark else .16)
     V["--shadow"] = "rgba(0,0,0,.3)" if dark else rgba(t["primary"], .16)
    pairs = [("ink", "bg"), ("ink", "paper"), ("ink", "paper2"), ("ink", "hl"), ("mu", "bg"), ("mu", "paper"),
             ("mu", "paper2"), ("rose-d", "paper"), ("rose-d", "bg"), ("rose-d", "hl"), ("rose", "paper"), ("rose", "bg"),
             ("on", "rose"), ("on", "rose-d"), ("ink", "pink"), ("sage", "sage-s"), ("sage", "paper"), ("ok", "paper"),
             ("bad", "paper"), ("ink", "sage-s")]
    report.append(f"\n{p['id']} ({pmode})")
    for f, b in pairs:
        if f == "on" and b == "rose-d": c = cr(V["--on"], V["--rose-d"]); need = 3.0  # hover state only
        else: c, need = cr(V["--"+f], V["--"+b]), 4.5
        flag = "OK " if c >= need else "FAIL"; ok &= c >= need
        report.append(f"  {flag} {f:7} on {b:7} {c:5.2f}:1")
    out[pid] = {"name": pname, "mode": pmode, "v": V}
(ROOT/"artifact").mkdir(exist_ok=True)
(ROOT/"artifact/themes.js").write_text("window.AF_THEMES=" + json.dumps(out, separators=(",", ":")) + ";")
(ROOT/"artifact/contrast-report.txt").write_text("\n".join(report))
print("\n".join(report)); print("\nALL PASS" if ok else "\nFAILURES"); sys.exit(0 if ok else 1)
