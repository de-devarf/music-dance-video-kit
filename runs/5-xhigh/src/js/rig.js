// The dancer: a porcelain ball-jointed figure made of rigid parts. Torso and arms are posed by direction
// vectors and angles; legs are solved from foot targets so feet stay planted on the floor.
// Character space: +y up, +z forward (where the figure faces), +x is the figure's LEFT.
import * as THREE from "three";
import { clamp, lerp, slerpDir, v3 } from "./util.js";
import { makePorcelain, makeGold, makeEye, makeGhost } from "./materials.js";

export const DIM = {
  hipY: 1.02, hipX: 0.105, waist: 0.12, chest: 0.16, shoulderX: 0.215, shoulderY: 0.235, neckY: 0.33, headY: 0.07,
  upperArm: 0.31, foreArm: 0.28, thigh: 0.47, shin: 0.45, ankle: 0.085, ball: 0.15, heel: 0.06,
};

// ---- Pose ------------------------------------------------------------------------------------------------------
// Arms: [upper-arm direction xyz, forearm direction xyz] in chest space. Feet: [x, sole height, z, yaw, pitch].
export const REST = Object.freeze({
  root: [0, 0, 0], yaw: 0,
  hip: [0, 0, 0], hipRot: [0, 0, 0],            // pelvis offset and rotation [pitch, yaw, roll]
  spine: [0, 0, 0], head: [0, 0, 0],            // [pitch, yaw, roll]: + pitch leans forward, + yaw turns left
  lArm: [0.16, -0.98, 0.02, 0.1, -0.97, 0.2], rArm: [-0.16, -0.98, 0.02, -0.1, -0.97, 0.2],
  lFoot: [0.115, 0, 0, 0.18, 0], rFoot: [-0.115, 0, 0, -0.18, 0],
  lKnee: [0, 0], rKnee: [0, 0],                 // sideways / forward nudge of the knee direction
  lPalm: [0, 0, 0], rPalm: [0, 0, 0],           // wanted palm-facing direction in chest space; zero = natural
  lGrip: 0.35, rGrip: 0.35, lPoint: 0, rPoint: 0,
  scale: 1,
});

const VEC_KEYS = ["root", "hip", "hipRot", "spine", "head", "lFoot", "rFoot", "lKnee", "rKnee", "lPalm", "rPalm"];
const NUM_KEYS = ["yaw", "lGrip", "rGrip", "lPoint", "rPoint", "scale"];

export function makePose(...parts) {
  const p = {};
  for (const k of VEC_KEYS) p[k] = REST[k].slice();
  p.lArm = REST.lArm.slice(); p.rArm = REST.rArm.slice();
  for (const k of NUM_KEYS) p[k] = REST[k];
  for (const part of parts) {
    if (!part) continue;
    for (const k in part) {
      if (!(k in REST)) throw new Error("unknown pose key " + k);
      p[k] = Array.isArray(part[k]) ? part[k].slice() : part[k];
    }
  }
  normArm(p.lArm); normArm(p.rArm);
  return p;
}
function normArm(a) {
  const u = v3.norm([a[0], a[1], a[2]]), f = v3.norm([a[3], a[4], a[5]]);
  a[0] = u[0]; a[1] = u[1]; a[2] = u[2]; a[3] = f[0]; a[4] = f[1]; a[5] = f[2];
}

export function blendPose(a, b, u, out = {}) {
  for (const k of VEC_KEYS) {
    const x = a[k], y = b[k], o = out[k] || (out[k] = new Array(x.length));
    for (let i = 0; i < x.length; i++) o[i] = x[i] + (y[i] - x[i]) * u;
  }
  for (const k of NUM_KEYS) out[k] = a[k] + (b[k] - a[k]) * u;
  for (const k of ["lArm", "rArm"]) {
    const x = a[k], y = b[k];
    const up = slerpDir([x[0], x[1], x[2]], [y[0], y[1], y[2]], u);
    const fo = slerpDir([x[3], x[4], x[5]], [y[3], y[4], y[5]], u);
    out[k] = [up[0], up[1], up[2], fo[0], fo[1], fo[2]];
  }
  return out;
}

export function clonePose(p) { return blendPose(p, p, 0); }

