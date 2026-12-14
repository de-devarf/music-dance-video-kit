// "Mirror Mirror" — every frame is a pure function of t (seconds on the passage clock).
import * as THREE from "three";
import { W, H, makeEnvironment, renderFrame, post, bright, g2 } from "./engine.js";
import { Dancer, mirrorPose } from "./rig.js";
import { groove, evalChoreo } from "./poses.js";
import { HERO, REFL } from "./choreo.js";
import { DATA } from "./data.js";

await document.fonts.load('900 100px "Inter"');
await document.fonts.load('500 100px "Inter"');

// ------------------------------------------------------------------ helpers
const PI = Math.PI, BEAT = 0.8;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const ss = (t, a, b) => { const u = lin(t, a, b); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;
const eo = (u) => 1 - Math.pow(1 - clamp(u), 3);
const ei = (u) => clamp(u) ** 3;
const win = (t, a, b, f = 0.15) => ss(t, a, a + f) * (1 - ss(t, b - f, b));
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
function pulse(list, t, k = 9) { let s = 0; for (const h of list) { if (h[0] > t) break; const dt = t - h[0]; if (dt < 0.9) s = Math.max(s, h[1] * Math.exp(-k * dt)); } return s; }
function count(list, t, from = 0) { let n = 0; for (const h of list) { if (h[0] > t) break; if (h[0] >= from) n++; } return n; }
const kick = (t, k = 9) => pulse(DATA.kick, t, k), snare = (t, k = 10) => pulse(DATA.snare, t, k), hat = (t, k = 16) => pulse(DATA.hat, t, k);
const env = (name, t) => { const a = DATA.env[name]; return a[clamp(Math.round(t * 100), 0, a.length - 1)]; };
const hit = (t, t0, k = 8) => (t < t0 ? 0 : Math.exp(-k * (t - t0)));
const EMBER = new THREE.Color(1.0, 0.24, 0.05), GOLD = new THREE.Color(1.0, 0.66, 0.2), tmpC = new THREE.Color();

function textMesh(str, { h = 1, weight = 900, color = 0xffffff, k = 1, spacing = 0 } = {}) {
  const px = 220, c = document.createElement("canvas");
  let g = c.getContext("2d");
  g.font = `${weight} ${px}px "Inter"`; g.letterSpacing = `${spacing * px}px`;
  const w = Math.ceil(g.measureText(str).width) + 40;
  c.width = w; c.height = Math.ceil(px * 1.2);
  g = c.getContext("2d");
  g.font = `${weight} ${px}px "Inter"`; g.letterSpacing = `${spacing * px}px`;
  g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(str, 20, c.height / 2 + px * 0.04);
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: new THREE.Color(color).multiplyScalar(k), depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry((h * w) / c.height, h), mat);
  m.userData.baseColor = new THREE.Color(color);
  return m;
}
const setK = (mesh, k) => mesh.material.color.copy(mesh.userData.baseColor).multiplyScalar(k);

// ------------------------------------------------------------------ scene
const scene = new THREE.Scene();
scene.environment = makeEnvironment();
scene.fog = new THREE.FogExp2(0x000000, 0.03);
const world = new THREE.Group();
scene.add(world);
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 200);

const floorMat = new THREE.MeshLambertMaterial({ color: 0x07070a, transparent: true, opacity: 0.8 });  // diffuse only: the gloss is the mirrored pass
const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), floorMat);
floor.rotation.x = -PI / 2; floor.receiveShadow = true;
scene.add(floor);

const key = new THREE.SpotLight(0xffffff, 4, 0, 0.7, 0.8, 0);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 5;
key.shadow.camera.near = 1; key.shadow.camera.far = 30;
world.add(key, key.target);
const rimA = new THREE.DirectionalLight(0xffffff, 1), rimB = new THREE.DirectionalLight(0xffffff, 1);
world.add(rimA, rimA.target, rimB, rimB.target);
const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.1);
scene.add(hemi);
function lights(o) {
  key.position.set(...o.key); key.target.position.set(...(o.keyAt || [0, 1, 0])); key.color.set(o.keyCol ?? 0xfff1dc); key.intensity = o.keyI ?? 4; key.angle = o.keyAngle ?? 0.7;
  rimA.position.set(...(o.rimA || [-4, 3, -5])); rimA.color.set(o.rimACol ?? 0x9fc0ff); rimA.intensity = o.rimAI ?? 2;
  rimB.position.set(...(o.rimB || [4, 3, -5])); rimB.color.set(o.rimBCol ?? 0xffc27a); rimB.intensity = o.rimBI ?? 2;
  hemi.intensity = o.hemi ?? 0.08; hemi.color.set(o.hemiCol ?? 0xffffff);
  scene.environmentIntensity = o.env ?? 0.6;
}
function cam(p, l, fov = 32, upAngle = null) {
  camera.position.set(p[0], p[1], p[2]);
  if (upAngle == null) camera.up.set(0, 1, 0); else camera.up.set(Math.sin(upAngle), 0, -Math.cos(upAngle));
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.lookAt(l[0], l[1], l[2]);
}
function shake(t, amt) {
  const k = kick(t, 12) * amt;
  camera.position.x += Math.sin(t * 91.3) * 0.03 * k; camera.position.y += Math.cos(t * 77.7) * 0.03 * k;
  camera.fov *= 1 - 0.035 * k; camera.updateProjectionMatrix();
}

// ------------------------------------------------------------------ dancers
function mkD(kind, parent, eyeColor) {
  const d = new Dancer({ kind, eyeColor });
  const holder = new THREE.Group(); holder.add(d.group); parent.add(holder);
  return { d, holder, pose: {} };
}
const tmpPose = {};
function dance(D, keys, b, { gv = 0, mirror = false, phase = 0, mod = null } = {}) {
  evalChoreo(keys, b, tmpPose);
  let p = mirror ? mirrorPose(tmpPose) : { ...tmpPose };
  if (gv) groove(p, b, gv, phase);
  if (mod) mod(p);
  D.pose = p;
  D.d.apply(p);
  D.holder.visible = true;
  return p;
}
const place = (D, x, z, rot = 0, sc = 1, y = 0) => { D.holder.position.set(x, y, z); D.holder.rotation.y = rot; D.holder.scale.setScalar(sc); };

