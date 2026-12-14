// A ball-jointed dancer: a pose (targets for pelvis, chest, head, hands and feet) is solved with
// two-bone IK into joint positions, and the body parts are placed on those joints.
import * as THREE from "three";

const D2R = Math.PI / 180;
export const DIM = {
  thigh: 0.47, shin: 0.46, ankle: 0.1, hipW: 0.1, hipDrop: 0.04, waist: 0.1, chestLen: 0.33,
  shW: 0.215, shH: 0.27, neck: 0.075, headUp: 0.16, upper: 0.3, fore: 0.27, hand: 0.17,
  standHip: 1.0,       // hip-joint height when standing with slightly soft knees
  ballToAnkle: 0.1,    // ankle sits this far behind the ball of the foot
};

// All angles in degrees. Sides: l = character's left (+x), r = right. The character faces +z.
//  root  [x, z, yaw]              place on the stage
//  hip   [x, y, z]                pelvis offset from the standing position
//  hipRot / chest / head  [yaw (+ left), pitch (+ forward/down), roll (+ to the left)]   chest and head are relative to the part below
//  lh/rh [out, up, fwd]           hand target from the shoulder, in the chest frame
//  le/re [out, up, fwd]           elbow hint
//  lp/rp [out, up, fwd] or null   direction the hand points (null: along the forearm)
//  lpn/rpn [out, up, fwd] or null direction the flat of the hand faces (null: automatic)
//  lf/rf [out, fwd, lift, toeOut, heelRaise]   foot (ball) target on the stage, relative to the root
//  lk/rk [out, fwd]               knee hint bias
export const NEUTRAL = {
  root: [0, 0, 0],
  hip: [0, 0, 0], hipRot: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
  lh: [0.1, -0.54, 0.05], rh: [0.1, -0.54, 0.05],
  le: [0.5, -0.6, -0.7], re: [0.5, -0.6, -0.7],
  lp: null, rp: null, lpn: null, rpn: null,
  lf: [0.12, 0.0, 0, 10, 0], rf: [0.12, 0.0, 0, 10, 0],
  lk: [0.15, 1], rk: [0.15, 1],
  sh: [0, 0],          // shoulder shrug l, r (m)
};
const OPT_KEYS = ["lp", "rp", "lpn", "rpn"];
const ARR_KEYS = ["root", "hip", "hipRot", "chest", "head", "lh", "rh", "le", "re", "lf", "rf", "lk", "rk", "sh"];

export function P(...parts) {           // compose a pose from NEUTRAL plus partial overrides
  const out = {};
  for (const k of ARR_KEYS) out[k] = NEUTRAL[k].slice();
  for (const k of OPT_KEYS) out[k] = null;
  for (const p of parts) {
    if (!p) continue;
    for (const k in p) out[k] = Array.isArray(p[k]) ? p[k].slice() : p[k];
  }
  return out;
}

export function mirrorPose(p) {         // swap left and right
  const q = P(p);
  const sw = (a, b) => { const t = q[a]; q[a] = q[b]; q[b] = t; };
  sw("lh", "rh"); sw("le", "re"); sw("lp", "rp"); sw("lpn", "rpn"); sw("lf", "rf"); sw("lk", "rk");
  q.sh = [p.sh[1], p.sh[0]];
  q.root = [-p.root[0], p.root[1], -p.root[2]];
  q.hip = [-p.hip[0], p.hip[1], p.hip[2]];
  for (const k of ["hipRot", "chest", "head"]) q[k] = [-p[k][0], p[k][1], -p[k][2]];
  return q;
}

// A hand travels on an arc around its shoulder (direction turns, reach blends), not on a straight line:
// a straight line can pass through the shoulder, where the elbow has no stable place to be.
const FRONT = [0.287, 0, 0.958];
function slerp3(da, db, u) {
  const c = Math.min(1, Math.max(-1, da[0] * db[0] + da[1] * db[1] + da[2] * db[2]));
  if (c > 0.9995) return [da[0] + (db[0] - da[0]) * u, da[1] + (db[1] - da[1]) * u, da[2] + (db[2] - da[2]) * u];
  const th = Math.acos(c), s = Math.sin(th), wa = Math.sin((1 - u) * th) / s, wb = Math.sin(u * th) / s;
  return [da[0] * wa + db[0] * wb, da[1] * wa + db[1] * wb, da[2] * wa + db[2] * wb];
}
function lerpHand(a, b, u) {
  const ra = Math.hypot(a[0], a[1], a[2]), rb = Math.hypot(b[0], b[1], b[2]);
  if (ra < 1e-3 || rb < 1e-3) return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const da = [a[0] / ra, a[1] / ra, a[2] / ra], db = [b[0] / rb, b[1] / rb, b[2] / rb];
  const c = da[0] * db[0] + da[1] * db[1] + da[2] * db[2];
  let d;
  if (c < -0.8) d = u < 0.5 ? slerp3(da, FRONT, u * 2) : slerp3(FRONT, db, u * 2 - 1);   // nearly opposite: swing through the front
  else d = slerp3(da, db, u);
  const n = Math.hypot(d[0], d[1], d[2]) || 1, r = ra + (rb - ra) * u;
  return [(d[0] / n) * r, (d[1] / n) * r, (d[2] / n) * r];
}

