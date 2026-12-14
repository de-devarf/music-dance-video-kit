// Frame pipeline: sub-frame accumulation (motion blur + anti-aliasing), bloom, streak, grade, grain.
import * as THREE from 'three';

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const mat = (frag, uniforms, extra = {}) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra,
});

const DOWN = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uPx; uniform float uFirst; uniform float uThresh;
vec3 pre(vec3 c){
  if (uFirst < 0.5) return c;
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - uThresh + 0.5, 0.0, 1.0); soft = soft * soft * 0.5;
  float contrib = max(soft, br - uThresh) / max(br, 1e-4);
  c *= contrib;
  return c / (1.0 + max(c.r, max(c.g, c.b)) * 0.18);   // tame fireflies
}
vec3 S(vec2 o){ return pre(texture2D(tIn, vUv + o * uPx).rgb); }
void main(){
  vec3 a=S(vec2(-2.,2.)), b=S(vec2(0.,2.)), c=S(vec2(2.,2.)), d=S(vec2(-2.,0.)), e=S(vec2(0.)), f=S(vec2(2.,0.)),
       g=S(vec2(-2.,-2.)), h=S(vec2(0.,-2.)), i=S(vec2(2.,-2.)), j=S(vec2(-1.,1.)), k=S(vec2(1.,1.)), l=S(vec2(-1.,-1.)), m=S(vec2(1.,-1.));
  gl_FragColor = vec4(e*0.125 + (a+c+g+i)*0.03125 + (b+d+f+h)*0.0625 + (j+k+l+m)*0.125, 1.0);
}`;

const UP = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform sampler2D tAdd; uniform vec2 uPx; uniform float uMix;
void main(){
  vec3 s = vec3(0.0);
  s += texture2D(tIn, vUv + vec2(-1.,-1.)*uPx).rgb + texture2D(tIn, vUv + vec2(1.,-1.)*uPx).rgb
     + texture2D(tIn, vUv + vec2(-1.,1.)*uPx).rgb + texture2D(tIn, vUv + vec2(1.,1.)*uPx).rgb;
  s += 2.0*(texture2D(tIn, vUv + vec2(0.,-1.)*uPx).rgb + texture2D(tIn, vUv + vec2(0.,1.)*uPx).rgb
     + texture2D(tIn, vUv + vec2(-1.,0.)*uPx).rgb + texture2D(tIn, vUv + vec2(1.,0.)*uPx).rgb);
  s += 4.0*texture2D(tIn, vUv).rgb;
  gl_FragColor = vec4(texture2D(tAdd, vUv).rgb + s / 16.0 * uMix, 1.0);
}`;

const BLUR = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uDir;
void main(){
  vec3 s = texture2D(tIn, vUv).rgb * 0.19648;
  s += (texture2D(tIn, vUv + uDir*1.4118).rgb + texture2D(tIn, vUv - uDir*1.4118).rgb) * 0.29690;
  s += (texture2D(tIn, vUv + uDir*3.2941).rgb + texture2D(tIn, vUv - uDir*3.2941).rgb) * 0.09447;
  s += (texture2D(tIn, vUv + uDir*5.1765).rgb + texture2D(tIn, vUv - uDir*5.1765).rgb) * 0.01038;
  gl_FragColor = vec4(s, 1.0);
}`;

const COPY = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform float uWeight;
void main(){ gl_FragColor = vec4(texture2D(tIn, vUv).rgb * uWeight, uWeight); }`;

