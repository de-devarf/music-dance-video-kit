"""Pull frames straight out of a rendered video (no re-rendering).

  python -X utf8 build/grab.py --times 27.0,62.5 --out work/x            full-resolution PNGs  (frame-27.000.png ...)
  python -X utf8 build/grab.py --frames 810,1875 --out work/x            the same, by frame number
  python -X utf8 build/grab.py --strip 26.3 27.2 --out work/x/land.png   every frame of [A, B) as one labelled sheet
       [--cols 8] [--tile 400] [--video final/music-video.mp4]
Labels: time, frame number, bar and beat (bars from 0, beats from 1).
"""
import argparse, subprocess, tempfile, shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FPS = 30


def grab(video, frame, dest, scale=None):
    t = max(0.0, frame / FPS)
    vf = ["-vf", f"scale={scale}:-2:flags=lanczos"] if scale else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.6f}", "-i", str(video), "-frames:v", "1", *vf, str(dest)], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", default="final/music-video.mp4")
    ap.add_argument("--times", default="")
    ap.add_argument("--frames", default="")
    ap.add_argument("--strip", nargs=2, type=float)
    ap.add_argument("--cols", type=int, default=8)
    ap.add_argument("--tile", type=int, default=400)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    video = ROOT / a.video if not Path(a.video).is_absolute() else Path(a.video)
    out = ROOT / a.out if not Path(a.out).is_absolute() else Path(a.out)
    if a.strip:
        f0, f1 = round(a.strip[0] * FPS), round(a.strip[1] * FPS)
        n = f1 - f0
        tmp = Path(tempfile.mkdtemp(prefix="grab-", dir=ROOT / "work"))
        try:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{f0 / FPS:.6f}", "-i", str(video), "-frames:v", str(n),
                            "-vf", f"scale={a.tile}:-2:flags=lanczos", str(tmp / "f_%04d.png")], check=True)
            files = sorted(tmp.glob("f_*.png"))
            im0 = Image.open(files[0]); tw, th = im0.size
            pad, lab = 4, 20
            cols = min(a.cols, len(files)); rows = (len(files) + cols - 1) // cols
            sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + lab + pad) + pad), (24, 24, 28))
            d = ImageDraw.Draw(sheet); font = ImageFont.truetype(str(ROOT / "mv/fonts/Lato-Bold.ttf"), 14)
            for k, f in enumerate(files):
                fr = f0 + k; t = fr / FPS
                x = pad + (k % cols) * (tw + pad); y = pad + (k // cols) * (th + lab + pad)
                sheet.paste(Image.open(f).convert("RGB"), (x, y + lab))
                bar = int(t / 3.2 + 1e-9); beat = (t - bar * 3.2) / 0.8 + 1
                d.text((x + 3, y + 2), f"t={t:.3f} f{fr} bar {bar} beat {beat:.2f}", fill=(140, 255, 240), font=font)
            out.parent.mkdir(parents=True, exist_ok=True); sheet.save(out)
            print(f"wrote {out} ({len(files)} frames)")
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
        return
    frames = [int(x) for x in a.frames.split(",") if x.strip()] + [round(float(x) * FPS) for x in a.times.split(",") if x.strip()]
    out.mkdir(parents=True, exist_ok=True)
    for f in frames:
        dest = out / f"frame-{f / FPS:07.3f}.png"
        grab(video, f, dest)
        print(f"frame {f} (t={f / FPS:.3f}) -> {dest}")


if __name__ == "__main__":
    main()
