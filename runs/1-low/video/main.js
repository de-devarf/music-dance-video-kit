// "Mirror Mirror" — motion-graphics music video. Every frame is a pure function of t (seconds on the
// passage.mp3 clock). Timing comes from data.js (drum hits, word times, envelopes exported from song/).
import { D } from "./data.js";

const W = 1920, H = 1080, END = 79.172, BAR = 3.2;
const canvas = document.getElementById("c");
canvas.width = W; canvas.height = H;
let g = canvas.getContext("2d");
// Offscreen layer so a whole figure can fade without its overlapping limbs showing through each other.
const off = document.createElement("canvas"); off.width = W; off.height = H; const og = off.getContext("2d");
function ghost(a, fn) { if (a <= 0.004) return; if (a >= 0.996 || g === og) { fn(); return; }
  const G = g, tr = G.getTransform(); og.setTransform(1, 0, 0, 1, 0, 0); og.globalAlpha = 1; og.shadowBlur = 0; og.clearRect(0, 0, W, H); og.setTransform(tr);
  g = og; try { fn(); } finally { g = G; }
  G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha *= a; G.drawImage(off, 0, 0); G.restore(); }

// ---------- palette ----------
const INK = "#0b0a12", PLUM = "#221633", GOLD = "#e8b84a", PALE = "#f7e3a8", IVORY = "#f3ecdd",
  RED = "#e0364f", TEAL = "#31c4bb", DTEAL = "#0d3038";
const PAL_ME = { top: GOLD, skin: IVORY, legs: "#d6c8ad", shoe: RED, hair: "#2a2033" };
const PAL_RF = { top: TEAL, skin: "#d8f4ff", legs: "#86b4d6", shoe: "#ffffff", hair: "#123a44" };
const PAL_MA = { top: "#9a4f86", skin: "#f0d9c0", legs: "#5a3358", shoe: "#2a1830", hair: "#2a1830" };
const mono = (c) => ({ top: c, skin: c, legs: c, shoe: c, hair: c });

// ---------- math ----------
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const span = (t, a, b) => clamp((t - a) / (b - a));
const eo = (x) => 1 - (1 - clamp(x)) ** 3;
const ei = (x) => clamp(x) ** 3;
const eio = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
const back = (x) => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const bounce = (x) => { x = clamp(x); const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- music data ----------
function lastHit(list, t) { let lo = 0, hi = list.length - 1, k = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (list[m][0] <= t) { k = m; lo = m + 1; } else hi = m - 1; } return k; }
const pulse = (list, t, decay) => { const k = lastHit(list, t); return k < 0 ? 0 : Math.exp(-(t - list[k][0]) / decay); };
const kick = (t) => pulse(D.kick, t, 0.16);
const snare = (t) => pulse(D.snare, t, 0.14);
const hat = (t) => pulse(D.hat, t, 0.07);
const env = (n, t) => { const a = D.env[n]; const x = clamp(t * 100, 0, a.length - 1.001); const i = Math.floor(x); return lerp(a[i], a[i + 1], x - i); };
// In the loud parts drums and bass stop for 0.8..1.4 s of every bar: motion freezes there and catches up.
const LOUD = (t) => (t >= 25.6 && t < 51.0) || t >= 54.4;
function gapK(t) { if (!LOUD(t)) return 0; const l = t % BAR; return span(l, 0.8, 0.86) * (1 - span(l, 1.36, 1.4)); }
function warp(t) { if (!LOUD(t)) return t; const b = Math.floor(t / BAR) * BAR, l = t - b;
  if (l < 0.8) return t; if (l < 1.4) return b + 0.8; if (l < 1.8) return b + lerp(0.8, 1.8, eo((l - 1.4) / 0.4)); return t; }

// ---------- drawing helpers ----------
function txt(s, x, y, size, col, o = {}) {
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot);
  const sc = o.sc ?? 1; g.scale(sc * (o.sx ?? 1), sc);
  g.globalAlpha *= o.a ?? 1; g.font = `${o.w ?? 900} ${size}px Inter`;
  g.textAlign = o.al ?? "center"; g.textBaseline = o.bl ?? "middle"; g.letterSpacing = (o.ls ?? 0) + "px";
  if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.lw ?? 6; g.lineJoin = "round"; g.strokeText(s, 0, 0); }
  if (col) { g.fillStyle = col; g.fillText(s, 0, 0); }
  g.restore();
}
// Words that pop in at their sung time. items: [text, time, colour?]
function kline(t, items, x, y, size, col, o = {}) {
  g.save(); g.font = `${o.w ?? 900} ${size}px Inter`; g.letterSpacing = (o.ls ?? 0) + "px";
  const gap = size * 0.28, ws = items.map((it) => g.measureText(it[0]).width);
  g.restore();
  const total = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
  let cx = (o.al ?? "left") === "center" ? x - total / 2 : o.al === "right" ? x - total : x;
  const fade = o.out ? 1 - span(t, o.out - 0.18, o.out) : 1;
  items.forEach((it, i) => {
    const k = back(span(t, it[1], it[1] + 0.16)), a = span(t, it[1], it[1] + 0.05) * fade;
    if (a > 0) txt(it[0], cx + ws[i] / 2, y + (1 - k) * size * 0.35, size, it[2] ?? col,
      { a, sc: 0.7 + 0.3 * k, ls: o.ls, w: o.w, stroke: o.stroke, lw: o.lw, sx: o.sx });
    cx += ws[i] + gap;
  });
}
function archPath(x, yb, w, h) { const r = w / 2; g.beginPath(); g.moveTo(x - r, yb); g.lineTo(x - r, yb - h + r);
  g.arc(x, yb - h + r, r, Math.PI, 0); g.lineTo(x + r, yb); g.closePath(); }
function radial(x, y, r, stops) { const gr = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([p, c]) => gr.addColorStop(p, c)); return gr; }
function linear(x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, c]) => gr.addColorStop(p, c)); return gr; }
function fillAll(style) { g.fillStyle = style; g.fillRect(-200, -200, W + 400, H + 400); }
function jag(x0, y0, x1, y1, n, amp, seed, prog = 1) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  g.beginPath(); g.moveTo(x0, y0);
  const m = n * clamp(prog);
  for (let i = 1; i <= Math.ceil(m); i++) { const f = Math.min(i, m) / n, o = i >= n ? 0 : (rnd(seed + i * 3.1) - 0.5) * 2 * amp;
    g.lineTo(x0 + dx * f + nx * o, y0 + dy * f + ny * o); }
  g.stroke();
}
function heart(x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.7, y - s * 1.2, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.5, y - s * 0.2, x, y + s * 0.9); g.closePath(); }
function crown(x, y, s, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 1.15, y - s * 0.9);
  g.lineTo(x - s * 0.5, y - s * 0.35); g.lineTo(x, y - s * 1.15); g.lineTo(x + s * 0.5, y - s * 0.35);
  g.lineTo(x + s * 1.15, y - s * 0.9); g.lineTo(x + s, y); g.closePath(); g.fill();
  for (const [dx, dy] of [[-1.15, -0.9], [0, -1.15], [1.15, -0.9]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, s * 0.14, 0, TAU); g.fill(); } }
// Chess-like piece, base centred at (0,0) in the current transform; height about 4.2*s.
function piece(s, col, king) {
  g.fillStyle = col; g.beginPath();
  g.moveTo(-1.1 * s, 0); g.lineTo(1.1 * s, 0); g.lineTo(1.0 * s, -0.4 * s); g.lineTo(0.62 * s, -0.55 * s);
  g.quadraticCurveTo(0.3 * s, -1.6 * s, 0.42 * s, -2.7 * s); g.lineTo(0.75 * s, -2.9 * s); g.lineTo(0.6 * s, -3.15 * s);
  g.lineTo(-0.6 * s, -3.15 * s); g.lineTo(-0.75 * s, -2.9 * s); g.lineTo(-0.42 * s, -2.7 * s);
  g.quadraticCurveTo(-0.3 * s, -1.6 * s, -0.62 * s, -0.55 * s); g.lineTo(-1.0 * s, -0.4 * s); g.closePath(); g.fill();
  g.beginPath(); g.arc(0, -3.45 * s, 0.5 * s, 0, TAU); g.fill();
  if (king) { g.fillRect(-0.09 * s, -4.55 * s, 0.18 * s, 0.75 * s); g.fillRect(-0.3 * s, -4.34 * s, 0.6 * s, 0.17 * s); }
}
function sunburst(x, y, n, rot, col, a, r = 1800) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.globalAlpha *= a;
  for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(0, 0); const a0 = (i / n) * TAU, a1 = a0 + TAU / n / 2;
    g.lineTo(Math.cos(a0) * r, Math.sin(a0) * r); g.lineTo(Math.cos(a1) * r, Math.sin(a1) * r); g.closePath(); g.fill(); }
  g.restore(); }

// ---------- the dancer ----------
const B = { TOR: 2.2, SW: 0.78, HW: 0.36, NK: 0.22, HR: 0.5, UA: 1.25, FA: 1.15, TH: 1.65, SHN: 1.65 };
const P = (o = {}) => Object.assign({ lean: 0, head: 0, x: 0, air: 0, aL: [-9, -7], aR: [9, 7], lL: [-6, 2], lR: [6, -2] }, o);
const mir = (p) => P({ lean: -p.lean, head: -p.head, x: -p.x, air: p.air, aL: [-p.aR[0], -p.aR[1]], aR: [-p.aL[0], -p.aL[1]],
  lL: [-p.lR[0], -p.lR[1]], lR: [-p.lL[0], -p.lL[1]] });
const mix = (p, q, k) => { const o = {}; for (const n of ["lean", "head", "x", "air"]) o[n] = lerp(p[n], q[n], k);
  for (const n of ["aL", "aR", "lL", "lR"]) o[n] = [lerp(p[n][0], q[n][0], k), lerp(p[n][1], q[n][1], k)]; return o; };
const POSE = {
  stand: P(),
  hero: P({ aL: [-42, 92], aR: [42, -92], lL: [-13, 2], lR: [13, -2] }),
  upV: P({ aL: [-150, -8], aR: [150, 8], lL: [-12, 2], lR: [12, -2] }),
  pointR: P({ lean: 7, aR: [128, 4], aL: [-35, -75], lL: [-20, 6], lR: [16, -4] }),
  squat: P({ aL: [-62, -75], aR: [62, 75], lL: [-52, 64], lR: [52, -64] }),
  rockL: P({ lean: -18, head: -8, x: -0.35, aL: [-118, -44], aR: [36, -104], lL: [-32, 24], lR: [12, 12] }),
  kickR: P({ lean: -13, aL: [-96, -24], aR: [55, 52], lL: [-4, 6], lR: [74, -12] }),
  tee: P({ aL: [-90, 0], aR: [90, 0], lL: [-14, 2], lR: [14, -2] }),
  wave1: P({ lean: -5, aL: [-90, -78], aR: [90, -78], lL: [-16, 8], lR: [8, 4] }),
  crossX: P({ aL: [-22, 100], aR: [22, -100], lL: [-3, 0], lR: [3, 0], head: 8 }),
  jump: P({ air: 1.3, aL: [-142, 22], aR: [142, -22], lL: [-32, 56], lR: [32, -56] }),
  lungeR: P({ lean: 11, x: 0.6, aL: [-122, -18], aR: [70, 42], lL: [-40, 8], lR: [40, -54] }),
  dab: P({ lean: -10, head: -22, aL: [-116, -4], aR: [95, 136], lL: [-17, 4], lR: [14, -2] }),
  goal: P({ aL: [-90, -90], aR: [90, 90], lL: [-18, 6], lR: [18, -6] }),
  clap: P({ aL: [-150, -42], aR: [150, 42], lL: [-5, 0], lR: [5, 0] }),
  discoR: P({ lean: 8, aR: [152, 0], aL: [-22, 34], lL: [-10, 0], lR: [26, -16] }),
  reach: P({ lean: 13, aR: [84, 6], aL: [-22, -22], lL: [-14, 4], lR: [20, -8] }),
  kneel: P({ lean: 0, head: 12, aL: [-12, 164], aR: [12, -164], lL: [-10, 168], lR: [10, -168] }),
  bow: P({ head: 24, lean: 4, aL: [-5, -3], aR: [5, 3] }),
  startle: P({ lean: -6, aL: [-120, -50], aR: [120, 50], lL: [-30, 34], lR: [30, -34] }),
  low: P({ lean: -24, x: -0.4, aL: [-50, -30], aR: [110, 30], lL: [-62, 70], lR: [34, -8] }),
};
for (const [a, b] of [["pointR", "pointL"], ["rockL", "rockR"], ["kickR", "kickL"], ["wave1", "wave2"], ["lungeR", "lungeL"],
  ["dab", "dabM"], ["discoR", "discoL"], ["reach", "reachL"], ["low", "lowM"]]) POSE[b] = mir(POSE[a]);
