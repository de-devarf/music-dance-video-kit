// Set pieces: the mirror glass, the frame made of four L blocks, kings, crowns, cage bars, columns,
// shards, light shafts and dust. Everything is built once; scenes switch pieces on and place them.
import * as THREE from "three";
import { world, mirrorUniforms, L_REAL, L_MIRROR, setLayer, floorUniforms } from "./engine.js";
import { rng } from "./anim.js";

export const goldMat = new THREE.MeshStandardMaterial({ color: "#ffbf55", roughness: 0.3, metalness: 1.0, envMapIntensity: 1.0 });
export const darkGoldMat = new THREE.MeshStandardMaterial({ color: "#b07a22", roughness: 0.45, metalness: 1.0, envMapIntensity: 0.8 });
export const steelMat = new THREE.MeshStandardMaterial({ color: "#20262b", roughness: 0.35, metalness: 1.0, envMapIntensity: 0.9 });

const all = [];
function reg(o) { all.push(o); o.visible = false; world.add(o); return o; }
export function hideAllSets() { for (const o of all) o.visible = false; }

// ---------- mirror glass ----------
export const MIRROR = { w: 3.0, h: 4.2 };
export const crackCanvas = document.createElement("canvas");
crackCanvas.width = 768; crackCanvas.height = 1075;
const crackTex = new THREE.CanvasTexture(crackCanvas);
crackTex.colorSpace = THREE.NoColorSpace;
export const glassMat = new THREE.ShaderMaterial({
  uniforms: {
    ...mirrorUniforms, tCrack: { value: crackTex }, uTint: { value: new THREE.Color(0.6, 0.95, 1.1) }, uOn: { value: 1 },
    uCrackGlow: { value: 3.0 }, uCrackColor: { value: new THREE.Color("#ffb347") }, uSheen: { value: 0.06 }, uOpacity: { value: 1 },
    uTexel: { value: new THREE.Vector2(1 / 768, 1 / 1075) },
  },
  vertexShader: `varying vec2 vUv; varying vec3 vView; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `
    varying vec2 vUv; varying vec3 vView;
    uniform sampler2D tMirror, tCrack; uniform vec2 uRes, uTexel; uniform vec3 uTint, uCrackColor; uniform float uOn, uCrackGlow, uSheen, uOpacity;
    void main(){
      float c = texture2D(tCrack, vUv).r;
      // the glass is displaced a little along each crack, like broken panes
      float cx = texture2D(tCrack, vUv + vec2(uTexel.x * 3.0, 0.0)).g - texture2D(tCrack, vUv - vec2(uTexel.x * 3.0, 0.0)).g;
      float cy = texture2D(tCrack, vUv + vec2(0.0, uTexel.y * 3.0)).g - texture2D(tCrack, vUv - vec2(0.0, uTexel.y * 3.0)).g;
      float pane = texture2D(tCrack, vUv).b;
      vec2 suv = gl_FragCoord.xy / uRes + vec2(cx, cy) * 0.02 + (pane - 0.5) * 0.012 * step(0.004, pane);
      vec3 m = texture2D(tMirror, suv).rgb * uTint * uOn;
      float sheen = uSheen * (0.4 + 0.6 * smoothstep(0.0, 1.0, vUv.y + (vUv.x - 0.5) * 0.6));
      vec3 col = m + vec3(0.55, 0.9, 1.0) * sheen * uOn + uCrackColor * c * uCrackGlow;
      gl_FragColor = vec4(col, uOpacity);
    }`,
  transparent: false,
});
export const glass = reg(new THREE.Mesh(new THREE.PlaneGeometry(MIRROR.w, MIRROR.h), glassMat));
// a thin lit edge around the glass
export const glassEdgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc66a").multiplyScalar(2.2) });
export const glassEdge = reg(new THREE.Group());
{
  const t = 0.035;
  const mk = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), glassEdgeMat); m.position.set(x, y, 0); glassEdge.add(m); };
  mk(MIRROR.w + 2 * t, t, 0, MIRROR.h / 2 + t / 2); mk(MIRROR.w + 2 * t, t, 0, -MIRROR.h / 2 - t / 2);
  mk(t, MIRROR.h, -MIRROR.w / 2 - t / 2, 0); mk(t, MIRROR.h, MIRROR.w / 2 + t / 2, 0);
}

// Cracks: jagged rays from impact points plus rings between them. R = glow line, G = soft height for refraction, B = pane id.
const crackSets = [];
export function defineCracks(seed, impacts) {
  const r = rng(seed);
  const W = crackCanvas.width, H = crackCanvas.height;
  const segs = [];   // { pts: [[x,y],...], born: 0..1 order inside its impact, impact: index, w }
  impacts.forEach((imp, ii) => {
    const [ix, iy] = [imp.x * W, (1 - imp.y) * H];
    const n = imp.rays ?? 11;
    const rays = [];
    for (let k = 0; k < n; k++) {
      let ang = (k / n) * Math.PI * 2 + (r() - 0.5) * 0.5;
      let x = ix, y = iy;
      const pts = [[x, y]];
      const len = (imp.len ?? 1) * (0.55 + r() * 0.7) * H;
      const steps = Math.floor(len / 26);
      for (let s = 0; s < steps; s++) {
        if (s % 4 === 3) ang += (r() - 0.5) * 0.55;     // glass breaks in straight runs with a few kinks
        x += Math.cos(ang) * 26; y += Math.sin(ang) * 26;
        pts.push([x, y]);
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) break;
      }
      rays.push(pts);
      segs.push({ pts, impact: ii, w: 2.2 + r() * 2.4, d0: 0 });
    }
    // rings: short links between neighbouring rays
    for (let ring = 1; ring <= (imp.rings ?? 3); ring++) {
      const idx = Math.floor(ring * 2.2 + r() * 2);
      for (let k = 0; k < n; k++) {
        if (r() < 0.35) continue;
        const a = rays[k], b = rays[(k + 1) % n];
        const ia = Math.min(idx + Math.floor(r() * 2), a.length - 1), ib = Math.min(idx + Math.floor(r() * 2), b.length - 1);
        const mid = [(a[ia][0] + b[ib][0]) / 2 + (r() - 0.5) * 16, (a[ia][1] + b[ib][1]) / 2 + (r() - 0.5) * 16];
        segs.push({ pts: [a[ia], mid, b[ib]], impact: ii, w: 1.4 + r() * 1.4, d0: (ia * 26) / (H * 0.9) });
      }
    }
  });
  crackSets.push({ segs, impacts });
  return crackSets.length - 1;
}
// progress: array with one 0..1 value per impact (how far its cracks have run)
export function drawCracks(setIndex, progress) {
  const { segs } = crackSets[setIndex];
  const g = crackCanvas.getContext("2d");
  const W = crackCanvas.width, H = crackCanvas.height;
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  g.lineCap = "round"; g.lineJoin = "round";
  g.globalCompositeOperation = "lighter";
  for (const pass of [0, 1]) {
    for (const s of segs) {
      const p = progress[s.impact] ?? 0;
      if (p <= s.d0) continue;
      const total = s.pts.length - 1;
      const upto = Math.min(1, (p - s.d0) / Math.max(1e-3, 1 - s.d0)) * total;
      if (upto <= 0) continue;
      g.beginPath(); g.moveTo(s.pts[0][0], s.pts[0][1]);
      for (let i = 1; i <= Math.floor(upto); i++) g.lineTo(s.pts[i][0], s.pts[i][1]);
      const f = upto - Math.floor(upto);
      if (f > 0 && Math.floor(upto) < total) {
        const a = s.pts[Math.floor(upto)], b = s.pts[Math.floor(upto) + 1];
        g.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
      }
      if (pass === 0) { g.strokeStyle = "rgb(0,90,0)"; g.lineWidth = s.w * 5; g.filter = "blur(4px)"; }
      else { g.strokeStyle = "rgb(255,0,0)"; g.lineWidth = s.w; g.filter = "none"; }
      g.stroke();
    }
  }
  g.filter = "none";
  g.globalCompositeOperation = "source-over";
  crackTex.needsUpdate = true;
}
export function clearCracks() {
  const g = crackCanvas.getContext("2d");
  g.globalCompositeOperation = "source-over"; g.filter = "none";
  g.fillStyle = "#000"; g.fillRect(0, 0, crackCanvas.width, crackCanvas.height);
  crackTex.needsUpdate = true;
}

// ---------- the frame made of four L blocks ----------
export const FRAME = { w: MIRROR.w + 0.56, h: MIRROR.h + 0.56, t: 0.28, d: 0.3 };
export const ells = [];
{
  const { w, h, t, d } = FRAME;
  // each L: a vertical and a horizontal bar meeting at a corner; origin at the frame centre
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sy] of corners) {
    const g = new THREE.Group();
    const v = new THREE.Mesh(new THREE.BoxGeometry(t, h / 2, d), goldMat);
    v.position.set(sx * (w / 2 - t / 2), sy * (h / 4), 0);
    const hz = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - t, t, d), goldMat);
    hz.position.set(sx * (w / 4 - t / 2), sy * (h / 2 - t / 2), 0);
    for (const m of [v, hz]) { m.castShadow = true; g.add(m); }
    const holder = reg(new THREE.Group());
    holder.add(g);
    holder.userData = { sx, sy };
    ells.push(holder);
  }
}

// ---------- kings ----------
export const kings = [];
{
  const prof = [[0.001, 0], [0.62, 0], [0.64, 0.08], [0.5, 0.16], [0.52, 0.26], [0.34, 0.42], [0.25, 1.0], [0.21, 1.7], [0.27, 2.05], [0.4, 2.12],
    [0.4, 2.2], [0.24, 2.3], [0.3, 2.62], [0.36, 2.86], [0.3, 2.93], [0.12, 2.98], [0.001, 3.0]];
  const geo = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(80).map((p) => new THREE.Vector2(Math.max(p.x, 0.001), p.y)), 40);
  for (let i = 0; i < 5; i++) {
    const pivot = reg(new THREE.Group());        // placed at the base edge the king falls over
    const body = new THREE.Group();
    const m = new THREE.Mesh(geo, goldMat); m.castShadow = true;
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), goldMat); c1.position.y = 3.22;
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.1), goldMat); c2.position.y = 3.26;
    body.add(m, c1, c2);
    pivot.add(body);
    pivot.userData.body = body;
    kings.push(pivot);
  }
}

// ---------- crowns ----------
export const crowns = [];
{
  const band = new THREE.CylinderGeometry(0.26, 0.24, 0.13, 28, 1, true);
  const spike = new THREE.ConeGeometry(0.075, 0.24, 4);
  const ball = new THREE.SphereGeometry(0.038, 12, 8);
  const side = new THREE.MeshStandardMaterial({ color: "#ffbf55", roughness: 0.3, metalness: 1.0, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const g = reg(new THREE.Group());
    g.add(new THREE.Mesh(band, side));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const s = new THREE.Mesh(spike, goldMat); s.position.set(Math.cos(a) * 0.245, 0.18, Math.sin(a) * 0.245); s.rotation.y = -a;
      const b = new THREE.Mesh(ball, goldMat); b.position.set(Math.cos(a) * 0.245, 0.32, Math.sin(a) * 0.245);
      g.add(s, b);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    crowns.push(g);
  }
}

// ---------- cage ----------
export const cageBars = [];
export const CAGE_R = 1.25, CAGE_N = 14, CAGE_H = 3.3;
{
  const geo = new THREE.CylinderGeometry(0.035, 0.035, CAGE_H, 12);
  geo.translate(0, CAGE_H / 2, 0);
  for (let i = 0; i < CAGE_N; i++) {
    const m = reg(new THREE.Mesh(geo, steelMat)); m.castShadow = true;
    const a = (i / CAGE_N) * Math.PI * 2 + Math.PI / CAGE_N;
    m.userData = { a, x: Math.sin(a) * CAGE_R, z: Math.cos(a) * CAGE_R };
    cageBars.push(m);
  }
}
export const cageRing = reg(new THREE.Mesh(new THREE.TorusGeometry(CAGE_R, 0.05, 10, 48), steelMat));
cageRing.rotation.x = Math.PI / 2;

// ---------- columns of the gold room ----------
export const columns = [];
{
  const shaft = new THREE.CylinderGeometry(0.34, 0.38, 7.4, 28);
  shaft.translate(0, 3.7, 0);
  const base = new THREE.BoxGeometry(1.0, 0.3, 1.0); base.translate(0, 0.15, 0);
  for (let i = 0; i < 8; i++) {
    const g = reg(new THREE.Group());
    const s = new THREE.Mesh(shaft, goldMat), b = new THREE.Mesh(base, darkGoldMat);
    s.castShadow = true;
    g.add(s, b);
    columns.push(g);
  }
}

// ---------- shards of mirror ----------
export const SHARD_N = 90;
export const shardMat = new THREE.MeshStandardMaterial({ color: "#dff6ff", roughness: 0.12, metalness: 1.0, envMapIntensity: 3.0, side: THREE.DoubleSide,
  emissive: "#3aa8c8", emissiveIntensity: 0.55 });
const shardGeo = new THREE.BufferGeometry();
{
  // a thin irregular triangle
  shardGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.5, -0.3, 0, 0.55, -0.22, 0, 0.05, 0.55, 0]), 3));
  shardGeo.computeVertexNormals();
}
export const shards = reg(new THREE.InstancedMesh(shardGeo, shardMat, SHARD_N));
shards.frustumCulled = false;
export const shardSeed = [];
{
  const r = rng(11);
  for (let i = 0; i < SHARD_N; i++) {
    shardSeed.push({ u: r() * 2 - 1, v: r() * 2 - 1, dir: new THREE.Vector3(r() * 2 - 1, r() * 1.4 - 0.3, r() * 1.2 + 0.25).normalize(), speed: 0.6 + r() * 1.6,
      size: 0.16 + r() * 0.42, ax: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), spin: (r() - 0.5) * 5, ph: r() * 6.28, sx: 0.5 + r() });
  }
}

// ---------- light shafts ----------
const shaftGeo = new THREE.CylinderGeometry(0.12, 1.0, 1, 32, 1, true);
shaftGeo.translate(0, -0.5, 0);    // apex at the origin, opening downwards along -y
export function makeShaft(color = "#ffe1a8") {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: 1.0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uColor; uniform float uPower;
      void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))) + 1e-4, 2.2); float along = pow(clamp(vUv.y, 0.0, 1.0), 1.6); gl_FragColor = vec4(uColor * uPower * edge * along, 1.0); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const m = reg(new THREE.Mesh(shaftGeo, mat));
  return m;
}
export const shafts = [makeShaft(), makeShaft(), makeShaft(), makeShaft("#9fe8ff"), makeShaft("#9fe8ff")];
// point a shaft from (apex) down to a floor point with a given radius at the floor
export function aimShaft(m, ax, ay, az, tx, ty, tz, radius, power) {
  m.visible = true;
  m.position.set(ax, ay, az);
  const dir = new THREE.Vector3(tx - ax, ty - ay, tz - az);
  const len = dir.length();
  m.scale.set(radius, len, radius);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
  m.material.uniforms.uPower.value = power;
}

// ---------- dust / sparks ----------
export const DUST_N = 500;
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
dustGeo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(DUST_N), 1));
export const dustMat = new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color("#ffcf7a") }, uPower: { value: 1.5 }, uScale: { value: 1080 } },
  vertexShader: `attribute float aSize; varying float vA; uniform float uScale;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / max(-mv.z, 0.1); vA = clamp(aSize * 30.0, 0.0, 1.0); }`,
  fragmentShader: `varying float vA; uniform vec3 uColor; uniform float uPower;
    void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(uColor * uPower * a * a * vA, 1.0); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});
