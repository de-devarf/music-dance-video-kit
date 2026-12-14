// The skeleton of the paper puppets: pose format, pose blending and the kinematics that turn a pose into joint
// positions. Drawing lives in puppet.js; choreography in choreo.js.
//
// The puppet is a FRONTAL paper doll (a jumping jack): all limbs rotate in the picture plane, the head is in
// profile. Local space: origin on the floor under the neutral hip centre, x right, y up, the figure is ~2.0 tall.
// "L" always means SCREEN-LEFT, "R" screen-right (the viewer's left and right), so mirrored poses have equal numbers.
//
// POSE (every field optional; missing fields come from REST):
//   x, y        hip-centre offset from neutral standing (y < 0 = crouch; feet stay planted, knees bend)
//   pelvis      pelvis tilt in degrees, + = counter-clockwise (top of pelvis leans to screen-left)
//   spine       chest rotation relative to the pelvis, degrees, + = counter-clockwise (shoulders lean screen-left)
//   head        head tilt relative to the chest, degrees, + = counter-clockwise (in profile facing right: chin up)
//   face        +1 head looks to screen-right, -1 to screen-left (animating through 0 is a paper flip of the head)
//   shrugL/R    shoulder raise in units (about 0..0.06)
//   aL, aR      [shoulder, elbow, wrist] degrees. Shoulder: 0 = arm hangs down, 90 = straight out to its own side,
//               180 = straight up, negative = across the body. Elbow: rotation of the forearm relative to the
//               upper arm in the SAME sense (+ = further up/out). So aL:[90,90,0] is an "L" with the forearm
//               pointing up; aL:[90,-90,0] forearm pointing down. Wrist: hand relative to forearm, same sense.
//   hL, hR      hand shape: "open" | "flat" (blade, for tutting) | "fist" | "point"
//   fL, fR      foot [x, y, rot]: sole position on the floor plane (y = height above the floor) and the shoe's
//               pitch in degrees (+ = heel up / on the toes). Neutral fL = [-0.15, 0, 0], fR = [0.15, 0, 0].
//   kL, kR      knee side: +1 knees out (plie), -1 knees in (knock-kneed, Charleston)
//   turn        body turn in degrees about the vertical axis: 0 front, 90 edge-on, 180 back (a card flip)
//   tilt        whole-figure rotation about the floor point, degrees, + = counter-clockwise
//   mouth       0..1 open
//   blink       0..1 eye closed
//   stretch     vertical stretch factor of the whole figure (1 = none); width compensates
import { clamp, lerp, DEG } from "./util.js";

export const DIM = {
  ankle: 0.09, shin: 0.5, thigh: 0.5,          // leg
  hipW: 0.105, hipDrop: 0.03,                  // hip joints relative to the hip centre
  waist: 0.13,                                 // hip centre -> waist joint
  chest: 0.42,                                 // waist -> shoulder line
  shW: 0.225, shDrop: 0.035,                   // shoulder joints relative to the shoulder-line centre
  neck: 0.075,                                 // shoulder line -> head pivot
  upper: 0.3, fore: 0.27, hand: 0.15,          // arm
  head: 0.27,                                  // head pivot -> crown
  foot: 0.26,                                  // shoe length
};
/** Height of the hip centre above the floor when standing straight. */
export const HIP_Y = DIM.ankle + DIM.shin + DIM.thigh + DIM.hipDrop - 0.012;

export const REST = {
  x: 0, y: 0, pelvis: 0, spine: 0, head: 0, face: 1, shrugL: 0, shrugR: 0,
  aL: [8, 6, 0], aR: [8, 6, 0], hL: "open", hR: "open",
  fL: [-0.15, 0, 0], fR: [0.15, 0, 0], kL: 1, kR: 1,
  turn: 0, tilt: 0, mouth: 0, blink: 0, stretch: 1,
};
const NUM = ["x", "y", "pelvis", "spine", "head", "face", "shrugL", "shrugR", "kL", "kR", "turn", "tilt", "mouth", "blink", "stretch"];
const VEC = ["aL", "aR", "fL", "fR"];
const STR = ["hL", "hR"];

/** Fill a partial pose with REST values (returns a new complete pose). */
export function fullPose(p = {}) {
  const o = {};
  for (const k of NUM) o[k] = p[k] ?? REST[k];
  for (const k of VEC) o[k] = (p[k] ?? REST[k]).slice();
  for (const k of STR) o[k] = p[k] ?? REST[k];
  return o;
}
/** Blend two COMPLETE poses. k = 0 gives a, 1 gives b. Hand shapes switch at k = 0.5. */
export function mixPose(a, b, k) {
  const o = {};
  for (const f of NUM) o[f] = lerp(a[f], b[f], k);
  for (const f of VEC) o[f] = a[f].map((v, i) => lerp(v, b[f][i], k));
  for (const f of STR) o[f] = k < 0.5 ? a[f] : b[f];
  return o;
}
/** Copy of pose with fields from `over` replaced (partial override; arrays replaced whole). */
export function withPose(pose, over) {
  const o = fullPose(pose);
  for (const k in over) o[k] = Array.isArray(over[k]) ? over[k].slice() : over[k];
  return o;
}
/** Left-right mirror of a pose (swaps L and R, negates leans, flips the face). */
export function mirrorPose(p) {
  const a = fullPose(p);
  return {
    ...a, x: -a.x, pelvis: -a.pelvis, spine: -a.spine, head: a.head, face: -a.face, tilt: -a.tilt,
    shrugL: a.shrugR, shrugR: a.shrugL, aL: a.aR.slice(), aR: a.aL.slice(), hL: a.hR, hR: a.hL,
    fL: [-a.fR[0], a.fR[1], a.fR[2]], fR: [-a.fL[0], a.fL[1], a.fL[2]], kL: a.kR, kR: a.kL,
  };
}

