// Act 3: the pivot (52.3 s) and the hook, twice (54.4 s to the end). Now the reflection moves with him:
// first a duet across the glass, then the mirrors multiply into a crew, and at the last kick the two become one.
import * as THREE from "three";
import { Track, k } from "./dance.js";
import { bt, pulse, power, band, BEAT, DUR } from "./music.js";
import { sspan, span, lerp, clamp, smooth, ease, TAU } from "./util.js";
import { lerp3 } from "./shots.js";
import { buildLines } from "./sets.js";

const PI = Math.PI;
const decay = (t, t0, rate = 4) => (t >= t0 ? Math.exp(-(t - t0) * rate) : 0);
const CLIP_L = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)];
const CLIP_R = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)];
const X0 = -1.15;                         // where he stands, left of the glass
const MERGE = bt(24, 2.25);               // the last big kick: 78.585

export function act3(C, S) {
  const w = C.w;
  const D = (bar, beat, pose, extra) => k(bt(bar, beat), pose, extra);
  const hit = { ease: "hit" };

  // ---- The choreography: one track for the whole act; every other dancer is a reflection of it ---------------------
  const run = (bar) => [
    D(bar, 0.5, "runUpL", { dur: 0.2 }), D(bar, 0.75, "runSplitL", { dur: 0.18, slide: true }), D(bar, 1, "m:runUpL", { dur: 0.18 }), D(bar, 1.25, "m:runSplitL", { dur: 0.18, slide: true }),
    D(bar, 1.5, "runUpL", { dur: 0.18 }), D(bar, 1.75, "runSplitL", { dur: 0.18, slide: true }), D(bar, 2, "m:runUpL", { dur: 0.18 }), D(bar, 2.25, "m:runSplitL", { dur: 0.18, slide: true }),
    D(bar, 2.6, "neutral", { dur: 0.25 }),
  ];
  const dance = new Track([
    k(52.2, "m:reachGlass", { at: [-0.86, 0], face: PI / 2, bounce: 0, nod: 0 }),
    k(52.8, "bboy", { at: [X0, 0], face: 0, ease: "hit", dur: 0.22 }),                 // "pivot"
    k(53.59, "dropWide", { ease: "hit", dur: 0.2 }),
    // Hook, first time. Bar 17: "Xxxxxx, xxxxxx xx xxx xxxx, xxxx xx xxx xxx' xxxx xxx xxxx"
    D(17, 0, "tall", { ease: "hit", dur: 0.18, bounce: 0.07, nod: 0.13 }),
    D(17, 0.5, "vanity"), D(17, 1, "palmSide", hit), D(17, 1.5, "m:vanity"), D(17, 2, "tellMe", hit), D(17, 2.5, "whoShrug", hit), D(17, 3, "hunch", { dur: 0.25 }),
    k(57.12, "rise", { ease: "hit", dur: 0.22 }),
    D(18, 0, "drop", { ease: "hit", dur: 0.2 }),
    // Bar 18: "X'xx xxxx xxxxxxx xxxx xx xxxxx, xxxxx X'x xxxxxxxx xxx xxxx xxxx"
    ...run(18),
    D(18, 3, "tall", hit), D(18, 3.5, "pointUp", hit),
    // Bar 19: "Xxxxxx, xxxxxx, xxx'x xxx xxx, X xxx xxx xx xx xx xxxx"
    D(19, 0, "rise", hit), D(19, 0.5, "m:vanity"), D(19, 1, "lungeL", hit), D(19, 1.42, "windup", { dur: 0.22 }),
    k(62.19, "pointSide", { ease: "hit", dur: 0.18 }),
    D(19, 2, "pointSide", { mod: { hip: [0.2, -0.16, 0], spine: [0, 0.25, -0.26] }, ease: "hit", dur: 0.14 }),
    D(19, 2.5, "bboy", { dur: 0.3 }), D(19, 3, "eyes", hit),
    D(19, 3.5, "eyes", { mod: { spine: [0.32, 0, 0], hip: [0, -0.12, 0.08], head: [-0.2, 0, 0] }, ease: "hit" }),
    // Bar 20: the fourth line
    D(20, 1, "crouch", { ease: "hit", dur: 0.22 }), D(20, 1.5, "hunch", { dur: 0.3 }),
    k(65.42, "jumpTuck", { ease: "out", dur: 0.2 }), k(65.78, "land", { ease: "hit", dur: 0.2 }),
    k(65.99, "lungeL", { ease: "hit", dur: 0.18 }), D(20, 3, "m:lungeL", { ease: "hit", dur: 0.3 }),
    D(20, 3.25, "kickL", { dur: 0.18 }), D(20, 3.5, "spinPrep", { dur: 0.18 }),
    k(bt(20, 3.78), "spinTight", { face: -PI, dur: 0.2, ease: "lin" }),
    // Hook, second time. Bar 21
    D(21, 0, "land", { face: -TAU, ease: "lin", dur: 0.2 }),
    D(21, 0.5, "vanity"), D(21, 1, "palmSide", hit), D(21, 1.5, "m:vanity"), D(21, 2, "m:palmSide", hit), D(21, 2.5, "whoShrug", hit), D(21, 3, "clapHigh", hit),
    k(69.9, "rise", { ease: "hit", dur: 0.22 }),
    D(22, 0, "dropWide", { ease: "hit", dur: 0.2 }),
    ...run(22),
    D(22, 3, "tall", hit), D(22, 3.5, "pointUp", hit),
    // Bar 23 (seen from above): quarter turns with the arms wide
    D(23, 0, "rise", hit), D(23, 0.5, "tPose"), D(23, 1, "wavePass", { ease: "hit", face: -TAU + PI / 2 }), D(23, 1.5, "m:wavePass"),
    k(74.99, "pointSide", { ease: "hit", dur: 0.2, face: -TAU + PI }),
    D(23, 2.5, "tPose", { dur: 0.3 }), D(23, 3, "rise", { ease: "hit", face: -TAU + 1.5 * PI }), D(23, 3.5, "dropWide", hit),
    // Bar 24: back to the glass, and through it
    D(24, 0, "eyes", { ease: "hit", face: 0 }),
    D(24, 0.5, "eyes", { mod: { spine: [0.32, 0, 0], hip: [0, -0.12, 0.08], head: [-0.2, 0, 0] }, ease: "hit" }),
    D(24, 1, "crouch", { ease: "hit", dur: 0.22 }),
    D(24, 1.75, "bboy", { dur: 0.36, ease: "hit", mod: { head: [0.05, 0.75, 0] } }),
    D(24, 2, "palmSide", { at: [-0.97, 0], ease: "hit", dur: 0.18 }),
    k(MERGE, "tall", { at: [0, 0], ease: "hit", dur: 0.15, rebound: 0.04, mod: { head: [0.1, 0, 0] } }),
    D(24, 2.5, "openArms", { mod: { spine: [-0.12, 0, 0], head: [0.2, 0, 0], lFoot: [0.26, 0, 0, 0.4, 0], rFoot: [-0.26, 0, 0, -0.4, 0] }, ease: "hit", dur: 0.16 }),
  ], { bounce: 0.07, nod: 0.13, idle: 0.4, sway: 0.07 });

  // ---- The crew: six more reflections, each in a holder that carries its mirror / rotation ------------------------
  const crew = [];
  for (let i = 0; i < 6; i++) {
    const holder = new THREE.Group(); holder.matrixAutoUpdate = false; w.scene.add(holder);
    crew.push({ holder, rig: w.newRig({ seed: 1.3 }, holder) });
  }
  const MX = new THREE.Matrix4().makeScale(-1, 1, 1);
  const LINE = [[-4.6, true], [4.6, false], [-4.6, false], [4.6, true], [-9.2, true], [9.2, false]];
  const setLine = (fold = 0) => crew.forEach((c, i) => {
    c.holder.matrix.makeTranslation(LINE[i][0] * (1 - fold), 0, 0); if (LINE[i][1]) c.holder.matrix.multiply(MX);
    c.holder.matrixWorldNeedsUpdate = true; c.mirrored = LINE[i][1]; c.order = Math.floor(i / 2) + 1;
  });
  const setRose = () => crew.forEach((c, i) => {
    c.holder.matrix.makeRotationY((Math.floor(i / 2) + 1) * (PI / 2)); if (i % 2) c.holder.matrix.multiply(MX);
    c.holder.matrixWorldNeedsUpdate = true; c.mirrored = !!(i % 2); c.order = Math.floor(i / 2) + 1;
  });
  const marks = buildLines(16); w.scene.add(marks.group); w.sets.marks = marks;

  const kLook = (t) => {
    // In the gap the lights fall away and the gold seams carry the picture.
    const kp = pulse("kick", t, 0.2, 0.7), gap = t > bt(17) ? 1 - band(t) : 0;
    C.looks(t);
    w.man.u.uGlow.value += 0.9 * gap; w.twin.u.uGlow.value += 0.9 * gap;
    crew.forEach((c) => c.rig.setLook({ crack: 1, gold: 1, missing: 0, fine: 0.8, glow: 0.1 + 0.5 * kp + 0.9 * gap, eye: [2.4, 1.15, 0.22] }));
  };
  // Poses for everyone. canon: seconds of delay per step away from the glass. place: move/turn the base dancer.
  const poseAll = (t, { crewOn = false, canon = 0, place = null } = {}) => {
    const fix = (p) => { if (place) { p.root[0] += place[0]; p.root[2] += place[1]; p.yaw += place[2]; } return p; };
    const p = fix(dance.at(t));
    w.man.setPose(p); w.twin.setPose(p);
    if (crewOn) crew.forEach((c) => { c.rig.root.visible = true; c.rig.setPose(canon ? fix(dance.at(t - canon * c.order)) : p); });
  };

  // The gold hall at full strength.
  // pg is "the band is playing": it falls to zero in the half-second gap the bass and drums leave in every bar.
  const hookLight = (t, { level = 1, front = 1, beams = 1 } = {}) => {
    const pw = power(t), kp = pulse("kick", t, 0.22, 0.8), sn = pulse("snare", t, 0.16, 0.8);
    const pg = band(t);
    w.scene.environment = w.envs.gold; w.scene.environmentIntensity = 0.1 + 0.14 * pg;
    C.hall.group.visible = true; C.hall.half(true, true);
    const ws = (0.05 + 0.3 * pg + 0.16 * kp) * level; C.hall.set(ws, ws, null, 0.3);
    w.dome.set([0.004, 0.003, 0.001], [0.02, 0.012, 0.004]);
    // A steep key: it lights the dancers and the floor, and leaves the wall to its up-lights.
    w.light(w.key, { pos: [0, 9.5, 4.6], target: [0, 1, 0], color: [1, 0.94, 0.84], intensity: (0.5 + 1.2 * pg + 0.3 * sn) * front, angle: 0.5, penumbra: 0.7 });
    w.light(w.rimA, { pos: [-9, 5, -5.5], target: [0, 1.2, 0], color: [1, 0.62, 0.26], intensity: (1.2 + 1.2 * pg) * level });
    w.light(w.rimB, { pos: [9, 5, -5.5], target: [0, 1.2, 0], color: [1, 0.62, 0.26], intensity: (1.2 + 1.2 * pg) * level });
    w.light(w.front, { pos: [0, 2.5, 9], target: [0, 1.2, 0], color: [1, 0.9, 0.78], intensity: 0.35 * front * pg });
    const fu = w.floor.uniforms;
    fu.uBase.value.setRGB(0.006, 0.004, 0.002); fu.uReflect.value = 0.6;
    fu.uFogColor.value.setRGB(0.012, 0.007, 0.002); w.scene.fog.color.setRGB(0.012, 0.007, 0.002);
    if (beams) for (const sg of [-1, 1]) w.beams[sg < 0 ? 4 : 5].set([sg * 6.5, 10.5, -4.5], [sg * 1.0, 0, 0.2], [1, 0.72, 0.36], (0.04 + 0.1 * pg + 0.16 * sn + 0.1 * kp) * beams * level);
    C.dust(t, [0, 2.6, -0.5], [9, 2.6, 4.5], [0.6 + 0.9 * pg + 1.2 * kp, 0.4 + 0.6 * pg + 0.8 * kp, 0.16 + 0.25 * pg + 0.3 * kp], 0.011);
    return { pw, kp, sn, pg };
  };
  const hookPost = (post, L, extra = 0) => {
    if (!post) return;
    post.vignette = 0.55; post.bloom = 0.85 + 0.35 * L.kp; post.flash = [0.035 * L.kp + extra, 0.024 * L.kp + extra * 0.75, 0.01 * L.kp + extra * 0.4];
    post.contrast = 1.06;
  };

  // ---- 52.26 "Xx xxx xxxx xxxxxx, xxxx X'x xxxxx xxxxx" ------------------------------------------------------------
  S("pivot", 52.26, bt(17), (t, w_, post) => {
    const k1 = decay(t, 52.79, 4.5), k2 = decay(t, 53.58, 4.5);
    C.mirrorLight(t, { warmth: 1, amt: 0.9 + 0.5 * k1 });
    w.light(w.key, { pos: [0, 7.5, 8.5], target: [0, 1, 0], color: [1, 0.95, 0.86], intensity: 1.2 + 0.8 * k1 + 0.5 * k2, angle: 0.5, penumbra: 0.9 });
    C.mirrorOn(t, { edge: 1.2 + 4 * (k1 + k2) });
    kLook(t); poseAll(t);
    const u = span(t, 52.26, bt(17));
    C.cam([0, 1.2, lerp(7.9, 7.0, ease.inOut(u)) - 0.3 * k1], [0, 1.15, 0], 33, { shake: 1.5 * k1 + 0.8 * k2 });
    if (post) { post.vignette = 0.65; post.flash = [0.05 * k1, 0.04 * k1, 0.02 * k1]; }
  });

  // ---- Hook 1 of 2: the duet. Cameras: on the glass plane (the split frame), or on his side looking past him
  // into the mirror (then the twin shows only through the pane).
  const duet = (name, a, b, camFn, opts = {}) => S(name, a, b, (t, w_, post) => {
    const L = hookLight(t, opts);
    C.mirrorOn(t, { edge: 0.25 + 0.6 * L.kp, stencil: !!opts.stencil, sheen: opts.stencil ? 0.5 : 0 });
    kLook(t); poseAll(t);
    w.floor.setPool(0, X0, 0, 1.5, 0.02 + 0.03 * L.kp, [1, 0.8, 0.5]); w.floor.setPool(1, -X0, 0, 1.5, 0.02 + 0.03 * L.kp, [1, 0.8, 0.5]);
    camFn(t, span(t, a, b), L);
    hookPost(post, L, opts.flashAt ? 0.07 * decay(t, opts.flashAt, 6) : 0);
  });
  const sh = (L, m = 0.5) => 0.15 + m * L.kp;
  // Bar 17
  duet("h2-wall", bt(17), bt(17, 2), (t, u, L) => C.cam([0, lerp(0.7, 0.95, u), lerp(5.0, 4.3, u) - 0.12 * L.kp], [0, lerp(1.28, 1.2, u), 0], 36, { shake: sh(L) }), { flashAt: bt(17) });
  duet("h2-tell", bt(17, 2), bt(18), (t, u, L) => C.cam([lerp(-2.5, -3.3, u), lerp(1.25, 1.4, u), lerp(3.5, 2.5, u)], [-0.45, 1.22, 0], 37, { shake: sh(L, 0.4) }), { stencil: true });
  // Bar 18
  duet("h2-run", bt(18), bt(18, 1.25), (t, u, L) => C.cam([lerp(-4.7, -4.2, u), 0.85, lerp(1.7, 1.0, u)], [0, 1.08, 0.1], 34, { shake: sh(L, 0.4) }), { stencil: true });
  duet("h2-feet", bt(18, 1.25), bt(18, 2.25), (t, u, L) => C.cam([0, 0.13, lerp(2.9, 2.6, u)], [0, 0.42, 0], 36, { shake: sh(L, 0.3) }));
  duet("h2-tall", bt(18, 2.25), bt(19), (t, u, L) => C.cam([0, lerp(0.38, 0.28, u), lerp(4.9, 4.3, u)], [0, lerp(1.45, 1.7, u), 0], 42, { shake: sh(L) }));
  // Bar 19
  duet("h2-lie", bt(19), bt(19, 1.5), (t, u, L) => C.cam([0, 1.3, lerp(5.2, 4.6, u)], [0, 1.25, 0], 33, { shake: sh(L, 0.4) }));
  duet("h2-point", bt(19, 1.5), bt(19, 2.5), (t, u, L) => C.cam([0, 1.5, lerp(3.1, 2.6, ease.out2(u)) - 0.12 * decay(t, 62.19, 6)], [0, 1.47, 0], 31, { shake: sh(L, 0.3) + 1.2 * decay(t, 62.19, 7) }), { flashAt: 62.19 });
  duet("h2-see", bt(19, 2.5), bt(20), (t, u, L) => C.cam([lerp(-2.5, -2.1, u), lerp(1.5, 1.62, u), lerp(2.6, 2.2, u)], [-0.6, 1.5, 0], 32, { shake: sh(L, 0.4) }), { stencil: true });

  // "...in my eyes": the split face again, but both halves are mended now.
  {
    const face = new Track([k(63.9, "stand", { at: [0, 0], face: 0, mod: { head: [0.05, 0, 0] } })], { idle: 0.25 });
    S("h2-eyes", bt(20), 64.72, (t, w_, post) => {
      const L = hookLight(t, { level: 0.6, beams: 0 });
      w.sets.motes.group.visible = false;
      w.light(w.pointA, { pos: [-1.6, 2.1, 0.9], color: [1, 0.74, 0.44], intensity: 4 });
      w.light(w.pointB, { pos: [1.6, 2.1, 0.9], color: [1, 0.74, 0.44], intensity: 4 });
      C.mirrorOn(t, { edge: 0, frame: false, sheen: 0 });
      kLook(t);
      const fl = sspan(t, 64.2, 64.34);
      const e = 1 + 3 * fl;
      w.man.eyeMat.color.setRGB(2.4 * e, 1.15 * e, 0.22 * e); w.twin.eyeMat.color.setRGB(2.4 * e, 1.15 * e, 0.22 * e);
      w.man.u.uGlow.value += 0.6 * fl; w.twin.u.uGlow.value += 0.6 * fl;
      w.man.setClip(CLIP_L); w.twin.setClip(CLIP_R);
      const p = face.at(t); w.man.setPose(p); w.twin.setPose(p);
      const u = span(t, bt(20), 64.72);
      C.cam([0, 1.83, lerp(1.3, 1.05, u)], [0, 1.815, 0.05], 26, { focus: lerp(1.2, 0.95, u), aperture: 0.012 });
      w.floor.mesh.visible = false; C.hall.group.visible = false;
      w.dome.set([0, 0, 0], [0.01, 0.006, 0.002]);
      if (post) { post.vignette = 0.75; post.streak = 0.05 + 0.22 * fl; post.bloom = 0.9 + 0.6 * fl; }
    });
  }
  // Bar 20: the crouch and the jump from low on the glass, then round his side for the spin
  duet("h2-jump", 64.72, bt(20, 2.5), (t, u, L) => C.cam([0, lerp(0.4, 0.55, u), lerp(6.3, 5.5, u) - 0.12 * L.kp], [0, lerp(1.0, 1.45, sspan(t, 65.3, 65.6)) - 0.3 * sspan(t, 65.65, 65.85), 0], 39, { shake: sh(L) + 1.5 * decay(t, 65.78, 6) }));
  duet("h2-spin", bt(20, 2.5), bt(21), (t, u, L) => { const a = lerp(0.95, 0.35, ease.inOut(u)); C.cam([X0 - Math.sin(a) * 3.7 + 0.5, lerp(1.0, 0.8, u), Math.cos(a) * 3.7], [-0.7, 1.1, 0], 38, { shake: sh(L) }); }, { stencil: true });

  // ---- Hook 2 of 2: the mirrors multiply -------------------------------------------------------------------------
  const mirrorMarks = (t, glow) => {
    const segs = [];
    for (const x of [-6.9, -4.6, -2.3, 2.3, 4.6, 6.9]) segs.push([x, 1.25, x + 0.012, 1.25, 0.012, 3.8, 0]);
    marks.group.visible = true; marks.set(segs, [1.8 * glow, 2.0 * glow, 2.4 * glow]);
  };
  const crewShot = (name, a, b, camFn, opts = {}) => S(name, a, b, (t, w_, post) => {
    const L = hookLight(t, { level: 1.2 });
    C.mirrorOn(t, { edge: 0.25 + 0.6 * L.kp, sheen: 0 });
    setLine(0);
    mirrorMarks(t, 0.5 + 1.0 * L.kp);
    kLook(t); poseAll(t, { crewOn: true, canon: opts.canon ?? 0.06 });
    for (let i = 0; i < 4; i++) w.floor.setPool(i, (i < 2 ? X0 : 3.45) * (i % 2 ? -1 : 1), 0, 1.6, 0.02 + 0.03 * L.kp, [1, 0.8, 0.5]);
    camFn(t, span(t, a, b), L);
    hookPost(post, L, opts.flashAt ? 0.09 * decay(t, opts.flashAt, 6) : 0);
  });
  // Bar 21: the reveal, then a track along the line with the mirror edges passing the lens
  crewShot("h3-line", bt(21), bt(21, 2), (t, u, L) => C.cam([0, lerp(1.1, 0.9, ease.out3(u)), lerp(5.2, 9.2, ease.out3(u)) - 0.15 * L.kp], [0, lerp(1.2, 1.35, u), 0], 40, { shake: sh(L) }), { flashAt: bt(21) });
  crewShot("h3-track", bt(21, 2), bt(22), (t, u, L) => { const x = lerp(-3.0, -0.4, u); C.cam([x, 1.0, 4.3], [x + 0.6, 1.15, 0], 38, { shake: sh(L, 0.3) }); });
  // Bar 22: the corridor of reflections from each end, then low and wide
  crewShot("h3-run", bt(22), bt(22, 1.5), (t, u, L) => C.cam([lerp(-10.4, -9.6, u), lerp(0.7, 0.85, u), lerp(4.6, 4.1, u)], [1.5, 1.15, -0.4], 36, { shake: sh(L, 0.4) }), { canon: 0.1 });
  crewShot("h3-run2", bt(22, 1.5), bt(22, 3), (t, u, L) => C.cam([lerp(8.4, 9.4, u), lerp(1.5, 1.25, u), lerp(3.2, 3.9, u)], [-1.5, 1.0, -0.3], 36, { shake: sh(L, 0.4) }), { canon: 0.1 });
  crewShot("h3-tall", bt(22, 3), bt(23), (t, u, L) => C.cam([0, lerp(0.4, 0.3, u), lerp(8.6, 7.9, u)], [0, lerp(1.5, 1.8, u), 0], 44, { shake: sh(L) }), { canon: 0.05 });

  // Bar 23: eight of him in a ring. A crane starts high and climbs until the ring is a kaleidoscope.
  S("h3-rose", bt(23), bt(24), (t, w_, post) => {
    const L = hookLight(t, { level: 0.8, front: 0.7, beams: 0 });
    w.light(w.key, { pos: [0.5, 14, 1], target: [0, 0, 0], color: [1, 0.93, 0.82], intensity: 0.85 + 0.4 * L.pw, angle: 0.5, penumbra: 0.8 });
    w.twin.root.visible = true;
    setRose();
    kLook(t); poseAll(t, { crewOn: true, canon: 0.1, place: [0.2, 2.2, -0.42] });
    const segs = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; segs.push([Math.sin(a) * 0.5, Math.cos(a) * 0.5, Math.sin(a) * 7.5, Math.cos(a) * 7.5, 0.02]); }
    marks.group.visible = true; marks.set(segs, [1.6 + 2.5 * L.kp, 1.2 + 1.8 * L.kp, 0.6 + 0.8 * L.kp]);
    w.floor.setPool(0, 0, 0, 4.5, 0.012 + 0.02 * L.kp, [1, 0.8, 0.5]);
    w.floor.uniforms.uReflect.value = 0.4;
    const u = span(t, bt(23), bt(24));
    const el = lerp(0.6, 1.5, ease.inOut(u)), az = lerp(-0.5, 0.35, u), rad = lerp(9.5, 11.5, u) - 0.4 * L.kp;
    C.cam([Math.sin(az) * rad * Math.cos(el), rad * Math.sin(el), Math.cos(az) * rad * Math.cos(el)], [0, lerp(1.0, 0.2, u), 0], 38, { shake: sh(L, 0.3) });
    hookPost(post, L, 0.06 * decay(t, bt(23), 6));
  });

  // ---- The last bar: the reflections fold away; the two walk into each other -------------------------------------
  S("h3-one", bt(24), DUR + 1, (t, w_, post) => {
    const L = hookLight(t, { level: 1.2 });
    // The extra reflections go out from the outside in, one pair per half beat.
    const gone = (order) => t >= bt(24, 0.25 * (4 - order));
    const m = decay(t, MERGE, 2.2), merged = t >= MERGE - 0.02, k2 = decay(t, bt(24, 2.5), 5);
    const boom = merged ? 1 : 0;
    const ws = 0.2 + 0.35 * m + 0.05 * boom; C.hall.set(ws, ws, null, 0.3);
    C.mirrorOn(t, { edge: merged ? 0 : 0.5 + 1.0 * L.kp + 4 * decay(t, bt(24, 2), 5), frame: !merged, sheen: 0 });
    setLine(0);
    {
      const segs = [];
      [2.3, 4.6, 6.9].forEach((x, i) => { if (!gone(i + 1)) for (const sg of [-1, 1]) segs.push([sg * x, 1.25, sg * x + 0.012, 1.25, 0.012, 3.8, 0]); });
      const g = 0.5 + 1.0 * L.kp;
      marks.group.visible = segs.length > 0; if (segs.length) marks.set(segs, [1.8 * g, 2.0 * g, 2.4 * g]);
    }
    kLook(t);
    poseAll(t, { crewOn: true, canon: 0.06 });
    crew.forEach((c) => { if (gone(c.order)) c.rig.root.visible = false; });
    if (merged) { w.man.setClip(CLIP_L); w.twin.setClip(CLIP_R); w.man.u.uGlow.value += 0.9 * m; w.twin.u.uGlow.value += 0.9 * m; }
    // A blade of light behind him where the glass was, kept below the head so the face stays readable.
    w.glows[2].set([0, 1.0, -2.2], [1.6 + 4 * (1 - m), 5], [1, 0.75, 0.38], (0.06 + 0.22 * m) * boom);
    w.glows[3].set([0, 1.6, 0.3], 1.5 + 3 * (1 - decay(t, bt(24, 2), 4)), [1, 0.85, 0.55], 0.7 * decay(t, bt(24, 2), 6) * (1 - boom));
    for (let i = 0; i < 3; i++) w.beams[i].set([(i - 1) * 3.2, 12, -3.5], [(i - 1) * 0.6, 0, -0.6], [1, 0.78, 0.45], 0.16 * boom * (0.5 + 0.5 * m));
    w.floor.setPool(0, 0, 0, 2.5, 0.03 + 0.08 * m, [1, 0.8, 0.5]);
    const u = span(t, bt(24), MERGE);
    const z = lerp(8.0, 4.9, ease.inOut(u)) - 0.8 * (1 - Math.exp(-Math.max(0, t - MERGE) * 14)) - 0.2 * k2;
    C.cam([0, lerp(1.1, 1.3, u), z], [0, lerp(1.2, 1.3, u), 0], 34, { shake: sh(L, 0.4) + 2.4 * m });
    hookPost(post, L, 0.16 * decay(t, MERGE, 9));
    if (post) post.bloom += 0.3 * m;
  }, (t, g, ov) => {
    // End card: the title either side of the one figure.
    if (t < MERGE) return;
    const a = sspan(t, MERGE, MERGE + 0.06);
    const push = 1 + 0.05 * Math.exp(-(t - MERGE) * 10);
    g.save(); g.translate(960, 520); g.scale(push, push);
    ov.font(180, 26); g.textBaseline = "middle"; g.globalAlpha = a;
    g.shadowColor = "rgba(40,20,0,0.55)"; g.shadowBlur = 30;
    g.fillStyle = "#fff4dc"; g.textAlign = "right"; g.fillText("MIRROR", -330 + 26, 0);
    g.scale(-1, 1); g.fillText("MIRROR", -330 + 26, 0);
    g.restore();
  });
}