export const dust = reg(new THREE.Points(dustGeo, dustMat));
dust.frustumCulled = false;
export const dustSeed = [];
{ const r = rng(5); for (let i = 0; i < DUST_N; i++) dustSeed.push([r(), r(), r(), r(), r()]); }
// fn(i, seed) -> [x, y, z, size] ; size 0 hides the mote
export function setDust(fn, color, power) {
  const pos = dustGeo.attributes.position, sz = dustGeo.attributes.aSize;
  for (let i = 0; i < DUST_N; i++) {
    const o = fn(i, dustSeed[i]);
    if (!o) { sz.setX(i, 0); continue; }
    pos.setXYZ(i, o[0], o[1], o[2]); sz.setX(i, o[3]);
  }
  pos.needsUpdate = true; sz.needsUpdate = true;
  dust.visible = true;
  if (color) dustMat.uniforms.uColor.value.set(color);
  dustMat.uniforms.uPower.value = power ?? 1.5;
}

// ---------- a lit floor tile and grid (the cage scene) ----------
export const gridCanvas = document.createElement("canvas");
gridCanvas.width = gridCanvas.height = 1024;
export const gridTex = new THREE.CanvasTexture(gridCanvas);
gridTex.colorSpace = THREE.SRGBColorSpace;
export const gridMat = new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
export const grid = reg(new THREE.Mesh(new THREE.PlaneGeometry(16, 16), gridMat));
grid.rotation.x = -Math.PI / 2; grid.position.y = 0.004;

