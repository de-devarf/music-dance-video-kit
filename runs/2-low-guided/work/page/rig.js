// A small articulated dancer: poses are hand/foot targets solved with two-bone IK.
import { C, lerp, clamp, inOut, span, TAU, ring, drawLine } from "./core.js";

export const L = { thigh: 0.245, shin: 0.245, torso: 0.29, neck: 0.04, head: 0.072, ua: 0.16, fa: 0.15, sh: 0.09, hp: 0.055 };
export const BASE = { hip: [0, 0.52], lean: 0, head: 0, hL: [-0.13, -0.29], hR: [0.13, -0.29], fL: [-0.09, 0.035], fR: [0.09, 0.035], kL: -1, kR: 1, eL: -1, eR: 1, w: 1, face: 0 };
const P = (o) => ({ ...BASE, ...o });

export function flip(p) {
  return { ...p, hip: [-p.hip[0], p.hip[1]], lean: -p.lean, head: -p.head, hL: [-p.hR[0], p.hR[1]], hR: [-p.hL[0], p.hL[1]], fL: [-p.fR[0], p.fR[1]], fR: [-p.fL[0], p.fL[1]], kL: -p.kR, kR: -p.kL, eL: -p.eR, eR: -p.eL, face: -p.face };
}
const F = 0.035;
export const POSES = {
  stand: P({}),
  idle: P({ hip: [0.02, 0.515], lean: 0.03, hL: [-0.14, -0.28], hR: [0.15, -0.28] }),
  reachR: P({ hip: [0.04, 0.52], lean: 0.1, head: 0.08, hR: [0.38, 0.0], eR: -1, hL: [-0.12, -0.28], w: 0.6, face: 1 }),
  lookUp: P({ hip: [0, 0.52], lean: -0.06, head: -0.25, hL: [-0.17, -0.26], hR: [0.2, -0.22], w: 0.6, face: 1 }),
  lookDown: P({ hip: [0, 0.5], lean: 0.14, head: 0.4, hL: [-0.1, -0.27], hR: [0.16, -0.25], w: 0.6, face: 1 }),
  armsUp: P({ hL: [-0.2, 0.33], hR: [0.2, 0.33], eL: 1, eR: -1, hip: [0, 0.53] }),
  pointR: P({ hip: [-0.03, 0.5], lean: 0.14, head: 0.1, hR: [0.4, 0.04], eR: -1, hL: [-0.17, -0.2], fL: [-0.15, F], fR: [0.1, F], w: 0.7, face: 1 }),
  pointUpR: P({ hip: [-0.04, 0.5], lean: -0.05, head: -0.2, hR: [0.33, 0.24], eR: -1, hL: [-0.18, -0.22], fL: [-0.16, F], fR: [0.1, F], w: 0.7, face: 1 }),
  shrug: P({ hL: [-0.27, -0.06], hR: [0.27, -0.06], eL: 1, eR: -1, head: 0.12 }),
  crouch: P({ hip: [0, 0.36], fL: [-0.16, F], fR: [0.16, F], hL: [-0.19, -0.2], hR: [0.19, -0.2] }),
  kneel: P({ hip: [-0.02, 0.3], lean: 0.16, head: 0.3, w: 0.4, face: 1, fR: [0.15, F], kR: 1, fL: [-0.27, 0.05], kL: 1, hL: [0.12, -0.07], hR: [0.14, -0.05], eL: -1, eR: -1 }),
  rockL: P({ hip: [-0.06, 0.47], lean: -0.14, head: 0.1, fL: [-0.17, F], fR: [0.11, F], hL: [-0.24, 0.06], eL: 1, hR: [0.11, -0.2] }),
  hitDown: P({ hip: [0, 0.38], head: 0.0, fL: [-0.18, F], fR: [0.18, F], hL: [-0.05, -0.2], hR: [0.05, -0.2] }),
  open: P({ hip: [0, 0.5], lean: 0, hL: [-0.36, 0.05], hR: [0.36, 0.05], eL: 1, eR: -1, fL: [-0.14, F], fR: [0.14, F] }),
  kickR: P({ hip: [-0.06, 0.5], lean: -0.24, head: 0.1, fL: [-0.08, F], fR: [0.32, 0.3], hL: [-0.28, 0.12], eL: 1, hR: [0.2, -0.12] }),
  skyR: P({ hip: [0.04, 0.515], lean: 0.06, head: -0.08, hR: [0.15, 0.4], eR: -1, hL: [-0.2, -0.2], fL: [-0.13, F], fR: [0.08, F] }),
  tut: P({ hip: [0, 0.5], hL: [-0.25, 0.16], eL: 1, hR: [0.25, -0.16], eR: 1, fL: [-0.12, F], fR: [0.12, F], head: -0.1 }),
  waveR: P({ hip: [0.03, 0.5], lean: 0.12, hR: [0.35, 0.14], eR: -1, hL: [-0.22, -0.08], fL: [-0.13, F], fR: [0.12, F] }),
  slideL: P({ hip: [-0.14, 0.4], lean: -0.26, head: 0.14, fL: [-0.25, F], fR: [0.22, F], hL: [-0.3, -0.06], hR: [0.22, 0.12], eR: -1 }),
  kneeR: P({ hip: [-0.03, 0.5], lean: -0.06, fR: [0.08, 0.3], fL: [-0.05, F], hL: [-0.22, 0.2], eL: 1, hR: [0.21, 0.18], eR: -1 }),
  lowL: P({ hip: [-0.1, 0.32], lean: -0.32, head: 0.2, fL: [-0.2, F], fR: [0.24, F], hL: [-0.2, -0.36], hR: [0.27, 0.2], eR: -1 }),
  jump: P({ hip: [0, 0.74], fL: [-0.12, 0.36], fR: [0.12, 0.36], hL: [-0.25, 0.3], eL: 1, hR: [0.25, 0.3], eR: -1 }),
  land: P({ hip: [0, 0.3], lean: 0.1, fL: [-0.19, F], fR: [0.19, F], hL: [-0.19, -0.3], hR: [0.27, 0.08], eR: -1 }),
  stompPrep: P({ hip: [-0.04, 0.51], lean: -0.08, fR: [0.1, 0.24], hL: [-0.22, 0.02], eL: 1, hR: [0.22, 0.02], eR: -1 }),
  stomp: P({ hip: [0.03, 0.43], lean: 0.08, fR: [0.13, F], fL: [-0.13, F], hL: [-0.19, -0.24], hR: [0.21, -0.23] }),
  stumble: P({ hip: [0.1, 0.42], lean: 0.55, head: 0.3, fL: [-0.1, F], fR: [0.28, 0.12], hL: [-0.1, 0.28], eL: 1, hR: [0.34, 0.1], eR: -1 }),
  hang: P({ hip: [0, 0.5], hL: [-0.1, 0.4], eL: 1, hR: [0.1, 0.4], eR: -1, fL: [-0.04, 0.07], fR: [0.05, 0.04] }),
  palmR: P({ hip: [0, 0.52], lean: 0.05, hR: [0.36, 0.06], eR: -1, hL: [-0.06, -0.28], w: 0.45, face: 1, fL: [-0.07, F], fR: [0.07, F] }),
  cross: P({ hL: [0.07, -0.1], hR: [-0.07, -0.12], eL: -1, eR: 1, hip: [0, 0.52], fL: [-0.11, F], fR: [0.11, F] }),
  chest: P({ hip: [0, 0.5], lean: -0.05, hR: [0.02, -0.08], hL: [-0.16, -0.26], fL: [-0.11, F], fR: [0.11, F], head: 0.15 }),
  tall: P({ hip: [0, 0.525], lean: 0, head: -0.05, hL: [-0.2, -0.22], hR: [0.2, -0.22], eL: 1, eR: -1, fL: [-0.13, F], fR: [0.13, F] }),
  write: P({ hip: [0.02, 0.52], lean: 0.08, hR: [0.33, 0.24], eR: -1, hL: [-0.14, -0.26], w: 0.7, face: 1 }),
  stepR: P({ hip: [0.06, 0.47], lean: 0.1, fR: [0.2, F], fL: [-0.08, F], hL: [-0.2, -0.1], hR: [0.14, -0.2] }),
  lean: P({ hip: [0.08, 0.49], lean: 0.2, head: -0.1, fL: [-0.14, F], fR: [0.16, F], hL: [-0.24, -0.1], eL: 1, hR: [0.24, -0.2] }),
  fallBack: P({ hip: [-0.12, 0.3], lean: -0.7, head: -0.2, fL: [-0.02, F], fR: [0.2, 0.12], hL: [-0.3, 0.0], eL: 1, hR: [0.25, 0.25], eR: -1 }),
};
for (const [a, b] of [["rockL", "rockR"], ["kickR", "kickL"], ["skyR", "skyL"], ["slideL", "slideR"], ["kneeR", "kneeL"], ["lowL", "lowR"], ["waveR", "waveL"], ["stepR", "stepL"], ["lean", "leanL"], ["tut", "tutB"], ["stumble", "stumbleL"], ["pointR", "pointL"], ["reachR", "reachL"], ["palmR", "palmL"]]) POSES[b] = flip(POSES[a]);

