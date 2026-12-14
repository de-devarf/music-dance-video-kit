// Read-only views of the baked song analysis (src/js/data.js). All times are seconds on the passage.mp3 clock.
import { SONG } from "./data.js";
import { clamp } from "./util.js";

export const BEAT = SONG.beat;            // 0.8 s at 75 BPM
export const BAR = BEAT * 4;              // 3.2 s
export const GRID0 = SONG.grid0;          // tracked bar lines sit a little before the round times
export const DUR = SONG.dur;

// Time of a bar/beat on the steady grid. Bars and beats count from 0: bar 0 starts at the first sound.
export const bt = (bar, beat = 0) => GRID0 + bar * BAR + beat * BEAT;
// Beat position as a float (0 at the first sound, +1 every 0.8 s).
export const beatPos = (t) => (t - GRID0) / BEAT;

export function env(name, t) {
  const a = SONG.env[name];
  const x = clamp(t / SONG.envStep, 0, a.length - 1.001);
  const i = Math.floor(x), f = x - i;
  return a[i] + (a[i + 1] - a[i]) * f;
}

// Average of an envelope over [t-w, t+w]: a cheap smoother.
export function envAvg(name, t, w = 0.05) {
  let s = 0;
  const n = 5;
  for (let i = 0; i < n; i++) s += env(name, t + ((i / (n - 1)) * 2 - 1) * w);
  return s / n;
}

function lastIndexBefore(list, t) {
  let lo = 0, hi = list.length - 1, r = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (list[m][0] <= t) { r = m; lo = m + 1; } else hi = m - 1;
  }
  return r;
}

// Decaying pulse after each hit of a class: max over recent hits of strength^pow * exp(-(t - hit)/decay).
export function pulse(kind, t, decay = 0.18, pow = 0.6, minStrength = 0) {
  const list = SONG[kind];
  let i = lastIndexBefore(list, t), best = 0;
  for (let n = 0; i >= 0 && n < 6; i--, n++) {
    const [th, s] = list[i];
    if (s < minStrength) continue;
    const dt = t - th;
    if (dt > decay * 7) break;
    best = Math.max(best, s ** pow * Math.exp(-dt / decay));
  }
  return best;
}

// Seconds since the last hit of a class (Infinity before the first) and until the next.
export function sinceHit(kind, t, minStrength = 0) {
  const list = SONG[kind];
  for (let i = lastIndexBefore(list, t); i >= 0; i--) if (list[i][1] >= minStrength) return t - list[i][0];
  return Infinity;
}
export function untilHit(kind, t, minStrength = 0) {
  const list = SONG[kind];
  for (let i = lastIndexBefore(list, t) + 1; i < list.length; i++) if (list[i][1] >= minStrength) return list[i][0] - t;
  return Infinity;
}
export function hitsBetween(kind, a, b, minStrength = 0) {
  return SONG[kind].filter(([t, s]) => t >= a && t < b && s >= minStrength);
}
export function countHits(kind, t, from = 0, minStrength = 0) {
  let n = 0;
  for (const [th, s] of SONG[kind]) { if (th > t) break; if (th >= from && s >= minStrength) n++; }
  return n;
}

// "Power": how much low end is sounding right now (0..1). It falls into the half-second gap the bass and
// drums leave in every bar, so lights tied to it breathe with the track.
export function power(t) {
  return clamp(envAvg("bass", t, 0.04) * 0.75 + envAvg("low", t, 0.04) * 0.45);
}

// Word timing: the word being sung at t and the index of the last started word.
export function wordAt(t) {
  const i = lastIndexBefore(SONG.words, t);
  return i < 0 ? null : { i, start: SONG.words[i][0], end: SONG.words[i][1], text: SONG.words[i][2] };
}
export const WORDS = SONG.words;

// "The band is playing": 1 while bass and drums sound, 0 in the half-second gap they leave in every bar. It is
// smoothed over a quarter second so the short breaths between bass notes do not flicker.
export function band(t) {
  let s = 0;
  const n = 9;
  for (let i = 0; i < n; i++) s += clamp(power(t + ((i / (n - 1)) * 2 - 1) * 0.12) * 1.7);
  return clamp((s / n - 0.15) / 0.7);
}
