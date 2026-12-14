// The S16 poses and routine as a sheet of flat figures (copy of dev/dancesheet.js).
//   --query "dev=s16_break_dance&sub=1"                                   the named poses, with the pin
//   --query "dev=s16_break_dance&sub=1&from=51.2&to=54.4&step=0.1&cols=8"   the figure the audience sees, over time
import { Layer, PAL } from "../core/paper.js";
import { drawPuppet } from "../core/puppet.js";
import { twinLag } from "../core/story.js";
import { TAU } from "../core/util.js";
import { POSES16, makeDance, poseAt, isWarm, PIN_TALL, HEAD_R, K2, T_PIN } from "../scenes/s16_break_parts.js";

export async function init(stage, q) {
  const L = new Layer(stage, { w: 16, h: 9, pxW: 1920, pxH: 1080, mode: "alpha" });
  stage.fixed.add(L.group);
  const d = makeDance(), timeline = q.get("from") !== null;
  const from = +(q.get("from") || 51.2), to = +(q.get("to") || 54.4), step = +(q.get("step") || 0.1), cols = +(q.get("cols") || (timeline ? 8 : 5));
  const items = [];
  if (timeline) for (let t = from; t < to - 1e-6; t += step) items.push({ label: `${t.toFixed(2)} ${isWarm(t) ? "warm" : "cold"}`, pose: poseAt(d, isWarm(t) ? t : t - twinLag(t)), pin: t < T_PIN ? null : t < K2 ? PIN_TALL : 0 });
  else for (const k of Object.keys(POSES16)) items.push({ label: k, pose: POSES16[k], pin: k === "home" || k === "turn" ? 0 : PIN_TALL });
  const rows = Math.ceil(items.length / cols), cw = 16 / cols, ch = 9 / rows, sc = Math.min(cw / 2.5, ch / 2.9);
  return () => {
    stage.reset();
    stage.cam.pos = [0, 0, 10]; stage.cam.look = [0, 0, 0]; stage.cam.fov = 2 * Math.atan(4.5 / 10) * 180 / Math.PI;
    stage.post.vignette = 0; stage.post.grain = 0; stage.post.aberration = 0; stage.post.bloom = 0.1;
    L.draw((g) => {
      g.fillStyle = "#14151b"; g.fillRect(-8, -4.5, 16, 9);
      items.forEach((it, i) => {
        const x = -8 + (i % cols + 0.5) * cw, y = 4.5 - (Math.floor(i / cols) + 1) * ch + 0.3 * sc;
        g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 0.008; g.beginPath(); g.moveTo(x - cw * 0.47, y); g.lineTo(x + cw * 0.47, y); g.stroke();
        g.save(); g.translate(x, y); g.scale(sc, sc);
        drawPuppet(g, it.pose, { skin: "jack", ppu: L.ppu * sc });
        if (it.pin !== null) {       // the pin, in front of him
          g.strokeStyle = PAL.gold; g.lineWidth = 0.012; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, it.pin); g.stroke();
          g.fillStyle = "#000"; g.beginPath(); g.arc(0, it.pin, HEAD_R + 0.01, 0, TAU); g.fill();
          g.fillStyle = PAL.gold; g.beginPath(); g.arc(0, it.pin, HEAD_R, 0, TAU); g.fill();
        }
        g.restore();
        L.text(it.label, x, y - 0.17 * sc, 0.14 * Math.min(1, sc * 1.4), { font: "InterVar", weight: 600, color: "#9fe" });
      });
    });
  };
}
