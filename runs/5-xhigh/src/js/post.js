// The "film": an accumulation buffer (motion blur, depth of field and anti-aliasing come from averaging
// sub-frame renders), a bloom chain, anamorphic streaks, tone mapping, grade, grain and the 2D overlay.
import * as THREE from "three";

const VERT = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const HEAD = /* glsl */ `precision highp float;
in vec2 vUv;
out vec4 outColor;
`;

const COPY = HEAD + /* glsl */ `
uniform sampler2D tSrc; uniform float uGain;
void main() { outColor = vec4(texture(tSrc, vUv).rgb * uGain, 1.0); }`;

const DOWN = HEAD + /* glsl */ `
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee;
vec3 pick(vec2 o) {
  vec3 c = texture(tSrc, vUv + o * uTexel).rgb;
  if (uThreshold > 0.0) {
    float l = max(c.r, max(c.g, c.b));
    float soft = clamp(l - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-4);
    c *= max(soft, l - uThreshold) / max(l, 1e-4);
    c = min(c, vec3(30.0));
  }
  return c;
}
void main() {
  vec3 a = pick(vec2(-2.0, 2.0)), b = pick(vec2(0.0, 2.0)), c = pick(vec2(2.0, 2.0));
  vec3 d = pick(vec2(-2.0, 0.0)), e = pick(vec2(0.0, 0.0)), f = pick(vec2(2.0, 0.0));
  vec3 g = pick(vec2(-2.0, -2.0)), h = pick(vec2(0.0, -2.0)), i = pick(vec2(2.0, -2.0));
  vec3 j = pick(vec2(-1.0, 1.0)), k = pick(vec2(1.0, 1.0)), l = pick(vec2(-1.0, -1.0)), m = pick(vec2(1.0, -1.0));
  outColor = vec4(e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125, 1.0);
}`;

const UP = HEAD + /* glsl */ `
uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uTexel; uniform float uAddGain;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tSrc, vUv).rgb * 4.0;
  s += (texture(tSrc, vUv + vec2(t.x, 0.0)).rgb + texture(tSrc, vUv - vec2(t.x, 0.0)).rgb
      + texture(tSrc, vUv + vec2(0.0, t.y)).rgb + texture(tSrc, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tSrc, vUv + t).rgb + texture(tSrc, vUv - t).rgb
     + texture(tSrc, vUv + vec2(t.x, -t.y)).rgb + texture(tSrc, vUv + vec2(-t.x, t.y)).rgb;
  outColor = vec4(s / 16.0 + texture(tAdd, vUv).rgb * uAddGain, 1.0);
}`;

const STREAK = HEAD + /* glsl */ `
uniform sampler2D tSrc; uniform vec2 uDir;
void main() {
  vec3 s = vec3(0.0); float w = 0.0;
  for (int i = -12; i <= 12; i++) {
    float f = float(i); float g = exp(-f * f / 60.0);
    s += texture(tSrc, vUv + uDir * f).rgb * g; w += g;
  }
  outColor = vec4(s / w, 1.0);
}`;