const SEQ = {
  A: ["rockL", "rockR", "rockL", "pointR", "squat", "upV", "pointR", "jump", "rockR", "rockL", "rockR", "pointL", "kickR", "lungeR", "dab", "dabM"],
  B: ["goal", "wave1", "wave2", "wave1", "jump", "squat", "tee", "clap", "discoR", "discoL", "discoR", "lungeL", "crossX", "clap", "hero", "jump"],
  C: ["lungeL", "rockR", "lungeR", "rockL", "kickL", "crossX", "upV", "squat", "wave1", "wave2", "wave1", "wave2", "squat", "jump", "pointL", "-"],
  E: ["dab", "tee", "dabM", "goal", "rockL", "rockR", "clap", "squat", "kickR", "squat", "kickL", "squat", "tee", "goal", "upV", "-"],
  S: ["rockL", "-", "-", "-", "tee", "-", "-", "-", "rockR", "-", "-", "-", "reach", "-", "-", "-",
    "squat", "-", "-", "-", "upV", "-", "-", "-", "pointR", "-", "-", "-", "crossX", "-", "-", "-"],
};
function dance(seq, m, snap = 0.5) { const s = m / 0.4, i = Math.floor(s), f = s - i, n = seq.length;
  const get = (j) => { j = ((j % n) + n) % n; let c = 0; while (seq[j] === "-" && c++ < n) j = (j - 1 + n) % n; return POSE[seq[j]]; };
  return mix(get(i), get(i + 1), eio(span(f, snap, 1))); }
const walkPose = (ph) => { const k = Math.sin(ph); return P({ lean: 3, lL: [24 * k, -4 - 16 * clamp(-k)], lR: [-24 * k, -4 - 16 * clamp(k)],
  aL: [-6 - 22 * k, 14], aR: [6 + 22 * k, 14] }); };
const runPose = (ph) => { const k = Math.sin(ph), c = Math.cos(ph); return P({ lean: 13, lL: [42 * k + 8, -(34 + 28 * c)], lR: [-42 * k + 8, -(34 - 28 * c)],
  aL: [-48 * k - 8, 78], aR: [48 * k + 8, 78] }); };

function solve(p) {
  const r = Math.PI / 180, dir = (a) => [Math.sin(a * r), Math.cos(a * r)];
  const L = p.lean, up = [Math.sin(L * r), -Math.cos(L * r)], rt = [Math.cos(L * r), Math.sin(L * r)];
  const hip = [p.x, 0], neck = [hip[0] + up[0] * B.TOR, hip[1] + up[1] * B.TOR];
  const hd = [Math.sin((L + p.head) * r), -Math.cos((L + p.head) * r)];
  const J = { hip, neck, head: [neck[0] + hd[0] * (B.NK + B.HR), neck[1] + hd[1] * (B.NK + B.HR)] };
  for (const [s, sg] of [["L", -1], ["R", 1]]) {
    const sh = [neck[0] + rt[0] * B.SW * sg, neck[1] + rt[1] * B.SW * sg], a = p["a" + s];
    let d = dir(a[0] - L); const el = [sh[0] + d[0] * B.UA, sh[1] + d[1] * B.UA];
    d = dir(a[0] + a[1] - L); const ha = [el[0] + d[0] * B.FA, el[1] + d[1] * B.FA];
    const hp = [hip[0] + B.HW * sg, 0], l = p["l" + s]; d = dir(l[0]);
    const kn = [hp[0] + d[0] * B.TH, hp[1] + d[1] * B.TH]; d = dir(l[0] + l[1]);
    const ft = [kn[0] + d[0] * B.SHN, kn[1] + d[1] * B.SHN];
    Object.assign(J, { ["sh" + s]: sh, ["el" + s]: el, ["ha" + s]: ha, ["hp" + s]: hp, ["kn" + s]: kn, ["ft" + s]: ft });
  }
  const my = Math.max(J.knL[1], J.knR[1], J.ftL[1], J.ftR[1]) + p.air + 0.2;
  for (const k in J) J[k][1] -= my;
  J.ang = (L + p.head) * r;
  return J;
}
function figParts(J, c, gr) {
  const ln = (a, b, w, col) => { g.strokeStyle = col; g.lineWidth = w + gr; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  g.lineCap = "round"; g.lineJoin = "round";
  for (const [s, sg] of [["L", -1], ["R", 1]]) {
    ln(J["hp" + s], J["kn" + s], 0.62, c.legs); ln(J["kn" + s], J["ft" + s], 0.5, c.legs);
    const f = J["ft" + s]; ln([f[0] - sg * 0.08, f[1] + 0.02], [f[0] + sg * 0.5, f[1] + 0.02], 0.4, c.shoe);
  }
  g.fillStyle = c.top; g.strokeStyle = c.top; g.lineWidth = 0.5 + gr; g.beginPath();
  g.moveTo(J.shL[0], J.shL[1]); g.lineTo(J.shR[0], J.shR[1]); g.lineTo(J.hpR[0] + 0.08, J.hpR[1]); g.lineTo(J.hpL[0] - 0.08, J.hpL[1]);
  g.closePath(); g.fill(); g.stroke();
  ln(J.neck, J.head, 0.32, c.skin);
  for (const s of ["L", "R"]) { ln(J["sh" + s], J["el" + s], 0.46, c.top); ln(J["el" + s], J["ha" + s], 0.38, c.skin);
    g.fillStyle = c.skin; g.beginPath(); g.arc(J["ha" + s][0], J["ha" + s][1], 0.25 + gr / 2, 0, TAU); g.fill(); }
  g.fillStyle = c.skin; g.beginPath(); g.arc(J.head[0], J.head[1], B.HR + gr / 2, 0, TAU); g.fill();
  g.fillStyle = c.hair; g.beginPath(); g.arc(J.head[0], J.head[1], B.HR + gr / 2 + 0.01, J.ang - Math.PI * 1.08, J.ang + Math.PI * 0.08); g.fill();
}
function scars(J, k, gold) {
  const seg = (a, b, f0, f1, n, seed) => { const p0 = [lerp(a[0], b[0], f0), lerp(a[1], b[1], f0)], p1 = [lerp(a[0], b[0], f1), lerp(a[1], b[1], f1)];
    jag(p0[0], p0[1], p1[0], p1[1], n, 0.17, seed, k); };
  const pass = (col, a, w, blur) => { g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round";
    if (blur) { g.shadowColor = PALE; g.shadowBlur = blur; }
    seg(J.shL, J.hpR, 0.12, 0.92, 7, 11); seg(J.hpR, J.knR, 0.2, 0.85, 4, 23); seg(J.elL, J.haL, 0.1, 0.8, 3, 37);
    seg(J.shR, J.elR, 0.2, 0.9, 3, 51); g.restore(); };
  if (gold < 1) pass("#7a0f24", 1 - gold, 0.11, 0);
  if (gold > 0) { pass("#fff6d6", gold, 0.13, 18); pass("#c9861a", gold * 0.9, 0.05, 0); }
}
// p pose, x, gy ground point, u size of one unit (figure is about 7 units tall)
function fig(p, x, gy, u, o = {}) {
  const J = solve(p);
  if ((o.a ?? 1) < 0.996) { ghost(o.a, () => fig(p, x, gy, u, { ...o, a: 1 })); return J; }
  g.save(); g.translate(x, gy); if (o.rot) g.rotate(o.rot);
  g.scale(u * (o.flip ? -1 : 1) * (o.sx ?? 1), u * (o.sy ?? 1));
  if (o.mono) figParts(J, mono(o.mono), o.grow ?? 0);
  else { if (o.out !== false) figParts(J, mono(o.out || INK), 0.2); figParts(J, o.pal || PAL_ME, 0); if (o.scar) scars(J, o.scar, o.gold || 0); }
  g.restore();
  return J;
}
function floorShadow(x, gy, u, a = 0.35) { g.save(); g.globalAlpha *= a; g.fillStyle = "#000"; g.beginPath(); g.ellipse(x, gy + u * 0.08, u * 1.9, u * 0.22, 0, 0, TAU); g.fill(); g.restore(); }

// ---------- shared set pieces ----------
function eyeShape(x, y, w, open, iris, look, inner) {
  const h = w * 0.3 * open;
  const path = () => { g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - h * 2.1, x + w / 2, y); g.quadraticCurveTo(x, y + h * 1.7, x - w / 2, y); g.closePath(); };
  g.save(); path(); g.clip(); g.fillStyle = IVORY; g.fillRect(x - w, y - w, w * 2, w * 2);
  const ix = x + look[0] * w * 0.1, iy = y + look[1] * w * 0.05, r = w * 0.24;
  g.fillStyle = radial(ix, iy, r, [[0, "#0a2a30"], [0.45, iris], [0.92, iris], [1, "#06181b"]]); g.beginPath(); g.arc(ix, iy, r, 0, TAU); g.fill();
  g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2; for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; g.beginPath();
    g.moveTo(ix + Math.cos(a) * r * 0.5, iy + Math.sin(a) * r * 0.5); g.lineTo(ix + Math.cos(a) * r * 0.95, iy + Math.sin(a) * r * 0.95); g.stroke(); }
  g.fillStyle = "#04060a"; g.beginPath(); g.arc(ix, iy, r * 0.56, 0, TAU); g.fill();
  if (inner) { g.save(); g.beginPath(); g.arc(ix, iy, r * 0.56, 0, TAU); g.clip(); inner(ix, iy, r * 0.56); g.restore(); }
  g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(ix - r * 0.3, iy - r * 0.34, r * 0.13, 0, TAU); g.fill();
  g.fillStyle = "rgba(11,10,18,.28)"; g.fillRect(x - w, y - w, w * 2, w - h * 0.55);
  g.restore();
  g.strokeStyle = INK; g.lineWidth = w * 0.035; g.lineCap = "round"; g.lineJoin = "round"; path(); g.stroke();
  g.lineWidth = w * 0.06; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - h * 2.1, x + w / 2, y); g.stroke();
}
function shards(t, t0, cx, cy, n, seed, col = GOLD) {
  const k = t - t0; if (k < 0 || k > 2.2) return;
  for (let i = 0; i < n; i++) { const a = rnd(seed + i) * TAU, sp = 500 + rnd(seed + i * 2.3) * 1500, s = 14 + rnd(seed + i * 3.7) * 54;
    const x = cx + Math.cos(a) * sp * (1 - Math.exp(-k * 1.7)), y = cy + Math.sin(a) * sp * (1 - Math.exp(-k * 1.7)) + 240 * k * k;
    g.save(); g.translate(x, y); g.rotate(a + k * (rnd(seed + i * 5.1) - 0.5) * 9); g.globalAlpha *= clamp(1.4 - k * 0.8);
    g.fillStyle = i % 3 === 0 ? PALE : i % 3 === 1 ? col : "#b98422"; g.beginPath(); g.moveTo(-s, s * 0.4); g.lineTo(s * 0.9, 0); g.lineTo(-s * 0.3, -s * 0.7); g.closePath(); g.fill(); g.restore(); }
}
function flash(a, col = "#fff") { if (a <= 0.003) return; g.save(); g.globalAlpha = clamp(a); fillAll(col); g.restore(); }

