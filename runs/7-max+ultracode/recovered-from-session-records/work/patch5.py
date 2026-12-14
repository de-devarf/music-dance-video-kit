from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

# ---- puppet.js: a clone counts only when it is really being drawn; reset() of material state
p = ROOT / "mv/src/core/puppet.js"; s = p.read_text(encoding="utf-8")
old = """    const cloned = this.clones.some((c) => c.visible && c.parent && c.parent.visible);"""
new = """    // a clone counts only if it is really drawn: itself and every ancestor visible, up to a live scene
    const live = (o) => { let top = o; for (let q = o; q; q = q.parent) { if (!q.visible) return false; top = q; } return top.isScene === true; };
    const cloned = this.clones.some(live);"""
assert old in s; s = s.replace(old, new)
old = """  /** World position of a joint of the warm figure (name as in rig.solve: "tipL", "wrR", "crown", "anL", ...). */"""
new = """  /** Back to the neutral state (main.js calls this before every scene update): floor point at the origin, no
   *  rotation, scale 1, visible, both sheets at full opacity / gain 1 / no tint, each shown in its own world. */
  reset() {
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1); this.group.visible = true;
    for (const L of [this.warm, this.twin]) if (L) {
      const u = L.material.uniforms;
      u.uOpacity.value = 1; u.uGain.value = 1; u.uTint.value.set(1, 1, 1); u.uTwinAmount.value = 1; u.uFoil.value = 1; u.uLit.value = 0.25; u.uMirrorDim.value = 1;
      L.group.position.set(0, LAYER.cy, 0); L.group.rotation.set(0, 0, 0); L.group.scale.set(1, 1, 1); L.group.visible = true; L.mesh.visible = true;
    }
    this.warm.show(this.twin ? "warm" : "both"); if (this.twin) this.twin.show("twin");
  }
  /** World position of a joint of the warm figure (name as in rig.solve: "tipL", "wrR", "crown", "anL", ...). */"""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

# ---- world.js: reset() for Room, Deck (in base), HeroCard
p = ROOT / "mv/src/core/world.js"; s = p.read_text(encoding="utf-8")
old = """  /**
   * Set the room for time t. All optional:"""
new = """  /** Back to the neutral state (main.js calls this before every scene update). */
  reset() {
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1); this.group.visible = true;
    const home = [[this.wall, 0, 7.5, -7.5], [this.floor, 0, 0.002, -7.5], [this.beam, 0, 5, 0.3], [this.type, 0, 3.45, -1.3], [this.rings, 0, 0.004, 0]];
    for (const [L, x, y, z] of home) {
      L.group.position.set(x, y, z); L.group.rotation.set(0, 0, 0); L.group.scale.set(1, 1, 1);
      const u = L.material.uniforms; u.uOpacity.value = 1; u.uTint.value.set(1, 1, 1);
    }
    this.floor.opacity = 0.55; this.wall.gain = 0.85; this.beam.gain = 0.5;
    this.dust.points.position.set(0, 0, 0); this.dust.points.scale.set(1, 1, 1); this.dust.material.uniforms.uGain.value = 1.6;
  }
  /**
   * Set the room for time t. All optional:"""
assert old in s; s = s.replace(old, new, 1)
old = """      c.opacity = 1; c.gain = 1; c.twin = 1; c.tint = [1, 1, 1];
      c.face = this.faces[i];                       // a scene may have swapped faces or tinted cards: start clean"""
new = """      c.opacity = 1; c.gain = 1; c.twin = 1; c.tint = [1, 1, 1];
      c.face = this.faces[i];                       // a scene may have swapped faces or tinted cards: start clean
      const cu = c.material.uniforms; cu.uLit.value = 0.85; cu.uEdge.value = 0.35; cu.uFoil.value = 1; cu.uMirrorDim.value = 0.55;
      c.mesh.position.set(0, 0, 0); c.mesh.rotation.set(0, 0, 0); c.mesh.scale.set(c.w, c.h, 1); c.mesh.visible = true; c.mesh.layers.set(0);"""
assert old in s; s = s.replace(old, new)
old = """  paint(spec = {}) {
    this.layer.drawPx((g, W, H) => paintCourtCard(g, W, H, { rank: "J", suit: "eye", twinLower: true, ...spec }));
  }"""
new = """  paint(spec = {}) {
    this.layer.drawPx((g, W, H) => paintCourtCard(g, W, H, { rank: "J", suit: "eye", twinLower: true, ...spec }));
  }
  /** Back to the neutral state (main.js calls this before every scene update). */
  reset() {
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1); this.group.visible = true;
    const u = this.layer.material.uniforms; u.uOpacity.value = 1; u.uGain.value = 1; u.uTint.value.set(1, 1, 1); u.uLit.value = 0.6; u.uFoil.value = 1;
    this.layer.show("both");
  }"""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

# ---- kit.js: reset()
p = ROOT / "mv/src/kit.js"; s = p.read_text(encoding="utf-8")
old = """    use(obj, root) { const g = obj.group || obj; if (g.parent !== root) root.add(g); return obj; },
  };"""
new = """    use(obj, root) { const g = obj.group || obj; if (g.parent !== root) root.add(g); return obj; },
    /** Put every shared object that exists back to its neutral state (transform, visibility, material settings).
     *  main.js calls this before every scene update, so nothing leaks from one scene - or one frame - into another. */
    reset() { for (const k of ["jack", "jackB", "room", "hero"]) if (made[k]) made[k].reset(); },
  };"""
assert old in s; s = s.replace(old, new)
old = """// One instance of each exists for the whole video and each is built the first time it is touched. A scene must
// call kit.use() for what it shows and set its state every subframe (room.set, deck.base, jack.set, hero.paint):
// nothing carries over between scenes or frames."""
new = """// One instance of each exists for the whole video and each is built the first time it is touched. A scene must
// call kit.use() for what it shows and set its state every subframe (room.set, deck.base, jack.set, hero.paint):
// nothing carries over between scenes or frames. Before every scene update main.js calls kit.reset(), which puts
// the shared objects back to neutral (origin, visible, opacity and gain 1, no tint); deck.base() does the same
// for the 56 cards."""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")

# ---- main.js: call kit.reset() before each scene update
p = ROOT / "mv/src/main.js"; s = p.read_text(encoding="utf-8")
old = """      stage.reset();
      if (!s) return;                                   // no scene owns this time (only= mode): black"""
new = """      stage.reset(); kit.reset();
      if (!s) return;                                   // no scene owns this time (only= mode): black"""
assert old in s; s = s.replace(old, new)
p.write_text(s, encoding="utf-8", newline="\n")
print("ok")
