// Set pieces and props. Every update(t) is a pure function of song time.
import * as THREE from 'three';
import { rng, clamp, lerp, smooth, ss, easeOut, easeIn, easeOutBack, hash, DEG } from './util.js';

const GOLD = new THREE.Color(1.0, 0.72, 0.29);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const _c = new THREE.Color();

export const goldMat = (rough = 0.3, metal = 1.0) => new THREE.MeshStandardMaterial({ color: GOLD, metalness: metal, roughness: rough, flatShading: true });

// ---------------------------------------------------------------- light columns around the hall
export class Columns {
  constructor(n = 30, radius = 16, height = 11) {
    const geo = new THREE.BoxGeometry(0.075, height, 0.075);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true });
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.n = n; this.info = [];
    const rnd = rng(21);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2;
      const r = radius * (0.9 + 0.35 * rnd());
      this.info.push({ a, r, rnd: rnd() });
      _m.makeTranslation(Math.sin(a) * r, height / 2 - 0.2, Math.cos(a) * r);
      this.mesh.setMatrixAt(i, _m);
      this.mesh.setColorAt(i, _c.setRGB(0, 0, 0));
    }
    this.mesh.frustumCulled = false;
  }
  // fn(i, info) -> [r, g, b] (HDR)
  set(fn) {
    for (let i = 0; i < this.n; i++) { const c = fn(i, this.info[i]); this.mesh.setColorAt(i, _c.setRGB(c[0], c[1], c[2])); }
    this.mesh.instanceColor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- wall of gold bars
export class GoldWall {
  constructor(cols = 30, rows = 46, bw = 0.44, bh = 0.16, bd = 0.2) {
    const b = 0.03;
    const hw = bw / 2 - 0.006, hh = bh / 2 - 0.006;
    const v = [ // back rect (z=0), front rect (z=bd) smaller
      [-hw, -hh, 0], [hw, -hh, 0], [hw, hh, 0], [-hw, hh, 0],
      [-hw + b, -hh + b, bd], [hw - b, -hh + b, bd], [hw - b, hh - b, bd], [-hw + b, hh - b, bd]];
    const idx = [4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7];
    const pos = [];
    for (const i of idx) pos.push(...v[i]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(1.0, 0.66, 0.22), metalness: 0.42, roughness: 0.46, flatShading: true });
    const n = cols * rows;
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    const rnd = rng(33);
    let i = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c - cols / 2 + 0.5 + (r % 2) * 0.5) * bw, y = (r + 0.5) * bh;
      _e.set((rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.012);
      _m.compose(_p.set(x, y, (rnd() - 0.5) * 0.03), _q.setFromEuler(_e), _s.set(1, 1, 1));
      this.mesh.setMatrixAt(i, _m);
      const k = 0.82 + 0.3 * rnd();
      this.mesh.setColorAt(i, _c.setRGB(k, k * (0.96 + 0.06 * rnd()), k * 0.9));
      i++;
    }
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.group = new THREE.Group();
    this.group.add(this.mesh);
    this.width = cols * bw; this.height = rows * bh;
  }
}

// ---------------------------------------------------------------- chess pieces
function lathe(profile, seg = 10) {
  const g = new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  return g;
}
const KING = [[0, 0], [0.62, 0], [0.66, 0.10], [0.60, 0.22], [0.46, 0.30], [0.40, 0.42], [0.30, 0.60], [0.24, 1.30], [0.20, 1.70], [0.34, 1.82],
  [0.36, 1.92], [0.24, 2.00], [0.26, 2.12], [0.36, 2.36], [0.30, 2.44], [0.10, 2.50], [0, 2.50]];
const QUEEN = [[0, 0], [0.56, 0], [0.60, 0.10], [0.54, 0.20], [0.42, 0.28], [0.36, 0.40], [0.27, 0.58], [0.21, 1.25], [0.18, 1.62], [0.31, 1.74],
  [0.33, 1.82], [0.22, 1.90], [0.25, 2.04], [0.20, 2.12], [0, 2.14]];

