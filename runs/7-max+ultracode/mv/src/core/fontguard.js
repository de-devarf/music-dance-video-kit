// Font guard. Every letter in the video must come from an open-licensed font file in mv/fonts/ (Lato, Inter).
// A canvas silently falls back to a system font when a family is missing or lacks a glyph, so this module makes
// that impossible: setting a font that is not one of ours, or drawing a character outside printable ASCII
// (which both families cover completely), throws an error and the render stops.
//   Families:  "LatoBlk" (900)  "LatoBold" (700)  "LatoReg" (400)  "LatoLight" (300)  "InterVar" (100-900)
//   Symbols (suits, arrows, dots) are drawn as vector paths, never as text: see drawSuit() in core/cards.js.
export const FONTS = ["LatoBlk", "LatoBold", "LatoReg", "LatoLight", "InterVar"];

export function installFontGuard() {
  const P = CanvasRenderingContext2D.prototype;
  if (P.__fontGuard) return;
  P.__fontGuard = true;
  const desc = Object.getOwnPropertyDescriptor(P, "font");
  const families = (font) => {
    const m = /\d+(?:\.\d+)?px\s+(.+)$/.exec(font);
    return m ? m[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")) : [];
  };
  const help = `Use one of: ${FONTS.map((f) => `"${f}"`).join(", ")} (e.g. g.font = '900 40px "LatoBlk"').`;
  const checkFont = (font) => {
    const f = families(font);
    if (!f.length || !f.every((x) => FONTS.includes(x))) throw new Error(`font not allowed: ${font}. ${help}`);
  };
  Object.defineProperty(P, "font", {
    configurable: true,
    get() { return desc.get.call(this); },
    set(v) { checkFont(String(v)); desc.set.call(this, v); },
  });
  /** Every distinct string ever drawn as text, with the font family and the first time (window.__t) it was drawn:
   *  build/text_audit.py steps through the whole video and prints this list. */
  const drawn = (window.__drawnText = new Map());
  for (const name of ["fillText", "strokeText", "measureText"]) {
    const orig = P[name];
    P[name] = function (text, ...rest) {
      checkFont(desc.get.call(this));
      if (name !== "measureText") {
        const key = String(text);
        if (!drawn.has(key)) drawn.set(key, { font: families(desc.get.call(this)).join(","), t: window.__t ?? null, n: 0 });
        drawn.get(key).n++;
      }
      for (const ch of String(text)) {
        const c = ch.codePointAt(0);
        if (c < 32 || c > 126) throw new Error(`character "${ch}" (U+${c.toString(16).toUpperCase()}) cannot be drawn as text: only printable ASCII is allowed. Draw symbols as vector paths.`);
      }
      return orig.call(this, text, ...rest);
    };
  }
}

/** Throws if one of our families failed to load or does not render ASCII with its own glyphs. */
export async function assertFonts() {
  const g = document.createElement("canvas").getContext("2d");
  const desc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "font");
  const sample = "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 '.,!?-";
  for (const f of FONTS) {
    await document.fonts.load(`400 32px "${f}"`, sample);
    const loaded = [...document.fonts].some((ff) => ff.family.replace(/["']/g, "") === f && ff.status === "loaded");
    if (!loaded) throw new Error(`font file for "${f}" did not load`);
    // if the family lacked these glyphs, the two fallbacks would give different widths
    desc.set.call(g, `400 64px "${f}", monospace`); const a = g.measureText(sample).width;
    desc.set.call(g, `400 64px "${f}", serif`); const b = g.measureText(sample).width;
    if (Math.abs(a - b) > 0.01) throw new Error(`font "${f}" does not cover ASCII (it fell back to a system font)`);
  }
}
