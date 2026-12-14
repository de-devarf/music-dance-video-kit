// A procedural dancer: joint positions are solved from a flat pose object
// (pelvis, chest, head, hand and foot targets with two-bone IK), then faceted
// body segments are placed between the joints.
import * as THREE from "three";

const V = () => new THREE.Vector3();
const L = { thigh: 0.47, shin: 0.45, uarm: 0.29, farm: 0.27, spine: 0.34, ankle: 0.085 };

export const BASE = {
  rx: 0, rz: 0, ry: 0,
  px: 0, py: 0.965, pz: 0, pyaw: 0, proll: 0, ppitch: 0,
  lf: 0.04, ls: 0, tw: 0,
  hy: 0, hp: 0, hr: 0,
  lfx: 0.13, lfy: 0, lfz: 0, lft: 0.22, rfx: -0.13, rfy: 0, rfz: 0, rft: -0.22,
  lhx: 0.27, lhy: -0.36, lhz: 0.06, rhx: -0.27, rhy: -0.36, rhz: 0.06,
  lex: 0.6, ley: -0.4, lez: -0.7, rex: -0.6, rey: -0.4, rez: -0.7,
  eye: 1,
};
export const POSE_KEYS = Object.keys(BASE);

// Swap left and right: the pose a mirror would show.
export function mirrorPose(p) {
  const o = { ...p };
  for (const k of ["rx", "px", "pyaw", "proll", "ls", "tw", "hy", "hr", "ry"]) o[k] = -p[k];
  for (const s of ["fx", "ft", "hx", "ex"]) { o["l" + s] = -p["r" + s]; o["r" + s] = -p["l" + s]; }
  for (const s of ["fy", "fz", "hy", "hz", "ey", "ez"]) { o["l" + s] = p["r" + s]; o["r" + s] = p["l" + s]; }
  o.hy = -p.hy;
  return o;
}

function lathe(r0, r1, len, radial = 9, squash = 1) {
  // tapered capsule along +y from 0 to len
  const pts = [];
  const cap = 3;
  for (let i = 0; i <= cap; i++) { const a = -Math.PI / 2 + (i / cap) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r0 * Math.cos(a)), r0 * Math.sin(a))); }
  for (let i = 0; i <= cap; i++) { const a = (i / cap) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, r1 * Math.cos(a)), len + r1 * Math.sin(a))); }
  const g = new THREE.LatheGeometry(pts, radial);
  if (squash !== 1) g.scale(1, 1, squash);
  return g;
}

function torsoGeo() {
  // hourglass torso from the pelvis (y=0) to the shoulder line (y=0.47)
  const prof = [[0.02, -0.06], [0.11, -0.05], [0.135, 0.0], [0.115, 0.1], [0.105, 0.17], [0.15, 0.3], [0.19, 0.41], [0.17, 0.47], [0.07, 0.5], [0.02, 0.5]];
  const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), 10);
  g.scale(1, 1, 0.58);
  return g;
}

const GEO = {};
function geos() {
  if (GEO.done) return GEO;
  GEO.thigh = lathe(0.094, 0.064, L.thigh);
  GEO.shin = lathe(0.064, 0.042, L.shin);
  GEO.uarm = lathe(0.06, 0.046, L.uarm);
  GEO.farm = lathe(0.046, 0.033, L.farm);
  GEO.torso = torsoGeo();
  GEO.neck = lathe(0.036, 0.034, 0.1, 8);
  GEO.head = new THREE.IcosahedronGeometry(1, 2); GEO.head.scale(0.108, 0.14, 0.12);
  GEO.hand = new THREE.IcosahedronGeometry(1, 1); GEO.hand.scale(0.04, 0.06, 0.05);
  GEO.foot = new THREE.IcosahedronGeometry(1, 1); GEO.foot.scale(0.058, 0.045, 0.14); GEO.foot.translate(0, -0.045, 0.06);
  GEO.eye = new THREE.BoxGeometry(0.036, 0.012, 0.012);
  GEO.done = true;
  return GEO;
}

let crackTex = null;
export function crackTexture() {
  if (crackTex) return crackTex;
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineJoin = "round";
  const walk = (x, y, a, w, n) => {
    for (let i = 0; i < n; i++) {
      const nx = x + Math.cos(a) * (14 + rnd() * 22), ny = y + Math.sin(a) * (14 + rnd() * 22);
      g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      // wrap horizontally so the seam around a limb closes
      if (nx > 512 || nx < 0) { g.beginPath(); g.moveTo(x - Math.sign(nx) * 512, y); g.lineTo(nx - Math.sign(nx) * 512, ny); g.stroke(); }
      x = (nx + 512) % 512; y = ny; a += (rnd() - 0.5) * 1.5;
      if (rnd() < 0.22 && w > 1.7) walk(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.6), w * 0.62, 3 + Math.floor(rnd() * 4));
      if (y < 0 || y > 512) break;
    }
  };
  for (let i = 0; i < 9; i++) walk(rnd() * 512, rnd() * 512, rnd() * 6.28, 3.6 + rnd() * 2.4, 9 + Math.floor(rnd() * 8));
  crackTex = new THREE.CanvasTexture(c);
  crackTex.wrapS = crackTex.wrapT = THREE.RepeatWrapping;
  crackTex.colorSpace = THREE.NoColorSpace;
  return crackTex;
}

