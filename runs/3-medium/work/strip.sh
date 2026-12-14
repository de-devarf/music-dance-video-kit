#!/bin/bash
# strip.sh video start dur fps out cols rows
ffmpeg -v error -y -ss "$2" -t "$3" -i "$1" -vf "fps=$4,scale=384:-1,tile=${6}x${7}" -frames:v 1 "$5"