export class Kings {
  // lands: [[x, z, fallStart, landTime, dir]], dir = +1 falls toward +x
  constructor(specs) {
    this.group = new THREE.Group();
    this.specs = specs; this.items = [];
    const body = lathe(KING), mat = goldMat(0.26);
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1410, metalness: 1, roughness: 0.22, flatShading: true });
    const cv = new THREE.BoxGeometry(0.10, 0.40, 0.10), ch = new THREE.BoxGeometry(0.32, 0.10, 0.10);
    specs.forEach((s, i) => {
      const pivot = new THREE.Group();
      const piece = new THREE.Group();
      const m1 = new THREE.Mesh(body, i % 2 ? dark : mat); m1.castShadow = true;
      const c1 = new THREE.Mesh(cv, mat); c1.position.y = 2.70;
      const c2 = new THREE.Mesh(ch, mat); c2.position.y = 2.74;
      piece.add(m1, c1, c2);
      piece.position.x = -0.62 * s[4];
      pivot.position.set(s[0] + 0.62 * s[4], 0, s[1]);
      pivot.add(piece);
      this.group.add(pivot);
      this.items.push(pivot);
    });
  }
  update(t) {
    const final = 96.3 * DEG;
    this.specs.forEach((s, i) => {
      const [, , t0, t1, dir] = s;
      let a = 0;
      if (t >= t1) { const tau = t - t1; a = final - 0.20 * Math.abs(Math.sin(tau * 11)) * Math.exp(-tau * 5.5); }
      else if (t > t0) a = final * Math.pow((t - t0) / (t1 - t0), 2.4);
      this.items[i].rotation.z = -a * dir;
    });
  }
  // strongest recent impact (for camera shake / dust)
  impact(t) { let v = 0; for (const s of this.specs) if (t >= s[3]) v = Math.max(v, Math.exp(-(t - s[3]) / 0.16)); return v; }
}

export class Queens {
  constructor(specs) { // [[x, z]]
    this.group = new THREE.Group(); this.specs = specs; this.crowns = [];
    const body = lathe(QUEEN), mat = goldMat(0.26);
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1410, metalness: 1, roughness: 0.22, flatShading: true });
    // crown: a zigzag band
    const n = 8, r = 0.30, h0 = 0.0, h1 = 0.26, pos = [];
    for (let k = 0; k < n; k++) {
      const a0 = k / n * Math.PI * 2, a1 = (k + 0.5) / n * Math.PI * 2, a2 = (k + 1) / n * Math.PI * 2;
      const P = (a, y, rr = r) => [Math.cos(a) * rr, y, Math.sin(a) * rr];
      const ri = r * 0.82;
      // outer faces
      pos.push(...P(a0, h0), ...P(a2, h0), ...P(a1, h1, r * 1.12));
      pos.push(...P(a0, h0), ...P(a1, h1, r * 1.12), ...P(a0, 0.12));
      pos.push(...P(a2, h0), ...P(a2, 0.12), ...P(a1, h1, r * 1.12));
      // inner faces
      pos.push(...P(a2, h0, ri), ...P(a0, h0, ri), ...P(a1, h1, r * 1.12));
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    cg.computeVertexNormals();
    const cmat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.2, flatShading: true, side: THREE.DoubleSide,
      emissive: new THREE.Color(1.0, 0.6, 0.15), emissiveIntensity: 0.0 });
    this.cmat = cmat;
    specs.forEach((s, i) => {
      const q = new THREE.Mesh(body, i % 2 ? mat : dark); q.position.set(s[0], 0, s[1]); q.castShadow = true;
      const c = new THREE.Mesh(cg, cmat); c.castShadow = true;
      this.group.add(q, c);
      this.crowns.push(c);
    });
  }
  // popT: crowns jump off; goneT: they have turned into coins
  update(t, popT, goneT) {
    this.specs.forEach((s, i) => {
      const c = this.crowns[i];
      const tau = t - popT;
      let y = 2.12, rot = 0, sc = 1;
      if (tau > 0) {
        const T = goneT - popT;
        const u = clamp(tau / T);
        y = 2.12 + 1.5 * easeOut(u, 2.2);
        rot = tau * 9 * (i % 2 ? 1 : -1);
        sc = t >= goneT ? 0 : 1 + 0.25 * u;
      }
      c.position.set(s[0], y, s[1]); c.rotation.set(0.25 * Math.sin(tau * 5) * (tau > 0 ? 1 : 0), rot, 0); c.scale.setScalar(sc); c.visible = sc > 0;
    });
    this.cmat.emissiveIntensity = t > popT ? 0.8 * clamp((t - popT) / (goneT - popT)) : 0;
  }
  crownPos(i) { const s = this.specs[i]; return [s[0], 3.62, s[1]]; }
}

