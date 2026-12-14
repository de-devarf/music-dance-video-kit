import io
R = 'C:/Users/User/Documents/Music Video Runs/D/project/'

def rd(p): return io.open(R + p, encoding='utf8').read()
def wr(p, s): io.open(R + p, 'w', encoding='utf8', newline='\n').write(s)
def rep(s, a, b, count=1):
    if a not in s: raise SystemExit('pattern not found: ' + a[:80])
    return s.replace(a, b, count)
def cut(s, a, b, new):
    i = s.index(a); j = s.index(b, i)
    return s[:i] + new + s[j:]

s = rd('src/js/act2.js')
s = rep(s, "import { buildPiece, toppleAngle, buildCage, buildHearts, buildCredits, buildLines, buildRing, Debris } from \"./sets.js\";",
        "import { buildPiece, toppleAngle, buildCage, buildStone, buildHearts, buildCredits, buildLines, buildRing, Debris } from \"./sets.js\";")
s = rep(s, "  const cage = add(\"cage\", buildCage(16, 1.7, 4.3));", "  const cage = add(\"cage\", buildCage(26, 1.6, 3.3));\n  const stone = add(\"stone\", buildStone());")

# ---------------- kings: two shots
s = cut(s, "  // ---- 24.9 \"X xxxx xxxxx xxxx xxxxx\"", "  // ---- 28.8 \"Xxxx xxxxxx xxxxx xxxxxx", '''  // ---- 24.9 "X xxxx xxxxx xxxx xxxxx" : a wide, then one falling straight at the lens ----------------------------
  const FALLS = [
    { i: 0, x: -9.5, z: -8.0, dir: 0.12, hit: 25.59 },
    { i: 1, x: 14.0, z: -17.0, dir: PI - 0.25, hit: 26.98 },
    { i: 2, x: 3.0, z: -13.5, dir: PI / 2, hit: 27.59 },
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
    for (let i = 0; i < 9; i++) { const tt = KCUT - 0.1 + i * 0.105; keys.push(k(tt, cyc[i % 4], { at: [3.0 + 0.05 * i, -3.6 + 0.78 * i], face: 0.08, ease: "flow", dur: 0.105, mod: { root: [0, i % 2 ? 0 : 0.07, 0] } })); }
    keys.push(k(28.2, "stumble", { at: [3.5, 3.4], face: 0.3, ease: "groove", dur: 0.32 }));
    keys.push(k(28.6, "m:shield", { at: [3.6, 3.9], face: PI - 0.6, ease: "hit", dur: 0.3 }));
    const run = new Track(keys, { idle: 0, lag: 0.4 });
    S("kings-run", KCUT, bt(9), (t, w_, post) => {
      const L = kingsLook(t, post);
      w.light(w.pointA, { pos: [5.2, 2.2, 6.5], color: [1, 0.75, 0.5], intensity: 16 });
      w.man.setPose(run.at(t));
      const u = span(t, KCUT, bt(9));
      C.cam([lerp(5.4, 5.0, u), lerp(0.32, 0.4, u), lerp(8.6, 9.4, u)], [lerp(3.0, 3.3, u), lerp(3.4, 2.4, u), -4], 50, { shake: 0.4 + 4 * L.hit });
    });
  }

''')

# ---------------- pray: crane down from above to his side
s = cut(s, "      const u = span(t, bt(10), bt(11));\n      C.cam([0.01, lerp(8.5, 13.5, ease.inOut(u)), 0.5], [0, 0, 0], 40, { roll: lerp(-0.25, 0.35, u) });",
        "      if (post) { post.vignette = 0.7; post.tintLo = [0.95, 0.97, 1.05]; }",
'''      const u = ease.inOut(span(t, bt(10), bt(11) - 0.2));
      // Crane: from straight above the fallen kings down to his shoulder.
      const ang = lerp(-0.5, 0.75, u), rad = lerp(0.6, 4.6, u * u), hgt = lerp(12.5, 1.15, u ** 1.4);
      C.cam([Math.sin(ang) * rad, hgt, Math.cos(ang) * rad], [0, lerp(0, 0.8, u), 0], lerp(42, 34, u), { roll: lerp(-0.3, 0, u), shake: 0.1 });
      w.beams[0].set([0, 13, 0], [0, 0, 0], [1, 0.93, 0.8], 0.14 * u);
''')
s = rep(s, "    const LIE = [0, 1, 2, 3, 4].map((i) => { const dir = 0.35 + i * (TAU / 5); const D = 2.2 + 0.93 * KH + kings[i].baseR; return { i, dir, x: -Math.cos(dir) * D, z: -Math.sin(dir) * D }; });",
        "    const LIE = [0, 1, 2, 3, 4].map((i) => { const dir = 0.35 + i * (TAU / 5); const D = 2.6 + 0.93 * KH + kings[i].baseR; return { i, dir, x: -Math.cos(dir) * D, z: -Math.sin(dir) * D }; });")
