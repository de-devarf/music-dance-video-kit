import numpy as np, cv2, sys
F0 = 378
def load(fr):
    return cv2.imread(f"{sys.argv[1]}/f_{fr - F0 + 1:04d}.png", cv2.IMREAD_GRAYSCALE).astype(np.float32)
a0, a1 = int(sys.argv[2]), int(sys.argv[3])
tot = 0
for fr in range(a0, a1):
    A, B = load(fr), load(fr + 1)
    # use the wall region only (upper 60%) to avoid the mirror floor, which moves the other way
    h = int(A.shape[0] * 0.6)
    (dx, dy), resp = cv2.phaseCorrelate(A[:h], B[:h], cv2.createHanningWindow((A.shape[1], h), cv2.CV_32F))
    tot += dy * 3
    print(f"f{fr}->f{fr+1} t={fr/30:.3f} dy={dy*3:6.2f}px dx={dx*3:6.2f}px (1080p) cum={tot:7.1f} resp={resp:.2f}")
