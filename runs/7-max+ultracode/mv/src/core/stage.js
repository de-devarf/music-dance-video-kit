// The render pipeline. One Stage owns the WebGL renderer, the camera, the 3D world and the post chain.
//
// A frame at time t is built from `subframes` renders spread over the shutter interval, averaged in a float
// buffer. That one loop gives motion blur, depth of field (the camera is moved over a lens disc while the focal
// plane is held still) and extra anti-aliasing (sub-pixel jitter on top of 4x MSAA). After the average:
// bloom -> exposure, fade/flash -> soft clip -> grade -> vignette -> sRGB -> grain.
//
// MIRROR FLOOR. When stage.mirror.enabled, everything inside stage.world is drawn twice per subframe: first
// flipped upside-down through the plane y = 0 (the reflection), then normally. The reflection is not a copy:
// it is "the twin". Shared uniforms tell every paper material which pass it is in, so that the reflected
// image uses the twin look (cold negative) and, for the puppet, the twin's own drawing. stage.twin (0..1)
// swaps the two worlds: at 1 the upright world is cold and the reflection is warm.
// Keep everything in stage.world at y >= 0. Things that must not be mirrored: stage.fixed is drawn first, BEHIND
// the world (backdrops); stage.front is drawn last, OVER everything (overlays on the lens).
import * as THREE from "three";
import { clamp, hash, lerp, TAU, DEG } from "./util.js";

const FSQ_VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

function fsq(fragmentShader, uniforms, extra = {}) {
  return new THREE.ShaderMaterial({ vertexShader: FSQ_VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });
}