export function lerpPose(a, b, u) {
  const out = {};
  for (const k of ARR_KEYS) {
    const x = a[k], y = b[k], o = new Array(x.length);
    for (let i = 0; i < x.length; i++) o[i] = x[i] + (y[i] - x[i]) * u;
    out[k] = o;
  }
  if (u > 0 && u < 1) { out.lh = lerpHand(a.lh, b.lh, u); out.rh = lerpHand(a.rh, b.rh, u); }
  for (const k of OPT_KEYS) {
    const x = a[k], y = b[k];
    if (!x && !y) out[k] = null;
    else {
      // a null hand direction means "along the forearm": blend with a weight in the 4th slot
      const xx = x ? [x[0], x[1], x[2], x[3] ?? 1] : [y[0], y[1], y[2], 0];
      const yy = y ? [y[0], y[1], y[2], y[3] ?? 1] : [x[0], x[1], x[2], 0];
      out[k] = xx.map((v, i) => v + (yy[i] - v) * u);
    }
  }
  return out;
}

// ---------- geometry helpers ----------
function taperCapsule(r0, r1, len, seg = 20) {
  const pts = [];
  const n = 8;
  for (let i = 0; i <= n; i++) { const a = (-90 + (90 * i) / n) * D2R; pts.push(new THREE.Vector2(Math.max(r0 * Math.cos(a), 1e-4), r0 * Math.sin(a))); }
  for (let i = 0; i <= n; i++) { const a = ((90 * i) / n) * D2R; pts.push(new THREE.Vector2(Math.max(r1 * Math.cos(a), 1e-4), len + r1 * Math.sin(a))); }
  return new THREE.LatheGeometry(pts, seg);
}
function latheProfile(profile, seg = 28) {   // profile: [[radius, y], ...] smoothed with a spline
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  const pts = curve.getPoints(40).map((p) => new THREE.Vector2(Math.max(p.x, 1e-4), p.y));
  return new THREE.LatheGeometry(pts, seg);
}
function shiftUV(geo, du, dv, su = 1, sv = 1) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + du, uv.getY(i) * sv + dv);
  return geo;
}

