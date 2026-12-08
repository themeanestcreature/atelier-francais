"""Fallback dominant-colour extraction (ui-color-palette extract_dominant_colors failed server-side)."""
import sys, glob, os, json
from PIL import Image
out = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], "*.jpg"))):
    im = Image.open(f).convert("RGB"); im.thumbnail((200, 200))
    q = im.quantize(colors=8, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[:24]; counts = sorted(q.getcolors(), reverse=True)
    out[os.path.basename(f)] = ["#%02X%02X%02X" % tuple(pal[i*3:i*3+3]) for _, i in counts]
json.dump(out, open(sys.argv[2], "w"), indent=1)
for k, v in out.items(): print(k, " ".join(v))