// ------------------------------------------------------------------ MIRROR ROOM
const mirrorSet = new THREE.Group(); world.add(mirrorSet);
const AW = 1.7, AH = 2.85;
function archShape(w, h, y0 = 0) { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, y0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, PI, 0, true); s.lineTo(r, y0); s.lineTo(-r, y0); return s; }
{
  // the wall is one outline with the arch notched out of it (no hole needed)
  const s = new THREE.Shape(), r = AW / 2, cy = AH - r;
  s.moveTo(-40, -0.5); s.lineTo(-r, -0.5); s.lineTo(-r, cy); s.absarc(0, cy, r, PI, 0, true); s.lineTo(r, -0.5); s.lineTo(40, -0.5); s.lineTo(40, 16); s.lineTo(-40, 16); s.lineTo(-40, -0.5);
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide }));
  mirrorSet.add(wall);
}
const frameMat = new THREE.MeshStandardMaterial({ color: 0xe2a94a, metalness: 1, roughness: 0.4, emissive: 0xffb04a, emissiveIntensity: 0 });
function makeFrame() {
  const s = new THREE.Shape(), r = AW / 2, R = r + 0.13, cy = AH - r;
  s.moveTo(-R, 0); s.lineTo(-R, cy); s.absarc(0, cy, R, PI, 0, true); s.lineTo(R, 0); s.lineTo(r, 0); s.lineTo(r, cy); s.absarc(0, cy, r, 0, PI, false); s.lineTo(-r, 0); s.lineTo(-R, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 24 });
  geo.translate(0, 0, -0.05);
  return new THREE.Mesh(geo, frameMat);
}
const mFrame = makeFrame(); mirrorSet.add(mFrame);
// cracks in the glass, drawn progressively
const crackCv = document.createElement("canvas"); crackCv.width = 768; crackCv.height = 1288;
const crackG = crackCv.getContext("2d");
const crackTex = new THREE.CanvasTexture(crackCv);
const crackMat = new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffffff });
const glass = new THREE.Mesh(new THREE.PlaneGeometry(AW, AH), crackMat); glass.position.set(0, AH / 2, -0.012); mirrorSet.add(glass);
const sheenMat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0x8fb4ff, opacity: 0.05 });
{
  const c = document.createElement("canvas"); c.width = 128; c.height = 256; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 128, 256); gr.addColorStop(0, "#000"); gr.addColorStop(0.4, "#fff"); gr.addColorStop(0.5, "#333"); gr.addColorStop(0.62, "#bbb"); gr.addColorStop(1, "#000");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  sheenMat.map = new THREE.CanvasTexture(c);
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(AW, AH), sheenMat); sheen.position.set(0, AH / 2, -0.014); mirrorSet.add(sheen);
}
const CRACKS = [];
{
  const r = rng(11), cx = 0.44, cy = 0.5; // impact point: where the palms meet
  const grow = (x, y, a, d0, w, n, depth) => {
    let d = d0;
    for (let i = 0; i < n; i++) {
      const step = 0.03 + r() * 0.05, nx = x + Math.cos(a) * step, ny = y + Math.sin(a) * step * 0.62;
      CRACKS.push({ x0: x, y0: y, x1: nx, y1: ny, d, w });
      x = nx; y = ny; d += step; a += (r() - 0.5) * 0.42;
      if (depth < 2 && r() < 0.3) grow(x, y, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), d, w * 0.6, 2 + Math.floor(r() * 5), depth + 1);
      if (x < -0.05 || x > 1.05 || y < -0.05 || y > 1.05) break;
    }
  };
  for (let i = 0; i < 17; i++) grow(cx, cy, (i / 17) * 2 * PI + r() * 0.3, 0, 1.1 + r() * 0.9, 26, 0);
  // concentric rings near the impact
  for (const rad of [0.07, 0.15, 0.27]) for (let i = 0; i < 18; i++) if (r() < 0.6) {
    const a0 = (i / 18) * 2 * PI, a1 = ((i + 1) / 18) * 2 * PI, j = 1 + (r() - 0.5) * 0.25;
    CRACKS.push({ x0: cx + Math.cos(a0) * rad * j, y0: cy + Math.sin(a0) * rad * j * 0.62, x1: cx + Math.cos(a1) * rad * j, y1: cy + Math.sin(a1) * rad * j * 0.62, d: rad, w: 1.1 });
  }
}
let crackDrawn = -1;
function drawCracks(prog) {
  const q = Math.round(prog * 400);
  if (q === crackDrawn) return;
  crackDrawn = q;
  const g = crackG, w = crackCv.width, h = crackCv.height;
  g.clearRect(0, 0, w, h); g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#fff"; g.lineCap = "round";
  for (const c of CRACKS) {
    if (c.d > prog) continue;
    const u = clamp((prog - c.d) / 0.04);
    g.lineWidth = c.w; g.beginPath(); g.moveTo(c.x0 * w, (1 - c.y0) * h); g.lineTo(mix(c.x0, c.x1, u) * w, (1 - mix(c.y0, c.y1, u)) * h); g.stroke();
  }
  crackTex.needsUpdate = true;
}
function lightBars() {
  const g = new THREE.Group(), r = rng(5);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.55, 1.0).multiplyScalar(2.2) });
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 7, 0.05), mat); m.position.set((i - 4) * 1.9 + (r() - 0.5) * 0.6, 3.5, 7 + r() * 5); g.add(m); }
  g.userData.mat = mat;
  return g;
}
const barsReal = lightBars(); mirrorSet.add(barsReal);
const mirrorWorld = new THREE.Group(); mirrorWorld.scale.z = -1; mirrorSet.add(mirrorWorld);
const barsRefl = lightBars(); mirrorWorld.add(barsRefl);

const hero = mkD("obsidian", world, 0xfff2d8);
const reflIn = mkD("obsidian", mirrorWorld, 0xff7a3a);
const reflOut = mkD("obsidian", world, 0xff7a3a);
const shadowA = mkD("shadow", world), shadowB = mkD("shadow", world);

const crew = []; for (let i = 0; i < 8; i++) crew.push(mkD("obsidian", world, 0xffc070));
const allD = [hero, reflIn, reflOut, shadowA, shadowB, ...crew];

// ------------------------------------------------------------------ GOLD ROOM
const goldSet = new THREE.Group(); world.add(goldSet);
const WALLZ = -2.6;
const goldWallMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
{
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d");
  const gr = g.createRadialGradient(512, 330, 20, 512, 330, 620);
  gr.addColorStop(0, "#ffe19a"); gr.addColorStop(0.25, "#eeb040"); gr.addColorStop(0.55, "#a8690f"); gr.addColorStop(0.8, "#4a2804"); gr.addColorStop(1, "#140a01");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.globalAlpha = 0.16; g.fillStyle = "#000"; for (let x = 0; x < 1024; x += 8) g.fillRect(x, 0, 1.5, 512);
  g.globalAlpha = 0.1; g.fillStyle = "#fff"; for (let x = 4; x < 1024; x += 32) g.fillRect(x, 0, 1, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  goldWallMat.map = tex;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), goldWallMat); wall.position.set(0, 7, WALLZ); goldSet.add(wall);
}
const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b23e, metalness: 1, roughness: 0.26, flatShading: true });
const ingotGeo = new THREE.BoxGeometry(0.62, 0.17, 0.27);
{ const p = ingotGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.82); p.setZ(i, p.getZ(i) * 0.66); } ingotGeo.computeVertexNormals(); }
const INGOTS = [];
{
  const pile = (cx, cz, rot) => { for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 4 - lv; i++) for (let dz = 0; dz < (lv < 2 ? 2 : 1); dz++) INGOTS.push({ x: cx + (i - (3 - lv) / 2) * 0.66, y: 0.085 + lv * 0.175, z: cz + dz * 0.3 - 0.15, rot, fl: 0 }); };
  pile(-4.3, -1.3, 0.25); pile(4.7, -1.1, -0.3); pile(-7.5, -0.4, 0.5); pile(8, 0, -0.6);
  const r = rng(3);
  for (let i = 0; i < 30; i++) { const sx = r() < 0.5 ? -1 : 1; INGOTS.push({ x: sx * (1.7 + r() * 5.5), y: 1.3 + r() * 3.4, z: -1.6 + r() * 3.2, rot: r() * 6, fl: 1, ph: r() * 6, sp: 0.2 + r() * 0.5 }); }
}
const ingots = new THREE.InstancedMesh(ingotGeo, goldMat, INGOTS.length); ingots.castShadow = true; goldSet.add(ingots);
const dustGeo = new THREE.BufferGeometry();
{ const r = rng(9), n = 700, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (r() - 0.5) * 18; a[i * 3 + 1] = r() * 6; a[i * 3 + 2] = -2.4 + r() * 8; } dustGeo.setAttribute("position", new THREE.BufferAttribute(a, 3)); }
const dustMat = new THREE.PointsMaterial({ color: new THREE.Color(1, 0.72, 0.3).multiplyScalar(2.5), size: 0.028, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
const dust = new THREE.Points(dustGeo, dustMat); goldSet.add(dust);
const tally = [];
{
  const mat = new THREE.MeshBasicMaterial({ color: 0x050302 });
  for (let i = 0; i < 20; i++) {
    const grp = Math.floor(i / 5), k = i % 5;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, k === 4 ? 0.95 : 0.62, 0.01), mat);
    m.position.set(3.3 + grp * 0.95 + (k === 4 ? 0.24 : k * 0.16), 2.9, WALLZ + 0.02);
    if (k === 4) m.rotation.z = -1.05;
    goldSet.add(m); tally.push(m);
  }
}
const soulWords = ["XXX'X", "XXXX", "XXXX", "XXXX"].map((s) => { const m = textMesh(s, { h: 1.15, color: 0x070402 }); goldSet.add(m); return m; });
{
  const x0 = -0.8;
  const w0 = soulWords[0].geometry.parameters.width, w1 = soulWords[1].geometry.parameters.width, w2 = soulWords[2].geometry.parameters.width, w3 = soulWords[3].geometry.parameters.width;
  const gap = 0.02;
  soulWords[0].position.set(x0 - (w0 + w1 + gap) / 2 + w0 / 2, 2.32, WALLZ + 0.03); soulWords[1].position.set(x0 + (w0 + w1 + gap) / 2 - w1 / 2, 2.32, WALLZ + 0.03);
  soulWords[2].position.set(x0 - (w2 + w3 + gap) / 2 + w2 / 2, 1.42, WALLZ + 0.03); soulWords[3].position.set(x0 + (w2 + w3 + gap) / 2 - w3 / 2, 1.42, WALLZ + 0.03);
}
const soul = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.6).multiplyScalar(6) }));
const soulLight = new THREE.PointLight(0xffd9a0, 0, 6, 2);
world.add(soul, soulLight);

