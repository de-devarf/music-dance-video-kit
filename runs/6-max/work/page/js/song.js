// Song clock and measured data. All times are seconds on the passage.mp3 clock.
// The song sits on an exact 75 BPM grid: one beat = 0.8 s = 24 frames at 30 fps.
import { clamp } from './util.js';

export const BEAT = 0.8, BAR = 3.2, COUNT = 0.4, S16 = 0.2;
export const DUR = 79.172449;
export const FPS = 30, FRAMES = 2375;

let D = null;
const byClass = [[], [], []]; // kick, snare, hat -> [t, strength]

export async function loadSong() {
  D = await (await fetch('songdata.json')).json();
  for (const h of D.hits) byClass[h[1]].push([h[0], h[2]]);
  return D;
}
export const data = () => D;

export function env(name, t) {
  const a = D.env[name];
  const x = t * D.rate;
  const i = Math.floor(x);
  if (i < 0) return a[0] / 1000;
  if (i >= a.length - 1) return a[a.length - 1] / 1000;
  const f = x - i;
  return (a[i] * (1 - f) + a[i + 1] * f) / 1000;
}

function lastIndex(arr, t) { // last hit with time <= t, or -1
  let lo = 0, hi = arr.length - 1, r = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (arr[m][0] <= t + 1e-9) { r = m; lo = m + 1; } else hi = m - 1;
  }
  return r;
}
export const KICK = 0, SNARE = 1, HAT = 2;

// Decaying pulse since the latest hits of a drum class: 1 at the hit, e^-1 after `decay` seconds.
export function pulse(cls, t, decay = 0.16, flat = 0.6) {
  const arr = byClass[cls];
  let i = lastIndex(arr, t), v = 0;
  for (let k = 0; k < 3 && i - k >= 0; k++) {
    const [th, s] = arr[i - k];
    const w = flat + (1 - flat) * Math.sqrt(s);
    v = Math.max(v, w * Math.exp(-(t - th) / decay));
  }
  return v;
}
export function sinceHit(cls, t) {
  const arr = byClass[cls];
  const i = lastIndex(arr, t);
  return i < 0 ? 1e9 : t - arr[i][0];
}
export function hitsIn(cls, a, b) { return byClass[cls].filter((h) => h[0] >= a - 1e-6 && h[0] < b - 1e-6); }
export function hitCount(cls, t) { return lastIndex(byClass[cls], t) + 1; }

export const barOf = (t) => Math.floor(t / BAR + 1e-9);
export const barT = (bar, count = 1) => bar * BAR + (count - 1) * COUNT; // count 1..8 (8th notes)
export const beatPhase = (t) => { const x = t / BEAT; return x - Math.floor(x); };
export const countPhase = (t) => { const x = t / COUNT; return x - Math.floor(x); };
export const barPhase = (t) => { const x = t / BAR; return x - Math.floor(x); };
export const inSong = (t) => clamp(t, 0, DUR);
