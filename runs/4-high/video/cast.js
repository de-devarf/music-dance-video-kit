// The cast (dancers), the hero's track and the helpers every scene uses.
import * as THREE from "three";
import { camera, scene, world, post, overlayCtx, W, H, L_REAL, L_MIRROR, L_BOTH, floorUniforms } from "./engine.js";
import { Rig, P, makeMaterials, crackTexture } from "./rig.js";
import * as ST from "./stage.js";
import * as S from "./sets.js";
import { clamp, lerp, easeOut, easeIn } from "./anim.js";
import * as CH from "./choreo.js";

export const g2 = overlayCtx;
export const wg = ST.wallCtx;

const heroCracks = crackTexture(7, 1024, 16);
export const heroMats = makeMaterials("hero", heroCracks);
export const twinMats = makeMaterials("twin", heroCracks);
twinMats.body.emissiveMap = crackTexture(19, 1024, 16);
export const hero = new Rig(heroMats, { seed: 1 });
export const twin = new Rig(twinMats, { seed: 2 });
export const shade = new Rig(makeMaterials({ color: 0x000000 }), { seed: 3, shadows: false });
export const crew = [];
for (let i = 0; i < 16; i++) crew.push(new Rig(i % 2 ? heroMats : twinMats, { seed: 10 + i }));
export const rigs = [hero, twin, shade, ...crew];
for (const r of rigs) world.add(r.group);
hero.setLayer(L_REAL); hero.layer = L_REAL;
export const heroTrack = CH.buildHeroTrack();

export const seg = (t, a, b) => clamp((t - a) / (b - a));
export function cam(px, py, pz, tx, ty, tz, fov = 35, roll = 0) {
  camera.position.set(px, py, pz);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.lookAt(tx, ty, tz);
  camera.fov = fov;
  camera.updateProjectionMatrix();
}
export const camMix = (a, b, u) => cam(...a.map((v, i) => lerp(v, b[i] ?? v, u)));
export function setLight(l, intensity, color, pos, target) {
  l.intensity = intensity;
  if (color) l.color.set(color);
  if (pos) l.position.set(...pos);
  if (target) l.target.position.set(...target);
}
export function show(rig, pose, layer = L_REAL) {
  rig.group.visible = true;
  rig.apply(pose);
  if (rig.layer !== layer) { rig.setLayer(layer); rig.layer = layer; }
}
export function reset() {
  S.hideAllSets();
  for (const r of rigs) { r.group.visible = false; r.group.scale.set(1, 1, 1); r.group.position.y = 0; }
  ST.wall.visible = true; ST.wallMat.color.setScalar(1);
  ST.floor.visible = true; ST.floorMat.color.set("#050506"); ST.floorMat.roughness = 1.0;
  floorUniforms.uReflStrength.value = 0.5; floorUniforms.uReflBlur.value = 1.5; floorUniforms.uReflTint.value.set(1, 1, 1);
  setLight(ST.hemi, 0.25, "#8fa4c8");
  setLight(ST.key, 130, "#fff0d8", [3.5, 7.5, 6.5], [0, 1, 0]);
  ST.key.angle = 0.5; ST.key.penumbra = 0.6;
  setLight(ST.rimA, 1.6, "#ffb040", [-6, 5, -5], [0, 1, 0]);
  setLight(ST.rimB, 1.6, "#58d0ff", [6, 4, -5], [0, 1, 0]);
  setLight(ST.front, 0, "#ffffff", [0, 2, 10], [0, 1, 0]);
  scene.environment = ST.ENV.studio; scene.environmentIntensity = 1;
  heroMats.body.emissiveIntensity = 2.0; twinMats.body.emissiveIntensity = 0;
  S.glassMat.uniforms.uOn.value = 1; S.glassMat.uniforms.uCrackGlow.value = 3; S.glassMat.uniforms.uSheen.value = 0.06;
  S.glassMat.uniforms.uTint.value.set(0.5, 0.8, 0.95);
  S.glassEdgeMat.color.set("#ffc66a").multiplyScalar(2.2);
  S.goldMat.emissive.set(0x000000);
  wg.setTransform(1, 0, 0, 1, 0, 0); wg.globalAlpha = 1; wg.globalCompositeOperation = "source-over"; wg.filter = "none"; wg.shadowBlur = 0;
  g2.globalAlpha = 1; g2.globalCompositeOperation = "source-over"; g2.filter = "none"; g2.shadowBlur = 0;
}
// a word that pops in at t0 and leaves at t1
export const pop = (t, t0, t1, inD = 0.1, outD = 0.18) =>
  (t < t0 || t > t1 ? 0 : Math.min(easeOut((t - t0) / inD), 1 - easeIn(clamp((t - (t1 - outD)) / outD))));
