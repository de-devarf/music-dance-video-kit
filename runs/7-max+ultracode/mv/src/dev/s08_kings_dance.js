// The Jack's dance of bars 8-9 as a strip of figures (copy of dev/dancesheet.js).
//   --query "dev=s08_kings_dance&sub=1&from=25.6&to=28.8&step=0.2&cols=8"
import { Layer } from "../core/paper.js";
import { drawPuppet } from "../core/puppet.js";
import { perform, leap, leapPose } from "../core/choreo.js";
import { BAR } from "../core/time.js";
import { makeDance } from "../scenes/s08_kings_parts.js";

export async function init(stage, q) {
  const L = new Layer(stage, { w: 16, h: 9, pxW: 1920, pxH: 1080, mode: "alpha" });
  stage.fixed.add(L.group);
  const d = makeDance(), from = +(q.get("from") || 25.6), to = +(q.get("to") || 32.0), step = +(q.get("step") || 0.2), cols = +(q.get("cols") || 8);
  const times = []; for (let t = from; t < to - 1e-6; t += step) times.push(t);
  const rows = Math.ceil(times.length / cols), cw = 16 / cols, ch = 9 / rows, sc = Math.min(cw / 2.3, ch / 3.2);
  return () => {
    stage.reset();
    stage.cam.pos = [0, 0, 10]; stage.cam.look = [0, 0, 0]; stage.cam.fov = 2 * Math.atan(4.5 / 10) * 180 / Math.PI;
    stage.post.vignette = 0; stage.post.grain = 0; stage.post.aberration = 0; stage.post.bloom = 0.1;
    L.draw((g) => {
      g.fillStyle = "#14151b"; g.fillRect(-8, -4.5, 16, 9);
      times.forEach((t, i) => {
        const x = -8 + (i % cols + 0.5) * cw, y = 4.5 - (Math.floor(i / cols) + 1) * ch + 0.34 * sc;
        const lp = leap(t), pose = leapPose(perform(d, t, { bounce: 0.05, nod: 4 }), lp);
        g.strokeStyle = "rgba(255,255,255,0.2)"; g.lineWidth = 0.008; g.beginPath(); g.moveTo(x - cw * 0.45, y); g.lineTo(x + cw * 0.45, y); g.stroke();
        g.save(); g.translate(x, y + lp.lift * sc); g.scale(sc, sc);
        drawPuppet(g, pose, { skin: "jack", ppu: L.ppu * sc });
        g.restore();
        const bar = Math.floor(t / BAR + 1e-9), beat = (t - bar * BAR);
        L.text(`${t.toFixed(2)}  b${bar}+${beat.toFixed(2)}`, x, y - 0.2 * sc, 0.13 * Math.min(1, sc * 1.4), { font: "InterVar", weight: 600, color: "#9fe" });
      });
    });
  };
}
