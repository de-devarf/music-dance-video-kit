// Choreography: a pose library, a pose-to-pose sequencer that hits poses ON musical times and holds them,
// a groove layer (bounce, nod, sway) and helpers (arm reach, lip-sync, blink, feather lag).
//
// Style of the dance: a frontal paper doll. Vocabulary = tutting (right angles, flat hands), jumping-jack
// opens/closes, Charleston knees in/out, hip-hop bounce on the beat, hard freezes. Moves ARRIVE on the beat
// (fast, with a little overshoot) and HOLD; they do not drift between beats.
import { REST, DIM, fullPose, mixPose, withPose, mirrorPose, solve } from "./rig.js";
import { ease, clamp, lerp, DEG, hash, noise1 } from "./util.js";
import { BEAT, BAR, beatPhase, vox, at, barOf, GAP_BARS, GAP_IN, GAP_OUT } from "./time.js";

const FL = "flat", FI = "fist", PT = "point", OP = "open";

/** Named poses (partial: missing fields = REST). L = screen-left. Add scene-specific ones with withPose(). */
export const POSES = {
  rest: {},
  stand: { fL: [-0.19, 0, 0], fR: [0.19, 0, 0], y: -0.03, aL: [14, 16, 0], aR: [14, 16, 0] },
  // --- jumping jack ---
  jackOpen: { aL: [148, 0, 0], aR: [148, 0, 0], fL: [-0.46, 0, 0], fR: [0.46, 0, 0], y: -0.05 },
  jackClosed: { aL: [4, 0, 0], aR: [4, 0, 0], fL: [-0.09, 0, 0], fR: [0.09, 0, 0] },
  jackHalf: { aL: [90, 0, 0], aR: [90, 0, 0], fL: [-0.3, 0, 0], fR: [0.3, 0, 0], y: -0.03 },
  // --- tutting (flat hands, right angles) ---
  goal: { aL: [90, 90, 0], aR: [90, 90, 0], hL: FL, hR: FL },                      // goalposts
  goalDown: { aL: [90, -90, 0], aR: [90, -90, 0], hL: FL, hR: FL },
  sL: { aL: [90, 90, 0], aR: [90, -90, 0], hL: FL, hR: FL },                       // "Egyptian": left up, right down
  sR: { aL: [90, -90, 0], aR: [90, 90, 0], hL: FL, hR: FL },
  box: { aL: [135, 135, 0], aR: [135, 135, 0], hL: FL, hR: FL },                   // forearms make a lid over the head
  frame: { aL: [90, 90, 90], aR: [90, -90, -90], hL: FL, hR: FL },                 // a picture frame around the head and chest
  frameR: { aL: [90, -90, -90], aR: [90, 90, 90], hL: FL, hR: FL },
  table: { aL: [90, 0, 90], aR: [90, 0, 90], hL: FL, hR: FL },                     // arms straight out, hands up
  tableDown: { aL: [90, 0, -90], aR: [90, 0, -90], hL: FL, hR: FL },
  zig: { aL: [45, 90, -90], aR: [135, -90, 90], hL: FL, hR: FL },
  zag: { aL: [135, -90, 90], aR: [45, 90, -90], hL: FL, hR: FL },
  kingTut: { aL: [90, 90, 90], aR: [20, -110, 0], hL: FL, hR: FL, face: -1 },      // one hand flat by the head, one at the hip
  // --- gestures ---
  pray: { aL: [12, -138, -52], aR: [12, -138, -52], hL: FL, hR: FL, head: -14, y: -0.02 },
  crown: { aL: [128, 118, 20], aR: [128, 118, 20], hL: OP, hR: OP },               // hands hold an invisible crown on the head
  tall: { aL: [176, 0, 0], aR: [176, 0, 0], hL: OP, hR: OP, fL: [-0.1, 0, 38], fR: [0.1, 0, 38], y: 0.1, head: 12, stretch: 1.05 },
  akimbo: { aL: [58, -122, 0], aR: [58, -122, 0], hL: FI, hR: FI, fL: [-0.22, 0, 0], fR: [0.22, 0, 0] },
  cross: { aL: [-8, -112, 0], aR: [-8, -112, 0], hL: FL, hR: FL },                 // arms crossed on the chest
  shrug: { aL: [32, 62, 42], aR: [32, 62, 42], hL: OP, hR: OP, shrugL: 0.05, shrugR: 0.05, head: 6 },
  pointL: { aL: [92, 0, 0], aR: [30, -70, 0], hL: PT, hR: FI, face: -1, spine: 6 },
  pointR: { aL: [30, -70, 0], aR: [92, 0, 0], hL: FI, hR: PT, face: 1, spine: -6 },
  pointUp: { aL: [20, -60, 0], aR: [172, 0, 0], hL: FI, hR: PT, head: 14 },
  pointDown: { aL: [40, -100, 0], aR: [18, 0, 0], hL: FI, hR: PT, head: -18, y: -0.06 },
  coverEye: { aL: [20, 20, 0], aR: [52, 152, 18], hL: OP, hR: FL, head: -4 },      // right hand flat across the face
  flexL: { aL: [100, 110, 0], aR: [50, -110, 0], hL: FI, hR: FI, spine: -5 },
  flexR: { aL: [50, -110, 0], aR: [100, 110, 0], hL: FI, hR: FI, spine: 5 },
  reachUpL: { aL: [165, 0, 0], aR: [25, 20, 0], hL: OP, hR: OP, spine: -8, head: 10 },
  reachUpR: { aL: [25, 20, 0], aR: [165, 0, 0], hL: OP, hR: OP, spine: 8, head: 10 },
  // --- legs / weight ---
  plie: { fL: [-0.36, 0, 0], fR: [0.36, 0, 0], y: -0.24 },
  squat: { fL: [-0.33, 0, 0], fR: [0.33, 0, 0], y: -0.62 },
  kneesIn: { fL: [-0.3, 0, 0], fR: [0.3, 0, 0], y: -0.2, kL: -1, kR: -1 },         // Charleston
  toes: { fL: [-0.12, 0, 36], fR: [0.12, 0, 36], y: 0.09 },
  stepL: { x: -0.14, fL: [-0.34, 0, 0], fR: [0.12, 0, 22], y: -0.06, pelvis: 5, spine: -7 },
  stepR: { x: 0.14, fL: [-0.12, 0, 22], fR: [0.34, 0, 0], y: -0.06, pelvis: -5, spine: 7 },
  kickL: { x: 0.08, fL: [-0.62, 0.42, 20], fR: [0.12, 0, 0], y: -0.02, pelvis: -7, spine: 9 },
  kickR: { x: -0.08, fL: [-0.12, 0, 0], fR: [0.62, 0.42, 20], y: -0.02, pelvis: 7, spine: -9 },
  kneeUpL: { fL: [-0.2, 0.42, 30], fR: [0.1, 0, 0], y: -0.03, x: 0.04 },
  kneeUpR: { fL: [-0.1, 0, 0], fR: [0.2, 0.42, 30], y: -0.03, x: -0.04 },
  lungeL: { x: -0.2, fL: [-0.55, 0, 0], fR: [0.25, 0, 25], y: -0.26, spine: 6 },
  lungeR: { x: 0.2, fL: [-0.25, 0, 25], fR: [0.55, 0, 0], y: -0.26, spine: -6 },
  // --- whole-body ---
  runL: { fL: [-0.2, 0.4, 30], fR: [0.12, 0, 12], y: -0.05, aL: [35, -75, 0], aR: [70, 85, 0], hL: FI, hR: FI, spine: -7 },   // running man
  runR: { fL: [-0.12, 0, 12], fR: [0.2, 0.4, 30], y: -0.05, aL: [70, 85, 0], aR: [35, -75, 0], hL: FI, hR: FI, spine: 7 },
  bow: { y: -0.2, pelvis: 0, spine: 0, head: -30, aL: [30, 30, 0], aR: [-20, -110, 0], fL: [-0.2, 0, 0], fR: [0.2, 0, 0] },
  hang: { aL: [152, -36, -60], aR: [152, -36, -60], head: -32, y: -0.1, fL: [-0.14, 0, 25], fR: [0.14, 0, 25], kL: -1, kR: -1, hL: OP, hR: OP },   // limp on strings
  slump: { y: -0.3, spine: 6, head: -34, aL: [6, 8, 0], aR: [6, 8, 0], kL: -1, kR: -1, fL: [-0.2, 0, 0], fR: [0.2, 0, 0] },
  floorTouch: { y: -0.86, fL: [-0.36, 0, 0], fR: [0.36, 0, 0], aL: [38, 70, 0], aR: [10, 0, 0], hR: FL, hL: FI, head: -24, spine: -5 },   // crouch, right palm on the mirror floor
  proud: { aL: [58, -122, 0], aR: [58, -122, 0], hL: FI, hR: FI, fL: [-0.26, 0, 0], fR: [0.26, 0, 0], head: 10, y: 0.0 },
};
/** A named pose (or a partial pose object) as a complete pose; `over` overrides fields. */
export function P(nameOrPose, over = null) {
  const base = typeof nameOrPose === "string" ? POSES[nameOrPose] : nameOrPose;
  if (!base) throw new Error("unknown pose " + nameOrPose);
  return over ? withPose(base, over) : fullPose(base);
}
/** Combine partial poses left to right (later ones override): combine("plie", "goal", { head: 10 }). */
export function combine(...parts) {
  let o = {};
  for (const p of parts) o = { ...o, ...(typeof p === "string" ? POSES[p] : p) };
  return fullPose(o);
}
export { mirrorPose, withPose, fullPose, mixPose };

