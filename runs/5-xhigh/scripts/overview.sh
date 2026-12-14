#!/bin/bash
# overview.sh <a> <b> <step> <name> : contact sheet of the whole range (480x270 thumbs, 8 per row)
cd "$(dirname "$0")/.."
a=$1; b=$2; step=$3; name=$4
times=$(python -c "
a,b,s=$a,$b,$step
t=a; o=[]
while t<b: o.append('%.3f'%t); t+=s
print(','.join(o))")
rm -rf "work/ov_$name"
python -X utf8 tools/web-engine/render_web.py src --query "k=3" --width 640 --height 360 --stills "$times" --out "work/ov_$name" 2>&1 | grep -Ev "X4122|^still|page ready|PCFSoft"
python scripts/tile.py "work/$name.png" 8 480 work/ov_$name/*.png
