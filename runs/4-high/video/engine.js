// Renderer, render passes (floor reflection, mirror world), bloom and the final composite.
import * as THREE from "three";

export const W = 1920, H = 1080;

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: false });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.localClippingEnabled = false;
renderer.autoClear = true;
document.body.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
export const world = new THREE.Group();
scene.add(world);
export const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 200);

// Layers: 0 = drawn in every pass, 1 = real side only, 2 = mirror side only.
export const L_BOTH = 0, L_REAL = 1, L_MIRROR = 2;
export function setLayer(obj, layer) {
  obj.traverse((o) => o.layers.set(layer));
  return obj;
}

function rt(w, h, samples, depth = true) {
  const t = new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, samples, depthBuffer: depth,
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  });
  t.texture.generateMipmaps = false;
  return t;
}
const rtMain = rt(W, H, 4);
const rtFloor = rt(W, H, 2);       // real world mirrored in the floor
const rtMirror = rt(W, H, 4);      // mirror world
const rtMirrorFloor = rt(W, H, 2); // mirror world mirrored in the floor

// ---------- shared uniforms for materials that sample a pass by screen position ----------
export const floorUniforms = { tRefl: { value: rtFloor.texture }, uRes: { value: new THREE.Vector2(W, H) },
  uReflStrength: { value: 0.5 }, uReflBlur: { value: 1.5 }, uReflTint: { value: new THREE.Color(1, 1, 1) } };
export const mirrorUniforms = { tMirror: { value: rtMirror.texture }, uRes: { value: new THREE.Vector2(W, H) } };

// Adds a screen-space planar reflection to a standard material (used by floors).
export function makeReflective(material, fresnelPower = 2.0) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, floorUniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D tRefl; uniform vec2 uRes; uniform float uReflStrength; uniform float uReflBlur; uniform vec3 uReflTint;`)
      .replace("#include <opaque_fragment>", `
        {
          vec2 suv = gl_FragCoord.xy / uRes;
          vec3 vdir = normalize(vViewPosition);
          float fres = pow(1.0 - clamp(dot(normalize(vNormal), vdir), 0.0, 1.0), ${fresnelPower.toFixed(2)});
          float dist = length(vViewPosition);
          vec2 px = uReflBlur * 0.8 / uRes;
          vec3 acc = vec3(0.0); float wsum = 0.0;
          for (int i = -3; i <= 3; i++) {
            for (int j = -4; j <= 4; j++) {
              float w = exp(-float(i * i) * 0.2 - float(j * j) * 0.14);
              acc += texture2D(tRefl, suv + vec2(float(i) * 1.5, float(j) * 1.7) * px).rgb * w; wsum += w;
            }
          }
          vec3 refl = acc / wsum;
          outgoingLight += refl * uReflTint * uReflStrength * (0.35 + 0.65 * fres);
        }
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "reflective" + fresnelPower;
  return material;
}

// ---------- fullscreen helpers ----------
const fsScene = new THREE.Scene();
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsGeo = new THREE.BufferGeometry();
fsGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
fsGeo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const fsMesh = new THREE.Mesh(fsGeo);
fsMesh.frustumCulled = false;
fsScene.add(fsMesh);
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
function fsMat(frag, uniforms) {
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
}
function fsPass(mat, target) {
  fsMesh.material = mat;
  renderer.setRenderTarget(target);
  renderer.render(fsScene, fsCam);
}

// ---------- bloom ----------
const LEVELS = 6;
const bloomRT = [];
for (let i = 0; i < LEVELS; i++) bloomRT.push(rt(W >> (i + 1), H >> (i + 1), 0, false));
const bloomUp = [];
for (let i = 0; i < LEVELS - 1; i++) bloomUp.push(rt(W >> (i + 1), H >> (i + 1), 0, false));

