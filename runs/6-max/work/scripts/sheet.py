"""Tile a folder of frames (f00000.jpg ... or still-*.png) into one contact sheet with time labels.

  python work/scripts/sheet.py <frames_dir> <out.jpg> [--cols 8] [--w 384] [--fps 10] [--step 1] [--crop x0,y0,x1,y1]
"""
import argparse
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument("frames")
ap.add_argument("out")
ap.add_argument("--cols", type=int, default=8)
ap.add_argument("--w", type=int, default=384)
ap.add_argument("--fps", type=float, default=10)
ap.add_argument("--step", type=int, default=1)
ap.add_argument("--crop", default="")
a = ap.parse_args()

files = sorted(p for p in Path(a.frames).iterdir() if p.suffix.lower() in (".jpg", ".png"))[:: a.step]
if not files:
    raise SystemExit("no frames")
crop = [float(x) for x in a.crop.split(",")] if a.crop else None
tiles = []
for p in files:
    im = Image.open(p).convert("RGB")
    if crop:
        W, H = im.size
        im = im.crop((int(crop[0] * W), int(crop[1] * H), int(crop[2] * W), int(crop[3] * H)))
    h = round(a.w * im.height / im.width)
    im = im.resize((a.w, h), Image.LANCZOS)
    m = re.search(r"f(\d+)", p.stem)
    if m:
        label = f"{int(m.group(1)) / a.fps:.2f}"
    else:
        m = re.search(r"still-([\d.]+)", p.stem)
        label = m.group(1).lstrip("0") if m else p.stem
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 8 + 7 * len(label), 15), fill=(0, 0, 0))
    d.text((3, 2), label, fill=(255, 220, 120), font=ImageFont.load_default())
    tiles.append(im)
cols = a.cols
rows = (len(tiles) + cols - 1) // cols
tw, th = tiles[0].size
sheet = Image.new("RGB", (cols * tw, rows * th), (0, 0, 0))
for i, im in enumerate(tiles):
    sheet.paste(im, ((i % cols) * tw, (i // cols) * th))
Path(a.out).parent.mkdir(parents=True, exist_ok=True)
sheet.save(a.out, quality=90)
print("wrote", a.out, sheet.size, len(tiles), "tiles")