// A texture of branching cracks (the gold seams of mended lacquer), used as an emissive map.
export function crackTexture(seed = 7, size = 1024, count = 26) {
  let s = seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, size, size);
  g.lineCap = "round"; g.lineJoin = "round";
  const crack = (x, y, ang, len, w, depth) => {
    g.beginPath(); g.moveTo(x, y);
    const steps = Math.floor(len / 14);
    for (let i = 0; i < steps; i++) {
      ang += (rnd() - 0.5) * 1.1;
      x += Math.cos(ang) * 14; y += Math.sin(ang) * 14;
      g.lineTo(x, y);
      if (depth < 2 && rnd() < 0.16) { g.stroke(); crack(x, y, ang + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.7), len * 0.45, w * 0.6, depth + 1); g.beginPath(); g.moveTo(x, y); }
    }
    g.lineWidth = w; g.stroke();
  };
  for (let pass = 0; pass < 2; pass++) {
    s = seed;
    g.strokeStyle = pass === 0 ? "rgba(255,255,255,0.22)" : "#fff";
    g.filter = pass === 0 ? "blur(5px)" : "none";
    for (let i = 0; i < count; i++) {
      const w = 2.2 + rnd() * 3.2;
      crack(rnd() * size, rnd() * size, rnd() * 6.283, 140 + rnd() * 380, pass === 0 ? w * 3 : w, 0);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- IK ----------
const _d = new THREE.Vector3(), _h = new THREE.Vector3();
function ik2(a, target, l1, l2, hint, outJoint, outEnd) {
  _d.subVectors(target, a);
  let dist = _d.length();
  if (dist < 1e-5) { _d.set(0, -1, 0); dist = 1e-5; }
  _d.multiplyScalar(1 / dist);
  const reach = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.004);
  const cosA = (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach);
  const along = l1 * cosA, up = l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _h.copy(hint).addScaledVector(_d, -hint.dot(_d));
  if (_h.lengthSq() < 1e-6) _h.set(_d.y, -_d.x, 0.3).addScaledVector(_d, -_h.dot(_d));
  _h.normalize();
  outJoint.copy(a).addScaledVector(_d, along).addScaledVector(_h, up);
  outEnd.copy(a).addScaledVector(_d, reach);
}

const qEuler = (yaw, pitch, roll, q = new THREE.Quaternion()) => q.setFromEuler(new THREE.Euler(pitch * D2R, yaw * D2R, -roll * D2R, "YXZ"));

function newSkel() {
  const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
  return { pelvis: v(), pelvisQ: q(), bellyQ: q(), waist: v(), chestQ: q(), neck: v(), head: v(), headQ: q(),
    hipL: v(), hipR: v(), kneeL: v(), kneeR: v(), ankL: v(), ankR: v(), footQL: q(), footQR: q(),
    shL: v(), shR: v(), elL: v(), elR: v(), wrL: v(), wrR: v(), handDirL: v(), handDirR: v(),
    palmL: v(), palmR: v(), palmWL: 0, palmWR: 0 };
}

const t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), t3 = new THREE.Vector3(), tq = new THREE.Quaternion();
const qI = new THREE.Quaternion();

// Solve a pose into joint positions, in the character's own space (root not applied).
export function solve(p, sk = newSkel()) {
  // feet first: ankles from ball targets
  const foot = (f, s, ank, fq) => {
    const yaw = s * f[3], pitch = f[4];
    fq.setFromEuler(new THREE.Euler(Math.max(pitch, 0) * D2R, yaw * D2R, 0, "YXZ"));
    t1.set(0, DIM.ankle, -DIM.ballToAnkle).applyQuaternion(fq);
    ank.set(s * f[0], f[2], f[1]).add(t1);
    if (pitch < 0) { // toe up: pivot on the heel instead
      fq.setFromEuler(new THREE.Euler(pitch * D2R, yaw * D2R, 0, "YXZ"));
    }
  };
  foot(p.lf, 1, sk.ankL, sk.footQL);
  foot(p.rf, -1, sk.ankR, sk.footQR);

  qEuler(p.hipRot[0], p.hipRot[1], p.hipRot[2], sk.pelvisQ);
  sk.pelvis.set(p.hip[0], DIM.standHip + DIM.hipDrop + p.hip[1], p.hip[2]);
  // lower the pelvis if a leg cannot reach its foot
  const maxLeg = DIM.thigh + DIM.shin - 0.006;
  for (let it = 0; it < 3; it++) {
    let drop = 0;
    for (const s of [1, -1]) {
      t1.set(s * DIM.hipW, -DIM.hipDrop, 0).applyQuaternion(sk.pelvisQ).add(sk.pelvis);
      const ank = s > 0 ? sk.ankL : sk.ankR;
      const dx = t1.x - ank.x, dz = t1.z - ank.z, dy = t1.y - ank.y;
      const h2 = dx * dx + dz * dz;
      if (h2 + dy * dy > maxLeg * maxLeg && h2 < maxLeg * maxLeg) drop = Math.max(drop, dy - Math.sqrt(maxLeg * maxLeg - h2));
    }
    if (drop <= 1e-5) break;
    sk.pelvis.y -= drop;
  }
  sk.hipL.set(DIM.hipW, -DIM.hipDrop, 0).applyQuaternion(sk.pelvisQ).add(sk.pelvis);
  sk.hipR.set(-DIM.hipW, -DIM.hipDrop, 0).applyQuaternion(sk.pelvisQ).add(sk.pelvis);
  const leg = (s, hip, f, k, knee, ank) => {
    const yaw = (s * f[3]) * D2R * 0.7 + p.hipRot[0] * D2R * 0.3;
    t2.set(Math.sin(yaw) * k[1] + s * Math.cos(yaw) * k[0], 0.05, Math.cos(yaw) * k[1] - s * Math.sin(yaw) * k[0]);
    t3.copy(ank);
    ik2(hip, t3, DIM.thigh, DIM.shin, t2, knee, ank);
  };
  leg(1, sk.hipL, p.lf, p.lk, sk.kneeL, sk.ankL);
  leg(-1, sk.hipR, p.rf, p.rk, sk.kneeR, sk.ankR);

  // spine: the belly takes half of the chest rotation
  qEuler(p.chest[0], p.chest[1], p.chest[2], tq);
  sk.chestQ.copy(sk.pelvisQ).multiply(tq);
  sk.bellyQ.copy(sk.pelvisQ).slerp(sk.chestQ, 0.5);
  sk.waist.set(0, DIM.waist, 0).applyQuaternion(sk.bellyQ).add(sk.pelvis);
  sk.neck.set(0, DIM.chestLen, 0).applyQuaternion(sk.chestQ).add(sk.waist);
  qEuler(p.head[0], p.head[1], p.head[2], tq);
  sk.headQ.copy(sk.chestQ).multiply(tq);
  tq.copy(sk.chestQ).slerp(sk.headQ, 0.5);
  sk.head.set(0, DIM.neck, 0).applyQuaternion(tq).add(sk.neck);
  t1.set(0, DIM.headUp, 0.012).applyQuaternion(sk.headQ);
  sk.head.add(t1);

  const arm = (s, h, e, hp, shrug, sh, el, wr, hd) => {
    sh.set(s * DIM.shW, DIM.shH + shrug, 0).applyQuaternion(sk.chestQ).add(sk.waist);
    t1.set(s * h[0], h[1], h[2]).applyQuaternion(sk.chestQ).add(sh);
    t2.set(s * e[0], e[1], e[2]).applyQuaternion(sk.chestQ);
    ik2(sh, t1, DIM.upper, DIM.fore, t2, el, wr);
    hd.subVectors(wr, el).normalize();
    if (hp) {
      t3.set(s * hp[0], hp[1], hp[2]).normalize().applyQuaternion(sk.chestQ);
      const w = hp[3] ?? 1;
      hd.lerp(t3, w).normalize();
    }
  };
  arm(1, p.lh, p.le, p.lp, p.sh[0], sk.shL, sk.elL, sk.wrL, sk.handDirL);
  arm(-1, p.rh, p.re, p.rp, p.sh[1], sk.shR, sk.elR, sk.wrR, sk.handDirR);
  sk.palmWL = p.lpn ? (p.lpn[3] ?? 1) : 0; sk.palmWR = p.rpn ? (p.rpn[3] ?? 1) : 0;
  if (p.lpn) sk.palmL.set(p.lpn[0], p.lpn[1], p.lpn[2]).normalize().applyQuaternion(sk.chestQ);
  if (p.rpn) sk.palmR.set(-p.rpn[0], p.rpn[1], p.rpn[2]).normalize().applyQuaternion(sk.chestQ);
  return sk;
}

