// Pose library and the choreography evaluator.
import { BASE, POSE_KEYS, mirrorPose } from "./rig.js";

const P = (o = {}) => ({ ...BASE, ...o });
const M = (p) => mirrorPose(p);
export const POSES = {};
const def = (name, o, mirrorName) => { POSES[name] = P(o); if (mirrorName) POSES[mirrorName] = M(POSES[name]); };

def("stand", {});
def("still", { lf: 0.02, lhy: -0.4, rhy: -0.4, lhz: 0.02, rhz: 0.02 });
// --- story poses ---
def("proud", { py: 1.0, lf: -0.1, hp: -0.22, lhx: 0.2, lhy: -0.2, lhz: 0.02, rhx: -0.2, rhy: -0.2, rhz: 0.02, lex: 1, ley: 0, lez: -0.5, rex: -1, rey: 0, rez: -0.5, lfx: 0.2, rfx: -0.2 });
def("tall", { py: 1.01, lf: -0.14, hp: -0.3, lhx: 0.42, lhy: -0.2, lhz: -0.05, rhx: -0.42, rhy: -0.2, rhz: -0.05, lfx: 0.22, rfx: -0.22, lex: 1, rex: -1 });
def("reach", { pz: 0.05, lf: 0.14, tw: 0.25, hp: 0.05, rhx: -0.1, rhy: 0.08, rhz: 0.5, lfz: -0.12, rfz: 0.16, py: 0.94 }, "reachL");
def("touch", { pz: 0.08, lf: 0.1, tw: 0.3, rhx: -0.12, rhy: 0.14, rhz: 0.54, lfz: -0.15, rfz: 0.2, py: 0.95, hp: -0.05 }, "touchL");
def("lookDown", { lf: 0.2, hp: 0.5, lhy: -0.38, rhy: -0.38, py: 0.94 });
def("lookHands", { lf: 0.22, hp: 0.55, lhx: 0.14, lhy: -0.08, lhz: 0.3, rhx: -0.14, rhy: -0.08, rhz: 0.3, py: 0.92 });
def("turnAway", { tw: -0.9, pyaw: -0.4, hy: -0.7, hp: 0.25, lf: 0.12, rhx: -0.1, rhy: 0.2, rhz: 0.2, lhx: 0.25, lhy: -0.36 }, "turnAwayL");
def("coverEyes", { lf: 0.15, hp: 0.3, lhx: 0.06, lhy: 0.37, lhz: 0.16, rhx: -0.06, rhy: 0.37, rhz: 0.16, lex: 1, ley: -0.3, lez: 0.2, rex: -1, rey: -0.3, rez: 0.2, py: 0.93 });
def("pray", { lf: 0.14, hp: 0.5, lhx: 0.025, lhy: 0.04, lhz: 0.2, rhx: -0.025, rhy: 0.04, rhz: 0.2, lex: 0.8, ley: -0.7, lez: 0, rex: -0.8, rey: -0.7, rez: 0, py: 0.95, lfx: 0.09, rfx: -0.09 });
def("open", { lf: -0.05, hp: -0.1, lhx: 0.46, lhy: -0.2, lhz: 0.18, rhx: -0.46, rhy: -0.2, rhz: 0.18, py: 0.97, lfx: 0.18, rfx: -0.18 });
def("shrug", { lf: -0.02, hr: 0.2, lhx: 0.4, lhy: -0.05, lhz: 0.2, rhx: -0.4, rhy: -0.05, rhz: 0.2, ley: -0.9, rey: -0.9, py: 0.96, px: 0.04 });
def("kneel", { py: 0.56, pz: -0.05, lf: 0.25, hp: 0.4, lfx: 0.14, lfz: 0.3, rfx: -0.13, rfz: -0.42, rfy: 0.06, lhx: 0.2, lhy: -0.3, lhz: 0.25, rhx: -0.24, rhy: -0.42, rhz: 0.1 }, "kneelL");
def("crouch", { py: 0.45, pz: -0.12, lf: 0.85, hp: 0.3, lfx: 0.17, lfz: 0.1, rfx: -0.17, rfz: 0.1, lhx: 0.24, lhy: -0.42, lhz: 0.3, rhx: -0.24, rhy: -0.42, rhz: 0.3 });
def("fallen", { py: 0.4, pz: -0.25, lf: 0.6, ls: 0.3, hp: 0.5, hr: 0.3, lfx: 0.2, lfz: 0.25, rfx: -0.1, rfz: 0.3, lhx: 0.38, lhy: -0.4, lhz: -0.1, rhx: -0.2, rhy: -0.3, rhz: 0.3 }, "fallenL");
def("stagger", { px: -0.12, py: 0.86, lf: -0.25, ls: -0.3, tw: 0.3, hp: -0.2, hr: -0.3, lfx: 0.2, lfz: 0.1, rfx: -0.34, rfz: -0.2, lhx: 0.5, lhy: 0.15, lhz: 0.1, rhx: -0.48, rhy: -0.02, rhz: -0.15 }, "staggerL");
// --- groove ---
def("rockR", { px: -0.09, proll: -0.12, py: 0.93, tw: 0.25, ls: -0.08, hr: -0.1, rhx: -0.3, rhy: -0.3, rhz: -0.12, lhx: 0.2, lhy: -0.12, lhz: 0.26, lfx: 0.16, rfx: -0.16 }, "rockL");
def("low", { py: 0.8, lf: 0.2, lfx: 0.24, rfx: -0.24, lft: 0.5, rft: -0.5, lhx: 0.22, lhy: -0.12, lhz: 0.3, rhx: -0.22, rhy: -0.12, rhz: 0.3, hp: -0.1 });
def("lowWide", { py: 0.72, lf: 0.25, lfx: 0.36, rfx: -0.36, lft: 0.7, rft: -0.7, lhx: 0.36, lhy: -0.3, lhz: 0.22, rhx: -0.36, rhy: -0.3, rhz: 0.22, hp: -0.15, lex: 1, ley: 0.2, rex: -1, rey: 0.2 });
def("armsUp", { py: 1.0, lf: -0.08, hp: -0.25, lhx: 0.34, lhy: 0.62, lhz: 0.02, rhx: -0.34, rhy: 0.62, rhz: 0.02, lex: 1, rex: -1, lfx: 0.18, rfx: -0.18 });
def("rise", { py: 1.02, lf: -0.12, hp: -0.4, lhx: 0.2, lhy: 0.68, lhz: 0.08, rhx: -0.2, rhy: 0.68, rhz: 0.08, lfy: 0.06, rfy: 0.06, lfx: 0.1, rfx: -0.1 });
def("pointUp", { px: 0.08, proll: 0.14, py: 0.95, ls: -0.1, tw: -0.15, hp: -0.25, hy: -0.2, rhx: -0.42, rhy: 0.6, rhz: 0.05, lhx: 0.2, lhy: -0.22, lhz: 0.03, lex: 1, ley: 0, lez: -0.4, lfx: 0.2, rfx: -0.2 }, "pointUpL");
def("pointFront", { py: 0.9, lf: 0.12, tw: 0.4, rhx: -0.05, rhy: 0.12, rhz: 0.55, lhx: 0.26, lhy: -0.25, lhz: -0.15, lfx: 0.15, lfz: -0.12, rfx: -0.15, rfz: 0.18, hp: 0.05 }, "pointFrontL");
def("pointDown", { py: 0.84, lf: 0.35, tw: 0.3, hp: 0.3, rhx: -0.1, rhy: -0.35, rhz: 0.42, lhx: 0.3, lhy: -0.1, lhz: -0.2, lfx: 0.22, rfx: -0.22 }, "pointDownL");
def("cross", { py: 0.95, lf: -0.12, px: 0.06, proll: 0.1, hr: 0.18, hp: -0.1, lhx: -0.1, lhy: -0.02, lhz: 0.19, rhx: 0.1, rhy: -0.06, rhz: 0.2, ley: -0.8, rey: -0.8, lfx: 0.22, rfx: -0.18 }, "crossL");
def("tee", { py: 0.97, lhx: 0.74, lhy: 0.12, lhz: 0, rhx: -0.74, rhy: 0.12, rhz: 0, lfx: 0.2, rfx: -0.2 });
def("waveR", { py: 0.92, ls: -0.18, px: -0.06, hr: -0.15, lhx: 0.7, lhy: 0.32, lhz: 0, rhx: -0.7, rhy: -0.08, rhz: 0, lfx: 0.22, rfx: -0.22 }, "waveL");
def("dab", { py: 0.9, ls: 0.16, tw: -0.25, hp: 0.4, hy: -0.5, lhx: 0.62, lhy: 0.46, lhz: 0.05, rhx: 0.12, rhy: 0.3, rhz: 0.22, rex: -0.6, rey: 0.5, rez: 0.3, lfx: 0.26, rfx: -0.22 }, "dabL");
def("flex", { py: 0.94, lf: -0.08, lhx: 0.3, lhy: 0.42, lhz: 0.02, rhx: -0.3, rhy: 0.42, rhz: 0.02, lex: 1, ley: 0.3, lez: 0, rex: -1, rey: 0.3, rez: 0, lfx: 0.26, rfx: -0.26, lft: 0.5, rft: -0.5, hp: -0.1 });
def("chestPop", { py: 0.93, pz: 0.03, lf: -0.2, hp: -0.15, lhx: 0.34, lhy: -0.22, lhz: -0.16, rhx: -0.34, rhy: -0.22, rhz: -0.16, lfx: 0.2, rfx: -0.2 });
def("contract", { py: 0.88, lf: 0.32, hp: 0.3, lhx: 0.16, lhy: -0.1, lhz: 0.24, rhx: -0.16, rhy: -0.1, rhz: 0.24, lfx: 0.2, rfx: -0.2 });
def("kneeUp", { py: 0.98, px: 0.05, lf: 0.05, rfx: -0.1, rfy: 0.42, rfz: 0.16, lhx: 0.12, lhy: 0.0, lhz: 0.3, rhx: -0.34, rhy: -0.2, rhz: -0.2, tw: -0.3 }, "kneeUpL");
def("kick", { py: 0.95, px: 0.07, lf: -0.18, rfx: -0.1, rfy: 0.4, rfz: 0.52, lhx: 0.1, lhy: -0.02, lhz: 0.32, rhx: -0.44, rhy: -0.1, rhz: -0.22, tw: -0.35 }, "kickL");
def("runA", { py: 0.9, lf: 0.26, tw: -0.3, rfx: -0.1, rfy: 0.34, rfz: 0.2, lfz: -0.2, lhx: 0.2, lhy: -0.02, lhz: 0.32, rhx: -0.28, rhy: -0.22, rhz: -0.28, ley: -0.2, hp: -0.1 }, "runB");
def("stepR", { px: -0.16, py: 0.9, proll: -0.1, ls: -0.12, lfx: 0.1, rfx: -0.4, lhx: 0.34, lhy: -0.18, lhz: 0.1, rhx: -0.4, rhy: -0.1, rhz: 0.14, hr: -0.12 }, "stepL");
def("slideR", { px: -0.3, py: 0.82, proll: -0.16, ls: 0.14, lfx: 0.3, rfx: -0.52, rft: -0.6, lhx: 0.6, lhy: 0.05, lhz: 0.05, rhx: -0.3, rhy: -0.3, rhz: 0.14, hy: -0.5 }, "slideL");
def("lean", { px: 0.1, py: 0.9, ls: 0.3, proll: 0.2, hr: -0.2, lhx: 0.5, lhy: -0.3, lhz: 0.0, rhx: -0.5, rhy: 0.2, rhz: 0.0, lfx: 0.3, rfx: -0.2 }, "leanL");
def("lock", { py: 0.9, lf: 0.1, lhx: 0.3, lhy: 0.05, lhz: 0.28, rhx: -0.3, rhy: 0.05, rhz: 0.28, lex: 1, ley: 0.4, rex: -1, rey: 0.4, lfx: 0.24, rfx: -0.24, hp: 0.1 });
def("frameFace", { py: 0.94, lf: 0.03, lhx: 0.16, lhy: 0.46, lhz: 0.2, rhx: -0.16, rhy: 0.2, rhz: 0.2, lex: 1, ley: 0.4, rex: -1, rey: -0.2, lfx: 0.2, rfx: -0.2, hr: 0.12 }, "frameFaceL");
def("heart", { py: 0.95, lf: 0.05, lhx: 0.05, lhy: 0.06, lhz: 0.3, rhx: -0.05, rhy: 0.06, rhz: 0.3, lex: 1, ley: 0.1, rex: -1, rey: 0.1, hp: 0.1 });
def("throwR", { py: 0.9, lf: 0.2, tw: 0.5, px: -0.05, rhx: -0.2, rhy: 0.3, rhz: 0.55, lhx: 0.3, lhy: -0.2, lhz: -0.25, lfz: -0.15, rfz: 0.2, hp: -0.05 }, "throwL");
def("windR", { py: 0.88, lf: -0.05, tw: -0.5, rhx: -0.4, rhy: 0.3, rhz: -0.25, lhx: 0.2, lhy: 0.0, lhz: 0.3, lfz: 0.15, rfz: -0.12 }, "windL");
def("palmOut", { py: 0.96, lf: 0.02, rhx: -0.2, rhy: 0.16, rhz: 0.5, lhx: 0.27, lhy: -0.36, lhz: 0.04, hp: 0.0 }, "palmOutL");
def("bow", { py: 0.9, lf: 0.7, hp: 0.3, lhx: 0.5, lhy: -0.1, lhz: -0.1, rhx: -0.5, rhy: -0.1, rhz: -0.1, lfx: 0.12, rfx: -0.12 });
def("hipsR", { px: -0.12, proll: -0.2, py: 0.93, ls: 0.12, lhx: 0.22, lhy: -0.2, lhz: 0.02, rhx: -0.22, rhy: -0.2, rhz: 0.02, lex: 1, ley: 0, rex: -1, rey: 0, lfx: 0.2, rfx: -0.2, hr: 0.1 }, "hipsL");
def("cageGrip", { py: 0.94, lf: 0.1, lhx: 0.3, lhy: 0.2, lhz: 0.42, rhx: -0.3, rhy: 0.2, rhz: 0.42, hp: -0.1, lfx: 0.18, rfx: -0.18 });
def("scarL", { py: 0.94, lf: 0.12, hp: 0.4, hy: 0.4, rhx: 0.12, rhy: 0.02, rhz: 0.2, lhx: 0.34, lhy: -0.25, lhz: 0.12, tw: 0.1 }, "scarR");

