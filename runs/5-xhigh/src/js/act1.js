// Act 1: the first hook at the mirror (0 - 12.8 s) and the opening of verse 1 in the gold hall (12.8 - 25.6 s).
import * as THREE from "three";
import { Track, k } from "./dance.js";
import { bt, pulse, power, env, BEAT, sinceHit, hitsBetween } from "./music.js";
import { sspan, span, lerp, clamp, smooth, ease, fbm1, ring } from "./util.js";
import { lerp3 } from "./shots.js";
import { buildLines, buildTally } from "./sets.js";
import { makePorcelain, makeGold } from "./materials.js";

const PI = Math.PI;
const CLIP_L = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)];
const CLIP_R = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)];

export function act1(C, S) {
  const w = C.w;
  const streaks = buildLines(40); w.scene.add(streaks.group); w.sets.streaks = streaks;

  // Light for the dark mirror room: a cool top key, warm on the man's side, cold on the glass side.
  const voidLight = (t, { amt = 1, warm = 1, cold = 1, key = 1, halo = 1 } = {}) => {
    w.dome.set([0, 0, 0], [0.003, 0.004, 0.007]);
    w.light(w.key, { pos: [0, 7.5, 5.5], target: [0, 1, 0], color: [0.92, 0.95, 1], intensity: 1.5 * amt * key, angle: 0.5, penumbra: 0.9 });
    w.light(w.pointA, { pos: [-2.9, 2.5, -1.8], color: [1, 0.7, 0.38], intensity: 16 * amt * warm });
    w.light(w.pointB, { pos: [2.9, 2.5, -1.8], color: [0.42, 0.68, 1], intensity: 16 * amt * cold });
    w.scene.environmentIntensity = 0.55 * amt;
    w.glows[0].set([-2.2, 1.6, -4.5], 9, [1, 0.62, 0.3], 0.05 * amt * warm * halo);
    w.glows[1].set([2.2, 1.6, -4.5], 9, [0.35, 0.6, 1], 0.05 * amt * cold * halo);
    w.floor.setPool(0, -1.3, 0, 1.6, 0.012 * amt * warm, [1, 0.75, 0.45]);
    w.floor.setPool(1, 1.3, 0, 1.6, 0.012 * amt * cold, [0.5, 0.75, 1]);
    C.dust(t, [0, 2.2, 0.5], [5, 2.2, 3.5], [0.22 * amt, 0.22 * amt, 0.26 * amt], 0.007);
  };

  // ---- 0.00 "Xxxxxx, xxxxxx xx xxx xxxx" : over his shoulder, into the glass ------------------------------------
  {
    const man = new Track([k(0, "proud", { at: [-1.25, 0], face: PI / 2 }), k(1.5, "proud", { mod: { head: [-0.2, 0, 0] } })]);
    S("mirror-wall", 0, 1.52, (t, w_, post) => {
      const fade = sspan(t, 0.0, 0.55);
      voidLight(t, { amt: fade });
      w.light(w.key, { pos: [-1.2, 6.5, 2.6], target: [1.0, 1.3, 0], intensity: 2.2 * fade });
      w.light(w.pointA, { pos: [-3.3, 2.2, -1.6], intensity: 10 * fade });
      w.light(w.pointB, { pos: [-0.5, 2.4, 1.9], color: [0.5, 0.72, 1], intensity: 9 * fade });
      C.mirrorOn(t, { stencil: true, sheen: 0.55, edge: 0.6 });
      C.looks(t);
      w.floor.setPool(0, -1.25, 0, 1.5, 0.04 * fade, [1, 0.75, 0.45]); w.floor.setPool(1, 1.25, 0, 1.5, 0.05 * fade, [0.5, 0.75, 1]);
      const p = man.at(t);
      w.man.setPose(p); w.twin.setPose(p);
      const u = ease.out2(span(t, 0, 1.6));
      C.cam(lerp3([-6.6, 1.5, 1.75], [-5.3, 1.58, 1.55], u), [0.2, 1.62, 0.2], 33, { focus: 6.2, aperture: 0.015 });
      if (post) { post.fade = sspan(t, 0.02, 0.4); post.vignette = 0.7; }
    });
  }

  // ---- 1.52 "xxxx xx xxx xxx' xxxx xxx xxxx" : profile, the glass edge-on ------------------------------------------
  {
    const man = new Track([
      k(1.5, "proud", { at: [-1.25, 0], face: PI / 2 }), k(2.45, "proud"),
      k(3.05, "float", { mod: { root: [0, 0.62, 0] }, ease: "out", dur: 0.6 }), k(3.4, "float", { mod: { root: [0, 0.68, 0] }, ease: "flow" }),
    ], { idle: 0.6 });
    const twin = new Track([
      k(1.5, "proud", { at: [-1.25, 0], face: PI / 2 }), k(2.9, "proud", { mod: { head: [-0.25, 0, 0] } }),
      k(3.28, "kneelFall", { ease: "hit", dur: 0.36 }),
    ], { idle: 0.6 });
    S("rise-fall", 1.52, 3.32, (t, w_, post) => {
      voidLight(t);
      C.mirrorOn(t, { edge: 1 });
      C.looks(t, { twinGlow: 0.4 * sspan(t, 2.95, 3.3) });
      w.man.setPose(man.at(t)); w.twin.setPose(twin.at(t));
      const u = span(t, 1.52, 3.32);
      C.cam([0, lerp(1.25, 1.4, u), lerp(6.9, 6.3, u)], [0, lerp(1.2, 1.32, u), 0], 31);
      w.glows[2].set([-1.25, 2.6, -0.5], 5, [1, 0.7, 0.35], 0.06 * sspan(t, 2.5, 3.1));
      if (post) post.vignette = 0.65;
    });
  }

  // ---- 3.32 "X'xx xxxx xxxxxxx xxxx xx xxxxx" : he runs from the glass and gets nowhere --------------------------
  {
    const keys = [];
    const cyc = ["sprintL", "sprintMidL", "m:sprintL", "m:sprintMidL"];
    for (let i = 0; i < 20; i++) keys.push(k(3.3 + i * 0.105, cyc[i % 4], { at: [-1.75, 0], face: -PI / 2, ease: "flow", dur: 0.105, mod: { root: [0, i % 2 ? 0 : 0.07, 0] } }));
    const man = new Track(keys, { idle: 0, lag: 0.4 });
    const twin = new Track([k(3.3, "kneelFall", { at: [-1.25, 0], face: PI / 2 }), k(4.25, "stand", { ease: "flow", dur: 0.85 }), k(4.9, "tilt", { ease: "flow" })], { idle: 0.6 });
    S("running", 3.32, 4.98, (t, w_, post) => {
      voidLight(t);
      C.mirrorOn(t, { edge: 1.2 });
      const flaw = sspan(t, 4.5, 4.62) * (1 - sspan(t, 4.75, 4.98));
      C.looks(t, { twinGlow: 0.3 + 1.6 * flaw });
      w.man.setPose(man.at(t)); w.twin.setPose(twin.at(t));
      // The room streams past him toward the glass and stops dead at it.
      const segs = [];
      for (let i = 0; i < 26; i++) {
        const h = (i * 0.618034) % 1, sp = 5 + 6 * ((i * 0.37) % 1);
        const x = -7.5 + ((t * sp + i * 1.37) % 7.4), len = 0.5 + 0.9 * h;
        const x1 = Math.min(x + len, -0.04);
        if (x1 <= x) continue;
        const z = -2.6 + 2.0 * ((i * 0.754) % 1);
        segs.push([x, z, x1, z, 0.012, 0.012, 0.08 + 2.3 * h]);
      }
      streaks.group.visible = true; streaks.set(segs, [1.5, 1.0, 0.5]);
      w.floor.setPool(2, -7 + ((t * 7) % 7), 0.2, 0.7, 0.02, [1, 0.7, 0.4]);
      const u = span(t, 3.32, 4.98);
      C.cam([0.0, 1.05, lerp(6.6, 6.0, u)], [lerp(-0.25, 0.0, u), 1.1, 0], 33, { shake: 0.5 });
      if (post) post.vignette = 0.65;
    });
  }

  // ---- 4.98 "xxxxx X'x xxxxxxxx xxx xxxx xxxx" : he swells; the glass keeps his real size ------------------------
  {
    const man = new Track([k(4.9, "tall", { at: [-2.0, 0], face: 0, mod: { head: [-0.12, 0.5, 0] } })], { idle: 0.5 });
    const twin = new Track([k(4.9, "tilt", { at: [-1.25, 0], face: PI / 2 }), k(5.9, "lookUp", { ease: "flow", dur: 0.7, mod: { head: [-0.6, 0, 0], spine: [-0.25, 0, 0] } })], { idle: 0.5 });
    S("ten-feet", 4.98, 6.5, (t, w_, post) => {
      voidLight(t, { warm: 1.3 });
      C.mirrorOn(t, { edge: 1 });
      C.looks(t);
      const g = ease.out3(span(t, 5.3, 6.25));
      const p = man.at(t); p.scale = 1 + 1.25 * g + 0.02 * Math.sin(t * 40) * (1 - g) * sspan(t, 5.3, 5.4);
      w.man.setPose(p); w.twin.setPose(twin.at(t));
      w.light(w.pointA, { pos: [-3.6, 2.5 + 3 * g, -2.0], intensity: 16 + 60 * g });
      w.glows[2].set([-2.0, 2.2 + 1.6 * g, -1.5], 6 + 6 * g, [1, 0.66, 0.3], 0.1 + 0.12 * g);
      w.beams[0].set([-2.0, 12, -0.8], [-2.0, 0, 0], [1, 0.75, 0.45], 0.25 * g);
      const u = span(t, 4.98, 6.5);
      C.cam([0, lerp(0.5, 0.32, u), lerp(7.6, 8.4, u)], [lerp(-0.2, -0.45, u), lerp(1.5, 2.25, g), 0], 40, { shake: 0.6 * g * (1 - sspan(t, 6.1, 6.5)) });
      if (post) post.vignette = 0.6;
    });
  }

  // ---- 6.50 "Xxxxxx, xxxxxx, xxx'x xxx xxx" : a finger on the glass --------------------------------------------
  {
    const man = new Track([
      k(6.5, "neutral", { at: [-1.02, 0], face: PI / 2 }), k(7.3, "m:windup", { ease: "flow", dur: 0.5 }),
      k(7.73, "m:pointMirror", { ease: "hit", dur: 0.2, rebound: 0.05 }),
    ], { idle: 0.5 });
    const twin = new Track([k(6.5, "stand", { at: [-1.02, 0], face: PI / 2 }), k(7.9, "tilt", { ease: "flow", dur: 0.6 })], { idle: 0.6 });
    S("dont-lie", 6.5, 8.22, (t, w_, post) => {
      voidLight(t);
      const hit = ring(t - 7.73, 0, 5) * (t >= 7.73 ? 1 : 0);
      C.mirrorOn(t, { edge: 1 + 7 * hit });
      C.looks(t, { twinGlow: 0.2 + 1.2 * hit });
      w.man.setPose(man.at(t)); w.twin.setPose(twin.at(t));
      w.glows[2].set([0, 1.52, 0.2], 0.9 + 1.5 * (1 - hit), [0.75, 0.9, 1], 0.9 * hit);
      w.glows[2].uniforms.uRay.value = 1.2;
      const u = span(t, 6.5, 8.22);
      const punch = 0.25 * hit;
      C.cam([0, 1.46, lerp(4.3, 3.7, ease.inOut(u)) - punch], [0, 1.44, 0], 30, { shake: 1.4 * hit });
      if (post) { post.vignette = 0.65; post.flash = [0.04 * hit, 0.06 * hit, 0.09 * hit]; }
    });
  }

  // ---- 8.22 "X xxx xxx xx xx xx xxxx" : one face, two halves ----------------------------------------------------
  {
    const face = new Track([k(8.2, "stand", { at: [0, 0], face: 0, mod: { head: [0.16, 0, 0] } }), k(9.9, "stand", { ease: "flow", dur: 1.5, mod: { head: [-0.02, 0, 0] } })], { idle: 0.25 });
    S("eyes", 8.22, 10.05, (t, w_, post) => {
      const flare = sspan(t, 9.78, 9.92);
      w.dome.set([0, 0, 0], [0.002, 0.002, 0.004]);
      w.light(w.key, { pos: [0, 4.5, 4.5], target: [0, 1.75, 0], color: [1, 1, 1], intensity: 0.9, angle: 0.4, penumbra: 0.9 });
      w.light(w.pointA, { pos: [-1.6, 2.1, 0.9], color: [1, 0.72, 0.42], intensity: 4.5 });
      w.light(w.pointB, { pos: [1.6, 2.1, 0.9], color: [0.42, 0.68, 1], intensity: 4.5 });
      w.scene.environmentIntensity = 0.5;
      C.mirrorOn(t, { edge: 0, frame: false, sheen: 0 });
      C.looks(t, { twinGlow: 0.5 + 0.5 * Math.sin(t * 5) + 1.5 * flare });
      w.twin.u.uMissing.value = lerp(0.14, 0.24, sspan(t, 8.9, 9.3));
      const e = 1 + 3.5 * flare;
      w.man.eyeMat.color.setRGB(2.4 * e, 1.15 * e, 0.22 * e); w.twin.eyeMat.color.setRGB(0.6 * e, 1.4 * e, 3.0 * e);
      w.man.setClip(CLIP_L); w.twin.setClip(CLIP_R);
      const p = face.at(t);
      w.man.setPose(p); w.twin.setPose(p);
      const u = span(t, 8.22, 10.05);
      C.cam([0, lerp(1.83, 1.81, u), lerp(1.55, 1.02, ease.inOut(u))], [0, 1.795, 0.05], 24, { focus: lerp(1.45, 0.92, ease.inOut(u)), aperture: 0.012 });
      w.floor.mesh.visible = false;
      if (post) { post.vignette = 0.75; post.streak = 0.05 + 0.25 * flare; post.bloom = 0.9 + 0.8 * flare; }
    });
  }

  // ---- 10.05 voice alone: the two of them tiny; title; then two kicks switch the gold hall on ---------------------
  {
    const walk = [k(10.0, "headDown", { at: [-1.25, 0], face: PI / 2 }), k(10.9, "stand", { ease: "flow", dur: 0.7, mod: { head: [0, -0.9, 0], spine: [0, -0.4, 0] } })];
    const man = new Track(walk, { idle: 0.5 });
    const twin = new Track([k(10.0, "headDown", { at: [-1.25, 0], face: PI / 2 }), k(12.3, "stand", { ease: "flow", dur: 1.6 })], { idle: 0.5 });
    const K1 = 11.18, K2 = 11.98;
    S("title", 10.05, bt(4), (t, w_, post) => {
      const k1 = t >= K1 ? 1 : 0, k2 = t >= K2 ? 1 : 0;
      const p1 = k1 * Math.exp(-(t - K1) * 3.2), p2 = k2 * Math.exp(-(t - K2) * 3.2);
      voidLight(t, { amt: 0.7 + 0.5 * k1, halo: 1 - k1 });
      C.mirrorOn(t, { edge: 1.6 + 5 * (p1 + p2) });
      C.looks(t);
      w.man.setPose(man.at(t)); w.twin.setPose(twin.at(t));
      C.hall.group.visible = k1 > 0;
      C.hall.set((0.35 + 1.0 * p1) * k1, (0.35 + 1.0 * p2) * k2);
      C.hall.half(k1 > 0, k2 > 0);
      w.scene.environment = k1 ? w.envs.gold : w.envs.studio;
      w.scene.environmentIntensity = k1 ? 0.25 + 0.1 * k2 : 0.4;
      w.light(w.rimA, { pos: [-4, 3, -5.5], target: [-1.25, 1, 0], color: [1, 0.66, 0.3], intensity: 1.6 * k1 });
      w.light(w.rimB, { pos: [4, 3, -5.5], target: [1.25, 1, 0], color: [1, 0.66, 0.3], intensity: 1.6 * k2 });
      const u = span(t, 10.05, bt(4));
      C.cam([0, lerp(1.9, 2.5, u), lerp(10.5, 14.5, ease.out2(u))], [0, lerp(1.5, 2.3, u), 0], 31, { shake: 1.6 * (p1 + p2) });
      if (post) { post.vignette = 0.7; post.flash = [0.12 * (p1 + p2), 0.08 * (p1 + p2), 0.03 * (p1 + p2)]; post.bloom = 1.0 + 0.8 * (p1 + p2); }
    }, (t, g, ov) => {
      // Title: the word and its reflection either side of the glass. It cuts out on the second kick.
      if (t >= K1) return;
      const a = sspan(t, 10.05, 10.25);
      const cut = 1;
      ov.font(210, 30);
      g.textBaseline = "middle";
      const y = 372, gap = 54 + 26 * (1 - ease.out3(span(t, 10.05, 11.1)));
      g.globalAlpha = a * cut;
      g.fillStyle = "#f4ead6";
      g.textAlign = "right"; g.fillText("MIRROR", 960 - gap + 30, y);
      g.save(); g.translate(960, 0); g.scale(-1, 1); g.fillStyle = "#bcd6ff"; g.globalAlpha = a * cut * 0.8;
      g.fillText("MIRROR", -gap + 30, y); g.restore();
      g.globalAlpha = 1;
    });
  }

  // =================================================================================================================
  // VERSE 1, opening: the gold hall. He dances at (VA.x, VA.z); a low lamp throws his shadow up the wall.
  const VA = { x: -5.8, z: -2.0, L: [-5.8, 0.25, 4.2] };
  const tally = buildTally(60, 9, 3, 0.72, 0.78); w.scene.add(tally.group); w.sets.tally = tally;
  const hallLight = (t, { wash = 1, key = 1, env = 0.22, L = VA.L } = {}) => {
    w.scene.environment = w.envs.gold; w.scene.environmentIntensity = env;
    C.hall.group.visible = true; C.hall.half(true, true); C.hall.set(wash * 0.22, wash * 0.22);
    w.dome.set([0.004, 0.003, 0.001], [0.02, 0.012, 0.004]);
    w.light(w.key, { pos: L, target: [VA.x, 2.6, -6], color: [1, 0.84, 0.58], intensity: 2.1 * key, angle: 0.72, penumbra: 0.45 });
    w.light(w.rimA, { pos: [-13, 4, -4], target: [VA.x, 1, VA.z], color: [1, 0.68, 0.32], intensity: 0.9 * key });
    w.light(w.rimB, { pos: [1, 4, -4.5], target: [VA.x, 1, VA.z], color: [1, 0.8, 0.55], intensity: 0.7 * key });
    w.floor.uniforms.uBase.value.setRGB(0.008, 0.005, 0.003); w.floor.uniforms.uReflect.value = 0.55;
    w.floor.uniforms.uFogColor.value.setRGB(0.012, 0.007, 0.002); w.scene.fog.color.setRGB(0.012, 0.007, 0.002);
    w.man.setShadow(false);
    C.dust(t, [VA.x, 2.6, -1.5], [7, 2.6, 4.5], [1.5, 1.0, 0.4], 0.011);
  };
  const flip = (n) => (n.startsWith("m:") ? n.slice(2) : "m:" + n);

  // ---- 12.8 "Xxxxxxx xxxx xx xxxxxx xx x xxxx xxxx xx xxxx" : the shadow is a partner, and it leads ---------------
  {
    const t0 = bt(4);
    const LD = [-6.7, 0.2, 1.9];                 // lamp for this shot: close and low, so the shadow towers
    const seq = [[-0.6, "neutral"], [0, "stepL"], [0.5, "m:stepL"], [1, "slashL", "hit"], [1.5, "m:lungeL"], [2, "spinPrep"], [2.3, "spinTight", "lin", -PI], [2.6, "land", "lin", -2 * PI], [3, "bboy", "hit"], [3.6, "bboy"]];
    const mk = (f, lead) => new Track(seq.map(([b, n, e, face], i) => k(t0 + b * BEAT - lead, f(n), { ease: e || "groove", ...(i === 0 ? { at: [VA.x, VA.z], face: 0 } : {}), ...(face !== undefined ? { face: f === flip ? -face : face, dur: 0.2 } : {}) })), { bounce: 0.06, nod: 0.12, sway: 0.05 });
    const man = mk((n) => n, 0), shadow = mk(flip, 0.16);
    S("shadow-dance", bt(4), bt(4, 3), (t, w_, post) => {
      hallLight(t, { wash: 0.9 + 0.5 * pulse("snare", t, 0.25), L: LD });
      C.looks(t);
      w.man.setPose(man.at(t));
      C.shadow.root.visible = true; C.shadow.setPose(shadow.at(t));
      const u = span(t, bt(4), bt(4, 3));
      C.cam([lerp(-3.9, -4.9, u), lerp(0.7, 0.88, u), lerp(2.7, 2.3, u)], [lerp(-5.35, -5.5, u), 1.55, -3.5], 42, { shake: 0.2 });
      if (post) { post.vignette = 0.5; post.bloom = 0.8; }
    });
  }

  // ---- 15.2 "Xxxxx xxxxx xx xx xxxxxxx xxxx xxx xxxxxxx X xxxx" : tallies cut into the wall on every hat -----------
  {
    const t0 = bt(4, 3);
    const hats = hitsBetween("hat", 15.3, 18.3).map((h) => h[0]);
    const times = [];
    hats.forEach((h) => { times.push(h, h + 0.066, h + 0.133); });
    const keys = [k(t0 - 0.3, "count", { at: [VA.x, VA.z], face: PI })];
    for (let i = 0; i < 8; i++) keys.push(k(t0 + 0.4 + i * 0.4, i % 2 ? "count" : "countLow", { ease: "hit", dur: 0.16 }));
    const man = new Track(keys, { bounce: 0.03 });
    S("tally", bt(4, 3), bt(5, 3), (t, w_, post) => {
      hallLight(t, { wash: 0.75 });
      C.looks(t);
      const p = man.at(t);
      w.man.setPose(p);
      C.shadow.root.visible = true; C.shadow.setPose(p);
      tally.group.visible = true;
      tally.update(t, [-5.02, 4.35, -5.93], times, 0.75 + 0.5 * pulse("hat", t, 0.08, 0.3));
      const u = span(t, bt(4, 3), bt(5, 3));
      C.cam([lerp(-3.5, -4.9, u), lerp(1.3, 1.55, u), lerp(4.6, 3.3, u)], [lerp(-4.9, -4.6, u), lerp(2.4, 2.75, u), -6], 34, { focus: 9, aperture: 0.02, shake: 0.15 });
      if (post) { post.vignette = 0.5; post.bloom = 0.9; }
    });
  }

  // ---- 18.4 "Xxxx xxxx, xxx, xxx'x xxxx xxxx xxxx xxx xxxxxxxx" : a memory played in shadows --------------------
  {
    const t0 = bt(5, 3);
    const man = new Track([k(t0, "stand", { at: [VA.x - 1.25, VA.z + 1.2], face: PI - 0.5, mod: { head: [-0.15, -0.3, 0] } }),
      k(20.9, "headDown", { ease: "flow", dur: 0.9, mod: { head: [0.3, -0.3, 0], rArm: [-0.3, -0.8, 0.5, 0.75, 0.45, 0.45] } })], { idle: 0.6 });
    const boy = new Track([k(t0, "count", { at: [VA.x, VA.z], face: PI }), k(19.0, "stand", { face: PI / 2, ease: "flow", dur: 0.5 }), k(19.7, "boyLook", { ease: "flow" }),
      k(20.6, "boyHold", { ease: "flow", dur: 0.4 })], { idle: 0.4 });
    const mom = new Track([k(t0, "stand", { at: [-3.2, 0.0], face: -PI / 2 }), k(19.25, "stand", { at: [-5.18, 0.0], ease: "flow", dur: 0.8, slide: true }),
      k(19.85, "motherBend", { ease: "flow", dur: 0.5 }), k(20.5, "motherWarn", { ease: "flow", dur: 0.5 }),
      k(21.0, "motherWarn", { mod: { head: [0.3, 0.25, 0] }, ease: "flow", dur: 0.25 }), k(21.4, "motherWarn", { mod: { head: [0.3, -0.25, 0] }, ease: "flow", dur: 0.25 })], { idle: 0.3 });
    S("mama", bt(5, 3), bt(6, 3), (t, w_, post) => {
      hallLight(t, { wash: 0.55 });
      C.looks(t);
      w.man.setPose(man.at(t));
      const pb = boy.at(t); pb.scale = lerp(1, 0.6, sspan(t, 18.5, 19.2));
      C.shadow.root.visible = true; C.shadow.setPose(pb);
      C.mother.root.visible = true; C.mother.setPose(mom.at(t));
      const soul = sspan(t, 20.5, 20.75);
      w.glows[3].set([-5.78, 1.34, -5.9], 0.8 + 0.2 * Math.sin(t * 9), [1, 0.93, 0.75], 2.0 * soul);
      const u = span(t, bt(5, 3), bt(6, 3));
      C.cam([lerp(-3.9, -4.7, u), 1.25, lerp(6.4, 5.5, u)], [-5.0, lerp(2.2, 2.35, u), -6], 37, { focus: 10, aperture: 0.02, shake: 0.12 });
      if (post) { post.vignette = 0.55; post.bloom = 0.9; }
    });
  }

  // ---- 21.6 "Xxx xxx xxxxxxx xxxxxx xxx xxxx x xxxxxxx xxxx" : applause, then only eyes ---------------------------
  {
    const t0 = bt(6, 3);
    const cx = VA.x, cz = VA.z;
    const spots = [];
    for (let i = 0; i < 11; i++) {
      const row = i < 5 ? 0 : 1, n = row ? 6 : 5, j = row ? i - 5 : i;
      const a = (j - (n - 1) / 2) * (row ? 0.3 : 0.36) + (row ? 0 : 0.04), d = row ? 6.4 : 4.3;
      spots.push({ x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, yaw: Math.atan2(-Math.sin(a), -Math.cos(a)), ph: ((i * 0.618) % 1) * 0.16 });
    }
    const claps = [];
    for (let i = 0; i < 30; i++) claps.push(k(21.2 + i * 0.1, i % 2 ? "clapHigh" : "clapOpen", { ease: "hit", dur: 0.09, rebound: 0 }));
    const clap = new Track(claps, { idle: 0, bounce: 0.03 });
    const lower = new Track([k(22.3, "clapOpen"), k(23.3, "stand", { ease: "flow", dur: 0.9 })], { idle: 0.3 });
    const man = new Track([k(t0 - 0.2, "openArms", { at: [cx, cz], face: 0 }), k(22.7, "stand", { ease: "flow", dur: 0.5 }), k(23.9, "headDown", { ease: "flow", dur: 0.9 })], { idle: 0.5 });
    const FREEZE = 22.38;
    S("silence", bt(6, 3), 24.9, (t, w_, post) => {
      const dark = sspan(t, FREEZE, FREEZE + 0.5);
      w.scene.environment = dark > 0.5 ? w.envs.cold : w.envs.gold; w.scene.environmentIntensity = lerp(0.9, 0.3, dark);
      w.dome.set([0, 0, 0], [0.006 * (1 - dark), 0.004 * (1 - dark), 0.002 * (1 - dark) + 0.004 * dark]);
      w.light(w.key, { pos: [cx, 6, -5.5], target: [cx, 1, 3], color: [1, 0.78, 0.45], intensity: 4.5 * (1 - dark), angle: 0.8, penumbra: 0.7 });
      w.light(w.pointA, { pos: [cx - 6, 3, cz + 9], color: lerp3([1, 0.7, 0.35], [0.45, 0.6, 1], dark), intensity: lerp(60, 34, dark) });
      w.light(w.pointB, { pos: [cx + 6, 3, cz + 9], color: lerp3([1, 0.7, 0.35], [0.45, 0.6, 1], dark), intensity: lerp(60, 34, dark) });
      w.light(w.rimA, { pos: [cx, 9, cz - 0.4], target: [cx, 0, cz], color: [0.95, 0.97, 1], intensity: 0.5 + 1.3 * dark });
      w.beams[0].set([cx, 11, cz - 0.2], [cx, 0, cz], [0.8, 0.86, 1], 0.1 * dark);
      w.floor.setPool(0, cx, cz, 1.3, 0.035 * dark, [0.8, 0.86, 1]);
      w.floor.uniforms.uBase.value.setRGB(0.01, 0.007, 0.004);
      C.looks(t);
      w.man.setShadow(false);
      w.man.setPose(man.at(t));
      C.they.forEach((r, i) => {
        const s = spots[i];
        r.root.visible = true;
        const p = t < FREEZE + 0.25 ? clap.at(Math.min(t, FREEZE + s.ph * 0.3) + s.ph) : lower.at(t - s.ph);
        p.root = [s.x, 0, s.z]; p.yaw = s.yaw;
        r.setPose(p); r.setShadow(false);
      });
      const out = sspan(t, 24.4, 24.88);
      const e = 0.3 + 2.4 * dark;
      C.theyEye.color.setRGB(1.0 * e * (1 - out), 1.05 * e * (1 - out), 1.25 * e * (1 - out));
      C.eyes.group.visible = true;
      C.eyes.update(t, cx, cz, sspan(t, FREEZE + 0.1, 23.7), out, [1.7, 1.8, 2.2]);
      const u = span(t, bt(6, 3), 24.9);
      // Over his shoulder, pushing slowly toward the crowd.
      C.cam([cx + lerp(0.9, 0.55, u), lerp(2.05, 1.85, u), lerp(-5.6, -3.7, ease.inOut(u))], [cx - 0.1, lerp(1.3, 1.45, u), 3], 38, { shake: 0.12 });
      if (post) { post.vignette = 0.6; post.bloom = 1.0; post.streak = 0.03; }
    });
  }
}
