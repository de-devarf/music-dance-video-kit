import sys
from PIL import Image
# usage: crop.py src x0 y0 x1 y1 scale dst
src, x0, y0, x1, y1, s, dst = sys.argv[1], *map(int, sys.argv[2:6]), float(sys.argv[6]), sys.argv[7]
im = Image.open(src).convert("RGB").crop((x0, y0, x1, y1))
im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
im.save(dst); print(dst, im.size)
