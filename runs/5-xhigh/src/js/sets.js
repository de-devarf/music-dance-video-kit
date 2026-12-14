// Set pieces. Each builder returns { group, ... } and is driven from time by the shots.
import * as THREE from "three";
import { makePorcelain, makeGold, GOLD } from "./materials.js";
import { rng, clamp, smooth, span, lerp, TAU, hash1 } from "./util.js";

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();

function smoothProfile(pts, per = 5) {
  const P = pts.map(([r, y]) => new THREE.Vector3(r, y, 0));
  const c = new THREE.CatmullRomCurve3(P, false, "centripetal");
  return c.getPoints((pts.length - 1) * per).map((v) => new THREE.Vector2(Math.max(v.x, 1e-4), v.y));
}
function addRest(geo) { geo.setAttribute("rest", geo.attributes.position.clone()); return geo; }

// ---- The gold hall: a long gilded wall with fluted columns, washed by up-lights ------------------------------------
const WASH_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uLeft, uRight, uSpacing, uHeight, uCentre;
varying vec3 vW;
void main() {
  float side = mix(uLeft, uRight, step(0.0, vW.x));
  float cx = (fract(vW.x / uSpacing + 0.5) - 0.5) * uSpacing;       // distance to the nearest lamp (between columns)
  float w = exp(-cx * cx / (0.9 + vW.y * 1.1)) ;
  float h = exp(-vW.y / uHeight) * (0.25 + 0.75 * smoothstep(0.0, 0.5, vW.y));
  float centre = mix(uCentre, 1.0, smoothstep(1.2, 2.6, abs(vW.x)));
  gl_FragColor = vec4(uColor * side * w * h * centre, 1.0);
}`;
export function buildHall() {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.5, 0.285, 0.08), metalness: 0.35, roughness: 0.5, envMapIntensity: 0.6 });
  // Gold leaf: the wall is laid in small squares, each a slightly different tone and sheen.
  wallMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vWall;\nvoid main() {").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWall = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying vec3 vWall;\nfloat leafHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\nvoid main() {")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          vec2 lp = vWall.xy / 0.1; vec2 cell = floor(lp); vec2 f = fract(lp);
          float h = leafHash(cell);
          float seam = smoothstep(0.0, 0.04, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
          diffuseColor.rgb *= (0.91 + 0.18 * h) * mix(0.82, 1.0, seam);
          roughnessFactor = clamp(roughnessFactor + (h - 0.5) * 0.3, 0.2, 0.9);
        }`);
  };
  const colMat = makeGold({ roughness: 0.44 }); colMat.envMapIntensity = 0.8;
  const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.62, 0.38, 0.12), metalness: 0.6, roughness: 0.62, envMapIntensity: 0.5 });
  const colGeo = new THREE.CylinderGeometry(0.34, 0.34, 10, 20, 1, true);
  // Fluting: push every other ring vertex in.
  { const p = colGeo.attributes.position; for (let i = 0; i < p.count; i++) { const k = i % 21; if (k % 2) { p.setX(i, p.getX(i) * 0.9); p.setZ(i, p.getZ(i) * 0.9); } } colGeo.computeVertexNormals(); }
  const halves = [];
  for (const sgn of [-1, 1]) {
    const h = new THREE.Group(); group.add(h); halves.push(h);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), wallMat);
    wall.position.set(15 * sgn, 5, -6); wall.receiveShadow = true; h.add(wall);
    for (let i = 0; i < 6; i++) {
      const x = (i * 5 + 2.5) * sgn;
      const c = new THREE.Mesh(colGeo, colMat); c.position.set(x, 5, -5.92); c.scale.set(1, 1, 0.5); h.add(c);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.5), colMat); base.position.set(x, 0.25, -5.8); h.add(base);
    }
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(30, 0.22, 0.12), colMat); skirt.position.set(15 * sgn, 0.11, -5.94); h.add(skirt);
    // A moulded frame in each bay.
    for (let i = 0; i < 6; i++) {
      const cx = (i * 5 + 5) * sgn;
      const fw = 3.5, f0 = 1.0, f1 = 7.6, th = 0.05;
      for (const [w, hh, x, y] of [[fw, th, cx, f0], [fw, th, cx, f1], [th, f1 - f0, cx - fw / 2, (f0 + f1) / 2], [th, f1 - f0, cx + fw / 2, (f0 + f1) / 2]]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.04), frameMat); m.position.set(x, y, -5.975); h.add(m);
      }
    }
  }
  const washU = { uColor: { value: new THREE.Color(1.0, 0.62, 0.22) }, uLeft: { value: 1 }, uRight: { value: 1 }, uSpacing: { value: 5 }, uHeight: { value: 3.2 }, uCentre: { value: 1 } };
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(60, 10), new THREE.ShaderMaterial({ uniforms: washU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: WASH_FRAG }));
  wash.position.set(0, 5, -5.98); wash.renderOrder = 2; group.add(wash);
  return { group, wallMat, colMat, washU, halves,
    // left/right: brightness of the up-lights on each side of the mirror plane.
    set(left, right, color, centre = 1) { washU.uLeft.value = left; washU.uRight.value = right; washU.uCentre.value = centre; if (color) washU.uColor.value.setRGB(...color); },
    half(l, r) { halves[0].visible = l; halves[1].visible = r; } };
}

