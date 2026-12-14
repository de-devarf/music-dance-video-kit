"""Review sheets cut from a rendered video (fast: no re-rendering).

  python -X utf8 build/review_sheets.py work/preview.mp4 --out work/review

Writes:
  bar_00.png .. bar_24.png   one sheet per bar: a tile every sixteenth (0.2 s = 6 frames), 4 x 4
  cuts.png                   around every scene cut: the 3 frames before and the 3 frames after
  gap_XX.png                 for every gap bar: every frame from 4 before the snare (bar+0.8) to 6 after the kick (bar+1.4)
  strip_A_B.png              with --strip A B: every frame from time A to time B
Labels: time, frame number, bar and beat (bars from 0, beats from 1).
"""
import argparse
from pathlib import Path
import cv2
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FPS, BAR, BEAT = 30, 3.2, 0.8
CUTS = [12.8, 25.6, 32.0, 38.4, 44.8, 51.2, 54.4, 67.2]
GAP_BARS = list(range(8, 16)) + list(range(17, 25))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--out", default="work/review")
    ap.add_argument("--tile", type=int, default=480)
    ap.add_argument("--strip", nargs=2, type=float, action="append", default=[])
    ap.add_argument("--only-strips", action="store_true")
    a = ap.parse_args()
    vid = ROOT / a.video if not Path(a.video).is_absolute() else Path(a.video)
    out = ROOT / a.out; out.mkdir(parents=True, exist_ok=True)
    cap = cv2.VideoCapture(str(vid))
    frames = []
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        if fr.shape[1] > 960:                     # keep memory down: sheets never need more than 960 px per tile
            fr = cv2.resize(fr, (960, round(960 * fr.shape[0] / fr.shape[1])), interpolation=cv2.INTER_AREA)
        frames.append(fr)
    n = len(frames)
    print(f"{n} frames read from {vid}")
    font = ImageFont.truetype(str(ROOT / "mv/fonts/Lato-Bold.ttf"), 14)

    def sheet(idx, cols, name, tile=a.tile):
        idx = [i for i in idx if 0 <= i < n]
        if not idx:
            return
        h0, w0 = frames[0].shape[:2]
        tw, th = tile, round(tile * h0 / w0)
        pad, lab = 4, 20
        cols = min(cols, len(idx)); rows = (len(idx) + cols - 1) // cols
        im = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + lab + pad) + pad), (24, 24, 28))
        d = ImageDraw.Draw(im)
        for k, i in enumerate(idx):
            t = i / FPS
            tl = Image.fromarray(cv2.cvtColor(frames[i], cv2.COLOR_BGR2RGB)).resize((tw, th), Image.LANCZOS)
            x = pad + (k % cols) * (tw + pad); y = pad + (k // cols) * (th + lab + pad)
            im.paste(tl, (x, y + lab))
            bar = int(t / BAR + 1e-9); beat = (t - bar * BAR) / BEAT + 1
            d.text((x + 3, y + 2), f"t={t:.3f} f{i} bar {bar} beat {beat:.2f}", fill=(140, 255, 240), font=font)
        im.save(out / name)

    for a0, b0 in a.strip:
        sheet(list(range(round(a0 * FPS), round(b0 * FPS))), 8, f"strip_{a0:.2f}_{b0:.2f}.png", tile=min(a.tile, 400))
    if a.only_strips:
        return
    for b in range(25):
        sheet([round((b * BAR + k * 0.2) * FPS) for k in range(16)], 4, f"bar_{b:02d}.png")
    idx = []
    for c in CUTS:
        f = round(c * FPS); idx += [f - 3, f - 2, f - 1, f, f + 1, f + 2]
    sheet(idx, 6, "cuts.png", tile=320)
    for b in GAP_BARS:
        f0 = round((b * BAR + 0.8) * FPS)
        sheet(list(range(f0 - 4, f0 + 18 + 7)), 7, f"gap_{b:02d}.png", tile=274)
    print(f"sheets written to {out}")


if __name__ == "__main__":
    main()
