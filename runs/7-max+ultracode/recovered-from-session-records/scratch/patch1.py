import re, io, sys
p = "mv/src/scenes/s08_kings_parts.js"
s = open(p, encoding="utf-8").read()

# ---------------------------------------------------------------- imports
def rep(a, b):
    global s
    if a not in s:
        sys.exit("missing: " + a[:70])
    s = s.replace(a, b)

rep('''import { ease, span, lerp, clamp, hash, ring, decay, TAU, DEG } from "../core/util.js";''',
'''import { ease, span, lerp, clamp, hash, ring, decay, smooth, TAU, DEG } from "../core/util.js";''')
rep('''import { dance, combine } from "../core/choreo.js";''',
'''import { dance, combine } from "../core/choreo.js";
import { solve, figurePoint } from "../core/rig.js";''')
rep('''export const DEAL = B9 + 2.4;        // 31.2  "deal": dealt away''',
'''export const DEAL = B9 + 2.4;        // 31.2  "deal": dealt away
export const RESTOCK = B9 + 2.8;     // 31.6  the house deals four new Queens into the wall
export const CATCH = B8 + 2.0;       // 27.6  a fallen crown lands on the Jack's head
export const CROWN_OFF = B8 + 2.72;  // 28.32 his bow tips it off again''')

