// Renderer, environment light, floor reflection (two-pass) and a small
// hand-written post chain: bloom, chromatic fringe, vignette, grain, tone map.
import * as THREE from "three";

export const W = 1920, H = 1080;

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the last pass encodes sRGB itself
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.autoClear = false;
document.body.appendChild(renderer.domElement);

export const overlay = document.createElement("canvas");
overlay.width = W; overlay.height = H;
document.body.appendChild(overlay);
export const g2 = overlay.getContext("2d");

// ---------- environment (studio strips), prefiltered once ----------
export function makeEnvironment() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x020203);
  const strip = (w, h, col, k, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); s.add(m);
  };
  strip(8, 3, 0xffffff, 7, [0, 9, 0], [Math.PI / 2, 0, 0]);
  strip(1.2, 9, 0xffd9a0, 9, [-9, 2, 2], [0, Math.PI / 2, 0]);
  strip(1.2, 9, 0xa8c8ff, 7, [9, 2, -2], [0, -Math.PI / 2, 0]);
  strip(5, 0.8, 0xffffff, 5, [0, 3, -9], [0, 0, 0]);
  strip(0.8, 6, 0xffe2b8, 4, [4, 2, 9], [0, Math.PI, 0]);
  strip(0.8, 6, 0xffe2b8, 4, [-4, 2, 9], [0, Math.PI, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.03);
  pm.dispose();
  return rt.texture;
}

// ---------- post ----------
const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
export const rtMain = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
const LEVELS = 5;
const rtA = [], rtB = [];
for (let i = 0; i < LEVELS; i++) {
  const w = W >> (i + 1), h = H >> (i + 1);
  rtA.push(new THREE.WebGLRenderTarget(w, h, rtOpts));
  rtB.push(new THREE.WebGLRenderTarget(w, h, rtOpts));
}
const quadScene = new THREE.Scene();
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
quadScene.add(quad);
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const shader = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
const mBright = shader(`varying vec2 vUv; uniform sampler2D tex; uniform float th;
  void main(){ vec3 c = min(texture2D(tex, vUv).rgb, vec3(40.0)); float l = max(c.r, max(c.g, c.b));
    float k = smoothstep(th, th + 0.9, l); gl_FragColor = vec4(c * k, 1.0); }`, { tex: { value: null }, th: { value: 0.9 } });
const mBlur = shader(`varying vec2 vUv; uniform sampler2D tex; uniform vec2 dir;
  void main(){ vec3 c = texture2D(tex, vUv).rgb * 0.227027;
    c += (texture2D(tex, vUv + dir * 1.3846).rgb + texture2D(tex, vUv - dir * 1.3846).rgb) * 0.316216;
    c += (texture2D(tex, vUv + dir * 3.2308).rgb + texture2D(tex, vUv - dir * 3.2308).rgb) * 0.070270;
    gl_FragColor = vec4(c, 1.0); }`, { tex: { value: null }, dir: { value: new THREE.Vector2() } });
const mCopy = shader(`varying vec2 vUv; uniform sampler2D tex; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb, 1.0); }`, { tex: { value: null } });
const mFinal = shader(`varying vec2 vUv; uniform sampler2D tex; uniform sampler2D b0; uniform sampler2D b1; uniform sampler2D b2; uniform sampler2D b3; uniform sampler2D b4;
  uniform float bloom; uniform float exposure; uniform float seed; uniform float fringe; uniform float vig; uniform float grain; uniform vec3 tint; uniform float flash; uniform float sat; uniform float fade;
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  void main(){
    vec2 d = vUv - 0.5; float r2 = dot(d, d);
    vec2 off = d * r2 * fringe;
    vec3 c = vec3(texture2D(tex, vUv + off).r, texture2D(tex, vUv).g, texture2D(tex, vUv - off).b);
    vec3 bl = texture2D(b0, vUv).rgb * 0.9 + texture2D(b1, vUv).rgb * 0.8 + texture2D(b2, vUv).rgb * 0.7 + texture2D(b3, vUv).rgb * 0.6 + texture2D(b4, vUv).rgb * 0.5;
    c += bl * bloom;
    c *= exposure * tint;
    c *= 1.0 - vig * smoothstep(0.08, 0.6, r2);
    c += flash;
    c = aces(c);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, sat);
    c = pow(c, vec3(1.0 / 2.2));
    float n = hash(gl_FragCoord.xy + seed * 91.7) - 0.5;
    c += n * grain;
    c *= fade;
    gl_FragColor = vec4(c, 1.0);
  }`, {
  tex: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null },
  bloom: { value: 0.35 }, exposure: { value: 1.0 }, seed: { value: 0 }, fringe: { value: 0.012 }, vig: { value: 0.75 }, grain: { value: 0.035 },
  tint: { value: new THREE.Vector3(1, 1, 1) }, flash: { value: 0 }, sat: { value: 1.0 }, fade: { value: 1.0 },
});
export const post = mFinal.uniforms;
export const bright = mBright.uniforms;

function pass(mat, target) {
  quad.material = mat;
  renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam);
}

// scene: THREE.Scene; world: group that is flipped for the floor reflection;
// floor: the glossy floor mesh (hidden while the reflection is drawn).
export function renderFrame(scene, camera, world, floor, reflect) {
  renderer.setRenderTarget(rtMain);
  renderer.setClearColor(scene.userData.clear || 0x000000, 1);
  renderer.clear(true, true, true);
  if (reflect && floor) {
    floor.visible = false;
    world.scale.y = -1; world.updateMatrixWorld(true);
    renderer.render(scene, camera);
    renderer.clearDepth();
    world.scale.y = 1; world.updateMatrixWorld(true);
    floor.visible = true;
  }
  renderer.render(scene, camera);
  mBright.uniforms.tex.value = rtMain.texture;
  pass(mBright, rtA[0]);
  for (let i = 0; i < LEVELS; i++) {
    const w = rtA[i].width, h = rtA[i].height;
    mBlur.uniforms.tex.value = rtA[i].texture; mBlur.uniforms.dir.value.set(1 / w, 0); pass(mBlur, rtB[i]);
    mBlur.uniforms.tex.value = rtB[i].texture; mBlur.uniforms.dir.value.set(0, 1 / h); pass(mBlur, rtA[i]);
    if (i + 1 < LEVELS) { mCopy.uniforms.tex.value = rtA[i].texture; pass(mCopy, rtA[i + 1]); }
  }
  mFinal.uniforms.tex.value = rtMain.texture;
  for (let i = 0; i < LEVELS; i++) mFinal.uniforms["b" + i].value = rtA[i].texture;
  pass(mFinal, null);
}