// ---------------------------------------------------------------- coins
export class Coins {
  // sources: [[x, y, z]], t0: release time
  constructor(n, sources, t0, seed = 77) {
    const geo = new THREE.CylinderGeometry(0.105, 0.105, 0.022, 14);
    const mat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.22, flatShading: true,
      emissive: new THREE.Color(1.0, 0.55, 0.12), emissiveIntensity: 0.12 });
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.castShadow = true; this.mesh.frustumCulled = false;
    this.n = n; this.t0 = t0; this.c = [];
    const rnd = rng(seed);
    for (let i = 0; i < n; i++) {
      const src = sources[i % sources.length];
      const a = rnd() * Math.PI * 2, sp = 0.6 + 2.6 * rnd();
      this.c.push({
        p0: [src[0] + (rnd() - 0.5) * 0.3, src[1] + (rnd() - 0.5) * 0.3, src[2] + (rnd() - 0.5) * 0.3],
        v: [Math.cos(a) * sp, 1.5 + 3.8 * rnd(), Math.sin(a) * sp * 0.8 + 0.5],
        delay: rnd() * 0.5, ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), w: 8 + 14 * rnd(), yaw: rnd() * 6.28,
      });
    }
  }
  update(t) {
    const g = 9.8, e = 0.42, R = 0.105;
    for (let i = 0; i < this.n; i++) {
      const c = this.c[i];
      let tau = t - this.t0 - c.delay;
      if (tau <= 0) { _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); continue; }
      let y0 = c.p0[1], vy = c.v[1], x = c.p0[0], z = c.p0[2], vx = c.v[0], vz = c.v[2];
      let y = 0, flying = true, spin = 0, bounces = 0;
      for (;;) {
        const tImp = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y0 - R))) / g;
        if (tau <= tImp) { y = y0 + vy * tau - 0.5 * g * tau * tau; x += vx * tau; z += vz * tau; spin += tau; break; }
        x += vx * tImp; z += vz * tImp; spin += tImp; tau -= tImp;
        const vImp = Math.abs(vy - g * tImp);
        bounces++;
        if (bounces >= 3 || vImp * e < 0.5) { y = 0.011; flying = false; x += vx * 0.3 * Math.min(tau, 0.25); z += vz * 0.3 * Math.min(tau, 0.25); break; }
        y0 = R; vy = vImp * e; vx *= 0.55; vz *= 0.55;
      }
      if (flying) _q.setFromAxisAngle(c.ax, spin * c.w);
      else _q.setFromAxisAngle(_p.set(0, 1, 0), c.yaw);
      _m.compose(_p.set(x, Math.max(y, 0.011), z), _q, _s.set(1, 1, 1));
      this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- cage
export class Cage {
  constructor(n = 14, radius = 1.35, height = 5.2, lands = []) {
    this.group = new THREE.Group();
    const geo = new THREE.CylinderGeometry(0.032, 0.032, height, 8);
    const mat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.28, flatShading: true });
    this.bars = new THREE.InstancedMesh(geo, mat, n);
    this.bars.castShadow = true; this.bars.frustumCulled = false;
    this.n = n; this.radius = radius; this.height = height; this.lands = lands;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.04, 6, 40), mat);
    this.ring.rotation.x = Math.PI / 2;
    this.group.add(this.bars, this.ring);
  }
  // lands[i] = time bar i hits the floor
  update(t) {
    let last = -1e9;
    for (let i = 0; i < this.n; i++) {
      const a = (i + 0.5) / this.n * Math.PI * 2, tl = this.lands[i % this.lands.length];
      const T = 0.30;
      let y;
      if (t < tl - T) y = 40;
      else if (t < tl) y = this.height / 2 + 9 * (1 - Math.pow((t - (tl - T)) / T, 2));
      else { const tau = t - tl; y = this.height / 2 + 0.10 * Math.abs(Math.sin(tau * 22)) * Math.exp(-tau * 9); last = Math.max(last, tl); }
      _m.makeTranslation(Math.sin(a) * this.radius, y, Math.cos(a) * this.radius);
      this.bars.setMatrixAt(i, _m);
    }
    this.bars.instanceMatrix.needsUpdate = true;
    const tr = Math.max(...this.lands);
    this.ring.visible = t > tr - 0.3;
    this.ring.position.y = t < tr ? 3.9 + 9 * (1 - Math.pow(clamp((t - (tr - 0.3)) / 0.3), 2)) : 3.9;
    return last;
  }
  impact(t) { let v = 0; for (const tl of this.lands) if (t >= tl) v = Math.max(v, Math.exp(-(t - tl) / 0.12)); return v; }
}