const E = {
  io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  out: (u) => 1 - Math.pow(1 - u, 3),
  hit: (u) => { const s = u * u * (3 - 2 * u); return 1 - Math.pow(1 - s, 2.2); },
  lin: (u) => u,
  in: (u) => u * u,
};

// keys: [[beat, poseName | poseObject, dur (beats, default 0.5), {ease, ry, rx, rz, ...overrides}], ...]
// The pose is reached exactly at `beat`; the move starts `dur` beats earlier.
export function compile(keys) {
  const out = [];
  for (const k of keys) {
    const base = typeof k[1] === "string" ? POSES[k[1]] : k[1];
    if (!base) throw new Error("unknown pose " + k[1]);
    const opt = k[3] || {};
    const { ease, ...over } = opt;
    const prev = out.length ? out[out.length - 1].pose : null;
    // root placement persists from key to key unless overridden
    const pose = { ...base, ...(prev ? { rx: prev.rx, rz: prev.rz, ry: prev.ry } : {}), ...over };
    let dur = k[2] == null ? 0.5 : k[2];
    if (out.length) dur = Math.max(0, Math.min(dur, k[0] - out[out.length - 1].b)); // moves never overlap
    out.push({ b: k[0], dur, pose, ease: E[ease || "hit"] });
  }
  return out;
}

