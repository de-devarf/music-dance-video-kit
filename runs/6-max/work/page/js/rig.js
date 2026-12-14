// Skeleton solver: pose (authoring values) -> bone transforms.
// Dancer space: +y up, +z forward (the way the dancer faces), +x the dancer's LEFT.
// Limb bones hang along local -y; a ring at distance s along a limb sits at local y = -s.
import * as THREE from 'three';
import { DEG, clamp, lerp } from './util.js';

export const DIM = {
  hipY: 1.035, hipW: 0.10, hipDrop: 0.06,
  thigh: 0.47, shin: 0.45, ankleH: 0.085, ball: 0.125, toe: 0.10, heel: 0.085,
  sp0: 0.09, sp1: 0.14, sp2: 0.14,
  shW: 0.205, shY: 0.115, neckY: 0.178,
  upper: 0.30, fore: 0.27, hand: 0.19, knuckle: 0.095,
};

export const B = {
  pelvis: 0, spine1: 1, spine2: 2, chest: 3, neck: 4, head: 5,
  rUpper: 6, rElbow: 7, rFore: 8, rHand: 9, rFingers: 10, rIndex: 11, rThumb: 12,
  lUpper: 13, lElbow: 14, lFore: 15, lHand: 16, lFingers: 17, lIndex: 18, lThumb: 19,
  rThigh: 20, rKnee: 21, rShin: 22, rFoot: 23, rToe: 24,
  lThigh: 25, lKnee: 26, lShin: 27, lFoot: 28, lToe: 29,
};
export const NBONES = 30;

// The neutral pose every authored pose starts from.
export const BASE = {
  x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0,
  cyaw: 0, cpitch: 0, croll: 0, csx: 0, csz: 0,
  hyaw: 0, hpitch: 0, hroll: 0, look: 0,
  ru: [-0.20, -0.97, 0.06], rf: [-0.10, -0.93, 0.34],
  lu: [0.20, -0.97, 0.06], lf: [0.10, -0.93, 0.34],
  rshr: 0, lshr: 0,
  rcurl: 0.35, lcurl: 0.35, rpoint: 0, lpoint: 0,
  rpalm: [1, 0, 0], lpalm: [-1, 0, 0], rpw: 0, lpw: 0,
  rfing: [0, -1, 0], lfing: [0, -1, 0], rfw: 0, lfw: 0,
  rfoot: [-0.125, 0, 0], lfoot: [0.125, 0, 0], ryaw: -10, lyaw: 10,
  rheel: 0, lheel: 0, rtoe: 0, ltoe: 0, rknee: 6, lknee: 6, fr: 0,
  rikw: 0, likw: 0, rik: [0, 0, 0], lik: [0, 0, 0],
  groove: 1,
};
const VEC_DIR = ['ru', 'rf', 'lu', 'lf', 'rpalm', 'lpalm', 'rfing', 'lfing'];
const VEC_POS = ['rfoot', 'lfoot', 'rik', 'lik'];

const _e = new THREE.Euler();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _m = new THREE.Matrix4();
const DOWN = new THREE.Vector3(0, -1, 0);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const A = (a) => new THREE.Vector3(a[0], a[1], a[2]);

function ypr(yaw, pitch, roll, out) {
  _e.set(pitch * DEG, yaw * DEG, roll * DEG, 'YXZ');
  return out.setFromEuler(_e);
}
function arcFromDown(dirLocal, out) { return out.setFromUnitVectors(DOWN, dirLocal); }

function slerpDir(a, b, u) {
  // spherical interpolation of two unit vectors given as arrays; returns array
  const d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1);
  if (d > 0.9995) {
    const r = [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    const l = Math.hypot(r[0], r[1], r[2]) || 1;
    return [r[0] / l, r[1] / l, r[2] / l];
  }
  const th = Math.acos(d), s = Math.sin(th);
  const wa = Math.sin((1 - u) * th) / s, wb = Math.sin(u * th) / s;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}
