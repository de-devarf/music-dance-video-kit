// Entry point: loads fonts, builds the show and exposes window.renderAt(t).
import * as THREE from "three";
import { renderer, renderFrame, beginAccum, accumulate, present, W, H, post, POST_DEFAULT, overlayCtx } from "./engine.js";

const q = new URLSearchParams(location.search);
await Promise.all([
  document.fonts.load('100px "Bebas Neue"'),
  document.fonts.load('400 40px "Inter"'), document.fonts.load('800 40px "Inter"'),
]);

const mode = q.get("mode") || "show";
const mod = await import(mode === "lookdev" ? "./lookdev.js" : mode === "dance" ? "./dance.js" : "./show.js");

// sheet=cols,rows,dt : one screenshot holds cols*rows frames, dt seconds apart (for checking motion)
const sheet = q.get("sheet") ? q.get("sheet").split(",").map(Number) : null;

// mb=N : N moments inside each frame are averaged (motion blur over half the frame time). Every cut in
// the show sits on a frame boundary, and the moments are taken just after it, so cuts stay clean.
const MB = sheet ? 1 : Number(q.get("mb") || 4);
const SHUTTER = 0.5 / 30;
function drawOne(t, viewport) {
  beginAccum();
  for (let i = 0; i < MB; i++) {
    Object.assign(post, POST_DEFAULT, { tint: [1, 1, 1] });
    overlayCtx.setTransform(1, 0, 0, 1, 0, 0);
    overlayCtx.clearRect(0, 0, W, H);
    const env = mod.update(t + (i / MB) * SHUTTER + 1e-5);
    renderFrame(env);
    accumulate(1 / MB);
  }
  present(viewport, Math.round(t * 30), post.grain);
}

window.renderAt = async (t) => {
  if (sheet) {
    const [cols, rows, dt] = sheet;
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    const w = Math.floor(W / cols), h = Math.floor(H / rows);
    for (let i = 0; i < cols * rows; i++) {
      const cx = i % cols, cy = Math.floor(i / cols);
      drawOne(t + i * dt, { x: cx * w, y: H - (cy + 1) * h, w, h });
    }
  } else {
    drawOne(t, null);
  }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return "ok";
};
window.__info = Object.assign({ engine: "three", revision: THREE.REVISION, width: W, height: H, mode }, window.__info || {});
window.__ready = true;
