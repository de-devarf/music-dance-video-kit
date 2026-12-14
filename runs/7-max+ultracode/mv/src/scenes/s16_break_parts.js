// Parts of S16 (the break): the timeline, the puppet's performance, the strings that hum and whip, the brass pin.
import * as THREE from "three";
import { at } from "../core/time.js";
import { ease, span, lerp, clamp, smooth, noise1, decay, ring, hash, TAU, DEG, PI } from "../core/util.js";
import { Layer, PAL, solidMaterial, solidMesh } from "../core/paper.js";
import { dance, perform, reach, fullPose } from "../core/choreo.js";
import { solve, figurePoint } from "../core/rig.js";

export const EPS = 1e-6, fr = (n) => n / 30;
export const T0 = at(16), T1 = at(17);
export const T_PIN = fr(1541);                    // "pin" (51.36)
export const K1 = 52.8, K1E = fr(1595);           // lone kick 1 and the end of its 808 (0.37 s = 11 frames)
export const K2 = 53.6, K2E = fr(1619);           // lone kick 2 and the end of its 808
export const PIV0 = K2E, PIV1 = T1 - 0.5 / 30;    // the pivot: from the end of the second 808 to the end of the last frame's shutter
export const LAG = 0.2;                           // story.twinLag until the first snap

export const PIN_Z = 0.14;                        // the pin stands just in front of the puppet's sheet
export const PIN_TALL = 0.27;                     // height of the centre of the pin's head when it has stabbed in
export const HEAD_R = 0.07, HEAD_OUT = 0.086;     // the head: brass disc, and its die-cut margin
const HAND = 0.168 + 0.012;                       // wrist to the tip of the flat hand (with its paper margin)
const OP = "open", FI = "fist", FL = "flat";

export const isWarm = (t) => (t >= K1 - EPS && t < K1E - EPS) || (t >= K2 - EPS && t < K2E - EPS);

// ---- poses ---------------------------------------------------------------------------------------------
/** A marionette pose: both wrists at (+-wx, wy) in figure space, wherever the body is. */
function strung(wx, wy, body, { hand = -90, out = false } = {}) {
  const p = fullPose({ fL: [-0.17, 0, 0], fR: [0.17, 0, 0], ...body });
  const b = out ? -1 : 1;
  reach(p, "L", -wx, wy, b, hand);
  reach(p, "R", wx, wy, -b, hand);
  return p;
}
/** The lunge over the pin: hips low and to screen-left, the right leg an arch over the pin, the right arm coming
 *  straight down on it. `wy` = height of the right wrist. */
function lunge(wy, o = {}) {
  const p = fullPose({ x: -0.4, y: -0.73, fL: [-0.56, 0, 0], fR: [0.5, 0, 0], spine: -22, head: -18, aL: [112, 26, 0], hL: OP, hR: FL, ...o });
  return reach(p, "R", 0.0, wy, -1, -90);
}
/** Right-wrist heights: hovering a hand's width over the pin, and pressing the head home (its centre on the mirror line). */
export const W_HOVER = PIN_TALL + HEAD_R + 0.1 + HAND, W_HOME = HEAD_R + HAND;

export const POSES16 = {
  // the pose S14 leaves him in (proud, fists on his hips): the cut keeps the upright figure's pose and swaps the world
  proud: { aL: [58, -122, 0], aR: [58, -122, 0], hL: FI, hR: FI, fL: [-0.26, 0, 0], fR: [0.26, 0, 0], head: 12 },
  // the strings take his wrists
  hang: strung(0.64, 1.7, { head: -4, y: -0.02 }),
  look: strung(0.64, 1.69, { head: -30, y: -0.08 }),
  // he drags the strings down: fists to the hips, elbows out, the whole weight on them
  drag: strung(0.5, 1.0, { head: -20, y: -0.26, fL: [-0.27, 0, 0], fR: [0.27, 0, 0], hL: FI, hR: FI, shrugL: 0.045, shrugR: 0.045 }, { hand: null, out: true }),
  // they pull back: strung out on his toes, he looks up along them
  yank: strung(0.76, 2.0, { head: 28, y: 0.08, fL: [-0.2, 0, 34], fR: [0.2, 0, 34], stretch: 1.03 }),
  pull: strung(0.44, 1.02, { head: 30, y: -0.4, fL: [-0.32, 0, 0], fR: [0.32, 0, 0], hL: FI, hR: FI, shrugL: 0.05, shrugR: 0.05 }, { hand: null, out: true }),
  // the wrist strings are gone: the fists fly down, he drops ...
  fling: { y: -0.56, fL: [-0.34, 0, 0], fR: [0.34, 0, 0], aL: [30, 8, 0], aR: [30, 8, 0], head: -20, spine: 3, hL: FI, hR: FI },
  // ... and reels to screen-right, off balance, held up by the cap and the back string
  stagger: { x: 0.2, y: -0.36, pelvis: -6, spine: -12, head: 14, fL: [-0.36, 0.2, 34], fR: [0.56, 0, 0], aL: [74, 28, 0], aR: [38, -26, 0], hL: OP, hR: OP },
  // he goes for the pin; the last two strings hold him a hand's width short
  strain: lunge(W_HOVER, { x: -0.36, y: -0.45, spine: -18, head: -24, aL: [64, 34, 0], hR: OP }),
  home: lunge(W_HOME),
  turn: lunge(W_HOME, { head: 12, spine: -25, aL: [104, 22, 0] }),          // the pivot throws his free arm and his head back
};

