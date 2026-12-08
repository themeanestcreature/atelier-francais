import sys, glob, os
from PIL import Image, ImageDraw
files = sorted(glob.glob(os.path.join(sys.argv[1], "*.png")))
cw, ch, cols = 120, 135, 14
rows = (len(files)+cols-1)//cols
s = Image.new("RGB", (cols*cw, rows*ch), "#7FB0A8"); d = ImageDraw.Draw(s)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGBA"); im.thumbnail((cw-8, ch-22))
    x, y = (i%cols)*cw, (i//cols)*ch; s.paste(im, (x+4, y+4), im)
    d.text((x+3, y+ch-16), os.path.basename(f)[9:-4], fill="black")
s.save(sys.argv[2])
