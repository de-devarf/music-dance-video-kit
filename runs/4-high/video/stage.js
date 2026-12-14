// The stage: reflective floor, a big screen wall driven by a 2D canvas, and the light rig.
import * as THREE from "three";
import { world, makeReflective, makeEnv, scene, L_BOTH } from "./engine.js";

// ---------- floor ----------
export const floorMat = makeReflective(new THREE.MeshStandardMaterial({ color: "#050506", roughness: 1.0, metalness: 0.0 }));
export const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
world.add(floor);

// ---------- screen wall (motion graphics behind the dancers) ----------
export const WALL = { w: 25.6, h: 9.6, z: -5.5, cw: 2560, ch: 960 };
export const wallCanvas = document.createElement("canvas");
wallCanvas.width = WALL.cw; wallCanvas.height = WALL.ch;
export const wallCtx = wallCanvas.getContext("2d");
export const wallTex = new THREE.CanvasTexture(wallCanvas);
wallTex.colorSpace = THREE.SRGBColorSpace;
wallTex.anisotropy = 8;
export const wallMat = new THREE.MeshBasicMaterial({ map: wallTex, color: new THREE.Color(1, 1, 1) });
export const wall = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w, WALL.h), wallMat);
wall.position.set(0, WALL.h / 2, WALL.z);
world.add(wall);
// wall canvas helpers: metres on the wall -> canvas pixels (origin: stage centre at floor level)
export const wx = (m) => WALL.cw / 2 + m * (WALL.cw / WALL.w);
export const wy = (m) => WALL.ch - m * (WALL.ch / WALL.h);
export const wpx = WALL.cw / WALL.w;   // pixels per metre

// ---------- lights ----------
export const hemi = new THREE.HemisphereLight("#8fa4c8", "#1a120a", 0.25);
world.add(hemi);
export const key = new THREE.SpotLight("#fff0d8", 130, 40, 0.5, 0.6, 1.6);
key.position.set(3.5, 7.5, 6.5);
key.target.position.set(0, 1, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004;
key.shadow.radius = 5;
key.shadow.camera.near = 2; key.shadow.camera.far = 30;
world.add(key, key.target);
export const rimA = new THREE.DirectionalLight("#ffb040", 1.6);   // warm, from behind-left
rimA.position.set(-6, 5, -5); rimA.target.position.set(0, 1, 0);
world.add(rimA, rimA.target);
export const rimB = new THREE.DirectionalLight("#58d0ff", 1.6);   // cold, from behind-right
rimB.position.set(6, 4, -5); rimB.target.position.set(0, 1, 0);
world.add(rimB, rimB.target);
export const front = new THREE.DirectionalLight("#ffffff", 0.0);  // flat front fill, usually off
front.position.set(0, 2, 10); front.target.position.set(0, 1, 0);
world.add(front, front.target);

// ---------- reflection environments ----------
export const ENV = {
  studio: makeEnv([
    { w: 6, h: 3, pos: [5, 6, 5], color: "#fff1dc", power: 7 },
    { w: 2, h: 8, pos: [-8, 4, -3], color: "#ffa733", power: 5 },
    { w: 2, h: 8, pos: [8, 4, -3], color: "#4ccfff", power: 5 },
    { w: 10, h: 1.2, pos: [0, 9, 0], color: "#ffffff", power: 2, lookY: 0 },
    { w: 14, h: 0.6, pos: [0, 0.3, 9], color: "#ffd9a0", power: 1.2 },
  ]),
  gold: makeEnv([
    { w: 16, h: 8, pos: [0, 4, -9], color: "#ffb640", power: 3 },
    { w: 8, h: 8, pos: [-9, 4, 0], color: "#ff9a20", power: 2.5 },
    { w: 8, h: 8, pos: [9, 4, 0], color: "#ffcf70", power: 2.5 },
    { w: 6, h: 3, pos: [4, 7, 6], color: "#fff4e0", power: 6 },
    { w: 12, h: 12, pos: [0, 10, 0], color: "#ffc860", power: 1.5, lookY: 0 },
  ], 0x1a0f02),
  cold: makeEnv([
    { w: 6, h: 3, pos: [-5, 6, 5], color: "#e6fbff", power: 7 },
    { w: 2, h: 8, pos: [-8, 4, -3], color: "#3fd0ff", power: 6 },
    { w: 2, h: 8, pos: [8, 4, -3], color: "#9ff0ff", power: 4 },
    { w: 10, h: 1.2, pos: [0, 9, 0], color: "#c8f4ff", power: 2, lookY: 0 },
  ], 0x010304),
};
scene.environment = ENV.studio;
scene.environmentIntensity = 1.0;