// ================= HOOK 1 (0 - 12.8): voice and bass, no drums =================
function mirrorRoom(t, o) {
  fillAll(radial(900, 520, 1200, [[0, "#2a1c40"], [0.6, "#150f22"], [1, INK]]));
  g.strokeStyle = "rgba(255,255,255,.035)"; g.lineWidth = 2; for (let x = 60; x < W; x += 120) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, o.fy); g.stroke(); }
  g.fillStyle = linear(0, o.fy, 0, H, [[0, "#0d0916"], [1, "#05040a"]]); g.fillRect(-200, o.fy, W + 400, H);
  g.strokeStyle = "rgba(232,184,74,.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-200, o.fy); g.lineTo(W + 200, o.fy); g.stroke();
}
function s1a(t) {
  const fy = 900, mx = 1250, mw = 440, mh = 740, dk = eo(span(t, 0, 1.2));
  mirrorRoom(t, { fy });
  g.save(); archPath(mx, fy, mw, mh); g.clip();
  g.globalAlpha = dk; g.fillStyle = linear(mx - 220, fy - mh, mx + 220, fy, [[0, "#12424b"], [0.5, "#0a252d"], [1, "#061318"]]); g.fillRect(mx - 300, fy - mh - 10, 600, mh + 20);
  g.fillStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 3; i++) { const sx = mx - 300 + ((t * 40 + i * 190) % 760); g.beginPath();
    g.moveTo(sx, fy); g.lineTo(sx + 60, fy); g.lineTo(sx + 330, fy - mh); g.lineTo(sx + 270, fy - mh); g.closePath(); g.fill(); }
  const split = eo(span(t, 1.6, 2.6)), up = eo(span(t, 2.5, 3.3)), dn = ei(span(t, 2.85, 3.3));
  const walkIn = eo(span(t, 0, 1.4)), bp = walkIn < 1 ? walkPose(t * 9) : mix(POSE.stand, POSE.hero, eio(span(t, 1.5, 2.1)) * 0.6);
  fig(mir(bp), mx + (1 - walkIn) * 320, fy - 14, 60, { pal: PAL_RF, a: dk * (1 - split * 0.75) });
  if (split > 0) {
    fig(mix(POSE.stand, POSE.upV, split), mx - 96 * split, fy - 14 - up * 300, 60, { pal: PAL_RF, a: split });
    fig(mix(POSE.stand, POSE.low, split), mx + 96 * split, fy - 14 + dn * 420, 60, { mono: RED, a: split, rot: dn * 1.3 });
  }
  g.restore();
  const len = 2 * mh + mw * 2.2;
  g.save(); g.strokeStyle = GOLD; g.lineWidth = 16; g.setLineDash([len * dk, len]); archPath(mx, fy, mw, mh); g.stroke();
  g.strokeStyle = PALE; g.lineWidth = 3; g.setLineDash([len * dk, len]); archPath(mx, fy, mw - 34, mh - 18); g.stroke(); g.restore();
  const fx = lerp(330, 800, walkIn);
  floorShadow(fx, fy, 70);
  fig(walkIn < 1 ? walkPose(t * 9) : mix(POSE.stand, POSE.hero, eio(span(t, 1.5, 2.1)) * 0.6), fx, fy, 70, { a: span(t, 0, 0.5) });
  txt("MIRROR,", 110, 150, 150, IVORY, { al: "left", a: span(t, 0, 0.08), sc: 0.8 + 0.2 * back(span(t, 0, 0.2)), ls: -4 });
  g.save(); g.translate(110, 0); txt("MIRROR", 0, 300, 150, TEAL, { al: "right", sx: -1, a: span(t, 0.22, 0.3) * 0.9, sc: 0.8 + 0.2 * back(span(t, 0.22, 0.42)), ls: -4 }); g.restore();
  kline(t, [["XX", 0.64], ["XXX", 0.86], ["XXXX", 1.02]], 116, 410, 44, PALE, { ls: 8 });
  kline(t, [["XXXX", 1.52], ["XX", 1.98], ["XXX", 2.2], ["XXX'", 2.4]], 116, 475, 44, IVORY, { ls: 8 });
  const ra = span(t, 2.66, 2.72), fa = span(t, 3.0, 3.06);
  txt("RISE", 1690, 430 - up * 190, 120, TEAL, { a: ra, sc: 0.7 + 0.3 * back(span(t, 2.66, 2.85)) });
  txt("FALL", 1690, 640 + dn * 260, 120, RED, { a: fa, rot: dn * 0.5, sc: 0.7 + 0.3 * back(span(t, 3.0, 3.18)) });
}
function s1b(t) {
  const grow = eio(span(t, 5.0, 6.15)), fy = lerp(890, 1010, grow), run = 1 - span(t, 4.9, 5.2);
  fillAll(linear(0, 0, 0, H, [[0, "#191028"], [0.75, "#2b1730"], [1, "#0b0a12"]]));
  g.fillStyle = "#07060c"; g.fillRect(-200, fy, W + 400, H);
  g.strokeStyle = "rgba(243,236,221,.22)"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i < 26; i++) { const y = 140 + rnd(i) * (fy - 200), sp = 900 + rnd(i * 2) * 900, x = W + 300 - ((t * sp * run + (1 - run) * 4.9 * sp * 0 + rnd(i * 3) * 2600) % 2600);
    g.globalAlpha = run; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90 + rnd(i * 5) * 200, y); g.stroke(); }
  g.globalAlpha = 1;
  // the flaws: cracks that chase along the ground and wall
  const cp = eo(span(t, 3.3, 4.9));
  g.strokeStyle = RED; g.lineCap = "round"; g.lineJoin = "round";
  for (let i = 0; i < 7; i++) { g.lineWidth = 9 - i; const y0 = fy - 30 - i * 95, y1 = fy - 10 - i * 70 + (rnd(i * 9) - 0.5) * 160;
    jag(-40, y0, lerp(700, 980, rnd(i * 4)) - i * 40, y1, 12, 46, i * 17, cp * (1 - 0.06 * i)); }
  const u = lerp(60, 132, grow), fx = lerp(1150, 1010, grow);
  floorShadow(fx, fy, u);
  fig(run > 0.5 ? runPose(t * 15) : mix(POSE.stand, POSE.hero, eo(span(t, 5.1, 5.5))), fx, fy, u);
  // ruler
  const rx = 1560; g.strokeStyle = PALE; g.lineWidth = 4; g.globalAlpha = grow;
  g.beginPath(); g.moveTo(rx, fy); g.lineTo(rx, fy - 6.9 * 132 * grow); g.stroke();
  for (let i = 1; i <= 10; i++) { const y = fy - (i / 10) * 6.9 * 132; if ((i / 10) > grow + 0.02) break;
    g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + (i % 5 === 0 ? 60 : 34), y); g.stroke(); txt(String(i), rx + 96, y, 34, PALE, { w: 700 }); }
  g.globalAlpha = 1;
  kline(t, [["X'XX", 3.26], ["XXXX", 3.7], ["XXXXXXX", 3.82], ["XXXX", 4.16], ["XX", 4.34]], 110, 130, 60, IVORY, { ls: 8, out: 5.1 });
  txt("FLAWS", 110, 260, 190, RED, { al: "left", a: span(t, 4.58, 4.63) * (1 - span(t, 4.95, 5.1)), sc: 0.8 + 0.2 * back(span(t, 4.58, 4.8)), rot: -0.03 });
  kline(t, [["XXXXX", 5.06], ["X'X", 5.24], ["XXXXXXXX", 5.42]], 110, 300, 58, IVORY, { ls: 8 });
  [["XXX", 5.72], ["XXXX", 5.98], ["XXXX", 6.18]].forEach(([s, tw], i) => txt(s, 110, 440 + i * 170, 190, GOLD, { al: "left", a: span(t, tw, tw + 0.05), sc: 0.75 + 0.25 * back(span(t, tw, tw + 0.2)), ls: -4 }));
}
function miniMe(x, y, r) { g.fillStyle = "#0e3138"; g.fillRect(x - r, y - r, r * 2, r * 2); const J = fig(POSE.stand, x, y + r * 0.86, r * 0.25, { mono: IVORY });
  g.strokeStyle = RED; g.lineWidth = r * 0.05; g.lineJoin = "round"; jag(x - r * 0.2, y - r * 0.3, x + r * 0.16, y + r * 0.36, 5, r * 0.09, 5); }
function s1c(t) {
  const z = 1 + 0.08 * span(t, 6.5, 8.3) + 1.55 * eio(span(t, 8.28, 10.0));
  fillAll(radial(960, 500, 1100, [[0, "#12333a"], [0.7, "#0a151c"], [1, INK]]));
  g.save(); g.translate(lerp(960, 1290, eio(span(t, 8.28, 10.0))), 500); g.scale(z, z); g.translate(-lerp(960, 1290, eio(span(t, 8.28, 10.0))), -500);
  g.strokeStyle = "rgba(232,184,74,.55)"; g.lineWidth = 10; archPath(960, 1300, 1500, 1500); g.stroke();
  const open = eo(span(t, 6.5, 6.85)) * (1 - 0.94 * span(t, 7.68, 7.78) * (1 - span(t, 7.9, 8.05)));
  const look = [Math.sin(t * 1.3) * 0.5 * (1 - span(t, 8.2, 8.5)), 0];
  for (const sx of [-1, 1]) eyeShape(960 + sx * 330, 500, 470, open, TEAL, look, t > 8.2 ? miniMe : null);
  g.strokeStyle = INK; g.lineWidth = 26; g.lineCap = "round";
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(960 + sx * 120, 300 - 20 * span(t, 7.36, 7.6)); g.lineTo(960 + sx * 560, 270 + 30 * span(t, 7.36, 7.6)); g.strokeStyle = "#06181b"; g.stroke(); }
  g.restore();
  kline(t, [["XXXXXX,", 6.5], ["XXXXXX,", 6.96]], 960, 120, 60, PALE, { al: "center", ls: 14, out: 8.3 });
  kline(t, [["XXX'X", 7.36], ["XXX", 7.6], ["XXX", 7.72, RED]], 960, 900, 170, IVORY, { al: "center", out: 8.35 });
  kline(t, [["X", 8.28], ["XXX", 8.84], ["XXX", 9.0], ["XX", 9.24], ["XX", 9.54], ["XX", 9.7], ["XXXX", 9.84, TEAL]], 960, 960, 84, IVORY, { al: "center", ls: 6, stroke: INK, lw: 14 });
  flash(span(t, 10.02, 10.2) * 0.9, INK);
}
const CRK = [[-0.5, -2.2, 6], [0.9, -2.6, 7], [1.6, -0.2, 6], [1.1, 1.9, 7], [-0.7, 2.4, 6], [-1.6, 0.6, 5], [-1.5, -1.1, 5], [0.2, -3.2, 6], [1.9, 1.0, 5], [-1.2, 3.0, 6]];
function mirrorCracks(cx, cy, k1, k2, glow) {
  g.lineCap = "round"; g.lineJoin = "round";
  CRK.forEach(([dx, dy, n], i) => { const p = i < 5 ? k1 * 0.6 + k2 * 0.4 : k2; if (p <= 0) return;
    if (glow > 0) { g.save(); g.strokeStyle = PALE; g.shadowColor = GOLD; g.shadowBlur = 40; g.lineWidth = 4 + glow * 16; g.globalAlpha = glow; jag(cx, cy, cx + dx * 110, cy + dy * 110, n, 26, i * 13, p); g.restore(); }
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 3; jag(cx, cy, cx + dx * 110, cy + dy * 110, n, 26, i * 13, p); });
}
function s1d(t) {
  const fy = 900, mx = 1250, mw = 440, mh = 740;
  const k1 = eo(span(t, 11.18, 11.32)), k2 = eo(span(t, 11.98, 12.12)), glow = ei(span(t, 12.1, 12.8));
  const z = 1 + 0.1 * span(t, 10.2, 12.8) + 0.25 * ei(span(t, 12.3, 12.8));
  g.save(); g.translate(mx, 520); g.scale(z, z); g.translate(-mx, -520);
  fillAll(INK);
  g.fillStyle = radial(mx, 520, 800, [[0, "rgba(40,28,62,.8)"], [1, "rgba(11,10,18,0)"]]); g.fillRect(-200, -200, W + 400, H + 400);
  g.strokeStyle = "rgba(232,184,74,.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-200, fy); g.lineTo(W + 200, fy); g.stroke();
  g.save(); archPath(mx, fy, mw, mh); g.clip();
  g.fillStyle = linear(mx - 220, fy - mh, mx + 220, fy, [[0, "#0e333b"], [1, "#050f13"]]); g.fillRect(mx - 300, fy - mh - 10, 600, mh + 20);
  fig(mir(mix(POSE.stand, POSE.bow, 0.6)), mx, fy - 14, 60, { pal: PAL_RF, a: 0.85 });
  mirrorCracks(mx, fy - 330, k1, k2, glow);
  g.restore();
  g.strokeStyle = GOLD; g.lineWidth = 16; archPath(mx, fy, mw, mh); g.stroke();
  floorShadow(640, fy, 70);
  fig(mix(mix(POSE.stand, POSE.bow, 0.6), POSE.startle, Math.max(k1 * (1 - span(t, 11.4, 11.9)), k2) * 0.5), 640, fy, 70);
  g.restore();
  flash(Math.exp(-(t - 11.18) * 9) * 0.5 * (t > 11.18)); flash(Math.exp(-(t - 11.98) * 9) * 0.6 * (t > 11.98));
  flash(ei(span(t, 12.45, 12.8)), PALE);
}

