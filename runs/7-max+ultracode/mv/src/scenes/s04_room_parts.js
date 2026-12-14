// Parts of s04_room: the choreography of the Jack and of Mama (the Queen of Mirrors), the hat-tick clock,
// and marionette strings that can vibrate and go slack. Everything is a pure function of t.
import * as THREE from "three";
import { at } from "../core/time.js";
import { clamp, span, lerp, TAU } from "../core/util.js";
import { dance, combine, withPose, fullPose, groove, lipsync, blink, POSES } from "../core/choreo.js";
import { solve, figurePoint } from "../core/rig.js";
import { PAL, solidMaterial, solidMesh, ONLY_WARM, ONLY_TWIN } from "../core/paper.js";

export const T0 = at(4), T1 = at(8);
/** The last hat of the verse: the last card lands, and from here nothing moves. */
export const STILL = 23.8;

// ---- the hat clock: one tick every sixteenth from 12.8 to 23.8 (56 ticks = the 56 cards of the deal) ----------
/** Index (0..55) of the last tick at or before t. */
export const tickIndex = (t) => clamp(Math.floor((t - T0) / 0.2 + 1e-6), 0, 55);
/** Seconds since the last tick (keeps growing through the silence after 23.8). */
export const tickAge = (t) => t - (T0 + 0.2 * tickIndex(t));
/** Impulse on every tick: 1 on the tick, halving every `hl` seconds. */
export const tk = (t, hl = 0.045) => (t < T0 ? 0 : Math.pow(0.5, tickAge(t) / hl));

// ---- pose sequencing: a running pose that is patched tick by tick -------------------------------------------
function chain(t, start) {
  let cur = fullPose(typeof start === "string" ? POSES[start] : start);
  const keys = [{ t, pose: cur }];
  const api = {
    /** a whole new shape (the strings yank him) */
    hit(t, pose, dur = 0.11, ease) { cur = fullPose(typeof pose === "string" ? POSES[pose] : pose); keys.push({ t, pose: cur, in: dur, ease }); return api; },
    /** one isolated move: only the given fields change */
    tick(t, patch, dur = 0.075, ease) { cur = withPose(cur, patch); keys.push({ t, pose: cur, in: dur, ease }); return api; },
    keys,
  };
  return api;
}

const MAR = [42, 88, -115];          // marionette arm: elbow low, wrist held at shoulder height by its string, hand drooping

/** The puppet abandoned by its strings: one wrist still held up, the other arm fallen, head down, knees buckled. */
export const LIMP = fullPose({
  x: 0.06, y: -0.34, pelvis: -6, spine: 11, head: -38, face: 1,
  aL: [84, 78, -150], aR: [5, 8, 4], hL: "open", hR: "open",
  fL: [-0.22, 0, 22], fR: [0.16, 0, 0], kL: -1, kR: 1,          // both knees give way to the same side: the legs fold, they do not cross
});

const STEP_L = { x: -0.32, fL: [-0.52, 0, 0], fR: [-0.1, 0, 30], y: -0.07, pelvis: 6, spine: -8, kL: 1, kR: 1, face: -1 };
const STEP_R = { x: 0.32, fL: [0.1, 0, 30], fR: [0.52, 0, 0], y: -0.07, pelvis: -6, spine: 8, kL: 1, kR: 1, face: 1 };

/** The snares of the quiet verse: on each one the strings yank him. */
export const YANKS = [13.6, 15.2, 16.8, 18.4, 20.0, 21.6, 23.2];
/** 0..1: how far a yank has him off the floor at time tt. He is jerked up INTO the snare (the peak is on the hit)
 *  and falls back in a little more than a sixteenth: for a moment he and his reflection part at the feet. */
export function yankLift(tt) {
  for (const s of YANKS) {
    const dt = tt - s;
    if (dt >= -0.1 && dt < 0) { const u = 1 + dt / 0.1; return u * u * u; }
    if (dt >= 0 && dt < 0.15) { const u = dt / 0.15; return 1 - u * u; }
  }
  return 0;
}

/** Height above the floor at which he hangs at the top of the scene: the strings let him down onto the mirror
 *  in the first two ticks, and he and his reflection meet at the feet (the shadow touches down half a beat later). */
export function lowering(tt) {
  const u = clamp((tt - T0) / 0.4);
  return 0.24 * (1 - u * u * (3 - 2 * u));
}

