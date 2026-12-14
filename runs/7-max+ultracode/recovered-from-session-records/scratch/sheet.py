import sys
from PIL import Image, ImageDraw
# usage: sheet.py dst cols x0 y0 x1 y1 scale file...
dst, cols, x0, y0, x1, y1 = sys.argv[1], int(sys.argv[2]), *map(int, sys.argv[3:7]); s = float(sys.argv[7]); files = sys.argv[8:]
tiles = []
for f in files:
    im = Image.open(f).convert("RGB").crop((x0, y0, x1, y1))
    im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    d = ImageDraw.Draw(im); d.rectangle((0, 0, 230, 16), fill=(0, 0, 0)); d.text((3, 2), f.replace("\\", "/").split("/")[-1], fill=(140, 255, 240))
    tiles.append(im)
w, h = tiles[0].size; rows = (len(tiles) + cols - 1) // cols
sh = Image.new("RGB", (cols * (w + 4) + 4, rows * (h + 4) + 4), (24, 24, 28))
for k, im in enumerate(tiles): sh.paste(im, (4 + (k % cols) * (w + 4), 4 + (k // cols) * (h + 4)))
sh.save(dst); print(dst, sh.size)
