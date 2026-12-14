import io
R = 'C:/Users/User/Documents/Music Video Runs/D/project/'

def rd(p): return io.open(R + p, encoding='utf8').read()
def wr(p, s): io.open(R + p, 'w', encoding='utf8', newline='\n').write(s)
def rep(s, a, b, count=1):
    if a not in s: raise SystemExit('pattern not found: ' + a[:80])
    return s.replace(a, b, count)

s = rd('src/js/act1.js')

# opening: light on the floor under both figures so the reflection stands on something
s = rep(s, "      C.looks(t);\n      const p = man.at(t);\n      w.man.setPose(p); w.twin.setPose(p);\n      const u = ease.out2(span(t, 0, 1.6));",
"""      C.looks(t);
      w.floor.setPool(0, -1.25, 0, 1.5, 0.04 * fade, [1, 0.75, 0.45]); w.floor.setPool(1, 1.25, 0, 1.5, 0.05 * fade, [0.5, 0.75, 1]);
      const p = man.at(t);
      w.man.setPose(p); w.twin.setPose(p);
      const u = ease.out2(span(t, 0, 1.6));""")

# running: the streaks pass behind him, never across him
s = rep(s, "segs.push([x, -1.6 + 3.4 * ((i * 0.754) % 1), x1, -1.6 + 3.4 * ((i * 0.754) % 1), 0.012, 0.012, 0.08 + 2.3 * h]);",
        "const z = -2.6 + 2.0 * ((i * 0.754) % 1);\n        segs.push([x, z, x1, z, 0.012, 0.012, 0.08 + 2.3 * h]);")

a = s.index("  // =================================================================================================================\n  // VERSE 1, opening")
s = s[:a] + '''  // =================================================================================================================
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
      C.cam([lerp(-3.4, -4.6, u), lerp(0.7, 0.9, u), lerp(3.6, 3.1, u)], [lerp(-5.2, -5.4, u), 1.75, -3.5], 40, { shake: 0.2 });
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
'''
wr('src/js/act1.js', s)

# softer silhouettes for the memory
s = rd('src/js/poses.js')
a = s.index('def("motherWarn"')
b = s.index('def("boyLook"')
s = s[:a] + '''def("motherWarn", { hip: [0, -0.04, -0.03], hipRot: [0.1, 0, 0], spine: [0.24, 0, 0], head: [0.3, 0, 0], lFoot: [0.12, 0, 0, 0.2, 0], rFoot: [-0.12, 0, 0, -0.2, 0],
  lArm: [0.2, -0.5, 0.84, 0.0, -0.25, 0.97], rArm: [-0.3, -0.75, 0.55, 0.55, 0.55, 0.6], lGrip: 0.1, rGrip: 0.1, lPalm: [0, -1, 0] });
''' + s[b:]
a = s.index('def("boyHold"')
b = s.index('def("count"')
s = s[:a] + '''def("boyHold", { hip: [0, 0, 0], spine: [0.05, 0, 0], head: [0.3, 0, 0], lFoot: [0.12, 0, 0, 0.2, 0], rFoot: [-0.12, 0, 0, -0.2, 0],
  lArm: [0.35, -0.82, 0.42, -0.7, 0.4, 0.55], rArm: [-0.35, -0.82, 0.42, 0.7, 0.4, 0.55], lGrip: 0.2, rGrip: 0.2 });
''' + s[b:]
wr('src/js/poses.js', s)
print('ok')
