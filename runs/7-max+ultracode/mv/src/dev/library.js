// Every named pose of the choreography library on one sheet, with its name. ?page=0|1  &skin=jack
import { Layer, PAL } from "../core/paper.js";
import { drawPuppet } from "../core/puppet.js";
import { POSES, P } from "../core/choreo.js";

export async function init(stage, q) {
  const L = new Layer(stage, { w: 16, h: 9, pxW: 1920, pxH: 1080, mode: "alpha" });
  stage.fixed.add(L.group);
  const names = Object.keys(POSES), per = 22, page = +(q.get("page") || 0), cols = 11;
  const list = names.slice(page * per, page * per + per);
  return () => {
    stage.reset();
    stage.cam.pos = [0, 0, 10]; stage.cam.look = [0, 0, 0]; stage.cam.fov = 2 * Math.atan(4.5 / 10) * 180 / Math.PI;
    stage.post.vignette = 0; stage.post.grain = 0; stage.post.aberration = 0; stage.post.bloom = 0.15;
    L.draw((g) => {
      g.fillStyle = "#15161c"; g.fillRect(-8, -4.5, 16, 9);
      list.forEach((n, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const x = -7.25 + col * 1.45, y = row === 0 ? 0.55 : -4.0;
        g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 0.01; g.beginPath(); g.moveTo(x - 0.6, y); g.lineTo(x + 0.6, y); g.stroke();
        g.save(); g.translate(x, y); g.scale(1.22, 1.22);
        drawPuppet(g, P(n), { skin: q.get("skin") || "jack", ppu: L.ppu * 1.22 });
        g.restore();
        L.text(n, x, y - 0.22, 0.17, { font: "InterVar", weight: 600, color: "#9fe" });
      });
    });
  };
}