// ------------------------------------------------------------------ VERSE SETS
const verseSet = new THREE.Group(); world.add(verseSet);
const checker = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { g.fillStyle = "#fff"; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 4); tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(48, 48), new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: new THREE.Color(0.5, 0.33, 0.1), opacity: 0.5, depthWrite: false }));
  m.rotation.x = -PI / 2; m.position.y = 0.004; verseSet.add(m); return m;
})();
const pieceMat = new THREE.MeshStandardMaterial({ color: 0xe9ad42, metalness: 1, roughness: 0.2 });
const ivoryMat = new THREE.MeshPhysicalMaterial({ color: 0xe6dfd0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
const latheOf = (pts, seg = 28) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
const kingGeo = latheOf([[0.001, 0], [0.55, 0], [0.57, 0.12], [0.46, 0.2], [0.44, 0.3], [0.32, 0.42], [0.21, 0.95], [0.17, 1.65], [0.27, 1.76], [0.29, 1.84], [0.2, 1.93], [0.23, 2.3], [0.31, 2.48], [0.12, 2.54], [0.001, 2.54]]);
const queenGeo = latheOf([[0.001, 0], [0.5, 0], [0.52, 0.12], [0.42, 0.2], [0.4, 0.28], [0.28, 0.4], [0.18, 0.9], [0.15, 1.5], [0.25, 1.6], [0.27, 1.68], [0.18, 1.76], [0.2, 2.05], [0.27, 2.2], [0.001, 2.2]]);
const KINGS = [];
{
  const spots = [[-5.2, -4.2, 2.6], [-2.6, -4.8, 3.3], [0, -5.6, 3.14], [2.6, -4.8, 2.9], [5.2, -4.2, 3.7]];
  const order = [2, 0, 4, 1, 3], times = [25.59, 26.39, 26.98, 27.58, 28.39];
  spots.forEach((s, i) => {
    const pivot = new THREE.Group(), body = new THREE.Group();
    const m = new THREE.Mesh(kingGeo, pieceMat); m.castShadow = true; body.add(m);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.09), pieceMat), c2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.09), pieceMat);
    c1.position.y = 2.76; c2.position.y = 2.8; body.add(c1, c2);
    body.scale.setScalar(1.25);
    const phi = s[2]; // fall direction (angle in xz, 0 = +x)
    const dx = Math.cos(phi), dz = Math.sin(phi);
    pivot.position.set(s[0] + dx * 0.68, 0, s[1] + dz * 0.68); body.position.set(-dx * 0.68, 0, -dz * 0.68);
    pivot.add(body); verseSet.add(pivot);
    KINGS.push({ pivot, axis: new THREE.Vector3(dz, 0, -dx).normalize(), tFall: times[order.indexOf(i)] - 0.42 });
  });
}
const QUEENS = [];
{
  const crownGeo = (() => {
    const g = new THREE.Group();
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.16, 20, 1, true), pieceMat); band.material.side = THREE.DoubleSide; g.add(band);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 6), pieceMat); sp.position.set(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3); sp.rotation.z = -Math.cos(a) * 0.3; sp.rotation.x = Math.sin(a) * 0.3; g.add(sp); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), pieceMat); b.position.set(Math.cos(a) * 0.34, 0.36, Math.sin(a) * 0.34); g.add(b); }
    return g;
  })();
  [[-3.4, -2.6], [0, -3.6], [3.4, -2.6]].forEach((s, i) => {
    const q = new THREE.Mesh(queenGeo, ivoryMat); q.castShadow = true; q.position.set(s[0], 0, s[1]); q.scale.setScalar(1.35);
    const crown = crownGeo.clone(); crown.scale.setScalar(1.35);
    verseSet.add(q, crown); QUEENS.push({ q, crown, x: s[0], z: s[1], i });
  });
}
// price counter
const priceCv = document.createElement("canvas"); priceCv.width = 1400; priceCv.height = 260; const priceG = priceCv.getContext("2d");
const priceTex = new THREE.CanvasTexture(priceCv);
const price = new THREE.Mesh(new THREE.PlaneGeometry(12, 12 * 260 / 1400), new THREE.MeshBasicMaterial({ map: priceTex, transparent: true, depthWrite: false, color: new THREE.Color(1, 0.7, 0.25).multiplyScalar(2.2) }));
price.position.set(0, 4.3, -7.5); verseSet.add(price);
function drawPrice(t) {
  const g = priceG; g.clearRect(0, 0, 1400, 260);
  g.font = '900 230px "Inter"'; g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = "#fff";
  const final = "100000", locks = [30.18, 30.34, 30.5, 30.66, 30.82, 30.98];
  const xs = [300, 460, 620, 830, 990, 1150];
  g.fillText("$", 120, 138); g.fillText(",", 725, 138);
  for (let i = 0; i < 6; i++) {
    const lk = t >= locks[i];
    const d = lk ? final[i] : String(Math.floor(Math.abs(Math.sin(i * 12.9898 + Math.floor(t * 30) * 78.233) * 43758.5453)) % 10);
    g.globalAlpha = lk ? 1 : 0.55; g.fillText(d, xs[i], 138 + (lk ? -18 * hit(t, locks[i], 14) : 0));
  }
  g.globalAlpha = 1; priceTex.needsUpdate = true;
}
// cage
const cage = new THREE.Group(); verseSet.add(cage);
{
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a8a94, metalness: 1, roughness: 0.3 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 3.6, 8), mat); b.position.set(Math.cos(a) * 1.3, 1.8, Math.sin(a) * 1.3); b.castShadow = true; cage.add(b); }
  for (const y of [0.03, 3.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.045, 8, 48), mat); r.rotation.x = PI / 2; r.position.y = y; r.castShadow = true; cage.add(r); }
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.32, 0.7, 16, 1, true), mat); top.position.y = 3.95; cage.add(top);
}
// cinema screen
const scrCv = document.createElement("canvas"); scrCv.width = 1024; scrCv.height = 576; const scrG = scrCv.getContext("2d");
const scrTex = new THREE.CanvasTexture(scrCv); scrTex.colorSpace = THREE.SRGBColorSpace;
const screen = new THREE.Mesh(new THREE.PlaneGeometry(13, 13 * 9 / 16), new THREE.MeshBasicMaterial({ map: scrTex, color: new THREE.Color(1.1, 1.1, 1.1) }));
screen.position.set(0, 3.5, -5); verseSet.add(screen);
const CREDITS = [["STARRING", "MYSELF"], ["CO-STARRING", "MY REFLECTION"], ["DIRECTED BY", "PRIDE"], ["WRITTEN BY", "REGRET"], ["PRODUCED BY", "APPLAUSE"], ["STUNTS", "EVERY MISTAKE"], ["TO BE", "CONTINUED"], ["STARRING", "MYSELF"], ["CO-STARRING", "MY REFLECTION"]];
function drawScreen(t) {
  const g = scrG; g.fillStyle = "#1c1a17"; g.fillRect(0, 0, 1024, 576);
  if (t < 39.6) {
    // countdown leader
    const b = (t - 38.4) / 0.4, n = 3 - Math.floor(b), ph = b % 1;
    g.fillStyle = "#d9d2c2"; g.fillRect(0, 0, 1024, 576);
    g.fillStyle = "#b9b1a0"; g.beginPath(); g.moveTo(512, 288); g.arc(512, 288, 700, -PI / 2, -PI / 2 + ph * 2 * PI); g.closePath(); g.fill();
    g.strokeStyle = "#15130f"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 288); g.lineTo(1024, 288); g.moveTo(512, 0); g.lineTo(512, 576); g.stroke();
    for (const r of [200, 240]) { g.beginPath(); g.arc(512, 288, r, 0, 2 * PI); g.stroke(); }
    g.fillStyle = "#15130f"; g.font = '900 330px "Inter"'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(Math.max(1, n)), 512, 305);
  } else {
    // credits that never finish: they roll, then snap back
    const loop = ((t - 39.6) % 1.6) / 1.6, y0 = 620 - (t - 39.6) * 330 + Math.floor((t - 39.6) / 1.6) * 0;
    g.textAlign = "center"; g.textBaseline = "middle";
    const span = CREDITS.length * 150;
    CREDITS.forEach((c, i) => {
      let y = ((y0 + i * 150) % span + span) % span - 100;
      g.fillStyle = "#8a8474"; g.font = '500 26px "Inter"'; g.letterSpacing = "8px"; g.fillText(c[0], 512, y);
      g.fillStyle = "#f3eee2"; g.font = '900 64px "Inter"'; g.letterSpacing = "2px"; g.fillText(c[1], 512, y + 52);
    });
    g.letterSpacing = "0px";
    void loop;
  }
  // scratches and gate weave
  const r = rng(Math.floor(t * 30) + 77); g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) { const x = r() * 1024; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 20, 576); g.stroke(); }
  scrTex.needsUpdate = true;
}
// a studio backdrop with a soft pool of light
const cyc = (() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  const gr = g.createRadialGradient(256, 150, 10, 256, 150, 300); gr.addColorStop(0, "#fff"); gr.addColorStop(0.5, "#666"); gr.addColorStop(1, "#000");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 22), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(0, 7, -5.5); verseSet.add(m); return m;
})();
// TRUTH / HATE
const tTruth = textMesh("TRUTH", { h: 2.3, color: 0xffffff }), tHate = textMesh("HATE", { h: 2.6, color: 0xff1a1a });
tTruth.position.set(0, 2.25, -2.4); tHate.position.set(0, 2.3, -2.4); verseSet.add(tTruth, tHate);
// hearts
const heartGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.55); s.bezierCurveTo(-0.1, -0.4, -0.75, 0.0, -0.75, 0.38); s.bezierCurveTo(-0.75, 0.78, -0.18, 0.86, 0, 0.42); s.bezierCurveTo(0.18, 0.86, 0.75, 0.78, 0.75, 0.38); s.bezierCurveTo(0.75, 0.0, 0.1, -0.4, 0, -0.55); return new THREE.ShapeGeometry(s, 10); })();
const NH = 170, HEARTS = [];
{ const r = rng(21); for (let i = 0; i < NH; i++) HEARTS.push({ x: (r() - 0.5) * 13, z: -2 + r() * 5.5, t0: 45.82 + r() * 1.5, sp: 2.2 + r() * 2.6, sc: 0.14 + r() * 0.3, ph: r() * 6, hollow: r() < 0.5 }); }
const hearts = new THREE.InstancedMesh(heartGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.05, 0.16).multiplyScalar(1.15), side: THREE.DoubleSide }), NH); verseSet.add(hearts);

