// Small deterministic maths helpers. Nothing here may depend on wall-clock time or Math.random.
export const DEG = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const smoother = (u) => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };
export const ss = (t, a, b) => smooth(span(t, a, b));
export const easeIn = (u, p = 2) => Math.pow(clamp(u), p);
export const easeOut = (u, p = 2) => 1 - Math.pow(1 - clamp(u), p);
export const easeInOut = (u, p = 2) => {
  u = clamp(u);
  return u < 0.5 ? 0.5 * Math.pow(2 * u, p) : 1 - 0.5 * Math.pow(2 * (1 - u), p);
};
export const easeOutBack = (u, s = 1.70158) => { u = clamp(u) - 1; return u * u * ((s + 1) * u + s) + 1; };
// 0 -> 1 -> 0 window with soft edges
export const win = (t, a, b, fa = 0.15, fb = fa) => ss(t, a, a + fa) * (1 - ss(t, b - fb, b));

export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
export function hash2(a, b) { return hash(a * 12.9898 + b * 78.233 + 0.5); }

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// smooth value noise in [-1, 1]
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const a = hash(i + seed * 57.31), b = hash(i + 1 + seed * 57.31);
  return lerp(a, b, f * f * (3 - 2 * f)) * 2 - 1;
}
export function fbm1(x, seed = 0) {
  return 0.6 * noise1(x, seed) + 0.3 * noise1(x * 2.13, seed + 11) + 0.1 * noise1(x * 4.71, seed + 23);
}
