#!/usr/bin/env bash
# strip.sh <name> <start> <end> [query] [fps] [cols] : render a low-res strip of the page and tile it
# env: SW, SH = frame size (default 640x360); TW = tile width in the sheet
set -e
cd "$(dirname "$0")/../.."
mkdir -p work/tmp
export TMP="$(pwd -W)/work/tmp" TEMP="$(pwd -W)/work/tmp"
NAME=$1; START=$2; END=$3; QUERY=${4:-}; FPS=${5:-10}; COLS=${6:-8}
rm -rf "work/strips/$NAME"
python -X utf8 tools/web-engine/render_web.py work/page --frames-dir "work/strips/$NAME" --start "$START" --end "$END" --fps "$FPS" --width "${SW:-640}" --height "${SH:-360}" --query "$QUERY" 2>&1 | grep -v -E "X4122|^\(|warning" | tail -3
python -X utf8 work/scripts/sheet.py "work/strips/$NAME" "work/strips/$NAME.jpg" --cols "$COLS" --w "${TW:-400}" --fps "$FPS"
