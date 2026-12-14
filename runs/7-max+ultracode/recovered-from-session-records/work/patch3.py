from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
# (b) mask the uncertain word in the generated data
p = ROOT / "build/gen_data.py"; s = p.read_text(encoding="utf-8")
old = """    lines.append({"i": i, "t0": round(sec(L["start_us"]), 3), "t1": round(min(DUR, sec(L["end_us"])), 3),
                  "text": c["text"], "firstWordUncertain": c["firstWordUncertain"], "words": words})"""
new = """    text = c["text"]
    if c["firstWordUncertain"]:
        # nobody is sure of this word: it must never reach the screen, so it does not even enter the page data
        words[0]["w"] = "[?]"
        text = "[?] " + text.split(" ", 1)[1]
    lines.append({"i": i, "t0": round(sec(L["start_us"]), 3), "t1": round(min(DUR, sec(L["end_us"])), 3),
                  "text": text, "firstWordUncertain": c["firstWordUncertain"], "words": words})"""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

# (a) + (c) story.js
p = ROOT / "mv/src/core/story.js"; s = p.read_text(encoding="utf-8")
a = s.index("/** Cracks on the twin (0..1)"); b = s.index("/** Gold seams:")
s = s[:a] + '''/** Cracks on the twin (0..1). They start on "xxxxxxx xxxx xx xxxxx" (3.3), and from the drop one more scar
 *  opens on every verse downbeat (25.6, 28.8, ... 48.0): eight scars for "xxxxx xxxx xxx x xxxxxx xx xx". */
export function cracks(t) {
  if (t < 3.3) return 0;
  if (t < at(8)) return lerp(0, 0.25, span(t, 3.3, at(2)));
  const k = Math.min(8, Math.floor((t - at(8)) / BAR + 1e-9) + 1);          // scars so far (1..8)
  const grow = ease.outCubic(span(t - (at(8) + (k - 1) * BAR), 0, 0.22));
  return t >= at(16) ? 1 : 0.25 + 0.75 * ((k - 1 + grow) / 8);
}
''' + s[b:]
a = s.index("/**\n * The words sung alone inside the gap of bar"); b = s.index("/** The gap words of the bar that t is in")
s = s[:a] + '''/**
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
    return { w, t0: Math.min(b - 0.12, Math.max(a, t0)) };
  });
}
''' + s[b:]
old = "const SHOW = {"
assert old not in s
p.write_text(s, encoding="utf-8", newline="\n")

# (d) nominal sixteenth ticks of the quiet verse
p = ROOT / "mv/src/core/time.js"; s = p.read_text(encoding="utf-8")
old = "// ---- the per-bar gap ----"
new = """// ---- the ticking hats of the quiet verse ---------------------------------------------------------------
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

// ---- the per-bar gap ----"""
assert old in s; s = s.replace(old, new, 1)
p.write_text(s, encoding="utf-8", newline="\n")

p = ROOT / "mv/src/core/world.js"; s = p.read_text(encoding="utf-8")
old = "import { at, BAR, KICKS, HATS, kick, hat, since } from \"./time.js\";"
new = "import { at, BAR, KICKS, HATS, kick, hat, since, tick } from \"./time.js\";"
assert old in s; s = s.replace(old, new)
old = "    const hk = clap > 0 ? Math.pow(0.5, since(HATS, t) / 0.05) : 0;"
new = "    const hk = clap > 0 ? tick(t, 0.05) : 0;                   // the nominal sixteenth grid (steady, unlike the detected hats)"
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

p = ROOT / "docs/BRIEF.md"; s = p.read_text(encoding="utf-8")
old = "| `mv/src/core/time.js` | `at(bar, beat) barOf tInBar barPhase beatPhase`, hit lists `KICKS SNARES HATS`, `since until count pulse kick snare hat`, `gap(t) gapEnv(t) GAP_BARS`, `env vox bass loud`, `LINES wordT wordAt lineAt` |"
new = "| `mv/src/core/time.js` | `at(bar, beat) barOf tInBar barPhase beatPhase`, hit lists `KICKS SNARES HATS`, `since until count pulse kick snare hat`, `tick(t) tickCount(t)` (the steady sixteenth ticks of verse A: use these, the detected `HATS` have holes), `gap(t) gapEnv(t) GAP_BARS`, `env vox bass loud`, `LINES wordT wordAt lineAt` |"
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")
print("ok")