const BODY = ["x", "y", "pelvis", "kL", "kR", "turn", "tilt", "stretch"];
const CORE = ["spine", "shrugL", "shrugR"];
const DISTAL = ["head"];            // (face does not trail: the head must already look the right way on the hit)

/**
 * A dance: keys = [{ t, pose, in?, ease?, arc? }, ...] sorted by t.
 *   t     the musical time (seconds) at which the pose is REACHED (put it on a beat / hit)
 *   pose  a pose name, a partial pose, or a complete pose
 *   in    travel time in seconds before t (default 0.15; use 0.08 for a snap, 0.4+ for a slow legato move)
 *   ease  "hit" (default: fast with a small overshoot), "soft" (in-out), "lin", "drop" (accelerating, for falls)
 *   arc   how high a foot lifts when it travels along the floor (default automatic)
 * The first key's pose also applies before its time. Returns { at(t) -> complete pose, keys }.
 * Distal parts trail slightly (elbows, then wrists and head), which gives overlap for free.
 */
export function dance(keys) {
  const K = keys.map((k) => ({ t: k.t, pose: P(k.pose), dur: Math.max(1e-3, k.in ?? 0.15), ease: k.ease || "hit", arc: k.arc }));
  const E = {
    hit: (x) => ease.outBack(x, 1.25), soft: ease.inOutCubic, lin: ease.linear, drop: ease.inQuad,
    body: { hit: ease.outCubic, soft: ease.inOutCubic, lin: ease.linear, drop: ease.inQuad },
  };
  const raw = (t) => {
    let cur = K[0].pose;
    for (let i = 1; i < K.length; i++) {
      const k = K[i], s = k.t - k.dur;
      if (t <= s) break;
      const x = clamp((t - s) / k.dur);
      const ka = E[k.ease](x), kb = E.body[k.ease](x);
      const from = cur, nxt = mixPose(from, k.pose, ka);
      for (const f of BODY) nxt[f] = lerp(from[f], k.pose[f], kb);
      for (const f of ["fL", "fR"]) {
        nxt[f] = from[f].map((v, j) => lerp(v, k.pose[f][j], kb));
        const dx = Math.abs(k.pose[f][0] - from[f][0]);
        if (from[f][1] < 0.03 && k.pose[f][1] < 0.03 && dx > 0.04) nxt[f][1] += Math.sin(Math.PI * kb) * (k.arc ?? Math.min(0.13, dx * 0.45));
      }
      if (x < 0.5) { nxt.hL = from.hL; nxt.hR = from.hR; }
      cur = nxt;
    }
    return cur;
  };
  const at = (t) => {
    const a = raw(t), b = raw(t - 0.022), c = raw(t - 0.045), d = raw(t - 0.065);
    const o = a;
    for (const f of CORE) o[f] = b[f];
    o.aL = [b.aL[0], c.aL[1], d.aL[2]]; o.aR = [b.aR[0], c.aR[1], d.aR[2]];
    o.hL = d.hL; o.hR = d.hR;
    for (const f of DISTAL) o[f] = d[f];
    return o;
  };
  return { at, raw, keys: K };
}