export class Stage {
  constructor({ width = 1920, height = 1080, fps = 30, subframes = 12, shutter = 0.5, msaa = 4 } = {}) {
    this.W = width; this.H = height; this.fps = fps; this.aspect = width / height;
    /** renders averaged per frame, and the shutter as a fraction of the frame time (0.5 = 180 degrees). */
    this.subframes = subframes; this.shutter = shutter;

    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }));
    r.setPixelRatio(1); r.setSize(width, height); r.autoClear = false;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;   // the final pass does its own output transform
    r.toneMapping = THREE.NoToneMapping;
    r.domElement.style.cssText = "display:block;position:absolute;left:0;top:0";
    document.body.appendChild(r.domElement);

    this.scene = new THREE.Scene();
    /** Mirrored content (drawn flipped as the reflection, then upright). Scene roots are added here. */
    this.world = new THREE.Group(); this.world.name = "world";
    /** Content drawn once, never mirrored (backdrops at infinity, things attached to the camera). */
    this.fixed = new THREE.Group(); this.fixed.name = "fixed";
    this.scene.add(this.fixed, this.world);
    /** Foreground: drawn last, over everything, never mirrored (crop marks, mattes, anything "on the lens").
     *  It lives in the same 3D space and is seen by the same camera; depth starts fresh for it. */
    this.front = new THREE.Group(); this.front.name = "front";
    this._frontScene = new THREE.Scene(); this._frontScene.add(this.front);
    this.camera = new THREE.PerspectiveCamera(35, this.aspect, 0.05, 400);

    /** Camera state. Scenes write this in update(); the stage applies it for every subframe. */
    this.cam = {};
    /** Post-processing state. Scenes write this in update(). */
    this.post = {};
    /** Mirror floor. gain = brightness of the reflected image; balance 0..1 moves the brightness from the
     *  upright world to the reflection (at 1 the upright world is as dim as the reflection normally is). */
    this.mirror = {};
    /** 0 = upright world warm and the reflection is the cold twin; 1 = swapped. Scenes write this. */
    this.twin = 0;
    this.background = new THREE.Color(0x000000);

    /** Uniform objects shared (by reference) with every kit material. */
    this.uniforms = {
      uTime: { value: 0 },
      uTwinPass: { value: 0 },     // look of the pass being drawn: 0 warm, 1 cold twin
      uPassGain: { value: 1 },     // brightness of the pass being drawn
      uIsReflection: { value: 0 }, // 1 while the floor reflection is being drawn
      uLightDir: { value: new THREE.Vector3(0.35, 0.8, 0.6).normalize() },
      uFoilGain: { value: 1 },
    };
    this.reset();
    /** Callbacks run once after update() and before drawing, when stage.cam is final (then cleared). */
    this.preRender = new Set();
    /** "upright" or "reflection": which pass is being drawn right now (read it in onBeforeRender hooks). */
    this.pass = "upright";
    /** true when the pass being drawn shows the twin (takes stage.twin into account). */
    this.passIsTwin = false;

    // ---- render targets ----
    const gl = r.getContext();
    this.sceneRT = new THREE.WebGLRenderTarget(width, height, { samples: Math.min(msaa, gl.getParameter(gl.MAX_SAMPLES)), type: THREE.HalfFloatType, depthBuffer: true });
    this.accRT = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.bloomRT = [];
    let bw = width >> 1, bh = height >> 1;
    for (let i = 0; i < 6; i++) {
      const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      this.bloomRT.push({ down: new THREE.WebGLRenderTarget(bw, bh, o), up: new THREE.WebGLRenderTarget(bw, bh, o), w: bw, h: bh });
      bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1);
    }

    // ---- full-screen passes ----
    this._ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this._quad.frustumCulled = false;
    this._qscene = new THREE.Scene(); this._qscene.add(this._quad);

    this._accMat = fsq("uniform sampler2D tMap; uniform float uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(clamp(texture2D(tMap, vUv).rgb, 0.0, 64.0) * uW, 1.0); }",
      { tMap: { value: null }, uW: { value: 1 } },
      { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });

    this._brightMat = fsq(`uniform sampler2D tMap; uniform vec2 uTexel; uniform float uThreshold, uKnee; varying vec2 vUv;
      void main(){
        vec3 c = 0.25 * (texture2D(tMap, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.5, -0.5)).rgb
                       + texture2D(tMap, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.5, 0.5)).rgb);
        float br = max(c.r, max(c.g, c.b));
        float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee); soft = soft * soft / (4.0 * uKnee + 1e-5);
        float k = max(soft, br - uThreshold) / max(br, 1e-5);
        gl_FragColor = vec4(clamp(c * k, vec3(0.0), vec3(24.0)), 1.0);
      }`, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 1 }, uKnee: { value: 0.5 } });

    this._downMat = fsq(`uniform sampler2D tMap; uniform vec2 uTexel; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tMap, vUv).rgb * 4.0;
        c += texture2D(tMap, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, -1.0)).rgb;
        c += texture2D(tMap, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tMap, vUv + uTexel * vec2(1.0, 1.0)).rgb;
        gl_FragColor = vec4(c / 8.0, 1.0);
      }`, { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } });

    this._upMat = fsq(`uniform sampler2D tMap, tAdd; uniform vec2 uTexel; uniform float uSpread; varying vec2 vUv;
      void main(){
        vec2 d = uTexel * uSpread;
        vec3 c = texture2D(tMap, vUv + vec2(-d.x, 0.0)).rgb + texture2D(tMap, vUv + vec2(d.x, 0.0)).rgb
               + texture2D(tMap, vUv + vec2(0.0, -d.y)).rgb + texture2D(tMap, vUv + vec2(0.0, d.y)).rgb;
        c = c * 2.0 + texture2D(tMap, vUv + vec2(-d.x, -d.y)).rgb + texture2D(tMap, vUv + vec2(d.x, -d.y)).rgb
          + texture2D(tMap, vUv + vec2(-d.x, d.y)).rgb + texture2D(tMap, vUv + vec2(d.x, d.y)).rgb;
        gl_FragColor = vec4(c / 12.0 + texture2D(tAdd, vUv).rgb, 1.0);
      }`, { tMap: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uSpread: { value: 1 } });

    this._finalMat = fsq(`uniform sampler2D tColor, tBloom; uniform vec2 uRes;
      uniform float uExposure, uBloom, uVignette, uGrain, uAberration, uSaturation, uContrast, uFade, uLetterbox, uSeed, uZoom;
      uniform vec3 uTint, uFadeColor; uniform vec2 uShake;
      varying vec2 vUv;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec3 softclip(vec3 x){ const float k = 0.82; vec3 y = (x - k) / (1.0 - k); return mix(x, k + (1.0 - k) * (1.0 - exp(-y)), step(k, x)); }
      void main(){
        vec2 uv = (vUv - 0.5) / uZoom + 0.5 + uShake;
        vec2 c = uv - 0.5;
        float r2 = dot(c * vec2(uRes.x / uRes.y, 1.0), c * vec2(uRes.x / uRes.y, 1.0));
        vec2 ab = c * uAberration * (0.4 + r2 * 2.2);
        vec3 col = vec3(texture2D(tColor, uv + ab).r, texture2D(tColor, uv).g, texture2D(tColor, uv - ab).b);
        vec3 bl = vec3(texture2D(tBloom, uv + ab).r, texture2D(tBloom, uv).g, texture2D(tBloom, uv - ab).b);
        col = (col + bl * uBloom) * uExposure;
        col = mix(col, uFadeColor, uFade);
        col = softclip(max(col, 0.0));
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, uSaturation);
        col = (col - 0.18) * uContrast + 0.18;
        col *= uTint;
        col *= mix(1.0, smoothstep(1.05, 0.25, sqrt(r2) * 1.15), uVignette);
        col = max(col, 0.0);
        col = mix(col * 12.92, 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));   // linear -> sRGB
        float g = h21(gl_FragCoord.xy + uSeed * 17.0) + h21(gl_FragCoord.yx * 1.31 + uSeed * 29.0) - 1.0;   // triangular
        col += g * uGrain * (0.35 + 0.65 * (1.0 - smoothstep(0.0, 0.9, dot(col, vec3(0.333)))));
        float bar = 0.5 * (1.0 - (uRes.x / uRes.y) / 2.39) * uLetterbox;
        col *= step(bar, vUv.y) * step(vUv.y, 1.0 - bar);
        gl_FragColor = vec4(col, 1.0);
      }`, {
      tColor: { value: null }, tBloom: { value: null }, uRes: { value: new THREE.Vector2(width, height) },
      uExposure: { value: 1 }, uBloom: { value: 0.5 }, uVignette: { value: 0.3 }, uGrain: { value: 0.04 }, uAberration: { value: 0.001 },
      uSaturation: { value: 1 }, uContrast: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
      uFade: { value: 0 }, uFadeColor: { value: new THREE.Vector3() }, uLetterbox: { value: 0 }, uSeed: { value: 0 },
      uShake: { value: new THREE.Vector2() }, uZoom: { value: 1 },
    });

    this._lensRight = new THREE.Vector3(); this._lensUp = new THREE.Vector3(); this._fwd = new THREE.Vector3();
    this._tmp = new THREE.Vector3();
    /** Statistics of the last frame (ms). */
    this.stats = { updateMs: 0, renderMs: 0 };
  }

  /** Put camera, post, mirror and twin back to their defaults. main.js calls this before every scene update,
   *  so a scene only writes what it changes and nothing leaks from one scene into the next. */
  reset() {
    Object.assign(this.cam, {
      pos: [0, 1.2, 8], look: [0, 1.2, 0], roll: 0,     // roll in radians about the view axis
      fov: 35,                                           // vertical field of view, degrees
      aperture: 0,                                       // lens radius in world units (0 = everything sharp)
      focus: 8,                                          // distance of the sharp plane from the camera
    });
    Object.assign(this.post, {
      exposure: 1,
      bloom: 0.55, bloomThreshold: 0.95, bloomKnee: 0.5,
      vignette: 0.32,
      grain: 0.045,
      aberration: 0.0012,                                // chromatic fringing at the frame edge
      saturation: 1, contrast: 1,
      tint: [1, 1, 1],                                   // final colour multiplier
      fade: 0, fadeColor: [0, 0, 0],                     // mix to a flat colour (0..1): fades and flashes
      letterbox: 0,                                      // 0..1: black bars sliding in to 2.39:1
      shakeX: 0, shakeY: 0,                              // whole-image offset in fractions of the frame height
      zoom: 1,                                           // whole-image punch-in (1 = none)
    });
    Object.assign(this.mirror, { enabled: false, gain: 0.45, balance: 0 });
    this.twin = 0;
    this.background.set(0x000000);
    this.uniforms.uLightDir.value.set(0.35, 0.8, 0.6).normalize();
    this.uniforms.uFoilGain.value = 1;
  }

  _pass(material, target) {
    this._quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this._qscene, this._ortho);
  }

  /** Point the camera from stage.cam, with a lens offset (ox, oy in world units) and a sub-pixel jitter. */
  _applyCamera(ox, oy, jx, jy) {
    const c = this.cam, cam = this.camera;
    cam.fov = c.fov; cam.aspect = this.aspect;
    cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(c.look[0], c.look[1], c.look[2]);
    if (c.roll) cam.rotateZ(c.roll);
    cam.updateMatrixWorld(true);
    if (ox || oy) {
      const e = cam.matrixWorld.elements;
      this._lensRight.set(e[0], e[1], e[2]); this._lensUp.set(e[4], e[5], e[6]);
      cam.position.addScaledVector(this._lensRight, ox).addScaledVector(this._lensUp, oy);
      cam.updateMatrixWorld(true);
    }
    cam.updateProjectionMatrix();
    const p = cam.projectionMatrix.elements;
    const f = Math.max(0.05, c.focus);
    p[8] += -p[0] * ox / f - (2 * jx) / this.W;     // keep the focal plane registered, plus AA jitter
    p[9] += -p[5] * oy / f - (2 * jy) / this.H;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }

  /** Draw the 3D scene once (both mirror passes) into sceneRT. */
  _renderWorld() {
    const r = this.renderer, u = this.uniforms, m = this.mirror;
    r.setRenderTarget(this.sceneRT);
    r.setClearColor(this.background, 1);
    r.clear(true, true, true);
    const twinOn = this.twin > 0.5;
    if (m.enabled) {
      // reflection: the world flipped through y = 0, in the other look
      this.pass = "reflection"; this.passIsTwin = !twinOn;
      u.uTwinPass.value = 1 - this.twin;
      u.uPassGain.value = lerp(m.gain, 1, m.balance); u.uIsReflection.value = 1;
      this.fixed.visible = true; this.world.visible = true;
      this.world.scale.y = -1; this.world.updateMatrixWorld(true);
      this.camera.layers.set(0); this.camera.layers.enable(this.passIsTwin ? 2 : 1); this.camera.layers.enable(4);
      r.render(this.scene, this.camera);
      r.clearDepth();
      this.fixed.visible = false;
    }
    this.pass = "upright"; this.passIsTwin = twinOn;
    u.uTwinPass.value = this.twin;
    u.uPassGain.value = m.enabled ? lerp(1, m.gain, m.balance) : 1; u.uIsReflection.value = 0;
    this.world.scale.y = 1; this.world.updateMatrixWorld(true);
    this.camera.layers.set(0); this.camera.layers.enable(this.passIsTwin ? 2 : 1); this.camera.layers.enable(3);
    r.render(this.scene, this.camera);
    this.fixed.visible = true;
    if (this.front.children.length) { r.clearDepth(); u.uPassGain.value = 1; r.render(this._frontScene, this.camera); }
  }

  /**
   * Render the frame at time t to the page. `update(ts, sub)` is called once per subframe with the subframe
   * time: it must set object transforms, redraw dynamic canvases and write stage.cam / stage.post / stage.twin.
   */
  renderFrame(t, update) {
    const r = this.renderer, N = Math.max(1, this.subframes | 0), frame = Math.round(t * this.fps);
    const t0 = performance.now();
    let updMs = 0;
    r.setRenderTarget(this.accRT); r.setClearColor(0x000000, 1); r.clear(true, false, false);
    const rot = hash(frame, 11) * TAU;
    for (let k = 0; k < N; k++) {
      const ts = t + (N > 1 ? ((k + 0.5) / N) * (this.shutter / this.fps) : 0);   // forward shutter: a change at t shows fully on its own frame
      const tu = performance.now();
      this.uniforms.uTime.value = ts;
      update(ts, k);
      // deferred work that needs the final camera of this subframe (puppets fit and draw their canvases here)
      if (this.preRender.size) { for (const fn of this.preRender) fn(); this.preRender.clear(); }
      updMs += performance.now() - tu;
      // lens sample on a Vogel disc, AA jitter on a small rotated grid
      const a = k * 2.399963 + rot, rad = N > 1 ? Math.sqrt((k + 0.5) / N) : 0;
      const ox = Math.cos(a) * rad * this.cam.aperture, oy = Math.sin(a) * rad * this.cam.aperture;
      const jx = N > 1 ? (((k * 0.618034) % 1) - 0.5) * 0.9 : 0, jy = N > 1 ? (((k * 0.754878) % 1) - 0.5) * 0.9 : 0;
      this._applyCamera(ox, oy, jx, jy);
      this._renderWorld();
      this._accMat.uniforms.tMap.value = this.sceneRT.texture; this._accMat.uniforms.uW.value = 1 / N;
      this._pass(this._accMat, this.accRT);
    }
    // bloom
    const p = this.post, B = this.bloomRT;
    this._brightMat.uniforms.tMap.value = this.accRT.texture;
    this._brightMat.uniforms.uTexel.value.set(1 / this.W, 1 / this.H);
    this._brightMat.uniforms.uThreshold.value = p.bloomThreshold; this._brightMat.uniforms.uKnee.value = p.bloomKnee;
    this._pass(this._brightMat, B[0].down);
    for (let i = 1; i < B.length; i++) {
      this._downMat.uniforms.tMap.value = B[i - 1].down.texture;
      this._downMat.uniforms.uTexel.value.set(1 / B[i - 1].w, 1 / B[i - 1].h);
      this._pass(this._downMat, B[i].down);
    }
    let src = B[B.length - 1].down.texture, sw = B[B.length - 1].w, sh = B[B.length - 1].h;
    for (let i = B.length - 2; i >= 0; i--) {
      this._upMat.uniforms.tMap.value = src; this._upMat.uniforms.tAdd.value = B[i].down.texture;
      this._upMat.uniforms.uTexel.value.set(1 / sw, 1 / sh); this._upMat.uniforms.uSpread.value = 1;
      this._pass(this._upMat, B[i].up);
      src = B[i].up.texture; sw = B[i].w; sh = B[i].h;
    }
    // final
    const f = this._finalMat.uniforms;
    f.tColor.value = this.accRT.texture; f.tBloom.value = src;
    f.uExposure.value = p.exposure; f.uBloom.value = p.bloom / B.length * 2.2; f.uVignette.value = p.vignette; f.uGrain.value = p.grain;
    f.uAberration.value = p.aberration; f.uSaturation.value = p.saturation; f.uContrast.value = p.contrast;
    f.uTint.value.set(p.tint[0], p.tint[1], p.tint[2]);
    f.uFade.value = clamp(p.fade); f.uFadeColor.value.set(p.fadeColor[0], p.fadeColor[1], p.fadeColor[2]);
    f.uLetterbox.value = p.letterbox; f.uSeed.value = hash(frame, 3) * 100;
    f.uShake.value.set(p.shakeX * this.H / this.W, p.shakeY); f.uZoom.value = p.zoom;
    this._pass(this._finalMat, null);
    this.stats.updateMs = updMs; this.stats.renderMs = performance.now() - t0;
  }

  /**
   * Rectangle of the plane z = 0 of `object` (in the object's local x,y) that the camera can currently see,
   * as { x0, y0, x1, y1 }, or null if the plane is edge-on or behind the camera. Uses stage.cam (no lens offset).
   * `flipY` gives the answer for the reflection of the object in the mirror floor.
   */
  visibleRectOn(object, flipY = false, margin = 0.06) {
    this._applyCamera(0, 0, 0, 0);
    const cam = this.camera;
    object.updateWorldMatrix(true, false);
    const mw = object.matrixWorld.clone();
    if (flipY) mw.premultiply(new THREE.Matrix4().makeScale(1, -1, 1));
    const inv = mw.clone().invert();
    const origin = cam.position.clone().applyMatrix4(inv);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, ok = 0;
    for (let i = 0; i < 16; i++) {
      const sx = [-1, -1, 1, 1, 0, 0, -1, 1, -0.5, 0.5, -0.5, 0.5, 0, 0, -0.5, 0.5][i] * (1 + margin);
      const sy = [-1, 1, -1, 1, -1, 1, 0, 0, -1, -1, 1, 1, 0, 0.5, 0.5, 0][i] * (1 + margin);
      const pw = this._tmp.set(sx, sy, 0.5).unproject(cam).applyMatrix4(inv);
      const dx = pw.x - origin.x, dy = pw.y - origin.y, dz = pw.z - origin.z;
      if (Math.abs(dz) < 1e-6) continue;
      const s = -origin.z / dz;
      if (s <= 0) continue;
      const x = origin.x + dx * s, y = origin.y + dy * s;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); ok++;
    }
    return ok >= 12 ? { x0, y0, x1, y1 } : null;
  }

  /** World units covered by the frame height at distance d from the camera, for stage.cam.fov. */
  frameHeightAt(d) { return 2 * d * Math.tan((this.cam.fov * DEG) / 2); }
}
