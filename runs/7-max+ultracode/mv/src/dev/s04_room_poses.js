// Candidate poses for s04_room, flat on, in a row (a pose test sheet).
//   --query "dev=s04_room_poses&sub=1"
import { Layer } from "../core/paper.js";
import { drawPuppet } from "../core/puppet.js";
import { fullPose } from "../core/rig.js";
import { LIMP } from "../scenes/s04_room_parts.js";

const base = { x: 0.03, y: -0.3, pelvis: -3, spine: 8, head: -38, face: 1, aL: [84, 78, -150], aR: [5, 8, 4], hL: "open", hR: "open", blink: 0.75 };
const CANDS = [
  ["LIMP (current)", { ...LIMP, blink: 0.75 }],
  ["A knees same side R", { ...base, fL: [-0.2, 0, 20], fR: [0.17, 0, 0], kL: -1, kR: 1 }],
  ["B knees same side L", { ...base, fL: [-0.2, 0, 0], fR: [0.17, 0, 20], kL: 1, kR: -1 }],
  ["C knock, feet wide", { ...base, fL: [-0.46, 0, 14], fR: [0.42, 0, 0], kL: -1, kR: -1 }],
  ["D deeper, same side", { ...base, y: -0.38, x: 0.08, pelvis: -8, spine: 14, fL: [-0.22, 0, 24], fR: [0.16, 0, 0], kL: -1, kR: 1 }],
  ["E same side L deep", { ...base, y: -0.36, x: -0.06, pelvis: 6, spine: 2, fL: [-0.2, 0, 0], fR: [0.18, 0, 26], kL: 1, kR: -1 }],
];

export async function init(stage) {
  const L = new Layer(stage, { w: 16, h: 9, pxW: 1920, pxH: 1080, mode: "alpha" });
  stage.fixed.add(L.group);
  const cw = 16 / CANDS.length, sc = 2.4;
  return () => {
    stage.reset();
    stage.cam.pos = [0, 0, 10]; stage.cam.look = [0, 0, 0]; stage.cam.fov = 2 * Math.atan(4.5 / 10) * 180 / Math.PI;
    stage.post.vignette = 0; stage.post.grain = 0; stage.post.aberration = 0; stage.post.bloom = 0.1;
    L.draw((g) => {
      g.fillStyle = "#14151b"; g.fillRect(-8, -4.5, 16, 9);
      CANDS.forEach(([name, pose], i) => {
        const x = -8 + (i + 0.5) * cw, y = -2.6;
        g.strokeStyle = "rgba(255,255,255,0.2)"; g.lineWidth = 0.008; g.beginPath(); g.moveTo(x - cw * 0.45, y); g.lineTo(x + cw * 0.45, y); g.stroke();
        g.save(); g.translate(x, y); g.scale(sc, sc);
        drawPuppet(g, fullPose(pose), { skin: "jack", ppu: L.ppu * sc });
        g.restore();
        L.text(name, x, y - 0.4, 0.2, { font: "InterVar", weight: 600, color: "#9fe" });
      });
    });
  };
}
