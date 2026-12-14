"""Render the whole video in parallel segments, join them and add the song.

  python -X utf8 build/render_all.py [--jobs 4] [--sub 20] [--crf 17] [--out final/music-video.mp4] [--keep]
  python -X utf8 build/render_all.py --preview          (960x540, JPEG capture, 6 subframes -> work/preview.mp4)

Every frame is a pure function of its time, so the segments are independent. Each segment is written by
tools/web-engine/render_web.py as a near-lossless intermediate (x264 CRF 10, yuv420p, BT.709). The segments are
joined and encoded ONCE to the delivery file: H.264 High, level 4.2, CRF 18 with the bitrate capped at 30 Mb/s
(so that ordinary players can decode it), a keyframe every 2 s. The audio is song/passage.mp3 decoded to PCM and
encoded once to AAC. The video has int(duration * 30) = 2375 frames (79.1667 s); the audio keeps its full 79.172 s.
(--preview joins the segments without re-encoding.)
"""
import argparse, subprocess, sys, time, shutil, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FPS = 30


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jobs", type=int, default=4)
    ap.add_argument("--sub", type=int, default=20, help="subframes per frame (motion blur / depth of field samples)")
    ap.add_argument("--crf", type=int, default=18, help="quality of the delivery encode")
    ap.add_argument("--seg-crf", type=int, default=10, help="quality of the intermediate segments")
    ap.add_argument("--maxrate", default="30M")
    ap.add_argument("--reuse-segments", action="store_true", help="do not render: join and encode the segments already in work/segments")
    ap.add_argument("--out", default="final/music-video.mp4")
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--start", type=float, default=None, help="render only [start, end) seconds (no audio trim; for tests)")
    ap.add_argument("--end", type=float, default=None)
    ap.add_argument("--keep", action="store_true", help="keep the segment files")
    ap.add_argument("--query", default="", help="extra page query, e.g. only=s08_kings")
    a = ap.parse_args()

    wav = ROOT / "work/audio/passage.wav"
    wav.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(ROOT / "song/passage.mp3"), "-c:a", "pcm_s16le", str(wav)], check=True)
    with wave.open(str(wav), "rb") as w:
        dur = w.getnframes() / w.getframerate()
    total = int(dur * FPS)
    f0 = round(a.start * FPS) if a.start is not None else 0
    f1 = round(a.end * FPS) if a.end is not None else total
    partial = (f0, f1) != (0, total)
    out = ROOT / (("work/preview.mp4" if a.preview else a.out) if a.out == "final/music-video.mp4" else a.out)
    seg_dir = ROOT / ("work/segments_preview" if a.preview else "work/segments")
    if not a.reuse_segments:
        if seg_dir.exists():
            shutil.rmtree(seg_dir)
        seg_dir.mkdir(parents=True)

    n = max(1, min(a.jobs, (f1 - f0) // 30 or 1))
    bounds = [f0 + round((f1 - f0) * i / n) for i in range(n + 1)]
    query = "&".join(x for x in [f"sub={6 if a.preview else a.sub}", a.query] if x)

    def render(i):
        seg = seg_dir / f"seg_{i:02d}.mp4"
        log = seg_dir / f"seg_{i:02d}.log"
        cmd = [sys.executable, "-X", "utf8", str(ROOT / "tools/web-engine/render_web.py"), str(ROOT / "mv"), "--out", str(seg),
               "--start", f"{bounds[i] / FPS:.9f}", "--end", f"{bounds[i + 1] / FPS:.9f}", "--fps", str(FPS), "--query", query,
               "--encoder", "x264", "--crf", str(23 if a.preview else a.seg_crf)]
        if a.preview:
            cmd += ["--width", "960", "--height", "540", "--jpeg"]
        if a.reuse_segments:
            return i, 0, seg, log
        rc = 1
        for attempt in range(3):                      # a browser can die under GPU pressure: try a segment again
            if seg.exists():
                seg.unlink()
            with open(log, "a" if attempt else "w", encoding="utf-8") as lf:
                if attempt:
                    lf.write("--- retry %d ---%s" % (attempt, chr(10))); lf.flush()
                rc = subprocess.run(cmd, stdout=lf, stderr=subprocess.STDOUT).returncode
            if rc == 0 and seg.exists():
                break
        return i, rc, seg, log

    t0 = time.time()
    print(f"rendering frames {f0}..{f1 - 1} ({f1 - f0} frames) in {n} segments, query '{query}'", flush=True)
    with ThreadPoolExecutor(n) as ex:
        results = list(ex.map(render, range(n)))
    bad_lines = []
    for i, rc, seg, log in results:
        text = log.read_text(encoding="utf-8", errors="replace")
        for line in text.splitlines():
            if "[page error]" in line or "[page exception]" in line or "black" in line.lower() or "warning" in line.lower() or "retry" in line:
                bad_lines.append(f"seg {i}: {line}")
        if rc != 0 or not seg.exists():
            sys.exit(f"segment {i} failed (rc {rc}):\n{text[-3000:]}")
    print(f"segments done in {time.time() - t0:.0f} s", flush=True)
    for line in bad_lines[:60]:
        print("  NOTE", line)

    lst = seg_dir / "list.txt"
    lst.write_text("".join(f"file '{seg.as_posix()}'\n" for _, _, seg, _ in results), encoding="utf-8")
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst)]
    if a.preview:
        video = ["-c:v", "copy"]
    else:
        bufsize = f"{2 * float(a.maxrate.rstrip('Mm')):g}M"
        video = ["-c:v", "libx264", "-preset", "slow", "-crf", str(a.crf), "-maxrate", a.maxrate, "-bufsize", bufsize,
                 "-profile:v", "high", "-level", "4.2", "-pix_fmt", "yuv420p", "-g", "60", "-r", str(FPS),
                 "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
    if not partial:
        cmd += ["-i", str(wav), "-map", "0:v:0", "-map", "1:a:0", *video, "-c:a", "aac", "-b:a", "256k"]
    else:
        cmd += ["-ss", f"{f0 / FPS:.6f}", "-t", f"{(f1 - f0) / FPS:.6f}", "-i", str(wav), "-map", "0:v:0", "-map", "1:a:0", *video, "-c:a", "aac", "-b:a", "192k"]
    cmd += ["-movflags", "+faststart", str(out)]
    subprocess.run(cmd, check=True)
    print(f"wrote {out} ({out.stat().st_size / 1e6:.1f} MB) in {time.time() - t0:.0f} s total")
    if not a.keep and not a.preview:
        pass  # segments are kept under work/segments until the next run (useful for re-checks)


if __name__ == "__main__":
    main()
