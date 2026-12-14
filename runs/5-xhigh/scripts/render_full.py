"""Render the whole video in parallel chunks, join them, and add the song.

  python -X utf8 scripts/render_full.py [--jobs 3] [--k 16] [--width 1920 --height 1080] [--tag final]

Each chunk is rendered by tools/web-engine/render_web.py (frames are a function of time alone, so chunks join
exactly). Chunks are x264 files that start on a keyframe; they are joined without re-encoding. The audio is the
song file decoded to PCM and encoded once to AAC; nothing else is done to it.
"""
from __future__ import annotations

import argparse
import math
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SONG = ROOT / "song" / "passage.mp3"
FPS = 30


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, check=True, **kw)


def song_seconds() -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(SONG)],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", type=int, default=3)
    ap.add_argument("--k", type=int, default=32, help="sub-frame samples per frame")
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--height", type=int, default=1080)
    ap.add_argument("--crf", type=int, default=19)
    ap.add_argument("--tag", default="final")
    ap.add_argument("--start", type=float, default=0.0)
    ap.add_argument("--end", type=float, default=None)
    ap.add_argument("--out", default=None)
    a = ap.parse_args()

    dur = song_seconds()
    total = round(dur * FPS)                      # 79.172 s -> 2375 frames (79.1667 s of picture)
    f0 = round(a.start * FPS)
    f1 = total if a.end is None else round(a.end * FPS)
    build = ROOT / "build" / a.tag
    build.mkdir(parents=True, exist_ok=True)
    for old in build.glob("part_*.mp4"):
        old.unlink()
    n = f1 - f0
    per = math.ceil(n / a.jobs)
    parts, procs = [], []
    t0 = time.time()
    for j in range(a.jobs):
        s, e = f0 + j * per, min(f1, f0 + (j + 1) * per)
        if s >= e:
            break
        part = build / f"part_{j:02d}.mp4"
        parts.append(part)
        log = (build / f"part_{j:02d}.log").open("w", encoding="utf8")
        cmd = [sys.executable, "-X", "utf8", str(ROOT / "tools/web-engine/render_web.py"), str(ROOT / "src"),
               "--query", f"k={a.k}", "--width", str(a.width), "--height", str(a.height), "--fps", str(FPS),
               "--start", f"{s / FPS:.6f}", "--end", f"{e / FPS:.6f}", "--encoder", "x264", "--crf", str(a.crf),
               "--out", str(part)]
        procs.append((subprocess.Popen(cmd, stdout=log, stderr=subprocess.STDOUT, cwd=ROOT), log, s, e))
        print(f"chunk {j}: frames {s}..{e - 1}", flush=True)
    bad = False
    for p, log, s, e in procs:
        rc = p.wait()
        log.close()
        if rc != 0:
            bad = True
            print(f"chunk {s}..{e} failed with code {rc}", flush=True)
    if bad:
        raise SystemExit("render failed: see build/*/part_*.log")
    print(f"rendered {n} frames in {time.time() - t0:.0f} s", flush=True)

    lst = build / "parts.txt"
    lst.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf8")
    video = build / "video.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", "-movflags", "+faststart", str(video)])

    full = f0 == 0 and f1 == total
    wav = build / "song.wav"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(SONG), *([] if full else ["-ss", f"{f0 / FPS:.6f}", "-t", f"{n / FPS:.6f}"]),
         "-c:a", "pcm_s16le", str(wav)])
    out = Path(a.out) if a.out else (ROOT / "final" / "music-video.mp4" if full and a.width == 1920 else build / "preview.mp4")
    out.parent.mkdir(parents=True, exist_ok=True)
    run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-i", str(wav), "-map", "0:v:0", "-map", "1:a:0",
         "-c:v", "copy", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
         "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
         "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(out)])
    print(f"wrote {out}", flush=True)


if __name__ == "__main__":
    main()
