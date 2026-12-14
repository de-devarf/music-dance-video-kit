// Bar 4 (12.8-16.0)  "Xxxxxxx xxxx xx xxxxxx xx x xxxx xxxx xx xxxx"
// REFERENCE SCENE: shows how a scene uses the kit. The card has opened into the gold room. The Jack, full
// figure, hangs from gold strings and does light footwork on the ticking hats; the strings yank him into
// jumping-jack shapes on the two snares (13.6, 15.2). His reflection in the mirror floor is the cold twin,
// half a beat late: the shadow he dances with. One card of the deck is dealt on every hat tick.
import * as THREE from "three";
import { at, snare, hat } from "../../core/time.js";
import { ease, span, lerp, fbm1 } from "../../core/util.js";
import { dance, perform, featherLag, combine } from "../../core/choreo.js";
import { twinLag, cracks, gild, stringOn } from "../../core/story.js";
import { Strings } from "../../core/set.js";

const T0 = at(4), T1 = at(5);

export default {
  id: "s04_shadow", t0: T0, t1: T1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());
    this.strings = new Strings(stage, 4, { radius: 0.006 }); root.add(this.strings.group);
    // poses are REACHED at the given times and held; "in" is the travel time before the hit
    this.dance = dance([
      { t: T0, pose: combine("stand", "hang") },
      { t: T0 + 0.4, pose: combine("stepL", { aL: [60, -40, -30], aR: [120, -30, -40] }), in: 0.2 },
      { t: at(4, 1), pose: combine("plie", "jackHalf"), in: 0.12 },                       // snare 13.6: the strings yank
      { t: at(4, 1.5), pose: combine("stepR", { aL: [110, -30, -40], aR: [50, -40, -30] }), in: 0.2 },
      { t: at(4, 2), pose: combine("stepL", { aL: [40, -60, 0], aR: [100, 40, 0] }), in: 0.18 },
      { t: at(4, 2.5), pose: combine("kneesIn", { aL: [70, 60, 0], aR: [70, 60, 0] }), in: 0.18 },
      { t: at(4, 3), pose: "jackOpen", in: 0.11 },                                         // snare 15.2
      { t: at(4, 3.5), pose: combine("jackClosed", { y: -0.08, head: -8 }), in: 0.2 },
      { t: at(5, 0), pose: combine("stand", "goal"), in: 0.16 },
    ]);
    return root;
  },

  update(t, stage, kit) {
    const u = span(t, T0, T1);
    stage.mirror.enabled = true; stage.mirror.gain = 0.5;
    // camera: a slow push from a wide shot; a little drift so that no frame is dead
    const drift = fbm1(t * 0.25, 3) * 0.12;
    stage.cam.pos = [drift + lerp(-0.8, 0.3, ease.inOutCubic(u)), 1.35, lerp(9.2, 6.6, ease.outCubic(u))];
    stage.cam.look = [0, 0.95, 0]; stage.cam.fov = 34; stage.cam.aperture = 0.035; stage.cam.focus = stage.cam.pos[2];
    stage.post.bloom = 0.6 + snare(t) * 0.35;

    kit.use(kit.room, this.root).set(t, { rays: ease.outCubic(span(t, T0, T0 + 1.2)), gain: 0.8 + 0.25 * snare(t) + 0.1 * hat(t), ripple: false });
    kit.use(kit.deck, this.root).base(t);

    const jack = kit.use(kit.jack, this.root);
    jack.group.position.set(0, 0, 0);
    const G = { bounce: 0.035, rate: 2, nod: 3 }, lag = twinLag(t);
    jack.set(perform(this.dance, t, G), {
      twinPose: perform(this.dance, t - lag, G, { seed: 9 }),                      // the shadow is late
      featherLag: featherLag(this.dance, t), twinFeatherLag: featherLag(this.dance, t - lag),
      cracks: cracks(t), gild: gild(t),
    });
    // strings from the wrists, the cap and the back of the belt up into the dark
    ["wrL", "wrR", "crown", "chest"].forEach((n, i) => {
      const p = this.root.worldToLocal(jack.world(n));
      this.strings.set(i, p, new THREE.Vector3(p.x * 0.55, 10, p.z), stringOn(i, t));
    });
  },
};
