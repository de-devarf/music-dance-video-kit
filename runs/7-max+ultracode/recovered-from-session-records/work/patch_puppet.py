from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
p = ROOT / "mv/src/core/puppet.js"
s = p.read_text(encoding="utf-8")
a = s.index("// ---- Puppet: a figure standing in the 3D world, with its twin")
tail = r'''// ---- Puppet: a figure standing in the 3D world, with its twin ---------------------------------------------
const LAYER = { w: 3.6, h: 3.6, cy: 1.35 };   // the sheet the figure is drawn on: local x -1.8..1.8, y -0.45..3.15

/**
 * A puppet in the world. this.group is its floor point: move/rotate it as you like (keep y >= 0).
 *   const jack = kit.use(kit.jack, root);
 *   jack.set(pose, { twinPose, cracks, gild, selfCracks, selfGild, featherLag, twinFeatherLag, armsFront, fit });   // every update()
 * The WARM drawing is shown wherever the warm world is drawn; the TWIN drawing (own pose, cracks) wherever the
 * twin is drawn: the mirror-floor reflection normally, the upright figure while stage.twin = 1.
 *   twinPose              pose of the twin (default: the same pose). Use the pose from story.twinLag(t) seconds ago.
 *   cracks, gild          0..1 cracks on the twin, and how far they are filled with gold    (story.cracks / story.gild)
 *   selfCracks, selfGild  the same on the warm figure (from the pivot on the Jack wears the gold seams himself)
 *   fit                   true (default): the canvases are re-fitted to what the camera sees, so close-ups stay sharp
 * The figure must stay inside its sheet: x within +-1.8 and y within -0.45..3.15 of the floor point. Travel further
 * by moving jack.group; jump by raising jack.group.position.y.
 * After set(): this.joints (rig.solve of the warm pose) and this.world("tipL") -> THREE.Vector3 (world space) for
 * strings and props. Joint names: hip waist chest neck crown shL shR elL elR wrL wrR tipL tipR hipL hipR knL knR anL anR toeL toeR.
 * clone() gives another figure showing the SAME drawing somewhere else (see the method).
 */
export class Puppet {
  constructor(stage, { skin = "jack", back = null, px = 2048, twin = true } = {}) {
    this.stage = stage; this.skin = skin;
    const mk = () => new Layer(stage, { w: LAYER.w, h: LAYER.h, pxW: px, pxH: px, lit: 0.25, mapBack: back, backMode: back ? 2 : 0 });
    this.warm = mk(); this.warm.show(twin ? "warm" : "both");
    this.twin = twin ? mk() : null; if (this.twin) this.twin.show("twin");
    this.group = new THREE.Group();
    for (const L of [this.warm, this.twin]) if (L) { L.group.position.y = LAYER.cy; this.group.add(L.group); }
    this.joints = null; this.pose = null; this.clones = [];
  }
  /** Draw the figure for this subframe. */
  set(pose, { twinPose = null, cracks = 0, gild = 0, selfCracks = 0, selfGild = 0, featherLag = 0, twinFeatherLag = null, armsFront = null, shadow = 0.55, fit = true } = {}) {
    const st = this.stage, twinUp = st.twin > 0.5;
    this.pose = fullPose(pose);
    const draw = (L, p, o) => {
      L.draw((g) => { g.translate(0, -LAYER.cy); this._j = drawPuppet(g, p, { skin: this.skin, ppu: L.ppu, armsFront, shadow, ...o }); });
      return this._j;
    };
    const cloned = this.clones.some((c) => c.visible && c.parent && c.parent.visible);
    // the warm figure is upright unless the worlds are swapped; fit each canvas to what the camera sees of it
    if (fit && !cloned) this.warm.fitToCamera(st.mirror.enabled && twinUp); else this.warm.fitAll();
    this.joints = draw(this.warm, this.pose, { featherLag, cracks: selfCracks, gild: selfGild, seed: 5 });
    if (this.twin) {
      if (fit && !cloned) this.twin.fitToCamera(st.mirror.enabled && !twinUp); else this.twin.fitAll();
      draw(this.twin, twinPose ? fullPose(twinPose) : this.pose, { featherLag: twinFeatherLag ?? featherLag, cracks, gild, seed: 5 });
    }
    return this.joints;
  }
  /** World position of a joint of the warm figure (name as in rig.solve: "tipL", "wrR", "crown", "anL", ...). */
  world(name, target = new THREE.Vector3()) {
    const pt = figurePoint(this.pose, this.joints[name]);
    return this.group.localToWorld(target.set(pt[0], pt[1], 0));
  }
  /**
   * Another figure that shows this puppet's drawing (same pose, same twin) at another place: a THREE.Group whose
   * origin is its floor point. Add it to your root, position it, set clone.visible, and mirror it left-right with
   * clone.scale.x = -1. It costs nothing to draw: use it for rows, wedges and halls of mirrors.
   * While a clone is visible the canvases cover the whole figure (no camera fitting), so keep clone shots medium or wide.
   */
  clone() {
    const g = new THREE.Group();
    for (const L of [this.warm, this.twin]) if (L) {
      const m = new THREE.Mesh(L.mesh.geometry, L.material);
      m.layers.mask = L.mesh.layers.mask;
      m.onBeforeRender = L.mesh.onBeforeRender;
      m.scale.set(LAYER.w, LAYER.h, 1); m.position.set(0, LAYER.cy, 0);
      g.add(m);
    }
    this.clones.push(g);
    return g;
  }
}
'''
p.write_text(s[:a] + tail, encoding="utf-8", newline="\n")

p = ROOT / "mv/src/core/story.js"
s = p.read_text(encoding="utf-8")
if "FALLEN_KINGS" not in s:
    s += r'''
/** Where the four Kings lie after they fall in bar 8 (flat on the mirror floor, face up): scenes that show them agree on this.
 *  card.group.position.set(...pos); card.group.rotation.set(-Math.PI / 2, 0, rz). */
export const FALLEN_KINGS = [
  { key: "KS", pos: [-3.5, 0.02, 1.3], rz: 0.35 }, { key: "KH", pos: [-1.9, 0.02, 2.0], rz: -0.25 },
  { key: "KD", pos: [1.9, 0.02, 2.0], rz: 0.25 }, { key: "KC", pos: [3.5, 0.02, 1.3], rz: -0.35 },
];
/** From the pivot (54.4) on, the Jack himself wears the gold seams: pass this as selfCracks and selfGild to jack.set(). */
export function selfSeams(t) { return t >= 54.4 - 1e-6 ? 1 : 0; }
'''
    p.write_text(s, encoding="utf-8", newline="\n")
print("patched")