/** The Jack's dance for bars 4-7. One small move per hat tick; the strings yank a big shape on every snare. */
export function jackDance() {
  // he starts hanging clear of the floor, toes dangling (see lowering()), and is let down onto the mirror
  const c = chain(T0, combine("stand", "hang", { fL: [-0.13, 0, 38], fR: [0.13, 0, 38], kL: 1, kR: 1, y: 0.08 }));
  // ---- bar 4 "Xxxxxxx xxxx xx xxxxxx xx x xxxx xxxx xx xxxx": switched on, then footwork with the late twin
  // The duet: a side step on every eighth. The twin is half a beat late, so whenever he steps left his shadow
  // steps right: the two come apart at the feet and cross under the floor line.
  c.tick(13.0, { head: 2 })                                                          // the head comes up
    .tick(13.2, { fL: [-0.19, 0, 0], y: 0.02 })                                      // touch-down: left heel
    .tick(13.4, { fR: [0.19, 0, 0], y: -0.03 })                                      // right heel
    .hit(13.6, combine("plie", "jackHalf"), 0.12)                                    // SNARE: yank
    .tick(13.8, STEP_L, 0.1)                                                         // step left (the shadow is still being yanked)
    .tick(14.0, { aR: [90, -90, 0], hR: "flat" })                                    // a forearm clicks down
    .tick(14.2, STEP_R, 0.1)                                                         // step right - the shadow steps left
    .tick(14.4, { aL: [90, -90, 0], hL: "flat" })
    .tick(14.6, STEP_L, 0.1)                                                         // step left - the shadow steps right
    .tick(14.8, { x: 0, fL: [-0.5, 0, 0], fR: [0.5, 0, 0], y: -0.2, kL: -1, kR: -1, pelvis: 0, spine: 0, face: 1 }, 0.1)   // home, knees in
    .tick(15.0, { y: 0.09, fL: [-0.12, 0, 36], fR: [0.12, 0, 36], kL: 1, kR: 1, aL: [10, -24, 0], aR: [10, -24, 0], hL: "open", hR: "open" }, 0.09)
    .hit(15.2, combine("jackOpen", { head: 8 }), 0.11)                               // SNARE: yank ("gold")
    .tick(15.4, { aL: [90, -90, 0], hL: "flat" })                                    // the left arm folds away in two clicks
    .tick(15.6, { aL: [58, -122, 0], hL: "fist" })
    .tick(15.8, { aR: [90, -90, 0], hR: "point", head: -3 })                         // "count": the counter arm
    // ---- bar 5 "Xxxxx xxxxx xx xx xxxxxxx xxxx xxx xxxxxxx X xxxx": the right forearm is a ratchet
    .tick(16.0, { aL: [58, -122, 0], hL: "fist", fL: [-0.22, 0, 0], fR: [0.22, 0, 0], y: 0, aR: [90, -60, 0] }, 0.09)
    .tick(16.2, { aR: [90, -30, 0] })
    .tick(16.4, { aR: [90, 0, 0] })
    .tick(16.6, { aR: [90, 30, 0] })
    .hit(16.8, combine("jackOpen", { head: 10, hR: "point" }), 0.11)                 // SNARE: yank, the count is lost
    .tick(17.0, { aL: [58, -122, 0], hL: "fist", fL: [-0.22, 0, 0], fR: [0.22, 0, 0], y: 0, aR: [90, -90, 0], head: -3 }, 0.1)
    .tick(17.2, { aR: [90, -60, 0] })
    .tick(17.4, { aR: [90, -30, 0] })
    .tick(17.6, { aR: [90, 0, 0] })
    .tick(17.8, { aR: [90, 30, 0] })
    .tick(18.0, { aR: [12, 8, 0], hR: "open", head: -12 }, 0.09)                     // "told": the count goes out, the arm falls
    .tick(18.2, { face: -1, head: 2 })                                               // he hears her coming
    // ---- bar 6 "Xxxx xxxx, xxx, xxx'x xxxx xxxx xxxx xxx xxxxxxxx"
    .hit(18.4, combine("stepR", { aL: [75, 70, -100], aR: [100, 50, -100], face: -1, head: 6 }), 0.12)   // SNARE: pulled a step back
    .tick(18.6, { aR: MAR })
    .tick(18.8, { aL: MAR })
    .tick(19.0, { x: 0, fL: [-0.17, 0, 0], fR: [0.17, 0, 0], y: -0.03, pelvis: 0, spine: -4 }, 0.09)
    .tick(19.2, { x: 0.05, y: -0.02, fL: [-0.1, 0, 0], fR: [0.16, 0, 0], shrugL: 0.055, shrugR: 0.055, head: -12, spine: -9 }, 0.08)     // she lands next to him: he flinches
    .tick(19.4, { aL: [12, -35, 0] })
    .tick(19.6, { aR: [12, -35, 0], shrugL: 0.025, shrugR: 0.025 })
    .tick(19.8, { aR: [30, -150, 10], hR: "point", head: -4 })                       // "boy": who, me?
    .hit(20.0, combine("jackClosed", "toes", { head: 9, face: -1, hL: "flat", hR: "flat" }), 0.09)   // SNARE "don't": yanked to attention
    .tick(20.2, { fL: [-0.1, 0, 0], fR: [0.1, 0, 0], y: 0 })
    .tick(20.4, { head: -14 })
    .tick(20.6, { aR: [20, -138, 25], hR: "flat" })                                  // "soul": hand on his heart
    .tick(20.8, { aL: [38, 30, -70], hL: "open" })                                   // the applause tugs his strings
    .tick(21.0, { aR: [45, 40, -85], hR: "open" })
    .tick(21.2, { aL: [70, 62, -110], head: 0 })
    .tick(21.4, { aR: [80, 70, -110], y: -0.16, fL: [-0.3, 0, 0], fR: [0.3, 0, 0], face: 1 }, 0.09)
    .hit(21.6, combine("jackOpen", { head: 12 }), 0.11)                              // SNARE: he dances for them
    .hit(21.8, combine("kneesIn", "goal", { fL: [-0.5, 0, 0], fR: [0.5, 0, 0], y: -0.2 }), 0.09)
    .hit(22.0, combine("jackOpen", { head: 12 }), 0.09)
    .hit(22.2, combine("tall"), 0.1)
    // ---- bar 7 "Xxx xxx xxxxxxx xxxxxx xxx xxxx x xxxxxxx xxxx": the applause is gone
    .tick(22.6, { face: -1 }, 0.08)                                                  // where did it go?
    .tick(22.8, { face: 1 }, 0.08)
    .tick(23.0, { fL: [-0.1, 0, 0], fR: [0.1, 0, 0], y: 0, stretch: 1, aL: [150, -30, -30], aR: [150, -30, -30], head: 0 }, 0.09)
    .hit(23.2, { aL: [160, 0, 0], aR: [160, 0, 0], fL: [-0.5, 0, 0], fR: [0.5, 0, 0], y: -0.06, head: 14 }, 0.1)   // SNARE: the last yank
    .tick(23.4, { head: -6 })
    .tick(23.6, { aR: [150, -52, -70] })                                             // one string loosens
    .hit(STILL, LIMP, 0.15, "drop");                                                        // the last hat: they let go
  return dance(c.keys);
}