# ---------------------------------------------------------------- the Kings
a = s.index("// ---- the Kings ---")
b = s.index("// ---- the Queens, and the six they turn into")
kings = r'''// ---- the Kings ------------------------------------------------------------------------------------------
// They topple from the middle outward, left / right / left / right, one per sixteenth. A King stands ON his
// FALLEN_KINGS mark: when he goes, his feet slide out from under him on the mirror (the bottom edge skids toward
// the camera, the top goes back) and the card comes down flat exactly where it stood. Standing on the marks keeps
// the four cards side by side, so that all four read in the first frame.
export const KINGS = ["KH", "KD", "KS", "KC"].map((key, i) => {
  const f = FALLEN_KINGS.find((k) => k.key === key), yaw = f.rz, sn = Math.sin(yaw), cs = Math.cos(yaw);
  const side = Math.sign(f.pos[0]), outer = i >= 2;
  return {
    key, i, side, yaw, sn, cs,
    topple: B8 + S16 * (i + 1),                                   // 25.8, 26.0, 26.2, 26.4
    arrive: B8 + [0.2, 0.3, 0.1, 0.25][i], walk: [0.95, 1.05, 1.0, 1.1][i],   // they left the wall before the cut and are nearly there on the drop
    spot: [f.pos[0], 0, f.pos[2]],                                // where he stands, and where the middle of the card stays while he falls
    flatY: f.pos[1] + (outer ? 0.014 : 0),                        // the outer Kings overlap the inner ones a little
    head: [f.pos[0] - sn * 0.444 * SC, f.pos[2] - cs * 0.444 * SC],   // where the printed crown is once he lies on the floor (x, z)
    // his crown: how high it flies, how long it climbs, when it first hits the floor, how it leaves
    apex: [4.25, 3.85, 4.0, 3.45][i], out: [0.5, 0.55, 1.25, 1.1][i], rise: [0.58, 0.5, 0.42, 0.34][i],
    chit: HIT + [0.1, 0.17, 0.13, 0.22][i], vx: [3.3, 3.7, 3.0, 3.4][i], vz: [-0.5, 0.4, 0.7, -0.3][i],
  };
});
/** The little hop every later kick gives a King lying on the floor. */
export const kingHop = (K, t) => (t > HIT + 0.3 ? 0.07 * kick(t, 0.05) * (0.7 + 0.3 * hash(K.i, 4)) : 0);

/** King k at time t -> { pos, tip (rad from upright), yaw, rock, scale, bare, flash } */
export function kingAt(K, t, slot) {
  if (t < K.topple) {                                             // striding out, then marking time: a step lands on every sixteenth
    const w = span(t, K.arrive - K.walk, K.arrive), e = 1 - Math.pow(1 - w, 1.5);
    const ph = (K.topple - t) / S16, st = Math.sin(Math.PI * ph);
    const s = lerp(1, SC, e), amp = 0.4 + 0.6 * (1 - w);
    return {
      pos: [lerp(slot.pos[0], K.spot[0], e), lerp(slot.pos[1], 0.7 * s, e) + Math.abs(st) * 0.36 * amp, lerp(slot.pos[2], K.spot[2], e)],
      tip: -0.05 * Math.abs(st), yaw: lerp(slot.ry, K.yaw, e), rock: st * 0.13 * amp, scale: s, bare: false, flash: 0,
    };
  }
  let tip, hop = 0;
  if (t >= HIT) {                                                                   // flat ON the hit, one small slap back
    tip = 90 - 2.6 * Math.abs(ring(t - HIT, 7, 0.05));
    hop = kingHop(K, t);                                                            // and every later kick lifts them a hair off the floor
  }
  else {
    const hold = 54 * ease.outCubic((t - K.topple) / 0.3) + 6 * span(t, K.topple + 0.3, FALL0);   // half-fallen, creeping
    tip = lerp(hold, 90, ease.inCubic(span(t, FALL0, HIT)));
  }
  const a = tip * DEG, c = Math.cos(a), s = Math.sin(a), h = CH / 2;
  return {
    pos: [K.spot[0], h * c + K.flatY * s + hop, K.spot[2]],
    tip: a, yaw: K.yaw, rock: 0, scale: SC, bare: true, flash: t >= HIT ? decay(t - HIT, 0.1) : 0,
  };
}

/** A King's crown from the pop to its first touch of the floor (t is clamped to that moment). */
function crownAir(K, t) {
  t = Math.min(t, K.chit);
  const p0 = [K.spot[0] + K.sn * 0.05, CH / 2 + 0.444 * SC, K.spot[2] + K.cs * 0.05];
  const u = ease.outCubic(span(t, K.topple, K.topple + K.rise));
  const hangT = Math.max(0, Math.min(t, FALL0) - K.topple);
  let x = lerp(p0[0], p0[0] + K.side * K.out, u), z = lerp(p0[2], p0[2] + 0.2, u);
  let y = lerp(p0[1], K.apex, u) + 0.07 * Math.sin(hangT * 2.4) * u;
  let rz = -K.side * (TAU * 0.75 * u + 0.45 * hangT);
  const ry = 0.6 * Math.sin(hangT * 3.3 + K.i);
  const sc = lerp(CROWN_ON_CARD / CROWN_SIZE, 1, ease.outBack(span(t, K.topple, K.topple + 0.16), 2.2));
  if (t > FALL0) {
    const f = span(t, FALL0, K.chit), f2 = f * f;
    rz -= K.side * 1.9 * f2;
    y = lerp(y, crownGround(rz), f2); x += K.side * 0.3 * f;
  }
  return { x, y, z, rz, ry, sc };
}

/** The crown of King k at time t -> null (still printed on the card, or gone) or { pos, rot: [x, y, z], scale } */
export function kingCrownAt(K, t) {
  if (t < K.topple) return null;
  let { x, y, z, rz, ry, sc } = crownAir(K, t);
  if (t >= K.chit) {                                              // clattering: bounces, each lower, running outward
    const dt = t - K.chit;
    if (dt > 1.2) return null;
    let b = dt, h = 0;
    for (const [d, bh] of CROWN_BOUNCES) { if (b < d) { const p = b / d; h = 4 * bh * p * (1 - p); break; } b -= d; }
    rz -= K.side * 8.5 * dt;
    sc *= 1 - ease.inQuad(span(dt, 0.95, 1.2));
    y = crownGround(rz, sc) + h; x += K.side * K.vx * dt; z += K.vz * dt;
  }
  return { pos: [x, y, z], rot: [0, ry, rz], scale: sc * CROWN_SIZE };
}
const CROWN_BOUNCES = [[0.4, 1.05], [0.29, 0.5], [0.19, 0.2], [0.12, 0.06]];

// ---- the crown the Jack tries on ---------------------------------------------------------------------------
// The King of Diamonds' crown does not clatter away: its first bounce carries it onto the Jack's head, ON the
// kick at 27.6. He wears it for two hits; his bow at "queens" tips it off, and it tumbles back to its owner and
// comes to rest on the fallen King's printed head.
export const GAG = 1;                // index into KINGS
const ON_HEAD = 0.5;                 // size on the Jack's head: a King's crown is too big for the boy
const OFF_FALL = 0.4, OFF_HOP = 0.28;                             // it is home at 29.0, on a sixteenth
export const CROWN_HOME = CROWN_OFF + OFF_FALL + OFF_HOP;
/** Where a crown sits on the Jack's cap for a (complete) pose: { x, y } on his sheet (origin = his floor point) and its roll. */
export function headTop(pose) {
  const J = solve(pose), f = pose.face, c = Math.cos(J.headA), s = Math.sin(J.headA);
  const lx = -0.04 * f, ly = 0.335;                               // on top of the cap, in the head's own frame
  const pt = figurePoint(pose, [J.neck[0] + lx * c - ly * s, J.neck[1] + lx * s + ly * c]);
  return { x: pt[0], y: pt[1], rot: J.headA + 0.26 * f + pose.tilt * DEG };
}
/**
 * The crown of the gag at time t -> null or { pos, rot, scale, sy }.
 *   sit     where the cap is now, in world space: { x, y, z, rot }     sitOff  the same at CROWN_OFF
 * The floor reflection calls it with the twin's cap and the twin's (late) clock.
 */
export function jackCrownAt(t, sit, sitOff) {
  const K = KINGS[GAG];
  if (t < K.chit) return kingCrownAt(K, t);
  if (t < CATCH) {                                                // one high bounce off the floor, onto his head
    const a = crownAir(K, K.chit), u = (t - K.chit) / (CATCH - K.chit);
    return {
      pos: [lerp(a.x, sit.x, u), lerp(a.y, sit.y, u) + 1.55 * 4 * u * (1 - u), lerp(a.z, sit.z, u)],
      rot: [0, a.ry * (1 - u), lerp(a.rz, sit.rot, u)], scale: lerp(a.sc * CROWN_SIZE, ON_HEAD, smooth(u)), sy: 1,
    };
  }
  if (t < CROWN_OFF) {                                            // worn: it lands with a squash and rocks once
    const dt = t - CATCH, w = decay(dt, 0.055);
    return { pos: [sit.x, sit.y - 0.03 * w, sit.z], rot: [0, 0, sit.rot + 0.16 * ring(dt, 5.5, 0.08)], scale: ON_HEAD, sy: 1 - 0.3 * w * Math.cos(dt * 34) };
  }
  // tipped off by the bow: a fall, one hop, and flat on the King's head
  const dt = t - CROWN_OFF, total = OFF_FALL + OFF_HOP, k = clamp(dt / total);
  const home = [K.head[0], K.flatY + 0.014 + kingHop(K, t), K.head[1]];
  const x = lerp(sitOff.x, home[0], k), z = lerp(sitOff.z, home[2], k);
  if (dt < OFF_FALL) {
    const p = dt / OFF_FALL, rz = sitOff.rot - 6.5 * dt;
    return { pos: [x, lerp(sitOff.y, crownGround(rz, ON_HEAD / CROWN_SIZE), p * p) + 0.1 * Math.sin(Math.PI * p), z], rot: [0, 0.5 * Math.sin(dt * 9), rz], scale: ON_HEAD, sy: 1 };
  }
  const p = clamp((dt - OFF_FALL) / OFF_HOP), e = smooth(p);
  const r1 = sitOff.rot - 6.5 * OFF_FALL, y1 = crownGround(r1, ON_HEAD / CROWN_SIZE);
  const settle = dt > total ? 0.05 * Math.abs(ring(dt - total, 7, 0.05)) : 0;
  return {
    pos: [x, lerp(y1, home[1], e) + 0.5 * 4 * p * (1 - p) + settle * 0.3, z],
    rot: [-Math.PI / 2 * e + settle, K.yaw * e, lerp(r1, -TAU, e)], scale: lerp(ON_HEAD, CROWN_ON_CARD, e), sy: 1,
  };
}

'''
s = s[:a] + kings + s[b:]

