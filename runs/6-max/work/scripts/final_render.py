"""Render the whole video at full quality in chunks, join them, and add the song.

  python -X utf8 work/scripts/final_render.py [--ss 16] [--workers 2] [--only 3,4] [--skip-render]

Steps
1. Chunks: tools/web-engine/render_web.py renders work/page for each time range (PNG capture, x264 CRF 10
   as a near-lossless intermediate). Chunks cut on frame boundaries; every frame is a function of t only.
2. Join: FFmpeg concat demuxer, then ONE final H.264 encode (yuv420p, BT.709, CRF 16, preset slow).
3. Audio: song/passage.mp3 is decoded to PCM (work/audio/passage.wav, sample 0 = time 0) and encoded once
   to AAC. Nothing else is done to it: no trim, no gain, no fade, no time-stretch.
"""
import argparse
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FPS = 30
FRAMES = 2375                     # 79.1667 s of picture for 79.172 s of song
CHUNK = 240                       # frames per chunk (8 s)
OUT = ROOT / "final" / "music-video.mp4"
PARTS = ROOT / "work" / "clips" / "final_parts"


def run(cmd, **kw):
    r = subprocess.run(cmd, cwd=ROOT, **kw)
    if r.returncode != 0:
        raise SystemExit(f"failed: {' '.join(map(str, cmd))}")
    return r


def render_chunk(i, a, b, ss):
    out = PARTS / f"part_{i:02d}.mp4"
    log = PARTS / f"part_{i:02d}.log"
    if out.exists():
        out.unlink()
    env = dict(os.environ)
    tmp = ROOT / "work" / "tmp"
    tmp.mkdir(parents=True, exist_ok=True)
    env["TMP"] = env["TEMP"] = str(tmp)
    t0 = time.time()
    with open(log, "w", encoding="utf-8") as lf:
        r = subprocess.run([sys.executable, "-X", "utf8", "tools/web-engine/render_web.py", "work/page", "--out", str(out),
                            "--start", f"{a / FPS:.9f}", "--end", f"{b / FPS:.9f}", "--encoder", "x264", "--crf", "10",
                            "--query", f"ss={ss}"], cwd=ROOT, env=env, stdout=lf, stderr=subprocess.STDOUT)
    if r.returncode != 0 or not out.exists():
        raise RuntimeError(f"chunk {i} failed, see {log}")
    txt = log.read_text(encoding="utf-8", errors="replace")
    black = [l for l in txt.splitlines() if "black" in l]
    print(f"chunk {i:02d} frames {a}-{b - 1} done in {time.time() - t0:.0f}s" + (f"  [{'; '.join(black)[:200]}]" if black else ""), flush=True)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ss", type=int, default=16)
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--only", default="")
    ap.add_argument("--skip-render", action="store_true")
    a = ap.parse_args()
    PARTS.mkdir(parents=True, exist_ok=True)
    chunks = [(i, s, min(s + CHUNK, FRAMES)) for i, s in enumerate(range(0, FRAMES, CHUNK))]
    todo = chunks
    if a.only:
        want = {int(x) for x in a.only.split(",")}
        todo = [c for c in chunks if c[0] in want]
    if not a.skip_render:
        t0 = time.time()
        with ThreadPoolExecutor(max_workers=a.workers) as ex:
            list(ex.map(lambda c: render_chunk(c[0], c[1], c[2], a.ss), todo))
        print(f"rendered {len(todo)} chunk(s) in {time.time() - t0:.0f}s", flush=True)

    missing = [c[0] for c in chunks if not (PARTS / f"part_{c[0]:02d}.mp4").exists()]
    if missing:
        raise SystemExit(f"missing chunks {missing}")
    lst = PARTS / "list.txt"
    lst.write_text("".join(f"file 'part_{c[0]:02d}.mp4'\n" for c in chunks), encoding="utf-8")
    wav = ROOT / "work" / "audio" / "passage.wav"
    run(["ffmpeg", "-v", "error", "-y", "-i", "song/passage.mp3", "-c:a", "pcm_s16le", str(wav)])
    OUT.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = OUT.with_suffix(".tmp.mp4")
    vid = PARTS / "video_only.mp4"
    aud = PARTS / "audio_only.m4a"
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
         "-map", "0:v:0", "-frames:v", str(FRAMES), "-r", str(FPS), "-an",
         "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1",
         "-g", "60", "-bf", "2", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         str(vid)])
    run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", "-ar", "44100", "-ac", "2", str(aud)])
    run(["ffmpeg", "-v", "error", "-y", "-i", str(vid), "-i", str(aud), "-map", "0:v:0", "-map", "1:a:0", "-c", "copy",
         "-movflags", "+faststart", str(tmp_out)])
    if OUT.exists():
        OUT.unlink()
    tmp_out.rename(OUT)
    print("wrote", OUT, f"{OUT.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
