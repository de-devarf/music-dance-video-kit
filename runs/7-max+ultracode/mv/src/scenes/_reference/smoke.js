// Kit smoke test (not part of the video): room + deck + Jack with the leap and the swap over the whole song,
// and the hero card in the first bars.   --query "only=_reference/smoke&sub=4"
import * as THREE from "three";
import { at, gap, kick, DUR } from "../../core/time.js";
import { dance, perform, featherLag, leap, leapPose, lipsync } from "../../core/choreo.js";
import { twinLag, cracks, gild, selfSeams } from "../../core/story.js";

export default {
  id: "smoke", t0: 0, t1: DUR + 1,
  init(stage, kit) {
    this.root = new THREE.Group();
    const keys = [{ t: 0, pose: "stand" }];
    const names = ["frame", "kingTut", "akimbo", "shrug", "tall", "squat", "runL", "runR", "proud", "goal", "floorTouch", "table"];
    for (let b = 4; b < 25; b++) [0, 1.75, 2.5, 3, 3.5].forEach((bt, i) => keys.push({ t: at(b, bt), pose: names[(b * 5 + i) % names.length], in: 0.1 }));
    this.dance = dance(keys);
    this.clones = null;
    return this.root;
  },
  update(t, stage, kit) {
    if (t < at(4)) {
      const hero = kit.use(kit.hero, this.root);
      hero.group.position.set(0, 0, 0); hero.group.scale.setScalar(3); hero.group.rotation.set(0, 0, t > 2.4 ? Math.min(1, (t - 2.4) / 0.8) * Math.PI : 0);
      hero.paint({ pose: { aL: [40, -60, 0], aR: [90, 90, 0], hR: "flat", mouth: lipsync(t) }, lowerPose: { aL: [40, -60, 0], aR: [60, 60, 0] }, cracks: cracks(t), open: 1 });
      stage.cam.pos = [0, 0, 7.4]; stage.cam.look = [0, 0, 0];
      kit.jack.group.visible = false; if (kit.room.group.parent) kit.room.group.visible = false; if (kit.deck.group.parent) kit.deck.group.visible = false;
      return;
    }
    kit.hero.group.visible = false; kit.jack.group.visible = true; kit.room.group.visible = true;
    stage.mirror.enabled = true;
    stage.twin = gap(t);
    stage.cam.pos = [0, 1.6, t > 60 ? 14 : 9.5]; stage.cam.look = [0, 1.0, 0]; stage.cam.aperture = 0.03; stage.cam.focus = stage.cam.pos[2];
    stage.post.shakeY = kick(t, 0.05) * 0.004 * (t > 25.6 ? 1 : 0);
    kit.use(kit.room, this.root).set(t, { gain: stage.twin ? 0.25 : 0.9 });
    kit.use(kit.deck, this.root).base(t);
    const jack = kit.use(kit.jack, this.root), lp = leap(t), lag = twinLag(t), G = { bounce: 0.06, nod: 4 };
    jack.group.position.set(0, lp.lift, 0);
    if (t > 67.2) {
      if (!this.clones) this.clones = [-4.6, -2.3, 2.3, 4.6].map((x, i) => { const c = jack.clone(); c.scale.x = i % 2 ? 1 : -1; c.userData.x = x; this.root.add(c); return c; });
      this.clones.forEach((c) => { c.visible = true; c.position.set(c.userData.x, lp.lift, 0); });
    } else if (this.clones) this.clones.forEach((c) => { c.visible = false; });
    jack.set(leapPose(perform(this.dance, t, G), lp), {
      twinPose: leapPose(perform(this.dance, t - lag, G, { seed: 9 }), lp), cracks: cracks(t), gild: gild(t),
      selfCracks: selfSeams(t), selfGild: selfSeams(t), featherLag: featherLag(this.dance, t),
    });
  },
};
