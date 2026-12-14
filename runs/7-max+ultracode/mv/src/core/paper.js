// "Paper": everything in the video is a flat sheet with a 2D canvas drawing on it, standing in 3D space.
//
//   Layer  - a rectangle with its own canvas that you redraw (puppets, lettering, walls, anything animated in 2D)
//   Card   - a playing card: rounded rectangle, a face canvas and a back canvas
//   Swarm  - hundreds or thousands of cards in one draw call (faces from an atlas)
//
// One shader draws them all. What it adds to the flat canvas image:
//   * FOIL: any pixel painted in the exact gold key colour PAL.gold becomes stamped gold foil that glints as the
//     sheet tilts and blooms. Just paint with PAL.gold.
//   * TWIN LOOK: in the twin pass (see stage.js) the image becomes a cold negative: ivory stock turns navy-black,
//     black ink turns silver-white, red turns cyan, foil turns ice-white.
//   * simple lighting, rounded corners, a back side.
// Canvases are uploaded premultiplied and decoded in the shader, so soft edges never fringe.
import * as THREE from "three";
import { hexToRgb } from "./util.js";

/** The palette. Paint canvases with these. `gold` is the foil key: use it only where you want foil. */
export const PAL = {
  ink: "#0b0b10",        // black of the void and of printed line work
  ivory: "#f1e6cf",      // card stock
  ivoryDark: "#d9c9a8",  // shaded stock
  gold: "#d6a94a",       // FOIL KEY
  goldDeep: "#8a6420",   // flat (non-foil) dark gold for shading under foil
  red: "#c2332b",        // hearts, diamonds, the Jack's colour
  redDeep: "#7c1c1a",
  blue: "#27407f",       // court-card blue
  blueDeep: "#162550",
  silver: "#9fc3ff",     // the twin's line colour (used for elements that are cold in BOTH worlds)
  white: "#fffaf0",      // gloves, highlights
  kintsugi: "#ff2bd6",   // SECOND FOIL KEY: becomes gold foil in BOTH worlds (gold seams on the cold twin). Never use it as a colour.
};

const VS = /* glsl */ `
  varying vec2 vUv; varying vec3 vN; varying vec3 vPosW;
  #ifdef SWARM
    attribute vec4 aCell; attribute vec4 aFx; varying vec4 vCell; varying vec4 vFx;
  #endif
  void main(){
    vUv = uv;
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
    #ifdef SWARM
      vCell = aCell; vFx = aFx;
    #endif
    vec4 pw = m * vec4(position, 1.0);
    vPosW = pw.xyz;
    vN = normalize(mat3(m) * normal);
    gl_Position = projectionMatrix * viewMatrix * pw;
  }`;

