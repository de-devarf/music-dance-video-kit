// Act 2: verse 1, main part (24.9 - 54.4 s). What he has seen: kings falling, queens selling crowns, the cage,
// the movie that never ends, the crop, fake love - and then his own cracks filling with gold.
import * as THREE from "three";
import { Track, k } from "./dance.js";
import { bt, pulse, power, env, BEAT, hitsBetween, sinceHit } from "./music.js";
import { sspan, span, lerp, clamp, smooth, ease, fbm1, ring, TAU, hash1 } from "./util.js";
import { lerp3 } from "./shots.js";
import { buildPiece, toppleAngle, buildCage, buildStone, buildHearts, buildCredits, buildLines, buildRing, Debris } from "./sets.js";
import { makeGold } from "./materials.js";

const PI = Math.PI;
const after = (t, t0) => (t >= t0 ? 1 : 0);
const decay = (t, t0, rate = 4) => (t >= t0 ? Math.exp(-(t - t0) * rate) : 0);

const KH = 8.5;            // the kings are giants

export function act2(C, S) {
  const w = C.w;
  const add = (name, obj) => { const node = obj.group || obj.mesh || obj.root; w.scene.add(node); w.sets[name] = { group: node }; return obj; };

  // ---- Shared pieces ------------------------------------------------------------------------------------------
  const kings = [0, 1, 2, 3, 4].map((i) => { const p = buildPiece("king", KH, 5 + i * 3.1); add("king" + i, p); return p; });
  const queens = [0, 1, 2].map((i) => { const p = buildPiece("queen", 3.1, 31 + i * 2.3); add("queen" + i, p); return p; });
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.35, metalness: 0, flatShading: true });
  const shards = new Debris(new THREE.TetrahedronGeometry(1, 0), shardMat, 420, 11); add("shards", shards);
  const coins = new Debris(new THREE.CylinderGeometry(1, 1, 0.14, 18), makeGold({ roughness: 0.2 }), 380, 23); add("coins", coins);
  const cage = add("cage", buildCage(26, 1.6, 3.3));
  const stone = add("stone", buildStone());
  const hearts = add("hearts", buildHearts(170, 5));
  const lines = add("lines2", buildLines(24));
  const ringFx = add("ringFx", buildRing());
  const creditsL = add("creditsL", buildCredits()), creditsR = add("creditsR", buildCredits());

  // The board: an endless dark chess floor under a night sky.
  const boardLook = (t, { amt = 1, cool = 1 } = {}) => {
    const fu = w.floor.uniforms;
    fu.uBoard.value = 1; fu.uTile.value = 2.2; fu.uLine.value = 0.014;
    fu.uBase.value.setRGB(0.004, 0.004, 0.006); fu.uBaseB.value.setRGB(0.03, 0.028, 0.03);
    fu.uLineColor.value.setRGB(0.5 * amt, 0.34 * amt, 0.12 * amt);
    fu.uFogColor.value.setRGB(0.004, 0.006, 0.012); fu.uFogDensity.value = 0.028;
    w.scene.fog.color.setRGB(0.004, 0.006, 0.012); w.scene.fog.density = 0.028;
    w.dome.set([0, 0, 0.002], [0.012 * amt, 0.018 * amt, 0.034 * amt]);
    w.scene.environment = w.envs.cold; w.scene.environmentIntensity = 0.35 * amt;
  };

  // ---- 24.9 "X xxxx xxxxx xxxx xxxxx" : a wide, then one falling straight at the lens ----------------------------
  const FALLS = [
    { i: 0, x: -9.5, z: -8.0, dir: 0.12, hit: 25.59 },
    { i: 1, x: 14.0, z: -17.0, dir: PI - 0.25, hit: 26.98 },
    { i: 2, x: 3.0, z: -10.2, dir: PI / 2, hit: 27.59 },
    { i: 3, x: 21.0, z: -10.0, dir: PI * 0.82, hit: 28.39 },
  ];
  const headOf = (f) => { const L = kings[f.i].baseR + 0.93 * KH; return [f.x + Math.cos(f.dir) * L, 0.6, f.z + Math.sin(f.dir) * L]; };
  const midOf = (f) => { const L = kings[f.i].baseR + 0.5 * KH; return [f.x + Math.cos(f.dir) * L, 0.6, f.z + Math.sin(f.dir) * L]; };
  const kingBursts = [];
  FALLS.forEach((f) => {
    kingBursts.push({ t: f.hit, pos: headOf(f), n: 55, speed: 8, up: 8, spread: 1, size: 0.26, w: 1.4, h: 0.6, dir: [Math.cos(f.dir) * 0.9, Math.sin(f.dir) * 0.9] });
    kingBursts.push({ t: f.hit, pos: midOf(f), n: 40, speed: 5, up: 6, spread: 1, size: 0.2, w: 5, h: 0.6 });
  });
  const placeKings = (t) => {
    FALLS.forEach((f) => {
      const p = kings[f.i];
      p.root.visible = true;
      p.place(f.x, f.z, f.dir, toppleAngle(t, f.hit, 1.05), f.i * 1.3);
      p.u.uCrack.value = clamp((t - f.hit) / 0.18, 0, 1); p.u.uFine.value = 1; p.u.uGlow.value = 0;
      p.u.uOrigin.value.set(0, KH * 0.9, 0); p.u.uCellScale.value = 1.1; p.u.uCrackWidth.value = 0.035; p.u.uPartial.value = 0.2;
    });
    const k4 = kings[4]; k4.root.visible = true; k4.place(-24, -22, 0, 0, 0.6); k4.u.uCrack.value = 0;
  };
  const kingsLook = (t, post) => {
    const pw = power(t);
    let hit = 0; FALLS.forEach((f) => { hit += decay(t, f.hit, 3.5); });
    const lit = sspan(t, 25.5, 25.62);
    boardLook(t, { amt: 0.5 + 0.5 * lit });
    w.light(w.key, { pos: [-4, 30, -42], target: [2, 2, -8], color: [0.75, 0.84, 1], intensity: (0.25 + 1.6 * lit) * (0.45 + 0.75 * pw), angle: 0.7, penumbra: 0.8 });
    w.key.shadow.camera.far = 90;
    w.light(w.rimA, { pos: [10, 6, 6], target: [0, 1.5, -4], color: [1, 0.74, 0.45], intensity: 0.12 + 0.55 * lit * (0.4 + 0.6 * pw) });
    w.dome.glow(0, [0, 0.04, -1], 26, [0.035 * lit + 0.1 * hit, 0.055 * lit + 0.12 * hit, 0.11 * lit + 0.18 * hit]);
    placeKings(t);
    shards.mesh.visible = true; shards.setBursts(kingBursts); shards.update(t);
    FALLS.forEach((f, i) => {
      const d = decay(t, f.hit, 2.2), h = headOf(f), m = midOf(f);
      w.glows[i].set([m[0], 1.5 + 2.5 * (1 - d), m[2]], 11 + 12 * (1 - d), [0.8, 0.85, 1], 0.2 * d * after(t, f.hit));
      w.floor.setPool(i, h[0], h[2], 6 + 12 * (1 - d), 0.05 * d, [0.8, 0.86, 1]);
    });
    C.looks(t);
    if (post) { post.vignette = 0.6; post.flash = [0.05 * hit, 0.06 * hit, 0.09 * hit]; post.bloom = 0.9 + 0.5 * hit; post.tintLo = [0.92, 0.97, 1.08]; post.contrast = 1.08; }
    return { hit, lit };
  };
  const KCUT = 27.2;
  {
    const man = new Track([
      k(24.8, "stand", { at: [2.6, 0.5], face: PI + 0.2, mod: { head: [-0.4, 0.2, 0] } }),
      k(25.66, "shield", { ease: "hit", dur: 0.16 }), k(26.5, "stand", { ease: "flow", mod: { head: [-0.3, -0.5, 0] } }),
      k(27.05, "m:shield", { ease: "hit", dur: 0.16 }),
    ], { idle: 0.6 });
    S("kings", 24.9, KCUT, (t, w_, post) => {
      const L = kingsLook(t, post);
      w.light(w.pointA, { pos: [3.4, 2.4, 3.2], color: [1, 0.75, 0.5], intensity: 6 + 4 * L.lit });
      w.man.setPose(man.at(t));
      const u = span(t, 24.9, KCUT);
      C.cam([lerp(4.4, 3.2, u), lerp(0.45, 0.6, u), lerp(12.6, 10.4, u)], [0.5, lerp(4.6, 4.0, u), -8], 46, { shake: 0.25 + 3.2 * L.hit });
    });
    // The third king comes down straight at us; he runs out from under it.
    const keys = [];
    const cyc = ["sprintL", "sprintMidL", "m:sprintL", "m:sprintMidL"];
    for (let i = 0; i < 9; i++) { const tt = KCUT - 0.1 + i * 0.105; keys.push(k(tt, cyc[i % 4], { at: [2.7 + 0.07 * i, 0.5 + 0.5 * i], face: 0.08, ease: "flow", dur: 0.105, mod: { root: [0, i % 2 ? 0 : 0.07, 0] } })); }
    keys.push(k(28.2, "stumble", { at: [3.4, 4.9], face: 0.3, ease: "groove", dur: 0.32 }));
    keys.push(k(28.6, "m:shield", { at: [3.5, 5.3], face: PI - 0.6, ease: "hit", dur: 0.3 }));
    const run = new Track(keys, { idle: 0, lag: 0.4 });
    S("kings-run", KCUT, bt(9), (t, w_, post) => {
      const L = kingsLook(t, post);
      w.light(w.pointA, { pos: [5.4, 2.2, 7.5], color: [1, 0.75, 0.5], intensity: 22 });
      w.man.setPose(run.at(t));
      const u = span(t, KCUT, bt(9));
      C.cam([lerp(5.3, 4.9, u), lerp(0.3, 0.42, u), lerp(8.8, 9.6, u)], [lerp(3.0, 3.3, u), lerp(3.6, 2.2, u), -4], 50, { shake: 0.4 + 4 * L.hit });
    });
  }

  // ---- 28.8 "Xxxx xxxxxx xxxxx xxxxxx xxx x xxx-xxxxxx xxxx" -----------------------------------------------------
  const QS = [{ x: 0, z: -4.6, burst: 29.58 }, { x: -3.6, z: -7.2, burst: 30.19 }, { x: 3.6, z: -7.2, burst: 30.79 }];
  const crownY = (q, t) => 0.845 * 3.1 + 0.75 * ease.out3(span(t, q.burst - 0.62, q.burst - 0.05));
  const coinBursts = QS.map((q) => ({ t: q.burst, pos: [q.x, 0.845 * 3.1 + 0.8, q.z], n: 120, speed: 2.4, up: 3.6, spread: 1, size: 0.075, w: 0.3, h: 0.3, thin: 1, flat: true, stagger: 0.25 }));
  {
    S("queens", bt(9), bt(10), (t, w_, post) => {
      const pw = power(t);
      boardLook(t);
      let hit = 0; QS.forEach((q) => { hit += decay(t, q.burst, 4); });
      w.light(w.key, { pos: [3, 12, 6], target: [0, 2, -5], color: [1, 0.9, 0.78], intensity: 0.9 + 0.9 * pw, angle: 0.6, penumbra: 0.8 });
      w.light(w.rimA, { pos: [-8, 5, -12], target: [0, 2, -5], color: [0.6, 0.76, 1], intensity: 1.4 });
      w.light(w.rimB, { pos: [8, 5, -12], target: [0, 2, -5], color: [1, 0.7, 0.4], intensity: 1.0 });
      w.dome.glow(0, [0, 0.1, -1], 18, [0.05 + 0.08 * hit, 0.06 + 0.06 * hit, 0.1]);
      w.scene.environment = w.envs.studio; w.scene.environmentIntensity = 0.9;
      w.man.root.visible = false;
      QS.forEach((q, i) => {
        const p = queens[i];
        p.root.visible = true; p.place(q.x, q.z, 0, 0, i * 0.7);
        const gone = after(t, q.burst);
        p.crown.visible = !gone;
        p.crown.position.y = crownY(q, t);
        p.crown.rotation.y = 4.5 * ease.in2(span(t, q.burst - 0.62, q.burst)) + t * 0.3;
        p.crown.scale.setScalar(1 + 0.25 * sspan(t, q.burst - 0.12, q.burst));
        p.u.uCrack.value = clamp((t - q.burst) / 0.9, 0, 0.8); p.u.uFine.value = 1; p.u.uOrigin.value.set(0, 2.9, 0);
        const d = decay(t, q.burst, 3);
        w.glows[i].set([q.x, 0.845 * 3.1 + 0.85, q.z], 2.5 + 3 * (1 - d), [1, 0.78, 0.4], 0.9 * d);
        w.floor.setPool(i, q.x, q.z + 0.8, 2.4, 0.05 * gone, [1, 0.75, 0.4]);
      });
      coins.mesh.visible = true; coins.setBursts(coinBursts); coins.update(t);
      const u = ease.inOut(span(t, bt(9), bt(10)));
      C.cam(lerp3([0.75, 2.75, -0.6], [1.9, 1.25, 3.4], u), lerp3([0, 2.95, -4.6], [0, 1.75, -5.2], u), 36, { shake: 0.2 + 1.2 * hit, focus: lerp(4.2, 8.5, u), aperture: 0.02 });
      if (post) { post.vignette = 0.6; post.flash = [0.07 * hit, 0.05 * hit, 0.02 * hit]; post.tintLo = [0.95, 0.97, 1.06]; }
    }, (t, g, ov) => {
      // The price: six figures spinning up as the coins fall.
      const a = sspan(t, 29.58, 29.7);
      if (a <= 0) return;
      const lock = t >= 31.18;
      const v = lock ? 250000 : Math.floor(250000 * ease.out2(span(t, 29.58, 31.18)) / 7) * 7 + Math.floor(hash1(Math.floor(t * 30)) * 97);
      const txt = "$" + Math.min(v, 250000).toLocaleString("en-US");
      const pop = lock ? 1 + 0.25 * Math.exp(-(t - 31.18) * 10) : 1;
      g.save(); g.translate(960, 930); g.scale(pop, pop);
      ov.font(150, 10); g.textAlign = "center"; g.textBaseline = "middle";
      g.shadowColor = "rgba(255,180,60,0.9)"; g.shadowBlur = 40; g.globalAlpha = a;
      g.fillStyle = lock ? "#fff3d0" : "#ffc24a"; g.fillText(txt, 0, 0);
      g.restore();
    });
  }

  // ---- 32.0 "X xxx'x xxxxx xxxx, X xxxx xxxx xxx xxxx" : from above, among the fallen -----------------------------
  {
    const man = new Track([k(31.9, "kneel", { at: [0, 0], face: 0 }), k(33.3, "kneelPray", { ease: "flow", dur: 1.1 })], { idle: 0.5 });
    const LIE = [0, 1, 2, 3, 4].map((i) => { const dir = 0.35 + i * (TAU / 5); const D = 2.6 + 0.93 * KH + kings[i].baseR; return { i, dir, x: -Math.cos(dir) * D, z: -Math.sin(dir) * D }; });
    const rest = [];
    LIE.forEach((f) => { const L = kings[f.i].baseR + 0.75 * KH; rest.push({ t: -5, pos: [f.x + Math.cos(f.dir) * L, 0.3, f.z + Math.sin(f.dir) * L], n: 70, speed: 3.0, up: 2, spread: 1, size: 0.16, w: 5, h: 0.3 }); });
    S("pray", bt(10), bt(11), (t, w_, post) => {
      const pw = power(t);
      boardLook(t, { amt: 0.8 });
      w.light(w.key, { pos: [0.6, 14, 1.2], target: [0, 0, 0], color: [1, 0.95, 0.86], intensity: 0.9 + 0.5 * pw, angle: 0.42, penumbra: 0.8 });
      w.light(w.rimA, { pos: [-9, 5, -9], target: [0, 0, 0], color: [0.55, 0.7, 1], intensity: 0.5 + 0.4 * pw });
      w.floor.setPool(0, 0, 0, 3.2, 0.06 + 0.03 * pw, [1, 0.93, 0.8]);
      LIE.forEach((f) => { const p = kings[f.i]; p.root.visible = true; p.place(f.x, f.z, f.dir, PI / 2, f.i); p.u.uCrack.value = 1; p.u.uFine.value = 1; p.u.uPartial.value = 0.2; p.u.uOrigin.value.set(0, KH * 0.9, 0); });
      shards.mesh.visible = true; shards.setBursts(rest); shards.update(t);
      C.looks(t);
      w.man.setPose(man.at(t));
      const u = ease.inOut(span(t, bt(10), bt(11) - 0.2));
      // Crane: from straight above the fallen kings down to his shoulder.
      const ang = lerp(-1.3, -0.04, u), rad = lerp(0.6, 4.8, u * u), hgt = lerp(12.5, 1.1, u ** 1.4);
      C.cam([Math.sin(ang) * rad, hgt, Math.cos(ang) * rad], [0, lerp(0, 0.8, u), 0], lerp(42, 34, u), { roll: lerp(-0.3, 0, u), shake: 0.1 });
      w.beams[0].set([0, 13, 0], [0, 0, 0], [1, 0.93, 0.8], 0.14 * u);
      if (post) { post.vignette = 0.7; post.tintLo = [0.95, 0.97, 1.05]; }
    });
  }

  // ---- 35.2 "Xx xxx xxx xxxxxxx xxxx xxx xxxx xxx xx xxxxx" ------------------------------------------------------
  const MZ = 1.0;                                    // he ends up at the front bars, heels at the lip of the grave
  const GRAVE = [-0.46, -1.25, 0.46, 0.74];
  {
    const drops = [];
    for (let i = 0; i < 26; i++) { const j = (i * 11) % 26; drops.push(j < 7 ? 35.19 + j * 0.02 : 35.56 + (j - 7) * 0.05); }
    const SLAM = 36.58, OPEN = 36.99;
    const man = new Track([
      k(35.1, "kneelPray", { at: [0, 0.3], face: 0 }), k(35.26, "kneel", { ease: "hit", dur: 0.12, mod: { head: [-0.5, 0.5, 0] } }),
      k(35.9, "stand", { ease: "flow", dur: 0.55, mod: { head: [-0.4, -0.5, 0] } }),
      k(36.34, "grip", { at: [0, MZ], ease: "hit", dur: 0.28 }),
      k(36.62, "grip", { mod: { hip: [0, -0.16, -0.12], spine: [0.3, 0, 0] }, ease: "hit", dur: 0.14 }), k(36.82, "grip", { ease: "hit", dur: 0.14 }),
      k(37.22, "teeter", { ease: "hit", dur: 0.22, mod: { head: [0.2, 1.1, 0] } }), k(37.62, "grip", { ease: "groove", dur: 0.3, mod: { head: [0.3, 0, 0] } }),
    ], { idle: 0.5 });
    S("cage", bt(11), bt(12), (t, w_, post) => {
      const pw = power(t);
      const slam = decay(t, SLAM, 5) + decay(t, 35.19, 5), open = sspan(t, OPEN - 0.03, OPEN + 0.1), jam = sspan(t, 37.79, 37.9);
      boardLook(t, { amt: 0.55 });
      w.light(w.key, { pos: [1.2, 12, 2.5], target: [0, 0.6, 0.4], color: [1, 0.93, 0.82], intensity: 1.3 + 0.9 * pw, angle: 0.34, penumbra: 0.6 });
      w.light(w.rimA, { pos: [-7, 4, -8], target: [0, 1, 0], color: [0.55, 0.72, 1], intensity: 1.2 });
      w.light(w.rimB, { pos: [7, 3, -6], target: [0, 1, 0], color: [1, 0.68, 0.36], intensity: 1.0 });
      w.light(w.pointA, { pos: [0, 0.4, -0.3], color: [1, 0.25, 0.12], intensity: 5 * open });
      w.scene.environment = w.envs.studio; w.scene.environmentIntensity = 0.5;
      w.beams[0].set([0, 13, 0.3], [0, 0, 0.3], [1, 0.9, 0.75], 0.1);
      w.floor.setPool(0, 0, 0.3, 2.6, 0.05, [1, 0.9, 0.75]);
      cage.group.visible = true; cage.update(t, drops, SLAM);
      if (open > 0) {
        const z0 = GRAVE[3] - (GRAVE[3] - GRAVE[1]) * open;       // it opens away from his heels
        w.floor.uniforms.uHole.value.set(GRAVE[0], z0, GRAVE[2], GRAVE[3]);
        const e = 1.2 + 2 * decay(t, OPEN, 4);
        lines.group.visible = true;
        lines.set([[GRAVE[0], z0, GRAVE[2], z0, 0.03], [GRAVE[0], GRAVE[3], GRAVE[2], GRAVE[3], 0.03], [GRAVE[0], z0, GRAVE[0], GRAVE[3], 0.03], [GRAVE[2], z0, GRAVE[2], GRAVE[3], 0.03]], [2.2 * e, 0.5 * e, 0.3 * e]);
        stone.group.visible = true; stone.set(0, GRAVE[1] - 0.14, ease.out3(span(t, OPEN + 0.05, OPEN + 0.5)));
      }
      C.looks(t);
      w.man.setPose(man.at(t));
      const u = span(t, bt(11), bt(12));
      // Start wide as the bars fall, then come in close and shoot through them.
      const v = ease.inOut(span(t, 35.5, 36.5));
      const a = lerp(0.5, -0.38, v), rad = lerp(6.6, 3.5, v);
      C.cam([Math.sin(a) * rad, lerp(2.7, 1.35, v), MZ * v + Math.cos(a) * rad], [0, lerp(1.3, 1.3, v), lerp(0.2, 0.5, v)], lerp(38, 40, v),
        { shake: 0.25 + 2.4 * slam + 1.5 * decay(t, OPEN, 5), focus: rad - 0.6, aperture: 0.035 * v });
      if (post) { post.vignette = 0.65; post.flash = [0.05 * slam, 0.04 * slam, 0.02 * slam]; post.glitch = jam * (0.5 + 0.5 * Math.sin(t * 50)); post.tintLo = [0.95, 0.97, 1.05]; }
    });
  }

  // ---- 38.4 "X'x xxxxxx xxxx x xxxxx, xxx xxx xxxxxxx xxxxx xxxx" + 41.6 "Xxxx xxx' xxxx xxx xxx xxx xxxxx" ------
  // Framing A is the wide; B and C are what is left after each crop.
  const camA = { pos: [0.9, 0.95, 6.4], target: [0.9, 1.3, 0], fov: 30 };
  const cropCam = (base, nx, ny, s) => {
    const P = new THREE.Vector3(...base.pos), T = new THREE.Vector3(...base.target);
    const f = T.clone().sub(P).normalize(), r = f.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), u = r.clone().cross(f);
    const th = Math.tan((base.fov * PI) / 360);
    const d = f.clone().addScaledVector(r, nx * th * (16 / 9)).addScaledVector(u, ny * th).normalize();
    const T2 = P.clone().addScaledVector(d, 10);
    return { pos: base.pos, target: [T2.x, T2.y, T2.z], fov: (Math.atan(s * th) * 360) / PI };
  };
  const CROP1 = { nx: 0.5, ny: 0.02, s: 0.44, t: 42.39 }, CROP2 = { nx: 0.42, ny: -0.05, s: 0.5, t: 43.39 };
  const camB = cropCam(camA, CROP1.nx, CROP1.ny, CROP1.s), camC = cropCam(camB, CROP2.nx, CROP2.ny, CROP2.s);
  const movieLook = (t, post, lb) => {
    const fu = w.floor.uniforms;
    fu.uBase.value.setRGB(0.004, 0.004, 0.005); fu.uFogColor.value.setRGB(0.01, 0.012, 0.016); fu.uFogDensity.value = 0.035;
    w.scene.fog.color.setRGB(0.01, 0.012, 0.016); w.scene.fog.density = 0.035;
    w.dome.set([0, 0, 0], [0.004, 0.005, 0.008]);
    const fl = 0.86 + 0.14 * fbm1(t * 17, 3);
    w.dome.glow(0, [0, 0.16, -1], 160, [0.5 * fl, 0.52 * fl, 0.62 * fl]);
    w.dome.glow(1, [0, 0.12, -1], 9, [0.035 * fl, 0.04 * fl, 0.055 * fl]);
    w.glows[0].set([0, 2.1, -11], 7, [0.8, 0.85, 1], 0.9 * fl); w.glows[0].uniforms.uRay.value = 0.8; w.glows[0].uniforms.uPower.value = 5;
    w.light(w.rimA, { pos: [0, 2.6, -11], target: [0, 1.3, 0], color: [0.85, 0.9, 1], intensity: 3.2 * fl });
    w.light(w.front, { pos: [2, 3, 8], target: [0, 1.2, 0], color: [1, 0.86, 0.7], intensity: 0.5 });
    w.scene.environment = w.envs.studio; w.scene.environmentIntensity = 0.3;
    for (let i = 0; i < 3; i++) w.floor.setPool(i, 0, -6 + i * 3.4, 1.5, 0.02, [0.8, 0.85, 1]);
    if (post) { post.letterbox = 0.118 * lb; post.grain = 0.085; post.vignette = 0.7; post.tintLo = [0.9, 1.0, 1.08]; post.tintHi = [1.05, 1.0, 0.92]; post.streak = 0.16; post.streakTint = [0.6, 0.75, 1]; }
  };
  // Credits scroll: they start, hesitate, and slip back down. They never finish.
  const scrollAt = (t) => {
    const a = 0.3 * span(t, 38.4, 39.75);
    if (t < 39.75) return a;
    // The roll catches, shudders in steps, and slides all the way back.
    const jam = 0.3 + 0.012 * (Math.floor((t - 39.75) * 12) % 2) * (1 - sspan(t, 40.1, 40.16));
    return jam - 0.28 * ease.inOut(span(t, 40.16, 40.9)) + 0.025 * span(t, 41.0, 44);
  };
  const setCredits = (t) => {
    const s = scrollAt(t);
    creditsL.group.visible = creditsR.group.visible = true;
    creditsL.group.position.set(-2.2, 3.3, -3.5); creditsR.group.position.set(4.0, 3.3, -3.5);
    creditsL.set(s, 0.42); creditsR.set(s + 0.19, 0.42);
  };
  const WALK = (t) => -3.0 + 0.8 * (t - bt(12));      // he covers ground, toward the lens
  const walkKeys = (t0, n, x, z, face) => {
    const ks = [k(t0 - 0.8, "m:walkL", { at: [x, z], face })];
    for (let i = 0; i < n; i++) { ks.push(k(t0 - 0.4 + i * 0.8, i % 2 ? "m:walkPassL" : "walkPassL", { ease: "flow", dur: 0.4 })); ks.push(k(t0 + i * 0.8, i % 2 ? "m:walkL" : "walkL", { ease: "flow", dur: 0.4 })); }
    return ks;
  };
  {
    const man = new Track(walkKeys(bt(12), 5, 0, 0, 0), { idle: 0.3 });
    S("movie", bt(12), bt(13), (t, w_, post) => {
      movieLook(t, post, sspan(t, bt(12), bt(12) + 0.25));
      setCredits(t);
      C.looks(t);
      const p = man.at(t); p.root[2] = WALK(t);
      w.man.setPose(p);
      const u = span(t, bt(12), bt(13));
      C.cam([camA.pos[0], camA.pos[1], camA.pos[2] + lerp(1.2, 0, ease.out2(u))], camA.target, camA.fov, { shake: 0.35 });
      if (post) post.glitch = (1 - sspan(t, bt(12), bt(12) + 0.1)) * 0.6 + 0.35 * sspan(t, 39.75, 39.8) * (1 - sspan(t, 40.05, 40.16));
    });
  }
  {
    const Z1 = WALK(bt(13) + 0.8);
    const man = new Track([
      ...walkKeys(bt(13), 1, 0, 0, 0),
      k(42.95, "m:reachGlass", { at: [2.0, 0.2], face: 0.15, ease: "flow", dur: 0.5 }),
      k(43.34, "stumble", { at: [2.3, 0.1], ease: "hit", dur: 0.2 }),
      k(43.9, "m:reachGlass", { at: [3.2, 0.2], face: 0.3, ease: "flow", dur: 0.45 }),
    ], { idle: 0.3 });
    const rectOf = (c) => { const wd = 1920 * c.s, ht = 1080 * c.s; const cx = 960 + c.nx * 960, cy = 540 - c.ny * 540; return [cx - wd / 2, cy - ht / 2, wd, ht]; };
    const FULL = [36, 150, 1848, 780];
    const drawCrop = (g, r, a, dim) => {
      const [x, y, wd, ht] = r;
      g.fillStyle = `rgba(0,0,0,${0.62 * dim})`;
      g.fillRect(0, 0, 1920, y); g.fillRect(0, y + ht, 1920, 1080 - y - ht); g.fillRect(0, y, x, ht); g.fillRect(x + wd, y, 1920 - x - wd, ht);
      g.globalAlpha = a; g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(x, y, wd, ht);
      g.lineWidth = 1; g.globalAlpha = a * 0.45; g.beginPath();
      for (let i = 1; i < 3; i++) { g.moveTo(x + (wd * i) / 3, y); g.lineTo(x + (wd * i) / 3, y + ht); g.moveTo(x, y + (ht * i) / 3); g.lineTo(x + wd, y + (ht * i) / 3); }
      g.stroke();
      g.globalAlpha = a; g.lineWidth = 7; g.beginPath();
      const L = 34;
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + wd, y, -1, 1], [x, y + ht, 1, -1], [x + wd, y + ht, -1, -1]]) { g.moveTo(cx + sx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * L); }
      g.stroke(); g.globalAlpha = 1;
    };
    const mixR = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
    S("crop", bt(13), 43.98, (t, w_, post) => {
      movieLook(t, post, 1);
      setCredits(t);
      C.looks(t);
      const p = man.at(t); p.root[2] += t < bt(13) + 0.8 ? WALK(t) : Z1;
      w.man.setPose(p);
      const c = t < CROP1.t ? camA : t < CROP2.t ? camB : camC;
      C.cam(c.pos, c.target, c.fov, { shake: 0.3 });
      const snap = decay(t, CROP1.t, 9) + decay(t, CROP2.t, 9);
      if (post) post.flash = [0.25 * snap, 0.25 * snap, 0.28 * snap];
    }, (t, g, ov) => {
      if (t < CROP1.t) { const u = ease.inOut(span(t, 41.62, 42.3)); drawCrop(g, mixR(FULL, rectOf(CROP1), u), sspan(t, bt(13), bt(13) + 0.08), u); }
      else if (t < CROP2.t) { const u = ease.inOut(span(t, 42.85, 43.32)); drawCrop(g, mixR(FULL, rectOf(CROP2), u), sspan(t, 42.5, 42.6), u * sspan(t, 42.5, 42.6)); }
      else drawCrop(g, FULL, 1 - sspan(t, 43.5, 43.7), 0);
    });
  }

  // ---- 43.98 "Xxxx xxxxx, xxxx xxxx xx xxxx, xxx xxx xxxx xxxx xxxxxx" --------------------------------------------
  {
    const N = 8, RAD = 3.3;
    const ringPos = []; for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * TAU; ringPos.push({ x: Math.sin(a) * RAD, z: Math.cos(a) * RAD, yaw: Math.atan2(-Math.sin(a), -Math.cos(a)), ph: (i * 0.618) % 1 }); }
    const man = new Track([k(43.9, "stand", { at: [0, 0], face: 0 }), k(44.5, "speak", { ease: "groove", dur: 0.4 }), k(45.5, "stand", { ease: "hit", dur: 0.2, mod: { head: [0.1, 0, 0] } }),
      k(46.6, "headDown", { ease: "flow", dur: 0.8 })], { idle: 0.5 });
    const HATE = 45.38, LOVE = 45.9;
    const claps = [k(43.9, "stand"), k(HATE + 0.02, "accuse", { ease: "hit", dur: 0.14 }), k(LOVE, "clapOpen", { ease: "groove", dur: 0.3 })];
    for (let i = 0; i < 14; i++) claps.push(k(LOVE + 0.1 + i * 0.1, i % 2 ? "clapOpen" : "clapHigh", { ease: "hit", dur: 0.09, rebound: 0 }));
    const they = new Track(claps, { idle: 0.3, bounce: 0 });
    const ticks = [45.92, 46.0, 46.18, 46.39, 46.59, 46.79, 47.0, 47.12];
    S("truth", 43.98, 47.24, (t, w_, post) => {
      const pw = power(t);
      const hate = after(t, HATE) * (1 - sspan(t, LOVE - 0.1, LOVE + 0.15)), love = sspan(t, LOVE - 0.05, LOVE + 0.2);
      { const c = [0.006 + 0.02 * hate + 0.018 * love, 0.004 + 0.003 * love, 0.008 + 0.012 * love]; w.dome.set(c, c);
        w.floor.uniforms.uFogColor.value.setRGB(c[0], c[1], c[2]); w.floor.uniforms.uFogDensity.value = 0.05; }
      w.light(w.key, { pos: [0, 11, 1.5], target: [0, 1, 0], color: [1, 0.95, 0.88], intensity: 1.7, angle: 0.24, penumbra: 0.6 });
      w.light(w.rimA, { pos: [-6, 5, -8], target: [0, 1, 0], color: lerp3([0.5, 0.65, 1], [1, 0.15, 0.25], Math.max(hate, love * 0.7)), intensity: 3.0 });
      w.light(w.rimB, { pos: [6, 5, -8], target: [0, 1, 0], color: lerp3([0.5, 0.65, 1], [1, 0.1, 0.4], Math.max(hate, love)), intensity: 3.0 });
      w.light(w.front, { pos: [0, 4, 9], target: [0, 1, 0], color: [1, 0.25, 0.5], intensity: 0.9 * love });
      w.beams[0].set([0, 12, 0.2], [0, 0, 0], [1, 0.93, 0.82], 0.13);
      w.floor.setPool(0, 0, 0, 1.6, 0.06, [1, 0.93, 0.82]);
      w.floor.setPool(1, 0, 0, 5.5, 0.05 * hate + 0.035 * love, [1, 0.1, 0.25]);
      w.scene.environment = w.envs.studio; w.scene.environmentIntensity = 0.75;
      w.light(w.pointA, { pos: [-4.5, 3.2, 4], color: [0.75, 0.85, 1], intensity: 26 });
      w.light(w.pointB, { pos: [4.5, 3.2, 4], color: [0.75, 0.85, 1], intensity: 26 });
      // The word leaves him as a clean gold ring and arrives as red.
      const rr = RAD * 1.25 * ease.out2(span(t, 44.52, 45.4));
      const red = sspan(rr, RAD * 0.62, RAD * 0.95), fade = 1 - sspan(t, 45.3, 45.6);
      ringFx.group.visible = true;
      ringFx.set(0, 0, rr, lerp3([3, 2.1, 0.8], [3.2, 0.25, 0.2], red).map((v) => v * fade * after(t, 44.52)));
      C.theyEye.color.setRGB(0.05 + 3.2 * hate + 2.6 * love, 0.05 + 0.15 * hate + 0.3 * love, 0.05 + 0.1 * hate + 1.1 * love);
      const src = [];
      C.they.slice(0, N).forEach((r, i) => {
        const s = ringPos[i];
        r.root.visible = true;
        const p = they.at(t + (t > LOVE ? s.ph * 0.2 : 0));
        p.root = [s.x, 0, s.z]; p.yaw = s.yaw;
        r.setPose(p);
        src.push([s.x * 0.9, 2.05, s.z * 0.9]);
      });
      hearts.group.visible = t > LOVE; hearts.update(t, src, ticks, { rise: 2.4, size: 0.2, sway: 0.6 });
      hearts.mat.color.setRGB(3.4 * (0.75 + 0.5 * pulse("hat", t, 0.07, 0.3)), 0.22, 0.8);
      C.looks(t);
      w.man.setPose(man.at(t));
      const u = span(t, 43.98, 47.24);
      C.cam([lerp(1.2, -0.6, u), lerp(3.9, 2.4, u), lerp(8.6, 7.4, u)], [0, lerp(1.1, 1.7, u), 0], 37, { shake: 1.6 * decay(t, HATE, 6) });
      if (post) { post.vignette = 0.65; post.bloom = 0.9 + 0.5 * love; post.flash = [0.1 * decay(t, HATE, 7), 0, 0.01]; }
    });
  }

  // ---- 47.24 "Xxxxx xxxx xxx x xxxxxx xx xx, xxxxx X xxx x xxxxxxxx xx xx" ------------------------------------
  {
    const man = new Track([k(47.2, "stand", { at: [0, 0], face: 0, mod: { head: [0.3, 0, 0] } }), k(48.6, "stand", { ease: "flow", dur: 1.2, mod: { head: [0.38, 0.1, 0] } }),
      k(49.3, "lookHands", { ease: "flow", dur: 0.6 }), k(50.2, "lookHands", { mod: { head: [0.42, 0, 0] } })], { idle: 0.5 });
    const scarLight = (t, gold) => {
      w.dome.set([0, 0, 0], [0.004 + 0.02 * gold, 0.004 + 0.012 * gold, 0.006]);
      w.light(w.key, { pos: [2.2, 3.4, 3.2], target: [0, 1.4, 0], color: [1, 0.96, 0.9], intensity: 1.5, angle: 0.5, penumbra: 0.8 });
      w.light(w.rimA, { pos: [-5, 3, -5], target: [0, 1.4, 0], color: lerp3([0.5, 0.68, 1], [1, 0.7, 0.35], gold), intensity: 1.8 });
      w.light(w.pointA, { pos: [0.2, 1.2, 1.4], color: [1, 0.7, 0.3], intensity: 2.5 * gold });
      w.scene.environment = gold > 0.5 ? w.envs.gold : w.envs.studio; w.scene.environmentIntensity = 0.5;
      w.glows[0].set([0, 1.5, -3.5], 7, [1, 0.62, 0.25], 0.12 * gold);
    };
    // Cracks jump on the kicks.
    const crackAt = (t) => Math.max(0.2 * sspan(t, 47.36, 47.5), 0.58 * sspan(t, 47.57, 47.68), 0.82 * sspan(t, 47.96, 48.08), sspan(t, 48.2, 48.7));
    S("scar", 47.24, 48.79, (t, w_, post) => {
      scarLight(t, 0);
      C.looks(t);
      w.man.u.uCrack.value = crackAt(t); w.man.u.uFine.value = 1; w.man.u.uGlow.value = 0;
      w.man.setPose(man.at(t));
      const u = span(t, 47.24, 48.79);
      const a = lerp(0.55, -0.3, ease.inOut(u));
      C.cam([Math.sin(a) * 1.75, lerp(1.5, 1.62, u), Math.cos(a) * 1.75], [0.02, lerp(1.5, 1.56, u), 0.04], 31, { focus: 1.62, aperture: 0.012, shake: 1.2 * (decay(t, 47.59, 8) + decay(t, 47.98, 8)) });
      w.floor.mesh.visible = false;
      if (post) { post.vignette = 0.75; post.contrast = 1.1; }
    });
    S("gold", 48.79, 50.0, (t, w_, post) => {
      const gold = sspan(t, 48.8, 50.1);
      scarLight(t, gold);
      C.looks(t);
      w.man.u.uCrack.value = 1; w.man.u.uGlow.value = 0.5 * gold + 0.8 * decay(t, 49.39, 4);
      w.man.setPose(man.at(t));
      const u = span(t, 48.79, 50.0);
      C.cam([lerp(0.5, 0.2, u), lerp(1.42, 1.46, u), lerp(2.2, 2.75, ease.out2(u))], [0, 1.3, 0], 33, { focus: lerp(2.2, 2.75, u), aperture: 0.015, shake: 0.8 * decay(t, 49.39, 7) });
      if (post) { post.vignette = 0.7; post.bloom = 1.0 + 0.6 * decay(t, 49.39, 4); post.streak = 0.08; }
    });
  }

  // ---- 50.0 "X xxx'x xxxxxxx, X xxxx xxx xx xxx X xxxxx xx / Xx xxx xxxx xxxxxx, xxxx X'x xxxxx xxxxx" ------------
  const mirrorLight = (t, { amt = 1, warmth = 0 } = {}) => {
    w.dome.set([0, 0, 0], [0.003, 0.004, 0.007]);
    w.light(w.key, { pos: [0, 7.5, 5.5], target: [0, 1, 0], color: [0.95, 0.96, 1], intensity: 1.5 * amt, angle: 0.5, penumbra: 0.9 });
    w.light(w.pointA, { pos: [-2.9, 2.5, -1.8], color: [1, 0.7, 0.38], intensity: 16 * amt });
    w.light(w.pointB, { pos: [2.9, 2.5, -1.8], color: lerp3([0.42, 0.68, 1], [1, 0.7, 0.38], warmth), intensity: 16 * amt });
    w.scene.environmentIntensity = 0.55 * amt;
    w.glows[0].set([-2.2, 1.6, -4.5], 9, [1, 0.62, 0.3], 0.05 * amt);
    w.glows[1].set([2.2, 1.6, -4.5], 9, lerp3([0.35, 0.6, 1], [1, 0.62, 0.3], warmth), 0.05 * amt);
  };
  C.mirrorLight = mirrorLight;
  {
    const both = new Track([k(49.9, "lookHands", { at: [-1.25, 0], face: PI / 2 }), k(50.7, "stand", { ease: "flow", dur: 0.6, mod: { head: [-0.05, 0, 0] } }),
      k(51.5, "m:reachGlass", { at: [-0.86, 0], ease: "flow", dur: 0.7 }), k(52.3, "m:reachGlass", { mod: { head: [0.12, 0, 0] } })], { idle: 0.5 });
    const twin = new Track([k(49.9, "tilt", { at: [-1.25, 0], face: PI / 2 }), k(50.9, "stand", { ease: "flow", dur: 0.6 }),
      k(51.62, "m:reachGlass", { at: [-0.86, 0], ease: "flow", dur: 0.7 }), k(52.3, "m:reachGlass", { mod: { head: [0.12, 0, 0] } })], { idle: 0.5 });
    S("touch", 50.0, 52.26, (t, w_, post) => {
      const tg = sspan(t, 50.7, 52.4), touch = decay(t, 51.6, 2.5);
      mirrorLight(t, { warmth: tg });
      C.mirrorOn(t, { edge: 1 + 5 * touch });
      C.looks(t, { manGlow: 0.25 });
      w.twin.u.uGlow.value += 1.4 * touch;
      w.man.setPose(both.at(t)); w.twin.setPose(twin.at(t));
      w.glows[2].set([0, 1.62, 0.25], 1.2 + 1.5 * (1 - touch), [1, 0.8, 0.45], 1.1 * touch); w.glows[2].uniforms.uRay.value = 1;
      const u = span(t, 50.0, 52.26);
      C.cam([0, 1.45, lerp(5.2, 4.1, ease.inOut(u))], [0, 1.4, 0], 30);
      if (post) { post.vignette = 0.65; post.bloom = 0.9 + 0.5 * touch; }
    });
  }
}
