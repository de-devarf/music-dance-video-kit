#!/bin/bash
# usage: work/stills.sh <name> <times> [query]  -> work/stills/<name>/still-*.png
cd "$(dirname "$0")/.."
rm -rf work/stills/$1
python -X utf8 tools/web-engine/render_web.py video --query "${3:-label=1}" --stills "$2" --out work/stills/$1 2>&1 | grep -v "X4122\|PCFSoft\|page ready\|^still"
ls work/stills/$1 | tr '\n' ' '
