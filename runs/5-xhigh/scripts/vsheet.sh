#!/bin/bash
# vsheet.sh <video> <start> <end> <step> <name> [cols] [thumbw] : contact sheet cut from a rendered video
cd "$(dirname "$0")/.."
v=$1; a=$2; b=$3; step=$4; name=$5; cols=${6:-8}; tw=${7:-480}
rm -rf "work/vs_$name"; mkdir -p "work/vs_$name"
python - "$v" "$a" "$b" "$step" "work/vs_$name" <<'PY'
import subprocess, sys
v, a, b, s, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
t = a
while t < b:
    f = round(t * 30)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{f / 30:.4f}", "-i", v, "-frames:v", "1", f"{out}/still-{f / 30:08.3f}.png"], check=True)
    t += s
PY
python scripts/tile.py "work/$name.png" "$cols" "$tw" work/vs_$name/*.png