/** The Jack's dance. Until the first snap the figure the audience watches is the TWIN, a sixteenth late (LAG), so
 *  those keys sit a sixteenth early: the upright figure does each thing at the time written beside it. */
export function makeDance() {
  const L = LAG, Q = POSES16;
  return dance([
    { t: T0 - L, pose: Q.proud },
    { t: 51.34 - L, pose: Q.hang, in: 0.12 },                              // 51.22-51.34 the strings hoist his fists off his hips
    { t: T_PIN + 0.1 - L, pose: Q.look, in: 0.1 },                         // 51.37 the pin lands: he looks down at it
    { t: 52.1 - L, pose: Q.drag, in: 0.42, ease: "soft" },                 // 51.7-52.1 "xxx X xxxxx xx": he drags the strings down
    { t: 52.26 - L, pose: Q.yank, in: 0.09 },                              // 52.26 they pull back: up on his toes
    { t: 52.72 - L, pose: Q.pull, in: 0.4, ease: "soft" },                 // 52.3-52.7 "xx xxx xxxx xxxxxx": he hangs his whole weight on them
    { t: K1 + 0.1, pose: Q.fling, in: 0.1, ease: "drop" },                 // SNAP (warm: the Jack himself, on time). The hit frame is still crisp
    { t: 53.02, pose: Q.stagger, in: 0.11 },                               // he reels, caught by the cap and the back
    { t: 53.33, pose: Q.strain, in: 0.17 },                                // "pivot": he goes for the pin
    { t: K2, pose: Q.home, in: 0.07 },                                     // SNAP: the palm drives the pin home
    { t: T1, pose: Q.turn, in: 0.42, ease: "drop" },
  ]);
}
/** How hard he strains against the strings (0..1): drives the tremble of the body and the hum of the strings. */
export function strainAt(tt) {              // tt = the figure's own time (the twin's runs late)
  let s = 0.5 * smooth(span(tt, 51.75 - LAG, 52.1 - LAG)) * (1 - span(tt, 52.2 - LAG, 52.28 - LAG));
  if (tt < K1) s += ease.inQuad(span(tt, 52.42 - LAG, 52.8 - LAG));
  if (tt < K2) s += 0.9 * span(tt, 53.25, 53.4);
  return s;
}
/** The complete pose of the Jack at his own time tt (the twin gets the same function of an earlier time). */
export function poseAt(d, tt) {
  const p = perform(d, tt, { bounce: 0, nod: 0, breathe: 0.007 });
  const s = strainAt(tt);
  if (s > 0) {                                   // the tremble of effort
    p.aL[0] += noise1(tt * 21, 1) * s * 1.4; p.aL[1] += noise1(tt * 24, 2) * s * 3;
    p.aR[0] += noise1(tt * 22, 3) * s * 1.4; p.aR[1] += noise1(tt * 23, 4) * s * 3;
    p.x += noise1(tt * 17, 5) * s * 0.007; p.head += noise1(tt * 19, 6) * s * 1.6;
  }
  // caught by two strings he swings like a pendulum for a moment
  const sw = tt < 53.2 ? ring(tt - 52.96, 2.6, 0.16) * (1 - span(tt, 53.14, 53.2)) : 0;
  if (sw) { p.spine += 5 * sw; p.pelvis -= 3 * sw; p.x += 0.04 * sw; p.aL[0] += 9 * sw; p.aR[0] -= 9 * sw; }
  // the palm on the pin: a jolt through the shoulders and the head ON the kick
  const d2 = tt - K2;
  if (d2 >= 0) { p.head -= 8 * decay(d2, 0.07); p.shrugL += 0.035 * decay(d2, 0.08); p.shrugR += 0.035 * decay(d2, 0.08); }
  return p;
}
/** Root-space position [x, y, z] of a joint of a pose (the Jack stands on the origin). */
export function anchor(pose, name, z = STRING_Z) {
  const p = fullPose(pose), pt = figurePoint(p, solve(p)[name]);
  return [pt[0], pt[1], z];
}