const FINAL = HEAD + /* glsl */ `
uniform sampler2D tScene, tBloom, tStreak, tOverlay;
uniform vec2 uRes;
uniform float uExposure, uBloom, uStreak, uVignette, uGrain, uCA, uSeed, uFade, uLetterbox, uSat, uContrast, uOverlayOn;
uniform vec3 uFlash, uTintLo, uTintHi, uStreakTint;
uniform float uGlitch, uSplit, uInvertRight;
// ACES filmic fit (Stephen Hill), as used widely; input and output are linear.
vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 aces(vec3 c) {
  const mat3 I = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 O = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = I * (c / 0.6); c = RRTAndODTFit(c); c = O * c; return clamp(c, 0.0, 1.0);
}
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 uv = vUv;
  // Film-jam glitch: rows slip sideways in bands.
  if (uGlitch > 0.0) {
    float band = floor(uv.y * 24.0 + uSeed * 3.0);
    float n = hash(vec2(band, floor(uSeed * 60.0)));
    uv.x += (n - 0.5) * 0.12 * uGlitch * step(0.55, n);
    uv.y += (hash(vec2(floor(uSeed * 60.0), 3.0)) - 0.5) * 0.05 * uGlitch;
  }
  vec2 c = uv - 0.5;
  float r2 = dot(c, c);
  vec2 ca = c * r2 * uCA;
  vec3 col;
  col.r = texture(tScene, uv + ca).r;
  col.g = texture(tScene, uv).g;
  col.b = texture(tScene, uv - ca).b;
  vec3 bloom = texture(tBloom, uv).rgb;
  vec3 streak = texture(tStreak, uv).rgb;
  col += bloom * uBloom + streak * uStreak * uStreakTint;
  col += uFlash;
  col *= uExposure;
  col = aces(col);
  // Grade in display-linear: contrast around mid grey, saturation, split tint.
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSat);
  col = pow(max(col, 0.0), vec3(uContrast));
  col *= mix(uTintLo, uTintHi, smoothstep(0.0, 0.6, l));
  // Vignette.
  vec2 vc = c * vec2(1.0, uRes.y / uRes.x * 1.25);
  col *= 1.0 - uVignette * smoothstep(0.18, 0.75, length(vc) * 1.35);
  col = toSRGB(clamp(col, 0.0, 1.0));
  col *= uFade;
  // Grain: stronger in the mids, calmer in the blacks and whites.
  float g = hash(gl_FragCoord.xy + vec2(uSeed * 917.0, uSeed * 613.0)) - 0.5;
  float gl = dot(col, vec3(0.3333));
  col += g * uGrain * (0.35 + 1.3 * gl * (1.0 - gl) * 2.0);
  // Overlay (canvas, premultiplied alpha, already in display space).
  if (uOverlayOn > 0.5) {
    vec4 ov = texture(tOverlay, vUv);
    col = ov.rgb + col * (1.0 - ov.a);
  }
  // Letterbox.
  float lb = step(uLetterbox, vUv.y) * step(uLetterbox, 1.0 - vUv.y);
  col *= lb;
  outColor = vec4(col, 1.0);
}`;

function fsMaterial(frag, uniforms, extra = {}) {
  return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms,
    depthTest: false, depthWrite: false, ...extra });
}

export class Film {
  constructor(renderer, W, H) {
    this.renderer = renderer;
    this.W = W; this.H = H;
    const hdr = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
    this.sceneRT = new THREE.WebGLRenderTarget(W, H, { ...hdr, depthBuffer: true, stencilBuffer: true });
    this.accumRT = new THREE.WebGLRenderTarget(W, H, { ...hdr, type: THREE.FloatType });
    this.levels = [];
    let w = W, h = H;
    for (let i = 0; i < 6; i++) {
      w = Math.max(2, Math.round(w / 2)); h = Math.max(2, Math.round(h / 2));
      this.levels.push({ w, h, down: new THREE.WebGLRenderTarget(w, h, hdr), up: new THREE.WebGLRenderTarget(w, h, hdr) });
    }
    const s = this.levels[2];
    this.streakA = new THREE.WebGLRenderTarget(s.w, s.h, hdr);
    this.streakB = new THREE.WebGLRenderTarget(s.w, s.h, hdr);

    const tri = new THREE.BufferGeometry();
    tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new THREE.Mesh(tri, null);
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quad);
    this.quadCam = new THREE.Camera();

