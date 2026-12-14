#!/bin/bash
# stills.sh <name> <cols> <times comma-separated> [extra query]  -> work/<name>.png contact sheet (k=6, 960x540)
cd "$(dirname "$0")/.."
name=$1; cols=$2; times=$3; q=${4:-k=6}
rm -rf "work/st_$name"
python -X utf8 tools/web-engine/render_web.py src --query "$q" --width 960 --height 540 --stills "$times" --out "work/st_$name" 2>&1 | grep -Ev "X4122|^still|page ready|PCFSoft" 
python scripts/tile.py "work/$name.png" "$cols" 960 work/st_$name/*.png