const FINAL = /* glsl */`
precision highp float; varying vec2 vUv;
uniform sampler2D tScene, tBloom, tStreak, tOverlay;
uniform vec2 uRes;
uniform float uExposure, uBloom, uStreak, uCA, uVignette, uGrain, uSeed, uFade, uFlash;
uniform float uBarsY, uBarsX, uCropDim, uKal, uKalN, uKalRot, uSplit, uZoom, uRoll, uSat, uOverlay, uContrast;
uniform vec4 uCrop;
uniform vec2 uKalC, uShake;
uniform vec3 uLift, uGain, uTint, uFlashColor;

float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

vec2 warp(vec2 uv){
  float asp = uRes.x / uRes.y;
  vec2 p = (uv - 0.5) * vec2(asp, 1.0);
  float c = cos(uRoll), s = sin(uRoll);
  p = mat2(c, -s, s, c) * p / uZoom + uShake;
  if (uSplit > 0.5) p.x = -abs(p.x);
  if (uKal > 0.5) {
    // fold the picture into uKalN mirrored wedges around uKalC; the source wedge points up
    vec2 q = p - uKalC;
    float r = length(q), a = atan(q.x, q.y) + uKalRot;
    float seg = 6.2831853 / uKalN;
    a = abs(mod(a + seg * 0.5, seg) - seg * 0.5);
    p = uKalC + r * vec2(sin(a), cos(a));
  }
  return p / vec2(asp, 1.0) + 0.5;
}
vec3 aces(vec3 x){ // Stephen Hill's fit of the ACES RRT + ODT
  const mat3 m1 = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 m2 = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  vec3 v = m1 * x;
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return clamp(m2 * (a / b), 0.0, 1.0);
}
vec3 toSrgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
vec3 sceneAt(vec2 uv){
  vec2 w = warp(uv);
  vec3 c = texture2D(tScene, w).rgb;
  c += texture2D(tBloom, w).rgb * uBloom + texture2D(tStreak, w).rgb * uStreak;
  return c;
}
void main(){
  vec2 d = vUv - 0.5;
  float r2 = dot(d, d);
  vec3 col;
  if (uCA > 0.0001) {
    vec2 o = d * r2 * uCA;
    col = vec3(sceneAt(vUv + o).r, sceneAt(vUv).g, sceneAt(vUv - o).b);
  } else col = sceneAt(vUv);
  col *= uExposure;
  col = aces(col * 1.0);
  col = toSrgb(col);
  // grade in display space
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSat);
  col = uLift + col * (uGain - uLift);
  col = (col - 0.5) * uContrast + 0.5;
  col *= mix(vec3(1.0), uTint, 0.5 + 0.5 * (1.0 - l));
  // vignette
  float asp = uRes.x / uRes.y;
  float v = smoothstep(0.25, 1.05, length(d * vec2(asp, 1.0)) * 1.05);
  col *= 1.0 - uVignette * v;
  // grain (also dithers the dark gradients)
  float n = hash(gl_FragCoord.xy + uSeed * 17.13) + hash(gl_FragCoord.yx * 1.31 + uSeed * 5.7) - 1.0;
  col += n * uGrain * (0.35 + 0.65 * (1.0 - l));
  col = mix(col, uFlashColor, uFlash);
  col *= 1.0 - uFade;
  // crop tool dimming, then letterbox / pillarbox
  float inCrop = step(uCrop.x, vUv.x) * step(vUv.x, uCrop.z) * step(uCrop.y, vUv.y) * step(vUv.y, uCrop.w);
  col *= mix(1.0 - uCropDim, 1.0, inCrop);
  float aa = 1.2 / uRes.y;
  float bar = smoothstep(uBarsY - aa, uBarsY + aa, abs(d.y)) ;
  float aax = 1.2 / uRes.x;
  bar = max(bar, smoothstep(uBarsX - aax, uBarsX + aax, abs(d.x)));
  col *= 1.0 - bar;
  vec4 ov = texture2D(tOverlay, vUv);
  col = col * (1.0 - ov.a * uOverlay) + ov.rgb * uOverlay;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export const POST_DEFAULTS = {
  exposure: 1.0, bloom: 0.55, streak: 0.35, ca: 0.012, vignette: 0.35, grain: 0.022, fade: 0, flash: 0,
  flashColor: [1, 0.95, 0.85], barsY: 0.5, barsX: 0.5, crop: [0, 0, 1, 1], cropDim: 0, kal: 0, kalN: 6, kalRot: 0,
  kalC: [0, 0], split: 0, zoom: 1, roll: 0, shake: [0, 0], sat: 1.05, lift: [0, 0, 0], gain: [1, 1, 1], tint: [1, 1, 1],
  contrast: 1.04, thresh: 1.0, overlay: 1,
  aperture: 0, focus: 4,   // lens: aperture radius in metres (0 = everything sharp) and focus distance
};

export class Pipeline {
  constructor(renderer, W, H) {
    this.r = renderer; this.W = W; this.H = H;
    const HF = THREE.HalfFloatType;
    const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)),
      { type: HF, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
    this.scene = rt(W, H, { samples: 4, depthBuffer: true });
    this.accum = rt(W, H);
    this.down = []; this.up = [];
    let w = W / 2, h = H / 2;
    for (let i = 0; i < 6; i++) { this.down.push(rt(w, h)); this.up.push(rt(w, h)); w /= 2; h /= 2; }
    this.streakA = rt(W / 4, H / 4); this.streakB = rt(W / 4, H / 4);

    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
    this.quad.frustumCulled = false;
    this.qscene = new THREE.Scene(); this.qscene.add(this.quad);
    this.qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.mCopy = mat(COPY, { tIn: { value: null }, uWeight: { value: 1 } },
      { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
    this.mDown = mat(DOWN, { tIn: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 }, uThresh: { value: 1 } });
    this.mUp = mat(UP, { tIn: { value: null }, tAdd: { value: null }, uPx: { value: new THREE.Vector2() }, uMix: { value: 1 } });
    this.mBlur = mat(BLUR, { tIn: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.overlayTex = null;
    const U = (v) => ({ value: v });
    this.fu = {
      tScene: U(this.accum.texture), tBloom: U(this.up[0].texture), tStreak: U(this.streakA.texture), tOverlay: U(null),
      uRes: U(new THREE.Vector2(W, H)), uExposure: U(1), uBloom: U(0.5), uStreak: U(0.3), uCA: U(0), uVignette: U(0.3), uGrain: U(0.02),
      uSeed: U(0), uFade: U(0), uFlash: U(0), uFlashColor: U(new THREE.Vector3(1, 1, 1)), uBarsY: U(0.5), uBarsX: U(0.5),
      uCrop: U(new THREE.Vector4(0, 0, 1, 1)), uCropDim: U(0), uKal: U(0), uKalN: U(6), uKalRot: U(0), uKalC: U(new THREE.Vector2()),
      uSplit: U(0), uZoom: U(1), uRoll: U(0), uShake: U(new THREE.Vector2()), uSat: U(1), uLift: U(new THREE.Vector3()),
      uGain: U(new THREE.Vector3(1, 1, 1)), uTint: U(new THREE.Vector3(1, 1, 1)), uOverlay: U(1), uContrast: U(1),
    };
    this.mFinal = mat(FINAL, this.fu);
  }

  pass(material, target) {
    this.quad.material = material;
    this.r.setRenderTarget(target);
    this.r.render(this.qscene, this.qcam);
  }

  begin() {
    this.r.setRenderTarget(this.accum);
    this.r.setClearColor(0x000000, 0);
    this.r.clear(true, true, true);
  }

  // add the current content of this.scene into the accumulation buffer
  accumulate(weight) {
    const ac = this.r.autoClear;
    this.r.autoClear = false;
    this.mCopy.uniforms.tIn.value = this.scene.texture;
    this.mCopy.uniforms.uWeight.value = weight;
    this.pass(this.mCopy, this.accum);
    this.r.autoClear = ac;
  }

  finish(p, frameSeed) {
    const r = this.r;
    r.autoClear = true;
    // bloom pyramid
    let src = this.accum;
    for (let i = 0; i < this.down.length; i++) {
      const d = this.down[i];
      this.mDown.uniforms.tIn.value = src.texture;
      this.mDown.uniforms.uPx.value.set(1 / src.width, 1 / src.height);
      this.mDown.uniforms.uFirst.value = i === 0 ? 1 : 0;
      this.mDown.uniforms.uThresh.value = p.thresh;
      this.pass(this.mDown, d);
      src = d;
    }
    let prev = this.down[this.down.length - 1];
    for (let i = this.down.length - 2; i >= 0; i--) {
      this.mUp.uniforms.tIn.value = prev.texture;
      this.mUp.uniforms.tAdd.value = this.down[i].texture;
      this.mUp.uniforms.uPx.value.set(1 / prev.width, 1 / prev.height);
      this.mUp.uniforms.uMix.value = 0.85;
      this.pass(this.mUp, this.up[i]);
      prev = this.up[i];
    }
    // anamorphic streak: wide horizontal blur of the bright quarter-res level
    this.mBlur.uniforms.tIn.value = this.down[1].texture;
    this.mBlur.uniforms.uDir.value.set(2.0 / this.streakA.width, 0);
    this.pass(this.mBlur, this.streakB);
    this.mBlur.uniforms.tIn.value = this.streakB.texture;
    this.mBlur.uniforms.uDir.value.set(6.0 / this.streakA.width, 0);
    this.pass(this.mBlur, this.streakA);
    this.mBlur.uniforms.tIn.value = this.streakA.texture;
    this.mBlur.uniforms.uDir.value.set(16.0 / this.streakA.width, 0);
    this.pass(this.mBlur, this.streakB);
    this.mBlur.uniforms.tIn.value = this.streakB.texture;
    this.mBlur.uniforms.uDir.value.set(0, 1.0 / this.streakA.height);
    this.pass(this.mBlur, this.streakA);

    const u = this.fu;
    u.tBloom.value = this.up[0].texture; u.tStreak.value = this.streakA.texture; u.tOverlay.value = this.overlayTex;
    u.uExposure.value = p.exposure; u.uBloom.value = p.bloom; u.uStreak.value = p.streak; u.uCA.value = p.ca;
    u.uVignette.value = p.vignette; u.uGrain.value = p.grain; u.uSeed.value = frameSeed; u.uFade.value = p.fade; u.uFlash.value = p.flash;
    u.uFlashColor.value.fromArray(p.flashColor); u.uBarsY.value = p.barsY; u.uBarsX.value = p.barsX;
    u.uCrop.value.fromArray(p.crop); u.uCropDim.value = p.cropDim; u.uKal.value = p.kal; u.uKalN.value = p.kalN; u.uKalRot.value = p.kalRot;
    u.uKalC.value.fromArray(p.kalC); u.uSplit.value = p.split; u.uZoom.value = p.zoom; u.uRoll.value = p.roll; u.uShake.value.fromArray(p.shake);
    u.uSat.value = p.sat; u.uLift.value.fromArray(p.lift); u.uGain.value.fromArray(p.gain); u.uTint.value.fromArray(p.tint);
    u.uOverlay.value = p.overlay; u.uContrast.value = p.contrast;
    this.pass(this.mFinal, null);
  }
}