/** Hip dip on the beat: 1 exactly on a beat, falling to 0 between (rate 2 = on eighths as well). */
export function beatDip(t, rate = 1, sharp = 2.2) {
  const ph = (t / (BEAT / rate)) % 1;
  return Math.pow(0.5 + 0.5 * Math.cos(ph * 2 * Math.PI), sharp);
}
/**
 * Groove layer over a pose (returns a new pose): the body keeps living while a pose is held.
 *   bounce  hip dip per beat in units (0.03 subtle .. 0.1 heavy)      rate  1 = every beat, 2 = eighths
 *   nod     head nod in degrees on the beat                            sway  side-to-side hip sway in units (one cycle per 2 beats)
 *   breathe shoulder rise in units (slow)                              amount  overall multiplier (0 freezes the groove)
 */
export function groove(pose, t, { bounce = 0.05, rate = 1, nod = 4, sway = 0.0, breathe = 0.006, amount = 1 } = {}) {
  const p = fullPose(pose), d = beatDip(t, rate) * amount;
  p.y -= bounce * d;
  p.head -= nod * d;
  p.shrugL += breathe * Math.sin(t * 1.9) * amount + 0.012 * d * (bounce > 0 ? 1 : 0);
  p.shrugR += breathe * Math.sin(t * 1.9) * amount + 0.012 * d * (bounce > 0 ? 1 : 0);
  if (sway) { const s = Math.sin((t / (BEAT * 2)) * 2 * Math.PI) * sway * amount; p.x += s; p.pelvis += s * 40; p.spine -= s * 55; }
  return p;
}

