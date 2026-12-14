"""Check that frames are a function of time only (no dependence on what was rendered before).

  python -X utf8 build/check_history.py final/music-video.mp4 --sub 16 [--n 36] [--json work/check_history.json]

The video was rendered in parallel segments, each stepping forward in time. Here a sample of frames is rendered again,
each in a page that has rendered nothing else before it except the other samples IN REVERSE ORDER, and compared with
the same frame decoded from the video. A frame that depends on render history (a stale cache, state leaking from an
earlier scene) shows up as a large difference; H.264 compression alone leaves a small one.
Samples: the first frames after every scene cut and after every segment boundary, plus evenly spread frames.
"""
import argparse, json, subprocess, sys, tempfile, shutil
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FPS = 30
CUTS = [12.8, 25.6, 32.0, 38.4, 44.8, 51.2, 54.4, 67.2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--sub", type=int, default=16)
    ap.add_argument("--n", type=int, default=36)
    ap.add_argument("--jobs", type=int, default=4, help="segments the video was rendered in (to sample their first frames)")
    ap.add_argument("--json", default="work/check_history.json")
    a = ap.parse_args()
    vid = ROOT / a.video
    total = int(float(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", str(vid)],
                                     capture_output=True, text=True).stdout.strip()))
    frames = set()
    for c in CUTS:
        f = round(c * FPS); frames.update([f, f + 1, f + 7])
    for i in range(1, a.jobs):
        f = round(total * i / a.jobs); frames.update([f, f + 1])
    k = 0
    while len(frames) < a.n:
        frames.add(int((k * 0.6180339887 % 1) * (total - 1))); k += 1
    frames = sorted(f for f in frames if 0 <= f < total)
    tmp = Path(tempfile.mkdtemp(prefix="hist-", dir=ROOT / "work"))
    try:
        times = [f / FPS for f in reversed(frames)]          # reverse order: nothing earlier has been drawn
        cmd = [sys.executable, "-X", "utf8", str(ROOT / "tools/web-engine/render_web.py"), str(ROOT / "mv"), "--stills", ",".join(f"{t:.9f}" for t in times),
               "--out", str(tmp), "--query", f"sub={a.sub}"]
        r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode != 0:
            sys.exit(r.stdout[-2000:] + r.stderr[-2000:])
        out = []
        for f in frames:
            t = f / FPS
            still = np.asarray(Image.open(tmp / f"still-{t:08.3f}.png").convert("RGB"), dtype=np.float32)
            dec = tmp / f"dec_{f}.png"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(vid), "-vf", f"select=eq(n\\,{f})", "-vframes", "1", str(dec)], check=True)
            video = np.asarray(Image.open(dec).convert("RGB"), dtype=np.float32)
            d = np.abs(still - video)
            mse = float((d ** 2).mean())
            # block-wise worst case: a local structural difference (a prop in another place) shows here even if the mean is small
            hb, wb = d.shape[0] // 60, d.shape[1] // 60
            blocks = d[: hb * 60, : wb * 60].reshape(hb, 60, wb, 60, 3).mean(axis=(1, 3, 4))
            # structural difference: blur both (grain and compression noise average out; a prop in another place does not)
            import cv2
            bd = np.abs(cv2.GaussianBlur(still, (0, 0), 6) - cv2.GaussianBlur(video, (0, 0), 6)).mean(axis=2)
            out.append({"frame": f, "t": round(t, 3), "psnr_db": round(10 * np.log10(255 ** 2 / max(mse, 1e-9)), 2), "mean_abs": round(float(d.mean()), 3),
                        "worst_block_mean_abs": round(float(blocks.max()), 2), "structural_max": round(float(bd.max()), 2)})
        out.sort(key=lambda o: -o["structural_max"])
        res = {"video": str(vid), "sub": a.sub, "frames_checked": len(out), "worst": out[:6], "min_psnr_db": min(o["psnr_db"] for o in out),
               "median_psnr_db": float(np.median([o["psnr_db"] for o in out])), "max_structural_difference_of_255": max(o["structural_max"] for o in out),
               "pass": bool(max(o["structural_max"] for o in out) < 10), "all": out}
        (ROOT / a.json).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / a.json).write_text(json.dumps(res, indent=1), encoding="utf-8")
        print(json.dumps({k: res[k] for k in ["frames_checked", "min_psnr_db", "median_psnr_db", "max_structural_difference_of_255", "pass", "worst"]}, indent=1))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