export function bodyMaterial(kind) {
  if (kind === "shadow") return new THREE.MeshBasicMaterial({ color: 0x000000 });
  const m = new THREE.MeshPhysicalMaterial({
    color: kind === "ivory" ? 0xd9d2c4 : 0x08080c, roughness: kind === "ivory" ? 0.35 : 0.22, metalness: 0.0,
    clearcoat: 1.0, clearcoatRoughness: 0.12, flatShading: true,
    emissive: new THREE.Color(1, 1, 1), emissiveMap: crackTexture(), emissiveIntensity: 0,
  });
  return m;
}

export class Dancer {
  constructor({ kind = "obsidian", eyeColor = 0xfff0d0, shadow = true } = {}) {
    const G = geos();
    this.kind = kind;
    this.group = new THREE.Group();
    this.mat = bodyMaterial(kind);
    this.eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
    this.eyeBase = new THREE.Color(eyeColor);
    const mk = (geo, mat = this.mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow && kind !== "shadow"; m.receiveShadow = false; this.group.add(m); return m; };
    this.m = {
      torso: mk(G.torso), neck: mk(G.neck), head: mk(G.head),
      lth: mk(G.thigh), lsh: mk(G.shin), rth: mk(G.thigh), rsh: mk(G.shin),
      lua: mk(G.uarm), lfa: mk(G.farm), rua: mk(G.uarm), rfa: mk(G.farm),
      lhand: mk(G.hand), rhand: mk(G.hand), lfoot: mk(G.foot), rfoot: mk(G.foot),
    };
    this.eyes = [new THREE.Mesh(G.eye, this.eyeMat), new THREE.Mesh(G.eye, this.eyeMat)];
    if (kind !== "shadow") for (const e of this.eyes) this.m.head.add(e);
    this.eyes[0].position.set(0.044, 0.012, 0.114); this.eyes[1].position.set(-0.044, 0.012, 0.114);
    this.eyes[0].rotation.z = 0.12; this.eyes[1].rotation.z = -0.12;
    this.j = {}; // solved joints, dancer-local
    for (const n of ["P", "C", "N", "H", "lS", "rS", "lE", "rE", "lH", "rH", "lHip", "rHip", "lK", "rK", "lA", "rA"]) this.j[n] = V();
    this._q = { p: new THREE.Quaternion(), c: new THREE.Quaternion(), h: new THREE.Quaternion(), t: new THREE.Quaternion() };
    this._e = new THREE.Euler(); this._m = new THREE.Matrix4();
    this._a = V(); this._b = V(); this._c = V(); this._d = V();
  }

  // crack glow: colour (THREE.Color or hex) and strength
  setCracks(color, k) { if (this.mat.emissive) { this.mat.emissive.set(color); this.mat.emissiveIntensity = k; } }
  setEyes(k, color) { this.eyeMat.color.copy(color ? this._tmpc(color) : this.eyeBase).multiplyScalar(k); }
  _tmpc(c) { return (this._tc || (this._tc = new THREE.Color())).set(c); }

  _ik(a, target, l1, l2, pole, outMid, outEnd) {
    const d = this._a.copy(target).sub(a);
    const len = d.length();
    const Lc = Math.min(Math.max(len, 0.05), l1 + l2 - 0.004);
    d.multiplyScalar(1 / Math.max(len, 1e-5));
    const cosA = Math.min(1, Math.max(-1, (l1 * l1 + Lc * Lc - l2 * l2) / (2 * l1 * Lc)));
    const pp = this._b.copy(pole).addScaledVector(d, -pole.dot(d));
    if (pp.lengthSq() < 1e-6) pp.set(d.y, -d.x, 0.3);
    pp.normalize();
    outMid.copy(a).addScaledVector(d, l1 * cosA).addScaledVector(pp, l1 * Math.sqrt(1 - cosA * cosA));
    outEnd.copy(a).addScaledVector(d, Lc);
  }