// ================= VERSE 1 OPENING (12.8 - 25.6): quiet, light ticks =================
function clapHands(x, y, s, ph) { const d = (0.5 + 0.5 * Math.cos(ph)) * s * 0.5;
  for (const sg of [-1, 1]) { g.save(); g.translate(x + sg * (s * 0.3 + d), y); g.rotate(sg * (0.1 + d / s * 0.45));
    g.fillStyle = "#1a0f02"; g.strokeStyle = PALE; g.lineWidth = 4; g.lineJoin = "round";
    g.beginPath(); g.roundRect(-s * 0.2, s * 0.5, s * 0.4, s * 3, s * 0.1); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-s * 0.36, -s * 0.5, s * 0.72, s * 1.15, s * 0.3); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-sg * s * 0.62, -s * 0.05, sg * s * 0.34, s * 0.55, s * 0.14); g.fill(); g.stroke(); g.restore(); }
}
function s2(t) {
  const sil = eio(span(t, 21.7, 23.2)), push = 1 + 0.05 * span(t, 12.8, 25.6) + 0.16 * ei(span(t, 24.6, 25.6));
  const fx = 800, fy = 900;
  g.save(); g.translate(fx, 560); g.scale(push, push); g.translate(-fx, -560);
  const sr = lerp(700, 400, eio(span(t, 18.2, 19.2)));
  fillAll("#1d1204");
  g.fillStyle = radial(980, 500, sr * 1.5, [[0, "#f3c958"], [0.45, "#b9831f"], [0.8, "#4a300b"], [1, "#1d1204"]]); g.fillRect(-200, -200, W + 400, fy + 200);
  for (let i = 0; i < 9; i++) { const x = 70 + i * 222, sh = 0.5 + 0.5 * Math.sin(t * 0.8 + i);
    g.fillStyle = linear(x, 0, x + 56, 0, [[0, "#6d4a10"], [0.35 + 0.2 * sh, "#ffe9a8"], [0.6, "#d9a431"], [1, "#5a3c0c"]]); g.globalAlpha = 0.55; g.fillRect(x, -200, 56, fy + 200); }
  g.globalAlpha = 1;
  // floor and ingots
  g.fillStyle = linear(0, fy, 0, H, [[0, "#3a2607"], [1, "#0d0802"]]); g.fillRect(-200, fy, W + 400, H);
  g.strokeStyle = PALE; g.lineWidth = 3; g.beginPath(); g.moveTo(-200, fy); g.lineTo(W + 200, fy); g.stroke();
  const ingot = (x, y, w) => { g.fillStyle = linear(x, y - 50, x, y, [[0, "#ffe9a8"], [0.3, "#e8b84a"], [1, "#8a5f18"]]); g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2 - 18, y - 48); g.lineTo(x - w / 2 + 18, y - 48); g.closePath(); g.fill(); g.strokeStyle = "#5a3c0c"; g.lineWidth = 2; g.stroke(); };
  for (const [bx, n] of [[190, 4], [1730, 5]]) for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) ingot(bx + (c - (n - r - 1) / 2) * 124, fy + 60 - r * 50 + 40, 118);
  // tallies (regrets), one per light tick
  const nt = Math.min(20, Math.max(0, lastHit(D.hat, t) - lastHit(D.hat, 15.5)));
  g.strokeStyle = "#8f1127"; g.lineCap = "round"; g.lineWidth = 9; g.globalAlpha = 1 - span(t, 18.1, 18.5);
  for (let i = 0; i < nt; i++) { const gi = Math.floor(i / 5), j = i % 5, x0 = 1340 + gi * 130, y0 = 150;
    g.beginPath(); if (j < 4) { g.moveTo(x0 + j * 24 + (rnd(i) - 0.5) * 6, y0); g.lineTo(x0 + j * 24 + (rnd(i * 2) - 0.5) * 8, y0 + 86); } else { g.moveTo(x0 - 16, y0 + 70); g.lineTo(x0 + 90, y0 + 14); } g.stroke(); }
  g.globalAlpha = 1;
  // gold dust
  for (let i = 0; i < 90; i++) { const x = (rnd(i) * 2100 + t * (10 + rnd(i * 7) * 22)) % 2100 - 90, y = (rnd(i * 3) * 900 + t * (8 + rnd(i * 5) * 16)) % 900;
    const tw = 0.3 + 0.7 * hat(t - rnd(i * 11) * 0.05) * (rnd(i * 13) > 0.5 ? 1 : 0.3); g.globalAlpha = (0.25 + 0.6 * tw) * (1 - sil * 0.8); g.fillStyle = PALE;
    const s = 2 + rnd(i * 17) * 4 + tw * 3; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.5, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.5, y); g.closePath(); g.fill(); }
  g.globalAlpha = 1;
  // mama
  const ma = span(t, 18.3, 18.9) * (1 - span(t, 21.3, 21.9));
  if (ma > 0) { const mp = mix(POSE.stand, POSE.reach, 0.75 + 0.1 * Math.sin(t * 4)); const J = fig(mp, 430 - (1 - eo(ma)) * 80, fy, 86, { pal: PAL_MA, a: ma });
    g.globalAlpha = ma; g.fillStyle = PAL_MA.hair; g.beginPath(); g.arc(430 - (1 - eo(ma)) * 80 + J.head[0] * 86 - 4, fy + J.head[1] * 86 - 52, 26, 0, TAU); g.fill(); g.globalAlpha = 1; }
  // dancer and shadow
  const shA = 1 - span(t, 18.0, 18.8);
  const dp = t < 18.4 ? dance(SEQ.S, t - 12.8, 0.35) : mix(mix(POSE.stand, POSE.crossX, span(t, 20.0, 20.5) * 0.8), POSE.bow, sil);
  if (shA > 0) { g.save(); g.globalAlpha = 0.5 * shA; g.fillStyle = "#1a0f02"; g.beginPath(); g.moveTo(fx - 90, fy + 6); g.lineTo(fx + 90, fy + 6); g.lineTo(1260, fy - 4); g.lineTo(1040, fy - 4); g.closePath(); g.fill(); g.restore();
    fig(mir(dp), 1150, fy - 6, 86, { mono: "#3d2807", a: shA }); }
  floorShadow(fx, fy, 64);
  // silence: the room goes dark around him
  if (sil > 0) { g.save(); g.globalAlpha = sil * 0.86; fillAll("#05040a"); g.restore();
    g.strokeStyle = IVORY; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const r = ((t - 21.7) * 60 + i * 190) % 760; g.globalAlpha = sil * 0.3 * (1 - r / 760) * (1 - span(t, 24.6, 25.2)); g.beginPath(); g.arc(fx, 640, r, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
  const raise = eio(span(t, 24.85, 25.5));
  const J = fig(mix(dp, POSE.stand, raise), fx, fy, 64);
  // soul and price tag
  const so = span(t, 20.2, 20.6) * (1 - span(t, 24.6, 25.3));
  if (so > 0) { const cx = fx + (J.neck[0] + J.hip[0]) / 2 * 64, cy = fy + lerp(J.neck[1], J.hip[1], 0.3) * 64, pr = 1 + 0.15 * Math.sin(t * 6);
    g.fillStyle = radial(cx, cy, 70 * pr, [[0, "rgba(255,255,255,.95)"], [0.25, "rgba(160,240,255,.7)"], [1, "rgba(160,240,255,0)"]]); g.globalAlpha = so; g.beginPath(); g.arc(cx, cy, 70 * pr, 0, TAU); g.fill();
    const ta = so * (1 - span(t, 21.9, 22.5)), sw = Math.sin(t * 5) * 0.25; g.globalAlpha = ta; g.strokeStyle = IVORY; g.lineWidth = 3; const tx = cx + 130 + Math.sin(sw) * 60, ty = cy + 90;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(tx, ty); g.stroke(); g.save(); g.translate(tx, ty); g.rotate(sw); g.fillStyle = IVORY; g.beginPath(); g.roundRect(-10, 0, 150, 70, 10); g.fill(); txt("$", 64, 37, 54, RED); g.restore(); g.globalAlpha = 1; }
  // applause
  const ap = eo(span(t, 21.0, 21.5)) * (1 - eio(span(t, 22.0, 22.7)));
  if (ap > 0) for (let i = 0; i < 11; i++) clapHands(110 + i * 170, H + 150 - ap * (300 + rnd(i) * 110), 78, t * 26 + i * 1.7);
  g.restore();
  // words
  kline(t, [["XXXXXXX", 12.85], ["XXXX", 13.3], ["XX", 13.34], ["XXXXXX", 13.38]], 100, 110, 64, IVORY, { ls: 6, out: 15.3, stroke: "rgba(29,18,4,.6)", lw: 10 });
  kline(t, [["XX", 13.74], ["X", 14.04], ["XXXX", 14.14], ["XXXX", 14.48], ["XX", 14.84], ["XXXX", 15.0, PALE]], 100, 190, 64, IVORY, { ls: 6, out: 15.3, stroke: "rgba(29,18,4,.6)", lw: 10 });
  kline(t, [["XXXXX", 15.3], ["XXXXX", 15.76], ["XX", 16.08], ["XX", 16.22], ["XXXXXXX", 16.4, "#ff6b7f"]], 100, 110, 64, IVORY, { ls: 6, out: 18.4, stroke: "rgba(29,18,4,.6)", lw: 10 });
  kline(t, [["XXXX", 16.74], ["XXX", 17.18], ["XXXXXXX", 17.36], ["X", 17.78], ["XXXX", 18.04]], 100, 190, 64, IVORY, { ls: 6, out: 18.4, stroke: "rgba(29,18,4,.6)", lw: 10 });
  kline(t, [["XXXX", 18.4], ["XXXX,", 19.26], ["XXX,", 19.76]], 1010, 180, 68, IVORY, { ls: 4, out: 21.7, stroke: "rgba(29,18,4,.6)", lw: 10 });
  kline(t, [["XXX'X", 20.08], ["XXXX", 20.28], ["XXXX", 20.42], ["XXXX", 20.56, "#a8f0ff"]], 1010, 270, 68, IVORY, { ls: 4, out: 21.7, stroke: "rgba(29,18,4,.6)", lw: 10 });
  kline(t, [["XXX", 20.88], ["XXXXXXXX", 21.2, PALE]], 1010, 360, 68, IVORY, { ls: 4, out: 21.7, stroke: "rgba(29,18,4,.6)", lw: 10 });
  kline(t, [["XXX", 21.66], ["XXX", 21.98]], 1080, 360, 50, IVORY, { ls: 10, out: 24.7 });
  const sa = span(t, 22.16, 22.5) * (1 - span(t, 24.4, 24.9));
  txt("SILENCE", 1330, 480, 130, IVORY, { a: sa, ls: 16 + (t - 22.16) * 14, w: 300 });
  kline(t, [["XXXXXX", 22.58], ["XXX", 22.9]], 1080, 620, 50, IVORY, { ls: 10, out: 24.7 });
  kline(t, [["XXXX", 23.24], ["X", 23.58], ["XXXXXXX", 23.8], ["XXXX", 24.18]], 1080, 700, 50, IVORY, { ls: 10, out: 24.7 });
  kline(t, [["X", 24.88], ["XXXX", 25.2]], 1080, 480, 110, RED, { out: 25.62 });
  if (t < 14.6) { shards(t, 12.8, 1150, 480, 70, 3); flash((1 - span(t, 12.8, 13.5)) * 0.95, PALE); }
}

// ================= VERSE 1 MAIN (25.6 - 54.4): full beat =================
function s3a(t, m) { // kings fall
  fillAll(radial(960, 420, 1300, [[0, "#c22a45"], [0.7, "#8c1830"], [1, "#4a0a1a"]]));
  sunburst(960, 780, 18, m * 0.08, "#000", 0.07);
  const fy = 800; g.fillStyle = "#2a0610"; g.fillRect(-200, fy, W + 400, H);
  for (let i = 0; i < 5; i++) { const ti = 25.84 + i * 0.13, k = bounce(span(t, ti, ti + 0.5)), x = 330 + i * 270, s = 86 + kick(t) * 3;
    g.save(); g.translate(x + 95, fy); g.rotate(k * Math.PI / 2 * 0.96); g.translate(-95, 0); piece(s, "#17040a", false); g.restore();
    // crown (cross) knocked off
    const c = span(t, ti, ti + 0.9), cx = x + c * 150, cy = fy - 380 - Math.sin(c * Math.PI) * 190 + c * c * 340; g.save(); g.translate(cx, Math.min(cy, fy - 30)); g.rotate(c * 5);
    g.fillStyle = GOLD; g.fillRect(-8, -40, 16, 78); g.fillRect(-28, -22, 56, 15); g.restore(); }
  floorShadow(1740, 1000, 44); fig(mix(POSE.stand, POSE.crossX, 0.8), 1740, 1000 + kick(t) * 5, 44);
  kline(t, [["X", 0], ["XXXX", 0]], 110, 96, 54, PALE, { ls: 10 });
  kline(t, [["XXXXX", 25.4], ["XXXX", 25.82], ["XXXXX", 26.04]], 110, 220, 170, IVORY, { ls: -4 });
  kline(t, [["XXX", 26.36], ["X", 26.8], ["XXX", 27.02], ["XX", 27.34], ["X", 27.64], ["XXXX", 27.8]], 1160, 940, 58, PALE, { ls: 8 });
}
function s3b(t, m) { // queens trade crowns
  fillAll(radial(960, 480, 1300, [[0, "#17606a"], [0.7, "#0d3a42"], [1, "#061c21"]]));
  sunburst(1500, 560, 14, -m * 0.1, "#fff", 0.035);
  const fy = 860; g.fillStyle = "#04151a"; g.fillRect(-200, fy, W + 400, H);
  for (let i = 0; i < 3; i++) { const x = 300 + i * 290; g.save(); g.translate(x, fy); piece(84 + kick(t) * 3, "#04151a", false); g.restore();
    const ti = 28.92 + i * 0.16, k = eio(span(m, ti, ti + 0.75)), cx = lerp(x, 1500, k), cy = lerp(fy - 400, 540, k) - Math.sin(k * Math.PI) * 260;
    if (k < 1) { g.save(); g.translate(cx, cy); g.rotate(k * 3); crown(0, 0, 62 * (1 - k * 0.6), GOLD); g.restore(); } }
  // coins
  const nc = Math.floor(27 * span(m, 29.5, 30.9));
  for (let i = 0; i < nc; i++) { const st = i % 3, lv = Math.floor(i / 3), x = 1340 + st * 160, y = fy - 14 - lv * 26;
    g.fillStyle = "#8a5f18"; g.beginPath(); g.ellipse(x, y + 10, 70, 20, 0, 0, TAU); g.fill(); g.fillStyle = linear(x - 70, 0, x + 70, 0, [[0, "#c9962f"], [0.4, PALE], [1, "#c9962f"]]); g.beginPath(); g.ellipse(x, y, 70, 20, 0, 0, TAU); g.fill(); }
  // six figures
  const digs = "250000"; let s = "$";
  for (let i = 0; i < 6; i++) { const lock = 30.18 + i * 0.13; s += (t >= lock ? digs[i] : String(Math.floor(rnd(i * 7 + Math.floor(t * 30)) * 10))) + (i === 2 ? "," : ""); }
  txt(s, 1480, 400, 120, PALE, { a: span(t, 29.9, 30.1), sc: 1 + kick(t) * 0.04, ls: 2 });
  kline(t, [["XXXX", 28.08], ["XXXXXX", 28.52]], 110, 130, 130, IVORY, { ls: -3 });
  kline(t, [["XXXXX", 28.92], ["XXXXXX", 29.28, GOLD]], 110, 270, 130, IVORY, { ls: -3 });
  kline(t, [["XXX", 29.88], ["X", 29.96], ["XXX-XXXXXX", 30.18], ["XXXX", 30.98]], 1480, 500, 46, IVORY, { al: "center", ls: 6 });
}
function s3c(t, m) { // pray
  fillAll(radial(960, 300, 1300, [[0, "#4a2f6e"], [0.6, "#241634"], [1, "#0d0916"]]));
  g.save(); g.translate(960, -260); for (let i = 0; i < 9; i++) { g.save(); g.rotate((i - 4) * 0.2 + Math.sin(m * 0.7 + i) * 0.03); g.fillStyle = linear(0, 0, 0, 1500, [[0, "rgba(247,227,168,.42)"], [1, "rgba(247,227,168,0)"]]);
    g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(70, 1500); g.lineTo(-70, 1500); g.closePath(); g.fill(); g.restore(); } g.restore();
  const fy = 900; g.fillStyle = "#08060e"; g.fillRect(-200, fy, W + 400, H);
  g.save(); g.translate(360, fy); g.rotate(Math.PI / 2 * 0.96); g.translate(-95, 0); piece(80, "#120b1d", true); g.restore();
  g.save(); g.translate(1640, fy); g.rotate(-Math.PI / 2 * 0.96); g.translate(95, 0); piece(80, "#120b1d", false); g.restore();
  g.save(); g.translate(1250, fy - 12); g.rotate(0.5); crown(0, 0, 44, "#6d5320"); g.restore();
  floorShadow(960, fy, 80); fig(mix(POSE.stand, POSE.kneel, eio(span(t, 31.3, 32.0))), 960, fy, 80, { sy: 1 - kick(t) * 0.02, pal: { ...PAL_ME, shoe: PAL_ME.legs } });
  kline(t, [["X", 31.3], ["XXX'X", 31.62], ["XXXXX", 31.82], ["XXXX,", 32.06]], 960, 130, 76, IVORY, { al: "center", ls: 8 });
  kline(t, [["X", 32.6], ["XXXX", 33.2], ["XXXX", 33.36, GOLD], ["XXX", 33.66], ["XXXX", 34.0]], 960, 250, 118, IVORY, { al: "center" });
}
function s3d(t, m) { // xxx xxxxxxx xxxx xxx xxxx
  const slam = span(t, 36.16, 36.3), cy = 720;
  fillAll(linear(0, 0, 0, H, [[0, "#0d0b16"], [0.66, "#1a0d1c"], [1, lerp(0, 1, slam) > 0.5 ? "#7a1226" : "#4a0d1c"]]));
  g.strokeStyle = "rgba(224,54,79,.5)"; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = i * 52 - 30, h = 60 + rnd(i) * 150 + kick(t) * 30; g.beginPath(); g.moveTo(x, H + 10); g.lineTo(x + 26, H - h); g.lineTo(x + 52, H + 10); g.stroke(); }
  const fx = lerp(420, 960, span(m, 34.3, 36.0)), slip = Math.sin(span(t, 35.16, 35.9) * Math.PI);
  g.strokeStyle = PALE; g.lineWidth = 5; g.beginPath(); g.moveTo(-200, cy - 14); g.quadraticCurveTo(fx, cy + 30, W + 200, cy - 14); g.stroke();
  const wp = mix(walkPose(m * 9), POSE.tee, 0.6); wp.lean = 26 * slip * Math.sin(t * 16); wp.aL[0] -= 30 * slip; wp.aR[0] += 30 * slip;
  fig(slam > 0 ? mix(wp, POSE.startle, eo(slam)) : wp, fx, cy + 8, 62);
  for (let i = 0; i < 9; i++) { const k = bounce(span(t, 36.12 + i * 0.012, 36.42 + i * 0.012)), x = 960 + (i - 4) * 86, y = lerp(-1150, 0, k);
    g.fillStyle = linear(x - 11, 0, x + 11, 0, [[0, "#3a3d4a"], [0.5, "#c8ccd8"], [1, "#2a2c36"]]); g.fillRect(x - 11, y + 150, 22, cy - 100); }
  const k0 = bounce(span(t, 36.12, 36.42)); g.fillStyle = "#2a2c36"; g.fillRect(960 - 400, lerp(-1150, 0, k0) + 130, 800, 34); g.fillRect(960 - 400, lerp(-1150, 0, k0) + cy + 30, 800, 34);
  kline(t, [["XX", 34.3], ["XXX", 34.86], ["XXX", 34.98], ["XXXXXXX", 35.16, RED]], 110, 130, 110, IVORY, { ls: -2 });
  kline(t, [["XXXX", 35.54], ["XXX", 35.96]], 110, 250, 60, PALE, { ls: 10 });
  txt("CAGE", 1560, 420, 210, IVORY, { a: span(t, 36.16, 36.2), sc: 0.7 + 0.3 * back(span(t, 36.16, 36.4)) });
  flash(Math.exp(-(t - 36.16) * 8) * 0.55 * (t > 36.16), RED);
}
function s3e(t, m) { // xxxxxx xxxx x xxxxx
  fillAll("#07070a");
  const y0 = 230, y1 = 850, sc = m * 620;
  g.fillStyle = linear(0, y0, 0, y1, [[0, "#3b2a12"], [0.5, "#6a4a1c"], [1, "#2a1c0a"]]); g.fillRect(-200, y0, W + 400, y1 - y0);
  // parallax skyline inside the frames
  for (let l = 0; l < 2; l++) { g.fillStyle = l ? "#1c1206" : "#3a2810"; for (let i = 0; i < 26; i++) { const w = 90 + rnd(i + l * 40) * 110, x = ((i * 170 - sc * (0.25 + l * 0.35)) % 4420 + 4420) % 4420 - 300, h = 120 + rnd(i * 3 + l * 9) * (220 - l * 60);
    g.fillRect(x, y1 - 70 - h, w, h + 70); } }
  g.fillStyle = "#120c04"; g.fillRect(-200, y1 - 74, W + 400, 74);
  floorShadow(960, y1 - 74, 58); fig(runPose(m * 15), 960, y1 - 74 - Math.abs(Math.sin(m * 15)) * 12, 58);
  // frame dividers and sprockets
  g.fillStyle = "#07070a"; for (let i = -1; i < 4; i++) { const x = ((i * 720 - sc) % 2880 + 2880) % 2880 - 400; g.fillRect(x, y0, 30, y1 - y0); }
  g.fillRect(-200, y0 - 90, W + 400, 90); g.fillRect(-200, y1, W + 400, 90);
  g.fillStyle = "#e9e2d0"; for (let i = 0; i < 30; i++) { const x = ((i * 90 - sc) % 2700 + 2700) % 2700 - 300; g.beginPath(); g.roundRect(x, y0 - 66, 46, 42, 8); g.fill(); g.beginPath(); g.roundRect(x, y1 + 24, 46, 42, 8); g.fill(); }
  g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const x = rnd(Math.floor(t * 30) * 7 + i) * W; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 6, y1); g.stroke(); }
  // credits that never finish rolling
  const ca = span(t, 39.0, 39.3);
  if (ca > 0) { g.save(); g.globalAlpha = ca; g.fillStyle = "rgba(7,7,10,.86)"; g.fillRect(1250, y0, 520, y1 - y0); g.beginPath(); g.rect(1250, y0, 520, y1 - y0); g.clip();
    const off = ((m - 39) * 150) % 120; for (let i = 0; i < 12; i++) { const y = y0 + 40 + i * 60 - off + (off > 100 ? (off - 100) * 6 : 0), w = 120 + rnd(i * 3) * 260; g.fillStyle = i % 3 === 0 ? PALE : "rgba(243,236,221,.6)"; g.fillRect(1510 - w / 2, y, w, i % 3 === 0 ? 20 : 12); }
    g.restore(); }
  kline(t, [["X'X", 37.28], ["XXXXXX", 37.78], ["XXXX", 38.12], ["X", 38.44], ["XXXXX,", 38.6, GOLD]], 110, 80, 84, IVORY, { ls: 2 });
  kline(t, [["XXX", 39.1], ["XXX", 39.6], ["XXXXXXX", 39.78], ["XXXXX", 40.16, RED], ["XXXX", 40.46]], 1810, 1000, 84, IVORY, { al: "right", ls: 2 });
}
function s3f(t, m) { // xxxx xxx xxx xxx xxxxx
  fillAll(radial(960, 540, 1300, [[0, "#f6efdf"], [1, "#d9cdb3"]]));
  const px0 = 300, px1 = 1620, py0 = 250, py1 = 860, cut = 1345;
  const cr = lerp(px1, cut, back(span(t, 41.42, 41.68))), fall = span(t, 43.28, 44.0);
  const pals = [mono("#3b2b4a"), mono("#274a52"), mono("#5a2a35"), mono("#3d3a2a")], poses = [POSE.hero, POSE.wave1, POSE.pointR, POSE.discoL];
  const photo = (x0, x1, me) => { g.save(); g.beginPath(); g.rect(x0, py0, x1 - x0, py1 - py0); g.clip();
    g.fillStyle = linear(0, py0, 0, py1, [[0, "#e7c873"], [1, "#c98f3c"]]); g.fillRect(px0, py0, px1 - px0, py1 - py0); sunburst(960, py1, 16, 0.1, "#fff", 0.14, 1400);
    g.fillStyle = "#8a5a22"; g.fillRect(px0, py1 - 60, px1 - px0, 60);
    if (!me) for (let i = 0; i < 4; i++) fig(mix(POSE.stand, poses[i], 0.8 + 0.2 * Math.sin(m * 7.85 + i)), 450 + i * 255, py1 - 40, 60, { pal: { ...PAL_RF, top: ["#7a4bb0", "#2f9aa6", "#c2475b", "#6f7a3a"][i], legs: "#2c2438", shoe: INK, skin: "#f0d9c0", hair: INK } });
    else fig(mix(POSE.stand, t > 41.6 ? POSE.startle : POSE.upV, 0.8), 1480, py1 - 40, 60);
    g.restore(); };
  g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(px0 - 6, py0 + 14, cut - px0 + 36, py1 - py0 + 30);
  g.fillStyle = "#fff"; g.fillRect(px0 - 22, py0 - 22, (fall > 0 ? cut : px1) - px0 + 44, py1 - py0 + 44); photo(px0, fall > 0 ? cut : px1, false);
  if (fall <= 0) photo(cut, px1, true);
  else { g.save(); g.translate(cut + 20, py1); g.translate(fall * 160, ei(fall) * 900); g.rotate(ei(fall) * 0.9); g.translate(-cut - 20, -py1);
    g.fillStyle = "#fff"; g.fillRect(cut, py0 - 22, px1 - cut + 22, py1 - py0 + 44); photo(cut, px1, true); g.restore(); }
  // dimmed outside of crop, crop frame and thirds
  const ck = span(t, 41.42, 41.5);
  if (fall <= 0) { g.fillStyle = `rgba(11,10,18,${0.6 * ck})`; g.fillRect(cr, py0, px1 - cr, py1 - py0); }
  g.strokeStyle = INK; g.lineWidth = 3; g.globalAlpha = 0.5; for (const f of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(lerp(px0, cr, f), py0); g.lineTo(lerp(px0, cr, f), py1); g.moveTo(px0, lerp(py0, py1, f)); g.lineTo(cr, lerp(py0, py1, f)); g.stroke(); }
  g.globalAlpha = 1; g.lineWidth = 12; g.lineCap = "square";
  for (const [x, y, sx, sy] of [[px0, py0, 1, 1], [cr, py0, -1, 1], [px0, py1, 1, -1], [cr, py1, -1, -1]]) { g.beginPath(); g.moveTo(x + sx * 70, y); g.lineTo(x, y); g.lineTo(x, y + sy * 70); g.stroke(); }
  g.lineWidth = 3; g.strokeRect(px0, py0, cr - px0, py1 - py0);
  kline(t, [["XXXX", 40.9], ["XXX'", 41.2], ["XXXX", 41.42, RED], ["XXX", 41.66], ["XXX", 41.84], ["XXX", 42.02], ["XXXXX", 42.18]], 960, 120, 84, INK, { al: "center", ls: -1 });
  kline(t, [["XX", 42.52], ["XXX", 42.84], ["XXXX", 43.0], ["XXXX", 43.28, RED], ["XXXXXXX", 43.58, RED]], 960, 985, 84, INK, { al: "center", ls: 4 });
}
function s3g(t, m) { // truth / hate / fake love
  fillAll(radial(700, 500, 1400, [[0, "#1a515c"], [0.7, "#0e3138"], [1, "#06181b"]]));
  const fy = 940; g.fillStyle = "#04151a"; g.fillRect(-200, fy, W + 400, H);
  const hk = span(t, 45.38, 45.5);
  // hearts
  const loud = span(t, 46.32, 47.0);
  for (let i = 0; i < 22; i++) { const ti = 45.86 + i * 0.045, k = back(span(t, ti, ti + 0.2)); if (k <= 0) continue;
    const x = lerp(1000, 1850, rnd(i * 3)) - loud * rnd(i * 5) * 500, y = lerp(140, 900, rnd(i * 7)), s = (46 + rnd(i * 11) * 60) * k * (1 + 0.25 * kick(t) + 0.12 * Math.sin(t * 14 + i) + loud * 0.9);
    g.fillStyle = i % 4 === 0 ? "#ff6b7f" : RED; heart(x, y, s); g.fill();
    g.strokeStyle = INK; g.lineWidth = s * 0.1; g.lineCap = "round"; g.beginPath(); g.moveTo(x - s * 0.5, y - s * 0.4); g.lineTo(x - s * 0.15, y - s * 0.22); g.moveTo(x + s * 0.5, y - s * 0.4); g.lineTo(x + s * 0.15, y - s * 0.22);
    g.moveTo(x - s * 0.3, y + s * 0.2); g.quadraticCurveTo(x, y + s * 0.42, x + s * 0.3, y + s * 0.2); g.stroke(); }
  floorShadow(380, fy, 68); fig(mix(POSE.stand, hk > 0 ? POSE.startle : POSE.reach, 0.85), 380, fy, 68, { sy: 1 - kick(t) * 0.02 });
  // speech bubble
  const bk = back(span(t, 43.96, 44.2)); g.save(); g.translate(620, 420); g.scale(bk, bk);
  g.fillStyle = IVORY; g.beginPath(); g.roundRect(0, -250, 520, 220, 40); g.fill(); g.beginPath(); g.moveTo(40, -40); g.lineTo(-60, 60); g.lineTo(130, -40); g.closePath(); g.fill();
  kline(t, [["XXXX", 43.96], ["XXXXX", 44.52]], 260, -140, 76, INK, { al: "center" });
  if (hk > 0) { g.save(); g.translate(260, -140); g.rotate(-0.2); const ss = lerp(2.6, 1, eo(hk)); g.scale(ss, ss); g.strokeStyle = RED; g.lineWidth = 12; g.strokeRect(-210, -84, 420, 168); txt("HATE", 0, 6, 150, RED); g.restore(); }
  g.restore();
  kline(t, [["XXXX", 44.9], ["XXXX", 45.06], ["XX", 45.24]], 660, 500, 54, PALE, { ls: 10 });
  kline(t, [["XXX", 45.62], ["XXX", 45.76]], 1430, 420, 54, IVORY, { al: "center", ls: 10, stroke: INK, lw: 10 });
  kline(t, [["XXXX", 45.86], ["XXXX", 46.1]], 1400, 540, 130, IVORY, { al: "center", stroke: INK, lw: 22 });
  txt("LOUDER", 1400, 720, 100, IVORY, { a: span(t, 46.32, 46.37), sc: 0.8 + 0.5 * loud, stroke: INK, lw: 20 });
}
function polaroid(x, y, rot, k, icon) { if (k <= 0) return; g.save(); g.translate(x, y - (1 - eo(k)) * 60); g.rotate(rot); g.globalAlpha *= clamp(k * 3);
  g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(-92, -100, 200, 240); g.fillStyle = IVORY; g.fillRect(-100, -110, 200, 240); g.fillStyle = "#1a1326"; g.fillRect(-84, -94, 168, 168);
  if (icon === 0) { g.save(); g.translate(0, 60); piece(34, GOLD, true); g.restore(); }
  if (icon === 1) crown(0, 20, 52, GOLD);
  if (icon === 2) { g.fillStyle = "#c8ccd8"; for (let i = -2; i <= 2; i++) g.fillRect(i * 30 - 5, -80, 10, 140); }
  if (icon === 3) { g.fillStyle = RED; heart(0, -10, 50); g.fill(); }
  g.fillStyle = RED; g.beginPath(); g.arc(0, -108, 13, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.arc(-4, -112, 4, 0, TAU); g.fill(); g.restore(); }
function s3h(t, m) { // xxxxx xxxx xxx x xxxxxx / xxx xx xxx X xxxxx xx
  const calm = span(t, 51.0, 51.4);
  fillAll(radial(700, 430, 1300, [[0, "#3a2552"], [0.6, "#1b1328"], [1, INK]]));
  const gold = eo(span(t, 47.88, 48.3));
  sunburst(700, 520, 20, m * 0.12, GOLD, 0.2 * gold * (1 - calm * 0.6));
  const fy = 1000; g.fillStyle = "#07060c"; g.fillRect(-200, fy, W + 400, H);
  floorShadow(700, fy, 104);
  fig(mix(POSE.stand, POSE.hero, eio(span(t, 47.9, 48.4))), 700, fy, 104, { scar: eo(span(t, 47.3, 47.8)), gold, sy: 1 - kick(t) * 0.02 });
  const la = 1 - span(t, 49.9, 50.2);
  if (la > 0) [48.5, 49.04, 49.38, 49.7].forEach((ti, i) => { const k = bounce(span(t, ti, ti + 0.4)); if (t < ti) return; const turn = eo(span(t, ti + 0.35, ti + 0.7));
    txt("L", 1200 + i * 170, lerp(-200, 880 - i * 120, k), 230, turn > 0.5 ? GOLD : RED, { a: la, rot: (1 - k) * 0.6 }); });
  [[50.02, 1180, 330, -0.1, 0], [50.56, 1420, 300, 0.07, 1], [50.9, 1660, 350, -0.05, 2], [51.36, 1300, 640, 0.09, 3]].forEach(([ti, x, y, r, ic]) => polaroid(x, y, r, span(t, ti, ti + 0.25), ic));
  kline(t, [["XXXXX", 47.24], ["XXXX", 47.4, RED]], 1150, 110, 100, IVORY, { out: 50.0 });
  kline(t, [["XXX", 47.62], ["X", 47.8], ["XXXXXX", 47.88, GOLD], ["XX", 48.14], ["XX", 48.3]], 1150, 210, 70, IVORY, { out: 50.0 });
  kline(t, [["XXXXX", 48.5], ["X", 49.04, RED], ["XXX", 49.22], ["X", 49.38], ["XXXXXXXX", 49.5, GOLD], ["XX", 49.7], ["XX", 49.88]], 1040, 1010, 48, IVORY, { out: 50.0, ls: 4 });
  kline(t, [["X", 50.02], ["XXX'X", 50.56], ["XXXXXXX,", 50.68]], 1120, 110, 78, IVORY, {});
  kline(t, [["X", 51.12], ["XXXX", 51.24], ["XXX", 51.36, RED], ["XX", 51.58], ["XXX", 51.66], ["X", 51.78], ["XXXXX", 51.9, GOLD], ["XX", 52.14]], 1120, 920, 66, IVORY, {});
}
function s3j(t) { // xx xxx xxxx xxxxxx, I'd still pivot (break: three single low hits)
  fillAll(radial(960, 500, 1300, [[0, "#20163a"], [1, INK]]));
  const tilt = lerp(0, 0.16, eo(span(t, 52.3, 52.8))) * (1 - eo(span(t, 53.6, 53.9)));
  g.save(); g.translate(960, 860); g.rotate(tilt);
  for (let r = 0; r < 6; r++) for (let c = -7; c < 7; c++) { const z0 = 1 + r * 0.5, z1 = 1 + (r + 1) * 0.5, y0 = 300 / z0 - 240, y1 = 300 / z1 - 240;
    g.fillStyle = (r + c) & 1 ? "#3b2b5c" : "#120c1f"; g.beginPath(); g.moveTo(c * 320 / z0, y0); g.lineTo((c + 1) * 320 / z0, y0); g.lineTo((c + 1) * 320 / z1, y1); g.lineTo(c * 320 / z1, y1); g.closePath(); g.fill(); }
  const s1 = eio(span(t, 52.79, 53.15)), s2 = eio(span(t, 53.59, 53.95));
  const sx = Math.cos((s1 + s2) * Math.PI), p = mix(mix(POSE.low, POSE.lungeR, s1), POSE.hero, s2);
  g.rotate(-tilt * 0.6); floorShadow(0, -60, 84); fig(p, 0, -60, 84, { sx: Math.abs(sx) < 0.12 ? 0.12 : sx, scar: 1, gold: 1 });
  g.restore();
  for (const th of [52.79, 53.59]) { const k = t - th; if (k > 0 && k < 0.6) { g.strokeStyle = PALE; g.globalAlpha = 1 - k / 0.6; g.lineWidth = 8 * (1 - k / 0.6); g.beginPath(); g.ellipse(960, 800, 120 + k * 900, 30 + k * 220, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; } }
  kline(t, [["XX", 52.26], ["XXX", 52.42], ["XXXX", 52.52], ["XXXXXX,", 52.7, RED]], 960, 120, 96, IVORY, { al: "center" });
  kline(t, [["XXXX", 53.0], ["X'X", 53.1], ["XXXXX", 53.22]], 960, 225, 60, PALE, { al: "center", ls: 10 });
  txt("PIVOT", 1480, 520, 200, GOLD, { a: span(t, 53.38, 53.42), sx: Math.cos(eo(span(t, 53.38, 53.9)) * TAU), sc: 0.8 + 0.2 * back(span(t, 53.38, 53.6)) });
  const sk = eo(span(t, 53.76, 54.38)); if (sk > 0) { g.fillStyle = "#fff"; g.shadowColor = TEAL; g.shadowBlur = 40; g.fillRect(960 - 3 - sk * 4, 540 - sk * 700, 6 + sk * 8, sk * 1400); g.shadowBlur = 0; }
}

// ================= HOOK x2 (54.4 - 79.172): loudest part, full dance =================
function stage(t, m, o = {}) {
  const lo = env("low", t), cx = 960, fy = 900;
  g.fillStyle = linear(0, 0, 0, H, [[0, "#2c1638"], [0.8, "#5a1d3a"], [1, "#12091a"]]); g.fillRect(-200, -200, cx + 200, H + 400);
  g.fillStyle = linear(0, 0, 0, H, [[0, "#0b2f38"], [0.8, "#12616a"], [1, "#061317"]]); g.fillRect(cx, -200, W, H + 400);
  for (let i = 0; i < 7; i++) { const s = ((m * 0.35 + i / 7) % 1), w = 300 + s * 2600, a = (1 - s) * (0.25 + 0.5 * lo);
    g.save(); g.beginPath(); g.rect(-200, -200, cx + 200, H + 400); g.clip(); g.strokeStyle = GOLD; g.globalAlpha = a; g.lineWidth = 3 + s * 14; archPath(cx, fy + s * 500, w, w * 1.25); g.stroke(); g.restore();
    g.save(); g.beginPath(); g.rect(cx, -200, W, H + 400); g.clip(); g.strokeStyle = TEAL; g.globalAlpha = a; g.lineWidth = 3 + s * 14; archPath(cx, fy + s * 500, w, w * 1.25); g.stroke(); g.restore(); }
  g.fillStyle = "#0a0712"; g.fillRect(-200, fy, cx + 200, H); g.fillStyle = "#04151a"; g.fillRect(cx, fy, W, H);
  for (let i = 0; i < 48; i++) { const x = i * 40 + 6, hgt = 12 + 150 * env(i % 3 === 0 ? "low" : i % 3 === 1 ? "onset_strength" : "high", t - Math.abs(i - 23.5) * 0.012) * (0.5 + rnd(i));
    g.fillStyle = x < cx ? GOLD : TEAL; g.globalAlpha = 0.85; g.fillRect(x, fy + 8, 28, hgt * 0.8); } g.globalAlpha = 1;
  if (!o.noSeam) { g.fillStyle = "#fff"; g.shadowColor = "#fff"; g.shadowBlur = 30 + 40 * kick(t); g.fillRect(cx - 4, -200, 8, H + 400); g.shadowBlur = 0; }
}
function dancer(seq, m, x, gy, u, o = {}) {
  const p = (mm) => { const q = o.mirror ? mir(dance(seq, mm)) : dance(seq, mm), gv = 0.5 - 0.5 * Math.cos(TAU * mm / 0.8);
    q.lL = [q.lL[0] - 5 * gv, q.lL[1] + 13 * gv]; q.lR = [q.lR[0] + 5 * gv, q.lR[1] - 13 * gv]; q.head += 5 * gv * (o.mirror ? -1 : 1); return q; };
  if (o.trail) for (const [dt, a] of [[0.14, 0.14], [0.07, 0.28]]) fig(p(m - dt), x, gy, u, { mono: o.trail, a });
  floorShadow(x, gy, u);
  return fig(p(m), x, gy, u, { ...o, sy: 1 - kick(o.t ?? m) * 0.03 });
}
function h1(t, m) {
  stage(t, m);
  dancer(SEQ.A, m, 620, 900, 76, { trail: GOLD, t }); dancer(SEQ.A, m, 1300, 900, 76, { pal: PAL_RF, mirror: true, trail: TEAL, t });
  const o = 57.66;
  kline(t, [["XXXXXX,", 54.4]], 910, 120, 120, IVORY, { al: "right", ls: -3, out: o });
  g.save(); g.translate(1010, 0); kline(t, [["XXXXXX", 54.42]], 0, 120, 120, "#d8f4ff", { al: "left", ls: -3, out: o }); g.restore();
  kline(t, [["XX", 55.04], ["XXX", 55.2], ["XXXX", 55.4]], 910, 215, 54, PALE, { al: "right", ls: 10, out: o });
  kline(t, [["XXXX", 55.88], ["XX", 56.32], ["XXX", 56.6], ["XXX'", 56.82]], 1010, 215, 54, "#d8f4ff", { al: "left", ls: 10, out: o });
  const up = eo(span(t, 57.08, 57.6)), dn = eo(span(t, 57.42, 57.66));
  txt("RISE", 250, 520 - up * 200, 130, GOLD, { a: span(t, 57.08, 57.12) });
  txt("FALL", 1680, 400 + dn * 240, 130, "#d8f4ff", { a: span(t, 57.42, 57.46), rot: dn * 0.25 });
}
function h2(t, m) { // crew
  fillAll(radial(960, 620, 1300, [[0, "#3a2552"], [0.7, "#1b1328"], [1, INK]]));
  sunburst(960, 620, 24, m * 0.25, GOLD, 0.16 + 0.2 * env("low", t));
  sunburst(960, 620, 24, m * 0.25 + 0.13, RED, 0.1);
  kline(t, [["XXX", 60.1], ["XXXX", 60.38], ["XXXX", 60.62]], 960, 330, 240, GOLD, { al: "center", ls: -6 });
  const fy = 930; g.fillStyle = "#07060c"; g.fillRect(-200, fy - 60, W + 400, H);
  g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(-200, fy - 60); g.lineTo(W + 200, fy - 60); g.stroke();
  const tint = [{ ...PAL_RF }, { ...PAL_RF, top: "#7a6cf0", legs: "#b4a8ff" }];
  for (const [dx, u, dy, d, pi] of [[-640, 50, -70, 0.12, 1], [640, 50, -70, 0.12, 1], [-340, 62, -34, 0.06, 0], [340, 62, -34, 0.06, 0]])
    dancer(SEQ.B, m - d, 960 + dx, fy + dy, u, { pal: tint[pi], mirror: dx > 0, t });
  dancer(SEQ.B, m, 960, fy + 10, 80, { trail: GOLD, t });
  kline(t, [["X'XX", 57.66], ["XXXX", 58.12], ["XXXXXXX", 58.22], ["XXXX", 58.56], ["XX", 58.76], ["XXXXX,", 59.04, RED]], 960, 90, 76, IVORY, { al: "center", ls: 4, out: 60.0, stroke: INK, lw: 12 });
  kline(t, [["XXXXX", 59.42], ["X'X", 59.6], ["XXXXXXXX", 59.82]], 960, 1020, 60, PALE, { al: "center", ls: 12 });
}
function h3(t, m, o = {}) { // eyes
  fillAll(radial(960, 430, 1300, o.duo ? [[0, "#17606a"], [0.7, "#0d3a42"], [1, "#061c21"]] : [[0, "#5a1d3a"], [0.7, "#2c1638"], [1, INK]]));
  const bl = 1 - 0.9 * snare(t) * (snare(t) > 0.5 ? 1 : snare(t) * 2), T0 = o.t0;
  const lk = [Math.sin(m * 3.9) * 0.9, Math.cos(m * 3.9) * 0.6];
  for (const sx of [-1, 1]) eyeShape(960 + sx * 450, 400, 640, bl * (1 + 0.1 * kick(t)), o.duo ? GOLD : TEAL, lk, miniMe);
  const fy = 960; g.fillStyle = "#07060c"; g.fillRect(-200, fy - 40, W + 400, H);
  if (o.duo) { const dx = lerp(330, 150, eio(span(t, 75.6, 77.4)));
    dancer(SEQ.C, m, 960 - dx, fy, 76, { trail: GOLD, t, scar: 1, gold: 1 }); dancer(SEQ.C, m, 960 + dx, fy, 76, { pal: PAL_RF, mirror: true, trail: TEAL, t, scar: 1, gold: 1 });
    g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(958, 560, 4, 400); }
  else dancer(SEQ.C, m, 960, fy, 84, { trail: GOLD, t });
  kline(t, [["MIRROR,", T0], ["MIRROR,", T0 + 0.4]], 960, 70, 54, PALE, { al: "center", ls: 14, out: T0 + 3.2 });
  kline(t, [["XXX'X", T0 + 0.8], ["XXX", T0 + 1.14]], 90, 1005, 92, IVORY, { out: T0 + 1.75, stroke: INK, lw: 16 });
  txt("LIE", 1690, 985, 150, RED, { a: span(t, T0 + 1.18, T0 + 1.22) * (1 - span(t, T0 + 1.6, T0 + 1.75)), sc: 0.8 + 0.2 * back(span(t, T0 + 1.18, T0 + 1.4)), stroke: INK, lw: 18 });
  const e0 = T0 + 1.72;
  kline(t, [["X", e0], ["XXX", e0 + 0.5], ["XXX", e0 + 0.72]], 90, 1008, 84, IVORY, { stroke: INK, lw: 16, out: o.out });
  kline(t, [["XX", e0 + 0.94], ["XX", e0 + 1.24], ["XX", e0 + 1.38], ["XXXX", e0 + 1.58, o.duo ? GOLD : TEAL]], 1830, 1008, 84, IVORY, { al: "right", stroke: INK, lw: 16, out: o.out });
}
function h4(t, m) { // kaleidoscope (no words: the sung line's first word is not settled)
  fillAll(INK);
  const lo = env("low", t);
  for (let i = 9; i >= 0; i--) { const r = (i + (m * 0.6) % 1) * 150; g.fillStyle = i % 2 ? "#5a1d3a" : "#0d3a42"; g.beginPath(); g.arc(960, 540, r + 40 * lo, 0, TAU); g.fill(); }
  sunburst(960, 540, 16, -m * 0.2, "#fff", 0.05);
  g.save(); g.translate(960, 540); g.rotate(m * 0.35);
  for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * TAU / 8); const pal = k % 2 ? PAL_RF : PAL_ME;
    fig(k % 2 ? mir(dance(SEQ.E, m)) : dance(SEQ.E, m), 0, -150 - 30 * kick(t), 50, { pal }); g.restore(); }
  g.restore();
  g.fillStyle = PALE; g.beginPath(); g.arc(960, 540, 26 + 60 * kick(t), 0, TAU); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 6; for (let i = 0; i < 3; i++) { const r = 620 + i * 70 + snare(t) * 40; g.globalAlpha = 0.5 - i * 0.12; g.beginPath(); g.arc(960, 540, r, 0, TAU); g.stroke(); } g.globalAlpha = 1;
}
function h5(t, m) { // the reflection stops copying: it shows the scars
  stage(t, m, { noSeam: true });
  g.strokeStyle = "#fff"; g.lineWidth = 7; g.shadowColor = "#fff"; g.shadowBlur = 24; jag(960, -40, 960, H + 40, 16, 34, 71); g.shadowBlur = 0;
  g.lineWidth = 3; jag(960, 380, 1110, 300, 5, 14, 5); jag(960, 620, 820, 700, 5, 14, 9); jag(960, 240, 850, 170, 4, 12, 15);
  const up = eio(span(t, 69.86, 70.4)), dn = eio(span(t, 70.1, 70.44));
  dancer(SEQ.A, m, 620 - dn * 20, 900 + dn * 30, 76, { trail: GOLD, t });
  dancer(SEQ.C, m + 0.4, 1300, 900 - up * 120, 76 + up * 14, { pal: PAL_RF, trail: TEAL, t, scar: 1, gold: 1 });
  const o = 70.44;
  kline(t, [["XXXXXX,", 67.2]], 910, 120, 120, IVORY, { al: "right", ls: -3, out: o });
  kline(t, [["XXXXXX", 67.38]], 1010, 120, 120, "#d8f4ff", { al: "left", ls: -3, out: o });
  kline(t, [["XX", 67.8], ["XXX", 68.06], ["XXXX", 68.16]], 910, 215, 54, PALE, { al: "right", ls: 10, out: o });
  kline(t, [["XXXX", 68.68], ["XX", 69.18], ["XXX", 69.4], ["XXX'", 69.6]], 1010, 215, 54, "#d8f4ff", { al: "left", ls: 10, out: o });
  txt("RISE", 1690, 520 - up * 180, 130, "#d8f4ff", { a: span(t, 69.86, 69.9) });
  txt("FALL", 240, 420 + dn * 220, 130, GOLD, { a: span(t, 70.22, 70.26), rot: -dn * 0.25 });
}
function h6(t, m) { // ten feet tall, scars turned to gold
  fillAll(radial(960, 520, 1300, [[0, "#d23a54"], [0.6, "#8c1830"], [1, "#3a0814"]]));
  sunburst(960, 560, 24, m * 0.22, PALE, 0.1 + 0.16 * env("low", t));
  const fy = 1010, gold = eo(span(t, 71.78, 72.3));
  g.fillStyle = "#17040a"; g.fillRect(-200, fy - 150, W + 400, H);
  for (let i = 0; i < 8; i++) { const x = 150 + i * 232 + (i > 3 ? -12 : 12); if (i === 3 || i === 4) continue; dancer(SEQ.B, m - Math.abs(i - 3.5) * 0.04, x, fy - 110, 40, { pal: i % 2 ? PAL_RF : { ...PAL_RF, top: "#7a6cf0", legs: "#b4a8ff" }, mirror: i > 3, t }); }
  dancer(SEQ.B, m, 960, fy + 20, 128, { trail: PALE, t, scar: 1, gold });
  const rx = 1560; g.strokeStyle = PALE; g.lineWidth = 4; g.beginPath(); g.moveTo(rx, fy - 120); g.lineTo(rx, 90); g.stroke();
  for (let i = 1; i <= 10; i++) { const y = fy - 120 - i * 80; g.beginPath(); g.moveTo(rx, y); g.lineTo(rx + (i % 5 === 0 ? 60 : 34), y); g.stroke(); txt(String(i), rx + 96, y, 30, PALE, { w: 700 }); }
  kline(t, [["X'XX", 70.44], ["XXXX", 70.9], ["XXXXXXX", 71.02], ["XXXX", 71.34], ["XX", 71.56]], 90, 90, 44, IVORY, { ls: 6, out: 73.7 });
  txt("FLAWS", 90, 185, 120, PALE, { al: "left", a: span(t, 71.78, 71.82) * (1 - span(t, 73.5, 73.7)), sc: 0.8 + 0.2 * back(span(t, 71.78, 72.0)) });
  kline(t, [["XXXXX", 72.26], ["X'X", 72.44], ["XXXXXXXX", 72.62]], 90, 290, 40, IVORY, { ls: 8, out: 73.7 });
  [["XXX", 72.96], ["XXXX", 73.18], ["XXXX", 73.4]].forEach(([s, tw], i) => txt(s, 90, 385 + i * 102, 112, PALE, { al: "left", a: span(t, tw, tw + 0.04) * (1 - span(t, 73.55, 73.7)), sc: 0.8 + 0.2 * back(span(t, tw, tw + 0.18)), ls: -4 }));
}
function h8(t, m) { // they reach across; the glass gives way; one figure
  const touch = eio(span(t, 77.46, 77.78)), br = 78.2, merge = eio(span(t, 78.2, 78.6)), after = t >= br;
  stage(t, m, { noSeam: true });
  if (after) { g.save(); g.globalAlpha = merge; fillAll(radial(960, 520, 1300, [[0, "#6a3a12"], [0.5, "#3a1d2c"], [1, INK]])); sunburst(960, 560, 28, t * 0.5, PALE, 0.22); g.restore(); }
  else { g.fillStyle = "#fff"; g.shadowColor = "#fff"; g.shadowBlur = 30; g.fillRect(956, -200, 8, H + 400); g.shadowBlur = 0; }
  const dx = lerp(150, 0, merge), fy = 920;
  const reachP = mix(dance(SEQ.C, 77.44), POSE.reach, touch);
  const fin = mix(reachP, POSE.upV, merge), u = lerp(76, 104, merge);
  if (merge < 1) { floorShadow(960 + dx, fy, u); fig(mir(fin), 960 + dx + 96 * (1 - merge) * touch, fy, u, { pal: PAL_RF, a: 1 - merge * 0.9, scar: 1, gold: 1 }); }
  floorShadow(960 - dx, fy, u);
  fig(fin, 960 - dx - 96 * (1 - merge) * touch, fy, u, { scar: 1, gold: 1, sy: 1 - kick(t) * 0.03 });
  if (!after && touch > 0.9) { g.fillStyle = radial(960, 520, 120, [[0, "rgba(255,255,255,.95)"], [1, "rgba(255,255,255,0)"]]); g.beginPath(); g.arc(960, 520, 120 * span(t, 77.7, 78.2), 0, TAU); g.fill(); }
  if (after) { shards(t, br, 960, 500, 110, 9); shards(t, br, 960, 500, 60, 77, TEAL);
    for (let i = 0; i < 3; i++) { const k = (t - br) - i * 0.12; if (k > 0) { g.strokeStyle = PALE; g.globalAlpha = clamp(1 - k / 1.0); g.lineWidth = 10 * clamp(1 - k); g.beginPath(); g.arc(960, 560, k * 1300, 0, TAU); g.stroke(); g.globalAlpha = 1; } } }
  flash(Math.exp(-(t - br) * 6) * 0.9 * (t > br), PALE);
}