s = rep(s, "LIE.forEach((f) => { const p = kings[f.i]; p.root.visible = true; p.place(f.x, f.z, f.dir, PI / 2, f.i); p.u.uCrack.value = 1; p.u.uFine.value = 1; });",
        "LIE.forEach((f) => { const p = kings[f.i]; p.root.visible = true; p.place(f.x, f.z, f.dir, PI / 2, f.i); p.u.uCrack.value = 1; p.u.uFine.value = 1; p.u.uPartial.value = 0.2; p.u.uOrigin.value.set(0, KH * 0.9, 0); });")

# ---------------- cage
s = cut(s, "  // ---- 35.2 \"Xx xxx xxx xxxxxxx xxxx xxx xxxx xxx xx xxxxx\"", "  // ---- 38.4 \"X'x xxxxxx xxxx x xxxxx", '''  // ---- 35.2 "Xx xxx xxx xxxxxxx xxxx xxx xxxx xxx xx xxxxx" ------------------------------------------------------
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

''')

# ---------------- movie: he really walks toward us; the credits sit in frame and visibly jam
s = rep(s, "    const a = 0.22 * span(t, 38.4, 39.75);\n    if (t < 39.75) return a;\n    const jam = 0.22 + 0.006 * Math.sin((t - 39.75) * 45) * (1 - sspan(t, 40.1, 40.2));\n    return jam - 0.2 * ease.inOut(span(t, 40.16, 40.95)) + 0.03 * span(t, 41.0, 44);",
        "    const a = 0.3 * span(t, 38.4, 39.75);\n    if (t < 39.75) return a;\n    // The roll catches, shudders in steps, and slides all the way back.\n    const jam = 0.3 + 0.012 * (Math.floor((t - 39.75) * 12) % 2) * (1 - sspan(t, 40.1, 40.16));\n    return jam - 0.28 * ease.inOut(span(t, 40.16, 40.9)) + 0.025 * span(t, 41.0, 44);")
s = rep(s, "    creditsL.group.position.set(-3.6, 3.2, -3.5); creditsR.group.position.set(4.2, 3.2, -3.5);\n    creditsL.set(s, 0.42); creditsR.set(s + 0.37, 0.42);",
        "    creditsL.group.position.set(-2.2, 3.3, -3.5); creditsR.group.position.set(4.0, 3.3, -3.5);\n    creditsL.set(s, 0.42); creditsR.set(s + 0.19, 0.42);")
s = rep(s, "    for (let i = 0; i < 3; i++) { const z = -9 + ((t * 2.2 + i * 4) % 12); w.floor.setPool(i, 0, z, 1.5, 0.02, [0.8, 0.85, 1]); }",
        "    for (let i = 0; i < 3; i++) w.floor.setPool(i, 0, -6 + i * 3.4, 1.5, 0.02, [0.8, 0.85, 1]);")
s = rep(s, "    const man = new Track(walkKeys(bt(12), 5, 0, 0, 0), { idle: 0.3 });\n    S(\"movie\", bt(12), bt(13), (t, w_, post) => {\n      movieLook(t, post, sspan(t, bt(12), bt(12) + 0.25));\n      setCredits(t);\n      C.looks(t);\n      w.man.setPose(man.at(t));",
        "    const man = new Track(walkKeys(bt(12), 5, 0, 0, 0), { idle: 0.3 });\n    S(\"movie\", bt(12), bt(13), (t, w_, post) => {\n      movieLook(t, post, sspan(t, bt(12), bt(12) + 0.25));\n      setCredits(t);\n      C.looks(t);\n      const p = man.at(t); p.root[2] = WALK(t);\n      w.man.setPose(p);")