/** How much of the groove (bounce, nod) is alive at time tt. */
function grooveAmount(tt) {
  if (tt >= STILL) return 0;
  if (tt >= 22.4) return 0.35;
  if (tt >= 20.0 && tt < 20.8) return 0.2;
  return 1;
}
/** The Jack's complete performance pose at time tt (dance + groove + voice). */
export function jackPose(d, tt, seed = 0) {
  const a = grooveAmount(tt);
  const p = groove(d.at(tt), tt, { bounce: 0.03, rate: 2, nod: 2.5, breathe: 0.006, amount: a });
  p.mouth = Math.max(p.mouth, lipsync(tt));
  p.blink = tt >= STILL ? 0.75 : Math.max(p.blink, blink(tt, seed));          // limp: the lids are almost shut
  const up = yankLift(tt), low = lowering(tt);                                 // a yank has him off the floor, toes hanging
  if (up > 0 || low > 0) {
    const h = 0.085 * up + low;
    p.y += h;
    p.fL = [p.fL[0], p.fL[1] + h, p.fL[2] + 22 * up]; p.fR = [p.fR[0], p.fR[1] + h, p.fR[2] + 22 * up];
  }
  if (tt >= STILL) {                                                           // the dropped arm and the head swing once, then nothing
    const s = Math.sin(TAU * 2.4 * (tt - STILL)) * Math.pow(0.5, (tt - STILL) / 0.085);
    p.aR = [p.aR[0] + 13 * s, p.aR[1] + 9 * s, p.aR[2] + 14 * s];
    p.head -= 3 * s;
  }
  return p;
}

