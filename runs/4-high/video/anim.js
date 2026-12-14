// Timing helpers, easing, pose tracks (key poses that land on the beat) and the groove layer.
import { DATA } from "./data.js";
import * as THREE from "three";
import { P, lerpPose, solve } from "./rig.js";

export const BEAT = 0.8, BAR = 3.2, END = DATA.END;
export const barT = (bar, off = 0) => bar * BAR + off;          // bars count from 0 at the first sound
export const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const ss = (a, b, x) => smooth((x - a) / (b - a));
export const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const easeIn = (u) => Math.pow(clamp(u), 3);
export const easeInOut = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutBack = (u) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
export const easeOutExpo = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(u)));
// a movement that accelerates and stops dead on the beat
export const hit = (u) => { u = clamp(u); return u * u * (2.2 - 1.2 * u); };
const EASES = { hit, smooth, easeOut, easeIn, easeInOut, easeOutBack, linear: (u) => clamp(u) };

// envelope of a one-shot event: 1 at the event, decaying after
export const decay = (t, t0, tau) => (t < t0 ? 0 : Math.exp(-(t - t0) / tau));
// sum of decays for a list of [time, strength] events (drum hits)
export function pulses(list, t, tau, minStrength = 0) {
  let v = 0;
  for (let i = 0; i < list.length; i++) {
    const t0 = list[i][0];
    if (t0 > t) break;
    if (t - t0 > tau * 6 || list[i][1] < minStrength) continue;
    v += list[i][1] * Math.exp(-(t - t0) / tau);
  }
  return v;
}
export function lastEvent(list, t) {            // index of the last event at or before t, or -1
  let lo = 0, hi = list.length - 1, r = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (list[m][0] <= t) { r = m; lo = m + 1; } else hi = m - 1; }
  return r;
}
export function countBefore(list, t) { return lastEvent(list, t) + 1; }
export function envAt(name, t) {
  const a = DATA.env[name];
  const x = clamp(t, 0, END - 0.011) * 100, i = Math.floor(x), f = x - i;
  return a[i] + ((a[i + 1] ?? a[i]) - a[i]) * f;
}
// deterministic random
export function rng(seed) { let s = (seed * 2654435761) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- pose tracks ----------
// A track is a sorted list of keys { t, p, d, e, arc, rb }: pose p is reached at time t, moving during
// the d seconds before it with ease e. arc lifts a foot that travels; rb is the rebound after arriving.
export class Track {
  constructor() { this.keys = []; this.spins = []; }
  // turn the whole body by deg between t0 and t1 (the turn stays afterwards)
  spin(t0, t1, deg) { this.spins.push({ t0, t1, deg }); return this; }
  yawAt(t) { let y = 0; for (const s of this.spins) y += s.deg * smooth((t - s.t0) / (s.t1 - s.t0)); return y; }
  add(t, pose, opt = {}) {
    this.keys.push({ t, p: pose, d: opt.d ?? 0.2, e: EASES[opt.e ?? "hit"], arc: opt.arc ?? 0.07, rb: opt.rb ?? 0.05 });
    return this;
  }
  done() {
    this.keys.sort((a, b) => a.t - b.t);
    // Where each key pose really puts its elbows (in the chest frame). While moving between two keys the
    // elbow hint is blended between these, so an elbow never flips when a hand passes its hint direction.
    const qi = new THREE.Quaternion(), v = new THREE.Vector3();
    for (const k of this.keys) {
      const sk = solve(k.p);
      qi.copy(sk.chestQ).invert();
      v.subVectors(sk.elL, sk.shL).applyQuaternion(qi); k.el = [v.x, v.y, v.z];
      v.subVectors(sk.elR, sk.shR).applyQuaternion(qi); k.er = [-v.x, v.y, v.z];
    }
    return this;
  }
  at(t) {
    const pose = this.poseAt(t);
    if (!this.spins.length) return pose;
    const yaw = this.yawAt(t);
    if (yaw === 0) return pose;
    const q = lerpPose(pose, pose, 0);
    q.root[2] += yaw;
    return q;
  }
  poseAt(t) {
    const k = this.keys;
    if (!k.length) return P();
    if (t <= k[0].t) return k[0].p;
    let i = 0, lo = 0, hi = k.length - 1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (k[m].t <= t) { i = m; lo = m + 1; } else hi = m - 1; }
    const A = k[i], B = k[i + 1];
    let pose = A.p;
    if (B) {
      const d = Math.min(B.d, B.t - A.t);
      const ul = (t - (B.t - d)) / d;
      if (ul > 0) {
        const u = B.e(ul);
        pose = lerpPose(A.p, B.p, u);
        if (A.el && B.el) {
          pose.le = A.el.map((x, i) => x + (B.el[i] - x) * u);
          pose.re = A.er.map((x, i) => x + (B.er[i] - x) * u);
        }
        const lift = Math.sin(Math.PI * clamp(ul)) * B.arc;
        for (const f of ["lf", "rf"]) {
          const dx = B.p[f][0] - A.p[f][0], dz = B.p[f][1] - A.p[f][1];
          if (dx * dx + dz * dz > 0.0009) pose[f][2] += lift;
        }
      }
    }
    // rebound after arriving at A (not for feet or the root)
    if (i > 0 && A.rb > 0) {
      const s = 0.22, u2 = (t - A.t) / s;
      if (u2 >= 0 && u2 < 1) {
        const prev = k[i - 1].p, amp = A.rb * Math.sin(Math.PI * u2) * (1 - u2) * 2.2;
        if (pose === A.p) pose = lerpPose(A.p, A.p, 0);
        for (const key of ["hip", "hipRot", "chest", "head", "lh", "rh"]) {
          for (let j = 0; j < pose[key].length; j++) pose[key][j] += (A.p[key][j] - prev[key][j]) * amp;
        }
      }
    }
    return pose;
  }
}