s = rep(s, "  const walkKeys = (t0, n, x, z, face) => {", "  const WALK = (t) => -3.0 + 0.8 * (t - bt(12));      // he covers ground, toward the lens\n  const walkKeys = (t0, n, x, z, face) => {")
s = rep(s, "    const man = new Track([\n      ...walkKeys(bt(13), 1, 0, 0, 0),\n      k(42.9, \"m:reachGlass\", { at: [1.75, 0.2], face: 0.2, ease: \"groove\", dur: 0.42 }),\n      k(43.3, \"stumble\", { at: [2.2, 0.1], ease: \"hit\", dur: 0.25 }),\n      k(43.9, \"m:reachGlass\", { at: [2.6, 0.2], face: 0.3, ease: \"groove\", dur: 0.4 }),\n    ], { idle: 0.3 });",
        "    const Z1 = WALK(bt(13) + 0.8);\n    const man = new Track([\n      ...walkKeys(bt(13), 1, 0, 0, 0),\n      k(42.95, \"m:reachGlass\", { at: [2.0, 0.2], face: 0.15, ease: \"flow\", dur: 0.5 }),\n      k(43.34, \"stumble\", { at: [2.3, 0.1], ease: \"hit\", dur: 0.2 }),\n      k(43.9, \"m:reachGlass\", { at: [3.2, 0.2], face: 0.3, ease: \"flow\", dur: 0.45 }),\n    ], { idle: 0.3 });")
s = rep(s, "      movieLook(t, post, 1);\n      setCredits(t);\n      C.looks(t);\n      w.man.setPose(man.at(t));\n      const c = t < CROP1.t ? camA : t < CROP2.t ? camB : camC;",
        "      movieLook(t, post, 1);\n      setCredits(t);\n      C.looks(t);\n      const p = man.at(t); p.root[2] += t < bt(13) + 0.8 ? WALK(t) : Z1;\n      w.man.setPose(p);\n      const c = t < CROP1.t ? camA : t < CROP2.t ? camB : camC;")

# ---------------- truth: nobody directly behind his head; no horizon band
s = rep(s, "const a = (i / N) * TAU + 0.35; ringPos.push(", "const a = (i / N) * TAU; ringPos.push(")
s = rep(s, "      w.dome.set([0, 0, 0], [0.006 + 0.03 * hate + 0.03 * love, 0.004 + 0.004 * love, 0.008 + 0.02 * love]);",
        "      { const c = [0.006 + 0.02 * hate + 0.018 * love, 0.004 + 0.003 * love, 0.008 + 0.012 * love]; w.dome.set(c, c);\n        w.floor.uniforms.uFogColor.value.setRGB(c[0], c[1], c[2]); w.floor.uniforms.uFogDensity.value = 0.05; }")

# ---------------- scar: frame the whole head and chest
s = rep(s, "      C.cam([Math.sin(a) * 1.25, lerp(1.5, 1.6, u), Math.cos(a) * 1.25], [0.02, lerp(1.4, 1.52, u), 0.06], 32, { focus: 1.12, aperture: 0.012, shake: 1.2 * (decay(t, 47.59, 8) + decay(t, 47.98, 8)) });",
        "      C.cam([Math.sin(a) * 1.75, lerp(1.5, 1.62, u), Math.cos(a) * 1.75], [0.02, lerp(1.5, 1.56, u), 0.04], 31, { focus: 1.62, aperture: 0.012, shake: 1.2 * (decay(t, 47.59, 8) + decay(t, 47.98, 8)) });")
wr('src/js/act2.js', s)

# a pose for gripping the bars
s = rd('src/js/poses.js')
s = rep(s, "\nexport const POSES = P;", '''
def("grip", { hip: [0, -0.06, -0.08], spine: [0.16, 0, 0], head: [-0.1, 0, 0], lFoot: [0.22, 0, 0.08, 0.3, 0], rFoot: [-0.22, 0, -0.12, -0.35, 0],
  lArm: [0.42, -0.2, 0.88, -0.1, 0.5, 0.86], rArm: [-0.42, -0.2, 0.88, 0.1, 0.5, 0.86], lGrip: 1, rGrip: 1, lPalm: [0, 0, 1], rPalm: [0, 0, 1] });

export const POSES = P;''')
wr('src/js/poses.js', s)

# gold leaf a little calmer
s = rd('src/js/sets.js')
s = rep(s, "vec2 lp = vWall.xy / 0.16;", "vec2 lp = vWall.xy / 0.13;")
s = rep(s, "diffuseColor.rgb *= (0.8 + 0.4 * h) * mix(0.78, 1.0, seam);", "diffuseColor.rgb *= (0.86 + 0.28 * h) * mix(0.84, 1.0, seam);")
wr('src/js/sets.js', s)
print('ok')