// ------------------------------------------------------------------ FINALE
const finaleSet = new THREE.Group(); world.add(finaleSet);
const NS = 320, SHARDS = [];
{
  const r = rng(42);
  for (let i = 0; i < NS; i++) {
    const a = r() * 2 * PI, el = (r() - 0.35) * 1.3;
    SHARDS.push({ x: (r() - 0.5) * AW, y: r() * AH, dir: new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el) * 0.8 + 0.1, Math.abs(Math.sin(a)) * Math.cos(el) * 1.6 - 0.3).normalize(), sp: 3 + r() * 13, sx: 0.03 + r() * 0.17, sz: 0.03 + r() * 0.13, ax: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), rs: 0.6 + r() * 3, ph: r() * 6 });
  }
}
const shardGeo = new THREE.CylinderGeometry(1, 1, 0.03, 3);
const shardMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ff, metalness: 1, roughness: 0.08, flatShading: true, envMapIntensity: 0.3 });
const shards = new THREE.InstancedMesh(shardGeo, shardMat, NS); finaleSet.add(shards);
const NE = 72;
const eq = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.62, 0.2) }), NE); finaleSet.add(eq);
const column = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1, 6), new THREE.MeshStandardMaterial({ color: 0x0c0c10, metalness: 0.9, roughness: 0.25, emissive: new THREE.Color(1, 0.6, 0.2), emissiveIntensity: 0, flatShading: true }));
column.castShadow = true; finaleSet.add(column);
const colRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.025, 6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.65, 0.22).multiplyScalar(3) })); colRing.rotation.x = PI / 2; finaleSet.add(colRing);
const farFrame = makeFrame(); farFrame.scale.setScalar(2.4); finaleSet.add(farFrame);
const beams = [];
{ const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.75, 0.4), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 4), mat.clone()); finaleSet.add(m); beams.push(m); } }
const tRise = textMesh("RISE", { h: 5, color: 0xffb040, k: 1.4 }), tFall = textMesh("FALL", { h: 5, color: 0xffb040, k: 1.4 });
finaleSet.add(tRise, tFall);

const sets = [mirrorSet, goldSet, verseSet, finaleSet];
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), E3 = new THREE.Euler();

// ------------------------------------------------------------------ 2D overlay
function title(t) {
  const a = win(t, 0.5, 3.6, 0.5);
  if (a <= 0) return;
  g2.globalAlpha = a; g2.fillStyle = "#f4ead8"; g2.textAlign = "left"; g2.textBaseline = "alphabetic";
  g2.font = '900 46px "Inter"'; g2.letterSpacing = "14px"; g2.fillText("MIRROR MIRROR", 110 - (1 - eo(lin(t, 0.5, 1.4))) * 30, 940);
  g2.font = '500 20px "Inter"'; g2.letterSpacing = "9px"; g2.fillStyle = "#d9a54e"; g2.fillText("ANNO DOMINI BEATS", 112, 978);
  g2.fillRect(112, 884, 64 * eo(lin(t, 0.6, 1.6)), 3);
  g2.letterSpacing = "0px"; g2.globalAlpha = 1;
}
function crowd(t) {
  const up = eo(lin(t, 21.05, 21.6)) * (1 - ss(t, 23.0, 24.4)), frozen = t > 22.2;
  if (up <= 0) return;
  const r = rng(8), tt = frozen ? 22.2 : t;
  g2.fillStyle = "#000";
  for (let i = 0; i < 30; i++) {
    const x = (i + 0.5) * (W / 30) + (r() - 0.5) * 30, sc = 0.8 + r() * 0.6, ph = r() * 6;
    const y = H + 250 * sc - up * (215 + r() * 90) * sc + Math.sin(tt * 4 + ph) * 6;
    const clap = Math.max(snare(tt, 7), 0.5 + 0.5 * Math.sin(tt * 2 * PI / 0.4 + ph * 0.3));
    g2.beginPath(); g2.arc(x, y, 34 * sc, 0, 2 * PI); g2.fill();
    g2.beginPath(); g2.ellipse(x, y + 120 * sc, 70 * sc, 90 * sc, 0, 0, 2 * PI); g2.fill();
    g2.lineCap = "round"; g2.strokeStyle = "#000"; g2.lineWidth = 22 * sc;
    const hx = (58 - 44 * clap) * sc, hy = y - 105 * sc - r() * 30;
    for (const s of [-1, 1]) { g2.beginPath(); g2.moveTo(x + s * 60 * sc, y + 70 * sc); g2.lineTo(x + s * 78 * sc, y - 20 * sc); g2.lineTo(x + s * hx, hy); g2.stroke(); g2.beginPath(); g2.ellipse(x + s * hx, hy - 14 * sc, 14 * sc, 24 * sc, s * 0.2, 0, 2 * PI); g2.fill(); }
  }
}
function letterbox(k) { if (k <= 0) return; const h = 132 * k; g2.fillStyle = "#000"; g2.fillRect(0, 0, W, h); g2.fillRect(0, H - h, W, h); }
function cropUI(t) {
  // the editing crop box closes in, then slides off the dancer
  const a = eo(lin(t, 41.3, 41.7));
  if (a <= 0 || t > 44.5) return;
  const u1 = eo(lin(t, 41.42, 42.1)), u2 = eo(lin(t, 42.18, 42.75)), u3 = eo(lin(t, 43.0, 43.5));
  let x0 = mix(40, 560, u1), x1 = mix(W - 40, W - 560, u1), y0 = mix(30, 150, u1), y1 = mix(H - 30, H - 110, u1);
  x0 = mix(x0, 1130, u2); x1 = mix(x1, 1800, u2);
  x0 = mix(x0, 1240, u3); x1 = mix(x1, 1840, u3); y0 = mix(y0, 240, u3); y1 = mix(y1, 800, u3);
  const applied = ss(t, 43.58, 43.72);
  g2.fillStyle = `rgba(0,0,0,${mix(0.62 * a, 1, applied)})`;
  g2.fillRect(0, 0, W, y0); g2.fillRect(0, y1, W, H - y1); g2.fillRect(0, y0, x0, y1 - y0); g2.fillRect(x1, y0, W - x1, y1 - y0);
  g2.strokeStyle = `rgba(255,255,255,${0.9 * a})`; g2.lineWidth = 2; g2.strokeRect(x0, y0, x1 - x0, y1 - y0);
  g2.lineWidth = 1; g2.strokeStyle = `rgba(255,255,255,${0.35 * a})`;
  for (let i = 1; i < 3; i++) { g2.beginPath(); g2.moveTo(mix(x0, x1, i / 3), y0); g2.lineTo(mix(x0, x1, i / 3), y1); g2.moveTo(x0, mix(y0, y1, i / 3)); g2.lineTo(x1, mix(y0, y1, i / 3)); g2.stroke(); }
  g2.strokeStyle = `rgba(255,255,255,${a})`; g2.lineWidth = 7; g2.lineCap = "square";
  for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g2.beginPath(); g2.moveTo(cx + sx * 44, cy); g2.lineTo(cx, cy); g2.lineTo(cx, cy + sy * 44); g2.stroke(); }
  for (const [cx, cy] of [[(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1]]) { g2.beginPath(); g2.moveTo(cx - 24, cy); g2.lineTo(cx + 24, cy); g2.stroke(); }
  for (const [cx, cy] of [[x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2]]) { g2.beginPath(); g2.moveTo(cx, cy - 24); g2.lineTo(cx, cy + 24); g2.stroke(); }
  g2.fillStyle = `rgba(255,255,255,${a})`; g2.font = '500 22px "Inter"'; g2.textAlign = "left"; g2.textBaseline = "alphabetic";
  g2.fillText(`${Math.round(x1 - x0)} × ${Math.round(y1 - y0)}`, x0 + 6, y0 - 12);
}

// ------------------------------------------------------------------ sections
function heroCracks(t) {
  // hidden until "every scar": then ember, turning to gold in the last hooks
  let k = 0;
  k += 0.55 * win(t, 9.75, 10.3, 0.12);                       // a flicker in the eyes
  if (t >= 47.38) k = 1.5 + 2.2 * hit(t, 47.4, 5) + 0.5 * kick(t);
  tmpC.copy(EMBER).lerp(GOLD, ss(t, 64.6, 66.4));
  hero.d.setCracks(tmpC, k);
  return k;
}