export function blend(a, b, k) {
  const o = {};
  for (const key in a) {
    const x = a[key], y = b[key] ?? x;
    o[key] = Array.isArray(x) ? [lerp(x[0], y[0], k), lerp(x[1], y[1], k)] : lerp(x, y, k);
  }
  return o;
}
const get = (p) => (typeof p === "string" ? POSES[p] : p);
// keys: [arrivalTime, pose, transitionDuration]. The pose is reached AT the time (the hit), then settles.
export function track(keys) {
  return (t) => {
    let i = 0;
    while (i < keys.length && keys[i][0] <= t) i++;
    // i = first key that has not yet arrived
    const prev = get(keys[Math.max(0, i - 1)][1]);
    let pose = prev;
    if (i > 0 && i - 2 >= 0) {
      // settle wobble after the last arrival
      const tp = keys[i - 1][0], before = get(keys[i - 2][1]);
      const r = ring(t, tp, 22, 0.09) * 0.09;
      if (Math.abs(r) > 0.001) pose = blend(before, prev, 1 + r);
    }
    if (i < keys.length) {
      const [ti, p, d = 0.2] = keys[i];
      const dd = i > 0 ? Math.min(d, (ti - keys[i - 1][0]) * 0.85) : d;
      if (t > ti - dd) pose = blend(pose, get(p), inOut(span(t, ti - dd, ti)));
    }
    return pose;
  };
}
// profile run cycle (facing +x), ph in radians; amp 1 = run, 0.5 = walk
export function runPose(ph, amp = 1) {
  const foot = (p) => { const s = Math.sin(p); return [0.2 * amp * Math.cos(p) + 0.02, F + (s < 0 ? 0.2 * amp * -s : 0)]; };
  const c = Math.cos(ph);
  return P({ hip: [0, 0.5 - 0.02 * amp + 0.02 * amp * Math.cos(2 * ph)], lean: 0.1 + 0.14 * amp, head: -0.05, w: 0.35, face: 1, fR: foot(ph), fL: foot(ph + Math.PI), kL: 1, kR: 1,
    hR: [-0.17 * amp * c + 0.03, -0.15 + 0.04 * Math.abs(c)], hL: [0.17 * amp * c + 0.03, -0.15 + 0.04 * Math.abs(c)], eL: -1, eR: -1 });
}

