"""Tile the PNG stills of a folder into one sheet: python work/montage.py <folder> [cols] -> <folder>/_sheet.png"""
import sys
from pathlib import Path
from PIL import Image
folder = Path(sys.argv[1]); cols = int(sys.argv[2]) if len(sys.argv) > 2 else 3
files = sorted(f for f in folder.glob("*.png") if not f.name.startswith("_"))
tw, th = 1920 // cols, 1080 // cols
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (tw * cols, th * rows))
for i, f in enumerate(files):
    sheet.paste(Image.open(f).convert("RGB").resize((tw, th), Image.LANCZOS), ((i % cols) * tw, (i // cols) * th))
sheet.save(folder / "_sheet.png")
print(folder / "_sheet.png", len(files))
