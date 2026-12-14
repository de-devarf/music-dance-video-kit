"""Tile images into one sheet: python scripts/tile.py out.png cols width img1 img2 ... (width = thumbnail width)."""
import sys
from PIL import Image, ImageDraw

out, cols, tw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
files = sys.argv[4:]
ims = [Image.open(f).convert("RGB") for f in files]
th = round(tw * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * th), (0, 0, 0))
d = ImageDraw.Draw(sheet)
for i, im in enumerate(ims):
    x, y = (i % cols) * tw, (i // cols) * th
    sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, y))
    label = files[i].replace("\\", "/").split("/")[-1].replace("still-", "").replace(".png", "").replace(".jpg", "")
    d.text((x + 6, y + 4), label, fill=(255, 255, 0))
sheet.save(out)
print(out, sheet.size)
