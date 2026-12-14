import sys
def patch(p, pairs):
    s = open(p, encoding="utf-8").read()
    for a, b in pairs:
        if a not in s: sys.exit("missing in %s: %s" % (p, a[:80]))
        s = s.replace(a, b)
    open(p, "w", encoding="utf-8", newline="\n").write(s)
P = "mv/src/scenes/s08_kings_parts.js"
patch(P, [
  ('import { dance, combine } from "../core/choreo.js";', 'import { dance, combine, reach } from "../core/choreo.js";'),
  ('''export function makeDance() {
  // the Jack: poses are REACHED at their times and held
  return dance([''',
   '''export function makeDance() {
  // both hands on the rim of the crown he wears
  const holdCrown = (pose) => { const s = headTop(pose); reach(pose, "L", s.x - 0.33, s.y - 0.05, 1, 0); reach(pose, "R", s.x + 0.33, s.y - 0.05, -1, 180); return pose; };
  // the Jack: poses are REACHED at their times and held
  return dance(['''),
  ('''    { t: CATCH, pose: combine("plie", "crown", { y: -0.22, head: -4 }), in: 0.1 },''',
   '''    { t: CATCH, pose: holdCrown(combine("plie", "crown", { y: -0.22, head: -4 })), in: 0.1 },'''),
  ('''    { t: CATCH + 0.2, pose: combine("stand", "crown", { head: 10, y: 0.03, fL: [-0.12, 0, 0], fR: [0.12, 0, 0] }), in: 0.17, ease: "soft" },''',
   '''    { t: CATCH + 0.2, pose: holdCrown(combine("stand", "crown", { head: 10, y: 0.03, fL: [-0.12, 0, 0], fR: [0.12, 0, 0] })), in: 0.17, ease: "soft" },'''),
  ("const ts = SIX + (Math.abs(R.x) > 3 ? 1 / 30 : 0), us = span(t, ts, ts + 0.42);", "const ts = SIX + (Math.abs(R.x) > 3 ? 1 / 30 : 0), us = span(t, ts, ts + 0.36);"),
  ("if (t >= ts + 0.125) gain += 0.4 * decay(t - ts - 0.125, 0.09);", "if (t >= ts + 0.105) gain += 0.3 * decay(t - ts - 0.105, 0.09);"),
  ("} else gain += 0.4 * decay(dl, 0.09);", "} else gain += 0.22 * decay(dl, 0.09);"),
])
S = "mv/src/scenes/s08_kings.js"
patch(S, [
  ('import { ease, span, lerp, clamp, fbm1, decay, ring, smooth } from "../core/util.js";', 'import { ease, span, lerp, clamp, fbm1, decay, ring, smooth, noise1 } from "../core/util.js";'),
  ('''      this.strings.set(i, p, new THREE.Vector3(p.x * 0.55, 11, p.z), stringOn(i, t));''',
   '''      const q = 0.014 * noise1(t * 9 + i * 3.1, 20 + i) * (1 - g);                              // they tremble under the load (not in the held gap)
      this.strings.set(i, p, new THREE.Vector3(p.x * 0.55 + q, 11, p.z), stringOn(i, t));'''),
])
print("ok")
