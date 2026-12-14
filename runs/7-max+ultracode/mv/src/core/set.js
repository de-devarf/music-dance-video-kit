// Set pieces shared by the scenes: the art-deco "xxxx xxxx xx xxxx", the mirror floor's markings, light beams,
// drifting gold dust, and the puppet strings. All of them follow the two mirror passes (see stage.js).
import * as THREE from "three";
import { Layer, PAL, solidMaterial, solidMesh } from "./paper.js";
import { TAU, hash, clamp, hexToRgb } from "./util.js";

/**
 * The back wall: a stepped deco arch (a giant mirror frame) with a rising sunburst, in gold foil line work on
 * nothing (the void shows through). Returns a Layer; put it behind the action: wall.group.position.set(0, h/2, -6).
 *   rays 0..1 how much of the sunburst is drawn (animate it to "switch the room on");  arch 0..1 same for the frame
 */
export function makeDecoWall(stage, { w = 26, h = 13, px = 2048 } = {}) {
  const L = new Layer(stage, { w, h, pxW: px, pxH: Math.round(px * h / w), mode: "alpha", lit: 0 });
  L.paint = ({ rays = 1, arch = 1, flutes = 1, glow = 0 } = {}) => L.draw((g) => {
    const y0 = -h / 2;
    g.lineCap = "butt"; g.lineJoin = "miter";
    // sunburst from the foot of the wall
    const n = 44;
    g.strokeStyle = PAL.gold;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = Math.PI * (0.04 + 0.92 * u);
      const k = clamp(rays * 1.6 - Math.abs(u - 0.5) * 1.2);
      if (k <= 0) continue;
      const r0 = 1.9, r1 = (i % 2 ? 6.1 : 7.4) * (0.35 + 0.65 * k);
      g.lineWidth = i % 2 ? 0.022 : 0.04;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, y0 + Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, y0 + Math.sin(a) * r1); g.stroke();
    }
    for (const [r, lw] of [[1.9, 0.06], [1.62, 0.02], [7.75, 0.03], [8.0, 0.075]]) {
      if (rays < 0.5 && r > 2) continue;
      g.lineWidth = lw; g.beginPath(); g.arc(0, y0, r, 0, Math.PI); g.stroke();
    }
    // stepped arch
    if (arch > 0) {
      g.globalAlpha = clamp(arch);
      const step = (x, top, lw) => {
        g.lineWidth = lw; g.beginPath();
        g.moveTo(-x, y0); g.lineTo(-x, top - 2.2); g.lineTo(-x + 1.0, top - 2.2); g.lineTo(-x + 1.0, top - 1.1); g.lineTo(-x + 2.0, top - 1.1); g.lineTo(-x + 2.0, top);
        g.lineTo(x - 2.0, top); g.lineTo(x - 2.0, top - 1.1); g.lineTo(x - 1.0, top - 1.1); g.lineTo(x - 1.0, top - 2.2); g.lineTo(x, top - 2.2); g.lineTo(x, y0); g.stroke();
      };
      step(9.0, y0 + 11.2, 0.085); step(9.32, y0 + 11.52, 0.026); step(8.68, y0 + 10.88, 0.026);
      g.globalAlpha = 1;
    }
    // fluted side panels
    if (flutes > 0) {
      g.globalAlpha = clamp(flutes); g.lineWidth = 0.024;
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
        const x = s * (9.9 + i * 0.36), top = y0 + 11.8 - i * 0.55;
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x, top); g.stroke();
        g.beginPath(); g.moveTo(x - 0.12, top); g.lineTo(x, top + 0.2); g.lineTo(x + 0.12, top); g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (glow > 0) {                 // a warm bloom of light at the foot of the wall (not foil: flat gold light)
      const gr = g.createRadialGradient(0, y0, 0.2, 0, y0, 7.5);
      gr.addColorStop(0, `rgba(255,205,120,${0.5 * glow})`); gr.addColorStop(1, "rgba(255,205,120,0)");
      g.fillStyle = gr; g.fillRect(-w / 2, y0, w, h);
    }
  });
  L.paint();
  return L;
}

/**
 * Floor markings: gold rays fanning out from the foot of the wall, lying on the mirror floor. Returns a Layer
 * already laid flat; add L.group to your root and set L.group.position.z to the wall's z.
 */
export function makeFloorRays(stage, { size = 30, px = 2048 } = {}) {
  const L = new Layer(stage, { w: size, h: size, pxW: px, pxH: px, mode: "alpha", lit: 0 });
  L.mesh.rotation.x = -Math.PI / 2;
  L.group.position.y = 0.002;
  L.show("upright");                 // the markings lie on the mirror: they are not reflected in it
  L.opacity = 0.55;
  L.paint = ({ amount = 1 } = {}) => L.draw((g) => {
    g.strokeStyle = PAL.gold;
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (i / n), r1 = size * 0.5 * (0.35 + 0.65 * amount);
      g.lineWidth = i % 2 ? 0.014 : 0.03;
      // canvas y up = away from the camera after the rotation; rays must come TOWARD the camera: use -sin
      g.beginPath(); g.moveTo(Math.cos(a) * 1.9, -Math.sin(a) * 1.9); g.lineTo(Math.cos(a) * r1, -Math.sin(a) * r1); g.stroke();
    }
    g.lineWidth = 0.06; g.beginPath(); g.arc(0, 0, 1.9, Math.PI, TAU); g.stroke();
    for (const r of [4.5, 8]) { g.lineWidth = 0.016; g.beginPath(); g.arc(0, 0, r, Math.PI, TAU); g.stroke(); }
    // fade toward the edges so that the sheet has no visible border
    const gr = g.createRadialGradient(0, 0, size * 0.18, 0, 0, size * 0.5);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out"; g.fillStyle = gr; g.fillRect(-size / 2, -size / 2, size, size);
  });
  L.paint();
  return L;
}

