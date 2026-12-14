// The timeline: which shot plays when, and the shared context every shot draws on.
import * as THREE from "three";
import { POSES, pose } from "./poses.js";
import { makePose, Rig } from "./rig.js";
import { makePorcelain, makeGold, makeEye } from "./materials.js";
import { DUR, pulse, power, bt } from "./music.js";
import { sspan, lerp, clamp } from "./util.js";
import { buildHall, buildMirror, buildPiece, buildCage, buildHearts, buildTally, buildCredits, buildLines, buildRing, buildEyes, buildMotes, Debris } from "./sets.js";
import { act1 } from "./act1.js";
import { act2 } from "./act2.js";
import { act3 } from "./act3.js";

export const lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

export function buildShots(world, overlay, Q) {
  if (Q.get("sheet") !== null) return poseSheet(world, overlay, Q);
  const C = makeContext(world);
  const list = [];
  const S = (name, a, b, fn, ov = null) => list.push({ name, a, b, fn, ov });
  act1(C, S); act2(C, S); act3(C, S);
  list.sort((x, y) => x.a - y.a);
  for (let i = 0; i < list.length - 1; i++) if (Math.abs(list[i].b - list[i + 1].a) > 1e-6) throw new Error(`gap or overlap after shot ${list[i].name}: ${list[i].b} vs ${list[i + 1].a}`);
  const only = Q.get("shot");
  return {
    list,
    shotAt(t) {
      if (only) return list.find((s) => s.name === only);
      for (const s of list) if (t < s.b) return s;
      return list[list.length - 1];
    },
    overlay(t, g, ov, shot) { if (shot.ov) { shot.ov(t, g, ov); return true; } return false; },
  };
}

// Everything the shots share: sets, extra figures, and the story state of the two leads.
function makeContext(w) {
  const C = { w };
  const add = (name, set) => { w.scene.add(set.group); w.sets[name] = set; C[name] = set; return set; };
  add("hall", buildHall());
  C.mirrorSet = add("mirrorSet", buildMirror());

  // Leads: how cracked / mended each one is at time t, and their eye light.
  C.looks = (t, { manGlow = 0, twinGlow = 0 } = {}) => {
    const kp = pulse("kick", t, 0.2, 0.7);
    const crack = sspan(t, 47.35, 48.75), gold = sspan(t, 48.8, 50.1);
    w.man.setLook({ crack, gold, missing: 0, fine: crack * 0.8, glow: manGlow + gold * (0.1 + 0.5 * kp), eye: [2.4, 1.15, 0.22] });
    const tg = sspan(t, 50.7, 52.4);
    w.twin.setLook({ crack: 1, gold: tg, missing: 0.1 * (1 - tg), fine: 1, glow: lerp(0.35 + twinGlow, 0.1 + 0.5 * kp, tg), tint: [0.5, 0.78, 1.0],
      eye: lerp3([0.6, 1.4, 3.0], [2.4, 1.15, 0.22], tg) });
  };

  // The mirror standing in the plane x = 0. stencil: the twin shows only through the pane (camera off the plane).
  C.mirrorOn = (t, { stencil = false, sheen = 0.5, edge = 1, ripple = 0, hit = null, frame = true } = {}) => {
    C.mirrorSet.group.visible = true;
    C.mirrorSet.set({ sheenAmount: sheen, edgeGlow: edge, t, ripple, hit, frameVisible: frame });
    C.mirrorSet.stencil.visible = stencil;
    w.twin.root.visible = true;
    w.twin.setStencil(stencil);
  };
  C.cam = (pos, target, fov, extra = {}) => { Object.assign(w.cam, { pos, target, fov }, extra); };
  C.hall.group.visible = false;

  // Shadow-only figures (they cast on the gold wall but are never seen themselves).
  C.shadow = w.newRig({ seed: 3, chain: false }); C.shadow.setGhost(true);
  C.mother = w.newRig({ seed: 4, chain: false, skirt: true, bun: true, cap: false }); C.mother.setGhost(true);
  // "They": the crowd. Same body with no cap, chain or gold: polished chrome, so all they do is reflect.
  const chrome = makePorcelain({ color: new THREE.Color(0.62, 0.65, 0.7), roughness: 0.16 });
  chrome.metalness = 1; chrome.clearcoat = 0; chrome.envMapIntensity = 1.5;
  const chromeJoint = new THREE.MeshStandardMaterial({ color: 0x2a2c33, metalness: 1, roughness: 0.3 });
  C.theyMat = chrome;
  C.theyEye = makeEye();
  C.they = [];
  for (let i = 0; i < 11; i++) C.they.push(w.newRig({ porcelain: chrome, gold: chromeJoint, eye: C.theyEye, chain: false, cap: false, goldHands: false }));
  add("eyes", buildEyes());
  // Dust in the air: call C.dust(t, centre, halfSize, colour) from a shot to show it.
  const motes = add("motes", buildMotes());
  C.dust = (t, c, h, color, size) => { motes.group.visible = true; motes.update(t, c, h, color, size); };
  return C;
}

