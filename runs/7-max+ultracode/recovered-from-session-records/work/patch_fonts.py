from pathlib import Path
import re
ROOT = Path(__file__).resolve().parent.parent
# cards.js
p = ROOT / "mv/src/core/cards.js"; s = p.read_text(encoding="utf-8")
old = """    g.font = `900 ${Math.round(H * (rank === "10" ? 0.086 : 0.098))}px "NotoSerifBlk"`;
    g.save(); if (rank === "10") { g.translate(W * 0.097, 0); g.scale(0.8, 1); g.translate(-W * 0.097, 0); }
    g.fillText(rank, W * 0.097, H * 0.118); g.restore();"""
new = """    g.font = `900 ${Math.round(H * (rank === "10" ? 0.088 : 0.1))}px "LatoBlk"`;
    g.save(); if (rank === "10") { g.translate(W * 0.097, 0); g.scale(0.78, 1); g.translate(-W * 0.097, 0); }
    g.fillText(rank, W * 0.097, H * 0.118); g.restore();"""
assert old in s; s = s.replace(old, new)
assert "NotoSerif" not in s
p.write_text(s, encoding="utf-8", newline="\n")
# paper.js
p = ROOT / "mv/src/core/paper.js"; s = p.read_text(encoding="utf-8")
old = """  /** Draw upright text at local (x, y) inside draw(). size = cap height-ish font size in local units. */
  text(str, x, y, size, { font = "NotoSerifBlk", weight = 900, color = PAL.ink, align = "center", baseline = "middle", spacing = 0, rotate = 0 } = {}) {"""
new = """  /** Draw upright text at local (x, y) inside draw(). size = font size in local units (cap height is about 0.72 of it).
   *  font: "LatoBlk" (weight 900) | "LatoBold" (700) | "LatoReg" (400) | "LatoLight" (300) | "InterVar" (any weight 100-900).
   *  Only printable ASCII; other fonts or characters stop the render (core/fontguard.js). spacing = letter spacing in local units. */
  text(str, x, y, size, { font = "LatoBlk", weight = 900, color = PAL.ink, align = "center", baseline = "middle", spacing = 0, rotate = 0 } = {}) {"""
assert old in s; s = s.replace(old, new)
assert "NotoSerif" not in s
p.write_text(s, encoding="utf-8", newline="\n")
# world.js
p = ROOT / "mv/src/core/world.js"; s = p.read_text(encoding="utf-8")
old = """          g.save(); g.scale(1, -1); g.font = `900 ${size}px "NotoSerifBlk"`; g.letterSpacing = `${size * 0.04}px`;
          const width = g.measureText(w.text).width; g.restore();
          if (width > 12.2) size *= 12.2 / width;
          L.text(w.text, 0, (w.y ?? 0) - size * 0.04, size, { font: "NotoSerifBlk", weight: 900, color: w.color || PAL.ink, spacing: size * 0.04 });"""
new = """          g.save(); g.scale(1, -1); g.font = `900 ${size}px "LatoBlk"`; g.letterSpacing = `${size * 0.07}px`;
          const width = g.measureText(w.text).width; g.restore();
          if (width > 12.2) size *= 12.2 / width;
          L.text(w.text, size * 0.035, (w.y ?? 0) - size * 0.03, size, { font: "LatoBlk", weight: 900, color: w.color || PAL.ink, spacing: size * 0.07 });"""
assert old in s; s = s.replace(old, new)
assert "NotoSerif" not in s
p.write_text(s, encoding="utf-8", newline="\n")
# BRIEF
p = ROOT / "docs/BRIEF.md"; s = p.read_text(encoding="utf-8")
s = s.replace("(One Layer; draw the J with Noto Serif Black, the left one through\n  `g.scale(-1, 1)`.)", "(One Layer; draw the J with `LatoBlk`, the left one through\n  `g.scale(-1, 1)`.)")
s = s.replace("the title stamps in with a thud: the word MIRROR (Noto Serif Black, ivory, letter-spaced)", "the title stamps in with a thud: the word MIRROR (`LatoBlk`, ivory, widely letter-spaced)")
assert "Noto" not in s, [m.start() for m in re.finditer("Noto", s)]
old = "what your scene section names. No running subtitles, no artist name, no invented slogans."
new = """what your scene section names. No running subtitles, no artist name, no invented slogans.

**Fonts.** Only the open-licensed files in `mv/fonts/`: `"LatoBlk"` (weight 900 - the display face of the film:
big lettering, card indices, the title), `"LatoBold"` (700), `"LatoReg"` (400), `"LatoLight"` (300; elegant in
wide-tracked capitals) and `"InterVar"` (any weight). `layer.text()` defaults to LatoBlk. There is no serif.
Text may contain printable ASCII only; draw symbols (suits, eyes, arrows) as vector paths (`drawSuit`).
`core/fontguard.js` stops the render with an error if any other font or character is drawn."""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")
# fonts folder
for f in ["NotoSerif-Black.ttf", "NotoSerif-Bold.ttf", "LICENSE-NotoSerif-OFL.txt"]:
    q = ROOT / "mv/fonts" / f
    if q.exists(): q.unlink()
# dev pages: any Noto?
for q in (ROOT / "mv/src").rglob("*.js"):
    if "NotoSerif" in q.read_text(encoding="utf-8"):
        print("still mentions NotoSerif:", q)
print("fonts now:", sorted(x.name for x in (ROOT / "mv/fonts").iterdir()))
