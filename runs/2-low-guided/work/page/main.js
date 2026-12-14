import { W, H, vignette, hash } from "./core.js";
import * as s1 from "./s1.js";
import * as s2 from "./s2.js";
import * as s3 from "./s3.js";
import * as s3b from "./s3b.js";
import * as s4 from "./s4.js";
import * as s5 from "./s5.js";

export function drawFrame(g, t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  if (t < 12.8) s1.draw(g, t);
  else if (t < 25.59) s2.draw(g, t);
  else if (t < 38.39) s3.draw(g, t);
  else if (t < 54.38) s3b.draw(g, t);
  else if (t < 67.19) s4.draw(g, t);
  else s5.draw(g, t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  vignette(g, 0.5);
  // fine grain, a function of the frame number only
  const f = Math.round(t * 30);
  g.fillStyle = "rgba(255,255,255,0.035)";
  for (let i = 0; i < 500; i++) g.fillRect(hash(f * 1.7 + i) * W, hash(f * 3.1 + i * 2.3) * H, 2, 2);
}