const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };

/**
 * Kinematics: pose -> joint positions and segment angles in puppet-local units (before turn / tilt / stretch,
 * which the drawing applies as a whole-figure transform).
 * Returns points as [x, y]: hip, waist, chest (shoulder-line centre), neck (head pivot), crown,
 * shL/shR, elL/elR, wrL/wrR, tipL/tipR (finger tips), hipL/hipR, knL/knR, anL/anR (ankles), toeL/toeR,
 * and angles in radians (direction of each segment, measured counter-clockwise from +x):
 * pelvisA, chestA, headA, upL, upR, foL, foR, haL, haR, thL, thR, shnL, shnR.
 */
export function solve(p) {
  const J = {};
  const pa = p.pelvis * DEG, ca = pa + p.spine * DEG, ha = ca + p.head * DEG;
  J.pelvisA = pa; J.chestA = ca; J.headA = ha;
  const hip = [p.x, HIP_Y + p.y];
  J.hip = hip;
  const add = (o, v) => [o[0] + v[0], o[1] + v[1]];
  J.waist = add(hip, rot(0, DIM.waist, pa));
  J.chest = add(J.waist, rot(0, DIM.chest, ca));
  J.neck = add(J.chest, rot(0, DIM.neck, ca));
  J.crown = add(J.neck, rot(0, DIM.head, ha));
  J.shL = add(J.chest, rot(-DIM.shW, -DIM.shDrop + p.shrugL, ca));
  J.shR = add(J.chest, rot(DIM.shW, -DIM.shDrop + p.shrugR, ca));
  // arms: direction of "down" is -90deg (+ chest rotation); L swings clockwise as its angle grows, R counter-clockwise
  const arm = (side, sh, a) => {
    const s = side === "L" ? -1 : 1;
    const d1 = ca - Math.PI / 2 + s * a[0] * DEG, d2 = d1 + s * a[1] * DEG, d3 = d2 + s * a[2] * DEG;
    const el = add(sh, [Math.cos(d1) * DIM.upper, Math.sin(d1) * DIM.upper]);
    const wr = add(el, [Math.cos(d2) * DIM.fore, Math.sin(d2) * DIM.fore]);
    const tip = add(wr, [Math.cos(d3) * DIM.hand, Math.sin(d3) * DIM.hand]);
    J["el" + side] = el; J["wr" + side] = wr; J["tip" + side] = tip;
    J["up" + side] = d1; J["fo" + side] = d2; J["ha" + side] = d3;
  };
  arm("L", J.shL, p.aL); arm("R", J.shR, p.aR);
  // legs: two-bone IK from the hip joints to the ankles
  J.hipL = add(hip, rot(-DIM.hipW, -DIM.hipDrop, pa));
  J.hipR = add(hip, rot(DIM.hipW, -DIM.hipDrop, pa));
  const leg = (side, H, f, k) => {
    const s = side === "L" ? -1 : 1;
    // ankle sits above the sole; when the heel lifts (rot > 0) the ankle rises and moves over the toes
    const pr = f[2] * DEG;
    const toe = [f[0] + s * DIM.foot * 0.55, f[1]];
    const ank0 = [f[0] - s * DIM.foot * 0.12, f[1] + DIM.ankle];
    const rel = rot(ank0[0] - toe[0], ank0[1] - toe[1], -s * pr);
    let A = [toe[0] + rel[0], toe[1] + rel[1]];
    let dx = A[0] - H[0], dy = A[1] - H[1], D = Math.hypot(dx, dy);
    const maxD = DIM.thigh + DIM.shin - 1e-4, minD = Math.abs(DIM.thigh - DIM.shin) + 0.02;
    if (D > maxD) { A = [H[0] + (dx / D) * maxD, H[1] + (dy / D) * maxD]; D = maxD; dx = A[0] - H[0]; dy = A[1] - H[1]; }
    if (D < minD) D = minD;
    const base = Math.atan2(dy, dx);
    const a1 = Math.acos(clamp((DIM.thigh ** 2 + D * D - DIM.shin ** 2) / (2 * DIM.thigh * D), -1, 1));
    const th = base + s * k * a1;
    const kn = [H[0] + Math.cos(th) * DIM.thigh, H[1] + Math.sin(th) * DIM.thigh];
    J["kn" + side] = kn; J["an" + side] = A; J["toe" + side] = toe;
    J["th" + side] = th; J["shn" + side] = Math.atan2(A[1] - kn[1], A[0] - kn[0]);
    J["footRot" + side] = pr; J["planted" + side] = f[1] < 0.02 && Math.abs(f[2]) < 2;
  };
  leg("L", J.hipL, p.fL, p.kL); leg("R", J.hipR, p.fR, p.kR);
  return J;
}

/** Apply the whole-figure transform of a pose (stretch, tilt, turn) to a local point -> local point. */
export function figurePoint(p, pt) {
  let x = pt[0] / Math.sqrt(p.stretch), y = pt[1] * p.stretch;
  [x, y] = rot(x, y, p.tilt * DEG);
  return [x * Math.cos(p.turn * DEG), y];
}