/**
 * A soft cone of light (additive). Returns a Layer w x h whose bright apex is at the TOP centre:
 * put the top at the lamp and let it fall to the floor. color is a hex string.
 */
export function makeBeam(stage, { w = 5, h = 9, color = "#ffd58a", px = 512 } = {}) {
  const L = new Layer(stage, { w, h, pxW: px, pxH: Math.round(px * h / w), mode: "add", lit: 0, foil: 0, twin: 0.85 });
  L.drawPx((g, W, H) => {
    const [r, gr, b] = hexToRgb(color).map((v) => Math.round(v * 255));
    for (let i = 0; i < 40; i++) {
      const u = i / 39, half = (0.06 + 0.44 * u) * W, y = u * H;
      const grad = g.createLinearGradient(W / 2 - half, 0, W / 2 + half, 0);
      const a = 0.5 * (1 - u) * (1 - u) + 0.05;
      grad.addColorStop(0, `rgba(${r},${gr},${b},0)`); grad.addColorStop(0.5, `rgba(${r},${gr},${b},${a})`); grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = grad; g.fillRect(W / 2 - half, y, half * 2, H / 39 + 1);
    }
  });
  return L;
}

/**
 * Gold dust drifting up through a box. count flecks; box = [w, h, d] centred on x and z, standing on the floor.
 * Returns { points (THREE.Points - add it to your root), material }. Set material.uniforms.uAmount (0..1)
 * and uGain. Motion is a pure function of the shared time.
 */
export function makeDust(stage, { count = 500, box = [18, 9, 14], size = 0.05, seed = 1, color = PAL.gold } = {}) {
  const pos = new Float32Array(count * 3), rnd = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    pos.set([(hash(i, seed, 1) - 0.5) * box[0], hash(i, seed, 2) * box[1], (hash(i, seed, 3) - 0.5) * box[2]], i * 3);
    rnd.set([hash(i, seed, 4), hash(i, seed, 5), hash(i, seed, 6), hash(i, seed, 7)], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 4));
  const u = stage.uniforms, lin = hexToRgb(color).map((v) => Math.pow(v, 2.2));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: u.uTime, uTwinPass: u.uTwinPass, uPassGain: u.uPassGain, uAmount: { value: 1 }, uGain: { value: 1.6 },
      uSize: { value: size }, uBoxH: { value: box[1] }, uColor: { value: new THREE.Vector3(...lin) }, uScale: { value: stage.H } },
    vertexShader: `uniform float uTime, uSize, uBoxH, uScale; attribute vec4 aRnd; varying float vA;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.06 + aRnd.x * 0.16), uBoxH);
        p.x += sin(uTime * (0.3 + aRnd.y) + aRnd.z * 6.283) * 0.25;
        p.z += cos(uTime * (0.25 + aRnd.w) + aRnd.x * 6.283) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * (1.5 + aRnd.z * 4.0) + aRnd.w * 6.283);
        vA = tw * smoothstep(0.0, 0.8, p.y) * smoothstep(uBoxH, uBoxH - 1.5, p.y) * smoothstep(1.5, 4.0, -mv.z);
        gl_PointSize = min(uScale * 0.012, uSize * (0.5 + aRnd.w) * uScale * projectionMatrix[1][1] / max(0.1, -mv.z) * 0.5);
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTwinPass, uPassGain, uAmount, uGain; varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);
        float a = smoothstep(0.25, 0.0, d) * vA * uAmount;
        vec3 col = mix(uColor, vec3(0.45, 0.65, 1.0), uTwinPass) * uGain * uPassGain;
        gl_FragColor = vec4(col * a, a);
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.onBeforeRender = () => { material.uniformsNeedUpdate = true; };
  return { points, material };
}

const _cyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
_cyl.translate(0, 0.5, 0);
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
/**
 * Straight strings / rods between pairs of points, e.g. the puppet's strings.
 *   const S = new Strings(stage, 4, { radius: 0.007, color: PAL.gold, gain: 1.6 });  root.add(S.group);
 *   S.set(i, fromVec3, toVec3, visible = true)       // points in the space of the object you added S.group to
 * To cut a string, animate its end point or hide it.
 */
export class Strings {
  constructor(stage, count, { radius = 0.007, color = PAL.gold, gain = 1.5 } = {}) {
    this.group = new THREE.Group(); this.radius = radius;
    this.material = solidMaterial(stage, { color, gain });
    this.items = [];
    for (let i = 0; i < count; i++) { const m = solidMesh(_cyl, this.material); this.group.add(m); this.items.push(m); }
  }
  set(i, a, b, visible = true) {
    const m = this.items[i];
    m.visible = visible;
    if (!visible) return;
    _d.copy(b).sub(a);
    const len = _d.length();
    m.position.copy(a);
    m.scale.set(this.radius, Math.max(1e-4, len), this.radius);
    m.quaternion.setFromUnitVectors(_up, _d.normalize());
  }
}
