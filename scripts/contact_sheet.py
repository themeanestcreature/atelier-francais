import sys, glob, os
from PIL import Image, ImageDraw
folder, out = sys.argv[1], sys.argv[2]
files = sorted(glob.glob(os.path.join(folder, "*.jpg")))
cols, cw, ch = 5, 300, 380
rows = (len(files)+cols-1)//cols
sheet = Image.new("RGB", (cols*cw, rows*ch), "white")
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB"); im.thumbnail((cw-10, ch-30))
    x, y = (i%cols)*cw, (i//cols)*ch
    sheet.paste(im, (x+5, y+5)); d.text((x+5, y+ch-22), os.path.basename(f), fill="black")
sheet.save(out)
