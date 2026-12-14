// Math, easing, deterministic randomness and colour helpers shared by every module.
// Nothing here may use Math.random(), Date or any other state: every frame is a function of t alone.

export const PI = Math.PI, TAU = Math.PI * 2, DEG = Math.PI / 180;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const invLerp = (a, b, x) => (b === a ? 0 : (x - a) / (b - a));
/** 0 at x<=a, 1 at x>=b, linear between (also works for b<a). */
export const span = (x, a, b) => clamp(invLerp(a, b, x));
export const remap = (x, a, b, c, d) => lerp(c, d, span(x, a, b));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const smoother = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const smoothstep = (a, b, x) => smooth(invLerp(a, b, x));
export const mix = lerp;
export const fract = (x) => x - Math.floor(x);
export const mod = (x, m) => ((x % m) + m) % m;
export const sign = Math.sign;

// ---- easing (all take and return 0..1, input is clamped) -------------------------------------
export const ease = {
  linear: (x) => clamp(x),
  inQuad: (x) => { x = clamp(x); return x * x; },
  outQuad: (x) => { x = clamp(x); return 1 - (1 - x) * (1 - x); },
  inOutQuad: (x) => { x = clamp(x); return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); },
  inCubic: (x) => { x = clamp(x); return x * x * x; },
  outCubic: (x) => { x = clamp(x); return 1 - (1 - x) ** 3; },
  inOutCubic: (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2; },
  inQuart: (x) => { x = clamp(x); return x ** 4; },
  outQuart: (x) => { x = clamp(x); return 1 - (1 - x) ** 4; },
  inOutQuart: (x) => { x = clamp(x); return x < 0.5 ? 8 * x ** 4 : 1 - ((-2 * x + 2) ** 4) / 2; },
  inExpo: (x) => { x = clamp(x); return x === 0 ? 0 : 2 ** (10 * x - 10); },
  outExpo: (x) => { x = clamp(x); return x === 1 ? 1 : 1 - 2 ** (-10 * x); },
  inOutExpo: (x) => { x = clamp(x); return x === 0 ? 0 : x === 1 ? 1 : x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2; },
  /** overshoots past 1 then settles (s = amount). */
  outBack: (x, s = 1.70158) => { x = clamp(x); return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; },
  inBack: (x, s = 1.70158) => { x = clamp(x); return (s + 1) * x * x * x - s * x * x; },
  /** springy settle: fast arrival, a couple of damped wobbles. */
  outElastic: (x, p = 0.45) => { x = clamp(x); return x === 0 ? 0 : x === 1 ? 1 : 2 ** (-10 * x) * Math.sin(((x - p / 4) * TAU) / p) + 1; },
  outBounce: (x) => {
    x = clamp(x); const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  },
  /** dance "hit": most of the travel happens in the first part, then a firm stop. k>1 = snappier. */
  snap: (x, k = 3) => { x = clamp(x); return 1 - (1 - x) ** (k * 2); },
  /** slow-in/fast-out/slow-in with adjustable sharpness. */
  sharp: (x, k = 3) => { x = clamp(x); return x < 0.5 ? 0.5 * (2 * x) ** k : 1 - 0.5 * (2 - 2 * x) ** k; },
};

/** Critically damped spring response to a unit step at time 0 (t in seconds, w = angular speed). */
export const springStep = (t, w = 18) => (t <= 0 ? 0 : 1 - (1 + w * t) * Math.exp(-w * t));
/** Under-damped spring response to a unit step (z = damping ratio < 1 gives overshoot). */
export const springBounce = (t, w = 22, z = 0.45) => {
  if (t <= 0) return 0;
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
/** Impulse that rises instantly at 0 and decays exponentially (half-life in seconds). */
export const decay = (t, halfLife = 0.12) => (t < 0 ? 0 : Math.pow(0.5, t / halfLife));
/** Impulse response of a damped oscillator: 0 at t<=0, a kick that rings out. Peak about 1. */
export const ring = (t, freq = 6, halfLife = 0.12) => (t < 0 ? 0 : Math.sin(TAU * freq * t) * Math.pow(0.5, t / halfLife));

// ---- deterministic randomness -------------------------------------------------------------
/** Hash of up to three numbers to 0..1. */
export function hash(a, b = 0, c = 0) {
  let h = Math.imul((a * 73856093) | 0, 0x9e3779b1) ^ Math.imul((b * 19349663) | 0, 0x85ebca6b) ^ Math.imul((c * 83492791) | 0, 0xc2b2ae35);
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/** Seeded generator: const r = rng(7); r() -> 0..1 ; r.range(a,b) ; r.int(n) ; r.pick(arr) ; r.sign() */
export function rng(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  const f = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (n) => Math.floor(f() * n);
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.sign = () => (f() < 0.5 ? -1 : 1);
  f.gauss = () => { const u = Math.max(1e-9, f()), v = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  return f;
}
/** Smooth 1D value noise, -1..1, period-free. seed selects an independent stream. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i, seed), hash(i + 1, seed), u) * 2 - 1;
}
/** Smooth 2D value noise, -1..1. */
export function noise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}
/** Fractal noise (octaves of noise1), roughly -1..1. Good for slow camera drift. */
export function fbm1(x, seed = 0, oct = 3) {
  let v = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { v += a * noise1(x * f, seed + i * 17); n += a; a *= 0.5; f *= 2; }
  return v / n;
}

// ---- colour -----------------------------------------------------------------------------
/** "#rrggbb" or "#rgb" -> [r,g,b] in 0..1 (sRGB values, not linearised). */
export function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export function rgbToHex([r, g, b]) {
  const c = (v) => Math.round(clamp(v) * 255).toString(16).padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}
/** Mix two hex colours (in sRGB space, fine for flat graphics). */
export function mixHex(a, b, k) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex([lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k)]);
}
/** css rgba() string from hex and alpha. */
export function rgba(hex, a = 1) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
}

// ---- small vector helpers (plain arrays / objects) ------------------------------------------
export const v2 = (x = 0, y = 0) => ({ x, y });
export const rot2 = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return { x: p.x * c - p.y * s, y: p.x * s + p.y * c }; };
export const add2 = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
export const sub2 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
export const len2 = (a) => Math.hypot(a.x, a.y);
export const lerp2 = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });

/** Piecewise keyframes: keys = [[t, value, easeFn?], ...] sorted by t. The ease belongs to the segment ENDING at that key.
 *  Values may be numbers or arrays of numbers. Holds the first/last value outside the range. */
export function keys(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  const last = ks[ks.length - 1];
  if (t >= last[0]) return last[1];
  let i = 1;
  while (ks[i][0] < t) i++;
  const a = ks[i - 1], b = ks[i];
  const k = (b[2] || ease.inOutCubic)((t - a[0]) / (b[0] - a[0]));
  if (Array.isArray(a[1])) return a[1].map((v, j) => v + (b[1][j] - v) * k);
  return a[1] + (b[1] - a[1]) * k;
}