// ---- The mirror: a gilt frame in the plane x = 0, a stencil pane (the twin shows only through it) and a sheen ------
const SHEEN_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uAmount, uTime, uRipple; uniform vec2 uHit;
varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main() {
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
  float streak = smoothstep(0.92, 1.0, sin((vUv.x * 1.4 + vUv.y * 0.55) * 6.0 + 0.6) * 0.5 + 0.5) * 0.25;
  float r = length((vUv - uHit) * vec2(2.3, 3.7));
  float rip = uRipple * exp(-r * 2.2) * (0.5 + 0.5 * sin(r * 30.0 - uTime * 22.0));
  gl_FragColor = vec4(uColor * (f * 0.8 + streak * (0.3 + f) + rip) * uAmount, 1.0);
}`;
export function buildMirror() {
  const group = new THREE.Group();
  const gold = makeGold({ roughness: 0.22 });
  const Wd = 2.4, Ht = 3.8, T = 0.09;
  const bar = (sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), gold); m.position.set(x, y, z); group.add(m); return m; };
  const frame = new THREE.Group(); group.add(frame);
  for (const z of [-Wd / 2, Wd / 2]) frame.add(bar(T, Ht, T, 0, Ht / 2, z));
  frame.add(bar(T, T, Wd + T, 0, Ht, 0)); frame.add(bar(T * 1.2, T * 0.6, Wd + T, 0, T * 0.3, 0));
  // Crest on top.
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gold); crest.position.set(0, Ht + 0.2, 0); crest.scale.set(0.35, 1.3, 1); frame.add(crest);
  const paneGeo = new THREE.PlaneGeometry(Wd, Ht); paneGeo.rotateY(Math.PI / 2); paneGeo.translate(0, Ht / 2, 0);
  const stencil = new THREE.Mesh(paneGeo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
  stencil.renderOrder = -5; group.add(stencil);
  const sheenU = { uColor: { value: new THREE.Color(0.55, 0.75, 1.0) }, uAmount: { value: 0.5 }, uTime: { value: 0 }, uRipple: { value: 0 }, uHit: { value: new THREE.Vector2(0.5, 0.4) } };
  const sheen = new THREE.Mesh(paneGeo, new THREE.ShaderMaterial({ uniforms: sheenU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: SHEEN_FRAG }));
  sheen.renderOrder = 8; group.add(sheen);
  // A thin line of light where the glass meets the floor and along its near edge: reads when the pane is edge-on.
  const edgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.6, 3.2) });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.012, Ht, 0.012), edgeMat); edge.position.set(0, Ht / 2, Wd / 2 + T * 0.6); group.add(edge);
  return { group, frame, stencil, sheen, sheenU, edge, edgeMat, W: Wd, H: Ht,
    set({ sheenAmount = 0.5, edgeGlow = 1, t = 0, ripple = 0, hit = null, frameVisible = true } = {}) {
      sheenU.uAmount.value = sheenAmount; sheenU.uTime.value = t; sheenU.uRipple.value = ripple;
      if (hit) sheenU.uHit.value.set(hit[0], hit[1]);
      edgeMat.color.setRGB(2.2 * edgeGlow, 2.6 * edgeGlow, 3.2 * edgeGlow); edge.visible = edgeGlow > 0.01;
      frame.visible = frameVisible;
    } };
}

// ---- Debris: instanced bits thrown out by impacts; they fly, land and stay --------------------------------------
export class Debris {
  constructor(geo, mat, count, seed = 1) {
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false; this.mesh.castShadow = false;
    this.count = count;
    const r = rng(seed);
    this.rnd = []; for (let i = 0; i < count; i++) this.rnd.push([r(), r(), r(), r(), r(), r(), r(), r()]);
    this.bursts = [];   // { t, pos:[x,y,z], n, speed, up, spread, size, dir:[x,z]|null, life }
  }
  // Assign consecutive instances to bursts, in order.
  setBursts(bursts) { this.bursts = bursts; let i = 0; for (const b of bursts) { b.i0 = i; i += b.n; } if (i > this.count) throw new Error("debris: too many instances " + i); }
  update(t) {
    const G = 9.8;
    let used = 0;
    for (const b of this.bursts) {
      for (let j = 0; j < b.n; j++) {
        const i = b.i0 + j, R = this.rnd[i];
        const tau = t - b.t - R[7] * (b.stagger || 0);
        if (tau < 0) { _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); continue; }
        const a = R[0] * TAU, sp = b.speed * (0.35 + R[1]);
        let vx = Math.cos(a) * sp * b.spread, vz = Math.sin(a) * sp * b.spread;
        if (b.dir) { vx += b.dir[0] * sp; vz += b.dir[1] * sp; }
        const vy = b.up * (0.4 + R[2] * 0.9);
        const y0 = b.pos[1] + (R[3] - 0.5) * (b.h || 0.3);
        const tl = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(y0 - 0.03, 0))) / G;    // landing time
        const tt = Math.min(tau, tl);
        let x = b.pos[0] + (R[4] - 0.5) * (b.w || 0.3) + vx * tt, z = b.pos[2] + (R[5] - 0.5) * (b.w || 0.3) + vz * tt;
        let y = y0 + vy * tt - 0.5 * G * tt * tt;
        if (tau > tl) { const s = Math.min(tau - tl, 0.5); x += vx * 0.25 * (1 - Math.exp(-s * 6)); z += vz * 0.25 * (1 - Math.exp(-s * 6)); y = 0.03; }
        const spin = tt * (3 + R[6] * 9);
        _e.set(spin * (R[1] - 0.3) + (tau > tl && b.flat ? 0 : R[2] * 6), spin + R[3] * 6, tau > tl && b.flat ? 0 : spin * 0.7 + R[5] * 6);
        if (tau > tl && b.flat) _e.set(0, R[3] * 6, 0);
        _q.setFromEuler(_e);
        let sc = b.size * (0.4 + R[6] * 1.0);
        if (b.life) sc *= 1 - smooth(span(tau, b.life * 0.6, b.life));
        _m.compose(_p.set(x, y, z), _q, _s.set(sc, sc * (b.thin || 1), sc));
        this.mesh.setMatrixAt(i, _m);
        used = Math.max(used, i + 1);
      }
    }
    this.mesh.count = Math.max(used, 0);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---- Chess giants: kings that fall, queens that sell their crowns --------------------------------------------------
const KING = [[0.001, 0], [0.235, 0.0], [0.25, 0.025], [0.225, 0.06], [0.2, 0.075], [0.2, 0.1], [0.15, 0.14], [0.105, 0.3], [0.086, 0.5], [0.08, 0.6], [0.125, 0.622], [0.132, 0.648], [0.09, 0.67], [0.08, 0.7], [0.115, 0.8], [0.137, 0.86], [0.12, 0.878], [0.05, 0.892], [0.001, 0.9]];
const QUEEN = [[0.001, 0], [0.215, 0.0], [0.23, 0.025], [0.2, 0.06], [0.18, 0.08], [0.14, 0.13], [0.095, 0.3], [0.076, 0.5], [0.07, 0.58], [0.115, 0.6], [0.12, 0.625], [0.085, 0.645], [0.075, 0.68], [0.1, 0.76], [0.127, 0.82], [0.112, 0.838], [0.085, 0.845], [0.055, 0.875], [0.001, 0.9]];

export function buildPiece(kind, height, seed) {
  const group = new THREE.Group();             // origin at the centre of the base
  const mat = makePorcelain({ seed, roughness: 0.34 });
  mat.userData.u.uCellScale.value = 2.4; mat.userData.u.uCrackWidth.value = 0.03; mat.userData.u.uOrigin.value.set(0.3, 0.2 * height, 0); mat.userData.u.uReach.value = height;
  const gold = makeGold();
  const prof = smoothProfile(kind === "king" ? KING : QUEEN, 4).map((v) => new THREE.Vector2(v.x * height, v.y * height));
  const body = new THREE.Mesh(addRest(new THREE.LatheGeometry(prof, 48)), mat); body.castShadow = true; group.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.128 * height, 0.012 * height, 10, 48), gold); band.rotation.x = Math.PI / 2; band.position.y = (kind === "king" ? 0.636 : 0.612) * height; group.add(band);
  let crown = null;
  if (kind === "king") {
    // The finial of a king is a plain orb on a short stem.
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * height, 0.02 * height, 0.05 * height, 12), gold); stem.position.y = 0.915 * height; group.add(stem);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.034 * height, 20, 14), gold); orb.position.y = 0.965 * height; group.add(orb);
  } else {
    crown = new THREE.Group(); crown.position.y = 0.845 * height; group.add(crown);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.105 * height, 0.09 * height, 0.035 * height, 32, 1, true), gold); ring.material.side = THREE.DoubleSide; ring.position.y = 0.018 * height; crown.add(ring);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.02 * height, 0.085 * height, 8), gold); sp.position.set(Math.cos(a) * 0.1 * height, 0.075 * height, Math.sin(a) * 0.1 * height); crown.add(sp);
      const jw = new THREE.Mesh(new THREE.SphereGeometry(0.011 * height, 10, 8), gold); jw.position.set(Math.cos(a) * 0.1 * height, 0.125 * height, Math.sin(a) * 0.1 * height); crown.add(jw);
    }
  }
  const pivot = new THREE.Group();             // lets the piece topple about a point on its base rim
  pivot.add(group);
  return { root: pivot, inner: group, mat, u: mat.userData.u, crown, height, baseR: (kind === "king" ? 0.25 : 0.23) * height,
    // Topple: stand at (x, z) and fall toward the direction "dir" (radians in the floor plane, 0 = +x, PI/2 = +z)
    // by "angle" radians, pivoting on the base rim.
    place(x, z, dir, angle, yaw = 0) {
      const r = this.baseR, dx = Math.cos(dir), dz = Math.sin(dir);
      pivot.position.set(x + dx * r, 0, z + dz * r);
      pivot.quaternion.setFromAxisAngle(_p.set(dz, 0, -dx), angle);
      group.position.set(-dx * r, 0, -dz * r); group.rotation.set(0, yaw, 0);
    } };
}

// Fall angle for a topple that lands (angle = PI/2) exactly at tHit, then settles with one small bounce.
export function toppleAngle(t, tHit, dur = 1.0) {
  const x = (t - (tHit - dur)) / dur;
  if (x <= 0) return 0;
  if (x < 1) return (Math.PI / 2) * (0.04 * x + 0.96 * x ** 3.2);
  const s = t - tHit;
  return Math.PI / 2 - 0.09 * Math.abs(Math.sin(s * 9.5)) * Math.exp(-s * 5.5);
}

// ---- Cage bars -------------------------------------------------------------------------------------------------
export function buildCage(n = 26, radius = 1.6, height = 3.3) {
  const group = new THREE.Group();
  const gold = makeGold({ roughness: 0.2 });
  const bars = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.12;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, height, 10), gold);
    b.userData.x = Math.cos(a) * radius; b.userData.z = Math.sin(a) * radius; b.castShadow = true;
    group.add(b); bars.push(b);
  }
  // The top: a ring, a dome of ribs and a finial. It comes down as one piece.
  const top = new THREE.Group(); group.add(top);
  const ringGeo = new THREE.TorusGeometry(radius, 0.05, 10, 64); ringGeo.rotateX(Math.PI / 2);
  top.add(new THREE.Mesh(ringGeo, gold));
  for (let i = 0; i < n / 2; i++) {
    const a = (i / (n / 2)) * TAU + 0.12;
    const pts = []; for (let j = 0; j <= 10; j++) { const u = (j / 10) * Math.PI * 0.5; pts.push(new THREE.Vector3(Math.cos(a) * radius * Math.cos(u), radius * 0.75 * Math.sin(u), Math.sin(a) * radius * Math.cos(u))); }
    top.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.025, 6), gold));
  }
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), gold); fin.position.y = radius * 0.75 + 0.08; top.add(fin);
  const mid = new THREE.Mesh(ringGeo, gold); mid.scale.set(1, 0.6, 1); group.add(mid);
  const base = new THREE.Mesh(ringGeo, gold); base.position.y = 0.05; group.add(base);
  return { group, bars, top, mid, base, height, radius, n,
    // drops: landing time of each bar. ringT: when the top slams on.
    update(t, drops, ringT) {
      bars.forEach((b, i) => {
        const tl = drops[i];
        const fall = 0.26;
        const x = clamp((t - (tl - fall)) / fall, 0, 1);
        let y = lerp(9, height / 2, x * x);
        if (t > tl) y = height / 2 + 0.1 * Math.abs(Math.sin((t - tl) * 26)) * Math.exp(-(t - tl) * 9);
        b.position.set(b.userData.x, y, b.userData.z);
        b.visible = t > tl - fall;
      });
      const xr = clamp((t - (ringT - 0.32)) / 0.32, 0, 1);
      const bounce = t > ringT ? 0.08 * Math.abs(Math.sin((t - ringT) * 24)) * Math.exp(-(t - ringT) * 8) : 0;
      top.position.y = lerp(11, height, xr * xr) + bounce; top.visible = t > ringT - 0.32;
      mid.position.y = lerp(11, height * 0.5, xr * xr) + bounce; mid.visible = top.visible;
      base.visible = t > Math.min(...drops);
    } };
}

// A headstone: a rounded slab that rises out of the floor.
export function buildStone() {
  const sh = new THREE.Shape();
  sh.moveTo(-0.38, 0); sh.lineTo(-0.38, 0.7); sh.absarc(0, 0.7, 0.38, Math.PI, 0, true); sh.lineTo(0.38, 0); sh.lineTo(-0.38, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 18 });
  geo.translate(0, 0, -0.07);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2a2a31, roughness: 0.55, metalness: 0.1 }));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 32), makeGold()); rim.position.set(0, 0.72, 0.085); mesh.add(rim);
  return { group: mesh, set(x, z, rise) { mesh.position.set(x, -1.12 * (1 - rise), z); mesh.visible = rise > 0.001; } };
}

// ---- Hearts: hollow neon outlines ---------------------------------------------------------------------------------
export function buildHearts(count = 150, seed = 5) {
  const s = new THREE.Shape();
  const heart = (sh, k) => { sh.moveTo(0, -0.5 * k); sh.bezierCurveTo(-0.9 * k, 0.1 * k, -0.6 * k, 0.75 * k, 0, 0.3 * k); sh.bezierCurveTo(0.6 * k, 0.75 * k, 0.9 * k, 0.1 * k, 0, -0.5 * k); };
  heart(s, 1);
  const hole = new THREE.Path(); heart(hole, 0.66); s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 18 });
  geo.translate(0, 0, -0.06);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.25, 0.75) });
  const mesh = new THREE.InstancedMesh(geo, mat, count); mesh.frustumCulled = false;
  const r = rng(seed); const R = []; for (let i = 0; i < count; i++) R.push([r(), r(), r(), r(), r(), r()]);
  return { group: mesh, mat, count, R,
    // sources: [[x,y,z],...]; hearts start leaving them at t0, one batch per "tick" time in ticks[].
    update(t, sources, ticks, { rise = 2.2, size = 0.2, sway = 0.5 } = {}) {
      let n = 0;
      for (let i = 0; i < count; i++) {
        const q = R[i];
        const tick = ticks[i % ticks.length] + Math.floor(i / ticks.length) * 0.0;
        const tau = t - tick - q[5] * 0.12;
        const src = sources[Math.floor(q[0] * sources.length) % sources.length];
        if (tau < 0) { _m.makeScale(0, 0, 0); mesh.setMatrixAt(i, _m); continue; }
        const pop = 1 + 0.6 * Math.exp(-tau * 9) * Math.cos(tau * 20);
        const sc = size * (0.5 + q[1] * 1.3) * smooth(span(tau, 0, 0.1)) * pop;
        const y = src[1] + tau * rise * (0.6 + q[2] * 0.9) + tau * tau * 0.5;
        const x = src[0] + (q[3] - 0.5) * 0.5 + Math.sin(tau * 3 + q[4] * 9) * sway * tau * 0.5 + (q[3] - 0.5) * tau * 1.6;
        const z = src[2] + (q[4] - 0.5) * 0.4 + (q[1] - 0.5) * tau * 1.4;
        _e.set(0, Math.sin(tau * 2.5 + q[0] * 9) * 0.9, Math.sin(tau * 3.1 + q[2] * 7) * 0.35);
        _q.setFromEuler(_e);
        _m.compose(_p.set(x, y, z), _q, _s.set(sc, sc, sc));
        mesh.setMatrixAt(i, _m); n = i + 1;
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    } };
}

// ---- Tally marks: slits of light cut into the gold wall ------------------------------------------------------------
export function buildTally(count = 60, seed = 9, cols = 3, dx = 0.8, dy = 0.8) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 1.3) });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.5, 0.02), mat, count); mesh.frustumCulled = false;
  const r = rng(seed);
  const marks = [];
  // Groups of five: four uprights and a diagonal strike.
  const groups = Math.floor(count / 5);
  for (let g = 0; g < groups; g++) {
    const row = Math.floor(g / cols), col = g % cols;
    const gx = col * dx + (r() - 0.5) * 0.08, gy = -row * dy + (r() - 0.5) * 0.06;
    for (let k = 0; k < 5; k++) {
      if (k < 4) marks.push({ x: gx + k * 0.15 + (r() - 0.5) * 0.03, y: gy + (r() - 0.5) * 0.05, rot: (r() - 0.5) * 0.14, len: 1 + (r() - 0.5) * 0.2 });
      else marks.push({ x: gx + 0.225, y: gy, rot: -1.12 + (r() - 0.5) * 0.1, len: 1.75 });
    }
  }
  return { group: mesh, marks, mat,
    // origin: top-left of the block on the wall; times[i] = when mark i is cut.
    update(t, origin, times, glow = 1) {
      let n = 0;
      marks.forEach((m, i) => {
        const tau = t - (times[i] ?? Infinity);
        if (tau < 0) { _m.makeScale(0, 0, 0); mesh.setMatrixAt(i, _m); return; }
        const grow = smooth(span(tau, 0, 0.09));
        _q.setFromEuler(_e.set(0, 0, m.rot));
        _m.compose(_p.set(origin[0] + m.x, origin[1] + m.y, origin[2]), _q, _s.set(1 + 1.5 * Math.exp(-tau * 14), m.len * grow, 1));
        mesh.setMatrixAt(i, _m); n = i + 1;
      });
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
      mat.color.setRGB(3.4 * glow, 2.5 * glow, 1.3 * glow);
    } };
}

// ---- Credits: lines of film-credit type on a tall card that tries to roll ------------------------------------------
export function buildCredits() {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 4096;
  const g = cv.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 4096);
  g.textAlign = "center"; g.fillStyle = "#fff";
  const roles = ["STARRING", "DIRECTED BY", "WRITTEN BY", "PRODUCED BY", "EDITED BY", "MUSIC BY", "CASTING", "WARDROBE", "LIGHTING", "SOUND", "STUNTS", "MAKE-UP", "FIRST UNIT", "SECOND UNIT", "CRITIC", "WITNESS", "JUDGE", "AUDIENCE"];
  let y = 150;
  for (let i = 0; i < 40 && y < 4000; i++) {
    g.font = '40px "Bebas Neue"'; g.letterSpacing = "9px"; g.globalAlpha = 0.6;
    g.fillText(roles[i % roles.length], 512 + 4, y);
    g.font = '104px "Bebas Neue"'; g.letterSpacing = "10px"; g.globalAlpha = 1;
    g.fillText("HIMSELF", 512 + 5, y + 98);                       // every credit is the same name
    y += 212;
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(1.6, 1.5, 1.3) });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 8.4), mat);
  tex.repeat.set(1, 8.4 / 16.8);
  return { group: mesh, tex, mat, set(scroll, bright = 1) { tex.offset.y = 1 - scroll; mat.color.setRGB(1.6 * bright, 1.5 * bright, 1.3 * bright); } };
}

// ---- Floor lines of light (grave outline, star of mirror edges, shock rings) ---------------------------------------
export function buildLines(count = 24) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.1) });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, count); mesh.frustumCulled = false;
  return { group: mesh, mat,
    // segs: [[x0,z0,x1,z1,width,height?,y?], ...]
    set(segs, color = [3, 2.2, 1.1]) {
      segs.forEach((s, i) => {
        const dx = s[2] - s[0], dz = s[3] - s[1], len = Math.hypot(dx, dz);
        _q.setFromEuler(_e.set(0, -Math.atan2(dz, dx), 0));
        _m.compose(_p.set((s[0] + s[2]) / 2, (s[6] ?? 0) + (s[5] ?? 0.012) / 2, (s[1] + s[3]) / 2), _q, _s.set(len, s[5] ?? 0.012, s[4] ?? 0.03));
        mesh.setMatrixAt(i, _m);
      });
      mesh.count = segs.length; mesh.instanceMatrix.needsUpdate = true; mat.color.setRGB(color[0], color[1], color[2]);
    } };
}

// A flat ring on the floor that expands: shock waves and "truth" pulses.
export function buildRing() {
  const geo = new THREE.RingGeometry(0.96, 1, 96); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  return { group: mesh, mat, set(x, z, radius, color, y = 0.02) { mesh.position.set(x, y, z); mesh.scale.set(radius, 1, radius); mat.color.setRGB(color[0], color[1], color[2]); mesh.visible = radius > 0.01 && (color[0] + color[1] + color[2]) > 0.003; } };
}

// ---- A field of watching eyes: pairs of faint lights receding into the dark ---------------------------------------
export function buildEyes(pairs = 420, seed = 31) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1) });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mat, pairs * 2); mesh.frustumCulled = false;
  const r = rng(seed); const P = [];
  for (let i = 0; i < pairs; i++) P.push({ a: (r() - 0.5) * 1.9, d: 7.5 + 60 * r() ** 1.7, y: 1.6 + (r() - 0.5) * 0.22, ph: r(), s: 0.6 + 0.8 * r() });
  P.sort((a, b) => a.d - b.d);
  return { group: mesh, mat, P,
    // centre (cx, cz); the field opens toward +z. amount 0..1 lights the pairs front to back; out 0..1 puts them out.
    update(t, cx, cz, amount, out, color) {
      let n = 0;
      P.forEach((e, i) => {
        const f = i / P.length;
        const on = clamp((amount - f * 0.85) / 0.15, 0, 1) * (1 - clamp((out - (1 - f) * 0.85) / 0.15, 0, 1));
        const blink = (Math.sin(t * 0.9 + e.ph * 40) > 0.985) ? 0.1 : 1;
        const sc = 0.021 * e.s * on * blink * (1 + e.d * 0.012);
        const x = cx + Math.sin(e.a) * e.d, z = cz + Math.cos(e.a) * e.d;
        const tx = Math.cos(e.a) * 0.034, tz = -Math.sin(e.a) * 0.034;
        for (const sg of [-1, 1]) {
          _m.makeScale(sc * 1.5, sc * 0.6, sc); _m.setPosition(x + tx * sg, e.y, z + tz * sg);
          mesh.setMatrixAt(n++, _m);
        }
      });
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
      mat.color.setRGB(color[0], color[1], color[2]);
    } };
}

// ---- Motes: dust hanging in the light ------------------------------------------------------------------------------
export function buildMotes(count = 420, seed = 51) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), mat, count); mesh.frustumCulled = false; mesh.renderOrder = 12;
  const r = rng(seed); const P = [];
  for (let i = 0; i < count; i++) P.push([r(), r(), r(), r(), r(), r()]);
  return { group: mesh, mat,
    // A box of drifting specks centred on c with half-size h.
    update(t, c, h, color, size = 0.011) {
      for (let i = 0; i < count; i++) {
        const q = P[i];
        const x = c[0] + (q[0] * 2 - 1) * h[0] + Math.sin(t * 0.21 + q[3] * 30) * 0.35;
        const yy = (q[1] + t * (0.012 + 0.02 * q[4])) % 1;
        const y = c[1] + (yy * 2 - 1) * h[1];
        const z = c[2] + (q[2] * 2 - 1) * h[2] + Math.cos(t * 0.17 + q[5] * 30) * 0.35;
        const tw = 0.55 + 0.45 * Math.sin(t * (0.8 + q[3] * 1.7) + q[4] * 40);
        const s = size * (0.5 + q[5]) * tw * Math.min(1, Math.min(yy, 1 - yy) * 8);
        _m.makeScale(s, s, s); _m.setPosition(x, y, z);
        mesh.setMatrixAt(i, _m);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mat.color.setRGB(color[0], color[1], color[2]);
    } };
}
