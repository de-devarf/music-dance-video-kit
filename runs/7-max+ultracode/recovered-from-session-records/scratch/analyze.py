import cv2, numpy as np, sys
cap = cv2.VideoCapture("final/music-video.mp4")
f0, f1 = 1140, 1545
cap.set(cv2.CAP_PROP_POS_FRAMES, f0)
prev = None
rows = []
for f in range(f0, f1):
    ok, im = cap.read()
    if not ok: break
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    white = float(((im[:,:,0] >= 250) & (im[:,:,1] >= 250) & (im[:,:,2] >= 250)).mean()) * 100
    near = float((im.min(axis=2) >= 235).mean()) * 100
    mean = float(g.mean())
    small = cv2.resize(g, (192, 108), interpolation=cv2.INTER_AREA)
    d = float(np.abs(small - prev).mean()) if prev is not None else 0.0
    prev = small
    rows.append((f, mean, white, near, d))
for f, mean, white, near, d in rows:
    t = f / 30
    print(f"f{f} t={t:7.3f} mean={mean:6.1f} white250={white:5.2f}% near235={near:5.2f}% diff={d:5.1f}")
