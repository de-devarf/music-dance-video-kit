// Musical time. Everything is in seconds on the passage.mp3 clock (t = 0 is the first sample).
//
// Measured on the decoded audio: kick and snare transients sit on the 0.2 s grid to within 2 ms, so
//   beat = 0.8 s = 24 frames, bar = 3.2 s = 96 frames, sixteenth = 0.2 s = 6 frames, bar k starts at 3.2*k.
// Song form (bar numbers count from 0):
//   bars  0-3   hook 1      0.0-12.8   no drums (lone kicks at 11.2 and 12.0)
//   bars  4-7   verse A    12.8-25.6   hats on sixteenths, snare on beats 2 and 4, hits stop at 23.8
//   bars  8-15  verse B    25.6-51.2   kick 0.0, snare 0.8, GAP 0.8-1.4, kick 1.4, kick 2.0, snare 2.4, kick 2.8
//   bar   16    break      51.2-54.4   lone kicks at 52.8, 53.6 (and 54.4 = next downbeat)
//   bars 17-20  hook 2     54.4-67.2   same pattern as verse B plus snare rolls
//   bars 21-24  hook 3     67.2-79.17  audio ends at DUR, mid-line, at full level
import { DUR, FPS, BEAT, BAR, S16, KICKS, SNARES, HATS, LINES, ENV, ENV_RATE } from "../data.js";
import { clamp, lerp } from "./util.js";

export { DUR, FPS, BEAT, BAR, S16, KICKS, SNARES, HATS, LINES };

/** Seconds at bar b (0-based) plus `beat` beats (0..4, fractions allowed): at(8, 1.75) = 25.6 + 1.4. */
export const at = (bar, beat = 0) => bar * BAR + beat * BEAT;
export const barOf = (t) => Math.floor(t / BAR + 1e-9);
/** Seconds since the start of the current bar (0..3.2). */
export const tInBar = (t) => t - barOf(t) * BAR;
/** 0..1 through the current bar. */
export const barPhase = (t) => tInBar(t) / BAR;
export const beatOf = (t) => Math.floor(t / BEAT + 1e-9);
/** 0..1 through the current beat. */
export const beatPhase = (t) => t / BEAT - beatOf(t);
/** 0..1 through the current sixteenth. */
export const s16Phase = (t) => { const x = t / S16; return x - Math.floor(x + 1e-9); };
/** Frame number shown at time t, and the reverse. */
export const frameOf = (t) => Math.round(t * FPS);
export const timeOf = (frame) => frame / FPS;

// ---- drum hits ---------------------------------------------------------------------------
// A hit list is [[time, strength 0..1], ...] sorted by time (KICKS, SNARES, HATS from data.js).
function lastIndex(list, t) {            // index of the last hit with time <= t, or -1
  let lo = 0, hi = list.length - 1, r = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (list[m][0] <= t + 1e-6) { r = m; lo = m + 1; } else hi = m - 1; }
  return r;
}
/** Seconds since the most recent hit at or before t (Infinity before the first hit). */
export function since(list, t) { const i = lastIndex(list, t); return i < 0 ? Infinity : t - list[i][0]; }
/** Seconds until the next hit after t (Infinity after the last). */
export function until(list, t) { const i = lastIndex(list, t) + 1; return i >= list.length ? Infinity : list[i][0] - t; }
/** Number of hits at or before t (a counter that steps on every hit: use it to change things per hit). */
export function count(list, t) { return lastIndex(list, t) + 1; }
/** Strength (0..1) of the most recent hit, 0 before the first. */
export function strength(list, t) { const i = lastIndex(list, t); return i < 0 ? 0 : list[i][1]; }
/**
 * Impulse envelope of a hit list: jumps to ~1 on a hit and halves every `halfLife` seconds.
 * `floor` (0..1) lifts weak hits so that every hit shows: value = floor + (1-floor)*strength.
 */
export function pulse(list, t, halfLife = 0.11, floor = 0.6) {
  const i = lastIndex(list, t);
  if (i < 0) return 0;
  const dt = t - list[i][0];
  return (floor + (1 - floor) * list[i][1]) * Math.pow(0.5, dt / halfLife);
}
export const kick = (t, halfLife = 0.13, floor = 0.65) => pulse(KICKS, t, halfLife, floor);
export const snare = (t, halfLife = 0.09, floor = 0.6) => pulse(SNARES, t, halfLife, floor);
export const hat = (t, halfLife = 0.045, floor = 0.7) => pulse(HATS, t, halfLife, floor);