function sHook1(t, b) {
  mirrorSet.visible = true;
  scene.userData.clear = 0x020203; scene.fog.color.set(0x020308); scene.fog.density = 0.045;
  floorMat.color.set(0x06070a); floorMat.opacity = 0.78;
  const on = eo(lin(t, 0.0, 0.5)), on2 = eo(lin(t, 0.2, 1.3));
  lights({ key: [1.2, 5.5, 3.2], keyAt: [0, 1, 1.4], keyCol: 0xffe2bd, keyI: 4.2 * on2, keyAngle: 0.5, rimA: [1.5, 2.2, -6], rimACol: 0x8fb2ff, rimAI: 2.4 * on2, rimB: [-2.5, 2.6, 6], rimBCol: 0xa9c4ff, rimBI: 3.0 * on2, hemi: 0.05, env: 0.8 * on2 });
  frameMat.emissiveIntensity = 0.9 * hit(t, 0.0, 1.6) + 0.4 * hit(t, 6.5, 2) + 1.2 * hit(t, 11.18, 5) + 1.6 * hit(t, 11.98, 4);
  barsReal.userData.mat.color.setRGB(0.35, 0.55, 1.0).multiplyScalar(2.4 * on2); barsRefl.userData.mat.color.copy(barsReal.userData.mat.color);
  sheenMat.opacity = 0.05 * on;
  // glass cracks: hairline while the voice is alone, then two breaks on the two drum hits
  let prog = 0.07 * ss(t, 10.3, 11.1);
  prog = Math.max(prog, 0.5 * eo(lin(t, 11.18, 11.32)));
  prog = Math.max(prog, t >= 11.98 ? mix(0.5, 1.3, eo(lin(t, 11.98, 12.2))) : 0);
  drawCracks(prog);
  crackMat.color.setRGB(1, 1, 1).multiplyScalar(0.55 + 4 * hit(t, 11.18, 6) + 5 * hit(t, 11.98, 5));
  place(hero, 0, 1.5, PI); place(reflIn, 0, 1.5, PI);
  dance(hero, HERO, b, { gv: 0.12 });
  dance(reflIn, REFL, b, { gv: 0.12 });
  heroCracks(t);
  hero.d.setEyes(1.6 + 2.5 * win(t, 9.6, 10.4, 0.15));
  reflIn.d.setCracks(EMBER, 0.35 * on2 + 1.5 * win(t, 4.5, 6.4, 0.25) + 0.9 * ss(t, 9.6, 10.2) + 1.5 * hit(t, 11.18, 3) + 2 * hit(t, 11.98, 3));
  reflIn.d.setEyes(1.8 + 2 * win(t, 7.3, 8.3, 0.2));
  post.bloom.value = 0.5; post.vig.value = 0.9; post.exposure.value = 1.05; post.flash.value = 0.05 * hit(t, 11.18, 9) + 0.09 * hit(t, 11.98, 8);
  post.tint.value.set(0.94, 0.98, 1.08);
  if (t < 3.2) cam([mix(1.9, 1.25, eo(t / 3.6)), 1.45, mix(7.4, 5.6, eo(t / 3.6))], [0.1, 1.38, 0], 30);
  else if (t < 5.0) { const u = lin(t, 3.2, 5.0); cam([mix(2.9, 2.5, u), 1.25, mix(3.9, 3.6, u)], [0, 1.25, 0.2], 32); }
  else if (t < 6.5) { const u = lin(t, 5.0, 6.5); cam([1.05, mix(0.5, 0.42, u), mix(-3.5, -3.2, u)], [-0.15, 1.6, 1.5], 36); }
  else if (t < 8.28) { const u = lin(t, 6.5, 8.28); cam([0.62, 1.62, mix(2.9, 2.6, u)], [-0.05, 1.5, -1.5], 26); }
  else if (t < 10.22) { const u = lin(t, 8.28, 10.22); const hz = 1.5 - hero.pose.rz; cam([mix(0.22, 0.1, u), 1.63, hz - mix(1.25, 0.95, u)], [0, 1.64, hz], 20); }
  else if (t < 11.18) { const u = lin(t, 10.22, 11.18); cam([mix(1.5, 1.35, u), 1.5, mix(1.9, 1.7, u)], [-0.05, 1.42, 0], 26); }
  else { const u = lin(t, 11.18, 12.8); cam([1.2 + 0.3 * u, 1.35, mix(4.8, 5.8, eo(u))], [0.05, 1.4, 0], 30); camera.position.x += Math.sin(t * 80) * 0.05 * (hit(t, 11.18, 8) + hit(t, 11.98, 7)); }
  title(t);
  post.fade.value = eo(lin(t, 0, 0.35));
}

function sGold(t, b) {
  goldSet.visible = true;
  const dark = ss(t, 22.2, 23.9);     // "but the silence": the gold goes out
  scene.userData.clear = 0x030201; scene.fog.color.set(0x150a02); scene.fog.density = 0.018;
  floorMat.color.set(0x0d0803); floorMat.opacity = 0.72;
  goldWallMat.color.setRGB(1, 1, 1).multiplyScalar(mix(0.6 + 0.08 * snare(t), 0.012, dark));
  lights({ key: [2.5, 5.5, 6], keyAt: [-0.5, 1, 0], keyCol: 0xffd9a0, keyI: mix(2.6, 0.0, dark), rimA: [-5, 3, -1], rimACol: 0xffb85a, rimAI: mix(2.5, 0.05, dark), rimB: [5, 4, -1], rimBCol: 0xffd28a, rimBI: mix(2.0, 0.05, dark), hemi: mix(0.25, 0.0, dark), hemiCol: 0xffc980, env: mix(0.9, 0.12, dark) });
  place(hero, -0.8, 0.3, 0);
  dance(hero, HERO, b, { gv: 0.55 * (1 - dark) });
  heroCracks(t); hero.d.setEyes(1.5);
  // the shadow on the wall: a partner that answers one beat late, mirrored
  place(shadowA, 1.5, WALLZ + 0.06, 0, 1); shadowA.holder.scale.set(2.15, 2.15, 0.012);
  dance(shadowA, HERO, Math.max(16.01, b - 1), { gv: 0.55, mirror: true });
  shadowA.holder.visible = t < 23.4;
  // gold: ingots tick with the light hits
  const tick = hat(t, 14) * (1 - dark), nh = count(DATA.hat, t);
  INGOTS.forEach((g, i) => {
    if (g.fl) { const bump = (i % 5 === nh % 5 ? tick : 0); E3.set(g.ph + t * g.sp, g.rot + t * g.sp * 0.7, t * 0.3 + g.ph); Q.setFromEuler(E3); V3.set(g.x, g.y + Math.sin(t * 0.7 + g.ph) * 0.2, g.z); S3.setScalar(1 + 0.5 * bump); }
    else { E3.set(0, g.rot, 0); Q.setFromEuler(E3); const c = Math.cos(g.rot), s = Math.sin(g.rot); V3.set(g.x, g.y, g.z); S3.setScalar(1); void c; void s; }
    M4.compose(V3, Q, S3); ingots.setMatrixAt(i, M4);
  });
  ingots.instanceMatrix.needsUpdate = true;
  goldMat.envMapIntensity = mix(1.6, 0.2, dark);
  dust.position.y = (t - 12.8) * 0.05; dust.rotation.y = (t - 12.8) * 0.01;
  dustMat.opacity = mix(0.45 + 0.5 * tick, 0.1, dark);
  const nt = count(DATA.hat, t, 15.7);
  tally.forEach((m, i) => { m.visible = t > 15.7 && i < nt && t < 19.2; });
  const wt = [20.08, 20.28, 20.42, 20.56];
  soulWords.forEach((m, i) => { const a = t >= wt[i] && t < 22.4; m.visible = a; if (a) { const s = 1 + 0.25 * hit(t, wt[i], 10); m.scale.setScalar(s); m.material.opacity = 1 - ss(t, 22.0, 22.4); } });
  // the soul: a small light he holds at his chest
  const sv = ss(t, 19.6, 20.5);
  soul.visible = sv > 0.01; soulLight.intensity = sv * (1.5 + 2.5 * dark + 0.5 * Math.sin(t * 5));
  if (soul.visible) { const C = hero.d.j.C; V3.set(C.x, C.y + 0.02, C.z + 0.2); hero.d.group.localToWorld(V3); soul.position.copy(V3); soulLight.position.copy(V3); soul.scale.setScalar(sv * (1 + 0.15 * Math.sin(t * 6))); }
  post.bloom.value = 0.42; post.vig.value = 0.7; post.exposure.value = 1.0; post.tint.value.set(1.05, 1.0, 0.92);
  if (t < 16) { const u = lin(t, 12.8, 16); cam([mix(0.2, 0.7, u), 1.15, mix(6.6, 5.7, u)], [0.35, 1.65, -1], 30); }
  else if (t < 19.2) { const u = lin(t, 16, 19.2); cam([mix(-3.6, -2.2, u), 1.0, 4.4], [mix(1.0, 1.6, u), 1.9, -2], 33); }
  else if (t < 21.2) { const u = lin(t, 19.2, 21.2); cam([-0.8, 1.35, mix(4.0, 3.3, u)], [-0.8, 1.4, 0], 30); }
  else if (t < 22.4) { const u = lin(t, 21.2, 22.4); cam([0.2, 0.95, mix(6.4, 6.9, u)], [0.2, 1.7, 0], 32); }
  else { const u = lin(t, 22.4, 25.6); cam([-0.8, mix(1.8, 3.4, eo(u)), mix(5.2, 7.4, eo(u))], [-0.8, 1.0, 0], 30); }
  crowd(t);
}

