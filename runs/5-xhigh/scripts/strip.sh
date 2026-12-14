#!/bin/bash
# strip.sh <name> <start> <end> <fps> <cols> [query]  -> work/<name>.png : every frame of a range, small, as a sheet
cd "$(dirname "$0")/.."
name=$1; a=$2; b=$3; fps=$4; cols=$5; q=${6:-k=1}
W=${W:-320}; H=${H:-360}
rm -rf "work/sp_$name"
python -X utf8 tools/web-engine/render_web.py src --query "$q" --width $W --height $H --fps $fps --frames-dir "work/sp_$name" --start $a --end $b 2>&1 | grep -Ev "X4122|^wrote|page ready|PCFSoft"
python scripts/tile.py "work/$name.png" "$cols" $W work/sp_$name/*.jpg