// ---------- cold light bars seen deep inside the mirror ----------
export const mirrorBars = reg(new THREE.Group());
{
  const r = rng(3);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#58d9ff").multiplyScalar(1.6) });
  for (let i = 0; i < 26; i++) {
    const h = 2 + r() * 7;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05 + r() * 0.05, h, 0.05), mat);
    const side = i % 2 ? 1 : -1;
    m.position.set(side * (2.2 + r() * 7), h / 2, 3 + r() * 16);
    mirrorBars.add(m);
  }
  setLayer(mirrorBars, L_MIRROR);
}

// ---------- a clear pane (the glass seen from the side that is not a mirror): only sheen and seams ----------
export const paneMat = new THREE.ShaderMaterial({
  uniforms: { tCrack: glassMat.uniforms.tCrack, uCrackGlow: { value: 3.0 }, uCrackColor: { value: new THREE.Color("#ffb347") }, uSheen: { value: 0.05 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tCrack; uniform float uCrackGlow, uSheen; uniform vec3 uCrackColor;
    void main(){ vec4 c = texture2D(tCrack, vUv); float sheen = uSheen * (0.3 + 0.7 * smoothstep(0.2, 1.0, vUv.y + (vUv.x - 0.5) * 0.8));
      gl_FragColor = vec4(vec3(0.55, 0.9, 1.0) * sheen + uCrackColor * (c.r * uCrackGlow + c.g * 0.1 * uCrackGlow), 1.0); }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});
export const pane = reg(new THREE.Mesh(new THREE.PlaneGeometry(MIRROR.w, MIRROR.h), paneMat));

// ---------- upright light bars for the two halves of the last picture: warm on his side, cold on the other ----------
function lightBars(color, seed, zSign) {
  const g = reg(new THREE.Group());
  const r = rng(seed);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5) });
  for (let i = 0; i < 22; i++) {
    const h = 1.5 + r() * 7;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.05 + r() * 0.05), mat);
    m.position.set(-4 - r() * 9, h / 2, zSign * (0.5 + r() * 9));
    g.add(m);
  }
  return g;
}
export const warmBars = lightBars("#ffb040", 51, -1);
export const coldBars = lightBars("#58d9ff", 52, 1);
