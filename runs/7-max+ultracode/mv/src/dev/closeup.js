// Big single figure(s) for checking drawing detail. ?skin=jack&twin=0|1&pose=N&zoom=3.2
import { Layer, PAL } from "../core/paper.js";
import { drawPuppet } from "../core/puppet.js";
import { TEST_POSES } from "./poses.js";

export async function init(stage, q) {
  const L = new Layer(stage, { w: 16, h: 9, pxW: 1920, pxH: 1080, mode: "alpha" });
  stage.fixed.add(L.group);
  const twin = q.get("twin") === "1", z = +(q.get("zoom") || 3.4), pi = +(q.get("pose") || 0);
  const skins = (q.get("skin") || "jack,king,queen").split(",");
  return (t) => {
    stage.reset();
    stage.cam.pos = [0, 0, 10]; stage.cam.look = [0, 0, 0]; stage.cam.fov = 2 * Math.atan(4.5 / 10) * 180 / Math.PI;
    stage.post.vignette = 0; stage.post.grain = 0; stage.post.aberration = 0;
    stage.twin = twin ? 1 : 0;
    L.draw((g) => {
      skins.forEach((skin, i) => {
        g.save();
        g.translate((i - (skins.length - 1) / 2) * (15 / skins.length), -4.3 - (q.get("y") ? +q.get("y") : 0)); g.scale(z, z);
        drawPuppet(g, { ...TEST_POSES[pi], mouth: 0.5 }, { skin, ppu: L.ppu * z, cracks: twin ? 1 : 0, gild: t >= 1 ? 1 : 0, featherLag: 5 });
        g.restore();
      });
    });
  };
}
