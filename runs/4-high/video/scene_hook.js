// Scene 4 (54.4 - 67.2 s) and scene 5 (67.2 - 79.17 s): the hook, twice.
// First time: the glass has burst and the reflection dances beside him, a mirror image; every
// phrase is written twice on the wall, once straight and once reversed.
// Second time: a whole floor of them, split down the middle - lacquer and gold on his side, silver
// on the other. He stands ten feet tall. Last bar: the two of them either side of a clear pane,
// palm to palm, and the cracks run gold.
import { scene, post, W, H, L_REAL, floorUniforms } from "./engine.js";
import { mirrorPose } from "./rig.js";
import * as ST from "./stage.js";
import * as S from "./sets.js";
import * as THREE from "three";
import { BAR, END, barT, clamp, lerp, ss, easeOut, easeIn, easeInOut, easeOutBack, easeOutExpo, decay, pulses, envAt, groove, place } from "./anim.js";
import { DATA } from "./data.js";
import { C, txt, textWidth, wallFill, wallGlow, wallTxt, wallRect } from "./gfx.js";
import { g2, wg, hero, twin, crew, heroMats, twinMats, heroTrack, seg, cam, camMix, setLight, show } from "./cast.js";
import { FZ } from "./scene_verse.js";

const { wx, wy, wpx, WALL } = ST;
const HOOK_A = barT(17), HOOK_B = barT(21), LAST = barT(24);
const GZ = 1.8;                                   // the pane of the last picture
const seam = S.defineCracks(33, [{ x: 0.45, y: 0.31, rays: 12, len: 0.95, rings: 4 }]);

// phrases: [start, end, lines, effect]
const WORDS = [
  [54.4, 55.04, ["MIRROR", "MIRROR"], "title"], [55.04, 55.84, ["XX XXX", "XXXX"]], [55.88, 56.58, ["XXXX", "XX"]], [56.6, 57.06, ["XXX", "XXX'"]],
  [57.08, 57.42, ["XXXX"], "rise"], [57.42, 58.16, ["FALL"], "fall"],
  [58.22, 58.56, ["RUNNING"], "run"], [58.56, 59.38, ["XXXX XX", "XXXXX"]], [59.42, 60.08, ["XXXXX X'X", "XXXXXXXX"]], [60.1, 60.92, ["XXX XXXX", "XXXX"], "tall"],
  [60.94, 61.72, ["MIRROR", "MIRROR"], "title"], [61.74, 62.6, ["DON'T", "YOU LIE"], "lie"], [62.66, 63.88, ["X XXX", "XXX XX"]], [63.9, 64.72, ["IN MY", "EYES"], "eyes"],
  [67.2, 67.78, ["MIRROR", "MIRROR"], "title"], [67.8, 68.6, ["XX XXX", "XXXX"]], [68.68, 69.38, ["XXXX", "XX"]], [69.4, 69.84, ["XXX", "XXX'"]],
  [69.86, 70.2, ["XXXX"], "rise"], [70.22, 70.94, ["FALL"], "fall"],
  [71.02, 71.34, ["RUNNING"], "run"], [71.34, 72.2, ["XXXX XX", "XXXXX"]], [72.26, 72.94, ["XXXXX X'X", "XXXXXXXX"]], [72.96, 73.7, ["XXX XXXX", "XXXX"], "tall"],
  [73.72, 74.58, ["MIRROR", "MIRROR"], "title"], [74.6, 75.42, ["DON'T", "YOU LIE"], "lie"], [75.48, 76.68, ["X XXX", "XXX XX"]], [76.7, 77.2, ["IN MY", "EYES"], "eyes"],
];