export function normArr(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

// Blend two complete poses. `arc` adds a step arc to feet that travel.
export function blendPose(a, b, u, opts = {}) {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const o = {};
  for (const k in a) {
    const va = a[k], vb = b[k];
    if (typeof va === 'number') o[k] = lerp(va, vb, u);
    else if (VEC_DIR.includes(k)) o[k] = slerpDir(va, vb, u);
    else if (Array.isArray(va)) o[k] = [lerp(va[0], vb[0], u), lerp(va[1], vb[1], u), lerp(va[2], vb[2], u)];
    else o[k] = u < 0.5 ? va : vb;
  }
  if (opts.arc !== 0) {
    const hump = Math.sin(Math.PI * u);
    for (const f of ['rfoot', 'lfoot']) {
      const d = Math.hypot(a[f][0] - b[f][0], a[f][2] - b[f][2]);
      if (d > 0.04) o[f][1] += Math.min(0.14, d * 0.32 * (opts.arc ?? 1)) * hump;
    }
  }
  return o;
}

export function completePose(p) {
  const o = { ...BASE, ...p };
  for (const k of VEC_DIR) o[k] = normArr(o[k]);
  return o;
}

// Mirror a pose left <-> right.
export function flipPose(p) {
  const o = { ...p };
  const sw = (a, b) => { o[a] = p[b]; o[b] = p[a]; };
  const fx = (v) => [-v[0], v[1], v[2]];
  for (const [a, b] of [['ru', 'lu'], ['rf', 'lf'], ['rpalm', 'lpalm'], ['rfing', 'lfing'], ['rfoot', 'lfoot'], ['rik', 'lik']]) {
    o[a] = fx(p[b]); o[b] = fx(p[a]);
  }
  for (const [a, b] of [['rshr', 'lshr'], ['rcurl', 'lcurl'], ['rpoint', 'lpoint'], ['rpw', 'lpw'], ['rfw', 'lfw'],
    ['rheel', 'lheel'], ['rtoe', 'ltoe'], ['rknee', 'lknee'], ['rikw', 'likw']]) sw(a, b);
  o.ryaw = -p.lyaw; o.lyaw = -p.ryaw;
  for (const k of ['x', 'yaw', 'roll', 'cyaw', 'croll', 'csx', 'hyaw', 'hroll']) o[k] = -p[k];
  return o;
}

// Two-bone IK: returns the middle joint.
function ik2(S, T, L1, L2, pole, outMid, outEnd) {
  const d = _v1.subVectors(T, S);
  let dist = d.length();
  const maxd = (L1 + L2) * 0.9995, mind = Math.abs(L1 - L2) + 0.01;
  const dir = dist > 1e-6 ? d.multiplyScalar(1 / dist) : d.set(0, -1, 0);
  dist = clamp(dist, mind, maxd);
  const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const pp = _v2.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (pp.lengthSq() < 1e-8) pp.set(dir.y, -dir.x, 0.3).addScaledVector(dir, -(dir.y * dir.x - dir.x * dir.y + 0.3 * dir.z));
  pp.normalize();
  outMid.copy(S).addScaledVector(dir, a).addScaledVector(pp, h);
  outEnd.copy(S).addScaledVector(dir, dist);
}
const _v1 = V(), _v2 = V(), _v3 = V(), _v4 = V();

// Authoring helper: hand target in chest space -> upper/fore directions (chest space).
// target is where the palm centre should be; pole says which way the elbow points.
export function armTo(side, target, pole = [side === 'r' ? -0.5 : 0.5, -0.8, -0.2], fing = null) {
  const sx = side === 'r' ? -1 : 1;
  const S = V(sx * DIM.shW, DIM.shY, 0), T = A(target), E = V(), W = V();
  let wrist = T.clone();
  let f = fing ? A(normArr(fing)) : null;
  for (let it = 0; it < 3; it++) {
    if (f) wrist.copy(T).addScaledVector(f, -0.09);
    ik2(S, wrist, DIM.upper, DIM.fore, A(pole), E, W);
    if (!fing) f = W.clone().sub(E).normalize();
  }
  const u = E.clone().sub(S).normalize(), ff = W.clone().sub(E).normalize();
  return { u: [u.x, u.y, u.z], f: [ff.x, ff.y, ff.z] };
}

export function makeSkel() {
  const bones = [];
  for (let i = 0; i < NBONES; i++) bones.push({ p: V(), q: new THREE.Quaternion(), s: 1 });
  return {
    bones,
    pts: { pelvis: V(), chest: V(), head: V(), neck: V(), handR: V(), handL: V(), footR: V(), footL: V(), eyeMid: V(), fwd: V() },
  };
}

function footAnkle(fp, yawDeg, heelDeg, outAnkle, outQ, toePitchDeg) {
  // fp: ground point under the ankle when the foot is flat ([x, height, z]).
  const qy = _q1.setFromAxisAngle(V(0, 1, 0), yawDeg * DEG);
  const heel = heelDeg * DEG;
  const ball = _v3.set(0, 0, DIM.ball).applyQuaternion(qy).add(V(fp[0], fp[1], fp[2]));
  const rel = _v4.set(0, DIM.ankleH, -DIM.ball).applyAxisAngle(V(1, 0, 0), heel).applyQuaternion(qy);
  outAnkle.copy(ball).add(rel);
  outQ.copy(qy).multiply(_q2.setFromAxisAngle(V(1, 0, 0), heel + toePitchDeg * DEG));
  return ball.clone();
}

export function solve(pose, ctx, sk) {
  const b = sk.bones;
  const qP = ypr(pose.yaw, pose.pitch, pose.roll, new THREE.Quaternion());
  const P = V(pose.x, DIM.hipY + pose.y, pose.z);
  const yawQ = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), pose.yaw * DEG);

  // ---- feet
  const feet = {};
  for (const s of ['r', 'l']) {
    const fp0 = pose[s + 'foot'];
    let fp = fp0, fyaw = pose[s + 'yaw'];
    if (pose.fr > 0.001) {
      const rel = V(fp0[0], 0, fp0[2]).applyQuaternion(yawQ);
      const rp = [pose.x + rel.x, fp0[1], pose.z + rel.z];
      fp = [lerp(fp0[0], rp[0], pose.fr), fp0[1], lerp(fp0[2], rp[2], pose.fr)];
      fyaw += pose.yaw * pose.fr;
    }
    const ankle = V(), q = new THREE.Quaternion();
    const air = clamp(fp[1] / 0.06);
    const ball = footAnkle(fp, fyaw, pose[s + 'heel'], ankle, q, pose[s + 'toe'] * air);
    feet[s] = { fp, fyaw, ankle, q, ball, planted: fp[1] < 0.02 };
  }

  // ---- hips, with the pelvis lowered if a planted leg cannot reach
  const hipOff = { r: V(-DIM.hipW, -DIM.hipDrop, 0).applyQuaternion(qP), l: V(DIM.hipW, -DIM.hipDrop, 0).applyQuaternion(qP) };
  const Lmax = (DIM.thigh + DIM.shin) * 0.998;
  let drop = 0;
  for (const s of ['r', 'l']) {
    if (!feet[s].planted) continue;
    const H = _v1.copy(P).add(hipOff[s]);
    const dx = H.x - feet[s].ankle.x, dz = H.z - feet[s].ankle.z, dy = H.y - feet[s].ankle.y;
    const hor2 = dx * dx + dz * dz;
    if (hor2 < Lmax * Lmax) {
      const need = dy - Math.sqrt(Lmax * Lmax - hor2);
      if (need > drop) drop = need;
    }
  }
  P.y -= drop;

  b[B.pelvis].p.copy(P); b[B.pelvis].q.copy(qP);

  // ---- legs
  for (const s of ['r', 'l']) {
    const H = P.clone().add(hipOff[s]);
    const f = feet[s];
    const sx = s === 'r' ? -1 : 1;
    const footFwd = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), (f.fyaw + sx * pose[s + 'knee']) * DEG);
    const pelFwd = V(0, 0, 1).applyQuaternion(qP);
    const pole = footFwd.multiplyScalar(0.65).addScaledVector(pelFwd, 0.35).add(V(0, 0.15, 0));
    const K = V(), Aend = V();
    ik2(H, f.ankle, DIM.thigh, DIM.shin, pole, K, Aend);
    const dT = K.clone().sub(H).normalize(), dS = Aend.clone().sub(K).normalize();
    const qT = qP.clone().multiply(arcFromDown(dT.clone().applyQuaternion(_q3.copy(qP).invert()), new THREE.Quaternion()));
    const qS = qT.clone().multiply(arcFromDown(dS.clone().applyQuaternion(_q3.copy(qT).invert()), new THREE.Quaternion()));
    const i0 = s === 'r' ? B.rThigh : B.lThigh;
    b[i0].p.copy(H); b[i0].q.copy(qT);
    b[i0 + 1].p.copy(K); b[i0 + 1].q.copy(qT).slerp(qS, 0.5);
    b[i0 + 1].s = Math.min(1.18, 1 / Math.max(0.5, Math.sqrt(0.5 + 0.5 * clamp(dT.dot(dS), -1, 1))));
    b[i0 + 2].p.copy(K); b[i0 + 2].q.copy(qS);
    // foot: the ankle the IK actually reached (the leg may be at full stretch)
    const ank = Aend;
    b[i0 + 3].p.copy(ank); b[i0 + 3].q.copy(f.q);
    const air = clamp(f.fp[1] / 0.06);
    const toeQ = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), f.fyaw * DEG)
      .multiply(_q2.setFromAxisAngle(V(1, 0, 0), (pose[s + 'toe'] * air + pose[s + 'heel'] * air) * DEG));
    b[i0 + 4].p.copy(V(0, -DIM.ankleH, DIM.ball).applyQuaternion(f.q).add(ank)); b[i0 + 4].q.copy(toeQ);
    sk.pts[s === 'r' ? 'footR' : 'footL'].copy(ank);
  }

  // ---- spine
  const qC = qP.clone().multiply(ypr(pose.cyaw, pose.cpitch, pose.croll, new THREE.Quaternion()));
  const qS1 = qP.clone().slerp(qC, 0.3), qS2 = qP.clone().slerp(qC, 0.7);
  const shift = V(pose.csx, 0, pose.csz).applyQuaternion(qP);
  const J1 = P.clone().add(V(0, DIM.sp0, 0).applyQuaternion(qP));
  const J2 = J1.clone().add(V(0, DIM.sp1, 0).applyQuaternion(qS1)).addScaledVector(shift, 0.4);
  const C = J2.clone().add(V(0, DIM.sp2, 0).applyQuaternion(qS2)).addScaledVector(shift, 0.6);
  b[B.spine1].p.copy(J1).add(V(0, DIM.sp1 * 0.5, 0).applyQuaternion(qS1)).addScaledVector(shift, 0.2); b[B.spine1].q.copy(qS1);
  b[B.spine2].p.copy(J2).add(V(0, DIM.sp2 * 0.5, 0).applyQuaternion(qS2)).addScaledVector(shift, 0.3); b[B.spine2].q.copy(qS2);
  b[B.chest].p.copy(C); b[B.chest].q.copy(qC);

  // ---- head
  const Nb = C.clone().add(V(0, DIM.neckY, -0.005).applyQuaternion(qC));
  const qH = qC.clone().multiply(ypr(pose.hyaw, pose.hpitch, pose.hroll, new THREE.Quaternion()));
  if (pose.look > 0.001 && ctx && ctx.lookTarget) {
    const from = Nb.clone().add(V(0, 0.15, 0));
    const dir = ctx.lookTarget.clone().sub(from).normalize();
    const cf = V(0, 0, 1).applyQuaternion(qC);
    // limit how far the neck turns
    const ang = Math.acos(clamp(cf.dot(dir), -1, 1));
    const maxA = 75 * DEG;
    if (ang > maxA) dir.copy(cf).lerp(dir, maxA / ang).normalize();
    _m.lookAt(V(0, 0, 0), dir.clone().negate(), V(0, 1, 0));
    const qL = new THREE.Quaternion().setFromRotationMatrix(_m);
    qH.slerp(qL, pose.look);
  }
  const qN = qC.clone().slerp(qH, 0.5);
  b[B.neck].p.copy(Nb).add(V(0, 0.035, 0).applyQuaternion(qN)); b[B.neck].q.copy(qN);
  const Hc = Nb.clone().add(V(0, 0.07, 0).applyQuaternion(qN)).add(V(0, 0.082, 0.012).applyQuaternion(qH));
  b[B.head].p.copy(Hc); b[B.head].q.copy(qH);

  // ---- arms
  for (const s of ['r', 'l']) {
    const sx = s === 'r' ? -1 : 1;
    let u = A(pose[s + 'u']).applyQuaternion(qC), f = A(pose[s + 'f']).applyQuaternion(qC);
    const ul = pose[s + 'u'];
    const Sh = C.clone().add(V(sx * (DIM.shW - 0.03 * Math.max(0, ul[1])), DIM.shY + pose[s + 'shr'] + 0.05 * Math.max(0, ul[1]),
      0.03 * Math.max(0, ul[2])).applyQuaternion(qC));
    const ikw = pose[s + 'ikw'];
    if (ikw > 0.001) {
      const T = A(pose[s + 'ik']);
      const E2 = V(), W2 = V();
      const pole = V(sx * 0.6, -0.7, -0.4).applyQuaternion(qC);
      ik2(Sh, T, DIM.upper, DIM.fore, pole, E2, W2);
      const u2 = E2.clone().sub(Sh).normalize(), f2 = W2.clone().sub(E2).normalize();
      u.lerp(u2, ikw).normalize(); f.lerp(f2, ikw).normalize();
    }
    const qRest = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), sx * 90 * DEG);
    const Br = qC.clone().multiply(qRest);
    const qU = Br.clone().multiply(arcFromDown(u.clone().applyQuaternion(_q3.copy(Br).invert()), new THREE.Quaternion()));
    const qF = qU.clone().multiply(arcFromDown(f.clone().applyQuaternion(_q3.copy(qU).invert()), new THREE.Quaternion()));
    const E = Sh.clone().addScaledVector(u, DIM.upper), W = E.clone().addScaledVector(f, DIM.fore);
    const i0 = s === 'r' ? B.rUpper : B.lUpper;
    b[i0].p.copy(Sh); b[i0].q.copy(qU);
    b[i0 + 1].p.copy(E); b[i0 + 1].q.copy(qU).slerp(qF, 0.5);
    b[i0 + 1].s = Math.min(1.2, 1 / Math.max(0.5, Math.sqrt(0.5 + 0.5 * clamp(u.dot(f), -1, 1))));
    b[i0 + 2].p.copy(E); b[i0 + 2].q.copy(qF);
    // hand
    const qHand = qF.clone();
    const pw = pose[s + 'pw'], fw = pose[s + 'fw'];
    if (pw > 0.001 || fw > 0.001) {
      const fing = fw > 0.001 ? f.clone().lerp(A(pose[s + 'fing']).applyQuaternion(qC), fw).normalize() : f.clone();
      const defPalm = V(-sx, 0, 0).applyQuaternion(qF);
      const palm = pw > 0.001 ? defPalm.lerp(A(pose[s + 'palm']).applyQuaternion(qC), pw) : defPalm;
      palm.addScaledVector(fing, -palm.dot(fing));
      if (palm.lengthSq() < 1e-6) palm.copy(V(-sx, 0, 0).applyQuaternion(qF)).addScaledVector(fing, -V(-sx, 0, 0).applyQuaternion(qF).dot(fing));
      palm.normalize();
      const yA = fing.clone().negate();
      const xA = palm.clone().multiplyScalar(-sx);
      const zA = xA.clone().cross(yA);
      _m.makeBasis(xA, yA, zA);
      qHand.setFromRotationMatrix(_m);
    }
    b[i0 + 3].p.copy(W); b[i0 + 3].q.copy(qHand);
    const curl = pose[s + 'curl'], point = pose[s + 'point'];
    const kn = V(0, -DIM.knuckle, 0).applyQuaternion(qHand).add(W);
    const curlQ = (c) => qHand.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -sx * c * 150 * DEG));
    b[i0 + 4].p.copy(kn); b[i0 + 4].q.copy(curlQ(curl));
    b[i0 + 5].p.copy(kn); b[i0 + 5].q.copy(curlQ(curl * (1 - point)));
    b[i0 + 6].p.copy(W); b[i0 + 6].q.copy(qHand);
    sk.pts[s === 'r' ? 'handR' : 'handL'].copy(V(0, -0.09, 0).applyQuaternion(qHand).add(W));
  }

  sk.pts.pelvis.copy(P); sk.pts.chest.copy(C); sk.pts.head.copy(Hc); sk.pts.neck.copy(Nb);
  sk.pts.eyeMid.copy(V(0, 0.012, 0.09).applyQuaternion(qH).add(Hc));
  sk.pts.fwd.set(0, 0, 1).applyQuaternion(qH);
  return sk;
}
