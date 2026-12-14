// Look development: the dancer on the stage in a few test poses.
import * as THREE from "three";
import { camera, world, post, L_REAL, L_MIRROR } from "./engine.js";
import { Rig, P, makeMaterials, crackTexture, mirrorPose } from "./rig.js";
import { floor, wallCtx, wallTex, WALL, wx, wy } from "./stage.js";

const cracks = crackTexture(7);
const hero = new Rig(makeMaterials("hero", cracks), { seed: 1 });
world.add(hero.group);
const twin = new Rig(makeMaterials("twin", cracks), { seed: 1 });
world.add(twin.group);

const poses = [
  P(),
  P({ hip: [0.05, -0.12, 0], chest: [10, 8, 5], head: [-10, 5, 0], lh: [0.35, 0.35, 0.2], rh: [0.3, -0.2, 0.3], lf: [0.25, 0.05, 0, 20, 0], rf: [0.2, -0.05, 0, 15, 0] }),
  P({ hip: [0, -0.3, 0], chest: [0, 20, 0], lh: [0.5, 0.1, 0.1], rh: [0.5, 0.1, 0.1], lf: [0.35, 0, 0, 30, 0], rf: [0.35, 0, 0, 30, 0] }),
  P({ hip: [-0.1, -0.05, 0], hipRot: [0, 0, -6], chest: [-20, -5, 8], head: [20, -8, 0], lh: [0.1, 0.55, 0.05], rh: [-0.2, 0.0, 0.35], lf: [0.14, 0.0, 0, 10, 0], rf: [0.3, 0.25, 0.25, 0, 30] }),
];

export function update(t) {
  const g = wallCtx;
  const grad = g.createLinearGradient(0, 0, 0, WALL.ch);
  grad.addColorStop(0, "#050302"); grad.addColorStop(1, "#3a2408");
  g.fillStyle = grad; g.fillRect(0, 0, WALL.cw, WALL.ch);
  if (t < 2) { g.fillStyle = "#e89a1c"; g.font = '700px "Bebas Neue"'; g.textAlign = "center";
  g.fillText("MIRROR", wx(0), wy(1.2)); }
  wallTex.needsUpdate = true;

  const i = Math.floor(t) % poses.length;
  hero.apply(P(poses[i], { root: [-0.9, 0, 0] }));
  twin.apply(P(mirrorPose(poses[i]), { root: [0.9, 0, 0] }));
  const a = (t % 1) * 1.2 - 0.6;
  camera.fov = 32;
  const dd = t >= 4 ? 2.4 : 5.2;
  camera.position.set(Math.sin(a) * dd, 1.45, Math.cos(a) * dd);
  camera.lookAt(0, t >= 4 ? 1.4 : 0.95, 0);
  camera.updateProjectionMatrix();
  return { floorObjs: [floor] };
}
