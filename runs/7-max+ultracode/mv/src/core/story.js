// Story state: the few facts that every scene must agree on, as functions of the passage time t.
// Scenes read these instead of inventing their own values, so that the story stays continuous across cuts.
import { LINES, BAR, at, GAP_BARS, GAP_IN, GAP_OUT, barOf, KICKS, since } from "./time.js";
import { clamp, span, lerp, ease } from "./util.js";

/** How far behind the Jack his twin dances, in seconds. The story of the film is this lag shrinking to zero:
 *  a whole beat in the first hook, half a beat in the quiet verse, a sixteenth after the drop, then unison. */
export function twinLag(t) {
  if (t < at(4)) return 0.8;
  if (t < at(8)) return 0.4;
  if (t < at(16)) return 0.2;
  if (t < at(17)) return lerp(0.2, 0, span(t, at(16, 2), at(17)));
  return 0;
}
/** Cracks on the twin (0..1). They start on "xxxxxxx xxxx xx xxxxx" (3.3), and from the drop one more scar
 *  opens on every verse downbeat (25.6, 28.8, ... 48.0): eight scars for "xxxxx xxxx xxx x xxxxxx xx xx". */
export function cracks(t) {
  if (t < 3.3) return 0;
  if (t < at(8)) return lerp(0, 0.25, span(t, 3.3, 4.6));              // the first cracks creep in while he runs from his flaws
  const k = Math.min(8, Math.floor((t - at(8)) / BAR + 1e-9) + 1);          // scars so far (1..8)
  const grow = ease.outCubic(span(t - (at(8) + (k - 1) * BAR), 0, 0.22));
  return t >= at(16) ? 1 : 0.25 + 0.75 * ((k - 1 + grow) / 8);
}
/** Gold seams: the cracks are filled with gold on "Xxxxx xxxx xxx x xxxxxx xx xx" (47.2 ->) and stay gold. */
export function gild(t) { return ease.inOutCubic(span(t, 47.3, 49.4)); }
/** The Jack hangs from four strings from 12.8 until the break. Two snap on the lone kick at 52.8, two at 53.6. */
export function stringOn(i, t) { return t >= at(4) - 1e-6 && t < (i < 2 ? 52.8 : 53.6); }
export const STRING_CUT = [52.8, 52.8, 53.6, 53.6];

/**
 * The words that may appear as lettering in the gap of bar `bar` (bar+0.8 .. bar+1.4), as [{ w, t0 }]; [] for
 * every other bar. The TEXT is a fixed whitelist of owner-confirmed words (nothing is taken from the transcript
 * at run time); only the cut-in time of each word comes from the word timings, and falls back to an even spread.
 */
const PHRASES = {
  0: ["THE", "WALL"], 1: ["FROM", "MY"], 2: ["DON'T", "YOU", "LIE"], 3: ["ON", "SURFACE"],
  11: ["THE", "CAGE"], 14: ["FAKE", "LOVE"],
  17: ["THE", "WALL"], 18: ["FROM", "MY"], 19: ["DON'T", "YOU", "LIE"], 20: ["ON", "SURFACE"],
  21: ["THE", "WALL"], 22: ["FROM", "MY"], 23: ["DON'T", "YOU", "LIE"], 24: ["ON", "SURFACE"],
};
const clean = (w) => w.replace(/[,.!?]/g, "").toUpperCase();
export function gapWords(bar) {
  const words = PHRASES[bar];
  if (!words) return [];
  const a = bar * BAR + GAP_IN, b = bar * BAR + GAP_OUT;
  const sung = [];
  for (const L of LINES) for (const w of L.words) if (w.t0 >= a - 0.3 && w.t0 < b - 0.05) sung.push(w);
  let from = 0;
  return words.map((w, i) => {
    let t0 = a + ((b - a - 0.15) * i) / words.length;                       // fallback: evenly spread
    for (let k = from; k < sung.length; k++) if (clean(sung[k].w) === w) { t0 = sung[k].t0; from = k + 1; break; }
    // the first word cuts in on the snare with the swap; the whole phrase is up 0.3 s into the gap at the latest
    const cap = words.length > 1 ? a + (0.3 * i) / (words.length - 1) : a;
    return { w, t0: Math.max(a, Math.min(t0, cap)) };
  });
}
/** The gap words of the bar that t is in, already filtered to those sung by time t: { text, full, bar }
 *  (text "" outside a gap; full = the whole phrase of this gap, so that lettering can be laid out once and the
 *  words revealed in place). */
export function gapTextAt(t) {
  const bar = barOf(t), x = t - bar * BAR;
  if (x < GAP_IN - 1e-6 || x >= GAP_OUT - 1e-6) return { text: "", full: "", bar };
  const ws = gapWords(bar);
  return { text: ws.filter((o) => o.t0 <= t + 1e-6).map((o) => o.w).join(" "), full: ws.map((o) => o.w).join(" "), bar };
}

/** Where the four Kings lie after they fall in bar 8 (flat on the mirror floor, face up): scenes that show them agree on this.
 *  card.group.position.set(...pos); card.group.rotation.set(-Math.PI / 2, 0, rz). */
export const FALLEN_KINGS = [
  { key: "KS", pos: [-3.5, 0.02, 1.3], rz: 0.35 }, { key: "KH", pos: [-1.9, 0.02, 2.0], rz: -0.25 },
  { key: "KD", pos: [1.9, 0.02, 2.0], rz: 0.25 }, { key: "KC", pos: [3.5, 0.02, 1.3], rz: -0.35 },
];
/** From the pivot (54.4) on, the Jack himself wears the gold seams: pass this as selfCracks and selfGild to jack.set(). */
export function selfSeams(t) { return t >= 54.4 - 1e-6 ? 1 : 0; }