const matBright = fsMat(`
  varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee;
  vec3 pre(vec3 c){ float br = max(c.r, max(c.g, c.b)); float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-4); float contrib = max(soft, br - uThreshold) / max(br, 1e-4); return min(c * contrib, vec3(30.0)); }
  void main(){
    vec3 c = vec3(0.0);
    c += pre(texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb);
    c += pre(texture2D(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb);
    c += pre(texture2D(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb);
    c += pre(texture2D(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb);
    c *= 0.25;
    if (!(c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0)) c = vec3(0.0);   // drop NaN
    gl_FragColor = vec4(c, 1.0);
  }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 1.0 }, uKnee: { value: 0.5 } });

const matDown = fsMat(`
  varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
  void main(){
    vec3 a = texture2D(tSrc, vUv + uTexel * vec2(-2.0,  2.0)).rgb; vec3 b = texture2D(tSrc, vUv + uTexel * vec2(0.0,  2.0)).rgb;
    vec3 c = texture2D(tSrc, vUv + uTexel * vec2( 2.0,  2.0)).rgb; vec3 d = texture2D(tSrc, vUv + uTexel * vec2(-2.0, 0.0)).rgb;
    vec3 e = texture2D(tSrc, vUv).rgb;                              vec3 f = texture2D(tSrc, vUv + uTexel * vec2( 2.0, 0.0)).rgb;
    vec3 g = texture2D(tSrc, vUv + uTexel * vec2(-2.0, -2.0)).rgb; vec3 h = texture2D(tSrc, vUv + uTexel * vec2(0.0, -2.0)).rgb;
    vec3 i = texture2D(tSrc, vUv + uTexel * vec2( 2.0, -2.0)).rgb; vec3 j = texture2D(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb;
    vec3 k = texture2D(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb; vec3 l = texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
    vec3 m = texture2D(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb;
    vec3 o = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
    gl_FragColor = vec4(o, 1.0);
  }`, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });

const matUp = fsMat(`
  varying vec2 vUv; uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uTexel; uniform float uRadius;
  void main(){
    vec2 t = uTexel * uRadius;
    vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
    c += (texture2D(tSrc, vUv + vec2(-t.x, 0.0)).rgb + texture2D(tSrc, vUv + vec2(t.x, 0.0)).rgb
        + texture2D(tSrc, vUv + vec2(0.0, -t.y)).rgb + texture2D(tSrc, vUv + vec2(0.0, t.y)).rgb) * 2.0;
    c += texture2D(tSrc, vUv + vec2(-t.x, -t.y)).rgb + texture2D(tSrc, vUv + vec2(t.x, -t.y)).rgb
       + texture2D(tSrc, vUv + vec2(-t.x, t.y)).rgb + texture2D(tSrc, vUv + vec2(t.x, t.y)).rgb;
    gl_FragColor = vec4(c / 16.0 + texture2D(tAdd, vUv).rgb, 1.0);
  }`, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uRadius: { value: 1.0 } });

// ---------- final composite ----------
export const overlayCanvas = document.createElement("canvas");
overlayCanvas.width = W; overlayCanvas.height = H;
export const overlayCtx = overlayCanvas.getContext("2d");
const overlayTex = new THREE.CanvasTexture(overlayCanvas);
overlayTex.colorSpace = THREE.NoColorSpace;
overlayTex.minFilter = THREE.LinearFilter; overlayTex.generateMipmaps = false;

export const post = {
  exposure: 1.0, bloom: 0.9, bloomThreshold: 1.0, vignette: 0.35, grain: 0.035, ca: 0.0012,
  flip: 0, cold: 0, flash: 0, fade: 0, shakeX: 0, shakeY: 0, zoom: 1, roll: 0, letterbox: 0, sat: 1.0, contrast: 1.0,
  split: 0, tint: [1, 1, 1], invert: 0, overlayUnderFlash: 1,
};
export const POST_DEFAULT = { ...post, tint: [1, 1, 1] };

const matFinal = fsMat(`
  varying vec2 vUv;
  uniform sampler2D tScene, tBloom, tOverlay;
  uniform float uExposure, uBloom, uVignette, uGrain, uCA, uFlip, uCold, uFlash, uFade, uZoom, uRoll, uLetterbox, uSat, uContrast, uSeed, uSplit, uInvert;
  uniform vec2 uShake; uniform vec3 uTint;
  float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  vec3 aces(vec3 x){ const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0); }
  vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
  vec3 sampleScene(vec2 uv){ vec3 c = texture2D(tScene, uv).rgb; if (!(c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0)) c = vec3(0.0); return min(c, vec3(60.0)) + texture2D(tBloom, uv).rgb * uBloom; }
  void main(){
    vec2 uv = vUv;
    if (uFlip > 0.5) uv.x = 1.0 - uv.x;
    vec2 ovUv = uv;
    // camera-ish transform: zoom about the centre, roll, shake
    vec2 c = uv - 0.5; c.x *= 16.0 / 9.0;
    float cr = cos(uRoll), sr = sin(uRoll);
    c = mat2(cr, -sr, sr, cr) * c / uZoom; c.x *= 9.0 / 16.0;
    uv = c + 0.5 + uShake;
    vec2 dir = uv - 0.5;
    float ca = uCA * (0.4 + dot(dir, dir) * 4.0) + uSplit * 0.01;
    vec3 col;
    col.r = sampleScene(uv + dir * ca + vec2(uSplit * 0.006, 0.0)).r;
    col.g = sampleScene(uv).g;
    col.b = sampleScene(uv - dir * ca - vec2(uSplit * 0.006, 0.0)).b;
    col *= uExposure * uTint;
    // cold "other side of the glass" grade
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec3 cold = mix(vec3(0.03, 0.10, 0.14), vec3(0.8, 1.2, 1.35), smoothstep(0.0, 0.9, lum)) * (lum * 1.5 + 0.03);
    col = mix(col, cold, uCold);
    col = mix(vec3(lum), col, uSat);
    col = aces(col);
    col = toSRGB(col);
    col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);
    col = mix(col, 1.0 - col, uInvert);
    float vig = smoothstep(1.15, 0.25, length(dir * vec2(1.0, 0.8)) * 1.35);
    col *= mix(1.0, vig, uVignette);
    col *= 1.0 - uFade;
    // overlay graphics (display space)
    vec4 ov = texture2D(tOverlay, vec2(ovUv.x, ovUv.y));
    col = mix(col, ov.rgb, ov.a);
    col += uFlash;
    float lb = step(uLetterbox, vUv.y) * step(vUv.y, 1.0 - uLetterbox);
    col *= lb;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`, {
  tScene: { value: null }, tBloom: { value: null }, tOverlay: { value: overlayTex },
  uExposure: { value: 1 }, uBloom: { value: 1 }, uVignette: { value: 0.3 }, uGrain: { value: 0.03 }, uCA: { value: 0.001 },
  uFlip: { value: 0 }, uCold: { value: 0 }, uFlash: { value: 0 }, uFade: { value: 0 }, uZoom: { value: 1 }, uRoll: { value: 0 },
  uLetterbox: { value: 0 }, uSat: { value: 1 }, uContrast: { value: 1 }, uSeed: { value: 0 }, uSplit: { value: 0 }, uInvert: { value: 0 },
  uShake: { value: new THREE.Vector2() }, uTint: { value: new THREE.Vector3(1, 1, 1) },
});

// ---------- pass control ----------
const clipFloor = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
const clipMirror = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
export const passHooks = [];   // functions (passName) => void, called before every world pass

function renderWorld(target, { flipY = false, flipZ = false, mirrorZ = 0, name }) {
  world.scale.set(1, flipY ? -1 : 1, flipZ ? -1 : 1);
  world.position.set(0, 0, flipZ ? 2 * mirrorZ : 0);
  world.updateMatrixWorld(true);
  const planes = [];
  if (flipY) planes.push(clipFloor);
  if (flipZ) { clipMirror.constant = mirrorZ; planes.push(clipMirror); }
  renderer.clippingPlanes = planes;
  camera.layers.disableAll();
  camera.layers.enable(L_BOTH);
  camera.layers.enable(flipZ ? L_MIRROR : L_REAL);
  for (const h of passHooks) h(name, { flipY, flipZ });
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(scene, camera);
}

// env: { mirror: null | { z }, floorObjs: [objects hidden in floor-reflection passes], mirrorObjs: [the mirror glass] }
export function renderFrame(env) {
  const floorObjs = env.floorObjs || [], mirrorObjs = env.mirrorObjs || [];
  const show = (arr, v) => { for (const o of arr) o.visible = v; };
  const floorWas = floorObjs.map((o) => o.visible), mirWas = mirrorObjs.map((o) => o.visible);
  const restore = () => { floorObjs.forEach((o, i) => (o.visible = floorWas[i])); mirrorObjs.forEach((o, i) => (o.visible = mirWas[i])); };

  if (env.mirror) {
    const z = env.mirror.z;
    show(floorObjs, false); show(mirrorObjs, false);
    renderWorld(rtMirrorFloor, { flipY: true, flipZ: true, mirrorZ: z, name: "mirrorFloor" });
    restore(); show(mirrorObjs, false);
    floorUniforms.tRefl.value = rtMirrorFloor.texture;
    renderWorld(rtMirror, { flipZ: true, mirrorZ: z, name: "mirror" });
    restore(); show(floorObjs, false);
    mirrorUniforms.tMirror.value = rtMirrorFloor.texture;
    renderWorld(rtFloor, { flipY: true, name: "floor" });
    restore();
    floorUniforms.tRefl.value = rtFloor.texture;
    mirrorUniforms.tMirror.value = rtMirror.texture;
    renderWorld(rtMain, { name: "main" });
  } else {
    show(floorObjs, false);
    renderWorld(rtFloor, { flipY: true, name: "floor" });
    restore();
    floorUniforms.tRefl.value = rtFloor.texture;
    renderWorld(rtMain, { name: "main" });
  }
  renderer.clippingPlanes = [];
  world.scale.set(1, 1, 1); world.position.set(0, 0, 0); world.updateMatrixWorld(true);

  // bloom
  matBright.uniforms.tSrc.value = rtMain.texture;
  matBright.uniforms.uTexel.value.set(1 / W, 1 / H);
  matBright.uniforms.uThreshold.value = post.bloomThreshold;
  fsPass(matBright, bloomRT[0]);
  for (let i = 1; i < LEVELS; i++) {
    matDown.uniforms.tSrc.value = bloomRT[i - 1].texture;
    matDown.uniforms.uTexel.value.set(1 / bloomRT[i - 1].width, 1 / bloomRT[i - 1].height);
    fsPass(matDown, bloomRT[i]);
  }
  let src = bloomRT[LEVELS - 1];
  for (let i = LEVELS - 2; i >= 0; i--) {
    matUp.uniforms.tSrc.value = src.texture;
    matUp.uniforms.tAdd.value = bloomRT[i].texture;
    matUp.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
    fsPass(matUp, bloomUp[i]);
    src = bloomUp[i];
  }

  overlayTex.needsUpdate = true;
  const u = matFinal.uniforms;
  u.tScene.value = rtMain.texture; u.tBloom.value = src.texture;
  u.uExposure.value = post.exposure; u.uBloom.value = post.bloom / (LEVELS - 1) * 2.2; u.uVignette.value = post.vignette;
  u.uGrain.value = post.grain; u.uCA.value = post.ca; u.uFlip.value = post.flip; u.uCold.value = post.cold;
  u.uFlash.value = post.flash; u.uFade.value = post.fade; u.uZoom.value = post.zoom; u.uRoll.value = post.roll;
  u.uLetterbox.value = post.letterbox; u.uSat.value = post.sat; u.uContrast.value = post.contrast;
  u.uSplit.value = post.split; u.uInvert.value = post.invert;
  u.uShake.value.set(post.shakeX, post.shakeY); u.uTint.value.set(post.tint[0], post.tint[1], post.tint[2]);
  fsPass(matFinal, rtOut);
}

// ---------- motion blur: several moments inside one frame are averaged (in linear light) ----------
const rtOut = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const rtAccum = rt(W, H, 0, false);
const matAccum = fsMat(`
  varying vec2 vUv; uniform sampler2D tSrc; uniform float uWeight;
  vec3 toLinear(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
  void main(){ gl_FragColor = vec4(toLinear(texture2D(tSrc, vUv).rgb) * uWeight, 1.0); }`,
  { tSrc: { value: rtOut.texture }, uWeight: { value: 1 } });
matAccum.blending = THREE.CustomBlending; matAccum.blendEquation = THREE.AddEquation; matAccum.blendSrc = THREE.OneFactor; matAccum.blendDst = THREE.OneFactor;
matAccum.transparent = true;
const matBlit = fsMat(`
  varying vec2 vUv; uniform sampler2D tSrc; uniform float uGrain, uSeed;
  float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
  void main(){
    vec3 col = toSRGB(texture2D(tSrc, vUv).rgb);
    float g = hash(floor(vUv * vec2(1920.0, 1080.0)) + uSeed * vec2(37.0, 91.0)) - 0.5;
    col += g * uGrain * (1.0 - 0.5 * dot(col, vec3(0.333)));
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`, { tSrc: { value: rtAccum.texture }, uGrain: { value: 0.03 }, uSeed: { value: 0 } });

export function beginAccum() {
  renderer.setRenderTarget(rtAccum);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
}
export function accumulate(weight) {
  matAccum.uniforms.uWeight.value = weight;
  renderer.autoClear = false;
  fsPass(matAccum, rtAccum);
  renderer.autoClear = true;
}
export function present(viewport, seed, grain) {
  matBlit.uniforms.uGrain.value = grain; matBlit.uniforms.uSeed.value = seed;
  fsMesh.material = matBlit;
  renderer.setRenderTarget(null);
  if (viewport) {
    renderer.setViewport(viewport.x, viewport.y, viewport.w, viewport.h);
    renderer.setScissor(viewport.x, viewport.y, viewport.w, viewport.h);
    renderer.setScissorTest(true);
    renderer.autoClear = false;
  }
  renderer.render(fsScene, fsCam);
  if (viewport) {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
    renderer.autoClear = true;
  }
}

// ---------- procedural environments for reflections ----------
export function makeEnv(panels, bg = 0x020203) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(bg);
  for (const p of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.power ?? 1), side: THREE.DoubleSide }));
    m.position.set(...p.pos);
    m.lookAt(0, p.lookY ?? 1, 0);
    s.add(m);
  }
  const gen = new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(s, 0.02).texture;
  gen.dispose();
  return tex;
}
