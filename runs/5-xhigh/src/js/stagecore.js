// Stage building blocks: the glossy floor with a true planar reflection, the backdrop dome, glow cards and
// light beams. Everything writes linear HDR values (the film does tone mapping).
import * as THREE from "three";

// ---- Floor -----------------------------------------------------------------------------------------------------
const FLOOR_VERT = /* glsl */ `
uniform mat4 uTexMat;
varying vec4 vRefl; varying vec3 vWorld;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz; vRefl = uTexMat * wp;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FLOOR_FRAG = /* glsl */ `
uniform sampler2D tRefl;
uniform vec3 uBase, uFogColor, uLineColor, uBaseB;
uniform float uReflect, uRough, uFogDensity, uAspect, uBoard, uTile, uLine, uF0, uRipple, uTime;
uniform vec4 uPool[4];       // x, z, radius, intensity
uniform vec3 uPoolColor[4];
uniform vec4 uHole;          // x0, z0, x1, z1: a rectangle where the floor is open (grave); zero size = none
varying vec4 vRefl; varying vec3 vWorld;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  if (vWorld.x > uHole.x && vWorld.x < uHole.z && vWorld.z > uHole.y && vWorld.z < uHole.w) discard;
  vec3 V = cameraPosition - vWorld;
  float dist = length(V);
  V /= dist;
  float ndv = clamp(V.y, 0.0, 1.0);
  vec3 base = uBase;
  float rough = uRough, refl = uReflect;
  float line = 0.0;
  if (uBoard > 0.0) {
    vec2 g = vWorld.xz / uTile;
    vec2 cell = floor(g);
    float chk = mod(cell.x + cell.y, 2.0);
    vec2 f = abs(fract(g) - 0.5);
    float d = (0.5 - max(f.x, f.y)) * uTile;           // metres to the nearest tile edge
    float aa = fwidth(d) + 1e-4;
    line = (1.0 - smoothstep(uLine - aa, uLine + aa, d)) * uBoard;
    base = mix(base, mix(uBase, uBaseB, chk), uBoard);
    refl *= mix(1.0, mix(1.0, 0.45, chk), uBoard);
    rough *= mix(1.0, mix(1.0, 2.2, chk), uBoard);
  }
  vec2 uv = vRefl.xy / vRefl.w;
  if (uRipple > 0.0) uv += vec2(sin(vWorld.z * 9.0 + uTime * 2.0), cos(vWorld.x * 7.0 - uTime * 1.6)) * 0.004 * uRipple;
  // Rough reflection: a small golden-angle disc of taps, wider the farther the floor point is from the camera.
  float rad = rough * (0.25 + 0.75 * clamp(dist / 12.0, 0.0, 1.0));
  vec3 acc = vec3(0.0);
  float rot = hash(gl_FragCoord.xy) * 6.2831;
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / 10.0) * rad;
    float a = fi * 2.39996 + rot;
    acc += min(texture2D(tRefl, uv + vec2(cos(a), sin(a) * uAspect) * r).rgb, vec3(6.0));
  }
  acc /= 10.0;
  float fres = uF0 + (1.0 - uF0) * pow(1.0 - ndv, 4.0);
  vec3 col = base;
  for (int i = 0; i < 4; i++) {
    float r = length(vWorld.xz - uPool[i].xy) / max(uPool[i].z, 1e-3);
    col += uPoolColor[i] * uPool[i].w * exp(-r * r * 2.2) * (0.35 + 0.65 * base.g * 12.0);
  }
  col += acc * fres * refl;
  col = mix(col, uLineColor, line * 0.9);
  float fog = 1.0 - exp(-dist * dist * uFogDensity * uFogDensity);
  col = mix(col, uFogColor, fog);
  gl_FragColor = vec4(col, 1.0);
}`;

export class Floor {
  constructor(W, H, size = 240) {
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true, generateMipmaps: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.vcam = new THREE.PerspectiveCamera();
    this.vcam.matrixAutoUpdate = true;
    this.uniforms = {
      tRefl: { value: this.rt.texture }, uTexMat: { value: new THREE.Matrix4() },
      uBase: { value: new THREE.Color(0.006, 0.006, 0.008) }, uBaseB: { value: new THREE.Color(0.02, 0.018, 0.016) },
      uFogColor: { value: new THREE.Color(0, 0, 0) }, uLineColor: { value: new THREE.Color(1.0, 0.71, 0.29) },
      uReflect: { value: 0.9 }, uRough: { value: 0.0035 }, uFogDensity: { value: 0.03 }, uAspect: { value: W / H },
      uBoard: { value: 0 }, uTile: { value: 2 }, uLine: { value: 0.012 }, uF0: { value: 0.1 }, uRipple: { value: 0 }, uTime: { value: 0 },
      uPool: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) },
      uPoolColor: { value: [0, 1, 2, 3].map(() => new THREE.Color(1, 1, 1)) },
      uHole: { value: new THREE.Vector4(0, 0, 0, 0) },
    };
    const geo = new THREE.PlaneGeometry(size, size);
    geo.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG }));
    this.mesh.frustumCulled = false;
    this.clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.003)];
    this.hide = [];           // extra objects to hide during the reflection pass
    this._p = new THREE.Vector3(); this._t = new THREE.Vector3(); this._u = new THREE.Vector3();
    this.bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  }

  setPool(i, x, z, radius, intensity, color) {
    this.uniforms.uPool.value[i].set(x, z, radius, intensity);
    if (color) this.uniforms.uPoolColor.value[i].setRGB(color[0], color[1], color[2]);
  }
  clearPools() { for (const p of this.uniforms.uPool.value) p.w = 0; }

  renderReflection(renderer, scene, camera) {
    camera.updateMatrixWorld();
    const p = this._p.setFromMatrixPosition(camera.matrixWorld);
    if (p.y <= 0.01 || !this.mesh.visible) return;
    const v = this.vcam;
    this._t.set(0, 0, -1).applyQuaternion(camera.quaternion).add(p);
    this._u.set(0, 1, 0).applyQuaternion(camera.quaternion);
    v.position.set(p.x, -p.y, p.z);
    v.up.set(this._u.x, -this._u.y, this._u.z);
    v.lookAt(this._t.x, -this._t.y, this._t.z);
    v.updateMatrixWorld();
    v.projectionMatrix.copy(camera.projectionMatrix);
    v.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    this.uniforms.uTexMat.value.copy(this.bias).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    this.mesh.visible = false;
    const vis = this.hide.map((o) => o.visible);
    this.hide.forEach((o) => { o.visible = false; });
    const oldClip = renderer.clippingPlanes;
    renderer.clippingPlanes = this.clip;
    renderer.setRenderTarget(this.rt);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, v);
    renderer.clippingPlanes = oldClip;
    this.hide.forEach((o, i) => { o.visible = vis[i]; });
    this.mesh.visible = true;
  }
}

// ---- Backdrop dome ---------------------------------------------------------------------------------------------
const DOME_FRAG = /* glsl */ `
uniform vec3 uTop, uHorizon;
uniform vec4 uGlowDir[3];     // xyz direction, w sharpness
uniform vec3 uGlowColor[3];
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.45, abs(d.y)));
  for (int i = 0; i < 3; i++) col += uGlowColor[i] * pow(max(dot(d, normalize(uGlowDir[i].xyz)), 0.0), uGlowDir[i].w);
  gl_FragColor = vec4(col, 1.0);
}`;
export class Dome {
  constructor() {
    this.uniforms = {
      uTop: { value: new THREE.Color(0, 0, 0) }, uHorizon: { value: new THREE.Color(0, 0, 0) },
      uGlowDir: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, -1, 8)) },
      uGlowColor: { value: [0, 1, 2].map(() => new THREE.Color(0, 0, 0)) },
    };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vDir; void main(){ vDir = (modelMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }",
      fragmentShader: DOME_FRAG }));
    this.mesh.renderOrder = -10;
    this.mesh.frustumCulled = false;
  }
  set(top, horizon) { this.uniforms.uTop.value.setRGB(...top); this.uniforms.uHorizon.value.setRGB(...horizon); }
  glow(i, dir, sharp, color) {
    this.uniforms.uGlowDir.value[i].set(dir[0], dir[1], dir[2], sharp);
    this.uniforms.uGlowColor.value[i].setRGB(color[0], color[1], color[2]);
  }
  clearGlows() { for (const c of this.uniforms.uGlowColor.value) c.setRGB(0, 0, 0); }
}

// ---- Glow card: an additive soft disc that always faces the camera ------------------------------------------------
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uPower, uRay;
varying vec2 vUv;
void main() {
  vec2 c = vUv - 0.5; float r = length(c) * 2.0;
  float a = pow(max(1.0 - r, 0.0), uPower);
  if (uRay > 0.0) { float s = max(1.0 - abs(c.y) * 40.0, 0.0) * max(1.0 - abs(c.x) * 2.0, 0.0); a += s * s * uRay; }
  gl_FragColor = vec4(uColor * a, 1.0);
}`;
export class Glow {
  constructor(size = 1, power = 2.5) {
    this.uniforms = { uColor: { value: new THREE.Color(1, 1, 1) }, uPower: { value: power }, uRay: { value: 0 } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 sc = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); mv.xy += position.xy * sc; gl_Position = projectionMatrix * mv; }",
      fragmentShader: GLOW_FRAG }));
    this.mesh.scale.set(size, size, 1);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
  }
  set(pos, size, color, intensity = 1) {
    this.mesh.position.set(pos[0], pos[1], pos[2]);
    if (Array.isArray(size)) this.mesh.scale.set(size[0], size[1], 1); else this.mesh.scale.set(size, size, 1);
    this.uniforms.uColor.value.setRGB(color[0] * intensity, color[1] * intensity, color[2] * intensity);
    this.mesh.visible = intensity > 0.0005;
  }
}

// ---- Light beam: an additive cone that fades along its length and toward its silhouette ---------------------------
const BEAM_VERT = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying float vH;
void main() {
  vH = uv.y;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const BEAM_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uFall;
varying vec3 vN; varying vec3 vV; varying float vH;
void main() {
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
  float along = pow(vH, uFall);
  gl_FragColor = vec4(uColor * edge * along, 1.0);
}`;
export class Beam {
  // The cone's apex is at the lamp; it opens downward along -y by default.
  constructor(length = 8, radius = 1.6) {
    const geo = new THREE.ConeGeometry(radius, length, 48, 1, true);
    geo.translate(0, -length / 2, 0);
    this.uniforms = { uColor: { value: new THREE.Color(1, 1, 1) }, uFall: { value: 1.6 } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.mesh.renderOrder = 15;
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
  }
  set(from, to, color, intensity = 1) {
    this.mesh.position.set(from[0], from[1], from[2]);
    this._a.set(0, -1, 0); this._b.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();
    this.mesh.quaternion.setFromUnitVectors(this._a, this._b);
    this.uniforms.uColor.value.setRGB(color[0] * intensity, color[1] * intensity, color[2] * intensity);
    this.mesh.visible = intensity > 0.0005;
  }
}
