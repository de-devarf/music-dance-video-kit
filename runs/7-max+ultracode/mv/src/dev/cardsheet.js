// Card sheet: a row of cards flat on, to check the artwork. ?keys=KS,QH,JE,AS,7D,10C,back&twin=0|1
import * as THREE from "three";
import { Card, CARD_W, CARD_H } from "../core/paper.js";
import { cardTexture } from "../core/cards.js";

export async function init(stage, q) {
  const keys = (q.get("keys") || "KS,QH,JE,AS,7D,10C,back").split(",");
  const root = new THREE.Group(); stage.world.add(root);
  const twin = q.get("twin") === "1";
  const cards = keys.map((k, i) => {
    const c = new Card(stage, { face: cardTexture(k, 1434), back: cardTexture("back", 1434), lit: 0 });
    c.group.position.set((i - (keys.length - 1) / 2) * 1.08, 0, 0);
    root.add(c.group); return c;
  });
  return (t) => {
    stage.reset();
    const span = keys.length * 1.08 + 0.2;
    stage.cam.pos = [0, 0, 10]; stage.cam.look = [0, 0, 0];
    stage.cam.fov = 2 * Math.atan(Math.max(span / stage.aspect, 1.55) / 2 / 10) * 180 / Math.PI;
    stage.post.vignette = 0; stage.post.grain = 0; stage.post.aberration = 0;
    stage.twin = twin ? 1 : 0;
  };
}