// ---------------------------------------------------------------- hearts
export class Hearts {
  constructor(n = 150, t0 = 45.8, t1 = 47.25, seed = 5) {
    const pts = (s) => { const a = []; for (let k = 0; k < 40; k++) { const th = k / 40 * Math.PI * 2;
      a.push(new THREE.Vector2(s * 16 * Math.sin(th) ** 3 / 32, s * (13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) / 32)); } return a; };
    const shape = new THREE.Shape(pts(1));
    shape.holes.push(new THREE.Path(pts(0.70).reverse()));
    const geo = new THREE.ShapeGeometry(shape, 1);
    this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.06, 0.16), side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, n);
    this.mesh.frustumCulled = false;
    this.n = n; this.t0 = t0; this.t1 = t1; this.h = [];
    const rnd = rng(seed);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      this.h.push({ x: side * (0.9 + 4.6 * Math.pow(rnd(), 0.8)), z: -3.5 + 6.5 * rnd(), start: t0 + (t1 - t0 - 0.25) * Math.pow(i / n, 1.6) + 0.1 * rnd(),
        v: 1.2 + 1.7 * rnd(), s: 0.22 + 0.4 * rnd(), ph: rnd() * 6.28, wob: 1.5 + 2.5 * rnd(), y0: 0.2 + 1.2 * rnd(), tilt: (rnd() - 0.5) * 0.7 });
    }
  }
  update(t) {
    const out = clamp((t - this.t1) / 0.22);
    for (let i = 0; i < this.n; i++) {
      const h = this.h[i], tau = t - h.start;
      if (tau <= 0 || out >= 1) { _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); continue; }
      const sc = h.s * easeOutBack(clamp(tau / 0.22), 2.4) * (1 - out) * (1 + 0.5 * out);
      _e.set(0, 0.5 * Math.sin(tau * h.wob + h.ph) + out * 4 * (i % 2 ? 1 : -1), h.tilt + 0.25 * Math.sin(tau * h.wob * 0.7 + h.ph));
      _m.compose(_p.set(h.x + 0.18 * Math.sin(tau * h.wob + h.ph), h.y0 + h.v * tau, h.z), _q.setFromEuler(_e), _s.set(sc, sc, sc));
      this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- suspended mirror shards (the hook)
export class ShardField {
  constructor(n = 300, seed = 91) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.4, 0, 0.55, -0.3, 0, 0.05, 0.6, 0]), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    this.mat = new THREE.MeshStandardMaterial({ color: 0xe6ebf2, metalness: 1, roughness: 0.035, side: THREE.DoubleSide });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, n);
    this.mesh.frustumCulled = false;
    this.n = n; this.sh = [];
    const rnd = rng(seed);
    for (let i = 0; i < n; i++) {
      // a hollow shell around the stage, denser behind the dancer
      // a shell behind and beside the dancer; the space between him and the lens stays clear
      let a, r, x, z;
      do { a = rnd() * Math.PI * 2; r = 2.8 + 9.5 * Math.pow(rnd(), 0.75); x = Math.sin(a) * r; z = Math.cos(a) * r - 1.5; } while (z > 0.6 && Math.abs(x) < 5.5);
      const y = 0.25 + 6.6 * Math.pow(rnd(), 1.2);
      const big = rnd() < 0.12 && z < -3 ? 2.2 : 1;
      this.sh.push({ p: [x, y, z], ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
        w: (0.15 + 0.5 * rnd()) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * 6.28, s: [(0.07 + 0.22 * rnd() * rnd()) * big, (0.07 + 0.26 * rnd() * rnd()) * big, 1], rnd: rnd() });
    }
  }
  // grow: 0..1 appear; push: radial breathing on the kicks; spin: extra rotation
  update(t, grow, push, spinT) {
    for (let i = 0; i < this.n; i++) {
      const s = this.sh[i];
      const g = clamp((grow - s.rnd * 0.5) / 0.5);
      if (g <= 0) { _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); continue; }
      const k = 1 + push * (0.05 + 0.06 * s.rnd);
      _q.setFromAxisAngle(s.ax, s.ph + s.w * spinT);
      _m.compose(_p.set(s.p[0] * k, s.p[1] * (1 + 0.5 * (k - 1)) + 0.06 * Math.sin(t * 0.7 + s.ph), s.p[2] * k), _q,
        _s.set(s.s[0] * g * 1.6, s.s[1] * g * 1.6, 1));
      this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- stage light beams (additive cones)
export class Beams {
  constructor(n = 8) {
    this.group = new THREE.Group(); this.beams = [];
    const geo = new THREE.CylinderGeometry(0.06, 1.0, 1, 28, 1, true);
    geo.translate(0, -0.5, 0); // apex at the origin, pointing down -y
    for (let i = 0; i < n; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(1, 0.75, 0.4) }, uI: { value: 0 } },
        vertexShader: `varying vec3 vN; varying vec3 vV; varying float vH;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vH = -position.y; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uColor; uniform float uI; varying vec3 vN; varying vec3 vV; varying float vH;
          void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 2.2) * (1.0 - smoothstep(0.55, 1.0, vH)) * smoothstep(0.0, 0.05, vH) * (0.35 + 0.65 * (1.0 - vH));
            gl_FragColor = vec4(uColor * uI * a, 1.0); }`,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false; mesh.renderOrder = 5;
      this.group.add(mesh); this.beams.push(mesh);
    }
  }
  // from: [x,y,z], to: [x,y,z], width: radius at the far end, color [r,g,b], intensity
  set(i, from, to, width, color, intensity) {
    const b = this.beams[i];
    b.visible = intensity > 0.002;
    if (!b.visible) return;
    const d = _p.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const len = d.length();
    b.position.set(from[0], from[1], from[2]);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
    b.scale.set(width, len, width);
    b.material.uniforms.uColor.value.setRGB(color[0], color[1], color[2]);
    b.material.uniforms.uI.value = intensity;
  }
  off() { for (const b of this.beams) b.visible = false; }
}

