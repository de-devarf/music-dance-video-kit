"""One-off build step used while authoring: extend choreo.js with the extra arm shapes and the full tracks."""
from pathlib import Path

root = Path(__file__).resolve().parents[2]
p = root / "work/page/js/choreo.js"
s = p.read_text(encoding="utf-8")

old = "  cock: ik([-0.26, 0.10, 0.02], [-0.7, 0.2, -0.7], { fing: [0, 0.2, 1], palm: [0, -1, 0], curl: 1 }),\n};"
new = """  cock: ik([-0.26, 0.10, 0.02], [-0.7, 0.2, -0.7], { fing: [0, 0.2, 1], palm: [0, -1, 0], curl: 1 }),
  snap: { u: [-0.32, -0.86, 0.28], f: [0.25, 0.18, 0.95], curl: 0.7 },
  talkA: ik([-0.07, 0.25, 0.23], [-0.75, -0.6, 0.1], { fing: [0.45, 0.6, 0.66], palm: [0.3, 0.3, -0.9], curl: 0.2 }),
  talkB: { u: [-0.30, -0.50, 0.81], f: [-0.12, 0.06, 0.99], curl: 0.05, palm: [0, 1, 0] },
  warn: { u: [-0.42, -0.74, 0.52], f: [-0.10, 0.95, 0.28], curl: 1, point: 1, palm: [1, 0, 0.2] },
  offer: { u: [-0.25, -0.62, 0.74], f: [-0.05, -0.04, 1.0], curl: 0.08, palm: [0, 1, 0] },
  keep: ik([0.03, 0.05, 0.175], [-0.72, -0.62, 0.2], { fing: [0.8, 0.5, 0.2], palm: [0, 0, -1], curl: 1 }),
  ears: ik([-0.118, 0.335, 0.035], [-0.92, -0.2, 0.2], { fing: [0.0, 0.99, -0.1], palm: [1, 0, 0], curl: 0.15 }),
  deal: { u: [-0.20, -0.46, 0.86], f: [0.0, 0.0, 1.0], curl: 0.15, palm: [1, 0, 0] },
  xBlock: ik([0.11, 0.22, 0.30], [-0.7, -0.62, 0.3], { fing: [0.5, 0.85, 0.1], curl: 1 }),
  temple: ik([-0.135, 0.365, 0.06], [-0.86, 0.2, 0.3], { fing: [0.82, 0.42, -0.3], curl: 1, point: 1 }),
  frameHi: ik([-0.17, 0.37, 0.50], [-0.6, -0.75, 0.1], { fing: [1, 0.0, 0.0], palm: [0, 0, 1], curl: 0 }),
  frameLo: ik([-0.17, 0.16, 0.50], [-0.6, -0.75, 0.1], { fing: [1, 0.0, 0.0], palm: [0, 0, 1], curl: 0 }),
  rollA: { u: [-0.32, -0.76, 0.56], f: [0.80, 0.34, 0.50], curl: 0.9 },
  rollB: { u: [-0.32, -0.76, 0.56], f: [0.80, -0.30, 0.52], curl: 0.9 },
  swingF: { u: [-0.16, -0.86, 0.48], f: [0.06, -0.42, 0.90], curl: 0.6 },
  swingB: { u: [-0.20, -0.86, -0.46], f: [-0.14, -0.98, 0.10], curl: 0.6 },
  reach: ik([-0.16, 0.16, 0.50], [-0.5, -0.86, 0.0], { fing: [-0.04, 0.6, 0.8], palm: [0, -0.3, 0.95], curl: 0.05 }),
  wave: { u: [-0.70, 0.66, 0.10], f: [-0.30, 0.95, 0.08], curl: 0, palm: [0, 0, 1] },
  flourish: { u: [-0.80, -0.50, 0.30], f: [-0.86, -0.2, 0.46], curl: 0, palm: [0, 0.6, 0.8] },
  over: { u: [-0.50, 0.70, 0.5], f: [0.45, 0.80, 0.4], curl: 0.6 },
};"""
if old in s:
    s = s.replace(old, new)
elif "  snap: {" not in s:
    raise SystemExit("anchor for arm shapes not found")

i = s.index("export const tracks = {};")
# keep everything before the first extra-pose block if this script is re-run
j = s.find("// ------------------------------------------------------------------ more poses (acts 1-3)")
cut = j if j != -1 else i
s = s[:cut].rstrip() + "\n" + (root / "work/page/js/choreo_tail.js.txt").read_text(encoding="utf-8")
p.write_text(s, encoding="utf-8")
print("choreo.js", len(s), "chars")