// ---------- timeline ----------
const CUTS = [
  [0, s1a], [3.28, s1b], [6.5, s1c], [10.2, s1d], [12.8, s2], [25.6, s3a], [28.1, s3b], [31.3, s3c], [34.3, s3d], [37.3, s3e],
  [40.9, s3f], [43.96, s3g], [47.2, s3h], [52.2, s3j], [54.4, h1], [57.66, h2], [60.94, (t, m) => h3(t, m, { t0: 60.94, out: 64.66 })],
  [64.66, h4], [67.2, h5], [70.44, h6], [73.72, (t, m) => h3(t, m, { t0: 73.72, duo: true, out: 77.46 })], [77.46, h8],
];
const noise = document.createElement("canvas"); noise.width = noise.height = 256;
{ const n = noise.getContext("2d"), im = n.createImageData(256, 256); let s = 1234567;
  for (let i = 0; i < 256 * 256; i++) { s = (s * 1664525 + 1013904223) >>> 0; const v = s >>> 24; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  n.putImageData(im, 0, 0); }
const noisePat = g.createPattern(noise, "repeat");

function draw(t) {
  t = clamp(t, 0, END);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.shadowBlur = 0; g.setLineDash([]);
  g.fillStyle = INK; g.fillRect(0, 0, W, H);
  let k = 0; while (k + 1 < CUTS.length && t >= CUTS[k + 1][0]) k++;
  const m = warp(t), loud = LOUD(t), kk = loud ? kick(t) : 0, f = Math.floor(t * 30);
  g.save();
  g.translate(W / 2, H / 2); const z = 1.012 + kk * 0.014; g.scale(z, z);
  g.translate(-W / 2 + (rnd(f) - 0.5) * 14 * kk, -H / 2 + (rnd(f + 99) - 0.5) * 14 * kk);
  CUTS[k][1](t, m);
  g.restore();
  // the half-second where drums and bass drop out: colour drains, frame holds
  const gk = gapK(t);
  if (gk > 0) { g.globalCompositeOperation = "saturation"; g.globalAlpha = gk * 0.8; g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = gk * 0.2; g.fillStyle = INK; g.fillRect(0, 0, W, H); g.globalAlpha = gk;
    g.fillStyle = INK; g.fillRect(0, 0, W, 54); g.fillRect(0, H - 54, W, 54); g.globalAlpha = 1; }
  // cut flash on scene changes in the loud parts, vignette, grain
  if (loud && t - CUTS[k][0] < 0.2 && k > 4) flash((1 - (t - CUTS[k][0]) / 0.2) * 0.35);
  g.fillStyle = radial(W / 2, H / 2, 1150, [[0.55, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.5)"]]); g.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = 0.09; g.translate(-Math.floor(rnd(f * 3) * 256), -Math.floor(rnd(f * 5) * 256));
  g.fillStyle = noisePat; g.fillRect(0, 0, W + 256, H + 256); g.restore();
}

window.renderAt = async (t) => { draw(t); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return "ok"; };
window.__info = { engine: "canvas2d", width: W, height: H, duration: END };
document.fonts.load('900 100px "Inter"').then(() => document.fonts.ready).then(() => { window.__ready = true; }, (e) => { window.__error = String(e); });