const tmp = {};
export function evalChoreo(keys, b, out) {
  let i = 0;
  // last key whose transition has begun
  let lo = 0, hi = keys.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (keys[mid].b - keys[mid].dur <= b) lo = mid; else hi = mid - 1; }
  i = lo;
  const k = keys[i];
  const prev = i > 0 ? keys[i - 1].pose : k.pose;
  let u = k.dur > 0 ? (b - (k.b - k.dur)) / k.dur : 1;
  if (u >= 1) {
    // settled: small damped overshoot along the last move
    const tau = (b - k.b);
    const w = k.dur > 0 ? 0.07 * Math.exp(-tau * 5.0) * Math.cos(tau * 9.0) : 0;
    for (const key of POSE_KEYS) out[key] = k.pose[key] + (k.pose[key] - prev[key]) * w * (key === "ry" || key === "rx" || key === "rz" ? 0 : 1);
  } else {
    u = Math.max(0, u);
    const e = k.ease(u);
    for (const key of POSE_KEYS) out[key] = prev[key] + (k.pose[key] - prev[key]) * e;
    // lift a foot that travels
    for (const s of ["l", "r"]) {
      const d = Math.hypot(k.pose[s + "fx"] - prev[s + "fx"], k.pose[s + "fz"] - prev[s + "fz"]);
      if (d > 0.06) out[s + "fy"] += Math.sin(Math.PI * u) * Math.min(0.12, d * 0.45);
    }
    // hands swing on an arc rather than a straight line
    for (const s of ["l", "r"]) {
      const d = Math.hypot(k.pose[s + "hx"] - prev[s + "hx"], k.pose[s + "hy"] - prev[s + "hy"], k.pose[s + "hz"] - prev[s + "hz"]);
      out[s + "hz"] += Math.sin(Math.PI * e) * d * 0.16;
    }
  }
  return out;
}

// Groove: a bounce that lands on every beat, carried through spine and head.
export function groove(p, b, amt = 1, phase = 0) {
  const ph = ((b + phase) % 1 + 1) % 1;
  const dip = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * ph), 1.6); // 1 on the beat
  const half = Math.pow(0.5 + 0.5 * Math.cos(4 * Math.PI * ph), 2) * 0.3;
  const d = (dip + half) * amt;
  p.py -= 0.045 * d * Math.min(1, (p.py - 0.5) * 4);
  p.lf += 0.05 * d;
  p.hp += 0.07 * d;
  p.lhy -= 0.012 * d; p.rhy -= 0.012 * d;
  const sway = Math.sin(Math.PI * (b + phase)) * amt;
  p.px += 0.012 * sway; p.hr += 0.03 * sway;
  return p;
}
