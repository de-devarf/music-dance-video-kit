// Small math helpers shared by every module. Everything is deterministic: a frame is a function of time alone.

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const smoother = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const sspan = (t, a, b) => smooth(span(t, a, b));
export const mix = lerp;
export const remap = (x, a, b, c, d) => c + (d - c) * span(x, a, b);

export const ease = {
  lin: (x) => clamp(x),
  in2: (x) => { x = clamp(x); return x * x; },
  out2: (x) => { x = clamp(x); return 1 - (1 - x) * (1 - x); },
  in3: (x) => { x = clamp(x); return x * x * x; },
  out3: (x) => { x = clamp(x); return 1 - (1 - x) ** 3; },
  out4: (x) => { x = clamp(x); return 1 - (1 - x) ** 4; },
  out5: (x) => { x = clamp(x); return 1 - (1 - x) ** 5; },
  inOut: smooth,
  inOut3: (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2; },
  // Fast arrival with a small overshoot that settles: the "hit" of a dance move.
  hit: (x) => { x = clamp(x); const s = 1.35; const y = x - 1; return 1 + (s + 1) * y * y * y + s * y * y; },
  // Arrives early and rings once.
  snap: (x) => { x = clamp(x); return 1 - Math.exp(-6.5 * x) * Math.cos(x * 7.2) * (1 - x * x * x * 0); },
  expoOut: (x) => { x = clamp(x); return x >= 1 ? 1 : 1 - 2 ** (-10 * x); },
  backIn: (x) => { x = clamp(x); const s = 1.4; return x * x * ((s + 1) * x - s); },
};

// Seeded random numbers (mulberry32).
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// Smooth 1D value noise in [-1, 1].
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const a = hash1(i + seed * 57.31), b = hash1(i + 1 + seed * 57.31);
  return (a + (b - a) * f * f * (3 - 2 * f)) * 2 - 1;
}
export function fbm1(x, seed = 0) {
  return noise1(x, seed) * 0.6 + noise1(x * 2.13 + 7.1, seed + 3) * 0.28 + noise1(x * 4.7 + 1.3, seed + 9) * 0.12;
}

// Damped ring used for settles: 1 at x=0 decaying with a wobble.
export const ring = (x, freq = 9, damp = 6) => (x < 0 ? 0 : Math.exp(-damp * x) * Math.cos(x * freq));

// Vector helpers on plain arrays.
export const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u],
};

// Spherical interpolation of two unit directions; u may run a little past 0..1.
export function slerpDir(a, b, u) {
  let d = clamp(v3.dot(a, b), -1, 1);
  if (d > 0.9995) return v3.norm(v3.lerp(a, b, u));
  if (d < -0.9995) {
    // Opposite directions: swing through a perpendicular so the arm takes an arc, not a collapse.
    const ax = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const p = v3.norm(v3.cross(v3.cross(a, ax), a));
    const th = Math.PI * u;
    return v3.norm(v3.add(v3.mul(a, Math.cos(th)), v3.mul(p, Math.sin(th))));
  }
  const th = Math.acos(d), s = Math.sin(th);
  const wa = Math.sin((1 - u) * th) / s, wb = Math.sin(u * th) / s;
  return v3.norm([a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb]);
}
