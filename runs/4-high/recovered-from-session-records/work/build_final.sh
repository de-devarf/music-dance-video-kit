#!/bin/bash
# Joins the rendered segments, adds the song and writes final/music-video.mp4.
cd "$(dirname "$0")/.."
set -e
printf "file 'seg_a.mp4'\nfile 'seg_b.mp4'\nfile 'seg_c.mp4'\n" > work/render/list.txt
rm -f work/render/picture.mp4 work/render/song.wav
ffmpeg -v error -f concat -safe 0 -i work/render/list.txt -c copy work/render/picture.mp4
# the song is decoded to plain samples first, so its first sample sits at time 0 of the video
ffmpeg -v error -i song/passage.mp3 -c:a pcm_s16le work/render/song.wav
rm -f final/music-video.mp4
ffmpeg -v error -i work/render/picture.mp4 -i work/render/song.wav -map 0:v:0 -map 1:a:0 -c:v copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -c:a aac -b:a 320k \
  -movflags +faststart final/music-video.mp4
ls -la final/