  _seg(mesh, a, b, ref) {
    const y = this._a.copy(b).sub(a).normalize();
    const x = this._b.copy(ref).addScaledVector(y, -ref.dot(y));
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0).addScaledVector(y, -y.x);
    x.normalize();
    const z = this._c.crossVectors(x, y);
    this._m.makeBasis(x, y, z);
    mesh.quaternion.setFromRotationMatrix(this._m);
    mesh.position.copy(a);
  }

  apply(p) {
    const j = this.j, q = this._q, e = this._e;
    this.group.position.set(p.rx, 0, p.rz);
    this.group.rotation.set(0, p.ry, 0);
    j.P.set(p.px, p.py, p.pz);
    q.p.setFromEuler(e.set(p.ppitch, p.pyaw, -p.proll, "YZX"));
    q.c.setFromEuler(e.set(p.lf, p.tw, -p.ls, "YXZ"));
    // spine: halfway between pelvis and chest frames
    q.t.copy(q.p).slerp(q.c, 0.6);
    j.C.set(0, L.spine, 0).applyQuaternion(q.t).add(j.P);
    j.N.set(0, 0.185, 0).applyQuaternion(q.c).add(j.C);
    q.h.setFromEuler(e.set(p.hp, p.hy, -p.hr, "YXZ")).premultiply(q.c);
    j.H.set(0, 0.2, 0.012).applyQuaternion(q.h).add(j.N);
    j.lS.set(0.185, 0.12, 0).applyQuaternion(q.c).add(j.C);
    j.rS.set(-0.185, 0.12, 0).applyQuaternion(q.c).add(j.C);
    j.lHip.set(0.088, -0.02, 0).applyQuaternion(q.p).add(j.P);
    j.rHip.set(-0.088, -0.02, 0).applyQuaternion(q.p).add(j.P);
    const tgt = this._d, pole = V();
    // arms
    tgt.set(p.lhx, p.lhy, p.lhz).applyQuaternion(q.c).add(j.C);
    pole.set(p.lex, p.ley, p.lez).applyQuaternion(q.c);
    this._ik(j.lS, tgt, L.uarm, L.farm, pole, j.lE, j.lH);
    tgt.set(p.rhx, p.rhy, p.rhz).applyQuaternion(q.c).add(j.C);
    pole.set(p.rex, p.rey, p.rez).applyQuaternion(q.c);
    this._ik(j.rS, tgt, L.uarm, L.farm, pole, j.rE, j.rH);
    // legs
    const ly = p.pyaw * 0.5 + p.lft * 0.8, ryw = p.pyaw * 0.5 + p.rft * 0.8;
    tgt.set(p.lfx, L.ankle + p.lfy, p.lfz);
    pole.set(Math.sin(ly) + 0.12, 0.15, Math.cos(ly));
    this._ik(j.lHip, tgt, L.thigh, L.shin, pole, j.lK, j.lA);
    tgt.set(p.rfx, L.ankle + p.rfy, p.rfz);
    pole.set(Math.sin(ryw) - 0.12, 0.15, Math.cos(ryw));
    this._ik(j.rHip, tgt, L.thigh, L.shin, pole, j.rK, j.rA);

    const m = this.m, side = V();
    // torso: from pelvis to shoulder line, x axis following the chest
    side.set(1, 0, 0).applyQuaternion(q.c);
    const top = V().set(0, 0.12, 0).applyQuaternion(q.c).add(j.C);
    this._seg(m.torso, j.P, top, side);
    m.torso.scale.y = j.P.distanceTo(top) / 0.47;
    this._seg(m.neck, j.N, j.H, side);
    m.head.position.copy(j.H); m.head.quaternion.copy(q.h);
    const fwd = V();
    side.set(0, 0, 1).applyQuaternion(q.p);
    this._seg(m.lth, j.lHip, j.lK, side); this._seg(m.lsh, j.lK, j.lA, side);
    this._seg(m.rth, j.rHip, j.rK, side); this._seg(m.rsh, j.rK, j.rA, side);
    side.set(0, 0, 1).applyQuaternion(q.c);
    this._seg(m.lua, j.lS, j.lE, side); this._seg(m.lfa, j.lE, j.lH, side);
    this._seg(m.rua, j.rS, j.rE, side); this._seg(m.rfa, j.rE, j.rH, side);
    // hands continue the forearm
    for (const s of ["l", "r"]) {
      const h = m[s + "hand"], E = j[s + "E"], Hh = j[s + "H"];
      fwd.copy(Hh).sub(E).normalize();
      this._seg(h, Hh, V().copy(Hh).add(fwd), side);
      h.position.copy(Hh).addScaledVector(fwd, 0.04);
      const f = m[s + "foot"], A = j[s + "A"], yaw = p[s + "ft"], lift = Math.max(0, A.y - L.ankle);
      f.position.copy(A);
      f.rotation.set(Math.min(1.0, lift * 2.6), yaw, 0, "YXZ");
    }
    const ey = Math.max(0.05, p.eye);
    this.eyes[0].scale.y = this.eyes[1].scale.y = ey;
  }
}