const FS = /* glsl */ `
  uniform sampler2D map, mapBack;
  uniform float uTwinPass, uPassGain, uTime, uFoilGain, uIsReflection;        // shared with the stage
  uniform float uMirrorDim, uBackCold;
  uniform vec3 uLightDir;
  uniform float uTwinAmount, uOpacity, uLit, uFoil, uGain, uRound, uAspect, uBackMode, uEdge;
  uniform vec3 uTint;
  uniform vec4 uCell, uBackCell;
  varying vec2 vUv; varying vec3 vN; varying vec3 vPosW;
  #ifdef SWARM
    varying vec4 vCell; varying vec4 vFx;
  #endif
  const vec3 GOLD_KEY = vec3(${hexToRgb(PAL.gold).map((v) => v.toFixed(4)).join(", ")});
  const vec3 KIN_KEY = vec3(${hexToRgb(PAL.kintsugi).map((v) => v.toFixed(4)).join(", ")});
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  void main(){
    bool front = gl_FrontFacing;
    vec4 cell = uCell; float opacity = uOpacity; float gain = uGain; float twinAmt = uTwinAmount;
    #ifdef SWARM
      cell = vCell; opacity *= vFx.x; gain *= vFx.y; twinAmt *= vFx.z;
    #endif
    vec2 uvf = front ? vUv : vec2(1.0 - vUv.x, vUv.y);
    vec4 s;
    if (front || uBackMode < 0.5) s = texture2D(map, cell.xy + uvf * cell.zw);
    else if (uBackMode < 1.5) s = texture2D(mapBack, uBackCell.xy + uvf * uBackCell.zw);
    else { s = texture2D(mapBack, uBackCell.xy + uvf * uBackCell.zw); s *= texture2D(map, cell.xy + vUv * cell.zw).a; }
    float a = s.a;
    vec3 cs = a > 0.002 ? clamp(s.rgb / a, 0.0, 1.0) : vec3(0.0);            // straight colour, sRGB-encoded (clamped: filtering can overshoot)
    // shape
    float d = -1.0;
    if (uRound > 0.0) {
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      vec2 b = 0.5 * vec2(uAspect, 1.0) - uRound;
      d = length(max(abs(p) - b, 0.0)) + min(max(abs(p).x - b.x, abs(p).y - b.y), 0.0) - uRound;
      float aa = max(fwidth(d), 1e-5);
      a *= 1.0 - smoothstep(-aa, aa, d);
    }
    a *= opacity;
    if (a < 0.003) discard;

    vec3 N = normalize(vN); if (!front) N = -N;
    vec3 V = normalize(cameraPosition - vPosW);
    vec3 L = normalize(uLightDir);
    float ndl = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
    float diff = mix(1.0, 0.42 + 0.72 * ndl * ndl, uLit);

    // foil
    float foil = (1.0 - smoothstep(0.07, 0.20, distance(cs, GOLD_KEY))) * uFoil;
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 40.0);
    float tilt = dot(N, vec3(7.0, 4.5, 0.0)) + dot(V, vec3(3.0, 4.0, 0.0)) + dot(vPosW, vec3(0.9, 0.55, 0.35));
    float band = 0.5 + 0.5 * sin(dot(vUv, vec2(5.2, 3.4)) + tilt + uTime * 0.8);
    float sheen = pow(band, 5.0);
    float sparkle = step(0.9925, h21(floor(vUv * vec2(260.0 * uAspect, 260.0)))) * band * band;
    float foilLight = (0.55 + 1.7 * sheen + 2.4 * spec + 2.5 * sparkle) * uFoilGain;

    vec3 lin = pow(cs, vec3(2.2));
    vec3 warm = lin * diff;
    vec3 foilWarm = vec3(0.30, 0.185, 0.045) + vec3(1.0, 0.74, 0.30) * foilLight * 0.62;
    warm = mix(warm, foilWarm, foil);

    // twin look: a cold negative
    vec3 neg = 1.0 - cs;
    neg = mix(vec3(dot(neg, vec3(0.2126, 0.7152, 0.0722))), neg, 0.55);
    neg = pow(neg * vec3(0.62, 0.82, 1.12), vec3(2.2)) * 1.05 + vec3(0.0025, 0.0045, 0.011);
    vec3 cold = neg * diff * ((!front && uBackMode > 0.5) ? uBackCold : 1.0);   // a back's ink ground stays dark when cold
    vec3 foilCold = vec3(0.03, 0.06, 0.11) + vec3(0.62, 0.84, 1.25) * foilLight * 0.42;
    cold = mix(cold, foilCold, foil);

    vec3 col = mix(warm, cold, clamp(uTwinPass * twinAmt, 0.0, 1.0));
    // gold seams: the kintsugi key, or what it turns into inside a canvas-painted negative (see cards.js)
    float kin = max(1.0 - smoothstep(0.10, 0.30, distance(cs, KIN_KEY)), 1.0 - smoothstep(0.10, 0.26, distance(cs, vec3(0.0, 0.668, 0.158)))) * uFoil;
    col = mix(col, (vec3(0.34, 0.20, 0.05) + vec3(1.0, 0.74, 0.30) * foilLight * 0.8) * 1.15, kin);
    if (uRound > 0.0) col *= 1.0 - uEdge * smoothstep(-0.014, 0.0, d);     // darker rim reads as card thickness
    col *= uTint * gain * uPassGain * mix(1.0, uMirrorDim, uIsReflection);
    #ifdef PREMULT
      gl_FragColor = vec4(col * a, a);
    #else
      gl_FragColor = vec4(col, a);
    #endif
    #ifdef ADDITIVE
      gl_FragColor.a = 0.0;
    #endif
  }`;