    this.mAdd = fsMaterial(COPY, { tSrc: { value: null }, uGain: { value: 1 } },
      { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    this.mDown = fsMaterial(DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 }, uKnee: { value: 0.5 } });
    this.mUp = fsMaterial(UP, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uAddGain: { value: 1 } });
    this.mStreak = fsMaterial(STREAK, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.overlayTex = null;
    this.mFinal = fsMaterial(FINAL, {
      tScene: { value: null }, tBloom: { value: null }, tStreak: { value: null }, tOverlay: { value: null },
      uRes: { value: new THREE.Vector2(W, H) },
      uExposure: { value: 1 }, uBloom: { value: 0.5 }, uStreak: { value: 0.2 }, uVignette: { value: 0.5 }, uGrain: { value: 0.05 },
      uCA: { value: 0.01 }, uSeed: { value: 0 }, uFade: { value: 1 }, uLetterbox: { value: 0 }, uSat: { value: 1 }, uContrast: { value: 1 },
      uOverlayOn: { value: 0 }, uFlash: { value: new THREE.Vector3() }, uTintLo: { value: new THREE.Vector3(1, 1, 1) },
      uTintHi: { value: new THREE.Vector3(1, 1, 1) }, uStreakTint: { value: new THREE.Vector3(1, 0.8, 0.55) },
      uGlitch: { value: 0 }, uSplit: { value: 0 }, uInvertRight: { value: 0 },
    });
  }

  setOverlay(canvas) {
    this.overlayTex = new THREE.CanvasTexture(canvas);
    this.overlayTex.premultiplyAlpha = true;
    this.overlayTex.minFilter = THREE.LinearFilter;
    this.overlayTex.generateMipmaps = false;
    this.overlayTex.colorSpace = THREE.NoColorSpace;
    this.mFinal.uniforms.tOverlay.value = this.overlayTex;
  }

  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  begin() {
    const r = this.renderer;
    r.setRenderTarget(this.accumRT);
    r.setClearColor(0x000000, 1);
    r.clear(true, false, false);
  }

  // Add the scene target into the accumulation buffer with weight w.
  accumulate(w) {
    const r = this.renderer;
    const auto = r.autoClear;
    r.autoClear = false;
    this.mAdd.uniforms.tSrc.value = this.sceneRT.texture;
    this.mAdd.uniforms.uGain.value = w;
    this.pass(this.mAdd, this.accumRT);
    r.autoClear = auto;
  }

  finish(p) {
    const L = this.levels;
    // Bloom: threshold on the first downsample, then a blur pyramid.
    let src = this.accumRT, sw = this.W, sh = this.H;
    for (let i = 0; i < L.length; i++) {
      const u = this.mDown.uniforms;
      u.tSrc.value = src.texture; u.uTexel.value.set(1 / sw, 1 / sh);
      u.uThreshold.value = i === 0 ? p.threshold : 0; u.uKnee.value = p.knee;
      this.pass(this.mDown, L[i].down);
      src = L[i].down; sw = L[i].w; sh = L[i].h;
    }
    let prev = L[L.length - 1].down;
    for (let i = L.length - 2; i >= 0; i--) {
      const u = this.mUp.uniforms;
      u.tSrc.value = prev.texture; u.tAdd.value = L[i].down.texture;
      u.uTexel.value.set(1 / L[i + 1].w, 1 / L[i + 1].h); u.uAddGain.value = 1;
      this.pass(this.mUp, L[i].up);
      prev = L[i].up;
    }
    // Anamorphic streak from the 1/8 level.
    const s = L[2];
    this.mStreak.uniforms.tSrc.value = s.down.texture; this.mStreak.uniforms.uDir.value.set(2.2 / s.w, 0);
    this.pass(this.mStreak, this.streakA);
    this.mStreak.uniforms.tSrc.value = this.streakA.texture; this.mStreak.uniforms.uDir.value.set(6.5 / s.w, 0);
    this.pass(this.mStreak, this.streakB);

    const u = this.mFinal.uniforms;
    u.tScene.value = this.accumRT.texture; u.tBloom.value = prev.texture; u.tStreak.value = this.streakB.texture;
    u.uExposure.value = p.exposure; u.uBloom.value = p.bloom / L.length; u.uStreak.value = p.streak;
    u.uVignette.value = p.vignette; u.uGrain.value = p.grain; u.uCA.value = p.ca; u.uSeed.value = p.seed;
    u.uFade.value = p.fade; u.uLetterbox.value = p.letterbox; u.uSat.value = p.sat; u.uContrast.value = p.contrast;
    u.uFlash.value.set(p.flash[0], p.flash[1], p.flash[2]);
    u.uTintLo.value.set(p.tintLo[0], p.tintLo[1], p.tintLo[2]);
    u.uTintHi.value.set(p.tintHi[0], p.tintHi[1], p.tintHi[2]);
    u.uStreakTint.value.set(p.streakTint[0], p.streakTint[1], p.streakTint[2]);
    u.uGlitch.value = p.glitch;
    u.uOverlayOn.value = this.overlayTex && p.overlay ? 1 : 0;
    if (this.overlayTex && p.overlay) this.overlayTex.needsUpdate = true;
    this.pass(this.mFinal, null);
  }
}

export const defaultPost = () => ({
  exposure: 1.0, bloom: 0.9, threshold: 1.0, knee: 0.6, streak: 0.05, streakTint: [1, 0.8, 0.55],
  vignette: 0.55, grain: 0.038, ca: 0.012, seed: 0, fade: 1, letterbox: 0, sat: 1.0, contrast: 1.04,
  flash: [0, 0, 0], tintLo: [1, 1, 1], tintHi: [1, 1, 1], glitch: 0, overlay: true,
});

// Halton sequence for sub-frame sample patterns.
export function halton(i, base) {
  let f = 1, r = 0;
  while (i > 0) { f /= base; r += f * (i % base); i = Math.floor(i / base); }
  return r;
}
