"""Contact sheet: render stills of the video at many times and tile them into one PNG with time labels.

  python -X utf8 build/sheet.py --range 12.8 16.0 0.2 --cols 6 --out work/sheets/bar4.png
  python -X utf8 build/sheet.py --times 25.6,26.4,27.0 --out work/sheets/x.png [--query "sub=4"] [--tile 640]

--range A B STEP takes times A, A+STEP, ... < B.  Tiles are rendered at 960x540 (or --size WxH) and scaled to --tile px wide.
Labels show the time, the frame number and bar.beat (bars and beats count from 0 and 1 as in src/core/time.js).
The default query is sub=4 (4 subframes: quick, slightly noisier motion blur than the final 12+).
"""
import argparse, subprocess, sys, tempfile, shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--times", default="")
    ap.add_argument("--range", nargs=3, type=float, metavar=("A", "B", "STEP"))
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--tile", type=int, default=640)
    ap.add_argument("--size", default="960x540")
    ap.add_argument("--query", default="sub=4")
    ap.add_argument("--page", default="mv")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    times = [float(x) for x in a.times.split(",") if x.strip()]
    if a.range:
        t = a.range[0]
        while t < a.range[1] - 1e-9:
            times.append(round(t, 4)); t += a.range[2]
    if not times:
        sys.exit("no times")
    w, h = (int(v) for v in a.size.lower().split("x"))
    tmp = Path(tempfile.mkdtemp(prefix="sheet-", dir=ROOT / "work"))
    try:
        cmd = [sys.executable, "-X", "utf8", str(ROOT / "tools/web-engine/render_web.py"), str(ROOT / a.page), "--stills", ",".join(f"{t:.4f}" for t in times),
               "--out", str(tmp), "--width", str(w), "--height", str(h), "--query", a.query]
        r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        bad = [l for l in r.stdout.splitlines() if "[page" in l or "exception" in l.lower() or "black" in l.lower()]
        if r.returncode != 0:
            sys.exit("render failed:\n" + r.stdout[-3000:] + r.stderr[-3000:])
        for l in bad:
            print(l)
        tw = a.tile; th = round(tw * h / w); pad = 4; lab = 22
        cols = min(a.cols, len(times)); rows = (len(times) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + lab + pad) + pad), (24, 24, 28))
        d = ImageDraw.Draw(sheet)
        try:
            font = ImageFont.truetype(str(ROOT / "mv/fonts/Lato-Bold.ttf"), 15)
        except OSError:
            font = ImageFont.load_default()
        for i, t in enumerate(times):
            f = tmp / f"still-{t:08.3f}.png"
            im = Image.open(f).convert("RGB").resize((tw, th), Image.LANCZOS)
            x = pad + (i % cols) * (tw + pad); y = pad + (i // cols) * (th + lab + pad)
            sheet.paste(im, (x, y + lab))
            bar = int(t / 3.2 + 1e-9); beat = (t - bar * 3.2) / 0.8 + 1
            d.text((x + 3, y + 2), f"t={t:.3f}  f{round(t * 30)}  bar {bar}  beat {beat:.2f}", fill=(140, 255, 240), font=font)
        out = ROOT / a.out if not Path(a.out).is_absolute() else Path(a.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(out)
        print(f"wrote {out}  ({len(times)} tiles, {sheet.size[0]}x{sheet.size[1]})")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

if __name__ == "__main__":
    main()