// Shared neutral look for test pages.
export function testLook(w) {
  w.dome.set([0.02, 0.02, 0.025], [0.06, 0.06, 0.07]);
  w.light(w.hemi, { intensity: 0.5 }); w.hemi.color.setRGB(1, 1, 1); w.hemi.groundColor.setRGB(0.1, 0.1, 0.1);
  w.light(w.key, { pos: [3, 7, 6], target: [0, 1, 0], color: [1, 0.96, 0.9], intensity: 3.0, angle: 0.7, penumbra: 0.8 });
  w.light(w.rimA, { pos: [-6, 4, -5], target: [0, 1, 0], color: [1, 0.75, 0.45], intensity: 2.0 });
  w.light(w.rimB, { pos: [6, 4, -5], target: [0, 1, 0], color: [0.6, 0.75, 1], intensity: 2.0 });
  w.floor.uniforms.uBase.value.setRGB(0.02, 0.02, 0.024);
}

// Debug: every pose of the library on a row of figures. ?sheet=<page>&yaw=<radians>&per=<n>
function poseSheet(world, overlay, Q) {
  const names = Object.keys(POSES);
  const per = parseInt(Q.get("per") || "8", 10), page = parseInt(Q.get("sheet") || "0", 10), yaw = parseFloat(Q.get("yaw") || "0");
  const mine = names.slice(page * per, page * per + per);
  const rigs = mine.map(() => world.newRig({ seed: 2 }));
  const proj = new THREE.Vector3();
  const shot = {
    name: "sheet", a: 0, b: DUR,
    fn(t, w, post) {
      testLook(w);
      w.man.root.visible = false;
      rigs.forEach((r, i) => {
        r.root.visible = true;
        const p = makePose(pose(mine[i]));
        p.root = [(i - (mine.length - 1) / 2) * 1.45, p.root[1], 0];
        p.yaw = yaw;
        r.setPose(p);
        r.setLook({ eye: [2, 1.4, 0.5] });
      });
      Object.assign(w.cam, { pos: [0, 1.25, 13.5 * per / 8], target: [0, 0.95, 0], fov: 30, aperture: 0 });
      if (post) { post.bloom = 0.4; post.vignette = 0.2; post.grain = 0; post.ca = 0; }
    },
  };
  return {
    list: [shot], shotAt: () => shot,
    overlay(t, g, ov) {
      ov.font(34, 1);
      g.fillStyle = "#fff"; g.textAlign = "center";
      mine.forEach((n, i) => {
        proj.set((i - (mine.length - 1) / 2) * 1.45, 0, 0).project(world.camera);
        g.fillText(n, (proj.x * 0.5 + 0.5) * 1920, 1000);
      });
      return true;
    },
  };
}
