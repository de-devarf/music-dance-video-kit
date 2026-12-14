// Pose sheet: the puppet in a row of test poses, flat on, on a dark and a light ground. ?skin=jack|king|queen&twin=1
import * as THREE from "three";
import { Layer, PAL } from "../core/paper.js";
import { drawPuppet } from "../core/puppet.js";

export const TEST_POSES = [
  {},
  { aL: [90, 90, 0], aR: [90, 90, 0], hL: "flat", hR: "flat" },
  { aL: [165, 0, 0], aR: [165, 0, 0], fL: [-0.42, 0, 0], fR: [0.42, 0, 0], y: -0.06 },
  { y: -0.28, aL: [60, 80, 0], aR: [40, -100, 0], hL: "fist", hR: "fist", spine: 8, head: -6 },
  { aL: [-25, 120, 20], aR: [-25, 120, 20], hL: "flat", hR: "flat", y: -0.04, head: -12 },
  { aL: [90, 0, 0], aR: [120, 30, 0], hL: "point", hR: "open", face: -1, pelvis: -6, spine: 10, fR: [0.5, 0.25, 30], y: -0.05 },
  { kL: -1, kR: -1, y: -0.2, aL: [70, -120, 0], aR: [70, -120, 0], fL: [-0.3, 0, 0], fR: [0.3, 0, 0] },
  { turn: 60, aL: [40, 40, 0], aR: [40, 40, 0] },
];

export async function init(stage, q) {
  const L = new Layer(stage, { w: 16, h: 9, pxW: 1920, pxH: 1080, mode: "alpha", foil: 1 });
  stage.fixed.add(L.group);
  const skin = q.get("skin") || "jack", twin = q.get("twin") === "1";
  return (t) => {
    stage.reset();
    stage.cam.pos = [0, 0, 10]; stage.cam.look = [0, 0, 0]; stage.cam.fov = 2 * Math.atan(4.5 / 10) * 180 / Math.PI;
    stage.post.vignette = 0; stage.post.grain = 0; stage.post.aberration = 0;
    stage.twin = twin ? 1 : 0;
    L.draw((g) => {
      g.fillStyle = PAL.ivory; g.fillRect(0, -4.5, 8, 9);
      const n = TEST_POSES.length;
      TEST_POSES.forEach((p, i) => {
        const col = i % 4, row = Math.floor(i / 4);
        g.save();
        g.translate(-6.6 + col * 4.1 + (col > 1 ? 0.3 : 0), row === 0 ? 0.6 : -4.1); g.scale(1.55, 1.55);
        drawPuppet(g, { ...p, mouth: (i % 3) / 2 }, { skin, ppu: L.ppu * 1.55, cracks: twin ? 1 : 0, gild: t > 1 ? 1 : 0, featherLag: (i - 3) * 6 });
        g.restore();
      });
    });
  };
}