// ---------------------------------------------------------------- dust motes
export class Dust {
  constructor(n = 700, seed = 3) {
    const pos = new Float32Array(n * 3), rnd4 = new Float32Array(n * 4);
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      pos.set([(r() - 0.5) * 22, r() * 6.5, (r() - 0.5) * 22], i * 3);
      rnd4.set([r(), r(), r(), r()], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd4, 4));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uI: { value: 1 }, uColor: { value: new THREE.Color(1, 0.85, 0.6) }, uFocus: { value: 6 }, uPx: { value: 1080 } },
      vertexShader: `attribute vec4 aRnd; uniform float uT, uFocus, uPx; varying float vA; varying float vS;
        void main(){
          vec3 p = position + vec3(sin(uT * (0.11 + 0.2 * aRnd.x) + aRnd.y * 6.28) * 0.6, sin(uT * (0.07 + 0.12 * aRnd.z) + aRnd.w * 6.28) * 0.35 + uT * 0.02 * (aRnd.x - 0.3), cos(uT * (0.09 + 0.15 * aRnd.w) + aRnd.x * 6.28) * 0.6);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float d = -mv.z;
          float coc = abs(d - uFocus) / uFocus;
          float size = (0.010 + 0.016 * aRnd.z) * (1.0 + 3.0 * coc);
          gl_PointSize = clamp(size * uPx / max(d, 0.3), 1.0, 26.0);
          vS = gl_PointSize;
          vA = (0.4 + 0.6 * aRnd.y) / (1.0 + 26.0 * coc * coc) * smoothstep(0.3, 1.2, d) * (0.6 + 0.4 * sin(uT * (1.0 + 3.0 * aRnd.x) + aRnd.w * 6.28));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uColor; uniform float uI; varying float vA; varying float vS;
        void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0; float a = smoothstep(1.0, 0.55, r); gl_FragColor = vec4(uColor * uI * vA * a, 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 4;
  }
}

// ---------------------------------------------------------------- tally marks (counting regrets)
export class Tally {
  constructor(times, origin = [1.9, 1.0, 0.24], seed = 12) {
    const geo = new THREE.BoxGeometry(0.035, 0.46, 0.012);
    this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 1.2), fog: false });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, times.length);
    this.mesh.frustumCulled = false; this.times = times; this.m = [];
    const rnd = rng(seed);
    times.forEach((tm, i) => {
      const grp = Math.floor(i / 5), k = i % 5;
      const gx = origin[0] + (grp % 4) * 0.86, gy = origin[1] + 1.55 - Math.floor(grp / 4) * 0.72;
      if (k < 4) this.m.push({ x: gx + k * 0.14 + (rnd() - 0.5) * 0.02, y: gy + (rnd() - 0.5) * 0.04, rot: (rnd() - 0.5) * 0.12, len: 1 });
      else this.m.push({ x: gx + 0.21, y: gy, rot: -1.12 + (rnd() - 0.5) * 0.1, len: 1.55 });
      this.m[i].z = origin[2];
    });
  }
  update(t) {
    this.times.forEach((tm, i) => {
      const u = clamp((t - tm) / 0.09), a = this.m[i];
      if (u <= 0) { _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); return; }
      _m.compose(_p.set(a.x, a.y, a.z), _q.setFromAxisAngle(_s.set(0, 0, 1), a.rot), _s.set(1, a.len * easeOut(u, 2), 1));
      this.mesh.setMatrixAt(i, _m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- a lit sign (canvas text on a box)
export function makeSign(text, w = 2.7, h = 0.72) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = Math.round(1024 * h / w);
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(18, 18, cv.width - 36, cv.height - 36);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(cv.height * 0.78)}px "Bebas Neue"`;
  const tw = g.measureText(text).width, sp = (cv.width - 110 - tw) / (text.length - 1);
  // letter-spaced so the word fills the sign
  let x = 55; g.textAlign = 'left';
  for (const ch of text) { g.fillText(ch, x, cv.height * 0.54); x += g.measureText(ch).width + sp; }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1), fog: false });
  const grp = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  face.position.z = 0.051;
  const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.1), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.5, metalness: 0.6 }));
  grp.add(box, face);
  grp.userData.mat = mat;
  return grp;
}