// ---------- the visible body ----------
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
function orient(mesh, a, b, ref) {      // put the mesh at a with its +y towards b; ref fixes the twist (+z side)
  _y.subVectors(b, a).normalize();
  _x.crossVectors(_y, ref);
  if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0);
  _x.normalize();
  _z.crossVectors(_x, _y);
  _m.makeBasis(_x, _y, _z);
  mesh.quaternion.setFromRotationMatrix(_m);
  mesh.position.copy(a);
}
function orientDir(mesh, a, dir, ref) { t1.copy(a).add(dir); orient(mesh, a, t1, ref); }

export function makeMaterials(kind, crackTex) {
  if (kind === "hero") {
    const body = new THREE.MeshPhysicalMaterial({ color: "#08080a", roughness: 0.62, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.3,
      emissive: new THREE.Color("#ffab3d"), emissiveMap: crackTex, emissiveIntensity: 2.0, envMapIntensity: 0.3 });
    const accent = new THREE.MeshStandardMaterial({ color: "#ffbd55", roughness: 0.34, metalness: 1.0, emissive: "#5a3300", emissiveIntensity: 1.0, envMapIntensity: 0.9 });
    const eye = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd27a").multiplyScalar(4) });
    return { body, accent, eye };
  }
  if (kind === "twin") {
    const body = new THREE.MeshPhysicalMaterial({ color: "#a9bcc6", roughness: 0.42, metalness: 0.9, clearcoat: 0.3, clearcoatRoughness: 0.3,
      emissive: new THREE.Color("#35d6ff"), emissiveMap: crackTex, emissiveIntensity: 0.0, envMapIntensity: 0.55 });
    const accent = new THREE.MeshStandardMaterial({ color: "#e9fbff", roughness: 0.35, metalness: 0.1, emissive: "#0a5a70", emissiveIntensity: 1.0, envMapIntensity: 0.6 });
    const eye = new THREE.MeshBasicMaterial({ color: new THREE.Color("#6fe6ff").multiplyScalar(4) });
    return { body, accent, eye };
  }
  // flat silhouette
  const flat = new THREE.MeshBasicMaterial({ color: kind.color ?? 0x000000 });
  return { body: flat, accent: flat, eye: flat };
}