// Groove: a bounce on the pulse that keeps the body alive between key poses.
//  amp: pelvis dip in metres, rate: pulses per beat (1 or 2), t: time, energy 0..1
export function groove(pose, t, amp = 0.04, rate = 2, sway = 0.0) {
  if (amp <= 0 && sway <= 0) return pose;
  const p = lerpPose(pose, pose, 0);
  const ph = ((t / BEAT) * rate) % 1;
  const dip = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * ph), 1.6);          // 1 on the pulse
  const phl = (((t - 0.06) / BEAT) * rate) % 1;
  const dipLate = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * phl), 1.6);
  p.hip[1] -= amp * dip;
  p.chest[1] += amp * 70 * dip;
  p.head[1] += amp * 90 * dipLate - amp * 30;
  p.sh[0] += amp * 0.25 * dip; p.sh[1] += amp * 0.25 * dip;
  p.lh[1] -= amp * 0.5 * dipLate; p.rh[1] -= amp * 0.5 * dipLate;
  // a slow drift so that a held pose is never frozen
  const k = Math.min(1, amp / 0.02);
  p.chest[0] += 1.6 * k * Math.sin(t * 2.1 + 0.7); p.chest[2] += 1.0 * k * Math.sin(t * 1.7);
  p.head[0] += 2.0 * k * Math.sin(t * 1.9 + 2.0); p.head[2] += 1.5 * k * Math.sin(t * 2.6 + 1.0);
  p.lh[0] += 0.012 * k * Math.sin(t * 3.1); p.rh[0] += 0.012 * k * Math.sin(t * 2.9 + 1.3);
  p.lh[2] += 0.012 * k * Math.sin(t * 2.3 + 0.4); p.rh[2] += 0.012 * k * Math.sin(t * 2.5 + 2.2);
  if (sway > 0) {
    const s = Math.sin((t / BEAT) * Math.PI);
    p.hip[0] += sway * s; p.chest[2] -= sway * 40 * s; p.head[2] += sway * 30 * s;
  }
  return p;
}

// place a dancer: offset and turn a pose's root for a formation spot
export function place(pose, x, z, yaw = 0, scale = 1) {
  const p = lerpPose(pose, pose, 0);
  const a = (yaw * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const rx = p.root[0], rz = p.root[1];
  p.root = [x + rx * c + rz * s, z - rx * s + rz * c, p.root[2] + yaw];
  return p;
}