function sVerse(t, b) {
  verseSet.visible = true;
  const bar = Math.floor((t - 25.6) / 3.2);    // 0..7
  scene.userData.clear = 0x030203; scene.fog.color.set(0x060308); scene.fog.density = 0.03;
  floorMat.color.set(0x08070a); floorMat.opacity = 0.78;
  const kk = kick(t), sn = snare(t);
  lights({ key: [-3, 6, 5], keyAt: [0, 1, 0], keyCol: 0xffe0c0, keyI: 3.0 + 1.5 * kk, rimA: [-5, 3, -4], rimACol: 0xff4a2a, rimAI: 2.5 + 2 * sn, rimB: [5, 3, -4], rimBCol: 0xffc060, rimBI: 2.5 + 2 * kk, hemi: 0.1, env: 1.1 });
  place(hero, 0, 0, 0);
  dance(hero, HERO, b, { gv: 1 });
  heroCracks(t); hero.d.setEyes(1.6 + sn);
  // pieces on the board
  const showBoard = t < 35.2;
  checker.visible = showBoard; cyc.visible = false; price.visible = false; cage.visible = false; screen.visible = false; tTruth.visible = tHate.visible = false; hearts.visible = false;
  for (const k of KINGS) {
    k.pivot.visible = showBoard;
    const tau = t - k.tFall; let a = 0;
    if (tau > 0) a = tau < 0.42 ? (PI / 2) * Math.pow(tau / 0.42, 2.4) : PI / 2 - 0.1 * Math.exp(-7 * (tau - 0.42)) * Math.abs(Math.sin(15 * (tau - 0.42)));
    k.pivot.quaternion.setFromAxisAngle(k.axis, -a);
  }
  for (const q of QUEENS) {
    const up = eo(lin(t, 28.7 + q.i * 0.05, 29.0 + q.i * 0.05));
    q.q.visible = q.crown.visible = t < 32 && t > 28.7;
    q.q.scale.set(1.35, 1.35 * Math.max(0.001, up), 1.35);
    const lift = ei(lin(t, 29.28 + q.i * 0.12, 30.5 + q.i * 0.12));
    q.crown.position.set(q.x, 2.2 * 1.35 * up + 0.12 + lift * 9 + 0.25 * ss(t, 29.2, 29.4), q.z);
    q.crown.rotation.set(lift * 3, t * 2 + lift * 9, lift * 2);
    q.crown.visible = q.crown.visible && lift < 1 && t < 32;
  }
  post.bloom.value = 0.45; post.vig.value = 0.85; post.exposure.value = 1.0 + 0.1 * kk; post.tint.value.set(1.04, 0.98, 0.95); post.fringe.value = 0.014 + 0.03 * kk;
  if (bar === 0) {
    if (t < 27.2) { const u = lin(t, 25.6, 27.2); cam([0, 0.5, mix(4.9, 4.2, u)], [0, 1.6, -1], 40); } else { const u = lin(t, 27.2, 28.8); cam([mix(-3.9, -3.4, u), 0.9, 3.0], [0.4, 1.45, -1.4], 36); }
    shake(t, 2.2);
  } else if (bar === 1) {
    price.visible = t > 29.95; if (price.visible) { drawPrice(t); price.material.color.setRGB(1, 0.7, 0.25).multiplyScalar(2.0 + 3 * hit(t, 30.98, 5)); }
    if (t < 30.18) { const u = lin(t, 28.8, 30.18); cam([mix(3.9, 3.3, u), 0.9, 4.6], [-0.3, 2.0, -1.5], 36); } else { const u = lin(t, 30.18, 32); cam([0, 0.85, mix(6.8, 6.0, u)], [0, 2.3, -2], 38); }
    shake(t, 1.6);
  } else if (bar === 2) {
    // from above: he kneels among the fallen kings
    const u = lin(t, 32, 35.2);
    key.position.set(0.5, 9, 1.5); key.intensity = 7; key.angle = 0.2; key.color.set(0xfff0d8); rimA.intensity = 1.2; rimB.intensity = 1.2;
    { const a = mix(-0.7, 0.35, u), R = mix(4.6, 3.6, u); cam([Math.sin(a) * R, mix(4.4, 3.4, u), Math.cos(a) * R], [0, 0.7, 0], 34); }
    shake(t, 0.8);
  } else if (bar === 3) {
    cage.visible = true;
    const drop = ei(lin(t, 34.97, 35.19));
    cage.position.y = (1 - drop) * 7 + 0.25 * hit(t, 35.19, 9) * Math.abs(Math.sin((t - 35.19) * 22)) + 9 * ei(lin(t, 38.15, 38.4));
    key.position.set(-2.2, 4.6, -4.6); key.intensity = 7 + 4 * kk; key.angle = 0.6; key.color.set(0xff5530);
    rimA.position.set(4, 2, 5); rimA.color.set(0x7c98ff); rimA.intensity = 3.0; rimB.position.set(-4, 3, 4); rimB.color.set(0xffd0b0); rimB.intensity = 1.6; hemi.intensity = 0.15;
    if (t < 36.8) { const u = lin(t, 35.2, 36.8); cam([mix(0.6, 0, u), 0.8, mix(5.6, 4.9, u)], [0, 1.6, 0], 36); }
    else { const a = mix(0.9, 1.9, lin(t, 36.8, 38.4)); cam([Math.cos(a) * 3.3, 1.5, Math.sin(a) * 3.3], [0, 1.35, 0], 34); }
    shake(t, 2.0); post.flash.value = 0.07 * hit(t, 35.19, 12);
  } else if (bar === 4) {
    screen.visible = true; drawScreen(t);
    lights({ key: [0, 3.5, 7], keyAt: [0, 1.2, 0], keyCol: 0xdfe6ff, keyI: 1.4 + 0.6 * Math.sin(t * 47), rimA: [-3, 4, -5], rimACol: 0xffffff, rimAI: 3.2, rimB: [3, 4, -5], rimBCol: 0xffffff, rimBI: 3.2, hemi: 0.03, env: 0.5 });
    const u = lin(t, 38.4, 41.6); cam([mix(0.5, -0.4, u), 1.0, mix(6.2, 5.2, u)], [0, 1.9, -2], 34);
    shake(t, 1.2); post.grain.value = 0.085; post.sat.value = 0.35; post.tint.value.set(1.05, 1.0, 0.9);
    letterbox(eo(lin(t, 38.4, 38.75)));
  } else if (bar === 5 && t < 44.5) {
    const lose = ss(t, 43.2, 43.5);
    cam([0, 1.3, 6.4], [0, 1.25, 0], 32);
    cyc.visible = true; cyc.material.color.setRGB(0.3, 0.36, 0.5);
    key.position.set(2, 6, 5); key.intensity = 5; rimA.intensity = 2.6; rimB.intensity = 2.6;
    post.fringe.value = 0.014 + 0.12 * lose * (0.5 + 0.5 * Math.sin(t * 60)); shake(t, 1.0 + 2 * lose);
    hero.d.group.position.x += lose * 0.06 * Math.sin(t * 90);
    cropUI(t);
  } else if (t < 47.2) {
    // TRUTH -> HATE, then the hearts get loud
    const hate = t >= 45.38;
    tTruth.visible = !hate && t >= 44.5; tHate.visible = hate;
    cyc.visible = true; if (hate) cyc.material.color.setRGB(0.5, 0.03, 0.04); else cyc.material.color.setRGB(0.1, 0.1, 0.13);
    tTruth.scale.setScalar(1 + 0.5 * hit(t, 44.52, 9)); setK(tTruth, 0.85 + 2 * hit(t, 44.52, 6));
    tHate.scale.setScalar(1 + 0.6 * hit(t, 45.38, 9)); tHate.rotation.z = -0.06 + 0.05 * Math.sin(t * 50) * hit(t, 45.38, 4); setK(tHate, 1.0 + 2.5 * hit(t, 45.38, 6));
    hearts.visible = t > 45.8;
    if (hearts.visible) {
      const loud = 1 + 0.5 * kk + 0.3 * sn;
      HEARTS.forEach((h, i) => {
        const tau = t - h.t0, y = -0.6 + tau * h.sp;
        V3.set(h.x + Math.sin(tau * 2 + h.ph) * 0.25, tau > 0 ? y : -5, h.z); E3.set(0, Math.sin(tau * 1.3 + h.ph) * 0.5, Math.sin(tau * 2 + h.ph) * 0.2); Q.setFromEuler(E3); S3.setScalar(h.sc * loud * eo(lin(tau, 0, 0.25)));
        M4.compose(V3, Q, S3); hearts.setMatrixAt(i, M4);
      });
      hearts.instanceMatrix.needsUpdate = true;
    }
    lights({ key: [2, 5, 6], keyAt: [0, 1.2, 0], keyCol: hate ? 0xffb0a0 : 0xffffff, keyI: 4.5, rimA: [-5, 3, -4], rimACol: hate ? 0xff2020 : 0xcfe0ff, rimAI: 4, rimB: [5, 3, -4], rimBCol: hate ? 0xff2060 : 0xcfe0ff, rimBI: 4, hemi: 0.12, env: 1.1 });
    const u = lin(t, 44.5, 47.2); cam([mix(-0.4, 0.4, u), 0.95, mix(5.0, 4.3, u)], [0, 1.7, -1], 36);
    shake(t, 2.0); post.flash.value = 0.1 * hit(t, 44.52, 10) + 0.1 * hit(t, 45.38, 10);
  } else {
    // every scar: the cracks light for the first time
    const u = lin(t, 47.2, 51.2);
    lights({ key: [0, 6, 3], keyAt: [0, 1, 0], keyCol: 0xffd0a0, keyI: 0.9, keyAngle: 0.4, rimA: [-4, 2, -4], rimACol: 0xff7a3a, rimAI: 1.6, rimB: [4, 2, -4], rimBCol: 0x6f8cff, rimBI: 1.2, hemi: 0.02, env: 0.35 });
    scene.fog.color.set(0x050203);
    if (t < 48.6) { const v = lin(t, 47.2, 48.6); cam([mix(0.95, 0.7, v), 1.35, mix(1.75, 1.5, v)], [0.02, 1.3, 0.05], 30); }
    else if (t < 50.0) { const v = lin(t, 48.6, 50.0); cam([mix(-1.2, -0.9, v), 0.75, mix(1.9, 1.7, v)], [0, 1.1, 0], 32); }
    else { const v = lin(t, 50.0, 51.2); cam([0, 1.3, mix(4.4, 3.5, eo(v))], [0, 1.25, 0], 30); }
    shake(t, 1.0); post.bloom.value = 0.6; void u;
  }
}