export class Rig {
  constructor(mats, { shadows = true, seed = 1 } = {}) {
    this.mats = mats;
    this.group = new THREE.Group();     // root transform (stage position, facing, scale)
    this.sk = newSkel();
    const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadows; m.receiveShadow = false; this.group.add(m); return m; };
    let s = seed * 7919;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const uv = (g, su = 0.5, sv = 0.5) => shiftUV(g, rnd(), rnd(), su, sv);
    const B = mats.body, A = mats.accent;
    this.pelvis = mk(uv(new THREE.SphereGeometry(1, 28, 20)), B); this.pelvis.scale.set(0.175, 0.13, 0.14);
    this.belly = mk(uv(taperCapsule(0.125, 0.12, 0.1, 24)), B); this.belly.scale.set(1, 1, 0.85);
    // a boxy hoodie torso with the hood down behind the neck
    this.chest = mk(uv(latheProfile([[0.02, -0.07], [0.135, -0.05], [0.146, 0.04], [0.16, 0.16], [0.178, 0.245], [0.168, 0.305], [0.1, 0.345], [0.058, 0.37], [0.05, 0.395]], 32), 0.8, 0.8), B);
    this.chest.scale.set(1.14, 1, 0.74);
    const hood = new THREE.Mesh(uv(new THREE.SphereGeometry(1, 24, 16)), B);
    hood.scale.set(0.135, 0.085, 0.12); hood.position.set(0, 0.352, -0.075); hood.rotation.x = -0.35; hood.castShadow = shadows;
    this.chest.add(hood);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 10, 28), A);
    collar.rotation.x = Math.PI / 2 - 0.25; collar.position.set(0, 0.372, 0.004); collar.scale.set(1.1, 1, 1);
    this.chest.add(collar);
    this.neck = mk(uv(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 16)), B);
    this.head = mk(uv(latheProfile([[0.001, -0.135], [0.05, -0.128], [0.088, -0.08], [0.108, 0.0], [0.103, 0.07], [0.07, 0.122], [0.001, 0.14]], 32), 0.6, 0.6), B);
    this.head.scale.set(1.1, 1.12, 1.2);
    const eyeGeo = new THREE.SphereGeometry(1, 16, 10);
    for (const sgn of [1, -1]) {
      const e = new THREE.Mesh(eyeGeo, mats.eye);
      e.scale.set(0.03, 0.0085, 0.012);
      e.position.set(sgn * 0.043, 0.014, 0.104);
      e.rotation.set(0, sgn * 0.38, sgn * 0.22);
      this.head.add(e);
    }
    const limb = (r0, r1, len, mat) => mk(uv(taperCapsule(r0, r1, len)), mat);
    this.thighL = limb(0.108, 0.09, DIM.thigh, B); this.thighR = limb(0.108, 0.09, DIM.thigh, B);
    this.shinL = limb(0.088, 0.09, DIM.shin - 0.04, B); this.shinR = limb(0.088, 0.09, DIM.shin - 0.04, B);
    this.upperL = limb(0.07, 0.06, DIM.upper, B); this.upperR = limb(0.07, 0.06, DIM.upper, B);
    this.foreL = limb(0.058, 0.054, DIM.fore - 0.03, B); this.foreR = limb(0.058, 0.054, DIM.fore - 0.03, B);
    const ball = (r, mat) => mk(uv(new THREE.SphereGeometry(r, 20, 14)), mat);
    this.kneeL = ball(0.09, B); this.kneeR = ball(0.09, B);
    this.elbL = ball(0.06, B); this.elbR = ball(0.06, B);
    this.shoL = ball(0.078, B); this.shoR = ball(0.078, B);
    const handGeo = latheProfile([[0.001, -0.02], [0.04, -0.005], [0.054, 0.05], [0.06, 0.11], [0.048, 0.168], [0.001, 0.195]], 20);
    this.handL = mk(handGeo, A); this.handR = mk(handGeo, A);
    this.handL.scale.set(1, 1, 0.5); this.handR.scale.set(1, 1, 0.5);
    const cuffGeo = new THREE.TorusGeometry(0.05, 0.015, 10, 24);
    for (const fa of [this.foreL, this.foreR]) {
      const c = new THREE.Mesh(cuffGeo, A); c.rotation.x = Math.PI / 2; c.position.set(0, DIM.fore - 0.03, 0); c.castShadow = shadows; fa.add(c);
    }
    // sneakers: upper + sole, origin at the ankle
    const shoe = () => {
      const g = new THREE.Group();
      const up = new THREE.Mesh(uv(new THREE.CapsuleGeometry(0.074, 0.165, 8, 20)), B);
      up.rotation.x = Math.PI / 2; up.scale.set(1, 1, 0.8); up.position.set(0, -DIM.ankle + 0.066, 0.06);
      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.17, 8, 20), A);
      sole.rotation.x = Math.PI / 2; sole.scale.set(1, 1, 0.3); sole.position.set(0, -DIM.ankle + 0.024, 0.06);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.016, 10, 24), A);
      cuff.rotation.x = Math.PI / 2; cuff.position.set(0, 0.035, 0);
      for (const m of [up, sole, cuff]) { m.castShadow = shadows; g.add(m); }
      this.group.add(g);
      return g;
    };
    this.footL = shoe(); this.footR = shoe();
    this.pose = P();
  }

  setLayer(layer) { this.group.traverse((o) => o.layers.set(layer)); return this; }

  apply(p) {
    this.pose = p;
    const sk = solve(p, this.sk);
    const g = this.group;
    g.position.set(p.root[0], 0, p.root[1]);
    g.rotation.set(0, p.root[2] * D2R, 0);
    const fwd = t2.set(0, 0, 1);
    this.pelvis.position.copy(sk.pelvis); this.pelvis.quaternion.copy(sk.pelvisQ);
    this.belly.position.copy(sk.pelvis); this.belly.quaternion.copy(sk.bellyQ);
    this.chest.position.copy(sk.waist); this.chest.quaternion.copy(sk.chestQ);
    const cz = _h.set(0, 0, 1).applyQuaternion(sk.chestQ).clone();
    orient(this.neck, sk.neck.clone().lerp(sk.head, -0.1), sk.head, cz);
    this.neck.position.lerpVectors(sk.neck, sk.head, 0.3);
    this.head.position.copy(sk.head); this.head.quaternion.copy(sk.headQ);
    const pz = new THREE.Vector3(0, 0, 1).applyQuaternion(sk.pelvisQ);
    orient(this.thighL, sk.hipL, sk.kneeL, pz); orient(this.thighR, sk.hipR, sk.kneeR, pz);
    orient(this.shinL, sk.kneeL, sk.ankL, pz); orient(this.shinR, sk.kneeR, sk.ankR, pz);
    this.kneeL.position.copy(sk.kneeL); this.kneeR.position.copy(sk.kneeR);
    orient(this.upperL, sk.shL, sk.elL, cz); orient(this.upperR, sk.shR, sk.elR, cz);
    orient(this.foreL, sk.elL, sk.wrL, cz); orient(this.foreR, sk.elR, sk.wrR, cz);
    this.elbL.position.copy(sk.elL); this.elbR.position.copy(sk.elR);
    this.shoL.position.copy(sk.shL); this.shoR.position.copy(sk.shR);
    // hands: the flat side faces sideways (palms in), turning to face forward when the arm points out to the side
    const cx = new THREE.Vector3(1, 0, 0).applyQuaternion(sk.chestQ);
    for (const [hand, wr, dir, pn, pw] of [[this.handL, sk.wrL, sk.handDirL, sk.palmL, sk.palmWL], [this.handR, sk.wrR, sk.handDirR, sk.palmR, sk.palmWR]]) {
      const a = Math.abs(dir.dot(cx));
      const w = Math.min(Math.max((a - 0.45) / 0.45, 0), 1);
      const ref = t3.copy(cx).multiplyScalar(1 - w).addScaledVector(cz, w).normalize().clone();
      if (pw > 0) ref.lerp(pn, pw).normalize();
      orientDir(hand, wr, dir, ref);
    }
    this.footL.position.copy(sk.ankL); this.footL.quaternion.copy(sk.footQL);
    this.footR.position.copy(sk.ankR); this.footR.quaternion.copy(sk.footQR);
    return this;
  }
}
