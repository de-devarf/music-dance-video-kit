#!/bin/bash
# usage: work/sheet.sh <name> <query> <t>   -> work/sheets/<name>.png (one contact sheet)
cd "$(dirname "$0")/.."
rm -rf work/tmp/sheet_$1
python -X utf8 tools/web-engine/render_web.py video --query "$2" --stills "$3" --out work/tmp/sheet_$1 2>&1 | grep -v "X4122\|PCFSoft\|page ready" 
mkdir -p work/sheets
i=0
for f in work/tmp/sheet_$1/*.png; do
  if [ $i -eq 0 ]; then cp "$f" work/sheets/$1.png; else cp "$f" work/sheets/$1_$i.png; fi
  i=$((i+1))
done
rm -rf work/tmp/sheet_$1
