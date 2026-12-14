import numpy as np, glob, sys
from PIL import Image
files = sorted(glob.glob(sys.argv[1] + "/f_*.png"))
F0 = 378
prev = None; rows = []
for k, f in enumerate(files):
    a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32)
    lum = a.mean()
    white = float((a.min(axis=2) > 245).mean()) * 100
    d = float(np.abs(a - prev).mean()) if prev is not None else 0.0
    rows.append((F0 + k, d, lum, white)); prev = a
for fr, d, lum, white in rows:
    t = fr / 30
    tick = "*" if fr % 6 == 0 else " "
    print(f"f{fr} t={t:7.3f}{tick} diff={d:6.2f} lum={lum:6.1f} white%={white:5.2f}")
