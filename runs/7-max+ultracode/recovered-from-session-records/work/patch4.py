from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

# ---- paper.js: dimmer cold look for the back side of sheets (card backs were bright silver slabs in the cold world)
p = ROOT / "mv/src/core/paper.js"; s = p.read_text(encoding="utf-8")
old = """  uniform float uMirrorDim;"""
new = """  uniform float uMirrorDim, uBackCold;"""
assert old in s; s = s.replace(old, new)
old = """    vec3 cold = neg * diff;"""
new = """    vec3 cold = neg * diff * ((!front && uBackMode > 0.5) ? uBackCold : 1.0);   // a back's ink ground stays dark when cold"""
assert old in s; s = s.replace(old, new)
old = """      uIsReflection: u.uIsReflection, uMirrorDim: { value: opts.mirrorDim ?? 1 },"""
new = """      uIsReflection: u.uIsReflection, uMirrorDim: { value: opts.mirrorDim ?? 1 }, uBackCold: { value: opts.backCold ?? 0.2 },"""
assert old in s; s = s.replace(old, new)
old = """ *   mirrorDim  extra brightness factor for this sheet's image in the floor reflection (1 = none)"""
new = """ *   mirrorDim  extra brightness factor for this sheet's image in the floor reflection (1 = none)
 *   backCold   brightness of the BACK side's non-foil colours in the cold look (default 0.2: a card back's ink
 *              ground would otherwise turn into a bright silver slab; its foil lines stay bright)"""
assert old in s; s = s.replace(old, new)
# Card: setter for tint and a reset helper
old = """  set twin(v) { this.material.uniforms.uTwinAmount.value = v; }
}"""
new = """  set twin(v) { this.material.uniforms.uTwinAmount.value = v; }
  /** Colour multiplier [r, g, b] (1,1,1 = none). */
  set tint(v) { this.material.uniforms.uTint.value.set(v[0], v[1], v[2]); }
}"""
assert old in s; s = s.replace(old, new, 1)
p.write_text(s, encoding="utf-8", newline="\n")

# ---- world.js: deck.base resets faces and tint; lettering fits the camera unless the scene placed it
p = ROOT / "mv/src/core/world.js"; s = p.read_text(encoding="utf-8")
old = """      c.opacity = 1; c.gain = 1; c.twin = 1;
      g.scale.set(1, 1, 1);"""
new = """      c.opacity = 1; c.gain = 1; c.twin = 1; c.tint = [1, 1, 1];
      c.face = this.faces[i];                       // a scene may have swapped faces or tinted cards: start clean
      g.scale.set(1, 1, 1);"""
assert old in s; s = s.replace(old, new)
old = """      const card = new Card(stage, { face: cardTexture(key), back, mirrorDim: 0.55 });
      this.group.add(card.group);
      this.cards.push(card); this.keys.push(key); this.slots.push(slot);"""
new = """      const card = new Card(stage, { face: cardTexture(key), back, mirrorDim: 0.55 });
      this.group.add(card.group);
      this.cards.push(card); this.keys.push(key); this.slots.push(slot); this.faces.push(cardTexture(key));"""
assert old in s; s = s.replace(old, new)
old = """    this.cards = []; this.keys = []; this.slots = [];"""
new = """    this.cards = []; this.keys = []; this.slots = []; this.faces = [];"""
assert old in s; s = s.replace(old, new)
old = """   * Homes: the four KINGS"""
new = """   * base() also restores every card's own face, tint, gain, opacity and scale, and resets the deck group's transform.
   * Homes: the four KINGS"""
assert old in s; s = s.replace(old, new)
old = """    this.group.visible = visible;
    if (!visible) return;
    const flip = faceUp === null"""
new = """    this.group.visible = visible;
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1);
    if (!visible) return;
    const flip = faceUp === null"""
assert old in s; s = s.replace(old, new)
old = """    const tk = w ? [w.text, w.size, w.color, w.y].join("|") : "";
    this.type.group.visible = !!w;
    this.type.group.position.set(0, 3.45, -1.3); this.type.group.scale.set(1, 1, 1);"""
new = """    const tk = w ? [w.text, w.size, w.color, w.y].join("|") : "";
    this.type.group.visible = !!w;
    this.type.group.position.set(0, 3.45, -1.3); this.type.group.scale.set(1, 1, 1);
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1);
    if (w && w.fit !== false) { if (!this._fit) this._fit = () => this._fitType(); this.stage.preRender.add(this._fit); }"""
assert old in s; s = s.replace(old, new)
old = """// ---------------------------------------------------------------------------------------------------------
const NCOL = 7, NROW = 4;"""
new = """/** After the scene's update: if the scene left the lettering sheet where set() put it, shrink / lower it so that
 *  it sits inside the frame of the final camera (close shots would crop it). A scene that moves or scales
 *  room.type.group itself, or passes words.fit = false, is left alone. */
Room.prototype._fitType = function () {
  const g = this.type.group, st = this.stage;
  if (!g.visible || g.position.x !== 0 || g.position.y !== 3.45 || g.position.z !== -1.3 || g.scale.x !== 1) return;
  const c = st.cam, d = Math.max(0.5, c.pos[2] - g.position.z);
  if (Math.abs(c.roll) > 0.02 || Math.abs(c.pos[0] - c.look[0]) > d * 0.5) return;        // odd angles: leave it
  const fh = 2 * d * Math.tan((c.fov * Math.PI) / 360), fw = fh * st.aspect;
  // centre of the frame on the lettering plane
  const k = (g.position.z - c.pos[2]) / ((c.look[2] - c.pos[2]) || -1e-6);
  const cx = c.pos[0] + (c.look[0] - c.pos[0]) * k, cy = c.pos[1] + (c.look[1] - c.pos[1]) * k;
  const sc = Math.min(1, (fw * 0.9) / 13);
  const top = cy + fh / 2 - 0.06 * fh, half = 0.82 * sc;                                   // letters are about 1.6 units tall at scale 1
  g.scale.set(sc, sc, 1);
  g.position.set(cx + (0 - cx) * 0.5, Math.min(3.45, top - half), -1.3);
};

// ---------------------------------------------------------------------------------------------------------
const NCOL = 7, NROW = 4;"""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

# ---- choreo.js: leapPose option
p = ROOT / "mv/src/core/choreo.js"; s = p.read_text(encoding="utf-8")
old = """/** A pose with the leap's crouch / tuck applied (returns a new pose). */
export function leapPose(pose, lp) {
  const p = fullPose(pose);
  p.y -= lp.squash;"""
new = """/** A pose with the leap's crouch / tuck applied (returns a new pose). squash: false leaves the hips alone
 *  (for landings in poses that are already as low as he can go, e.g. floorTouch). */
export function leapPose(pose, lp, { squash = true } = {}) {
  const p = fullPose(pose);
  if (squash) p.y = Math.max(p.y - lp.squash, Math.min(p.y, -0.9));"""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

# ---- dev/pipeline.js used the removed font name
p = ROOT / "mv/src/dev/pipeline.js"; s = p.read_text(encoding="utf-8")
s = s.replace('"NotoSerifBlk"', '"LatoBlk"')
p.write_text(s, encoding="utf-8", newline="\n")
print("ok")