// ---- the ticking hats of the quiet verse ---------------------------------------------------------------
// In verse A (12.8-23.8) the hats tick on every sixteenth. The detector missed a few of them, so for anything that
// must tick steadily use the nominal grid: 56 ticks at 12.8 + 0.2 k (k = 0..55), the last one at 23.8.
export const TICK0 = 12.8, TICK_N = 56;
/** Number of ticks so far (0 before 12.8, 56 from 23.8 on). */
export function tickCount(t) { return Math.max(0, Math.min(TICK_N, Math.floor((t - TICK0) / S16 + 1e-6) + 1)); }
/** Impulse on every tick of the quiet verse: 1 on the tick, halving every `halfLife` seconds; 0 outside 12.8-24.0. */
export function tick(t, halfLife = 0.045) {
  if (t < TICK0 - 1e-6 || t > TICK0 + (TICK_N - 1) * S16 + 0.25) return 0;
  const x = (t - TICK0) / S16, dt = (x - Math.floor(x + 1e-6)) * S16;
  return Math.pow(0.5, dt / halfLife);
}

// ---- the per-bar gap --------------------------------------------------------------------------
// In bars 8-15 and 17-24 drums and bass vanish from bar+0.8 (on the snare) to bar+1.4 (the next kick).
export const GAP_BARS = [8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24];
export const GAP_IN = 0.8, GAP_OUT = 1.4;
/** 1 inside the gap, else 0. */
export function gap(t) {
  const b = barOf(t), x = t - b * BAR;
  return GAP_BARS.includes(b) && x >= GAP_IN - 1e-6 && x < GAP_OUT - 1e-6 ? 1 : 0;
}
/** Seconds since the gap of this bar opened (negative before it), or null when the bar has no gap. */
export function gapClock(t) {
  const b = barOf(t);
  return GAP_BARS.includes(b) ? t - b * BAR - GAP_IN : null;
}
/** Gap as a 0..1 envelope with soft edges: `a` seconds to open, `r` seconds to close (closing ends at the kick). */
export function gapEnv(t, a = 0.04, r = 0.04) {
  const b = barOf(t), x = t - b * BAR;
  if (!GAP_BARS.includes(b)) return 0;
  return clamp((x - GAP_IN) / a) * clamp((GAP_OUT - x) / r);
}

// ---- 100 Hz envelopes ----------------------------------------------------------------------
// names: loud (dBFS), low, mid, high, onset, vox, drums, bass, other (0..1 relative to the song's 99th percentile)
export function env(name, t) {
  const a = ENV[name];
  const x = clamp(t, 0, DUR) * ENV_RATE, i = Math.min(a.length - 2, Math.floor(x));
  return lerp(a[i], a[i + 1], x - i);
}
/** Envelope averaged over [t-w/2, t+w/2] seconds (smoother). */
export function envAvg(name, t, w = 0.06) {
  const n = Math.max(1, Math.round(w * ENV_RATE));
  let s = 0;
  for (let k = 0; k < n; k++) s += env(name, t - w / 2 + (w * (k + 0.5)) / n);
  return s / n;
}
/** Voice level 0..1 (fast): drives mouths. */
export const vox = (t) => clamp(envAvg("vox", t, 0.04) * 1.25);
/** Bass (808) level 0..1. */
export const bass = (t) => clamp(env("bass", t));
/** Loudness mapped to 0..1: -26 dBFS -> 0, -4 dBFS -> 1. */
export const loud = (t) => clamp((envAvg("loud", t, 0.05) + 26) / 22);

// ---- lyric timing --------------------------------------------------------------------------
// LINES[i] = { i, t0, t1, text, firstWordUncertain, words: [{ w, t0, t1 }] }. Word times are model estimates
// (about +-0.1 s inside a line): tie big moves to beats, use word times only to order things inside a bar.
// The first word of LINES[3], LINES[21] and LINES[25] is NOT confirmed: never show it as text.
/** Index of the line being sung at t (-1 before the first). */
export function lineAt(t) {
  let r = -1;
  for (const L of LINES) if (L.t0 <= t) r = L.i;
  return r;
}
/** Start time of word `w` (index) of line `line`. */
export const wordT = (line, w) => LINES[line].words[w].t0;
/** { index, phase 0..1 } of the word being sung in `line` at t (index -1 before the first word). */
export function wordAt(line, t) {
  const ws = LINES[line].words;
  let idx = -1;
  for (let k = 0; k < ws.length; k++) if (ws[k].t0 <= t) idx = k;
  if (idx < 0) return { index: -1, phase: 0 };
  return { index: idx, phase: clamp((t - ws[idx].t0) / Math.max(0.01, ws[idx].t1 - ws[idx].t0)) };
}