// ---------------------------------------------------------------- the pane of glass in front of the lens
// A spider-web of shards on a plane right in front of the camera: cracks appear first (edges light up from
// the impact point), then every shard flies into the scene. Lives in camera space (child of the camera).
export class ScreenGlass {
  constructor(aspect, impact = [0.1, 0.05], seed = 44) {
    const rnd = rng(seed);
    const rings = [0.07, 0.15, 0.27, 0.46, 0.76, 1.2, 1.85, 2.9];
    const sectors = 15;
    const ang = [];
    for (let j = 0; j < sectors; j++) ang.push((j + (rnd() - 0.5) * 0.5) / sectors * Math.PI * 2);
    const P = [];
    for (let k = 0; k < rings.length; k++) {
      const row = [];
      for (let j = 0; j < sectors; j++) {
        const r = rings[k] * (1 + (rnd() - 0.5) * 0.3), a = ang[j] + (rnd() - 0.5) * 0.10;
        row.push([impact[0] + Math.cos(a) * r, impact[1] + Math.sin(a) * r]);
      }
      P.push(row);
    }
    const tris = [];
    for (let j = 0; j < sectors; j++) tris.push([impact, P[0][j], P[0][(j + 1) % sectors]]);
    for (let k = 0; k + 1 < rings.length; k++) for (let j = 0; j < sectors; j++) {
      const a = P[k][j], b = P[k][(j + 1) % sectors], c = P[k + 1][(j + 1) % sectors], d = P[k + 1][j];
      if (rnd() < 0.5) { tris.push([a, b, c]); tris.push([a, c, d]); } else { tris.push([a, b, d]); tris.push([b, c, d]); }
    }
    const n = tris.length;
    const pos = new Float32Array(n * 9), cen = new Float32Array(n * 6), rn = new Float32Array(n * 12), bary = new Float32Array(n * 9);
    tris.forEach((t, i) => {
      const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
      const r = [rnd(), rnd(), rnd(), rnd()];
      for (let k = 0; k < 3; k++) {
        pos.set([t[k][0], t[k][1], 0], i * 9 + k * 3);
        cen.set([cx, cy], i * 6 + k * 2);
        rn.set(r, i * 12 + k * 4);
        bary[i * 9 + k * 3 + k] = 1;
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aCen', new THREE.BufferAttribute(cen, 2));
    geo.setAttribute('aRnd', new THREE.BufferAttribute(rn, 4));
    geo.setAttribute('aBary', new THREE.BufferAttribute(bary, 3));
    this.u = { uT: { value: -1 }, uCrackR: { value: 0 }, uImpact: { value: new THREE.Vector2(impact[0], impact[1]) }, uGlow: { value: 1 }, uFade: { value: 1 } };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: `attribute vec2 aCen; attribute vec4 aRnd; attribute vec3 aBary;
        uniform float uT; uniform vec2 uImpact;
        varying vec3 vBary; varying float vR; varying vec3 vN; varying float vAge; varying float vRnd;
        mat3 rotAxis(vec3 a, float g){ float c = cos(g), s = sin(g), o = 1.0 - c;
          return mat3(o*a.x*a.x + c, o*a.x*a.y + a.z*s, o*a.z*a.x - a.y*s, o*a.x*a.y - a.z*s, o*a.y*a.y + c, o*a.y*a.z + a.x*s, o*a.z*a.x + a.y*s, o*a.y*a.z - a.x*s, o*a.z*a.z + c); }
        void main(){
          vec3 p = position; vBary = aBary; vR = length(aCen - uImpact); vRnd = aRnd.z;
          vec3 n = vec3(0.0, 0.0, 1.0);
          float tt = max(0.0, uT - vR * 0.035);
          if (uT >= 0.0) {
            vec3 rel = vec3(position.xy - aCen, 0.0);
            mat3 R = rotAxis(normalize(aRnd.xyz - 0.5), tt * (4.0 + 9.0 * aRnd.w));
            rel = R * rel; n = R * n;
            vec2 dir = normalize(aCen - uImpact + 0.0001);
            float k = (1.0 - exp(-tt * 2.4)) / 2.4;
            vec3 c = vec3(aCen + dir * k * (0.8 + 2.4 * aRnd.x) * (0.5 + vR), 0.0);
            c.z -= k * (7.0 + 22.0 * aRnd.y);
            c.y -= 0.35 * tt * tt;
            p = c + rel;
          }
          vAge = tt; vN = normalize(normalMatrix * n);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uT, uCrackR, uGlow, uFade;
        varying vec3 vBary; varying float vR; varying vec3 vN; varying float vAge; varying float vRnd;
        void main(){
          float e = min(vBary.x, min(vBary.y, vBary.z));
          float w = fwidth(e);
          float line = 1.0 - smoothstep(0.0, w * 1.15, e);
          float halo = exp(-e / (w * 5.0));
          if (uT < 0.0) {
            float vis = smoothstep(uCrackR, uCrackR * 0.72 - 0.02, vR) * step(0.001, uCrackR);
            float a = (line + 0.07 * halo) * vis * uGlow;
            float haze = 0.02 * vis;
            gl_FragColor = vec4(vec3(1.0, 0.70, 0.30) * 1.25 * a + vec3(0.5, 0.6, 0.7) * haze, clamp(a * 0.9 + haze, 0.0, 1.0));
          } else {
            float f = pow(abs(vN.z), 2.5);
            float fl = pow(max(0.0, sin(vAge * (6.0 + 10.0 * vRnd) + vRnd * 6.28)), 6.0);
            vec3 c = mix(vec3(0.03, 0.04, 0.06), vec3(1.5, 1.6, 1.9), f * (0.25 + 0.75 * fl)) + vec3(1.0, 0.8, 0.5) * line * 1.5;
            float a = uFade * (0.30 + 0.70 * f);
            gl_FragColor = vec4(c * a, a);
          }
        }`,
      transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, fog: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
    this.impact = impact; this.dist = 1.0;
  }
  // keep the pane filling the view at `dist` in front of the camera
  fit(camera, dist = 1.0) {
    const k = Math.tan(camera.fov * DEG / 2) * dist;
    this.mesh.position.set(0, 0, -dist);
    this.mesh.scale.set(k, k, 1);
    this.dist = dist;
  }
}

// ---------------------------------------------------------------- big type that stands in the hall
export function makeWord(text, height = 2.2, font = '"Bebas Neue"', spacing = 0.04) {
  const cv = document.createElement('canvas');
  const fs = 360;
  let g = cv.getContext('2d');
  g.font = `${fs}px ${font}`;
  g.letterSpacing = `${Math.round(fs * spacing)}px`;
  const w = Math.ceil(g.measureText(text).width) + 40;
  cv.width = w; cv.height = Math.round(fs * 1.02);
  g = cv.getContext('2d');
  g.font = `${fs}px ${font}`; g.letterSpacing = `${Math.round(fs * spacing)}px`;
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  g.fillText(text, 20, fs * 0.86);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(height * cv.width / cv.height, height), mat);
  mesh.frustumCulled = false; mesh.renderOrder = 2;
  mesh.userData.w = height * cv.width / cv.height;
  return mesh;
}

// ---------------------------------------------------------------- mirror-ball rays
// Thin shafts of light thrown by the facets of the dancer's body, and the spots they make where they land.
export class Rays {
  constructor(max = 260) {
    this.max = max;
    const geo = new THREE.CylinderGeometry(0.0, 1.0, 1, 8, 1, true);
    geo.translate(0, -0.5, 0);
    this.rayMat = new THREE.ShaderMaterial({
      vertexShader: `varying vec3 vN; varying vec3 vV; varying float vH; varying vec3 vC;
        void main(){ vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz);
          vH = -position.y; vC = instanceColor; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; varying float vH; varying vec3 vC;
        void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 1.6) * (1.0 - vH) * (1.0 - vH) * smoothstep(0.0, 0.03, vH);
          gl_FragColor = vec4(vC * a, 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
    });
    this.rays = new THREE.InstancedMesh(geo, this.rayMat, max);
    this.rays.frustumCulled = false; this.rays.renderOrder = 6;
    this.rays.setColorAt(0, _c.setRGB(0, 0, 0));
    const sg = new THREE.CircleGeometry(1, 24);
    this.spotMat = new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vP; varying vec3 vC; void main(){ vP = position.xy; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vP; varying vec3 vC; void main(){ float r = length(vP); float a = smoothstep(1.0, 0.25, r); gl_FragColor = vec4(vC * a * a, 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.spots = new THREE.InstancedMesh(sg, this.spotMat, max);
    this.spots.frustumCulled = false; this.spots.renderOrder = 3;
    this.spots.setColorAt(0, _c.setRGB(0, 0, 0));
    this.group = new THREE.Group();
    this.group.add(this.rays, this.spots);
    this.nr = 0; this.ns = 0;
    this._d = new THREE.Vector3(); this._r = new THREE.Vector3(); this._up = new THREE.Vector3(0, -1, 0);
  }
  begin() { this.nr = 0; this.ns = 0; }
  ray(from, dir, len, width, color, k) {
    if (this.nr >= this.max) return;
    _q.setFromUnitVectors(this._up, dir);
    _m.compose(from, _q, _s.set(width, len, width));
    this.rays.setMatrixAt(this.nr, _m);
    this.rays.setColorAt(this.nr, _c.setRGB(color[0] * k, color[1] * k, color[2] * k));
    this.nr++;
  }
  // axis: 'y' = on the floor, 'z' = on a wall facing +z
  spot(pos, axis, radius, color, k) {
    if (this.ns >= this.max) return;
    if (axis === 'y') _q.setFromAxisAngle(_s.set(1, 0, 0), -Math.PI / 2); else _q.identity();
    _m.compose(pos, _q, _s.set(radius, radius, radius));
    this.spots.setMatrixAt(this.ns, _m);
    this.spots.setColorAt(this.ns, _c.setRGB(color[0] * k, color[1] * k, color[2] * k));
    this.ns++;
  }
  end() {
    this.rays.count = this.nr; this.spots.count = this.ns;
    this.rays.instanceMatrix.needsUpdate = true; this.spots.instanceMatrix.needsUpdate = true;
    this.rays.instanceColor.needsUpdate = true; this.spots.instanceColor.needsUpdate = true;
  }
  // Reflect each lamp off each facet. lamps: [{p: Vector3, c: [r,g,b], k}], opts: {rays, floor, wallZ, len}
  cast(facets, lamps, o) {
    const d = this._d, r = this._r, hit = _p;
    for (const f of facets) {
      for (const L of lamps) {
        d.subVectors(f.c, L.p).normalize();
        const facing = -d.dot(f.n);
        if (facing < 0.30) continue;
        r.copy(d).addScaledVector(f.n, 2 * facing);          // mirror reflection
        const k = L.k * Math.min(1, (facing - 0.30) * 2.4) * (0.55 + 0.45 * f.rnd);
        let len = o.len * (0.6 + 0.8 * f.rnd);
        // where it lands
        if (o.floor && r.y < -0.08) {
          const tl = f.c.y / -r.y;
          if (tl < 14) { hit.copy(f.c).addScaledVector(r, tl); hit.y = 0.006; this.spot(hit, 'y', 0.05 + 0.035 * tl, L.c, k * o.floor / (1 + 0.12 * tl)); len = Math.min(len, tl); }
        }
        if (o.wallZ !== undefined && r.z < -0.15) {
          const tl = (o.wallZ - f.c.z) / r.z;
          hit.copy(f.c).addScaledVector(r, tl);
          if (tl < 16 && hit.y > 0.1 && hit.y < 8 && Math.abs(hit.x) < 14) { hit.z = o.wallZ; this.spot(hit, 'z', 0.06 + 0.04 * tl, L.c, k * o.wall / (1 + 0.10 * tl)); len = Math.min(len, tl); }
        }
        if (o.rays > 0) this.ray(f.c, r, len, 0.012 + 0.008 * len, L.c, k * o.rays);
      }
    }
  }
}
