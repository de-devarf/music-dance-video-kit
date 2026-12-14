from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
p = ROOT / "mv/src/core/world.js"; s = p.read_text(encoding="utf-8")
old = """    this.type = new Layer(stage, { w: 24, h: 7, pxW: 2048, pxH: 597, mode: "alpha", lit: 0, foil: 0 });
    this.type.group.position.set(0, 4.3, -7.3);"""
new = """    this.type = new Layer(stage, { w: 13, h: 3.2, pxW: 2048, pxH: 504, mode: "alpha", lit: 0, foil: 0 });
    this.type.group.position.set(0, 4.0, -1.3);       // in front of the card blocks, behind and above the dancer"""
assert old in s; s = s.replace(old, new)
old = """   *   words  null = automatic: during the gap of a hook bar the words the voice sings alone appear on the wall,
   *          word by word (ink, so they are silver in the cold world and invisible in the warm one);
   *          false = never; or { text, size, color, y, opacity } to set lettering yourself (size in units, y offset)"""
new = """   *   words  null = automatic: during the gap of a hook bar (and bars 11, 14) the words the voice sings alone
   *          appear word by word as big lettering above the dancer (a sheet 13 x 3.2 centred at (0, 4.0, -1.3),
   *          in front of the card blocks). It is painted in ink: silver in the cold world, and it is hidden in
   *          the warm world. false = never; or { text, size, color, y, opacity, gain, warm } to set lettering
   *          yourself: size = letter size in units (auto-shrinks to fit the sheet), y = offset on the sheet,
   *          color e.g. PAL.gold with warm: true to show it in the warm world as well.
   *          room.type.group.position / scale may be changed for a special shot (set them every update)."""
assert old in s; s = s.replace(old, new)
old = """    const tk = w ? [w.text, w.size, w.color, w.y].join("|") : "";
    this.type.group.visible = !!w;
    if (w) {
      this.type.opacity = w.opacity ?? 1; this.type.gain = w.gain ?? 1.25;
      if (tk !== this._typeKey) {
        this.type.draw((g, L) => {
          let size = w.size ?? 3.0;
          g.save(); g.scale(1, -1); g.font = `900 ${size}px "NotoSerifBlk"`;
          const width = g.measureText(w.text).width; g.restore();
          if (width > 22.5) size *= 22.5 / width;
          L.text(w.text, 0, (w.y ?? 0) - size * 0.04, size, { font: "NotoSerifBlk", weight: 900, color: w.color || PAL.ink });
        });
      }
    }
    this._typeKey = tk;"""
new = """    const tk = w ? [w.text, w.size, w.color, w.y].join("|") : "";
    this.type.group.visible = !!w;
    this.type.group.position.set(0, 4.0, -1.3); this.type.group.scale.set(1, 1, 1);
    if (w) {
      this.type.opacity = w.opacity ?? 1; this.type.gain = w.gain ?? 1.3;
      this.type.show(w.warm ? "both" : "twin");
      if (tk !== this._typeKey) {
        this.type.draw((g, L) => {
          let size = w.size ?? 1.7;
          g.save(); g.scale(1, -1); g.font = `900 ${size}px "NotoSerifBlk"`; g.letterSpacing = `${size * 0.04}px`;
          const width = g.measureText(w.text).width; g.restore();
          if (width > 12.2) size *= 12.2 / width;
          L.text(w.text, 0, (w.y ?? 0) - size * 0.04, size, { font: "NotoSerifBlk", weight: 900, color: w.color || PAL.ink, spacing: size * 0.04 });
        });
      }
    }
    this._typeKey = tk;"""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

p = ROOT / "mv/src/core/set.js"; s = p.read_text(encoding="utf-8")
old = """        vA = tw * smoothstep(0.0, 0.8, p.y) * smoothstep(uBoxH, uBoxH - 1.5, p.y) * step(aRnd.y, 1.0);
        gl_PointSize = uSize * (0.5 + aRnd.w) * uScale * projectionMatrix[1][1] / max(0.1, -mv.z) * 0.5;"""
new = """        vA = tw * smoothstep(0.0, 0.8, p.y) * smoothstep(uBoxH, uBoxH - 1.5, p.y) * smoothstep(1.5, 4.0, -mv.z);
        gl_PointSize = min(uScale * 0.012, uSize * (0.5 + aRnd.w) * uScale * projectionMatrix[1][1] / max(0.1, -mv.z) * 0.5);"""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

p = ROOT / "docs/BRIEF.md"; s = p.read_text(encoding="utf-8")
old = "ON SURFACE - plus THE CAGE (bar 11), FAKE LOVE (bar 14), and XX XXXXXXX XXXXX XXXX in bar 3. `room.set()` shows\nthe gap words on the wall automatically."
new = "ON SURFACE - plus THE CAGE (bar 11), FAKE LOVE (bar 14), and XX XXXXXXX XXXXX XXXX in bar 3. `room.set()` shows\nthe gap words automatically as big silver lettering above the dancer (see `Room.set` in `core/world.js`)."
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")
print("ok")
