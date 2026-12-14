#!/bin/bash
# usage: work/strip.sh <name> <start> <end> [cols] [query] -> work/strips/<name>.png : every frame of [start, end)
cd "$(dirname "$0")/.."
rm -rf work/tmp/strip_$1
python -X utf8 tools/web-engine/render_web.py video --query "${5:-mb=8&label=1}" --frames-dir work/tmp/strip_$1 --start $2 --end $3 2>&1 | grep -v "X4122\|PCFSoft\|page ready\|wrote frames"
mkdir -p work/strips
python - <<PY
from pathlib import Path
from PIL import Image
files = sorted(Path("work/tmp/strip_$1").glob("*.jpg"))
cols = ${4:-6}
tw, th = 1920 // cols, 1080 // cols
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (tw * cols, th * rows))
for i, f in enumerate(files):
    sheet.paste(Image.open(f).convert("RGB").resize((tw, th), Image.LANCZOS), ((i % cols) * tw, (i // cols) * th))
sheet.save("work/strips/$1.png")
print("work/strips/$1.png", len(files), "frames")
PY
rm -rf work/tmp/strip_$1