function sBreak(t, b) {
  mirrorSet.visible = true;
  scene.userData.clear = 0x010102; scene.fog.color.set(0x020308); scene.fog.density = 0.045;
  floorMat.color.set(0x06070a); floorMat.opacity = 0.78;
  const h1 = hit(t, 52.79, 4), h2 = hit(t, 53.58, 4);
  lights({ key: [1.2, 5.5, 3.2], keyAt: [0, 1, 1.4], keyCol: 0xffe2bd, keyI: 0.7 + 3 * (h1 + h2), keyAngle: 0.5, rimA: [0, 2.2, -6], rimACol: 0x8fb2ff, rimAI: 0.8 + 2 * (h1 + h2), rimB: [0, 2.2, 6], rimBCol: 0x8fb2ff, rimBI: 0.8 + 2 * (h1 + h2), hemi: 0.02, env: 0.3 + 0.5 * (h1 + h2) });
  frameMat.emissiveIntensity = 0.25 + 1.6 * (h1 + h2);
  barsReal.userData.mat.color.setRGB(0.35, 0.55, 1.0).multiplyScalar(1.0 + 3 * (h1 + h2)); barsRefl.userData.mat.color.copy(barsReal.userData.mat.color);
  drawCracks(1.3); crackMat.color.setRGB(1, 1, 1).multiplyScalar(0.5 + 3 * (h1 + h2) + 5 * ss(t, 54.2, 54.4));
  place(hero, 0, 1.5, PI); place(reflIn, 0, 1.5, PI);
  dance(hero, HERO, b, { gv: 0.1 });
  dance(reflIn, REFL, b, { gv: 0.1 });
  heroCracks(t); hero.d.setEyes(2);
  reflIn.d.setCracks(EMBER, 1.5 + 2 * (h1 + h2)); reflIn.d.setEyes(2.2);
  post.bloom.value = 0.6; post.vig.value = 0.95; post.tint.value.set(0.95, 0.98, 1.08); post.flash.value = 0.05 * (hit(t, 52.79, 9) + hit(t, 53.58, 9)) + 0.5 * ei(lin(t, 54.3, 54.4));
  if (t < 53.2) { const u = lin(t, 51.2, 53.2); cam([mix(-0.5, 0.2, u), 1.35, mix(5.4, 4.6, u)], [0, 1.4, 0.6], 30); }
  else { const u = lin(t, 53.2, 54.4); cam([mix(3.0, 2.5, u), 1.25, mix(2.6, 2.1, u)], [0, 1.4, 0.5], 32); }
}