const wrap = (a) => { while (a > 180) a -= 360; while (a <= -180) a += 360; return a; };
/**
 * Arm IK: change pose so that the WRIST of arm `side` ("L"|"R") is at the figure-local point (x, y)
 * (origin = floor under the figure, y up; chest height is about 1.65, crown about 2.0).
 *   bend     +1 / -1 picks which side the elbow goes
 *   handDeg  absolute direction of the hand in degrees (0 = pointing screen-right, 90 = up), or null to keep it in line
 * Mutates and returns the pose. Use it for exact hand placement: palms together, a hand on the floor, holding a card.
 */
export function reach(pose, side, x, y, bend = 1, handDeg = null) {
  const J = solve(pose), S = J["sh" + side], s = side === "L" ? -1 : 1;
  let dx = x - S[0], dy = y - S[1], D = Math.hypot(dx, dy);
  const u = DIM.upper, f = DIM.fore, maxD = u + f - 1e-3, minD = Math.abs(u - f) + 0.01;
  D = clamp(D, minD, maxD);
  const base = Math.atan2(dy, dx);
  const a1 = Math.acos(clamp((u * u + D * D - f * f) / (2 * u * D), -1, 1));
  const d1 = base + bend * a1;
  const ex = S[0] + Math.cos(d1) * u, ey = S[1] + Math.sin(d1) * u;
  const tx = S[0] + Math.cos(base) * D, ty = S[1] + Math.sin(base) * D;
  const d2 = Math.atan2(ty - ey, tx - ex);
  let sh = wrap((s * (d1 - J.chestA + Math.PI / 2)) / DEG);
  if (sh < -110) sh += 360;
  const el = wrap((s * (d2 - d1)) / DEG);
  const wr = handDeg === null ? 0 : wrap((s * (handDeg * DEG - d2)) / DEG);
  pose["a" + side] = [sh, el, wr];
  return pose;
}