// ---- strings made of short segments, so that they can hum and whip -------------------------------------
export const SEG = 18;
export const NAMES = ["wrL", "wrR", "crown", "chest"];
export const TOPS = [[-0.95, 10], [0.95, 10], [0.5, 10], [-1.15, 10]];   // (the back string leaves behind his head, on the side of his back)
const SIDE = [-1, 1, 1, -1];
export const STRING_Z = -0.02;
const _cyl = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true); _cyl.translate(0, 0.5, 0);
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export class Ropes {
  constructor(stage, count, { radius = 0.008, gain = 2, layer = 0 } = {}) {
    this.group = new THREE.Group(); this.radius = radius;
    this.material = solidMaterial(stage, { color: PAL.gold, gain, twinColor: false });   // gold in both worlds
    this.items = [];
    for (let i = 0; i < count * SEG; i++) {
      const m = solidMesh(_cyl, this.material);
      if (layer) m.layers.set(layer);
      m.frustumCulled = false; this.group.add(m); this.items.push(m);
    }
  }
  /** pts: SEG + 1 points [x, y, z] from the puppet end to the top. */
  set(i, pts, visible = true, radius = this.radius) {
    for (let k = 0; k < SEG; k++) {
      const m = this.items[i * SEG + k];
      m.visible = visible;
      if (!visible) continue;
      const a = pts[k], b = pts[k + 1];
      _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const len = _d.length();
      m.position.set(a[0], a[1], a[2]);
      m.scale.set(radius, Math.max(1e-4, len), radius);
      m.quaternion.setFromUnitVectors(_up, _d.normalize());
    }
  }
}
/** A taut string from anchor A up to its fixed top, humming with amplitude `amp`. */
export function tautPoints(i, A, t, amp) {
  const T = TOPS[i], pts = [];
  for (let k = 0; k <= SEG; k++) {
    const u = k / SEG, s = u * u, d = s * (T[1] - A[1]);       // denser near the puppet, where the camera is; d = distance up the string
    // standing waves with their antinodes inside the frame (the string is fixed at the puppet)
    const w = Math.sin(PI * d / 1.15) * Math.exp(-d / 5) * Math.sin(TAU * 9.3 * t + i * 1.7) + 0.6 * Math.sin(PI * d / 2.6) * Math.sin(TAU * 14.1 * t + i * 2.9);
    pts.push([lerp(A[0], T[0], s) + amp * w, lerp(A[1], T[1], s), STRING_Z]);
  }
  return pts;
}
/** A snapped string dt seconds after the cut: the loose end at E0 whips up and away. */
export function whipPoints(i, E0, dt) {
  const T = TOPS[i], side = SIDE[i], pts = [];
  const v = 0.8 + 0.45 * hash(i, 41), wob = 0.38 + 0.24 * hash(i, 43);       // no two strings whip alike
  const ex = E0[0] + side * 1.5 * v * dt, ey = E0[1] + 6 * v * dt + 20 * dt * dt;
  const L = Math.max(0.5, T[1] - ey), grow = clamp(dt * 14);
  for (let k = 0; k <= SEG; k++) {
    const u = k / SEG, s = u * u, d = s * L, ph = d * (3.6 + 1.4 * hash(i, 47)) - dt * 20 * v + 0.6 + i * 1.3;
    pts.push([lerp(ex, T[0], s) + side * grow * wob * Math.exp(-d / 1.2) * Math.sin(ph),
      lerp(ey, T[1], s) + grow * 0.14 * Math.exp(-d / 0.8) * Math.cos(ph), STRING_Z]);
  }
  return pts;
}
/** Hum of string i at time t (world units); tt = the time of the figure it holds. */
export function humAt(i, t, tt) {
  let a = 0.003 + 0.024 * decay(t - T_PIN, 0.1) + 0.04 * decay(tt - (52.26 - LAG), 0.09) + 0.04 * strainAt(tt);
  if (i >= 2) a += 0.05 * decay(t - K1 - 0.1, 0.1) * (t >= K1 + 0.1 ? 1 : 0);      // the jolt when the last two catch him
  return a;
}

// ---- the brass pin -------------------------------------------------------------------------------------
/** The head of the pin: a brad like the ones in his own joints, bigger. Drawn about the layer's centre; `sunk` =
 *  how far its centre is below the top of the floor (the part under the floor is not drawn: the mirror supplies it). */
export function makePinHead(stage) {
  const L = new Layer(stage, { w: 0.26, h: 0.26, pxW: 260, pxH: 260, lit: 0, twin: 0 });
  L.paint = (cut = -1) => L.draw((g) => {                    // cut = local y below which nothing is drawn (-1 = all)
    if (cut > -0.13) { g.beginPath(); g.rect(-0.13, cut, 0.26, 0.13 - cut); g.clip(); }
    const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
    disc(HEAD_OUT, PAL.ivory); disc(HEAD_R + 0.008, PAL.ink); disc(HEAD_R + 0.003, PAL.goldDeep); disc(HEAD_R - 0.008, PAL.gold);
    g.strokeStyle = PAL.goldDeep; g.lineWidth = 0.006; g.beginPath(); g.arc(0, 0, HEAD_R * 0.56, 0, TAU); g.stroke();   // the stamped rim of a brad
    g.strokeStyle = PAL.white; g.lineWidth = 0.012; g.lineCap = "round"; g.beginPath(); g.arc(0, 0, HEAD_R * 0.7, 1.75, 2.75); g.stroke();   // highlight
  });
  L.paint();
  return L;
}
