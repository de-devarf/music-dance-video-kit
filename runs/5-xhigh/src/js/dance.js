// Turning a list of keyed poses into continuous, music-locked movement.
// A key says: "be in this pose AT time t" (dancers hit the pose on the count, they do not start it there).
import { blendPose, makePose } from "./rig.js";
import { pose as getPose } from "./poses.js";
import { clamp, smooth, smoother, ring, fbm1, lerp } from "./util.js";
import { beatPos } from "./music.js";

const EASES = {
  groove: (x) => smooth(x ** 1.25),
  flow: smoother,
  hit: (x) => x ** 1.9,
  out: (x) => 1 - (1 - x) ** 3,
  lin: (x) => x,
  in: (x) => x * x * x,
};

export class Track {
  // keys: [{ t, pose, mod?, dur?, ease?, bounce?, nod?, at?, face?, lift?, slide?, rebound? }]
  // "at" [x, z] and "face" (yaw) place the dancer on the floor and carry forward until changed.
  constructor(keys, { bounce = 0, nod = 0, idle = 1, lag = 1, sway = 0 } = {}) {
    this.opts = { idle, lag, sway };
    const ks = keys.slice().sort((a, b) => a.t - b.t);
    let at = [0, 0], face = 0, bnc = bounce, nd = nod;
    this.keys = ks.map((k, i) => {
      if (k.at) at = k.at;
      if (k.face !== undefined) face = k.face;
      if (k.bounce !== undefined) bnc = k.bounce;
      if (k.nod !== undefined) nd = k.nod;
      const p = makePose(getPose(k.pose), k.mod);
      p.root = [p.root[0] + at[0], p.root[1], p.root[2] + at[1]];
      p.yaw += face;
      const prev = ks[i - 1];
      const gap = prev ? k.t - prev.t : 1;
      const ease = k.ease || "groove";
      const dur = k.dur !== undefined ? Math.min(k.dur, gap) : clamp(gap * 0.78, 0.08, ease === "hit" ? 0.3 : 0.5);
      return { t: k.t, p, dur, ease, bounce: bnc, nod: nd, lift: k.lift, slide: !!k.slide,
        rebound: k.rebound !== undefined ? k.rebound : (ease === "hit" ? 0.07 : 0.025) };
    });
  }

  // Pose at time t without lag or groove layers.
  raw(t, out = {}) {
    const K = this.keys;
    if (t <= K[0].t) { out.pose = blendPose(K[0].p, K[0].p, 0); out.bounce = K[0].bounce; out.nod = K[0].nod; return out; }
    let i = K.length - 1;
    if (t < K[i].t) { let lo = 0, hi = i; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (K[m].t <= t) lo = m; else hi = m; } i = hi; }
    else {
      // After the last key: hold with its rebound.
      const k = K[i], prev = K[i - 1] || k;
      out.pose = blendPose(prev.p, k.p, 1 + k.rebound * ring(t - k.t, 16, 7));
      out.bounce = k.bounce; out.nod = k.nod; return out;
    }
    const k = K[i], prev = K[i - 1];
    const start = k.t - k.dur;
    if (t < start) {
      // Holding the previous pose (with the tail of its rebound).
      const pp = K[i - 2] || prev;
      out.pose = blendPose(pp.p, prev.p, 1 + prev.rebound * ring(t - prev.t, 16, 7));
      out.bounce = prev.bounce; out.nod = prev.nod;
      return out;
    }
    const x = (t - start) / k.dur;
    const u = EASES[k.ease](x);
    const p = blendPose(prev.p, k.p, u);
    // Feet that travel along the floor get a step arc, unless the key says they slide.
    if (!k.slide) {
      for (const f of ["lFoot", "rFoot"]) {
        const a = prev.p[f], b = k.p[f];
        const d = Math.hypot(b[0] - a[0], b[2] - a[2]);
        const lift = k.lift !== undefined ? k.lift : clamp(d * 0.4, 0, 0.13);
        if (d > 0.07 && a[1] < 0.03 && b[1] < 0.03) {
          const arc = Math.sin(Math.PI * clamp(x, 0, 1));
          p[f][1] += lift * arc; p[f][4] += 0.35 * arc * (lift / 0.13);
        }
      }
    }
    out.pose = p;
    out.bounce = lerp(prev.bounce, k.bounce, smooth(x)); out.nod = lerp(prev.nod, k.nod, smooth(x));
    return out;
  }

  // Full sample: body parts lag one another a little (overlap), then the groove layers are added.
  at(t) {
    const L = this.opts.lag;
    const a = this.raw(t), b = this.raw(t - 0.03 * L), c = this.raw(t - 0.06 * L), d = this.raw(t - 0.1 * L);
    const p = a.pose;
    p.spine = b.pose.spine;
    p.head = c.pose.head;
    const ua = b.pose, fa = d.pose;
    p.lArm = [ua.lArm[0], ua.lArm[1], ua.lArm[2], fa.lArm[3], fa.lArm[4], fa.lArm[5]];
    p.rArm = [ua.rArm[0], ua.rArm[1], ua.rArm[2], fa.rArm[3], fa.rArm[4], fa.rArm[5]];
    addGroove(p, t, a.bounce, a.nod, this.opts.idle, this.opts.sway * (a.bounce > 0 ? 1 : 0));
    return p;
  }
}

// Bounce: lowest on the beat, a smaller dip on the "and".
export function bounceCurve(t) {
  const ph = beatPos(t);
  const f = ph - Math.floor(ph);
  const main = (0.5 + 0.5 * Math.cos(f * Math.PI * 2)) ** 2.2;
  const and = (0.5 + 0.5 * Math.cos((f - 0.5) * Math.PI * 2)) ** 3.0;
  return main + and * 0.38;
}

export function addGroove(p, t, bounce, nod, idle = 1, sway = 0) {
  if (sway) {
    // Weight rocks side to side, one way per beat; the head counters it.
    const s = Math.sin(Math.PI * beatPos(t)) * sway;
    p.hip[0] += s * 0.5; p.spine[2] -= s * 1.1; p.head[2] += s * 0.8; p.hipRot[2] += s * 0.5;
  }
  if (bounce) {
    const b = bounceCurve(t);
    p.hip[1] -= bounce * b;
    p.hip[2] -= bounce * 0.25 * b;
    p.spine[0] += bounce * 1.6 * bounceCurve(t - 0.04);
  }
  if (nod) p.head[0] += nod * bounceCurve(t - 0.09);
  if (idle) {
    // Breath and tiny drift so held poses stay alive.
    const br = Math.sin(t * 1.9) * 0.012 * idle;
    p.spine[0] += br; p.head[0] -= br * 0.6;
    p.spine[1] += fbm1(t * 0.31, 3) * 0.02 * idle;
    p.spine[2] += fbm1(t * 0.27, 5) * 0.012 * idle;
    p.head[1] += fbm1(t * 0.4, 7) * 0.03 * idle;
    p.hip[0] += fbm1(t * 0.23, 11) * 0.006 * idle;
  }
  return p;
}

// Small builder: k(t, pose, extra) and helpers to repeat patterns on a beat grid.
export const k = (t, pose, extra = {}) => ({ t, pose, ...extra });
