#!/usr/bin/env bash
# stills.sh <name> <t1,t2,...> [cols] [query] : render stills at 960x540 and tile them into work/stills/<name>.jpg
set -e
cd "$(dirname "$0")/../.."
mkdir -p work/tmp
export TMP="$(pwd -W)/work/tmp" TEMP="$(pwd -W)/work/tmp"
NAME=$1; TIMES=$2; COLS=${3:-3}; QUERY=${4:-ss=4}
rm -rf "work/stills/$NAME"
python -X utf8 tools/web-engine/render_web.py work/page --stills "$TIMES" --out "work/stills/$NAME" --width "${SW:-960}" --height "${SH:-540}" --query "$QUERY" 2>&1 | grep -v -E "X4122|^\(|^still" | tail -6
python -X utf8 work/scripts/sheet.py "work/stills/$NAME" "work/stills/$NAME.jpg" --cols "$COLS" --w "${TW:-660}"
