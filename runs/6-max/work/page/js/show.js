// The show: builds the stage and directs every frame (sets, lights, camera, cuts, post) from song time.
import * as THREE from 'three';
import { Dancer } from './body.js';
import { PlanarMirror } from './mirror.js';
import { Floor } from './floor.js';
import { Columns, GoldWall, Kings, Queens, Coins, Cage, Hearts, ShardField, Beams, Dust, Tally, makeSign, ScreenGlass, makeWord, Rays } from './props.js';
import { POST_DEFAULTS } from './post.js';
import * as C from './choreo.js';
import { BAR, COUNT, KICK, SNARE, HAT, pulse, env, hitsIn } from './song.js';
import { Overlay, cropRect, cropAmount } from './overlay.js';
import { clamp, lerp, ss, span, easeOut, easeIn, easeInOut, win, noise1 } from './util.js';

const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const T = (bar, count = 1) => Math.round((bar * BAR + (count - 1) * COUNT) * 30) / 30;

// ---------------------------------------------------------------- environments (what the mirror body reflects)
function makeEnv(renderer, panels, bg) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(...bg);
  for (const p of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(...p.color).multiplyScalar(p.i), side: THREE.DoubleSide }));
    m.position.set(...p.pos);
    m.lookAt(...(p.look || [0, 0, 0]));
    s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0, 0.1, 100);
  pm.dispose();
  return rt.texture;
}
const COOL = [0.72, 0.84, 1.0], WARM = [1.0, 0.70, 0.30], WHITE = [1.0, 0.95, 0.88];
const ENV_HALL = [
  { w: 7, h: 7, pos: [0, 7, 1], color: COOL, i: 2.0 },
  { w: 0.5, h: 6, pos: [-6, 1.5, 1.5], color: WARM, i: 9 },
  { w: 0.5, h: 6, pos: [-5, 1.5, -3.5], color: WARM, i: 9 },
  { w: 0.5, h: 6, pos: [6, 1.5, 1.5], color: COOL, i: 7 },
  { w: 0.5, h: 6, pos: [5, 1.5, -3.5], color: COOL, i: 7 },
  { w: 12, h: 5, pos: [0, 2, 9], color: COOL, i: 0.40 },
  { w: 1.2, h: 7, pos: [-2.5, 2, -7], color: WARM, i: 6 },
  { w: 1.2, h: 7, pos: [2.5, 2, -7], color: COOL, i: 6 },
  { w: 10, h: 10, pos: [0, -3, 0], color: WARM, i: 0.10 },
];
const ENV_GOLD = [
  { w: 8, h: 8, pos: [0, 7, 1], color: [1.0, 0.86, 0.62], i: 2.4 },
  { w: 16, h: 7, pos: [0, 2, -7], color: WARM, i: 1.5 },
  { w: 12, h: 7, pos: [-8, 2, 0], color: WARM, i: 1.0 },
  { w: 12, h: 7, pos: [8, 2, 0], color: WARM, i: 1.0 },
  { w: 14, h: 5, pos: [0, 2, 9], color: [1.0, 0.8, 0.5], i: 0.6 },
  { w: 0.6, h: 6, pos: [-4, 1.5, 4], color: WHITE, i: 10 },
  { w: 0.6, h: 6, pos: [4.5, 1.5, 3], color: WHITE, i: 8 },
  { w: 10, h: 10, pos: [0, -3, 0], color: WARM, i: 0.30 },
];
const ENV_GAME = [
  { w: 6, h: 6, pos: [0, 7, 1], color: [1.0, 0.88, 0.7], i: 2.6 },
  { w: 0.6, h: 7, pos: [-6, 1.5, 1], color: WARM, i: 11 },
  { w: 0.6, h: 7, pos: [6, 1.5, 1], color: WARM, i: 11 },
  { w: 1.4, h: 7, pos: [-3, 2, -7], color: WARM, i: 7 },
  { w: 1.4, h: 7, pos: [3, 2, -7], color: WHITE, i: 6 },
  { w: 12, h: 5, pos: [0, 2, 9], color: [1.0, 0.85, 0.7], i: 0.38 },
  { w: 10, h: 10, pos: [0, -3, 0], color: WARM, i: 0.14 },
];

const HERO_A1 = [0, 0, -2.2];   // act 1: he stands before the mirror (which is at z = -3) and faces it
const MIRROR_Z = -3.0, MIRROR_W = 2.5, MIRROR_Y0 = 0.08, MIRROR_H = 3.9;
const BARS = 0.5 * (16 / 9) / 2.39;   // visible half-height of a 2.39:1 letterbox in a 16:9 frame

export class Show {
  constructor(renderer, pipe, W, H, Q) { Object.assign(this, { renderer, pipe, W, H, Q }); }

  async init() {
    const { renderer, W, H } = this;
    C.buildTracks();
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x010203, 0.03);
    const cam = this.camera = new THREE.PerspectiveCamera(35, W / H, 0.08, 140);
    scene.add(cam);
    const ENV_FACE = [...ENV_HALL, { w: 3.0, h: 4.4, pos: [0, 0.8, -1.2], color: WARM, i: 0.55 }, { w: 0.9, h: 2.2, pos: [0.2, 0.2, -1.15], color: [1.0, 0.8, 0.5], i: 2.4 },
      { w: 3.0, h: 0.5, pos: [0, 2.6, -1.1], color: [1.0, 0.8, 0.5], i: 1.6 }];
    this.env = { face: makeEnv(renderer, ENV_FACE, [0.022, 0.03, 0.05]), hall: makeEnv(renderer, ENV_HALL, [0.022, 0.03, 0.05]), gold: makeEnv(renderer, ENV_GOLD, [0.16, 0.10, 0.04]), game: makeEnv(renderer, ENV_GAME, [0.03, 0.022, 0.014]) };
    // (environment maps are set per material: see setEnv)