// formation for the crew in the last hook: [x, z] in a V, then a ring
const VFORM = [[1.15, -0.7], [-1.15, -0.7], [2.3, -1.5], [-2.3, -1.5], [3.45, -2.3], [-3.45, -2.3], [0, -2.2], [1.15, -3.0], [-1.15, -3.0]];
function sFinale(t, b) {
  finaleSet.visible = true;
  const kk = kick(t), sn = snare(t), tau = t - 54.4;
  const B = t >= 67.2;
  scene.userData.clear = 0x020203; scene.fog.color.set(0x0a0503); scene.fog.density = 0.02;
  floorMat.color.set(0x0a0806); floorMat.opacity = 0.74;
  lights({ key: [-3, 7, 7], keyAt: [0, 1, 0], keyCol: 0xffe6c8, keyI: 3.4 + 1.6 * kk, keyAngle: 0.8, rimA: [-6, 3, -5], rimACol: 0xffb050, rimAI: 3 + 2 * kk, rimB: [6, 3, -5], rimBCol: 0x8fb0ff, rimBI: 2.6 + 2 * sn, hemi: 0.06, env: 0.75 });
  // shards: burst, then hang in the air
  const drag = (1 - Math.exp(-2.6 * tau)) / 2.6;
  SHARDS.forEach((s, i) => {
    V3.set(s.x, s.y, -1.2).addScaledVector(s.dir, s.sp * drag + 0.12 * tau);
    V3.y = Math.abs(V3.y - 0.1) + 0.1 + Math.sin(tau * 0.6 + s.ph) * 0.15 + 1.6 * (1 - Math.exp(-0.5 * tau)) * (0.3 + (i % 7) / 7);
    Q.setFromAxisAngle(s.ax, s.ph + tau * s.rs * (0.25 + 2.2 * Math.exp(-1.5 * tau)));
    S3.set(s.sx, 1, s.sz);
    M4.compose(V3, Q, S3); shards.setMatrixAt(i, M4);
  });
  shards.instanceMatrix.needsUpdate = true;
  // light columns that rise and fall with the music, on a circle around the stage
  const riseA = win(t, 57.0, 57.42, 0.12) + win(t, 69.8, 70.2, 0.12), fallA = ss(t, 57.42, 57.6) * (1 - ss(t, 58.0, 58.6)) + ss(t, 70.2, 70.4) * (1 - ss(t, 70.8, 71.4));
  for (let i = 0; i < NE; i++) {
    const a = (i / NE) * 2 * PI, band = ["low", "mid", "high"][i % 3];
    let hgt = 0.25 + 7.5 * Math.pow(env(band, t - (i % 7) * 0.012), 1.5) * (0.55 + 0.45 * Math.sin(i * 2.4) ** 2);
    hgt = hgt * (1 + 1.3 * riseA) * (1 - 0.92 * fallA) * eo(lin(tau, 0, 0.6));
    V3.set(Math.cos(a) * 15, hgt / 2, Math.sin(a) * 15); Q.identity(); S3.set(0.34, hgt, 0.34);
    M4.compose(V3, Q, S3); eq.setMatrixAt(i, M4);
  }
  eq.instanceMatrix.needsUpdate = true;
  eq.material.color.setRGB(1, 0.6, 0.2).multiplyScalar(0.8 + 1.0 * kk);
  // giant RISE / FALL words behind
  const rs = [[57.08, 57.42, 57.9], [69.86, 70.22, 70.7]];
  tRise.visible = tFall.visible = false;
  for (const [tr, tf, te] of rs) {
    if (t >= tr - 0.05 && t < tf) { tRise.visible = true; tRise.position.set(0, mix(-2, 5.0, eo(lin(t, tr - 0.05, tr + 0.25))), -11); }
    if (t >= tf && t < te) { tFall.visible = true; tFall.position.set(0, mix(8.5, -3, ei(lin(t, tf + 0.12, te))), -11); }
  }
  farFrame.visible = false; column.visible = colRing.visible = false;
  for (const m of beams) m.visible = false;

  // --- dancers ---
  const gold = ss(t, 64.6, 66.4);
  const cc = tmpC.copy(EMBER).lerp(GOLD, gold);
  heroCracks(t);
  hero.d.setEyes(1.8 + 1.5 * kk);
  const reflK = 1.5 + 0.6 * kk + 2 * hit(t, 54.4, 3);
  if (!B) {
    // duet: hero and his reflection, mirrored
    const mv = ss(t, 65.0, 66.6);
    place(hero, mix(-0.9, 0, mv), mix(0, 1.0, mv), 0);
    place(reflOut, mix(0.9, VFORM[0][0], mv), mix(0, VFORM[0][1], mv), 0);
    dance(hero, HERO, b, { gv: 1 });
    dance(reflOut, HERO, b, { gv: 1, mirror: true });
    reflOut.d.setCracks(cc, reflK); reflOut.d.setEyes(1.8 + 1.5 * kk, tmpC.clone());
    // "xxxxxxxx xxx xxxx xxxx": two giants behind
    const g = win(t, 59.5, 60.95, 0.12);
    if (g > 0) {
      place(shadowA, -4.2, -9, 0); place(shadowB, 4.2, -9, 0);
      shadowA.holder.scale.set(5.5, 5.5 * eo(g), 0.05); shadowB.holder.scale.set(5.5, 5.5 * eo(g), 0.05);
      dance(shadowA, HERO, b, {}); dance(shadowB, HERO, b, { mirror: true });
      
    }
    // the crew steps out of the light, one on each half beat
    crew.forEach((c, i) => {
      const t0 = 65.0 + i * 0.2, a = eo(lin(t, t0, t0 + 0.35));
      if (a <= 0) return;
      const f = VFORM[i + 1];
      place(c, f[0], f[1], 0); c.holder.scale.set(a, mix(1.6, 1, a), a);
      dance(c, HERO, b, { gv: 1, mirror: i % 2 === 0 });
      c.d.setCracks(cc, 1.3 + 4 * hit(t, t0, 4)); c.d.setEyes(2);
      const bm = beams[i]; bm.visible = true; bm.position.set(f[0], 2, f[1]); bm.scale.set(1 + 2 * hit(t, t0, 5), 3, 1); bm.material.opacity = 0.9 * hit(t, t0, 4); bm.lookAt(camera.position.x, 2, camera.position.z);
    });
  } else {
    // crew: V formation, then a ring around the hero, who rises on a column
    const ring = ss(t, 70.0, 70.9), colH = 2.6 * eo(lin(t, 72.5, 73.5));
    const turn = ss(t, 73.7, 74.4);
    place(hero, 0, mix(1.0, 0, ring), 0, 1, colH);
    dance(hero, HERO, b, { gv: 1 });
    column.visible = colH > 0.01; colRing.visible = column.visible;
    column.scale.set(1, Math.max(0.01, colH), 1); column.position.set(0, colH / 2, 0); colRing.position.set(0, colH + 0.01, 0);
    column.material.emissiveIntensity = 0.0;
    const others = [reflOut, ...crew];
    others.forEach((c, i) => {
      const f = VFORM[i], a = (i / 9) * 2 * PI + PI / 2 + PI / 9, R = 3.4;
      const rxp = Math.cos(a) * R, rzp = Math.sin(a) * R;
      const inward = Math.atan2(-rxp, -rzp);
      place(c, mix(f[0], rxp, ring), mix(f[1], rzp, ring), mix(0, inward + turn * PI, ring));
      // a canon: the move travels outward from the centre while the words say rise and fall
      const delay = (t > 69.4 && t < 70.4) ? Math.abs(f[0]) * 0.07 : (t > 70.9 && t < 73.0 ? (i % 3) * 0.0 : 0);
      const bow = win(t, 72.9, 74.0, 0.3);
      dance(c, HERO, b - delay, { gv: 1, mirror: i % 2 === 0, mod: bow > 0 ? (p) => { p.lf += 0.75 * bow; p.hp += 0.2 * bow; p.py -= 0.12 * bow; p.lhx = mix(p.lhx, 0.42, bow); p.rhx = mix(p.rhx, -0.42, bow); p.lhy = mix(p.lhy, -0.2, bow); p.rhy = mix(p.rhy, -0.2, bow); p.lhz = mix(p.lhz, -0.1, bow); p.rhz = mix(p.rhz, -0.1, bow); } : null });
      c.d.setCracks(GOLD, 1.3 + 0.7 * kk); c.d.setEyes(1.8 + 1.5 * kk, GOLD);
    });
    farFrame.visible = t > 77.4; farFrame.position.set(0, 0, -6);
    frameMat.emissiveIntensity = 0.15 + 0.5 * kk;
  }
  post.bloom.value = 0.5 + 0.1 * kk; post.vig.value = 0.8; post.exposure.value = 1.02 + 0.12 * kk; post.tint.value.set(1.04, 1.0, 0.94); post.fringe.value = 0.014 + 0.018 * kk;
  post.flash.value = 0.3 * hit(t, 54.4, 13) + 0.06 * hit(t, 67.2, 12);
  // --- cameras ---
  if (t < 57.6) { const u = lin(t, 54.4, 57.6); cam([mix(0.6, -0.3, u), mix(0.85, 1.0, u), mix(5.6, 4.5, eo(u))], [0, 1.3, 0], 33); shake(t, 2.4); }
  else if (t < 59.6) { const u = lin(t, 57.6, 59.6); cam([mix(-3.2, -2.2, u), 0.7, mix(4.0, 3.7, u)], [0.1, 1.25, 0], 34); shake(t, 1.8); }
  else if (t < 60.9) { const u = lin(t, 59.6, 60.9); cam([0, 0.3, mix(5.4, 4.8, u)], [0, 2.3, -1], 44); shake(t, 1.5); }
  else if (t < 64.2) { const u = lin(t, 60.9, 64.2); cam([mix(0.5, 0, u), 1.42, mix(5.0, 3.3, u)], [0, 1.38, 0], 28); shake(t, 1.2); }
  else if (t < 64.9) { const u = lin(t, 64.2, 64.9); cam([0, 1.67, mix(1.55, 1.4, u)], [0, 1.66, 0], 22); }
  else if (t < 67.2) { const u = lin(t, 64.9, 67.2); cam([mix(0.6, 0, u), mix(1.5, 2.6, eo(u)), mix(3.6, 10.5, eo(u))], [0, mix(1.4, 1.2, u), mix(0, -0.6, u)], 32); shake(t, 1.4); }
  else if (t < 68.8) { const u = lin(t, 67.2, 68.8); cam([0, 0.95, mix(7.6, 6.7, u)], [0, 1.3, -0.8], 36); shake(t, 2.2); }
  else if (t < 70.4) { const u = lin(t, 68.8, 70.4); cam([mix(-4.6, -3.4, u), 0.6, mix(3.9, 4.4, u)], [0.3, 1.3, -1.0], 36); shake(t, 2.0); }
  else if (t < 73.0) { const u = lin(t, 70.4, 73.0); cam([0, mix(11.5, 9.5, u), 0.02], [0, 0, 0], 36, mix(0, 0.5, u)); shake(t, 1.0); }
  else if (t < 76.8) { const u = lin(t, 73.0, 76.8), a = mix(2.3, 0.95, u); cam([Math.cos(a) * 6.8, mix(0.5, 1.1, u), Math.sin(a) * 6.8], [0, 2.7, 0], 38); shake(t, 1.6); }
  else if (t < 77.5) { const u = lin(t, 76.8, 77.5), hy = 2.6 + 1.66; cam([mix(0.25, 0.1, u), hy, mix(1.5, 1.15, u)], [0, hy, 0], 22); }
  else { const u = lin(t, 77.5, 79.2); cam([0, mix(1.1, 1.3, u), mix(9.6, 8.6, eo(u))], [0, 2.35, 0], 36); shake(t, 2.4); }
}

// ------------------------------------------------------------------ frame
function frame(t) {
  const b = t / BEAT;
  for (const s of sets) s.visible = false;
  for (const D of allD) { D.holder.visible = false; D.holder.scale.setScalar(1); D.holder.position.y = 0; }
  soul.visible = false; soulLight.intensity = 0;
  g2.clearRect(0, 0, W, H);
  post.bloom.value = 0.4; post.exposure.value = 1; post.fringe.value = 0.014; post.vig.value = 0.8; post.grain.value = 0.04; post.flash.value = 0; post.sat.value = 1; post.fade.value = 1; post.tint.value.set(1, 1, 1);
  bright.th.value = 0.95;
  key.angle = 0.7;
  if (t < 12.8) sHook1(t, b);
  else if (t < 25.6) sGold(t, b);
  else if (t < 51.2) sVerse(t, b);
  else if (t < 54.4) sBreak(t, b);
  else sFinale(t, b);
  post.seed.value = Math.floor(t * 30) % 997;
  renderFrame(scene, camera, world, floor, true);
}

window.renderAt = async (t) => {
  frame(t);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return "ok";
};
window.__info = { engine: "three", revision: THREE.REVISION };
window.__ready = true;