// one phrase, written straight on his side of the wall and reversed on the other
function drawWords(t, dim, L = { cx: 4.7, cy: 4.25, colW: 5.0, size: 2.3 }) {
  for (const [t0, t1, lines, fx] of WORDS) {
    if (t < t0 || t >= t1) continue;
    const u = (t - t0) / (t1 - t0), inn = easeOut(seg(t, t0, t0 + 0.09));
    const colW = L.colW;
    let size = L.size;
    for (const ln of lines) { const wM = textWidth(wg, ln, L.size * wpx) / wpx; if (wM > colW) size = Math.min(size, (L.size * colW) / wM); }
    const lh = size * 0.86;
    for (const side of [-1, 1]) {
      lines.forEach((ln, i) => {
        let x = side * L.cx, y = L.cy + (lines.length - 1) * lh / 2 - i * lh - size * 0.36;
        const o = { color: side < 0 ? C.ivory : C.cyan, alpha: dim * (side < 0 ? 0.95 : 0.8), flipX: side > 0, sx: lerp(1.12, 1, inn), sy: lerp(1.12, 1, inn) };
        if (fx === "title" && i === 1) { o.flipY = true; y += size * 0.72; o.color = side < 0 ? C.gold : C.cyan; }
        if (fx === "rise") { y += -1.2 + 2.2 * easeOut(u); o.color = side < 0 ? C.goldHi : C.cyan; }
        if (fx === "fall") { y += 1.0 - 9 * u * u; o.rot = side * u * 0.5; }
        if (fx === "run") { o.sx *= 1; x += side * (-1.2 + 2.4 * u) * -1; for (let k = 1; k <= 3; k++) wallTxt(ln, x + side * k * 0.5, y, size, { ...o, alpha: o.alpha * 0.22 * (1 - k / 4), stroke: 4 }); }
        if (fx === "tall" && i === 1) { o.sy *= 1 + 1.5 * easeOut(u); o.color = side < 0 ? C.goldHi : C.cyan; y -= 0.2; }
        if (fx === "tall" && i === 0) y += 1.5 * easeOut(u) * size * 0.72;
        if (fx === "lie" && i === 1) o.color = C.red;
        wallTxt(ln, x, y, size, o);
        if (fx === "lie" && i === 1) wallRect(x - colW * 0.48, y + size * 0.3, colW * 0.96 * easeOut(seg(t, t0 + 0.25, t0 + 0.4)), 0.06 * size, C.red, dim);
      });
    }
    if (fx === "eyes") {                     // two eyes open on the wall
      const op = easeOut(seg(t, t0, t0 + 0.2));
      for (const sx of [-1, 1]) { wg.save(); wg.translate(wx(sx * 1.2), wy(L.cy + 2.1)); wg.rotate(sx * -0.16); wg.scale(1, 0.34 * op); wg.fillStyle = C.goldHi; wg.shadowColor = C.gold; wg.shadowBlur = 50; wg.globalAlpha = dim;
        wg.beginPath(); wg.arc(0, 0, 0.75 * wpx, 0, 6.283); wg.fill(); wg.restore(); }
    }
  }
}
// nested frames running outwards on the wall (bars without a phrase)
function tunnel(t, alpha) {
  wg.save(); wg.lineWidth = 0.09 * wpx;
  for (let k = 0; k < 7; k++) {
    const u = ((t * 0.9 + k / 7) % 1);
    const w = lerp(1.0, 24, u * u), h = lerp(1.4, 13, u * u);
    wg.globalAlpha = alpha * (1 - u) * 0.9;
    wg.strokeStyle = k % 2 ? C.cyan : C.gold;
    wg.strokeRect(wx(-w / 2), wy(3.0 + h / 2), w * wpx, h * wpx);
  }
  wg.restore();
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function updateShards(t, t0, origin, z0, power = 1) {
  const tau = t - t0;
  if (tau < 0) return;
  S.shards.visible = true;
  for (let i = 0; i < S.SHARD_N; i++) {
    const d = S.shardSeed[i];
    const k = 3.4 * (1 - Math.exp(-2.4 * tau)) * d.speed * power + 0.05 * tau;
    _p.set(origin + d.u * 1.45 + d.dir.x * k * 1.7, 2.6 + d.v * 2.0 + Math.abs(d.dir.y) * k * 0.9 + 0.15 * Math.sin(tau * 0.8 + d.ph), z0 + d.dir.z * k * 0.45);
    if (_p.y < 1.9 && Math.abs(_p.x) < 2.6) _p.y = 1.9 + (2.6 - Math.abs(_p.x)) * 0.5;
    _q.setFromAxisAngle(d.ax, d.spin * (1.3 * (1 - Math.exp(-1.6 * tau)) + 0.12 * tau) + d.ph);
    _s.set(d.size * d.sx * 0.7, d.size * 0.7, d.size * 0.7);
    _m.compose(_p, _q, _s);
    S.shards.setMatrixAt(i, _m);
  }
  S.shards.instanceMatrix.needsUpdate = true;
}

function dancerPose(t, delay, mirrored, amp = 0.028) {
  const p = groove(heroTrack.at(t - delay), t - delay, amp, 2);
  return mirrored ? mirrorPose(p) : p;
}

function hookLook(t, kick, gap) {
  wallFill("#0a0705", "#1c1206");
  wallGlow(-6, 0.4, 8, "rgba(255,160,50,0.55)", 0.4 + 0.35 * kick);
  wallGlow(6, 0.4, 8, "rgba(70,200,255,0.5)", 0.4 + 0.35 * kick);
  setLight(ST.key, 175, "#fff3e0", [1.0, 8, 7], [0, 1, 0]); ST.key.angle = 0.6;
  setLight(ST.rimA, 2.4, "#ffb040", [-6, 5, -5]); setLight(ST.rimB, 2.4, "#58d0ff", [6, 4, -5]);
  setLight(ST.hemi, 0.35);
  floorUniforms.uReflStrength.value = 0.65;
  heroMats.body.emissiveIntensity = 1.8 + 1.6 * kick; twinMats.body.emissiveIntensity = 1.6 + 1.6 * kick;
  post.bloom = 0.9; post.vignette = 0.4;
  post.zoom *= 1 + 0.018 * kick;
  if (gap) { post.sat = 0.12; post.zoom *= 1.035; post.contrast = 1.12; }
}

// =====================================================================================
export function sceneHookA(t) {
  const bar = Math.floor(t / BAR + 1e-6), bt = t - bar * BAR;
  const kick = pulses(DATA.kick, t, 0.09), snare = pulses(DATA.snare, t, 0.08);
  const gap = bt >= 0.8 && bt < 1.4;
  hookLook(t, kick, gap);
  if (bar < 20) drawWords(t, gap ? 0.35 : 1, bar === 19 ? { cx: 3.75, cy: 3.5, colW: 3.4, size: 1.15 } : undefined); else tunnel(t, gap ? 0.3 : 0.8);
  // the empty frame and the glass in the air
  S.ells.forEach((e) => { e.visible = true; e.position.set(0, S.FRAME.h / 2 + 0.02, FZ); });
  updateShards(t, HOOK_A, 0, FZ);
  // the two of them: a mirror image; in bar 19 they turn to face each other
  const face = ss(barT(19, 0.5), barT(19, 0.8), t) - ss(barT(20, 0.2), barT(20, 0.45), t);
  show(hero, place(dancerPose(t, 0, false), -1.05, 0.6, 72 * face), L_REAL);
  show(twin, place(dancerPose(t, 0, true), 1.05, 0.6, -72 * face), L_REAL);
  // bar 20: four more step out of the glass
  if (bar === 20 && bt >= 0.4) {
    const spots = [[-3.3, -1.3], [3.3, -1.3], [-2.2, -3.0], [2.2, -3.0]];
    spots.forEach(([x, z], i) => {
      const r = crew[x < 0 ? 1 + 2 * i : 2 * i];
      show(r, place(dancerPose(t, 0.03 * (i + 1), x > 0), x, z, 0), L_REAL);
      r.group.scale.setScalar(easeOutBack(seg(t, barT(20, 0.4), barT(20, 0.56))));
    });
  }
  // camera
  if (bar === 17) camMix([0, 1.05, 7.6, 0, 1.75, -0.5, 36], [0, 1.15, 6.5, 0, 1.7, -0.5, 36], easeOut(seg(t, HOOK_A, barT(18))));
  else if (bar === 18) camMix([3.6, 0.55, 5.4, -0.1, 1.5, 0, 36], [2.6, 0.65, 4.9, -0.1, 1.75, 0, 36], easeInOut(seg(t, barT(18), barT(19))));
  else if (bar === 19) camMix([0, 1.3, 5.6, 0, 1.45, 0.6, 32], [0, 1.4, 4.6, 0, 1.45, 0.6, 32], easeInOut(seg(t, barT(19), barT(20))));
  else camMix([0, 2.9, 8.8, 0, 1.3, -0.8, 36], [0, 1.5, 7.4, 0, 1.5, -0.8, 36], easeInOut(seg(t, barT(20), HOOK_B)));
  const shake = decay(t, HOOK_A, 0.2) * 1.5 + decay(t, barT(20, 0.4), 0.12);
  post.shakeX = shake * 0.01 * Math.sin(t * 181); post.shakeY = shake * 0.01 * Math.cos(t * 223);
  post.flash = decay(t, HOOK_A, 0.1) * 0.75 + decay(t, barT(20, 0.4), 0.07) * 0.4 + (gap ? 0 : decay(bt, 1.4, 0.05) * 0.18);
  post.split = 0.3 * snare + shake * 0.4;
  return { floorObjs: [ST.floor] };
}

// =====================================================================================
const SPOTS = [];
for (const x of [-2.2, 2.2, -4.4, 4.4, -6.6, 6.6]) SPOTS.push([x, -0.9]);
for (const x of [-1.1, 1.1, -3.3, 3.3, -5.5, 5.5, -7.7, 7.7]) SPOTS.push([x, -2.8]);

export function sceneHookB(t) {
  const bar = Math.floor(t / BAR + 1e-6), bt = t - bar * BAR;
  const kick = pulses(DATA.kick, t, 0.09), snare = pulses(DATA.snare, t, 0.08);
  const gap = bt >= 0.8 && bt < 1.4;
  let env = { floorObjs: [ST.floor] };
  hookLook(t, kick, gap);

  if (bar < 24) {
    drawWords(t, gap ? 0.35 : 1, bar === 21 ? { cx: 4.7, cy: 3.0, colW: 5.0, size: 1.9 } : bar === 23 ? { cx: 4.9, cy: 4.7, colW: 5.0, size: 2.2 } : undefined);
    // the frame comes apart and leaves the floor to the dancers
    const fly = t - HOOK_B;
    if (fly < 0.6) S.ells.forEach((e) => { e.visible = true; e.position.set(e.userData.sx * fly * fly * 30, S.FRAME.h / 2 + 0.02 + e.userData.sy * fly * fly * 30, FZ); e.rotation.z = e.userData.sx * fly * 2; });
    updateShards(t, HOOK_A, 0, FZ);
    // he stands ten feet tall from "standing" on, and for the whole next bar
    const tall = 1 + 0.64 * easeInOut(seg(t, barT(22, 2.3), barT(22, 3.0)));
    // the reflection comes round to face him in bar 23
    const fr = easeInOut(seg(t, barT(23, 0.0), barT(23, 0.5)));
    show(hero, place(dancerPose(t, 0, false), lerp(-0.95, 0, fr), 1.0, 0), L_REAL);
    hero.group.scale.setScalar(tall);
    show(twin, place(dancerPose(t, 0, true), lerp(0.95, 1.05, fr), lerp(1.0, 3.3, fr), 204 * fr), L_REAL);
    SPOTS.forEach(([x, z], i) => {
      const d = 0.03 * Math.hypot(x, z - 1);
      show(crewPick(i, x), place(dancerPose(t, d, x > 0), x, z, 0), L_REAL);
    });
    if (bar === 21) camMix([0, 5.4, 10.8, 0, 0.9, -1.2, 38], [0, 2.0, 8.4, 0, 1.3, -1.2, 38], easeInOut(seg(t, HOOK_B, barT(22))));
    else if (bar === 22) {
      if (bt < 1.8) camMix([7.2, 0.9, 3.0, 0.6, 1.3, -0.6, 36], [4.6, 1.0, 4.6, 0.6, 1.3, -0.6, 36], easeInOut(seg(t, barT(22), barT(22, 1.8))));
      else camMix([-0.9, 0.5, 5.6, -0.9, 1.6, 1.0, 36], [-0.9, 0.45, 5.2, -0.9, 2.2, 1.0, 36], easeOut(seg(t, barT(22, 1.8), barT(23))));
    } else {
      const u = easeInOut(seg(t, barT(23, 1.9), barT(23, 3.1)));
      camMix([1.0, 1.25, 6.3, 0, 2.2, 1.0, 34], [0.55, 2.55, 3.9, 0, 2.78, 1.0, 30], u);
    }
    const shake = decay(t, HOOK_B, 0.2) * 1.2 + decay(t, barT(22, 3.0), 0.15);
    post.shakeX = shake * 0.01 * Math.sin(t * 181); post.shakeY = shake * 0.01 * Math.cos(t * 223);
    post.flash = decay(t, HOOK_B, 0.09) * 0.5 + (gap ? 0 : decay(bt, 1.4, 0.05) * 0.18);
    post.split = 0.3 * snare + shake * 0.4;
    return env;
  }

  // ---------------- the last bar: either side of a clear pane
  const lt = t - LAST;
  wallFill("#120b04", "#3a2408");
  wallGlow(0, 2.0, 7, "rgba(255,180,80,0.6)", 0.5);
  S.ells.forEach((e) => { e.visible = true; e.position.set(0, S.FRAME.h / 2 + 0.02, GZ); e.rotation.z = 0; });
  S.pane.visible = true; S.pane.position.set(0, S.FRAME.h / 2 + 0.02, GZ);
  S.warmBars.visible = true; S.warmBars.position.z = GZ; S.coldBars.visible = true; S.coldBars.position.z = GZ;
  const hp = dancerPose(t, 0, false, lt < 1.3 ? 0.028 : 0.006);
  show(hero, place(hp, 0, 1.0, 0), L_REAL);
  show(twin, place(mirrorPose(hp), 0, 2 * GZ - 1.0, 180), L_REAL);
  // the seams: they start at the two palms and run gold on the last kick
  const touch = 78.4, last = 78.81;
  const grow = t < touch ? 0 : 0.3 * easeOut(seg(t, touch, touch + 0.35)) + 0.7 * easeOutExpo(seg(t, last, last + 0.34));
  if (grow > 0) S.drawCracks(seam, [grow]); else S.clearCracks();
  S.paneMat.uniforms.uCrackGlow.value = 1.6 + 2.5 * decay(t, last, 0.25) + 0.8 * ss(last, END, t);
  S.goldMat.emissive.set("#7a4a08");
  S.paneMat.uniforms.uSheen.value = 0.07;
  heroMats.body.emissiveIntensity = 1.6 + 4 * ss(touch, END, t); twinMats.body.emissiveIntensity = 1.6 + 4 * ss(touch, END, t);
  setLight(ST.key, 160, "#ffe6c0", [-2.5, 7, -3], [0, 1.2, 1.0]);
  setLight(ST.rimA, 2.6, "#ffb040", [-5, 4, -4], [0, 1.2, GZ]); setLight(ST.rimB, 2.6, "#58d0ff", [-5, 4, 8], [0, 1.2, GZ]);
  setLight(ST.front, 0.9, "#9fe8ff", [4, 3, 8], [0, 1.3, 2.6]);
  if (lt < 1.2) camMix([6.4, 1.3, GZ + 0.25, 0, 1.32, GZ, 25], [5.8, 1.3, GZ + 0.1, 0, 1.32, GZ, 25], seg(t, LAST, LAST + 1.2));
  else camMix([1.25, 1.66, GZ + 2.9, -0.25, 1.5, 1.0, 30], [0.95, 1.64, GZ + 2.45, -0.2, 1.52, 1.0, 30], easeOut(seg(t, LAST + 1.2, END)));
  const shake = decay(t, last, 0.16) * 1.2;
  post.shakeX = shake * 0.008 * Math.sin(t * 181); post.shakeY = shake * 0.008 * Math.cos(t * 223);
  post.flash = decay(t, LAST, 0.1) * 0.6 + decay(t, last, 0.1) * 0.5;
  post.split = shake * 0.5;
  post.sat = 1; post.contrast = 1; post.zoom = 1 + 0.018 * kick;
  env.floorObjs.push(S.pane);
  return env;
}
function crewPick(i, x) { const k = Math.floor(i / 2); return crew[x < 0 ? 2 * k + 1 : 2 * k]; }