    // ---- floor
    this.floor = new Floor(28);
    scene.add(this.floor.mesh);
    this.floorRefl = new PlanarMirror([0, 0, 0], [0, 1, 0], W / 2, H / 2, { mips: true });
    // what lies under the board when the tiles fall away: a red glow that fades into black
    this.voidU = { uI: { value: 0 } };
    this.voidPlane = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ uniforms: this.voidU, fog: false,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uI; varying vec2 vP; void main(){ float r = length(vP); float g = exp(-r * r / 60.0) + 0.35 * exp(-r / 22.0);
        gl_FragColor = vec4(vec3(0.62, 0.035, 0.02) * g * uI, 1.0); }` }));
    this.voidPlane.rotation.x = -Math.PI / 2; this.voidPlane.position.y = -9;
    scene.add(this.voidPlane);

    // ---- hall
    this.columns = new Columns(30, 16, 11);
    scene.add(this.columns.mesh);
    this.dust = new Dust(700);
    this.dust.mat.uniforms.uPx.value = H;
    scene.add(this.dust.points);
    this.beams = new Beams(8);
    scene.add(this.beams.group);
    this.rays = new Rays(280);
    scene.add(this.rays.group);

    // ---- the mirror (act 1)
    this.mirrorRefl = new PlanarMirror([0, 2, MIRROR_Z], [0, 0, 1], W, H, {});
    const mg = this.mirror = new THREE.Group();
    this.glassU = {
      tRefl: { value: this.mirrorRefl.rt.texture }, uTexMat: { value: this.mirrorRefl.texMat }, uOn: { value: 1 },
      uRipA: { value: -1 }, uRipB: { value: -1 }, uImpA: { value: new THREE.Vector2(0.17, -0.57) }, uImpB: { value: new THREE.Vector2(-0.19, -0.55) },
      uFlood: { value: 0 }, uSize: { value: new THREE.Vector2(MIRROR_W, MIRROR_H) },
    };
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(MIRROR_W, MIRROR_H), new THREE.ShaderMaterial({
      uniforms: this.glassU, fog: false,
      vertexShader: `varying vec3 vWPos; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D tRefl; uniform mat4 uTexMat; uniform float uOn, uRipA, uRipB, uFlood; uniform vec2 uImpA, uImpB, uSize;
        varying vec3 vWPos; varying vec2 vUv;
        float ring(vec2 m, vec2 c, float t){ float d = length(m - c); return smoothstep(0.16, 0.0, abs(d - t * 2.6)) * exp(-t * 2.4) * step(0.0, t); }
        void main(){
          vec4 r = uTexMat * vec4(vWPos, 1.0);
          vec3 c = texture2D(tRefl, r.xy / r.w).rgb * uOn + vec3(0.006, 0.008, 0.012) * uOn;
          vec2 m = (vUv - 0.5) * uSize;
          c += vec3(1.0, 0.70, 0.28) * (ring(m, uImpA, uRipA) + ring(m, uImpB, uRipB)) * 3.0;
          float fd = min(length(m - uImpA), length(m - uImpB));
          float fl = smoothstep(uFlood * 4.2, uFlood * 4.2 - 1.3, fd) * step(0.001, uFlood);
          c = mix(c, vec3(1.0, 0.74, 0.36) * (1.2 + 2.2 * uFlood), fl);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    glass.position.set(0, MIRROR_Y0 + MIRROR_H / 2, MIRROR_Z);
    this.glass = glass;
    this.frameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.72, 0.3), fog: false });
    const fw = 0.055;
    for (const [w, h, x, y] of [[MIRROR_W + 2 * fw, fw, 0, MIRROR_Y0 - fw / 2], [MIRROR_W + 2 * fw, fw, 0, MIRROR_Y0 + MIRROR_H + fw / 2],
      [fw, MIRROR_H, -MIRROR_W / 2 - fw / 2, MIRROR_Y0 + MIRROR_H / 2], [fw, MIRROR_H, MIRROR_W / 2 + fw / 2, MIRROR_Y0 + MIRROR_H / 2]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), this.frameMat);
      b.position.set(x, y, MIRROR_Z);
      mg.add(b);
    }
    // the wall the mirror hangs on: a dark slab so the hall has a back
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshStandardMaterial({ color: 0x030304, roughness: 0.6, metalness: 0.2, envMapIntensity: 0.25 }));
    slab.position.set(0, 7, MIRROR_Z - 0.06);
    mg.add(glass, slab);
    scene.add(mg);

    // the ruler that stands beside the reflection (only the mirror sees it)
    const rg = this.ruler = new THREE.Group();
    const rmat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.7), fog: false });
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.018, 3.36, 0.018), rmat); pole.position.y = 1.68; rg.add(pole);
    for (let ft = 1; ft <= 11; ft++) {
      const big = ft === 6 || ft === 10;
      const tk = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.34 : (ft % 5 === 0 ? 0.22 : 0.12), big ? 0.022 : 0.012, 0.012), rmat);
      tk.position.set((big ? 0.17 : 0.06), ft * 0.3048, 0); rg.add(tk);
    }
    const lab = (txt, y) => { const m = makeWord(txt, 0.19, '"Bebas Neue"', 0.06); m.material.blending = THREE.NormalBlending; m.material.fog = false;
      m.material.color.setRGB(2.4, 1.8, 0.9); m.position.set(0.20 + m.userData.w / 2, y + 0.14, 0); rg.add(m); return m; };
    this.lab6 = lab('6 FT', 6 * 0.3048); this.lab10 = lab('10 FT', 10 * 0.3048);
    rg.position.set(-0.92, 0, HERO_A1[2] - 0.1);
    scene.add(rg);

    // ---- the room of gold (acts 2-3)
    this.wall = new GoldWall(112, 52);
    scene.add(this.wall.group);
    const hats = hitsIn(HAT, 15.9, 18.6).map((h) => h[0]);
    this.tally = new Tally(hats.slice(0, 15), [1.75, 0.95, 0.24]);
    this.wall.group.add(this.tally.mesh);
    this.sign = makeSign('APPLAUSE');
    this.sign.position.set(2.75, 3.72, -3.2);
    this.sign.rotation.set(0.10, -0.16, 0.02);
    scene.add(this.sign);

    // ---- the game (act 3)
    this.kings = new Kings([[-5.2, -4.4, 25.80, 26.40, 1], [-2.6, -4.4, 26.40, 27.00, 1], [0.0, -4.4, 27.00, 27.60, 1], [2.6, -4.4, 27.50, 28.00, 1], [5.2, -4.4, 27.90, 28.40, 1]]);
    scene.add(this.kings.group);
    this.queens = new Queens([[-3.1, -3.6], [2.6, -3.1]]);
    scene.add(this.queens.group);
    this.coins = new Coins(210, [this.queens.crownPos(0), this.queens.crownPos(1)], 30.2);
    scene.add(this.coins.mesh);
    this.cage = new Cage(14, 1.02, 5.2, [36.6, 37.0, 37.2, 36.6, 37.2, 37.0, 36.6]);
    scene.add(this.cage.group);
    this.hearts = new Hearts(150, 45.8, 47.25);
    scene.add(this.hearts.mesh);

    // ---- the hook: suspended shards, big type, the pane of glass in front of the lens
    this.shards = new ShardField(320);
    scene.add(this.shards.mesh);
    this.words = {
      rise: makeWord('RISE', 2.6), fall: makeWord('FALL', 2.6), ten: makeWord('TEN FEET', 1.5), tall: makeWord('TALL', 3.4),
      lie: makeWord("DON'T YOU LIE", 1.5), eyes: makeWord('EYES', 3.0),
    };
    for (const k in this.words) { scene.add(this.words[k]); this.words[k].visible = false; }
    this.glassBridge = new ScreenGlass(W / H, [0.56, -0.16], 44);
    this.glassEnd = new ScreenGlass(W / H, [0.0, -0.27], 71);
    cam.add(this.glassBridge.mesh, this.glassEnd.mesh);

    // ---- lights
    const spot = (shadow, size = 2048) => {
      const l = new THREE.SpotLight(0xffffff, 0, 60, 0.5, 0.6, 2);
      if (shadow) { l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0004; l.shadow.radius = 3; }
      scene.add(l, l.target);
      return l;
    };
    this.L = { key: spot(true), rimA: spot(false), rimB: spot(false), wallSpot: spot(true, 4096), top: spot(false), front: spot(false) };
    this.voidLight = new THREE.PointLight(0xff2a1a, 0, 30, 1.6);
    this.voidLight.position.set(0, -2.2, 0);
    scene.add(this.voidLight);

    // ---- dancers
    this.hero = new Dancer('shard');
    this.twin = new Dancer('gold');
    this.twin.setCrack(0, 0);
    this.shadowMan = new Dancer('ink');
    this.shadowMan.material.colorWrite = false; this.shadowMan.material.depthWrite = false;
    this.shadowMan.eyes.visible = false;
    scene.add(this.hero.group, this.twin.group, this.shadowMan.group);
    this.crew = [];
    const FORM = [[-1.35, -1.15], [1.35, -1.15], [-2.7, -2.3], [2.7, -2.3], [-4.05, -3.45], [4.05, -3.45]];
    FORM.forEach((f, i) => {
      const d = new Dancer('gold');
      d.setCrack(1, 0.5);
      d.u.uSeamColor.value.setRGB(1.0, 0.85, 0.55);
      d.group.position.set(f[0], 0, f[1]);
      d.home = f; d.row = Math.floor(i / 2) + 1; d.flip = f[0] < 0;
      scene.add(d.group); this.crew.push(d);
    });

    // materials that reflect the environment; the floor is left out on purpose (it uses its planar reflection)
    this.envMats = new Set();
    scene.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o !== this.floor.mesh) this.envMats.add(o.material); });
    this.setEnv(this.env.hall);

    // three film lamps for the "movie" bar: small hot discs that the streak pass turns into anamorphic flares
    this.lamps = new THREE.Group();
    this.lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), fog: false });
    for (const [x, y, z] of [[-1.5, 2.9, -3.4], [0.6, 3.6, -4.6], [-2.6, 1.7, -2.6]]) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), this.lampMat);
      l.position.set(x, y, z); l.lookAt(1.5, 0.5, 3.4);
      this.lamps.add(l);
    }
    scene.add(this.lamps);

    this.overlay = new Overlay(W, H);
    this.P = { ...POST_DEFAULTS };
    this.flashes = [];
    this._look = new THREE.Vector3(); this._head = new THREE.Vector3();
  }

  // ------------------------------------------------------------ helpers
  setEnv(tex) { if (this.curEnv === tex) return; this.curEnv = tex; for (const m of this.envMats) m.envMap = tex; }
  setCam(p, l, fov, roll = 0, shake = 0, t = 0) {
    const c = this.camera;
    const sx = shake * noise1(t * 31, 1), sy = shake * noise1(t * 29, 2);
    c.position.set(p[0] + sx, p[1] + sy, p[2]);
    c.up.set(Math.sin(roll), Math.cos(roll), 0);
    c.lookAt(l[0] + sx * 0.6, l[1] + sy * 0.6, l[2]);
    c.fov = fov;
  }
  light(l, color, intensity, pos, target, angle = 0.5, pen = 0.6) {
    l.color.setRGB(color[0], color[1], color[2]); l.intensity = intensity;
    l.position.set(pos[0], pos[1], pos[2]); l.target.position.set(target[0], target[1], target[2]);
    l.angle = angle; l.penumbra = pen;
  }
  lightsOff() { for (const k in this.L) this.L[k].intensity = 0; this.voidLight.intensity = 0; }
  hideAll() {
    for (const o of [this.columns.mesh, this.mirror, this.ruler, this.wall.group, this.sign, this.kings.group, this.queens.group, this.coins.mesh,
      this.cage.group, this.hearts.mesh, this.shards.mesh, this.twin.group, this.shadowMan.group, this.glassBridge.mesh, this.glassEnd.mesh, this.beams.group]) o.visible = false;
    for (const d of this.crew) d.group.visible = false;
    for (const k in this.words) this.words[k].visible = false;
    this.rays.group.visible = false;
    this.lamps.visible = false;
    this.hero.group.visible = true;
    this.hero.group.position.set(0, 0, 0); this.hero.group.rotation.set(0, 0, 0); this.hero.group.scale.setScalar(1);
    this.hero.mesh.castShadow = true;
    this.beams.off();
    const fu = this.floor.u;
    fu.uChecker.value = 0; fu.uFlipT.value = -1; fu.uDropT.value = -1; fu.uRipple.value = 0; fu.uCrackGlow.value = 0; fu.uReflect.value = 1; fu.uBlur.value = 0.55;
    fu.uHero.value.set(0, 0); fu.uRough.value = 0.34;
    this.voidU.uI.value = 0;
    this.hero.material.envMapIntensity = 1;
    this.wall.mesh.material.envMapIntensity = 1;
    this.tally.mat.color.setRGB(3.2, 2.5, 1.2);
    this.lightsOff();
  }
  poseHero(t) {
    this.hero.group.updateMatrixWorld(true);
    this.hero.apply(C.heroPose(t), { lookTarget: this.hero.group.worldToLocal(this._look.copy(this.camera.position)) });
  }
  // light thrown by the facets of his body (call after poseHero)
  castRays(lamps, opts) {
    this.hero.group.updateMatrixWorld(true);
    this.rays.group.visible = true;
    this.rays.begin();
    this.rays.cast(this.hero.mirrorFacets(), lamps, opts);
    this.rays.end();
  }
  // world position of his head (after poseHero)
  headPos() { return this.hero.group.localToWorld(this._head.copy(this.hero.sk.pts.head)); }

  // ------------------------------------------------------------ direction
  // tk: the sub-frame time (motion); tf: the frame time (decides the shot, so cuts stay clean)
  direct(tk, tf) {
    const P = this.P = { ...POST_DEFAULTS };
    this.flashes = [];
    this.hideAll();
    const st = { mirrorPass: false };
    const hero = this.hero;
    const m = { kick: pulse(KICK, tk, 0.16), kickS: pulse(KICK, tk, 0.07), snare: pulse(SNARE, tk, 0.12), hat: pulse(HAT, tk, 0.05), vox: env('vox', tk), low: env('low', tk) };
    this.dust.mat.uniforms.uT.value = tk;
    this.dust.points.visible = true;
    hero.setEyes(0);
    hero.u.uPulse.value = 0;

    if (tf < 12.8) this.act1(tk, tf, st, P, m);
    else if (tf < 25.6) this.act2(tk, tf, st, P, m);
    else if (tf < 51.2) this.act3(tk, tf, st, P, m);
    else if (tf < 54.4) this.bridge(tk, tf, st, P, m);
    else this.hook(tk, tf, st, P, m);

    this.camera.updateProjectionMatrix();
    return st;
  }

  // ============================================================ ACT 1: the question
  act1(t, tf, st, P, m) {
    const { L, hero, twin, scene } = this;
    this.setEnv(this.env.hall);
    scene.fog.color.setRGB(0.004, 0.006, 0.012); scene.fog.density = 0.03;
    this.mirror.visible = true; this.columns.mesh.visible = true;
    hero.group.position.set(...HERO_A1); hero.group.rotation.y = Math.PI;
    hero.setCrack(0.10 + 0.05 * ss(t, 6, 12.8), 0.55);
    P.barsY = BARS; P.vignette = 0.5; P.bloom = 0.6; P.streak = 0.30;
    P.lift = [0.0, 0.002, 0.008]; P.gain = [0.98, 1.0, 1.04];

    // the mirror wakes: the frame draws its light, then the reflection comes up
    const on = ss(t, 0.0, 0.7);
    this.frameMat.color.setRGB(1.0, 0.70, 0.28).multiplyScalar(0.15 + 1.15 * on + 2.0 * ss(t, 11.2, 12.7));
    this.glassU.uOn.value = ss(t, 0.15, 1.0);
    this.glassU.uRipA.value = t - 11.2; this.glassU.uRipB.value = t - 12.0;
    this.glassU.uFlood.value = easeIn(span(t, 12.0, 12.8), 1.6);
    this.columns.set((i, c) => { const k = 0.05 + 0.05 * c.rnd; return [k * 0.7, k * 0.85, k * 1.2]; });
    this.dust.mat.uniforms.uI.value = 0.5; this.dust.mat.uniforms.uColor.value.setRGB(1.0, 0.8, 0.5);

    // lights: a cool top light on him, warm spill out of the mirror
    this.light(L.key, COOL, 26 * on, [1.6, 6.5, 0.4], [0, 1.0, -2.2], 0.42, 0.8);
    this.light(L.front, [1.0, 0.72, 0.34], 30 * ss(t, 0.3, 1.4), [0, 2.4, MIRROR_Z + 0.05], [0, 1.2, -1.6], 0.75, 0.9);
    this.light(L.rimA, COOL, 22 * on, [-3.5, 3.4, 1.8], [0, 1.3, -2.2], 0.5, 0.8);

    // the twin: prouder, and ten feet tall by the end of the second line
    const grow = 1 + 0.667 * easeInOut(span(t, 4.7, 6.2), 2.2) * (tf < 6.4 ? 1 : 0);
    twin.group.position.set(...HERO_A1); twin.group.rotation.y = Math.PI; twin.group.scale.setScalar(grow);
    this.ruler.userData.grow = ss(t, 3.3, 4.6);
    st.mirrorPass = true;
    st.twinPose = C.twinPose(t);

    if (tf < 3.2) {            // wide, from behind him: the mirror is a door of gold light
      const u = easeInOut(span(t, 0, 3.2), 1.6);
      this.setCam(mix3([1.75, 1.1, 5.4], [1.25, 1.2, 3.5], u), [0.22, 1.62, -3], 35);
      P.fade = 0.94 * (1 - ss(t, 0.0, 0.4));
    } else if (tf < 6.4) {     // low and to the side: the reflection grows
      const u = easeInOut(span(t, 3.2, 6.4), 1.5);
      this.setCam(mix3([2.15, 0.42, -0.25], [1.75, 0.36, -0.75], u), mix3([-0.2, 1.7, -3.0], [-0.15, 2.25, -3.0], u), 46);
    } else if (tf < 9.6) {     // from inside the mirror: he points at us, then we push in to his eyes
      this.mirror.visible = false; st.mirrorPass = false;
      const u = easeInOut(span(t, 8.2, 9.6), 2);
      this.setCam(mix3([0.14, 1.55, -4.35], [0.03, 1.70, -3.08], u), mix3([0.0, 1.50, -2.2], [0.0, 1.745, -2.2], u), lerp(34, 27, u));
      this.light(L.front, [1.0, 0.72, 0.34], 46, [1.9, 2.7, MIRROR_Z - 0.4], [0, 1.4, -2.2], 0.75, 0.9);
      this.light(L.rimB, [1.0, 0.72, 0.34], 30, [-2.2, 1.6, MIRROR_Z - 0.2], [0, 1.4, -2.2], 0.75, 0.9);
      this.setEnv(this.env.face);
      hero.material.envMapIntensity = lerp(0.9, 0.5, u);
      hero.setEyes(ss(t, 8.85, 9.5));
      P.vignette = 0.6; P.aperture = 0.008; P.focus = lerp(2.15, 0.9, u);
    } else {                   // over his shoulder: palm to palm with the reflection, then through the glass
      const u = easeIn(span(t, 11.2, 12.8), 1.5), push = ss(t, 11.2, 11.5) * 0.25 + easeIn(span(t, 12.0, 12.8), 2) * 1.5;
      this.setCam([0.62 + 0.06 * u, 1.66 + 0.04 * u, -1.05 - push * 0.98], [-0.02 + 0.5 * u, 1.52, -3.0], lerp(40, 34, u), 0, 0.012 * m.kick, t);
      hero.setEyes(1 - 0.5 * ss(t, 9.6, 10.6));
      P.aperture = 0.006 * (1 - u); P.focus = 2.6;
      P.flash = easeIn(span(t, 12.45, 12.8), 2.0); P.flashColor = [1.0, 0.88, 0.62];
      P.bloom = 0.6 + 0.5 * ss(t, 12.0, 12.8);
    }
    hero.apply(C.heroPose(t), null);
  }

  // ============================================================ ACT 2: the room of gold, and his shadow
  act2(t, tf, st, P, m) {
    const { L, hero, scene } = this;
    this.setEnv(this.env.gold);
    scene.fog.color.setRGB(0.012, 0.008, 0.003); scene.fog.density = 0.02;
    this.wall.group.visible = true; this.wall.group.position.set(0, 0, -3.6); this.wall.group.rotation.y = 0;
    this.tally.update(t);
    P.barsY = BARS; P.gain = [1.04, 1.0, 0.94]; P.vignette = 0.42; P.bloom = 0.5; P.streak = 0.25;
    P.flash = 0.9 * (1 - ss(t, 12.8, 13.1)); P.flashColor = [1.0, 0.88, 0.62];
    // the lights die when the hats stop (23.8): "xxx xxxxxxx xxxxxx xxx"
    const dead = ss(t, 23.6, 24.1), live = 1 - dead;
    this.light(L.wallSpot, [1.0, 0.82, 0.56], 70 * live * (0.94 + 0.06 * m.hat), [0.85, 0.26, 3.0], [0, 2.2, -3.6], 0.86, 0.45);
    this.light(L.top, [1.0, 0.9, 0.75], 14 * live + 8 * dead, [0, 7.5, 0.6], [0, 1, 0], 0.26, 0.9);
    this.light(L.rimA, [1.0, 0.75, 0.4], 16 * live, [-4, 3.2, -2.2], [0, 1.2, 0], 0.32, 0.8);
    this.light(L.rimB, [1.0, 0.85, 0.6], 12 * live, [4, 3.4, -2.0], [0, 1.2, 0], 0.32, 0.8);
    this.wall.mesh.material.envMapIntensity = 0.12 * live;
    hero.material.envMapIntensity = 0.75;
    this.tally.mat.color.setRGB(3.2 * live, 2.5 * live, 1.2 * live);
    this.tally.mesh.visible = live > 0.03;
    if (dead > 0.5) this.setEnv(this.env.hall);
    P.exposure = 1.0 - 0.25 * dead;
    hero.mesh.castShadow = false;
    hero.setCrack(0.16 + 0.14 * span(t, 12.8, 25.6), 0.7 + 0.5 * dead);
    hero.setEyes(0.25 * dead);
    this.shadowMan.group.visible = live > 0.02;
    this.shadowMan.apply(C.shadowPose(t), null);
    this.dust.mat.uniforms.uI.value = 0.9 * live + 0.2; this.dust.mat.uniforms.uColor.value.setRGB(1.0, 0.8, 0.45);
    this.floor.u.uBlur.value = 0.45;

    // the APPLAUSE sign: lights on "applause" (21.2), blinks, dies with the hats
    this.sign.visible = true;
    let sOn = 0.02;
    if (t >= 21.2 && t < 23.6) sOn = 0.55 + 0.45 * (Math.floor((t - 21.2) / 0.2) % 2 === 0 ? 1 : 0.25);
    else if (t >= 23.6) sOn = 0.02 + 0.5 * Math.max(0, 1 - (t - 23.6) / 0.25) * (Math.floor(t * 24) % 2);
    this.sign.userData.mat.color.setRGB(3.4 * sOn, 2.5 * sOn, 1.1 * sOn);

    if (tf < 16.0) {           // wide: a small man, a wall of gold, a giant shadow
      const u = easeInOut(span(t, 12.8, 16.0), 1.5);
      this.setCam(mix3([-1.9, 1.35, 9.4], [-1.0, 1.4, 8.3], u), [0.75, 2.05, -1.2], 33);
    } else if (tf < 19.2) {    // he counts; the shadow has stopped copying him
      const u = easeInOut(span(t, 16.0, 19.2), 1.5);
      this.setCam(mix3([-2.9, 1.25, 4.9], [-2.4, 1.3, 4.5], u), [0.65, 1.75, -1.8], 37);
    } else if (tf < 22.4) {    // low angle: the shadow takes its bows under the sign
      const u = easeInOut(span(t, 19.2, 22.4), 1.5);
      this.setCam(mix3([-2.2, 0.55, 4.4], [-1.7, 0.5, 4.0], u), [0.75, 2.1, -2.2], 44);
    } else {                   // push in as the room goes dark
      const u = easeInOut(span(t, 22.4, 25.6), 1.4);
      const k = ss(t, 23.8, 25.3);
      this.setCam(mix3([0.2, 1.5, 7.2], [0.0, 1.52, 3.6], u), [lerp(0.85, 0, k), lerp(1.85, 1.42, k), 0], 31);
      P.aperture = 0.012; P.focus = lerp(7.2, 3.6, u);
    }
    this.poseHero(t);
  }

  // ============================================================ ACT 3: the game
  act3(t, tf, st, P, m) {
    const { L, hero, scene } = this;
    const fu = this.floor.u;
    this.setEnv(this.env.game);
    scene.fog.color.setRGB(0.010, 0.007, 0.003); scene.fog.density = 0.026;
    this.wall.group.visible = true; this.wall.group.position.set(0, 0, -11.5);
    this.tally.mesh.visible = false;
    fu.uChecker.value = 1; fu.uFlipT.value = t - 25.6; fu.uRipple.value = 0.05;
    const ks = hitsIn(KICK, t - 2.5, t + 1e-6).map((h) => t - h[0]).reverse();
    fu.uKicks.value.set(ks[0] ?? 9, ks[1] ?? 9, ks[2] ?? 9);
    P.barsY = lerp(BARS, 0.5, easeOut(span(t, 25.6, 25.82), 3));
    P.flash = 0.6 * (1 - ss(t, 25.6, 25.82)); P.flashColor = [1.0, 0.92, 0.75];
    const wallOn = 1 - ss(t, 50.75, 51.15);
    this.wall.mesh.material.envMapIntensity = 0.3 * wallOn;
    this.light(L.wallSpot, [1.0, 0.75, 0.42], 320 * wallOn, [0, 7.5, 1.0], [0, 3.2, -11.5], 0.9, 0.9);
    P.gain = [1.03, 1.0, 0.95]; P.bloom = 0.55; P.streak = 0.32; P.vignette = 0.4;
    this.dust.mat.uniforms.uI.value = 0.8; this.dust.mat.uniforms.uColor.value.setRGB(1.0, 0.8, 0.45);
    // base lights: hard warm key, gold rims, pulsing with the kick
    const kp = 1 + 0.5 * m.kick;
    this.light(L.key, [1.0, 0.92, 0.8], 70 * kp, [2.2, 6.5, 4.6], [0, 1.0, 0], 0.5, 0.7);
    this.light(L.rimA, [1.0, 0.7, 0.3], 60 * kp, [-4.5, 3.6, -3.4], [0, 1.2, 0], 0.5, 0.8);
    this.light(L.rimB, [1.0, 0.8, 0.55], 44, [4.5, 3.8, -3.0], [0, 1.2, 0], 0.5, 0.8);
    const bar = Math.floor(tf / BAR + 1e-6);
    hero.group.position.z = C.heroGroupZ(t);
    hero.setCrack(0.30 + 0.03 * (bar - 8) + 0.5 * ss(t, 47.3, 49.2), 0.85 + 0.9 * ss(t, 47.3, 49.0));
    hero.u.uPulse.value = 0.5 * m.kick + 1.2 * ss(t, 47.3, 49.0) * m.vox;
    hero.setEyes(0.2 + 0.5 * ss(t, 47.3, 49.0));

    if (bar === 8) {           // kings fall like dominoes
      this.kings.group.visible = true; this.kings.update(t);
      const u = easeInOut(span(t, 25.6, 28.8), 1.4);
      const cy = lerp(1.7, 0.6, easeInOut(span(t, 25.6, 26.9), 2));
      this.setCam(mix3([-0.6, cy, 5.2], [0.3, cy, 4.3], u), [0.12, 1.55, -1.6], 50, 0, 0.05 * this.kings.impact(t), t);
      this.light(L.top, [1.0, 0.85, 0.6], 90, [0, 9, -2.5], [0, 1.2, -4.4], 0.75, 0.9);
    } else if (bar === 9) {    // queens: the crowns come off and turn to coins
      this.queens.group.visible = true; this.queens.update(t, 29.6, 30.2);
      this.coins.mesh.visible = true; this.coins.update(t);
      const u = easeInOut(span(t, 28.8, 32.0), 1.4);
      this.setCam(mix3([-2.0, 0.9, 4.6], [-1.4, 1.05, 4.0], u), [0.3, 1.8, -1.6], 46, 0, 0.012 * m.kick, t);
      this.light(L.top, [1.0, 0.85, 0.6], 80, [0, 9, -1.5], [0, 1.5, -2.8], 0.6, 0.9);
    } else if (bar === 10) {   // "X xxxx xxxx xxx xxxx": from above
      this.kings.group.visible = true; this.kings.update(40);
      this.coins.mesh.visible = true; this.coins.update(t);
      const u = easeInOut(span(t, 32.0, 35.2), 1.3);
      this.setCam(mix3([0.0, 6.4, 1.5], [0.5, 2.5, 3.3], u), mix3([0, 0.3, -1.3], [0, 0.72, -0.2], u), lerp(48, 40, u), lerp(-0.10, 0.0, u));
      this.light(L.wallSpot, [1.0, 0.75, 0.42], 0, [0, 7.5, 1.0], [0, 3.2, -11.5], 0.9, 0.9);
      const pr = ss(t, 33.0, 33.8);
      this.setEnv(this.env.gold);
      hero.material.envMapIntensity = 0.55 + 0.35 * pr;
      this.light(L.key, [1.0, 0.92, 0.8], 22, [2.2, 6.5, 4.6], [0, 1.0, 0], 0.5, 0.7);
      this.light(L.top, [1.0, 0.95, 0.85], 26 + 44 * pr, [0, 9, 0.2], [0, 0.8, 0], 0.16, 0.7);
      this.light(L.rimA, [1.0, 0.7, 0.3], 40, [-5, 4.5, -7], [0, 0.5, -4.4], 0.8, 0.8);
      this.dust.mat.uniforms.uI.value = 0.10;
      this.beams.group.visible = true;
      this.beams.set(0, [0, 11, 0.2], [0, 0, 0.05], 1.25, [1.0, 0.88, 0.62], 0.55 * pr);
      P.vignette = 0.55;
    } else if (bar === 11) {   // xxx xxxxxxx xxxx xxx xxxx: the board falls away, the bars come down
      fu.uDropT.value = t - 35.2; fu.uSafeR.value = 0.9;
      this.cage.group.visible = true; this.cage.update(t);
      const u = easeInOut(span(t, 35.2, 38.4), 1.4);
      this.setCam(mix3([0.9, 2.3, 5.4], [0.35, 1.45, 3.7], u), [0, 1.3, 0], 42, 0, 0.035 * this.cage.impact(t), t);
      const red = ss(t, 35.2, 35.75);
      this.voidLight.intensity = 60 * red * (0.8 + 0.4 * m.kick);
      this.voidU.uI.value = red * (0.8 + 0.3 * m.kick);
      this.light(L.key, [1.0, 0.92, 0.8], 70 * kp * (1 - 0.55 * red), [2.2, 6.5, 4.6], [0, 1.0, 0], 0.5, 0.7);
      this.light(L.rimA, [1.0, 0.25, 0.12], 70 * red + 20, [-4.5, 3.6, -3.4], [0, 1.2, 0], 0.5, 0.8);
      P.gain = [1.05, 0.97, 0.93];
      this.wall.group.visible = false;
    } else if (bar === 12) {   // xxxxxx xxxx x xxxxx: letterbox, low hero angle, the credits try to roll
      P.barsY = lerp(0.5, BARS, easeOut(span(t, 38.4, 38.6), 3));
      const u = span(t, 38.4, 41.6);
      this.setCam(mix3([1.9, 0.42, 3.5], [1.1, 0.46, 3.2], u), [-0.35, 1.5, 0], 44);
      P.grain = 0.05; P.streak = 0.9; P.sat = 0.86; P.gain = [1.06, 1.0, 0.9]; P.lift = [0.012, 0.01, 0.0]; P.vignette = 0.55;
      this.lamps.visible = true;
      const lk = 26 * ss(t, 38.4, 38.55) * (0.92 + 0.08 * Math.sin(t * 90));
      this.lampMat.color.setRGB(0.75 * lk, 0.88 * lk, 1.0 * lk);
      this.light(L.rimA, [1.0, 0.75, 0.4], 110, [-3.2, 2.6, -3.8], [0, 1.4, 0], 0.5, 0.8);
    } else if (bar === 13) {   // the crop tool hunts him
      this.setCam([0, 1.36, 5.0], [0, 1.3, 0], 34, 0, 0.01 * m.kick, t);
      const r = cropRect(t);
      if (r) { P.crop = r; P.cropDim = 0.82 * cropAmount(t); }
    } else if (bar === 14) {   // fake love: a flood of hearts
      this.hearts.mesh.visible = true; this.hearts.update(t);
      const u = easeInOut(span(t, 44.8, 48.0), 1.4);
      this.setCam(mix3([2.6, 1.15, 4.3], [1.1, 1.3, 4.0], u), [0, 1.3, 0], 40, 0, 0.01 * m.kick, t);
      const hl = ss(t, 45.8, 47.0) * (1 - ss(t, 47.2, 47.5));
      this.light(L.rimB, mix3([1.0, 0.8, 0.55], [1.0, 0.15, 0.3], hl), 44 + 50 * hl, [4.5, 3.8, -3.0], [0, 1.2, 0], 0.5, 0.8);
      P.gain = mix3([1.03, 1.0, 0.95], [1.06, 0.96, 0.97], hl);
    } else {                   // bar 15: xxxxx xxxx xxx x xxxxxx xx xx: the gold comes through
      const u = easeInOut(span(t, 48.0, 51.2), 1.5);
      this.setCam(mix3([0.45, 1.38, 1.75], [0.0, 1.5, 4.4], u), mix3([0.0, 1.36, 0], [0, 1.3, 0], u), lerp(33, 36, u));
      P.aperture = 0.012; P.focus = lerp(1.8, 4.4, u);
      fu.uCrackR.value = 0.6 + 11 * easeOut(span(t, 48.0, 50.6), 1.6); fu.uCrackGlow.value = 1.5 * ss(t, 48.0, 48.5) * (1 - 0.6 * ss(t, 50.6, 51.2));
      const dim = ss(t, 50.2, 51.2);
      this.light(L.key, [1.0, 0.92, 0.8], 70 * (1 - 0.7 * dim), [2.2, 6.5, 4.6], [0, 1.0, 0], 0.5, 0.7);
      P.bloom = 0.7;
    }
    this.poseHero(t);
  }

  // ============================================================ BRIDGE: he walks to the glass and breaks out
  bridge(t, tf, st, P, m) {
    const { L, hero, scene } = this;
    const fu = this.floor.u;
    this.setEnv(this.env.game);
    scene.fog.color.setRGB(0.008, 0.006, 0.003); scene.fog.density = 0.03;
    fu.uChecker.value = 1; fu.uFlipT.value = 30;
    fu.uCrackR.value = 12; fu.uCrackGlow.value = 0.5 * (1 - ss(t, 51.2, 52.6)) + 0.12;
    hero.group.position.z = C.heroGroupZ(t);
    hero.setCrack(1, 0.85 + 0.35 * m.vox); hero.setEyes(0.8); hero.u.uPulse.value = 0.5 * m.vox;
    P.bloom = 0.5; P.vignette = 0.5; P.gain = [1.02, 1.0, 0.97];
    this.light(L.key, [1.0, 0.92, 0.8], 24, [2.2, 6.5, 4.6], [0, 1.0, 1.5], 0.6, 0.7);
    this.light(L.rimA, [1.0, 0.7, 0.3], 60, [-4.0, 3.4, -3.0], [0, 1.3, 1.5], 0.5, 0.8);
    this.light(L.rimB, COOL, 30, [3.5, 3.0, 5.5], [0, 1.4, 2.3], 0.5, 0.8);
    this.dust.mat.uniforms.uI.value = 0.6;
    // one camera for the whole walk and both strikes
    const s1 = t >= 52.8 ? Math.exp(-(t - 52.8) / 0.12) : 0, s2 = t >= 53.6 ? Math.exp(-(t - 53.6) / 0.12) : 0;
    const u = easeInOut(span(t, 51.2, 52.7), 1.5);
    this.setCam([0, 1.5, 3.95], [0, 1.45, 0], lerp(38, 40, u), 0, 0.03 * (s1 + s2), t);
    P.aperture = 0.01; P.focus = lerp(3.95, 1.6, u);
    this.poseHero(t);
    // the pane in front of the lens cracks on each strike
    const g = this.glassBridge;
    g.mesh.visible = t >= 52.8;
    g.fit(this.camera, 1.0);
    g.u.uT.value = -1;
    g.u.uCrackR.value = t < 53.6 ? 0.62 * easeOut(span(t, 52.8, 52.9), 2) : 0.62 + 3.4 * easeOut(span(t, 53.6, 53.74), 2);
    g.u.uGlow.value = 0.8 + 0.8 * (s1 + s2);
    const ix = 0.5 + 0.56 / (2 * (this.W / this.H)), iy = 0.5 - 0.16 / 2;
    this.flashes.push({ x: ix, y: iy, r: 420, a: s1 }, { x: ix, y: iy, r: 620, a: s2 });
    P.zoom = 1 + 0.03 * (s1 + s2);
  }

  // ============================================================ HOOK: the dance
  hook(t, tf, st, P, m) {
    const { L, hero, scene } = this;
    const fu = this.floor.u;
    this.setEnv(this.env.hall);
    scene.fog.color.setRGB(0.004, 0.006, 0.012); scene.fog.density = 0.022;
    const bar = Math.floor(tf / BAR + 1e-6), bt = t - bar * BAR, cnt = bt / COUNT + 1;
    const second = bar >= 21;
    this.columns.mesh.visible = true; this.shards.mesh.visible = true; this.beams.group.visible = true;
    // floor: shockwave on each kick
    fu.uRipple.value = 0.07; fu.uReflect.value = 0.85; fu.uBlur.value = 0.3;
    const ks = hitsIn(KICK, t - 2.5, t + 1e-6).map((h) => t - h[0]).reverse();
    fu.uKicks.value.set(ks[0] ?? 9, ks[1] ?? 9, ks[2] ?? 9);
    // the gap after the snare (drums and bass drop out): everything holds its breath
    const gap = win(bt, 0.86, 1.38, 0.06, 0.06);
    const kp = 1 + 0.7 * m.kick;
    this.columns.set((i, c) => {
      const chase = Math.pow(Math.max(0, Math.cos((c.a - t * 2.2 * (second ? 1.5 : 1)) * 3)), 6);
      const k = (0.22 + 0.7 * chase + 1.2 * m.kick * (0.4 + 0.6 * c.rnd)) * (1 - 0.8 * gap) + 1.6 * m.snare * (i % 3 === 0 ? 1 : 0);
      return i % 2 ? [k * 1.5, k * 1.05, k * 0.42] : [k * 0.75, k * 0.95, k * 1.4];
    });
    this.shards.update(t, clamp((t - 54.4) / 0.9 + 0.15), 0.55 * m.kick + 0.4 * m.snare, t * 0.5 + 0.6 * ss(t, 54.4, 55.4));
    this.dust.mat.uniforms.uI.value = 1.0; this.dust.mat.uniforms.uColor.value.setRGB(0.9, 0.9, 1.0);
    // lights
    this.light(L.key, [1.0, 0.95, 0.88], 78 * kp * (1 - 0.5 * gap), [1.8, 7, 5], [0, 1.0, 0], 0.5, 0.7);
    hero.material.envMapIntensity = 1.25;
    this.light(L.rimA, [1.0, 0.68, 0.28], 80 * kp, [-4.6, 3.8, -3.6], [0, 1.3, 0], 0.55, 0.8);
    this.light(L.rimB, [0.62, 0.8, 1.0], 66 * (1 + 0.8 * m.snare), [4.6, 4.0, -3.4], [0, 1.3, 0], 0.55, 0.8);
    this.light(L.top, [1.0, 0.9, 0.75], 34, [0, 9, 0.5], [0, 1, 0], 0.3, 0.8);
    // sweeping beams
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, a = t * (0.5 + 0.13 * i) * side + i * 1.7;
      const from = [side * (3.5 + 1.6 * (i >> 1)), 9.5, -5.5 + (i >> 1) * 1.2];
      const to = [Math.sin(a) * 3.2 + side * 0.6, 0, Math.cos(a * 0.8) * 2.4 - 0.5];
      const col = i % 2 ? [1.0, 0.72, 0.34] : [0.6, 0.8, 1.0];
      this.beams.set(i, from, to, 0.7, col, (0.07 + 0.15 * m.kick) * (1 - 0.7 * gap));
    }
    hero.setCrack(1, 0.8 + 0.4 * m.vox + 0.25 * m.kick); hero.u.uPulse.value = 0.5 * m.kick + 0.4 * m.vox;
    hero.setEyes(0.4 + 0.3 * m.vox);
    P.bloom = 0.5 + 0.1 * m.kick; P.streak = 0.4; P.vignette = 0.38; P.ca = 0.014 + 0.012 * m.kick;
    P.flash = (t < 54.9 ? 0.75 * (1 - ss(t, 54.4, 54.66)) : 0) + 0.04 * m.snare; P.flashColor = [0.95, 0.97, 1.0];
    P.exposure = 1.0 - 0.14 * gap;
    P.gain = [1.0, 1.0, 1.03]; P.lift = [0, 0.002, 0.006];
    const punch = -1.4 * m.kickS;                 // a tiny zoom on every kick
    const sh = 0.012 * m.kick + 0.01 * m.snare;
    let eyes = null;

    // ---- crew (second hook): the reflections step out and dance with him
    const crewOn = second && tf < T(24, 4.5) && bar !== 22;
    // ---- words that stand in the hall (first hook only)
    const word = (w, on, x, y, z, s, a, ry = 0) => { if (on <= 0.002) return; w.visible = true; w.position.set(x, y, z); w.rotation.y = ry; w.scale.setScalar(s); w.material.color.setRGB(a[0] * on, a[1] * on, a[2] * on); };
    const GOLDC = [1.05, 0.68, 0.26], COOLC = [0.5, 0.66, 1.0];

    // ---- cameras
    if (bar === 17) {          // wide: the pane bursts and the hall is revealed
      const u = easeOut(span(t, 54.4, 57.6), 1.6);
      const u2 = easeOut(span(t, 54.4, 56.6), 2.0);
      this.setCam(mix3([0, 0.9, 7.0], [0, 1.02, 4.1], u2), [0, 1.26, 0], 38 + punch, 0, sh + 0.03 * (1 - ss(t, 54.4, 54.9)), t);
      const r = win(t, T(17, 7), T(18, 1) - 0.05, 0.1, 0.12), f = win(t, T(17, 8) - 0.02, T(18, 2.2), 0.06, 0.25);
      word(this.words.rise, r, -2.9, 1.2 + 2.0 * easeOut(span(t, T(17, 7), T(17, 8.6)), 2), -4.0, 0.72, GOLDC);
      word(this.words.fall, f, 2.9, 4.6 - 3.5 * easeIn(span(t, T(17, 8) - 0.02, T(18, 1)), 2.2), -4.0, 0.72, COOLC);
    } else if (bar === 18) {   // low three-quarter: the running man, then standing tall
      const u = easeInOut(span(t, 57.6, 60.8), 1.4);
      this.setCam(mix3([-2.3, 0.5, 3.2], [-1.6, 0.42, 2.9], u), [0.05, 1.08 + 0.4 * ss(t, 59.8, 60.6), 0], 46 + punch, 0, sh, t);
      const a = win(t, T(18, 7), T(19, 1) - 0.04, 0.08, 0.1), b = win(t, T(18, 8), T(19, 1) - 0.04, 0.06, 0.1);
      word(this.words.ten, a, 3.4, 0.85, -1.9, 0.62, GOLDC, -0.66);
      word(this.words.tall, b, 3.4, 1.5 + 1.4 * easeOut(span(t, T(18, 8), T(19, 1)), 2), -1.9, 0.62 + 0.16 * easeOut(span(t, T(18, 8), T(19, 1)), 2), GOLDC, -0.66);
    } else if (bar === 19) {   // "don't you lie": medium, then into his eyes
      if (tf < T(19, 7)) {
        const u = easeInOut(span(t, 60.8, T(19, 7)), 1.4);
        this.setCam(mix3([1.25, 1.45, 4.3], [0.75, 1.5, 3.5], u), [0, 1.42, 0], 36 + punch, 0, sh, t);
        const a = win(t, T(19, 3), T(19, 6), 0.06, 0.2);
        word(this.words.lie, a, -1.9, 2.75, -3.2, 0.62, COOLC, 0.2);
      } else {
        const u = easeOut(span(t, T(19, 7), 64.0), 1.6);
        this.setCam([0.1, 1.55, 2.6], [0, 1.55, 0], 30, 0, 0, t);
        this.poseHero(t);
        const hp = this.headPos();
        this.setCam([0.12 * (1 - u), hp.y + 0.02, hp.z + lerp(2.35, 1.75, u)], [hp.x * 0.6, hp.y - 0.04, hp.z], 31 + punch * 0.5, 0, sh * 0.5, t);
        P.aperture = 0.012; P.focus = lerp(2.35, 1.75, u);
        eyes = 1;
      }
    } else if (bar === 20) {   // the mask opens on glowing eyes; then high and wide for the spin
      if (tf < T(20, 3)) {
        this.setCam([0, 1.55, 2.2], [0, 1.55, 0], 30, 0, 0, t);
        this.poseHero(t);
        const hp = this.headPos();
        this.setCam([0, hp.y + 0.03, hp.z + 1.95 - 0.2 * span(t, 64.0, T(20, 3))], [hp.x * 0.6, hp.y - 0.05, hp.z], 32, 0, sh * 0.5, t);
        P.aperture = 0.012; P.focus = 1.9;
        eyes = 1.2;
        const a = win(t, 64.0, T(20, 3), 0.03, 0.12);
        word(this.words.eyes, a, 0, 2.42, -3.0, 0.36, GOLDC);
      } else if (tf < T(20, 7)) {
        const u = span(t, T(20, 3), T(20, 7));
        const a = lerp(0.55, 0.05, u);
        this.setCam([Math.sin(a) * 4.9, 2.7 - 0.7 * u, Math.cos(a) * 4.9], [0, 0.95, 0], 38 + punch, 0, sh, t);
      } else {
        const u = easeOut(span(t, T(20, 7), 67.2), 1.5);
        this.setCam(mix3([-0.9, 1.5, 3.4], [-0.5, 1.52, 2.6], u), [0.02, 1.5, 0], 33 + punch, 0, sh, t);
        P.aperture = 0.012; P.focus = lerp(3.5, 2.65, u);
      }
    } else if (bar === 21) {   // second hook: wide and symmetric, the reflections are out of the mirror
      if (tf < T(21, 6)) {      // wide and symmetric: the reflections are out of the mirror
        const u = easeOut(span(t, 67.2, T(21, 6)), 1.5);
        this.setCam(mix3([0, 1.7, 8.6], [0, 1.3, 6.6], u), [0, 1.2, -1.2], 42 + punch, 0, sh, t);
      } else {                  // low and close on the front row: "rise and fall" runs back through the rows
        const u = easeInOut(span(t, T(21, 6), 70.4), 1.4);
        this.setCam(mix3([3.4, 0.42, 3.4], [2.7, 0.5, 3.0], u), [-0.5, 1.45, -1.3], 46 + punch, 0, sh, t);
      }
      P.flash += 0.6 * (1 - ss(t, 67.2, 67.5));
    } else if (bar === 22) {   // kaleidoscope: one dancer folded into a wheel of mirrors
      const u = span(t, 70.4, 73.6);
      this.setCam([0, 0.8, 6.2], [0, 0.02, 0], 34 + punch * 0.4, 0, sh * 0.5, t);
      P.kal = 1; P.kalN = 8; P.kalC = [0, 0]; P.kalRot = 0.45 * u + 0.04 * m.kick;
      P.vignette = 0.2;
    } else if (bar === 23) {   // low and wide: the whole formation says "don't you lie"
      if (tf < T(23, 7)) {      // tracking along the front of the formation
        const u = span(t, 73.6, T(23, 7));
        this.setCam([lerp(-3.1, 2.6, u), 1.25, 3.3], [lerp(-0.9, 0.7, u), 1.25, -1.0], 44 + punch, 0, sh, t);
      } else {                  // "in my eyes": him close, the others lit up behind him
        const u = easeOut(span(t, T(23, 7), 76.8), 1.6);
        this.setCam([0.6, 1.5, 2.6], [0, 1.5, 0], 36, 0, 0, t);
        this.poseHero(t);
        const hp = this.headPos();
        this.setCam([0.5 - 0.15 * u, hp.y + 0.06, hp.z + lerp(2.9, 2.5, u)], [hp.x * 0.5 - 0.2, hp.y - 0.12, hp.z], 38 + punch * 0.5, 0, sh * 0.5, t);
        P.aperture = 0.014; P.focus = lerp(2.9, 2.5, u);
        eyes = 1;
      }
    } else {                   // bar 24: the masks open on seven pairs of eyes, then he comes to the glass alone
      if (tf < T(24, 4.5)) {    // from above: the V of the formation, seven masks opening
        const u = easeInOut(span(t, 76.8, T(24, 4.5)), 1.4);
        this.setCam(mix3([0, 5.4, 5.6], [0, 4.2, 5.0], u), [0, 0.75, -1.3], 44 + punch, 0, sh, t);
        eyes = 1.1;
      } else {
        const hit = t - T(24, 6);
        const u = easeOut(span(t, T(24, 4.5), T(24, 6)), 2);
        this.setCam([0.0, 1.60, lerp(2.3, 1.74, u)], [0, 1.60, 0], 44, 0, hit >= 0 ? 0.02 * Math.exp(-hit / 0.1) : 0, t);
        P.aperture = 0.009; P.focus = lerp(2.2, 1.55, u);
        eyes = 1.2;
        const g = this.glassEnd;
        g.mesh.visible = hit >= 0; g.fit(this.camera, 1.0); g.u.uT.value = -1;
        g.u.uCrackR.value = 0.10 + 0.95 * easeOut(clamp(hit / 0.30), 2.2);
        g.u.uGlow.value = 0.7 + 0.9 * Math.exp(-Math.max(0, hit) / 0.1);
        if (hit >= 0) this.flashes.push({ x: 0.5, y: 0.5 - 0.27 / 2, r: 420, a: 0.8 * Math.exp(-hit / 0.09) });
      }
    }
    if (eyes !== null) hero.setEyes(eyes);

    // the glass burst that opens the hook (needs the camera of this frame)
    if (t < 55.9) {
      const g = this.glassBridge;
      g.mesh.visible = true; g.fit(this.camera, 1.0);
      g.u.uT.value = t - 54.4; g.u.uFade.value = 1 - ss(t, 55.0, 55.85); g.u.uCrackR.value = 4;
    }
    this.poseHero(t);
    if (bar !== 22) this.castRays([{ p: L.key.position, c: [1.0, 0.95, 0.88], k: 1 }, { p: L.rimA.position, c: [1.0, 0.68, 0.28], k: 1 }, { p: L.rimB.position, c: [0.62, 0.8, 1.0], k: 1 }],
      { rays: 0.13 * (1 - 0.6 * gap) * (1 + 0.9 * m.kick), floor: 1.0, len: 6.5 });
    if (crewOn) {
      this.camera.updateMatrixWorld(true);
      for (const d of this.crew) {
        d.group.visible = true;
        d.group.updateMatrixWorld(true);
        const p = C.crewPose(t, 0.055 * d.row, d.flip, d.row * 7 + (d.flip ? 3 : 0));
        d.apply(p, { lookTarget: d.group.worldToLocal(this._look.copy(this.camera.position)) });
        d.setCrack(1, 0.3 + 0.3 * m.kick); d.setEyes(eyes !== null ? eyes * 0.8 : 0.3);
      }
    }
    this.poseHero(t);
  }

  // ------------------------------------------------------------ render one sub-frame
  renderSub(tk, tf, jx, jy, la = 0, lb = 0) {
    const { renderer, scene, camera, W, H } = this;
    const st = this.direct(tk, tf);
    if (this.P.aperture > 0) {
      camera.updateMatrixWorld(true);
      const e = camera.matrixWorld.elements;
      const r = this.P.aperture * Math.sqrt(la), a = lb * Math.PI * 2;
      const dx = r * Math.cos(a), dy = r * Math.sin(a), f = this.P.focus;
      const fx = camera.position.x - e[8] * f, fy = camera.position.y - e[9] * f, fz = camera.position.z - e[10] * f;
      camera.position.x += e[0] * dx + e[4] * dy; camera.position.y += e[1] * dx + e[5] * dy; camera.position.z += e[2] * dx + e[6] * dy;
      camera.up.set(e[4], e[5], e[6]);
      camera.lookAt(fx, fy, fz);
    }
    camera.setViewOffset(W, H, jx, jy, W, H);
    camera.updateMatrixWorld(true);
    const fu = this.floor.u;

    // the mirror's view: the gold twin in a gilded hall
    if (st.mirrorPass) {
      const keepEnv = this.curEnv;
      this.hero.group.visible = false; this.twin.group.visible = true; this.glass.visible = false;
      this.twin.apply(st.twinPose, null);
      this.ruler.visible = true;
      this.ruler.scale.set(1, Math.max(0.001, this.ruler.userData.grow ?? 1), 1);
      this.wall.group.visible = true; this.wall.group.position.set(0, 0, 6.4); this.wall.group.rotation.y = Math.PI;
      this.tally.mesh.visible = false;
      this.setEnv(this.env.gold);
      const li = [this.L.key.intensity, this.L.front.intensity];
      this.L.front.intensity *= 3.2; this.L.key.intensity *= 0.5;
      this.light(this.L.wallSpot, [1.0, 0.8, 0.5], 240, [0, 5.5, -2.0], [0, 3.0, 6.4], 0.95, 0.8);
      this.light(this.L.rimB, [1.0, 0.8, 0.5], 60, [3, 4, 2], [0, 1.6, -2.2], 0.6, 0.8);
      const fr = fu.uReflect.value; fu.uReflect.value = 0;
      this.dust.points.visible = false;
      this.mirrorRefl.render(renderer, scene, camera);
      this.dust.points.visible = true;
      fu.uReflect.value = fr;
      this.L.key.intensity = li[0]; this.L.front.intensity = li[1]; this.L.wallSpot.intensity = 0; this.L.rimB.intensity = 0;
      this.setEnv(keepEnv);
      this.hero.group.visible = true; this.twin.group.visible = false; this.glass.visible = true; this.ruler.visible = false;
      this.wall.group.visible = false; this.wall.group.rotation.y = 0;
    }

    // floor reflection
    const dv = this.dust.points.visible, gb = this.glassBridge.mesh.visible, ge = this.glassEnd.mesh.visible, bv = this.beams.group.visible, rv = this.rays.rays.visible;
    this.dust.points.visible = false; this.glassBridge.mesh.visible = false; this.glassEnd.mesh.visible = false; this.beams.group.visible = false; this.rays.rays.visible = false;
    const fr = fu.uReflect.value; fu.uReflect.value = 0;
    this.floorRefl.render(renderer, scene, camera);
    fu.uReflect.value = fr;
    fu.tRefl.value = this.floorRefl.rt.texture; fu.uReflMat.value.copy(this.floorRefl.texMat);
    this.dust.points.visible = dv; this.glassBridge.mesh.visible = gb; this.glassEnd.mesh.visible = ge; this.beams.group.visible = bv; this.rays.rays.visible = rv;

    renderer.setRenderTarget(this.pipe.scene);
    renderer.setClearColor(0x000000, 1);
    renderer.clear(true, true, true);
    renderer.render(scene, camera);
  }

  post(t) {
    this.direct(t, t);
    const p = this.P;
    for (const k of ['bloom', 'streak', 'exposure', 'ca', 'vignette', 'grain']) if (this.Q.get(k) !== null) p[k] = Number(this.Q.get(k));
    return p;
  }
  overlayTexture(t) { return this.overlay.draw(t, { flashes: this.flashes }); }
}