// Left/right mirror of a pose (what the same move looks like led with the other side).
export function mirrorPose(p) {
  const fx = (v, idx) => { const o = v.slice(); for (const i of idx) o[i] = -o[i]; return o; };
  return {
    root: fx(p.root, [0]), yaw: -p.yaw, hip: fx(p.hip, [0]), hipRot: fx(p.hipRot, [1, 2]), spine: fx(p.spine, [1, 2]),
    head: fx(p.head, [1, 2]), lArm: fx(p.rArm, [0, 3]), rArm: fx(p.lArm, [0, 3]),
    lFoot: fx(p.rFoot, [0, 3]), rFoot: fx(p.lFoot, [0, 3]), lKnee: fx(p.rKnee, [0]), rKnee: fx(p.lKnee, [0]),
    lPalm: fx(p.rPalm, [0]), rPalm: fx(p.lPalm, [0]),
    lGrip: p.rGrip, rGrip: p.lGrip, lPoint: p.rPoint, rPoint: p.lPoint, scale: p.scale,
  };
}

// ---- Geometry helpers ------------------------------------------------------------------------------------------
// A tapered, round-ended limb hanging down -y from y = -g0 to y = -(len - g1).
function limbGeo(r0, r1, len, g0, g1, seg = 28) {
  const top = -g0, bot = -(len - g1);
  const pts = [];
  const n = 7;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 0.5; pts.push(new THREE.Vector2(Math.sin(a) * r1 + 1e-4, bot + r1 - Math.cos(a) * r1)); }
  for (let i = n; i >= 0; i--) { const a = (i / n) * Math.PI * 0.5; pts.push(new THREE.Vector2(Math.sin(a) * r0 + 1e-4, top - r0 + Math.cos(a) * r0)); }
  return new THREE.LatheGeometry(pts, seg);
}
function latheGeo(profile, seg = 36, sx = 1, sz = 1) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg);
  if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
  g.computeVertexNormals();
  return g;
}
// Smooth a coarse profile with a Catmull-Rom pass so lathe shapes have no hard rings.
function smoothProfile(pts, per = 5) {
  const P = pts.map(([r, y]) => new THREE.Vector3(r, y, 0));
  const c = new THREE.CatmullRomCurve3(P, false, "centripetal");
  return c.getPoints((pts.length - 1) * per).map((v) => [v.x, v.y]);
}
function ellipsoid(rx, ry, rz, seg = 28) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  g.scale(rx, ry, rz);
  return g;
}

const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();
const DOWN = new THREE.Vector3(0, -1, 0);
const _e = new THREE.Euler();

