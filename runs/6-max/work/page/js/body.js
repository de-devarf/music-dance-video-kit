// The dancer's body: a faceted figure built from lofted rings, rigidly bound to "ring bones".
// Facets are grouped into shards; the borders between shards are the gold seams (kintsugi).
import * as THREE from 'three';
import { B, NBONES, DIM, completePose, solve, makeSkel } from './rig.js';
import { rng, clamp } from './util.js';

const PART = { torso: 0, head: 1, rArm: 2, lArm: 3, rLeg: 4, lLeg: 5, rHand: 6, lHand: 7, rFoot: 8, lFoot: 9 };
const SEEDS = [16, 7, 7, 7, 9, 9, 2, 2, 3, 3];
const HEART = [0.05, 1.44, 0.07];

export function buildBodyGeometry(seed = 11) {
  const rnd = rng(seed);
  const verts = []; // {b, p:[x,y,z]}
  const faces = []; // {v:[a,b,c], part}
  const vert = (b, x, y, z) => { verts.push({ b, p: [x, y, z] }); return verts.length - 1; };
  const tri = (part, a, b, c) => faces.push({ v: [a, b, c], part });

  function ring(bone, n, y, a, b2, cx = 0, cz = 0, rot = 0, jit = 0.07) {
    const ids = [];
    for (let k = 0; k < n; k++) {
      const ang = rot + (k / n) * Math.PI * 2;
      const jr = 1 + (rnd() - 0.5) * 2 * jit;
      const jy = (rnd() - 0.5) * 2 * jit * Math.max(a, b2) * 0.7;
      ids.push(vert(bone, cx + Math.cos(ang) * a * jr, y + jy, cz + Math.sin(ang) * b2 * jr));
    }
    return ids;
  }
  const lofts = []; // resolved after rest positions are known (diagonal choice)
  const loft = (part, r1, r2) => lofts.push({ part, r1, r2 });
  const cap = (part, r, c) => { for (let k = 0; k < r.length; k++) tri(part, r[k], r[(k + 1) % r.length], c); };

  // ---------------- torso (pelvis -> neck), 10-sided
  {
    const n = 10, P = PART.torso, h = Math.PI / n;
    const c0 = vert(B.pelvis, 0, -0.118, 0.0);
    const rs = [
      ring(B.pelvis, n, -0.085, 0.100, 0.082, 0, 0.0, 0),
      ring(B.pelvis, n, -0.020, 0.166, 0.112, 0, -0.006, h),
      ring(B.pelvis, n, 0.070, 0.150, 0.100, 0, 0.0, 0),
      ring(B.spine1, n, 0.000, 0.121, 0.086, 0, 0.006, h),
      ring(B.spine2, n, 0.000, 0.150, 0.103, 0, 0.012, 0),
      ring(B.chest, n, 0.020, 0.180, 0.120, 0, 0.018, h),
      ring(B.chest, n, 0.108, 0.200, 0.108, 0, 0.006, 0),
      ring(B.chest, n, 0.158, 0.122, 0.082, 0, -0.006, h, 0.05),
      ring(B.chest, n, 0.188, 0.066, 0.062, 0, -0.004, 0, 0.04),
      ring(B.neck, n, 0.000, 0.056, 0.058, 0, 0.0, h, 0.04),
      ring(B.head, n, -0.080, 0.052, 0.055, 0, -0.008, 0, 0.04),
    ];
    cap(P, rs[0], c0);
    for (let i = 0; i + 1 < rs.length; i++) loft(P, rs[i], rs[i + 1]);
    const ct = vert(B.head, 0, -0.03, -0.005);
    cap(P, rs[rs.length - 1], ct);
  }

  // ---------------- head: a deformed geodesic sphere
  {
    const ico = new THREE.IcosahedronGeometry(1, 1);
    const pos = ico.getAttribute('position');
    const map = new Map();
    const ids = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const key = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
      if (!map.has(key)) {
        // jaw narrows toward the chin; the face is a little flatter than the back of the skull
        const jaw = 1 - 0.30 * clamp((-y - 0.05) / 0.9);
        const zz = z > 0 ? 0.094 * Math.pow(z, 0.82) + 0.016 * clamp(-y) * z : 0.103 * z;
        const j = () => 1 + (rnd() - 0.5) * 0.06;
        map.set(key, vert(B.head, 0.085 * x * jaw * j(), 0.128 * y * j() - 0.002, zz * 1.07 * j() + 0.004));
      }
      ids.push(map.get(key));
    }
    for (let i = 0; i < ids.length; i += 3) tri(PART.head, ids[i], ids[i + 1], ids[i + 2]);
    ico.dispose();
  }

  // ---------------- arms, 6-sided
  for (const side of ['r', 'l']) {
    const sx = side === 'r' ? -1 : 1;
    const P = side === 'r' ? PART.rArm : PART.lArm;
    const b0 = side === 'r' ? B.rUpper : B.lUpper;
    const n = 6, h = Math.PI / n;
    const c0 = vert(b0, sx * 0.002, 0.050, 0);
    const rs = [
      ring(b0, n, 0.026, 0.036, 0.040, sx * 0.002, 0, 0),
      ring(b0, n, -0.028, 0.058, 0.061, sx * 0.004, 0, h),
      ring(b0, n, -0.105, 0.055, 0.058, sx * 0.003, 0.002, 0),
      ring(b0, n, -0.200, 0.047, 0.050, 0, 0.002, h),
      ring(b0, n, -0.262, 0.041, 0.043, 0, 0, 0),
      ring(b0 + 1, n, 0.0, 0.041, 0.042, 0, 0, h, 0.04),
      ring(b0 + 2, n, -0.040, 0.043, 0.044, 0, 0, 0),
      ring(b0 + 2, n, -0.105, 0.046, 0.048, 0, 0.002, h),
      ring(b0 + 2, n, -0.195, 0.036, 0.038, 0, 0, 0),
      ring(b0 + 2, n, -0.262, 0.027, 0.032, 0, 0, h, 0.04),
    ];
    cap(P, rs[0], c0);
    for (let i = 0; i + 1 < rs.length; i++) loft(P, rs[i], rs[i + 1]);
    cap(P, rs[rs.length - 1], vert(b0 + 2, 0, -0.282, 0));

    // hand: palm, three-finger block, index finger, thumb. Local -y = finger direction, palm normal = -sx * x.
    const PH = side === 'r' ? PART.rHand : PART.lHand;
    const px = -sx; // palm side
    const rect = (bone, y, hx, hz, cx, cz) => [
      vert(bone, cx - hx, y, cz - hz), vert(bone, cx + hx, y, cz - hz), vert(bone, cx + hx, y, cz + hz), vert(bone, cx - hx, y, cz + hz)];
    const block = (bone, y0, y1, hx0, hz0, hx1, hz1, cx0, cz0, cx1, cz1) => {
      const a = rect(bone, y0, hx0, hz0, cx0, cz0), bq = rect(bone, y1, hx1, hz1, cx1, cz1);
      loft(PH, a, bq);
      cap(PH, a, vert(bone, cx0, y0 + 0.004, cz0));
      cap(PH, bq, vert(bone, cx1, y1 - 0.006, cz1));
    };
    const hb = b0 + 3;
    block(hb, 0.006, -0.098, 0.017, 0.034, 0.0135, 0.045, 0, 0, px * 0.002, 0.003);          // palm
    block(hb + 1, 0.004, -0.078, 0.0115, 0.031, 0.0070, 0.024, px * 0.002, -0.012, px * 0.004, -0.011); // 3 fingers
    block(hb + 2, 0.004, -0.082, 0.0105, 0.011, 0.007, 0.008, px * 0.002, 0.034, px * 0.004, 0.034);   // index
    { // thumb: from the side of the palm, angled out and toward the palm side
      const a = rect(hb + 3, -0.022, 0.012, 0.013, px * 0.004, 0.040);
      const bq = rect(hb + 3, -0.082, 0.008, 0.009, px * 0.022, 0.074);
      loft(PH, a, bq);
      cap(PH, a, vert(hb + 3, px * 0.004, -0.016, 0.038));
      cap(PH, bq, vert(hb + 3, px * 0.024, -0.090, 0.077));
    }
  }

  // ---------------- legs, 7-sided
  for (const side of ['r', 'l']) {
    const sx = side === 'r' ? -1 : 1;
    const P = side === 'r' ? PART.rLeg : PART.lLeg;
    const b0 = side === 'r' ? B.rThigh : B.lThigh;
    const n = 7, h = Math.PI / n;
    const c0 = vert(b0, 0, 0.075, 0);
    const rs = [
      ring(b0, n, 0.020, 0.070, 0.074, 0, 0, 0),
      ring(b0, n, -0.070, 0.093, 0.097, sx * 0.004, -0.004, h),
      ring(b0, n, -0.200, 0.084, 0.088, 0, 0.004, 0),
      ring(b0, n, -0.340, 0.066, 0.069, 0, 0.002, h),
      ring(b0, n, -0.430, 0.057, 0.059, 0, 0, 0),
      ring(b0 + 1, n, 0.0, 0.056, 0.058, 0, 0.004, h, 0.04),
      ring(b0 + 2, n, -0.045, 0.054, 0.056, 0, 0, 0),
      ring(b0 + 2, n, -0.140, 0.059, 0.065, 0, -0.012, h),
      ring(b0 + 2, n, -0.280, 0.045, 0.048, 0, -0.004, 0),
      ring(b0 + 2, n, -0.395, 0.037, 0.040, 0, 0, h, 0.04),
    ];
    cap(P, rs[0], c0);
    for (let i = 0; i + 1 < rs.length; i++) loft(P, rs[i], rs[i + 1]);
    cap(P, rs[rs.length - 1], vert(b0 + 2, 0, -0.44, 0));

    // foot (a chunky shoe), lofted along z in foot space (origin = ankle)
    const PF = side === 'r' ? PART.rFoot : PART.lFoot;
    const fb = b0 + 3, tb = b0 + 4;
    const yb = -DIM.ankleH;
    const sect = (bone, z, w, y0, y1, tw, dy = 0, dz = 0) => {
      const j = () => (rnd() - 0.5) * 0.006;
      return [
        vert(bone, -w + j(), y0 + dy, z + dz), vert(bone, w + j(), y0 + dy, z + dz),
        vert(bone, w * 1.04 + j(), y0 + (y1 - y0) * 0.42 + dy, z + dz + j()),
        vert(bone, tw + j(), y1 + dy + j(), z + dz), vert(bone, -tw + j(), y1 + dy + j(), z + dz),
        vert(bone, -w * 1.04 + j(), y0 + (y1 - y0) * 0.42 + dy, z + dz + j()),
      ];
    };
    const s0 = sect(fb, -DIM.heel, 0.036, yb, -0.005, 0.030);
    const s1 = sect(fb, -0.030, 0.048, yb, 0.050, 0.044);
    const s2 = sect(fb, 0.050, 0.053, yb, 0.030, 0.040);
    const s3 = sect(fb, DIM.ball, 0.057, yb, -0.030, 0.046);
    // toe bone origin = ball bottom centre; its local coords are relative to that point
    const t1 = sect(tb, 0.055, 0.052, 0, 0.050, 0.040);
    const t2 = sect(tb, DIM.toe, 0.032, 0.004, 0.034, 0.024);
    cap(PF, s0, vert(fb, 0, yb + 0.03, -DIM.heel - 0.012));
    loft(PF, s0, s1); loft(PF, s1, s2); loft(PF, s2, s3); loft(PF, s3, t1); loft(PF, t1, t2);
    cap(PF, t2, vert(tb, 0, 0.018, DIM.toe + 0.012));
  }

  // ---------------- rest pose (straight A-pose) for winding, shard groups and seam order
  const rest = makeSkel();
  solve(completePose({ ru: [-0.42, -0.9, 0], rf: [-0.42, -0.9, 0.02], lu: [0.42, -0.9, 0], lf: [0.42, -0.9, 0.02], rcurl: 0, lcurl: 0 }), null, rest);
  const mats = rest.bones.map((bn) => new THREE.Matrix4().compose(bn.p, bn.q, new THREE.Vector3(1, 1, 1)));
  const rp = verts.map((v) => new THREE.Vector3(v.p[0], v.p[1], v.p[2]).applyMatrix4(mats[v.b]));

  for (const { part, r1, r2 } of lofts) {
    const n = r1.length;
    for (let k = 0; k < n; k++) {
      const a = r1[k], b = r1[(k + 1) % n], c = r2[(k + 1) % n], d = r2[k];
      if (rp[a].distanceTo(rp[c]) < rp[b].distanceTo(rp[d])) { tri(part, a, b, c); tri(part, a, c, d); }
      else { tri(part, a, b, d); tri(part, b, c, d); }
    }
  }

  // part centroids -> consistent outward winding
  const cen = [], cnt = [];
  for (const f of faces) for (const i of f.v) {
    (cen[f.part] ||= new THREE.Vector3()).add(rp[i]); cnt[f.part] = (cnt[f.part] || 0) + 1;
  }
  cen.forEach((c, i) => c.multiplyScalar(1 / cnt[i]));
  const fc = faces.map((f) => rp[f.v[0]].clone().add(rp[f.v[1]]).add(rp[f.v[2]]).multiplyScalar(1 / 3));
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  faces.forEach((f, i) => {
    const nrm = tmpA.subVectors(rp[f.v[1]], rp[f.v[0]]).cross(tmpB.subVectors(rp[f.v[2]], rp[f.v[0]]));
    // limbs: outward is measured from the nearest point of the limb axis, not from the centroid
    let ref = cen[f.part];
    if (f.part >= PART.rArm && f.part <= PART.lLeg) {
      const b0 = [B.rUpper, B.lUpper, B.rThigh, B.lThigh][f.part - PART.rArm];
      const A0 = rest.bones[b0].p, A1 = rest.bones[b0 + 2].p.clone().add(new THREE.Vector3(0, -(f.part <= PART.lArm ? DIM.fore : DIM.shin), 0).applyQuaternion(rest.bones[b0 + 2].q));
      const ax = A1.clone().sub(A0); const L = ax.length(); ax.multiplyScalar(1 / L);
      const tpar = clamp(fc[i].clone().sub(A0).dot(ax), 0.02 * L, 0.98 * L);
      ref = A0.clone().addScaledVector(ax, tpar);
    }
    if (nrm.dot(tmpB.subVectors(fc[i], ref)) < 0) { const t = f.v[1]; f.v[1] = f.v[2]; f.v[2] = t; }
  });

  // shard groups: nearest seed (a random face centroid of the same part)
  const group = new Int32Array(faces.length);
  let gid = 0;
  for (let part = 0; part < SEEDS.length; part++) {
    const idx = faces.map((f, i) => (f.part === part ? i : -1)).filter((i) => i >= 0);
    const seeds = [];
    for (let s = 0; s < SEEDS[part]; s++) seeds.push(fc[idx[Math.floor(rnd() * idx.length)]]);
    for (const i of idx) {
      let best = 0, bd = 1e9;
      seeds.forEach((s, k) => { const d = s.distanceToSquared(fc[i]); if (d < bd) { bd = d; best = k; } });
      group[i] = gid + best;
    }
    gid += SEEDS[part];
  }

  // edges -> seam thresholds
  const edgeMap = new Map();
  const ekey = (a, b) => (a < b ? a * 100000 + b : b * 100000 + a);
  faces.forEach((f, i) => {
    for (let k = 0; k < 3; k++) {
      const key = ekey(f.v[(k + 1) % 3], f.v[(k + 2) % 3]); // edge opposite vertex k
      (edgeMap.get(key) || edgeMap.set(key, []).get(key)).push(i);
    }
  });
  const heart = new THREE.Vector3(...HEART);
  const seamOf = (f, k) => {
    const a = f.v[(k + 1) % 3], b = f.v[(k + 2) % 3];
    const adj = edgeMap.get(ekey(a, b));
    if (adj.length < 2 || group[adj[0]] === group[adj[1]]) return 9;
    const mid = rp[a].clone().add(rp[b]).multiplyScalar(0.5);
    const d = clamp(mid.distanceTo(heart) / 1.45);
    const r = (Math.sin((a + 1) * 12.9898 + (b + 1) * 78.233 + a * b * 0.0137) * 43758.5453) % 1;
    return 0.06 + 0.84 * (0.78 * d + 0.22 * Math.abs(r));
  };

  // ---------------- flat (non-indexed) buffers
  const nf = faces.length;
  const pos = new Float32Array(nf * 9), nor = new Float32Array(nf * 9), si = new Uint16Array(nf * 12), sw = new Float32Array(nf * 12);
  const aEdge = new Float32Array(nf * 9), aSeam = new Float32Array(nf * 9), aFacet = new Float32Array(nf * 9);
  const restPos = new Float32Array(nf * 9), bone = new Uint8Array(nf * 3);
  const grand = []; for (let g = 0; g < gid; g++) grand.push(rnd());
  faces.forEach((f, i) => {
    const P0 = rp[f.v[0]], P1 = rp[f.v[1]], P2 = rp[f.v[2]];
    const area2 = tmpA.subVectors(P1, P0).cross(tmpB.subVectors(P2, P0)).length();
    const alt = [area2 / P1.distanceTo(P2), area2 / P2.distanceTo(P0), area2 / P0.distanceTo(P1)];
    const th = [seamOf(f, 0), seamOf(f, 1), seamOf(f, 2)];
    const fr = rnd();
    const hd = clamp(fc[i].distanceTo(heart) / 1.45);
    for (let k = 0; k < 3; k++) {
      const v = verts[f.v[k]], o = i * 9 + k * 3;
      pos.set(v.p, o);
      nor[o + 1] = 1;
      si[(i * 3 + k) * 4] = v.b; sw[(i * 3 + k) * 4] = 1;
      aEdge[o + k] = alt[k];
      aSeam.set(th, o);
      aFacet[o] = fr; aFacet[o + 1] = grand[group[i]]; aFacet[o + 2] = clamp(rp[f.v[k]].distanceTo(heart) / 1.45);
      restPos.set([rp[f.v[k]].x, rp[f.v[k]].y, rp[f.v[k]].z], o);
      bone[i * 3 + k] = v.b;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setAttribute('aEdge', new THREE.BufferAttribute(aEdge, 3));
  g.setAttribute('aSeam', new THREE.BufferAttribute(aSeam, 3));
  g.setAttribute('aFacet', new THREE.BufferAttribute(aFacet, 3));
  g.setAttribute('aRest', new THREE.BufferAttribute(restPos, 3));
  const headTris = faces.filter((f) => f.part === PART.head).map((f) => f.v.map((i) => new THREE.Vector3(...verts[i].p)));
  // the largest facets, used as the mirrors that throw light around (hands and feet left out)
  const mirrors = faces.map((f, i) => ({ i, f, area: tmpA.subVectors(rp[f.v[1]], rp[f.v[0]]).cross(tmpB.subVectors(rp[f.v[2]], rp[f.v[0]])).length() }))
    .filter((m) => m.f.part <= PART.lLeg).sort((a, b) => b.area - a.area).slice(0, 90)
    .map((m) => ({ b: m.f.v.map((i) => verts[i].b), p: m.f.v.map((i) => new THREE.Vector3(...verts[i].p)), rnd: rnd() }));
  g.userData = { faces: nf, localPos: pos, bone, restPos, headTris, mirrors };
  return g;
}

// ---------------------------------------------------------------- material
export const LOOKS = {
  // metal colour, roughness, seam colour, seam glow
  shard: { color: 0xd9dee6, rough: 0.10, roughVar: 0.22, seam: [1.0, 0.56, 0.14], env: 1.0 },
  gold: { color: 0xffc35a, rough: 0.20, roughVar: 0.16, seam: [1.0, 0.9, 0.6], env: 1.0 },
  ink: { color: 0x0a0a0c, rough: 0.5, roughVar: 0.0, seam: [1.0, 0.62, 0.18], env: 0.15 },
};

export function makeShardMaterial(look = 'shard') {
  const L = LOOKS[look];
  const m = new THREE.MeshStandardMaterial({ color: L.color, metalness: 1.0, roughness: L.rough, flatShading: true });
  m.envMapIntensity = L.env;
  const u = {
    uCrack: { value: 0 }, uSeamColor: { value: new THREE.Color(...L.seam) }, uSeamGlow: { value: 1.0 },
    uSeamWidth: { value: 0.0038 }, uRoughVar: { value: L.roughVar }, uGoldMix: { value: 0 }, uDim: { value: 1 },
    uPulse: { value: 0 }, uSeamMode: { value: 1 }, uCell: { value: 6.6 },
  };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 aEdge; attribute vec3 aSeam; attribute vec3 aFacet; attribute vec3 aRest;
varying vec3 vEdge; varying vec3 vSeam; varying vec3 vFacet; varying vec3 vRest;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vEdge = aEdge; vSeam = aSeam; vFacet = aFacet; vRest = aRest;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vEdge; varying vec3 vSeam; varying vec3 vFacet; varying vec3 vRest;
uniform float uCrack, uSeamGlow, uSeamWidth, uRoughVar, uGoldMix, uDim, uPulse, uSeamMode, uCell; uniform vec3 uSeamColor;
vec3 h3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453123); }
// x: distance to the nearest shard border (cell units), y: shard random, z: border random (same on both sides)
vec3 shardCells(vec3 x){
  vec3 n = floor(x), f = fract(x), mg = vec3(0.0), mr = vec3(0.0); float md = 8.0;
  for (int k=-1;k<=1;k++) for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){
    vec3 g = vec3(float(i),float(j),float(k)); vec3 r = g + h3(n+g) - f; float d = dot(r,r);
    if (d < md){ md = d; mr = r; mg = g; } }
  float bd = 8.0; vec3 bg = mg;
  for (int k=-2;k<=2;k++) for (int j=-2;j<=2;j++) for (int i=-2;i<=2;i++){
    vec3 g = mg + vec3(float(i),float(j),float(k)); vec3 r = g + h3(n+g) - f; vec3 dr = r - mr;
    if (dot(dr,dr) > 1e-5){ float d = dot(0.5*(mr+r), normalize(dr)); if (d < bd){ bd = d; bg = g; } } }
  float ca = h3(n+mg).x, cb = h3(n+bg).x;
  return vec3(bd, ca, fract(ca + cb));
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  float seam, seHalo, shardRnd;
  if (uSeamMode > 0.5) {
    // shards are Voronoi cells in the rest pose; cracks open outward from the heart
    vec3 vc = shardCells(vRest * uCell + vec3(3.7, 1.3, 9.1));
    float bd = vc.x / uCell;
    float wv = uSeamWidth * (0.75 + 0.6 * vc.z);
    float aw = fwidth(bd) * 0.8;
    float act = smoothstep(-0.03, 0.03, uCrack - (0.05 + 0.80 * vFacet.z + 0.14 * vc.z));
    seam = (1.0 - smoothstep(wv - aw, wv + aw, bd)) * act;
    seHalo = exp(-bd / (uSeamWidth * 3.5)) * act;
    shardRnd = vc.y;
  } else {
    vec3 seW = fwidth(vEdge) * 0.75;
    vec3 seAct = smoothstep(vSeam - 0.03, vSeam + 0.03, vec3(uCrack));
    vec3 seLine = (1.0 - smoothstep(vec3(uSeamWidth) - seW, vec3(uSeamWidth) + seW, vEdge)) * seAct;
    seam = max(seLine.x, max(seLine.y, seLine.z));
    vec3 seHalo3 = exp(-vEdge / (uSeamWidth * 3.5)) * seAct;
    seHalo = max(seHalo3.x, max(seHalo3.y, seHalo3.z));
    shardRnd = vFacet.y;
  }
  // each shard has its own finish: some mirror-sharp, some satin
  roughnessFactor = clamp(roughnessFactor + (shardRnd - 0.35) * uRoughVar + (vFacet.x - 0.5) * 0.04, 0.03, 1.0);
  diffuseColor.rgb *= mix(0.80, 1.06, vFacet.x) * uDim;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.76, 0.33) * uDim, uGoldMix);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.72, 0.28), seam);
  roughnessFactor = mix(roughnessFactor, 0.32, seam);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += uSeamColor * (seam * uSeamGlow + seHalo * uSeamGlow * 0.14) * (1.0 + uPulse * (0.6 + 0.8 * vFacet.z));`);
  };
  m.customProgramCacheKey = () => 'shard-v5';
  return m;
}

// ---------------------------------------------------------------- dancer
let sharedGeo = null;
const ONE = new THREE.Vector3(1, 1, 1);

export class Dancer {
  constructor(look = 'shard') {
    if (!sharedGeo) sharedGeo = buildBodyGeometry();
    this.geo = sharedGeo;
    this.group = new THREE.Group();
    this.material = makeShardMaterial(look);
    this.u = this.material.userData.u;
    this.mesh = new THREE.SkinnedMesh(sharedGeo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.bones = [];
    const inv = [];
    for (let i = 0; i < NBONES; i++) {
      const bn = new THREE.Bone();
      bn.matrixAutoUpdate = false;
      this.mesh.add(bn);
      this.bones.push(bn);
      inv.push(new THREE.Matrix4());
    }
    this.mesh.bind(new THREE.Skeleton(this.bones, inv), new THREE.Matrix4());
    this.group.add(this.mesh);
    this.sk = makeSkel();

    // eyes: two slanted slits that follow the facets of the head (found by casting rays from inside it)
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, fog: false });
    const tris = sharedGeo.userData.headTris;
    const O = new THREE.Vector3(0, 0.0, 0.0), ray = new THREE.Ray(), hitP = new THREE.Vector3();
    const cast = (az, el) => {
      const d = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      ray.set(O, d);
      let best = null;
      for (const t of tris) { const h = ray.intersectTriangle(t[0], t[1], t[2], false, hitP); if (h && (!best || h.distanceTo(O) > best.distanceTo(O))) best = h.clone(); }
      return (best || d.clone().multiplyScalar(0.1)).addScaledVector(d, 0.0022);
    };
    const e = [];
    const D = Math.PI / 180, cols = 7;
    for (const sx of [-1, 1]) {
      const pts = [];
      for (let j = 0; j <= cols; j++) {
        const u = j / cols;
        const az = sx * (9 + 27 * u) * D;
        const elc = (6.5 + 5.0 * u) * D;                       // the slit rises toward the temple
        const hh = (0.9 + 2.9 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8) * D;
        pts.push([cast(az, elc - hh), cast(az, elc + hh)]);
      }
      for (let j = 0; j < cols; j++) {
        const [a0, a1] = pts[j], [b0, b1] = pts[j + 1];
        for (const v of [a0, b0, b1, a0, b1, a1]) e.push(v.x, v.y, v.z);
      }
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(e), 3));
    this.eyes = new THREE.Mesh(eg, this.eyeMat);
    this.eyes.frustumCulled = false;
    this.bones[B.head].add(this.eyes);
    this.eyeColor = new THREE.Color(1.0, 0.66, 0.2);
    this.setEyes(0);
    this._s = new THREE.Vector3();
  }

  // world-space centre and normal of each mirror facet (call after apply)
  mirrorFacets() {
    const M = this.geo.userData.mirrors, out = this._mf || (this._mf = M.map((m) => ({ c: new THREE.Vector3(), n: new THREE.Vector3(), rnd: m.rnd })));
    const gw = this.group.matrixWorld, a = this._a || (this._a = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    for (let k = 0; k < M.length; k++) {
      const m = M[k];
      for (let j = 0; j < 3; j++) a[j].copy(m.p[j]).applyMatrix4(this.bones[m.b[j]].matrix).applyMatrix4(gw);
      const o = out[k];
      o.c.copy(a[0]).add(a[1]).add(a[2]).multiplyScalar(1 / 3);
      o.n.subVectors(a[1], a[0]).cross(a[2].sub(a[0])).normalize();
    }
    return out;
  }
  setEyes(v) { this.eyeMat.color.copy(this.eyeColor).multiplyScalar(v * 5.0); this.eyes.visible = v > 0.003; }
  setCrack(v, glow = 1) { this.u.uCrack.value = v; this.u.uSeamGlow.value = glow; }

  apply(pose, ctx = null) {
    solve(pose, ctx, this.sk);
    const sb = this.sk.bones;
    for (let i = 0; i < NBONES; i++) {
      const s = sb[i].s;
      this.bones[i].matrix.compose(sb[i].p, sb[i].q, s === 1 ? ONE : this._s.set(s, 1, s));
      this.bones[i].matrixWorldNeedsUpdate = true;
    }
    return this.sk;
  }
}
