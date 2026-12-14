// Choreography check: the hero alone, front or three-quarter view, with a time label.
import * as THREE from "three";
import { camera, world, post, overlayCtx, scene } from "./engine.js";
import { Rig, makeMaterials, crackTexture } from "./rig.js";
import { floor, wallCtx, wallTex, WALL, key, rimA, rimB, hemi, front } from "./stage.js";
import { buildHeroTrack } from "./choreo.js";
import { groove, BAR } from "./anim.js";

const q = new URLSearchParams(location.search);
const view = q.get("view") || "front";
const hero = new Rig(makeMaterials("hero", crackTexture(7, 1024, 16)), { seed: 1 });
world.add(hero.group);
const track = buildHeroTrack();
wallCtx.fillStyle = "#6a6258"; wallCtx.fillRect(0, 0, WALL.cw, WALL.ch);
wallTex.needsUpdate = true;
front.intensity = 1.5; hemi.intensity = 1.2;

export function update(t) {
  const pose = groove(track.at(t), t, q.get("groove") ? 0.03 : 0, 2);
  hero.apply(pose);
  const a = view === "side" ? 1.1 : view === "q" ? 0.6 : 0;
  camera.fov = 30;
  camera.position.set(Math.sin(a) * 4.7, 1.15, Math.cos(a) * 4.7);
  camera.lookAt(0, 1.0, 0);
  camera.updateProjectionMatrix();
  post.bloom = 0.3; post.vignette = 0; post.grain = 0;
  const g = overlayCtx;
  g.fillStyle = "#fff"; g.font = '700 110px "Inter"'; g.textAlign = "left";
  const bar = Math.floor(t / BAR + 1e-6);
  g.fillText(`${t.toFixed(2)}  b${bar}+${(t - bar * BAR).toFixed(2)}`, 60, 150);
  return { floorObjs: [floor] };
}