function ik(S, T, a, b, sign) {
  let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy);
  const dm = a + b - 0.002;
  if (d > dm) { dx *= dm / d; dy *= dm / d; d = dm; }
  if (d < 0.02) d = 0.02;
  const base = Math.atan2(dy, dx), A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return [[S[0] + a * Math.cos(base + sign * A), S[1] + a * Math.sin(base + sign * A)], [S[0] + dx, S[1] + dy]];
}
export function solve(p) {
  const w = p.w, a = p.lean, sx = Math.sin(a), sy = Math.cos(a), hip = p.hip;
  const ch = [hip[0] + sx * L.torso, hip[1] + sy * L.torso];
  const shL = [ch[0] - sy * L.sh * w, ch[1] + sx * L.sh * w], shR = [ch[0] + sy * L.sh * w, ch[1] - sx * L.sh * w];
  const ha = a + p.head, nk = [ch[0] + sx * L.neck, ch[1] + sy * L.neck];
  const hd = [nk[0] + Math.sin(ha) * L.head * 0.95, nk[1] + Math.cos(ha) * L.head * 0.95];
  const hpL = [hip[0] - L.hp * w, hip[1]], hpR = [hip[0] + L.hp * w, hip[1]];
  const [elL, haL] = ik(shL, [ch[0] + p.hL[0], ch[1] + p.hL[1]], L.ua, L.fa, p.eL);
  const [elR, haR] = ik(shR, [ch[0] + p.hR[0], ch[1] + p.hR[1]], L.ua, L.fa, p.eR);
  const [knL, ftL] = ik(hpL, p.fL, L.thigh, L.shin, p.kL);
  const [knR, ftR] = ik(hpR, p.fR, L.thigh, L.shin, p.kR);
  return { hip, ch, shL, shR, hd, ha, hpL, hpR, elL, haL, elR, haR, knL, ftL, knR, ftR, nk };
}

