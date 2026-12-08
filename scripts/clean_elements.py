"""Batch background removal for /assets/elements -> /public/elements-clean.

Modes per source image:
  split   : sticker sheet on a flat background. Edge-connected background -> transparent,
            then each connected sticker is cropped into its own PNG.
  single  : one object on a flat background -> one transparent PNG.
  rembg   : illustrated subject on a tinted/photo background -> rembg (u2net) cutout.
  skip    : overlapping items on a photo backdrop; cannot be separated cleanly.
  pattern : full-bleed texture; background is the design, so it is copied to /public/patterns as PNG.
Usage: python3 -I scripts/clean_elements.py <assets/elements> <public>
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC, PUB = sys.argv[1], sys.argv[2]
OUT, PAT = os.path.join(PUB, "elements-clean"), os.path.join(PUB, "patterns")
os.makedirs(OUT, exist_ok=True); os.makedirs(PAT, exist_ok=True)

MODES = {  # decided from the visual audit (see docs/element-audit.md)
    "01": "pattern", "02": "split", "03": "split", "04": "single", "05": "split", "06": "pattern",
    "07": "split", "08": "split", "09": "pattern", "10": "rembg", "11": "skip", "12": "split",
    "13": "split", "14": "pattern", "15": "split", "16": "split", "17": "single", "18": "pattern",
    "19": "single", "20": "single", "21": "split", "22": "split", "23": "pattern", "24": "split",
    "25": "pattern",
}
TOL = 28          # colour distance from background still treated as background
# Creator watermarks / Canva title text found during review — never shipped.
EXCLUDE = {"elements-08-01", "elements-08-02", "elements-08-03", "elements-15-01", "elements-15-02", "elements-15-25", "elements-22-01"}
MIN_AREA = 0.0025 # pieces smaller than 0.25% of the sheet are specks / text fragments
GROUP_PX = 6      # dilation radius that groups a sticker with its own tiny parts

def bg_color(a):
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]).reshape(-1, 3)
    return np.median(border, axis=0)

def bg_mask(a):
    """True where pixel is background colour AND connected to the image edge."""
    near = np.linalg.norm(a.astype(int) - bg_color(a), axis=2) < TOL
    lab, _ = ndimage.label(near)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    return np.isin(lab, edge[edge > 0])

def to_rgba(img, fg):
    alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    out = img.convert("RGBA"); out.putalpha(alpha); return out

manifest = []
for f in sorted(os.listdir(SRC)):
    if not f.endswith(".jpg"): continue
    key = f.split("-")[1][:2]; mode = MODES[key]; name = f[:-4]
    img = Image.open(os.path.join(SRC, f)).convert("RGB"); a = np.asarray(img)
    if mode == "skip":
        manifest.append({"source": f, "mode": mode, "files": []}); print(f"{f}: skip"); continue
    if mode == "pattern":
        img.save(os.path.join(PAT, name + ".png")); manifest.append({"source": f, "mode": mode, "files": [f"patterns/{name}.png"]}); continue
    if mode == "rembg":
        from rembg import remove
        cut = remove(img); cut = cut.crop(cut.getbbox()); p = f"{name}.png"
        cut.save(os.path.join(OUT, p)); manifest.append({"source": f, "mode": mode, "files": [f"elements-clean/{p}"]}); continue
    fg = ndimage.binary_fill_holes(~bg_mask(a)) if mode == "single" else ~bg_mask(a)
    fg = ndimage.binary_opening(fg, iterations=1)
    rgba = to_rgba(img, fg)
    files = []
    if mode == "single":
        p = f"{name}.png"; rgba.crop(rgba.getbbox()).save(os.path.join(OUT, p)); files.append(f"elements-clean/{p}")
    else:
        lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=GROUP_PX))
        boxes = [s for s in ndimage.find_objects(lab)]
        k = 0
        for i, sl in enumerate(boxes, 1):
            piece = (lab[sl] == i) & fg[sl]
            if piece.sum() < MIN_AREA * fg.size: continue
            k += 1
            if f"{name}-{k:02d}" in EXCLUDE: continue
            crop = rgba.crop((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
            al = np.asarray(crop.getchannel("A")).copy(); al[~(lab[sl] == i)] = 0
            crop.putalpha(Image.fromarray(al)); p = f"{name}-{k:02d}.png"
            crop.save(os.path.join(OUT, p)); files.append(f"elements-clean/{p}")
    manifest.append({"source": f, "mode": mode, "files": files})
    print(f"{f}: {mode:7} -> {len(files)} file(s)")
json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
print("total transparent PNGs:", len([x for m in manifest for x in m["files"] if x.startswith("elements-clean")]))