/** Mouth opening 0..1 from the measured voice level at time t (the puppet appears to sing). */
export function lipsync(t) { return clamp((vox(t) - 0.2) * 1.7); }
/** Blink 0..1: a quick blink every few seconds, deterministic. seed gives independent figures different blinks. */
export function blink(t, seed = 0) {
  const period = 2.6, n = Math.floor(t / period), start = n * period + 0.4 + hash(n, seed, 7) * 1.6;
  const x = (t - start) / 0.13;
  return x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0;
}
/** Feather lag in degrees for a dance at time t: the plume trails the head's motion. */
export function featherLag(d, t, gain = 1.6) {
  const now = d.at(t), then = d.at(t - 0.09);
  const dv = (now.head + now.spine + now.pelvis) - (then.head + then.spine + then.pelvis) + (now.x - then.x) * 140 - (now.y - then.y) * 90 * now.face;
  return clamp(-dv * gain * now.face, -38, 38) + noise1(t * 1.3, 4) * 2.5;
}
/** Convenience: the complete performance pose at t = dance + groove + lip-sync + blink. */
export function perform(d, t, g = {}, { sing = true, seed = 0 } = {}) {
  const p = groove(d.at(t), t, g);
  if (sing) p.mouth = Math.max(p.mouth, lipsync(t));
  p.blink = Math.max(p.blink, blink(t, seed));
  return p;
}

/**
 * THE LEAP. In every bar that has the gap (bars 8-15 and 17-24) the Jack crouches before the snare, takes off ON the
 * snare (bar+0.8), hangs weightless while bass and drums are gone, and lands ON the kick (bar+1.4): rise and fall,
 * once a bar. Because the floor is a mirror, the twin drops away below him and the two come apart at the feet.
 * Returns { lift, tuck, squash, air }:
 *   lift    height of his floor point above the floor in units  -> jack.group.position.y = lift
 *   tuck    0..1 how far the legs are drawn up                   squash  extra hip dip (crouch before, landing after)
 *   air     1 while he is off the floor
 * Use leapPose(pose, leap(t)) to apply tuck and squash to a pose.
 */
export function leap(t, { height = 0.62 } = {}) {
  const b = barOf(t), x = t - b * BAR;
  if (!GAP_BARS.includes(b)) return { lift: 0, tuck: 0, squash: 0, air: 0 };
  let squash = 0, lift = 0, tuck = 0, air = 0;
  if (x >= GAP_IN - 0.2 && x < GAP_IN) squash = ease.inOutQuad((x - (GAP_IN - 0.2)) / 0.2) * 0.2;
  else if (x >= GAP_IN && x < GAP_OUT) {
    air = 1;
    const u = (x - GAP_IN) / (GAP_OUT - GAP_IN);
    const rise = ease.outCubic(clamp(u / 0.3)), fall = ease.inCubic(clamp((u - 0.72) / 0.28));
    lift = height * (rise - fall) + 0.04 * Math.sin(u * Math.PI);
    tuck = Math.pow(Math.sin(clamp(u / 0.92) * Math.PI), 0.7);
  } else if (x >= GAP_OUT && x < GAP_OUT + 0.3) squash = 0.24 * (1 - ease.outCubic((x - GAP_OUT) / 0.3));
  return { lift: Math.max(0, lift), tuck, squash, air };
}
/** A pose with the leap's crouch / tuck applied (returns a new pose). squash: false leaves the hips alone
 *  (for landings in poses that are already as low as he can go, e.g. floorTouch). */
export function leapPose(pose, lp, { squash = true } = {}) {
  const p = fullPose(pose);
  if (squash) p.y = Math.max(p.y - lp.squash, Math.min(p.y, -0.9));
  if (lp.air) {
    p.fL = [p.fL[0] * lerp(1, 0.8, lp.tuck), p.fL[1] + 0.22 * lp.tuck, lerp(p.fL[2], 32, lp.tuck)];
    p.fR = [p.fR[0] * lerp(1, 0.8, lp.tuck), p.fR[1] + 0.22 * lp.tuck, lerp(p.fR[2], 32, lp.tuck)];
  }
  return p;
}