export const HERO = { top: C.coral, topD: "#d9432b", bot: C.cream, botD: "#d2c5aa", skin: C.skin, hair: C.hair, shoe: "#ffffff" };
export const REFL = { top: "#39c2ba", topD: "#2a9c98", bot: "#c4f5ef", botD: "#93d6d0", skin: "#4f97a0", hair: "#0d3640", shoe: "#eaffff" };
export const SHADOW = { top: C.ink, topD: C.ink, bot: C.ink, botD: C.ink, skin: C.ink, hair: C.ink, shoe: C.ink };
export const mono = (c) => ({ top: c, topD: c, bot: c, botD: c, skin: c, hair: c, shoe: c });

const SCARS = [
  [[-0.06, 0.2], [-0.02, 0.15], [-0.05, 0.1], [0.0, 0.05]],
  [[0.07, 0.12], [0.03, 0.08], [0.06, 0.03]],
  [[-0.02, 0.26], [0.03, 0.22], [0.01, 0.18]],
];
function seg(g, a, b, w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
function limb(g, a, j, b, w1, w2, col) { seg(g, a, j, w1, col); seg(g, j, b, w2, col); }

// Draws in the caller's transform; 1 unit = figure height, y up. opt: {scars 0..1, soul 0..1}
export function drawPose(g, p, st, opt = {}) {
  const j = solve(p), prof = p.w < 0.75, face = p.face || 0;
  g.lineCap = "round"; g.lineJoin = "round";
  const arm = (sh, el, ha, far) => { limb(g, sh, el, ha, 0.062, 0.05, far ? st.topD : st.top); g.fillStyle = st.skin; g.beginPath(); g.arc(ha[0], ha[1], 0.03, 0, TAU); g.fill(); };
  const leg = (hp, kn, ft, far, dir) => {
    limb(g, hp, kn, ft, 0.088, 0.066, far ? st.botD : st.bot);
    g.fillStyle = st.shoe; g.beginPath(); g.ellipse(ft[0] + dir * 0.03, ft[1] - 0.012, 0.058, 0.03, 0, 0, TAU); g.fill();
  };
  const dL = face || -1, dR = face || 1;
  if (prof) arm(j.shL, j.elL, j.haL, true);
  leg(j.hpL, j.knL, j.ftL, prof, dL);
  leg(j.hpR, j.knR, j.ftR, false, dR);
  // pelvis + torso
  g.fillStyle = st.bot; g.strokeStyle = st.bot; g.lineWidth = 0.05;
  g.beginPath(); g.moveTo(j.hpL[0], j.hpL[1]); g.lineTo(j.hpR[0], j.hpR[1]); g.lineTo(j.hpR[0], j.hpR[1] + 0.03); g.lineTo(j.hpL[0], j.hpL[1] + 0.03); g.closePath(); g.fill(); g.stroke();
  const tw = Math.max(p.w, 0.5);
  const a = p.lean, sx = Math.sin(a), sy = Math.cos(a);
  const waist = [j.hip[0] + sx * 0.05, j.hip[1] + sy * 0.05];
  const q = [[j.ch[0] - sy * L.sh * tw, j.ch[1] + sx * L.sh * tw - 0.01], [j.ch[0] + sy * L.sh * tw, j.ch[1] - sx * L.sh * tw - 0.01], [waist[0] + 0.062 * tw, waist[1]], [waist[0] - 0.062 * tw, waist[1]]];
  g.fillStyle = st.top; g.strokeStyle = st.top; g.lineWidth = 0.062;
  g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); g.fill(); g.stroke();
  if (opt.scars > 0) {
    g.save(); g.translate(j.hip[0], j.hip[1]); g.rotate(-a);
    g.strokeStyle = opt.scarColor || C.goldL; g.lineWidth = 0.012;
    SCARS.forEach((s, i) => drawLine(g, s, clamp(opt.scars * 3 - i)));
    g.restore();
  }
  if (opt.soul > 0) {
    const cx = lerp(j.hip[0], j.ch[0], 0.72), cy = lerp(j.hip[1], j.ch[1], 0.72);
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 0.09);
    gr.addColorStop(0, `rgba(255,236,170,${opt.soul})`); gr.addColorStop(0.3, `rgba(246,188,69,${opt.soul * 0.7})`); gr.addColorStop(1, "rgba(246,188,69,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 0.09, 0, TAU); g.fill();
  }
  // neck + head
  seg(g, j.ch, j.nk, 0.045, st.skin);
  g.save(); g.translate(j.hd[0], j.hd[1]); g.rotate(-j.ha);
  g.fillStyle = st.skin; g.beginPath(); g.ellipse(0, 0, L.head * 0.9, L.head, 0, 0, TAU); g.fill();
  g.fillStyle = st.hair; g.beginPath(); g.ellipse(-face * 0.012, 0.012, L.head * 0.94, L.head * 1.02, 0, Math.PI * (0.02 + face * 0.1), Math.PI * (0.98 + face * 0.1)); g.fill();
  if (opt.eyes) {
    g.fillStyle = opt.eyeColor || C.goldL;
    for (const ex of prof ? [face * 0.035] : [-0.026, 0.026]) { g.beginPath(); g.ellipse(ex, -0.012, 0.011, 0.011 * opt.eyes, 0, 0, TAU); g.fill(); }
  }
  g.restore();
  if (!prof) arm(j.shL, j.elL, j.haL, false);
  arm(j.shR, j.elR, j.haR, false);
  return j;
}
// place a figure in world pixels: (x, groundY), size s px tall; mirror flips x.
export function fig(g, p, x, y, s, st, opt = {}) {
  g.save(); g.translate(x, y); g.scale(opt.mirror ? -s : s, -s);
  if (opt.alpha != null) g.globalAlpha *= opt.alpha;
  const j = drawPose(g, p, st, opt);
  g.restore();
  return j;
}
// world position of a joint from fig()
export const toWorld = (pt, x, y, s, mirror) => [x + (mirror ? -1 : 1) * pt[0] * s, y - pt[1] * s];
