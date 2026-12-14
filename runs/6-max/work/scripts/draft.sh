#!/usr/bin/env bash
# draft.sh <name> [start] [end] [ss] : low-res draft of the page with the song under it, plus 4 fps contact sheets.
set -e
cd "$(dirname "$0")/../.."
mkdir -p work/tmp
export TMP="$(pwd -W)/work/tmp" TEMP="$(pwd -W)/work/tmp"
NAME=$1; START=${2:-0}; END=${3:-79.1666667}; SS=${4:-4}
OUT="work/clips/$NAME.mp4"
rm -f "$OUT" "work/clips/${NAME}_a.mp4"
python -X utf8 tools/web-engine/render_web.py work/page --out "$OUT" --start "$START" --end "$END" --width "${SW:-640}" --height "${SH:-360}" --jpeg --query "ss=$SS" 2>&1 | grep -v -E "X4122|^\(|^frame" | tail -4
# the song under it (draft only): cut the same range from the decoded WAV
ffmpeg -v error -y -i "$OUT" -ss "$START" -t "$(python -c "print($END-$START)")" -i work/audio/passage.wav -c:v copy -c:a aac -b:a 160k -shortest "work/clips/${NAME}_a.mp4"
# contact sheets at 4 fps, 64 tiles (16 s) per sheet
rm -rf "work/clips/${NAME}_tiles"; mkdir -p "work/clips/${NAME}_tiles"
ffmpeg -v error -y -i "$OUT" -vf "fps=4,scale=240:-1" -q:v 3 "work/clips/${NAME}_tiles/f%05d.jpg"
python -X utf8 - "$NAME" "$START" <<'PY'
import sys, glob
from PIL import Image, ImageDraw
name, start = sys.argv[1], float(sys.argv[2])
files = sorted(glob.glob(f'work/clips/{name}_tiles/f*.jpg'))
per = 64
for s in range(0, len(files), per):
    chunk = files[s:s + per]
    ims = [Image.open(f) for f in chunk]
    w, h = ims[0].size
    sheet = Image.new('RGB', (8 * w, ((len(ims) + 7) // 8) * h))
    for i, im in enumerate(ims):
        t = start + (s + i) / 4
        d = ImageDraw.Draw(im)
        d.rectangle((0, 0, 38, 11), fill=(0, 0, 0)); d.text((2, 0), f'{t:.2f}', fill=(255, 220, 120))
        sheet.paste(im, ((i % 8) * w, (i // 8) * h))
    out = f'work/clips/{name}_sheet{s // per}.jpg'
    sheet.save(out, quality=88)
    print('wrote', out, sheet.size)
PY
