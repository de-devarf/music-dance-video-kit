#!/bin/bash
# usage: work/overview.sh <name> <start> <end> [dt] [n]  -> work/sheets/<name>_NN.png, n x n tiles, dt apart
cd "$(dirname "$0")/.."
dt=${4:-0.2}; n=${5:-5}
times=$(python -c "
s=$2; e=$3; dt=$dt; n=$n
t=s; out=[]
while t < e - 1e-6:
    out.append('%.3f' % t); t += dt*n*n
print(','.join(out))")
rm -rf work/tmp/ov_$1
python -X utf8 tools/web-engine/render_web.py video --query "label=1&sheet=$n,$n,$dt" --stills "$times" --out work/tmp/ov_$1 2>&1 | grep -v "X4122\|PCFSoft\|page ready\|^still"
mkdir -p work/sheets
i=0
for f in work/tmp/ov_$1/*.png; do cp "$f" work/sheets/$1_$(printf %02d $i).png; i=$((i+1)); done
rm -rf work/tmp/ov_$1
ls work/sheets | grep "^$1_" | tr '\n' ' '