// ---- Mama: the upper figure of the Queen of Mirrors card (only waist-up matters) ---------------------------
export const QUEEN = { aL: [25, 35, 0], aR: [62, 108, -20], hL: "open", hR: "open", head: -3 };   // = the printed card (cards.js)
export function mamaDance() {
  const c = chain(18.4, QUEEN);
  c.hit(19.2, { aL: [58, -122, 0], hL: "fist", aR: [50, 125, 0], hR: "point", head: -10 }, 0.25)   // a fist on her hip, a finger up
    .tick(19.4, { aR: [50, 152, 0], head: -6 })
    .tick(19.6, { aR: [50, 125, 0], head: -11 })
    .tick(19.8, { aR: [50, 152, 0], head: -6 })
    .hit(20.0, { aL: [58, -122, 0], hL: "fist", aR: [60, 120, 0], hR: "flat", head: 3 }, 0.08)      // "don't": STOP, a flat palm
    .tick(21.6, { face: -1, aR: [25, 35, 0], hR: "open", head: -9 }, 0.12);                        // he dances anyway: she looks away
  return dance(c.keys);
}
export function mamaPose(d, tt) {
  const p = d.at(tt);
  p.mouth = lipsync(tt) * span(tt, 19.7, 19.76) * (1 - span(tt, 20.8, 20.9));      // she mouths "xxx, xxx'x xxxx xxxx xxxx"
  return p;
}

// ---- strings ---------------------------------------------------------------------------------------------
const _cyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
_cyl.translate(0, 0.5, 0);
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
const NS = 12;
/**
 * Marionette strings made of short rods, so that they can shiver when they are yanked and hang in a curve
 * when they are slack. `only` = ONLY_WARM or ONLY_TWIN: which of the two figures the set belongs to.
 *   S.set(i, joint, top, { slack 0..1, side -1|1, wob (units), phase }, visible)
 */
export class PuppetStrings {
  constructor(stage, count, only, { radius = 0.006, gain = 1.5 } = {}) {
    this.group = new THREE.Group(); this.radius = radius;
    this.material = solidMaterial(stage, { color: PAL.gold, gain });
    this.items = [];
    for (let i = 0; i < count * (NS + 1); i++) { const m = solidMesh(_cyl, this.material); m.layers.set(only); this.group.add(m); this.items.push(m); }
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._m = new THREE.Vector3(); this._c1 = new THREE.Vector3(); this._c2 = new THREE.Vector3(); this._dir = new THREE.Vector3();
  }
  _rod(m, a, b) {
    _d.copy(b).sub(a);
    const len = _d.length();
    m.visible = true;
    m.position.copy(a);
    m.scale.set(this.radius, Math.max(1e-4, len), this.radius);
    m.quaternion.setFromUnitVectors(_up, _d.normalize());
  }
  set(i, p, top, { slack = 0, side = 1, wob = 0, phase = 0 } = {}, visible = true) {
    const base = i * (NS + 1);
    if (!visible) { for (let k = 0; k <= NS; k++) this.items[base + k].visible = false; return; }
    const dir = this._dir.copy(top).sub(p), len = dir.length(); dir.multiplyScalar(1 / len);
    const L = Math.min(len * 0.6, 3.4);
    const m = this._m.copy(p).addScaledVector(dir, L);
    // lower section: a cubic Bezier from the joint to m; slack makes it leave the joint downward and bow outward
    const c1 = this._c1.copy(p); c1.x += side * 0.5 * slack; c1.y -= 0.62 * slack;
    const c2 = this._c2.copy(m).addScaledVector(dir, -L * 0.5); c2.x += side * 0.34 * slack;
    const a = this._a.copy(p), b = this._b;
    for (let k = 1; k <= NS; k++) {
      const v = k / NS, w = 1 - v;
      b.set(0, 0, 0).addScaledVector(p, w * w * w).addScaledVector(c1, 3 * w * w * v).addScaledVector(c2, 3 * w * v * v).addScaledVector(m, v * v * v);
      if (wob) b.x += wob * Math.sin(Math.PI * v) * Math.sin(v * 7.5 + phase);
      this._rod(this.items[base + k - 1], a, b);
      a.copy(b);
    }
    this._rod(this.items[base + NS], a, top);
  }
}
export { ONLY_WARM, ONLY_TWIN };

/** Position of joint `name` of a pose in the space of the puppet's group (the figure's floor point is the origin). */
export function jointOf(pose, name, target = new THREE.Vector3()) {
  const J = solve(pose), pt = figurePoint(pose, J[name]);
  return target.set(pt[0], pt[1], 0);
}
export { lerp, TAU };
