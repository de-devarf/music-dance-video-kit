// Shared maths, palette, song-data lookups and drawing helpers.
import SONG from "./song.js";

export const W = 1920, H = 1080;
export const BEAT = 0.8, BAR = 3.2, S16 = 0.2;

export const C = {
  night0: "#06070e", night1: "#151833", night2: "#262a55",
  glass0: "#0b2c3a", glass1: "#17566a", teal: "#63e0d4", tealD: "#2a9aa0",
  gold: "#f6bc45", goldL: "#ffe39a", goldD: "#b9761a", amber: "#8a4f12",
  cream: "#f6ecd9", coral: "#ff5a3c", coralD: "#c93a26", ink: "#08080f",
  skin: "#c78a5e", hair: "#231a18", white: "#ffffff", red: "#ff2e4d",
};

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const outCubic = (x) => 1 - (1 - clamp(x)) ** 3;
export const outQuint = (x) => 1 - (1 - clamp(x)) ** 5;
export const inCubic = (x) => clamp(x) ** 3;
export const inQuad = (x) => clamp(x) ** 2;
export const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2; };
export const outBack = (x, s = 1.7) => { x = clamp(x); return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; };
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
// 0 -> 1 arriving exactly at time c (the contact), having started d earlier.
export const arrive = (t, c, d, e = inOut) => e(span(t, c - d, c));
// decaying bump that starts at time c
export const bump = (t, c, decay = 0.18) => (t < c ? 0 : Math.exp(-(t - c) / decay));
// damped wobble after time c (starts at 0, kicks forward, settles)
export const ring = (t, c, f = 24, decay = 0.1) => (t < c ? 0 : Math.exp(-(t - c) / decay) * Math.sin((t - c) * f));
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const hash2 = (a, b) => hash(a * 13.37 + b * 71.13 + 0.5);
export const TAU = Math.PI * 2;
export const mix = (a, b, k) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp(pa >> 16, pb >> 16, k)), g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, k)), bl = Math.round(lerp(pa & 255, pb & 255, k));
  return `rgb(${r},${g},${bl})`;
};
export const rgba = (hex, a) => {
  const p = parseInt(hex.slice(1), 16);
  return `rgba(${p >> 16},${(p >> 8) & 255},${p & 255},${a})`;
};

// ---- song data -------------------------------------------------------------
export const HITS = SONG.hits; // [t, class k/s/h, strength]
export const KICKS = HITS.filter((h) => h[1] === "k").map((h) => h[0]);
export const SNARES = HITS.filter((h) => h[1] === "s").map((h) => h[0]);
export const HATS = HITS.filter((h) => h[1] === "h").map((h) => h[0]);
const ENV = SONG.env;
export const env = (name, t) => {
  const a = ENV[name]; const x = clamp(t, 0, 79.17) * 100; const i = Math.floor(x); const f = x - i;
  return lerp(a[i] ?? 0, a[Math.min(i + 1, a.length - 1)] ?? 0, f);
};
// sum of decaying bumps for a class of hits
export const hitEnv = (list, t, decay = 0.12, win = 1.2) => {
  let v = 0;
  for (let i = 0; i < list.length; i++) { const h = list[i]; if (h > t) break; if (t - h < win) v = Math.max(v, Math.exp(-(t - h) / decay)); }
  return v;
};
export const countHits = (list, t, from = 0) => { let n = 0; for (const h of list) { if (h > t) break; if (h >= from) n++; } return n; };
export const lastHit = (list, t) => { let r = -99; for (const h of list) { if (h > t) break; r = h; } return r; };
// time of the first word matching txt at or after tmin (word starts are estimates)
export const word = (txt, tmin = 0) => { for (const w of SONG.words) if (w[0] >= tmin - 0.01 && w[2].toLowerCase().startsWith(txt)) return w[0]; return tmin; };

// ---- drawing helpers ---------------------------------------------------------
export function cam(g, c, fn) {
  g.save();
  g.translate(W / 2, H / 2);
  g.scale(c.z ?? 1, c.z ?? 1);
  if (c.r) g.rotate(c.r);
  g.translate(-c.x, -c.y);
  fn();
  g.restore();
}
export const lerpCam = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: Math.exp(lerp(Math.log(a.z ?? 1), Math.log(b.z ?? 1), k)), r: lerp(a.r ?? 0, b.r ?? 0, k) });
// keyframed camera: keys [[t, cam, dur, ease]] - arrives at t
export function camTrack(keys, t) {
  let cur = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [ti, c, d = 0.4, e = inOut] = keys[i];
    if (t <= ti - d) break;
    cur = lerpCam(cur, c, e(span(t, ti - d, ti)));
    if (t < ti) break;
  }
  return cur;
}
export function bgGrad(g, c0, c1, c2) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, c0); gr.addColorStop(0.7, c1); gr.addColorStop(1, c2 ?? c1);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
export function glow(g, x, y, r, color, a = 1) {
  if (a <= 0 || r <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(color, a)); gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
export function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
}
export function poly(g, pts, close = true) {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath();
}
// polyline revealed up to fraction k of its length
export function drawLine(g, pts, k) {
  if (k <= 0) return;
  let tot = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  let left = tot * clamp(k);
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const d = seg[i - 1];
    if (left >= d) { g.lineTo(pts[i][0], pts[i][1]); left -= d; }
    else { const f = left / d; g.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); break; }
  }
  g.stroke();
}
// jagged crack path from (x,y) heading angle a, n segments, seeded
export function crackPts(x, y, a, len, n, seed) {
  const pts = [[x, y]];
  for (let i = 0; i < n; i++) {
    a += (hash(seed + i * 3.1) - 0.5) * 1.3;
    const l = (len / n) * (0.6 + hash(seed + i * 7.7) * 0.8);
    x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]);
  }
  return pts;
}
export function crown(g, x, y, s, color, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = color;
  poly(g, [[-0.5, 0], [-0.58, -0.62], [-0.27, -0.3], [0, -0.78], [0.27, -0.3], [0.58, -0.62], [0.5, 0]]); g.fill();
  g.beginPath(); for (const p of [[-0.58, -0.66], [0, -0.83], [0.58, -0.66]]) { g.moveTo(p[0] + 0.07, p[1]); g.arc(p[0], p[1], 0.07, 0, TAU); } g.fill();
  g.restore();
}
export function vignette(g, a = 0.55) {
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
  gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, `rgba(0,0,0,${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