# ---------------------------------------------------------------- remove the wall "trade"
a = s.index("/** The other half of the trade:")
b = s.index("// the crowns that the Queens trade:")
s = s[:a] + s[b:]

# ---------------------------------------------------------------- floor events
rep('''  for (const K of KINGS) {
    let tb = K.chit, x = K.foot[0] + Math.sin(K.yaw) * 0.05 + K.side * (K.out + 0.3), z = K.foot[2] + Math.cos(K.yaw) * 0.05 + 0.2;
    CROWN_BOUNCES.slice(0, 3).forEach(([d], n) => {''',
'''  for (const K of KINGS) {
    let tb = K.chit, x = K.spot[0] + K.sn * 0.05 + K.side * (K.out + 0.3), z = K.spot[2] + K.cs * 0.05 + 0.2;
    CROWN_BOUNCES.slice(0, K.i === GAG ? 1 : 3).forEach(([d], n) => {''')
rep('''  for (const Q of QCROWNS) { const l = queenCrownLanding(Q);''',
'''  { const K = KINGS[GAG]; ev.push({ t: CROWN_HOME, x: K.head[0], z: K.head[1], r0: 0.1, v: 1.3, life: 0.3, a: 0.6, lw: 0.045, sparks: 7, seed: 70 }); }
  for (const Q of QCROWNS) { const l = queenCrownLanding(Q);''')
open(p, "w", encoding="utf-8", newline="\n").write(s)
print("ok", len(s))