const _white = (() => {
  let tex = null;
  return () => {
    if (!tex) { tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); tex.needsUpdate = true; }
    return tex;
  };
})();

/** Wrap a canvas as a texture the paper shader understands (premultiplied, undecoded, mipmapped). */
export function canvasTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  t.premultiplyAlpha = true;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  return t;
}

/** Make a canvas and its 2D context. */
export function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}

/**
 * The shared material. opts:
 *   map, mapBack (THREE.Texture)   mode: "cutout" (default: hard-edged sheet, depth-correct, anti-aliased by
 *   alpha-to-coverage) | "alpha" (soft translucent things: shadows, veils; no depth write) | "add" (light: glows, beams)
 *   lit 0..1 (shade by orientation)  foil 0..1  twin 0..1 (how much it turns cold in the twin pass)
 *   round (corner radius as a fraction of the height)  aspect (w/h, needed with round)  edge (rim darkening)
 *   backMode: 0 same image seen from behind | 1 mapBack | 2 mapBack cut to the front image's silhouette
 *   opacity, gain (brightness, >1 blooms), tint [r,g,b]
 *   mirrorDim  extra brightness factor for this sheet's image in the floor reflection (1 = none)
 *   backCold   brightness of the BACK side's non-foil colours in the cold look (default 0.2: a card back's ink
 *              ground would otherwise turn into a bright silver slab; its foil lines stay bright)
 */
export function paperMaterial(stage, opts = {}) {
  const mode = opts.mode || "cutout";
  const defines = {};
  if (mode !== "cutout") defines.PREMULT = 1;
  if (mode === "add") defines.ADDITIVE = 1;
  if (opts.swarm) defines.SWARM = 1;
  const u = stage.uniforms;
  const mat = new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, defines, side: THREE.DoubleSide,
    uniforms: {
      map: { value: opts.map || _white() }, mapBack: { value: opts.mapBack || _white() },
      uTwinPass: u.uTwinPass, uPassGain: u.uPassGain, uTime: u.uTime, uFoilGain: u.uFoilGain, uLightDir: u.uLightDir,
      uIsReflection: u.uIsReflection, uMirrorDim: { value: opts.mirrorDim ?? 1 }, uBackCold: { value: opts.backCold ?? 0.2 },
      uTwinAmount: { value: opts.twin ?? 1 }, uOpacity: { value: opts.opacity ?? 1 }, uLit: { value: opts.lit ?? 0 },
      uFoil: { value: opts.foil ?? 1 }, uGain: { value: opts.gain ?? 1 }, uRound: { value: opts.round ?? 0 },
      uAspect: { value: opts.aspect ?? 1 }, uBackMode: { value: opts.backMode ?? (opts.mapBack ? 1 : 0) }, uEdge: { value: opts.edge ?? 0 },
      uTint: { value: new THREE.Vector3(...(opts.tint || [1, 1, 1])) },
      uCell: { value: new THREE.Vector4(0, 0, 1, 1) }, uBackCell: { value: new THREE.Vector4(0, 0, 1, 1) },
    },
  });
  if (mode === "cutout") { mat.alphaToCoverage = true; mat.transparent = false; mat.depthWrite = true; }
  else {
    mat.transparent = true; mat.depthWrite = false; mat.blending = THREE.CustomBlending; mat.blendEquation = THREE.AddEquation;
    mat.blendSrc = THREE.OneFactor; mat.blendDst = mode === "add" ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor;
    mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  }
  return mat;
}

const _plane = new THREE.PlaneGeometry(1, 1);
/** three.js layer numbers used to show an object in only one of the two mirror passes:
 *  ONLY_WARM / ONLY_TWIN follow the look (they swap when stage.twin = 1); ONLY_UPRIGHT / ONLY_REFLECTION follow
 *  the geometry (e.g. markings that lie ON the mirror floor are ONLY_UPRIGHT). Use mesh.layers.set(N). */
export const ONLY_WARM = 1, ONLY_TWIN = 2, ONLY_UPRIGHT = 3, ONLY_REFLECTION = 4;

