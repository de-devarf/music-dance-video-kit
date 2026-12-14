// The show: which scene plays when, plus the effects that run across scenes.
import { post, camera } from "./engine.js";
import * as ST from "./stage.js";
import { SANS, txt } from "./gfx.js";
import { g2, reset } from "./cast.js";
import { sceneMirror } from "./scene_mirror.js";
import { sceneGold } from "./scene_gold.js";
import { sceneVerse } from "./scene_verse.js";
import { sceneHookA, sceneHookB } from "./scene_hook.js";

const Q = new URLSearchParams(location.search);

export function update(t) {
  reset();
  let env;
  if (t < 12.8) env = sceneMirror(t);
  else if (t < 25.6) env = sceneGold(t);
  else if (t < 54.4) env = sceneVerse(t);
  else if (t < 67.2) env = sceneHookA(t);
  else env = sceneHookB(Math.min(t, 79.2));
  // a breath of hand-held movement on every shot
  camera.position.x += 0.012 * Math.sin(t * 0.9) + 0.006 * Math.sin(t * 2.3 + 1);
  camera.position.y += 0.008 * Math.sin(t * 1.1 + 2) + 0.004 * Math.sin(t * 2.9);
  camera.rotateZ(0.0022 * Math.sin(t * 0.7 + 0.5));
  camera.rotateX(0.0012 * Math.sin(t * 1.3 + 1.5));
  ST.wallTex.needsUpdate = true;
  if (Q.get("label")) {
    const big = Q.get("sheet") ? 130 : 40;
    txt(g2, t.toFixed(2), 20, big * 1.1, big, { font: SANS, weight: 700, align: "left", color: "#fff", stroke: 0 });
  }
  return env;
}

// Motion check (run with ?check=1 and --info): the largest per-frame jump of any body joint of the hero.
import { hero as _hero, twin as _twin } from "./cast.js";
if (Q.get("check")) {
  const names = ["pelvis", "head", "wrL", "wrR", "ankL", "ankR", "elL", "elR", "kneeL", "kneeR"];
  const out = [];
  let prev = null, prevVis = false;
  for (let n = 0; n < 2375; n++) {
    const t = n / 30;
    update(t);
    const vis = _hero.group.visible;
    const cur = {};
    for (const k of names) cur[k] = _hero.sk[k].clone().applyMatrix4(_hero.group.matrix.compose(_hero.group.position, _hero.group.quaternion, _hero.group.scale));
    if (prev && vis && prevVis) {
      let worst = 0, wn = "";
      for (const k of names) { const d = cur[k].distanceTo(prev[k]); if (d > worst) { worst = d; wn = k; } }
      if (worst > 0.28) out.push(`${t.toFixed(3)} ${wn} ${worst.toFixed(2)}`);
    }
    prev = cur; prevVis = vis;
  }
  window.__info = { jumps: out };
}