export class Rig {
  constructor({ seed = 0, porcelain = null, gold = null, eye = null, chain = true, skirt = false, bun = false, cap = true, goldHands = true, headScale = 1, lowDetail = false } = {}) {
    this.mat = porcelain || makePorcelain({ seed });
    this.gold = gold || makeGold();
    this.eyeMat = eye || makeEye();
    this.u = this.mat.userData.u;
    this.root = new THREE.Group();
    this.meshes = [];
    this.porcelainMeshes = [];
    const seg = lowDetail ? 12 : 28;
    const P = (geo, parent, pos) => { const m = new THREE.Mesh(geo, this.mat); if (pos) m.position.set(...pos); parent.add(m); this.meshes.push(m); this.porcelainMeshes.push(m); m.castShadow = true; return m; };
    const G = (geo, parent, pos) => { const m = new THREE.Mesh(geo, this.gold); if (pos) m.position.set(...pos); parent.add(m); this.meshes.push(m); m.castShadow = true; return m; };
    const ball = (r, parent, pos) => G(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.6)), parent, pos);
    const D = DIM;

    // Torso chain.
    this.pelvis = new THREE.Object3D(); this.root.add(this.pelvis);
    P(ellipsoid(0.168, 0.118, 0.128, seg), this.pelvis, [0, 0.035, 0]);
    this.spine1 = new THREE.Object3D(); this.spine1.position.set(0, D.waist, 0); this.pelvis.add(this.spine1);
    P(ellipsoid(0.128, 0.105, 0.1, seg), this.spine1, [0, 0.07, 0]);
    this.chest = new THREE.Object3D(); this.chest.position.set(0, D.chest, 0); this.spine1.add(this.chest);
    const chestProfile = smoothProfile([[0.02, -0.035], [0.1, -0.03], [0.15, 0.04], [0.19, 0.14], [0.205, 0.215], [0.17, 0.275], [0.09, 0.31], [0.05, 0.33], [0.02, 0.335]]);
    P(latheGeo(chestProfile, 40, 1, 0.6), this.chest);
    this.neck = new THREE.Object3D(); this.neck.position.set(0, D.neckY, 0); this.chest.add(this.neck);
    ball(0.05, this.neck, [0, -0.005, 0]);
    P(new THREE.CylinderGeometry(0.04, 0.045, 0.07, seg), this.neck, [0, 0.04, 0]);
    this.head = new THREE.Object3D(); this.head.position.set(0, D.headY, 0); this.neck.add(this.head);
    const headProfile = smoothProfile([[0.0, -0.03], [0.045, -0.022], [0.078, 0.02], [0.1, 0.085], [0.108, 0.14], [0.098, 0.2], [0.066, 0.243], [0.0, 0.258]]);
    const headMesh = P(latheGeo(headProfile, 40, 0.93, 1.08), this.head, [0, 0, 0.012]);
    this.head.scale.setScalar(headScale);
    // Eyes: two slanted slits that can glow.
    this.eyes = [];
    for (const s of [1, -1]) {
      // A slanted almond inlay that follows the curve of the face.
      const e = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), this.eyeMat);
      e.scale.set(0.027, 0.0085, 0.012);
      e.position.set(0.046 * s, 0.12, 0.1065);
      e.rotation.set(0.08, 0.66 * s, 0.2 * s, "YXZ");
      this.head.add(e); this.eyes.push(e); this.meshes.push(e);
    }
    if (bun) P(ellipsoid(0.07, 0.065, 0.07, seg), this.head, [0, 0.23, -0.06]);
    if (cap) {
      // A flat-brim cap: it gives him a silhouette and shows which way the head is turned.
      const dome = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
      dome.scale(0.109, 0.1, 0.124);
      const cg = new THREE.Group(); cg.position.set(0, 0.168, 0.008); cg.rotation.x = -0.1; this.head.add(cg);
      P(dome, cg);
      const band = G(new THREE.TorusGeometry(1, 0.022, 8, 48), cg); band.rotation.x = Math.PI / 2; band.scale.set(0.109, 0.124, 0.2);
      const brim = new THREE.CylinderGeometry(0.128, 0.128, 0.013, 36, 1, false, -Math.PI * 0.4, Math.PI * 0.8);
      brim.scale(1, 1, 1.75);
      const bm = G(brim, cg, [0, 0.006, 0.022]); bm.rotation.x = 0.05;
      const button = G(new THREE.SphereGeometry(0.012, 10, 8), cg, [0, 0.1, 0]);
    }
    if (chain) {
      // A chain lying on the chest: round the back of the neck, down to a small pendant.
      const pts = [[0, 0.345, -0.05], [0.055, 0.34, -0.02], [0.082, 0.3, 0.06], [0.07, 0.24, 0.108], [0.038, 0.185, 0.126], [0, 0.16, 0.13],
        [-0.038, 0.185, 0.126], [-0.07, 0.24, 0.108], [-0.082, 0.3, 0.06], [-0.055, 0.34, -0.02]].map((p) => new THREE.Vector3(...p));
      G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.0065, 8, true), this.chest);
      const pend = G(new THREE.OctahedronGeometry(0.024, 0), this.chest, [0, 0.128, 0.132]);
      pend.scale.set(0.8, 1.25, 0.45);
    }
    if (skirt) {
      const skirtProfile = smoothProfile([[0.5, -0.99], [0.42, -0.6], [0.27, -0.2], [0.17, 0.02], [0.12, 0.1]]);
      P(latheGeo(skirtProfile, 40, 1, 0.85), this.pelvis);
    }

    // Arms (children of the chest; placed each frame).
    this.arm = {};
    for (const side of ["l", "r"]) {
      const s = side === "l" ? 1 : -1;
      const a = {};
      a.shoulder = ball(0.058, this.chest, [D.shoulderX * s, D.shoulderY, 0]);
      a.upper = P(limbGeo(0.052, 0.043, D.upperArm, 0.035, 0.03, seg), this.chest);
      a.elbow = ball(0.045, this.chest);
      a.fore = P(limbGeo(0.043, 0.033, D.foreArm, 0.03, 0.022, seg), this.chest);
      a.wrist = ball(0.034, this.chest);
      a.hand = new THREE.Object3D(); this.chest.add(a.hand);
      const Hd = goldHands ? G : P;              // hands dipped in gold
      Hd(ellipsoid(0.043, 0.05, 0.02, 20), a.hand, [0, -0.062, 0]);
      a.fingers = new THREE.Object3D(); a.fingers.position.set(-0.012 * s, -0.105, 0); a.hand.add(a.fingers);
      Hd(ellipsoid(0.03, 0.05, 0.016, 18), a.fingers, [0, -0.042, 0]);
      a.index = new THREE.Object3D(); a.index.position.set(0.03 * s, -0.105, 0); a.hand.add(a.index);
      Hd(new THREE.CapsuleGeometry(0.0125, 0.07, 4, 12), a.index, [0, -0.045, 0]);
      a.thumb = new THREE.Object3D(); a.thumb.position.set(0.04 * s, -0.045, 0.005); a.hand.add(a.thumb);
      Hd(new THREE.CapsuleGeometry(0.014, 0.045, 4, 12), a.thumb, [0, -0.032, 0]);
      this.arm[side] = a;
    }
    // Legs (children of the root; solved each frame).
    this.leg = {};
    for (const side of ["l", "r"]) {
      const s = side === "l" ? 1 : -1;
      const g = {};
      g.hip = ball(0.082, this.pelvis, [D.hipX * s, -0.02, 0]);
      g.thigh = P(limbGeo(0.08, 0.058, D.thigh, 0.05, 0.04, seg), this.root);
      g.knee = ball(0.06, this.root);
      g.shin = P(limbGeo(0.057, 0.04, D.shin, 0.04, 0.03, seg), this.root);
      g.ankle = ball(0.045, this.root);
      g.foot = new THREE.Object3D(); this.root.add(g.foot);
      const shoe = smoothProfile([[0.0, -0.075], [0.04, -0.07], [0.055, -0.02], [0.06, 0.06], [0.056, 0.14], [0.04, 0.19], [0.0, 0.2]]);
      const up = P(latheGeo(shoe, 24, 1, 0.78), g.foot, [0, -0.04, 0]);
      up.rotation.x = Math.PI / 2;
      const sole = G(latheGeo(smoothProfile([[0.0, -0.085], [0.05, -0.078], [0.064, -0.02], [0.068, 0.06], [0.063, 0.14], [0.045, 0.195], [0.0, 0.208]]), 24, 1, 0.3), g.foot, [0, -0.068, 0]);
      sole.rotation.x = Math.PI / 2;
      this.leg[side] = g;
    }
    this.hipWorld = { l: new THREE.Vector3(), r: new THREE.Vector3() };
    this.setPose(makePose());
    this.bakeRest();
  }

  // Store each porcelain vertex's position in the rest pose (character space): the crack pattern lives there,
  // so it is continuous over the body and rides with the parts.
  bakeRest() {
    this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this.root.scale.setScalar(1);
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    for (const m of this.porcelainMeshes) {
      const pos = m.geometry.attributes.position;
      const rest = new Float32Array(pos.count * 3);
      _m.multiplyMatrices(inv, m.matrixWorld);
      for (let i = 0; i < pos.count; i++) {
        _v.fromBufferAttribute(pos, i).applyMatrix4(_m);
        rest[i * 3] = _v.x; rest[i * 3 + 1] = _v.y; rest[i * 3 + 2] = _v.z;
      }
      m.geometry.setAttribute("rest", new THREE.BufferAttribute(rest, 3));
    }
  }

  setGhost(on) {
    if (!this.ghost) this.ghost = makeGhost();
    for (const m of this.meshes) {
      if (!m.userData.mat) m.userData.mat = m.material;
      m.material = on ? this.ghost : m.userData.mat;
    }
  }
  setShadow(cast) { for (const m of this.meshes) m.castShadow = cast; }
  // Only draw where the mirror pane has marked the stencil (the twin seen through the frame).
  setStencil(on) {
    for (const m of [this.mat, this.gold, this.eyeMat]) { m.stencilWrite = on; m.stencilFunc = on ? THREE.EqualStencilFunc : THREE.AlwaysStencilFunc; m.stencilRef = 1; }
  }
  setClip(planes) { for (const m of [this.mat, this.gold, this.eyeMat]) m.clippingPlanes = planes; }

  // Look: crack amount, gold fill, missing shards, glow and eye light.
  setLook({ crack = 0, gold = 0, missing = 0, glow = 0, fine = 0, eye = [0.02, 0.02, 0.02], tint = null, origin = null } = {}) {
    const u = this.u;
    u.uCrack.value = crack; u.uGold.value = gold; u.uMissing.value = missing; u.uGlow.value = glow; u.uFine.value = fine;
    if (tint) u.uCrackTint.value.setRGB(tint[0], tint[1], tint[2]);
    if (origin) u.uOrigin.value.set(origin[0], origin[1], origin[2]);
    this.eyeMat.color.setRGB(eye[0], eye[1], eye[2]);
  }

  setPose(p) {
    const D = DIM;
    const root = this.root;
    root.position.set(p.root[0], p.root[1], p.root[2]);
    root.rotation.set(0, p.yaw, 0);
    root.scale.setScalar(p.scale);

    // Pelvis: start from the asked height, then drop it if a planted foot would otherwise be out of reach.
    const pel = this.pelvis;
    pel.rotation.set(p.hipRot[0], p.hipRot[1], p.hipRot[2], "YXZ");
    let py = D.hipY + p.hip[1];
    const px = p.hip[0], pz = p.hip[2];
    const maxLen = (D.thigh + D.shin) * 0.995;
    const ankles = {};
    for (const side of ["l", "r"]) {
      const f = p[side + "Foot"];
      const pitch = f[4];
      // Ankle height above the sole: tip-toe pivots on the ball, heel-plant on the heel.
      const lift = pitch > 0 ? Math.sin(pitch) * D.ball : Math.sin(-pitch) * D.heel;
      ankles[side] = [f[0], f[1] + D.ankle * Math.cos(pitch) + lift, f[2] - (pitch > 0 ? (1 - Math.cos(pitch)) * D.ball : 0)];
    }
    for (let it = 0; it < 2; it++) {
      for (const side of ["l", "r"]) {
        const s = side === "l" ? 1 : -1;
        _v.set(D.hipX * s, -0.02, 0).applyEuler(pel.rotation);
        const hx = px + _v.x, hy = py + _v.y, hz = pz + _v.z;
        const a = ankles[side];
        if (p[side + "Foot"][1] > 0.03) continue;      // only planted feet pull the hips down
        const horiz = Math.hypot(a[0] - hx, a[2] - hz);
        if (horiz < maxLen) {
          const allow = a[1] + Math.sqrt(maxLen * maxLen - horiz * horiz);
          if (hy > allow) py -= hy - allow;
        }
      }
    }
    pel.position.set(px, py, pz);

    const sp = p.spine;
    this.spine1.rotation.set(sp[0] * 0.45, sp[1] * 0.45, sp[2] * 0.45, "YXZ");
    this.chest.rotation.set(sp[0] * 0.55, sp[1] * 0.55, sp[2] * 0.55, "YXZ");
    const hd = p.head;
    this.neck.rotation.set(hd[0] * 0.4, hd[1] * 0.4, hd[2] * 0.4, "YXZ");
    this.head.rotation.set(hd[0] * 0.6, hd[1] * 0.6, hd[2] * 0.6, "YXZ");

    // Arms.
    for (const side of ["l", "r"]) {
      const s = side === "l" ? 1 : -1;
      const a = this.arm[side], d = p[side + "Arm"];
      const sx = D.shoulderX * s, sy = D.shoulderY;
      const ex = sx + d[0] * D.upperArm, ey = sy + d[1] * D.upperArm, ez = d[2] * D.upperArm;
      const wx = ex + d[3] * D.foreArm, wy = ey + d[4] * D.foreArm, wz = ez + d[5] * D.foreArm;
      a.upper.position.set(sx, sy, 0);
      a.upper.quaternion.setFromUnitVectors(DOWN, _v.set(d[0], d[1], d[2]));
      a.elbow.position.set(ex, ey, ez);
      a.fore.position.set(ex, ey, ez);
      a.fore.quaternion.setFromUnitVectors(DOWN, _v.set(d[3], d[4], d[5]));
      a.wrist.position.set(wx, wy, wz);
      a.hand.position.set(wx, wy, wz);
      // Hand frame: -y along the forearm, +z the palm normal, x the thumb side.
      const F = [d[3], d[4], d[5]];
      let want = p[side + "Palm"];
      if (want[0] === 0 && want[1] === 0 && want[2] === 0) want = [-s, -0.55, -0.15];
      let n = v3.sub(want, v3.mul(F, v3.dot(want, F)));
      if (v3.len(n) < 1e-3) n = v3.sub([0, 0, 1], v3.mul(F, F[2]));
      n = v3.norm(n);
      const y = [-F[0], -F[1], -F[2]];
      const x = v3.cross(y, n);
      _m.set(x[0], y[0], n[0], 0, x[1], y[1], n[1], 0, x[2], y[2], n[2], 0, 0, 0, 0, 1);
      a.hand.quaternion.setFromRotationMatrix(_m);
      const grip = p[side + "Grip"], point = p[side + "Point"];
      a.fingers.rotation.x = -grip * 1.75;
      a.index.rotation.x = -grip * 1.75 * (1 - point);
      a.thumb.rotation.set(-grip * 0.9, 0, s * (0.75 - grip * 0.45));
    }

    // Legs: two-bone IK from the hip joint to the ankle, knee steered by the foot direction.
    pel.updateMatrix();
    for (const side of ["l", "r"]) {
      const s = side === "l" ? 1 : -1;
      const g = this.leg[side], f = p[side + "Foot"], kn = p[side + "Knee"];
      _v.set(D.hipX * s, -0.02, 0).applyMatrix4(pel.matrix);
      const H = [_v.x, _v.y, _v.z];
      let A = ankles[side];
      let dir = v3.sub(A, H);
      let d = v3.len(dir);
      const L1 = D.thigh, L2 = D.shin;
      if (d > maxLen) { dir = v3.mul(dir, maxLen / d); A = v3.add(H, dir); d = maxLen; }
      if (d < 0.2) d = 0.2;
      const nd = v3.norm(dir);
      const cosH = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
      const sinH = Math.sqrt(1 - cosH * cosH);
      const yaw = f[3];
      let pole = [Math.sin(yaw) + kn[0], 0.05, Math.cos(yaw) + kn[1]];
      pole = v3.sub(pole, v3.mul(nd, v3.dot(pole, nd)));
      pole = v3.norm(pole);
      const K = v3.add(H, v3.add(v3.mul(nd, L1 * cosH), v3.mul(pole, L1 * sinH)));
      g.thigh.position.set(H[0], H[1], H[2]);
      g.thigh.quaternion.setFromUnitVectors(DOWN, _v.set(K[0] - H[0], K[1] - H[1], K[2] - H[2]).normalize());
      g.knee.position.set(K[0], K[1], K[2]);
      g.shin.position.set(K[0], K[1], K[2]);
      g.shin.quaternion.setFromUnitVectors(DOWN, _v.set(A[0] - K[0], A[1] - K[1], A[2] - K[2]).normalize());
      g.ankle.position.set(A[0], A[1], A[2]);
      g.foot.position.set(A[0], A[1], A[2]);
      g.foot.rotation.set(f[4], yaw, 0, "YXZ");
    }
  }

  // World position of a named point (after the scene matrices are current): "head", "chest", "lHand", ...
  worldPoint(name, out = new THREE.Vector3()) {
    const o = { head: this.head, chest: this.chest, pelvis: this.pelvis, lHand: this.arm.l.hand, rHand: this.arm.r.hand,
      lFoot: this.leg.l.foot, rFoot: this.leg.r.foot }[name];
    this.root.updateWorldMatrix(true, true);
    out.set(0, name === "head" ? 0.12 : name === "chest" ? 0.18 : 0, name === "head" ? 0.05 : 0);
    return out.applyMatrix4(o.matrixWorld);
  }
}