/** Mesh of a unit plane with a paper material whose uniforms are re-sent for every draw (both mirror passes). */
export function paperMesh(material) {
  const mesh = new THREE.Mesh(_plane, material);
  mesh.onBeforeRender = () => { material.uniformsNeedUpdate = true; };
  return mesh;
}

/**
 * A rectangle of paper with its own canvas.
 *   const L = new Layer(stage, { w: 4, h: 5, ppu: 400 });   // 4 x 5 world units, 400 canvas pixels per unit
 *   scene.add(L.group);  L.group.position.set(...)
 *   L.draw((g) => { ... });   // g is a 2D context in LOCAL UNITS: origin at the layer centre, x right, Y UP
 * For text inside draw() call L.text(...) (it un-flips the y axis for you) or flip yourself with g.scale(1,-1).
 * L.drawPx((g, wPx, hPx) => {...}) gives plain pixel coordinates instead (origin top-left, y down).
 * Set L.material.uniforms.uOpacity.value etc. to animate material settings; L.show("warm"|"twin"|"both") limits
 * the layer to one of the two mirror passes.
 */
export class Layer {
  constructor(stage, { w = 1, h = 1, ppu = 256, pxW, pxH, maxPx = 2048, ...matOpts } = {}) {
    this.stage = stage; this.w = w; this.h = h;
    let cw = pxW || w * ppu, ch = pxH || h * ppu;
    const k = Math.min(1, maxPx / Math.max(cw, ch));
    this.canvas = makeCanvas(cw * k, ch * k);
    this.g = this.canvas.getContext("2d");
    this.texture = canvasTexture(this.canvas);
    this.material = paperMaterial(stage, { ...matOpts, map: this.texture, aspect: w / h });
    this.mesh = paperMesh(this.material);
    this.group = new THREE.Group();
    this.group.add(this.mesh);
    /** the part of the layer's local rectangle that the canvas currently covers */
    this.view = { x0: -w / 2, y0: -h / 2, x1: w / 2, y1: h / 2 };
    this._applyView();
  }
  _applyView() {
    const v = this.view;
    this.mesh.scale.set(v.x1 - v.x0, v.y1 - v.y0, 1);
    this.mesh.position.set((v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2, 0);
  }
  /** Canvas pixels per local unit for the current view. */
  get ppu() { return this.canvas.width / (this.view.x1 - this.view.x0); }
  /**
   * Make the canvas cover only the part of the layer the camera sees (so close-ups stay sharp). Call it before
   * draw() whenever the camera or the layer moved. `reflection` = fit for the mirrored image instead.
   * Falls back to the whole layer when the sheet is edge-on.
   */
  fitToCamera(reflection = false) {
    const full = { x0: -this.w / 2, y0: -this.h / 2, x1: this.w / 2, y1: this.h / 2 };
    const r = this.stage.visibleRectOn(this.group, reflection, 0.08);
    let v = full;
    if (r) {
      const x0 = Math.max(full.x0, r.x0), y0 = Math.max(full.y0, r.y0), x1 = Math.min(full.x1, r.x1), y1 = Math.min(full.y1, r.y1);
      if (x1 - x0 > 1e-3 && y1 - y0 > 1e-3) {
        // grow to the canvas aspect so that canvas pixels stay square
        const ca = this.canvas.width / this.canvas.height;
        let vw = x1 - x0, vh = y1 - y0;
        if (vw / vh > ca) vh = vw / ca; else vw = vh * ca;
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        v = { x0: cx - vw / 2, y0: cy - vh / 2, x1: cx + vw / 2, y1: cy + vh / 2 };
        if (vw >= this.w && vh >= this.h) v = full;
      }
    }
    this.view = v; this._applyView();
    return this;
  }
  /** Reset the canvas to cover the whole layer. */
  fitAll() { this.view = { x0: -this.w / 2, y0: -this.h / 2, x1: this.w / 2, y1: this.h / 2 }; this._applyView(); return this; }
  /** Clear and draw in local units (origin at the layer centre, y up). */
  draw(fn) {
    const g = this.g, v = this.view, sx = this.canvas.width / (v.x1 - v.x0), sy = this.canvas.height / (v.y1 - v.y0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(sx, 0, 0, -sy, -v.x0 * sx, v.y1 * sy);
    g.save(); fn(g, this); g.restore();
    this.texture.needsUpdate = true;
    return this;
  }
  /** Clear and draw in canvas pixels (origin top-left, y down). Ignores the view: use with fitAll(). */
  drawPx(fn) {
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.save(); fn(g, this.canvas.width, this.canvas.height, this); g.restore();
    this.texture.needsUpdate = true;
    return this;
  }
  /** Draw upright text at local (x, y) inside draw(). size = font size in local units (cap height is about 0.72 of it).
   *  font: "LatoBlk" (weight 900) | "LatoBold" (700) | "LatoReg" (400) | "LatoLight" (300) | "InterVar" (any weight 100-900).
   *  Only printable ASCII; other fonts or characters stop the render (core/fontguard.js). spacing = letter spacing in local units. */
  text(str, x, y, size, { font = "LatoBlk", weight = 900, color = PAL.ink, align = "center", baseline = "middle", spacing = 0, rotate = 0 } = {}) {
    const g = this.g;
    g.save();
    g.translate(x, y); g.scale(1, -1); if (rotate) g.rotate(rotate);
    g.font = `${weight} ${size}px "${font}"`;
    g.textAlign = align; g.textBaseline = baseline; g.fillStyle = color;
    if (spacing) g.letterSpacing = `${spacing}px`;
    g.fillText(str, 0, 0);
    g.restore();
  }
  /** "warm": only where the warm world is drawn, "twin": only where the twin is drawn (these two swap when
   *  stage.twin = 1); "upright": never in the floor reflection; "reflection": only in the floor reflection; "both". */
  show(which) { this.mesh.layers.set({ warm: ONLY_WARM, twin: ONLY_TWIN, upright: ONLY_UPRIGHT, reflection: ONLY_REFLECTION }[which] ?? 0); return this; }
  set opacity(v) { this.material.uniforms.uOpacity.value = v; }
  set gain(v) { this.material.uniforms.uGain.value = v; }
  dispose() { this.texture.dispose(); this.material.dispose(); }
}

/** Card size in world units (poker proportion 63 x 88 mm). */
export const CARD_W = 1.0, CARD_H = 1.4, CARD_R = 0.058;

/**
 * A playing card. face / back are THREE.Texture (see canvasTexture) - usually from the card painters' cache.
 *   const c = new Card(stage, { face, back });  scene.add(c.group);
 *   c.group.position / rotation / scale as usual. rotation.y = Math.PI shows the back.
 */
export class Card {
  constructor(stage, { face, back, w = CARD_W, h = CARD_H, lit = 0.85, edge = 0.35, ...matOpts } = {}) {
    this.stage = stage; this.w = w; this.h = h;
    this.material = paperMaterial(stage, { lit, edge, ...matOpts, map: face, mapBack: back, backMode: back ? 1 : 0, round: CARD_R * (CARD_H / 1.4), aspect: w / h });
    this.mesh = paperMesh(this.material);
    this.mesh.scale.set(w, h, 1);
    this.group = new THREE.Group();
    this.group.add(this.mesh);
  }
  set face(tex) { this.material.uniforms.map.value = tex; }
  set back(tex) { this.material.uniforms.mapBack.value = tex; this.material.uniforms.uBackMode.value = 1; }
  set opacity(v) { this.material.uniforms.uOpacity.value = v; }
  set gain(v) { this.material.uniforms.uGain.value = v; }
  set twin(v) { this.material.uniforms.uTwinAmount.value = v; }
  /** Colour multiplier [r, g, b] (1,1,1 = none). */
  set tint(v) { this.material.uniforms.uTint.value.set(v[0], v[1], v[2]); }
}

/**
 * Many cards in one draw call.
 *   const s = new Swarm(stage, { count: 2000, atlas, cols: 4, rows: 4, back });   // atlas = texture of cols x rows faces
 *   scene.add(s.mesh);
 *   in update(): for each i: s.set(i, { pos:[x,y,z], rot:[rx,ry,rz], scale: 1, cell: 5, opacity: 1, gain: 1 }); then s.commit();
 * Cells count from the top-left of the atlas, row by row. `back` is one texture shared by all.
 */
export class Swarm {
  constructor(stage, { count, atlas, cols = 1, rows = 1, back, w = CARD_W, h = CARD_H, lit = 0.85, edge = 0.35, ...matOpts }) {
    this.count = count; this.cols = cols; this.rows = rows;
    this.material = paperMaterial(stage, { lit, edge, ...matOpts, swarm: true, map: atlas, mapBack: back, backMode: back ? 1 : 0, round: CARD_R, aspect: w / h });
    const geo = new THREE.PlaneGeometry(w, h);
    this._cell = new Float32Array(count * 4); this._fx = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { this._cell.set([0, 1 - 1 / rows, 1 / cols, 1 / rows], i * 4); this._fx.set([1, 1, 1, 0], i * 4); }
    geo.setAttribute("aCell", new THREE.InstancedBufferAttribute(this._cell, 4));
    geo.setAttribute("aFx", new THREE.InstancedBufferAttribute(this._fx, 4));
    this.mesh = new THREE.InstancedMesh(geo, this.material, count);
    this.mesh.frustumCulled = false;
    this.mesh.onBeforeRender = () => { this.material.uniformsNeedUpdate = true; };
    this._o = new THREE.Object3D();
  }
  set(i, { pos, rot, scale = 1, cell, opacity, gain, twin }) {
    const o = this._o;
    o.position.set(pos[0], pos[1], pos[2]);
    if (rot) o.rotation.set(rot[0], rot[1], rot[2]); else o.rotation.set(0, 0, 0);
    if (typeof scale === "number") o.scale.set(scale, scale, scale); else o.scale.set(scale[0], scale[1], scale[2] ?? 1);
    o.updateMatrix();
    this.mesh.setMatrixAt(i, o.matrix);
    if (cell !== undefined) {
      const cx = cell % this.cols, cy = Math.floor(cell / this.cols);
      this._cell.set([cx / this.cols, 1 - (cy + 1) / this.rows, 1 / this.cols, 1 / this.rows], i * 4);
    }
    if (opacity !== undefined) this._fx[i * 4] = opacity;
    if (gain !== undefined) this._fx[i * 4 + 1] = gain;
    if (twin !== undefined) this._fx[i * 4 + 2] = twin;
  }
  commit() {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.geometry.attributes.aCell.needsUpdate = true;
    this.mesh.geometry.attributes.aFx.needsUpdate = true;
  }
}

/** Flat-colour mesh material that follows the mirror passes (use for lines, bars, simple solids).
 *  color: hex string; gain > 1 blooms; mode "solid" | "alpha" | "add". */
export function solidMaterial(stage, { color = PAL.gold, gain = 1, opacity = 1, mode = "solid", twinColor = null } = {}) {
  const u = stage.uniforms;
  const lin = (hex) => new THREE.Vector3(...hexToRgb(hex).map((v) => Math.pow(v, 2.2)));
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: lin(color) }, uTwinColor: { value: lin(twinColor || PAL.silver) }, uUseTwin: { value: twinColor === false ? 0 : 1 },
      uGain: { value: gain }, uOpacity: { value: opacity }, uTwinPass: u.uTwinPass, uPassGain: u.uPassGain },
    vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uColor, uTwinColor; uniform float uGain, uOpacity, uTwinPass, uPassGain, uUseTwin;
      void main(){ vec3 c = mix(uColor, uTwinColor, uTwinPass * uUseTwin) * uGain * uPassGain; gl_FragColor = vec4(c * uOpacity, ${mode === "add" ? "0.0" : "uOpacity"}); }`,
  });
  if (mode !== "solid") {
    mat.transparent = true; mat.depthWrite = false; mat.blending = THREE.CustomBlending; mat.blendEquation = THREE.AddEquation;
    mat.blendSrc = THREE.OneFactor; mat.blendDst = mode === "add" ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor;
  }
  mat.userData.setColor = (hex) => mat.uniforms.uColor.value.copy(lin(hex));
  return mat;
}
/** Mesh with a solidMaterial whose uniforms follow both mirror passes. */
export function solidMesh(geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.onBeforeRender = () => { material.uniformsNeedUpdate = true; };
  return mesh;
}
