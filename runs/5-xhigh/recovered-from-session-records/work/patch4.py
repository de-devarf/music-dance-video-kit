import io
R = 'C:/Users/User/Documents/Music Video Runs/D/project/'

def rd(p): return io.open(R + p, encoding='utf8').read()
def wr(p, s): io.open(R + p, 'w', encoding='utf8', newline='\n').write(s)
def rep(s, a, b, count=1):
    if a not in s: raise SystemExit('pattern not found: ' + a[:80])
    return s.replace(a, b, count)

s = rd('src/js/act3.js')

# the centre up-light is dimmed so it does not outshine the dancers
s = rep(s, "const ws = (0.05 + 0.3 * pg + 0.16 * kp) * level; C.hall.set(ws, ws);", "const ws = (0.05 + 0.3 * pg + 0.16 * kp) * level; C.hall.set(ws, ws, null, 0.3);")
# more groove in the body
s = rep(s, "], { bounce: 0.06, nod: 0.12, idle: 0.4, sway: 0.05 });", "], { bounce: 0.07, nod: 0.13, idle: 0.4, sway: 0.07 });")
s = rep(s, 'D(17, 0, "tall", { ease: "hit", dur: 0.18, bounce: 0.06, nod: 0.12 }),', 'D(17, 0, "tall", { ease: "hit", dur: 0.18, bounce: 0.07, nod: 0.13 }),')
# the last bar: a real wind-up before the palms meet, and an open final pose
s = rep(s, '    D(24, 1.75, "neutral", { dur: 0.4, mod: { head: [0, 0.7, 0] } }),', '    D(24, 1.75, "bboy", { dur: 0.36, ease: "hit", mod: { head: [0.05, 0.75, 0] } }),')
s = rep(s, '    D(24, 2.5, "tall", { mod: { spine: [-0.16, 0, 0], head: [-0.06, 0, 0], lArm: [0.6, -0.78, -0.15, 0.55, -0.8, 0.2], rArm: [-0.6, -0.78, -0.15, -0.55, -0.8, 0.2] }, ease: "hit", dur: 0.16 }),',
        '    D(24, 2.5, "openArms", { mod: { spine: [-0.14, 0, 0], head: [-0.1, 0, 0], lFoot: [0.26, 0, 0, 0.4, 0], rFoot: [-0.26, 0, 0, -0.4, 0] }, ease: "hit", dur: 0.16 }),')

a = s.index("  // ---- Hook 1 of 2: the duet")
s = s[:a] + '''  // ---- Hook 1 of 2: the duet. Cameras: on the glass plane (the split frame), or on his side looking past him
  // into the mirror (then the twin shows only through the pane).
  const duet = (name, a, b, camFn, opts = {}) => S(name, a, b, (t, w_, post) => {
    const L = hookLight(t, opts);
    C.mirrorOn(t, { edge: 0.5 + 1.0 * L.kp, stencil: !!opts.stencil, sheen: opts.stencil ? 0.5 : 0 });
    kLook(t); poseAll(t);
    w.floor.setPool(0, X0, 0, 1.5, 0.02 + 0.03 * L.kp, [1, 0.8, 0.5]); w.floor.setPool(1, -X0, 0, 1.5, 0.02 + 0.03 * L.kp, [1, 0.8, 0.5]);
    camFn(t, span(t, a, b), L);
    hookPost(post, L, opts.flashAt ? 0.14 * decay(t, opts.flashAt, 5) : 0);
  });
  const sh = (L, m = 0.5) => 0.15 + m * L.kp;
  // Bar 17
  duet("h2-wall", bt(17), bt(17, 2), (t, u, L) => C.cam([0, lerp(0.7, 0.95, u), lerp(5.5, 4.7, u) - 0.12 * L.kp], [0, lerp(1.3, 1.22, u), 0], 36, { shake: sh(L) }), { flashAt: bt(17) });
  duet("h2-tell", bt(17, 2), bt(18), (t, u, L) => C.cam([lerp(-2.5, -3.3, u), lerp(1.25, 1.4, u), lerp(3.5, 2.5, u)], [-0.45, 1.22, 0], 37, { shake: sh(L, 0.4) }), { stencil: true });
  // Bar 18
  duet("h2-run", bt(18), bt(18, 2), (t, u, L) => C.cam([lerp(-4.7, -4.2, u), 0.85, lerp(1.7, 1.0, u)], [0, 1.08, 0.1], 34, { shake: sh(L, 0.4) }), { stencil: true });
  duet("h2-feet", bt(18, 2), bt(18, 3), (t, u, L) => C.cam([0, 0.13, lerp(2.9, 2.6, u)], [0, 0.42, 0], 36, { shake: sh(L, 0.3) }));
  duet("h2-tall", bt(18, 3), bt(19), (t, u, L) => C.cam([0, lerp(0.38, 0.28, u), lerp(4.9, 4.3, u)], [0, lerp(1.45, 1.7, u), 0], 42, { shake: sh(L) }));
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
    C.mirrorOn(t, { edge: 0.5 + 1.0 * L.kp, sheen: 0 });
    setLine(0);
    mirrorMarks(t, 0.5 + 1.0 * L.kp);
    kLook(t); poseAll(t, { crewOn: true, canon: opts.canon ?? 0.06 });
    for (let i = 0; i < 4; i++) w.floor.setPool(i, (i < 2 ? X0 : 3.45) * (i % 2 ? -1 : 1), 0, 1.6, 0.02 + 0.03 * L.kp, [1, 0.8, 0.5]);
    camFn(t, span(t, a, b), L);
    hookPost(post, L, opts.flashAt ? 0.18 * decay(t, opts.flashAt, 5) : 0);
  });
  // Bar 21: the reveal, then a track along the line with the mirror edges passing the lens
  crewShot("h3-line", bt(21), bt(21, 2), (t, u, L) => C.cam([0, lerp(1.1, 0.9, ease.out3(u)), lerp(5.2, 9.2, ease.out3(u)) - 0.15 * L.kp], [0, lerp(1.2, 1.35, u), 0], 40, { shake: sh(L) }), { flashAt: bt(21) });
  crewShot("h3-track", bt(21, 2), bt(22), (t, u, L) => { const x = lerp(-6.2, 3.6, u); C.cam([x, 1.0, 4.3], [x + 0.5, 1.15, 0], 38, { shake: sh(L, 0.3) }); });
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
'''
wr('src/js/act3.js', s)
print('ok')
