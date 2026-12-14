// S12  bars 12-13 (38.4-44.8)  THE MOVIE / THE CROP
//
// Bar 12 "X'x xxxxxx xxxx x xxxxx, xxx xxx xxxxxxx xxxxx xxxx"
//   38.4 kick   the letterbox slams in; the two card blocks restack as two film strips in the foreground (the left
//               one runs down, the right one up, a quarter card per sixteenth); the Jack in a spotlight: viewfinder
//               hands, flip, star.
//   39.2-39.8   the leap; cold swap; the film hangs mid-step.
//   39.8 kick   "credits": he lands, forearms rolling ("roll it"); the credit roll steps up out of the mirror line.
//   40.4 kick   "never roll": it jams. Roll and strips judder and get nowhere; his forearms stall.
//   40.8 snare  the credits drop back into the floor, he shrugs; the cards peel off the strips back to the wall.
//   41.2 kick   the strips are gone, the letterbox opens, the camera moves in.
// Bar 13 "Xxxx xxx' xxxx xxx xxx xxx xxxxx xx xxx xxxx xxxx xxxxxxx"
//   41.6 kick   four red crop brackets and a thirds grid snap around him (arms out: palms on the frame); black
//               mattes push in from the four edges, and press in again ON 42.0 and 42.2 to his head and chest.
//   42.4-43.0   the gap: in the window the cold twin hangs.
//   43.0 kick   he lands, framing himself. 43.4 / 43.6 "lose control": the strings wrench him left, then right; he
//               breaks OUT of the crop (drawn over the mattes), the window tilts 9 degrees.
//   44.0 snare  the mattes shut to a slit across his eye.   44.4 kick: the mattes are ripped off all four edges.
import * as THREE from "three";
import { kick, gap } from "../core/time.js";
import { ease, span, lerp, clamp, fbm1, hash, decay, ring, noise1, smoothstep } from "../core/util.js";
import { leap, leapPose, featherLag } from "../core/choreo.js";
import { twinLag, cracks, gild, stringOn } from "../core/story.js";
import { Strings } from "../core/set.js";
import { Layer, PAL, solidMaterial, solidMesh, paperMaterial, paperMesh, ONLY_WARM, ONLY_TWIN, ONLY_UPRIGHT } from "../core/paper.js";
import {
  T0, B13, T1, JAM, SLACK, OUT, filmRun, judder, creditRise, cropRect, R1, R3, poseAt, eyePoint, jointPoint, DANCE, snapStep, slam,
  ripTravel, paintCredits, paintStripEdge, paintCursor, CREDITS, CREDIT_PITCH,
} from "./s12_movie_parts.js";

const TAN = Math.tan((34 * Math.PI) / 360);        // half the vertical field of view (fov 34)

// ---- the film strips: in the foreground, 5 units from the camera, so that the letterbox hides where they pass the floor
const STRIP = { x: 1.93, z: 4.9, s: 0.55, pitch: 0.9, ry: 0.09, y0: 0.3, w: 0.94, j0: 4 };
const CW = 1.0 * STRIP.s, CH = 1.4 * STRIP.s;
// cards that pass through the picture, in strip order (the rest of each block is stacked above, out of frame)
const LEAD = { "-1": ["QS", "KS", "KH", "QH", "QE", "AS", "6S"], "1": ["AD", "KE", "QC", "QD", "KD", "KC", "10E"] };
const stripY = (side, j, S) => STRIP.y0 + (side < 0 ? j - S : j - 3 + S) * STRIP.pitch;

// ---- cuts and marks of bar 13
const BREAK = B13 + 1.8, BREAK2 = B13 + 2.0, BREAK3 = B13 + 2.2, SLIT = B13 + 2.4, RIP = B13 + 2.8;    // 43.4 43.6 43.8 44.0 44.4
const STR = ["wrL", "wrR", "crown", "chest"];
const PLANE = new THREE.PlaneGeometry(1, 1);
const BIG = 60;

export default {
  id: "s12_movie", t0: T0, t1: T1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());

    // strings: one set per look (the twin dances a sixteenth late, so its strings are its own), and one drawn
    // over the mattes while he is out of the crop
    const mkStrings = (layer) => { const s = new Strings(stage, 4, { radius: 0.006 }); s.items.forEach((m) => m.layers.set(layer)); root.add(s.group); return s; };
    this.strWarm = mkStrings(ONLY_WARM); this.strTwin = mkStrings(ONLY_TWIN);
    this.strOver = mkStrings(ONLY_UPRIGHT);
    this.strOver.material = solidMaterial(stage, { color: PAL.gold, gain: 1.5, twinColor: false });
    this.strOver.material.transparent = true; this.strOver.material.depthTest = false; this.strOver.material.depthWrite = false;
    this.strOver.items.forEach((m) => { m.material = this.strOver.material; m.onBeforeRender = () => { this.strOver.material.uniformsNeedUpdate = true; }; m.renderOrder = 1003; });

    // ---- film strips: a dark base, and the edge print (sprocket squares, frame marks, frame numbers)
    this.strips = [-1, 1].map((side) => {
      const base = solidMesh(PLANE, solidMaterial(stage, { color: "#000000", opacity: 0.74, mode: "alpha", twinColor: false }));
      base.layers.set(ONLY_UPRIGHT); base.scale.set(STRIP.w, 9, 1); base.rotation.y = -side * STRIP.ry;
      const edge = new Layer(stage, { w: STRIP.w, h: 9.6, pxW: 376, pxH: 3840, maxPx: 4096, lit: 0.3 });
      edge.show("upright"); edge.group.rotation.y = -side * STRIP.ry;
      paintStripEdge(edge, { pitch: STRIP.pitch, cardW: CW, cardH: CH, j0: STRIP.j0, first: side < 0 ? 7 : 31, side });
      root.add(base, edge.group);
      return { side, base, edge };
    });
    // which card sits where in its strip
    const deck = kit.deck;
    this.faces = deck.keys.map((k) => kit.card(k));                          // every card's own face
    this.sj = new Array(56); this.tout = new Array(56);
    for (const side of [-1, 1]) {
      const lead = LEAD[side].map((k) => deck.find(k));
      const rest = deck.where((k, s, i) => s.side === side && !lead.includes(i));
      [...lead, ...rest].forEach((i, j) => {
        this.sj[i] = j;
        const sl = deck.slot(i);
        // the cards above the picture peel off first (the wall fills from the outside in); the ones on show go ON the kick
        this.tout[i] = j < 7 ? OUT + 0.012 * j : SLACK + 0.3 * ((6 - sl.col) / 6) + 0.012 * sl.row + 0.02 * hash(i, 3);
      });
    }

    // ---- the credit roll: one tall sheet, scrolled through a fixed window that stands on the mirror line
    const ch = CREDITS.length * CREDIT_PITCH + 1.3;
    this.credits = new Layer(stage, { w: 6.9, h: ch, pxW: Math.round(2048 * 6.9 / ch), pxH: 2048, mode: "alpha", lit: 0 });
    this.credits.group.position.set(0, 0, -1.1);
    paintCredits(this.credits);
    root.add(this.credits.group);

    // ---- the spotlight's pool on the floor
    this.pool = new Layer(stage, { w: 5.2, h: 5.2, pxW: 256, pxH: 256, mode: "add", lit: 0, foil: 0, twin: 0.85 });
    this.pool.mesh.rotation.x = -Math.PI / 2; this.pool.group.position.set(0, 0.006, 0.1); this.pool.show("upright");
    this.pool.drawPx((g, W, H) => {
      const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
      gr.addColorStop(0, "rgba(255,214,150,0.55)"); gr.addColorStop(0.45, "rgba(255,200,120,0.22)"); gr.addColorStop(1, "rgba(255,200,120,0)");
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    root.add(this.pool.group);

    // ---- the crop: mattes, brackets, grid. Drawn last, over everything, only in the upright pass.
    const over = (mat, order) => {
      mat.depthTest = false; mat.depthWrite = false;
      const m = solidMesh(PLANE, mat); m.layers.set(ONLY_UPRIGHT); m.renderOrder = order; m.frustumCulled = false; return m;
    };
    this.crop = new THREE.Group(); root.add(this.crop);
    this.matteMat = solidMaterial(stage, { color: "#000000", mode: "alpha", twinColor: false });
    this.mattes = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([sx, sy]) => {
      const pivot = new THREE.Group(), m = over(this.matteMat, 1000);
      m.scale.set(sx ? BIG : 2 * BIG, sy ? BIG : 2 * BIG, 1); m.position.set(sx * BIG / 2, sy * BIG / 2, 0);
      pivot.add(m); this.crop.add(pivot);
      return { sx, sy, pivot };
    });
    this.redMat = solidMaterial(stage, { color: PAL.red, gain: 1.5, mode: "alpha", twinColor: false });
    this.lineMat = solidMaterial(stage, { color: PAL.ivory, gain: 1, opacity: 0.42, mode: "alpha", twinColor: false });
    this.rimMat = solidMaterial(stage, { color: PAL.ivory, gain: 1, opacity: 0.8, mode: "alpha", twinColor: false });
    this.marks = new THREE.Group(); this.crop.add(this.marks);
    const add = (mat, order = 1002) => { const m = over(mat, order); this.marks.add(m); return m; };
    this.brackets = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => ({ sx, sy, h: add(this.redMat), v: add(this.redMat) }));
    this.handles = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([sx, sy]) => ({ sx, sy, m: add(this.redMat) }));
    this.grid = [0, 1, 2, 3].map(() => add(this.lineMat, 1001));
    this.rim = [0, 1, 2, 3].map(() => add(this.rimMat, 1001));
    this.cross = [add(this.rimMat, 1001), add(this.rimMat, 1001)];
    // the crop tool's readout over the top left bracket: how much of him is left in the frame (numerals only)
    this.readout = new Layer(stage, { w: 1.5, h: 0.5, pxW: 384, pxH: 128, mode: "alpha", lit: 0, foil: 0, twin: 0 });
    this.readout.material.depthTest = false; this.readout.show("upright");
    this.readout.mesh.renderOrder = 1002; this.readout.mesh.frustumCulled = false;
    this.readoutKey = "";
    this.marks.add(this.readout.group);

    // ---- the Jack once more, drawn over the mattes while he is out of the crop (43.4-44.0)
    this.oobMat = paperMaterial(stage, { map: kit.jack.warm.texture, mode: "alpha", lit: 0.25 });
    this.oobMat.depthTest = false;
    this.oob = paperMesh(this.oobMat); this.oob.layers.set(ONLY_UPRIGHT); this.oob.renderOrder = 1004; this.oob.frustumCulled = false;
    this.oobHolder = new THREE.Group(); this.oobHolder.add(this.oob); root.add(this.oobHolder);
    // (the puppet fits its canvas to the camera after update(), in stage.preRender: follow it there, or the copy
    // would show this subframe's drawing in the previous subframe's rectangle - wrong on the first subframe of a cut)
    this.syncOob = () => {
      const j = kit.jack;
      this.oobHolder.position.copy(j.group.position).add(j.warm.group.position);
      this.oob.position.copy(j.warm.mesh.position); this.oob.scale.copy(j.warm.mesh.scale);
    };

    // ---- "they": the editor's pointer that draws the crop, drags it shut, and is thrown off with the mattes
    this.cursor = new Layer(stage, { w: 1, h: 1, pxW: 320, pxH: 320, mode: "alpha", lit: 0, foil: 0, twin: 0 });
    this.cursor.material.depthTest = false; this.cursor.show("upright");
    this.cursor.mesh.renderOrder = 1006; this.cursor.mesh.frustumCulled = false;
    paintCursor(this.cursor);
    root.add(this.cursor.group);
    return root;
  },

  update(t, stage, kit) {
    const bar12 = t < B13, k = kick(t), cold = gap(t), lp = leap(t);
    stage.mirror.enabled = true; stage.mirror.gain = 0.5;
    stage.twin = cold;

    // ---------------------------------------------------------------- the performance
    const lag = twinLag(t);
    const pose = leapPose(poseAt(t), lp), twinPose = leapPose(poseAt(t - lag, 9), lp);
    // wrenched by the strings he comes off the floor; that also keeps the tilted feet above the mirror
    const tiltLift = 0.5 * Math.max(Math.abs(Math.sin((pose.tilt * Math.PI) / 180)), Math.abs(Math.sin((twinPose.tilt * Math.PI) / 180)));
    const jy = lp.lift + tiltLift;
    const eyeL = eyePoint(pose), eye = [eyeL[0], eyeL[1] + jy];
    if (t >= SLIT + 0.19 && t < SLIT + 0.31) pose.blink = 1;                    // 44.2: the eye in the slit blinks

    // ---------------------------------------------------------------- camera
    const cam = stage.cam, post = stage.post;
    const dx = fbm1(t * 0.22, 5) * 0.1, dy = fbm1(t * 0.19, 8) * 0.03;
    cam.fov = 34;
    let aim;                                              // the point of the Jack's plane the lens is focused on
    if (t < OUT) {                                        // bar 12: wide, letterboxed, a slow advance
      const u = span(t, T0, OUT);
      const dip = 0.14 * Math.sin(Math.PI * span(t, T0 + 0.8, T0 + 1.4)) * lp.air;     // in the gap: lean down a little to the warm twin in the floor
      // (not more: the strips pass the floor line just under the letterbox)
      cam.pos = [dx - 0.25 + 0.4 * u, 1.4 + dy, lerp(10.1, 9.5, u)]; aim = [0, 1.2 - dip, 0];
      cam.aperture = 0.012;
    } else if (t < B13) {                                 // the letterbox opens: move in
      const u = ease.inOutCubic(span(t, OUT, B13));
      cam.pos = [dx + 0.15 * (1 - u), lerp(1.4, 1.3, u) + dy, lerp(9.5, 7.4, u)]; aim = [0, lerp(1.2, 1.12, u), 0];
      cam.aperture = lerp(0.012, 0.03, u);
    } else if (t < BREAK) {                               // the crop closes: the lens steps in WITH each press and holds
      // between them (head and chest by 42.2), so that the window never grows back on screen
      const e = ease.outCubic(span(t, B13, B13 + 0.2)), f = 0.92 * lp.lift, r = cropRect(t);
      const z = lerp(lerp(lerp(7.4, 6.3, e), 4.9, slam(t, B13 + 0.4)), 3.5, slam(t, B13 + 0.6)) - 0.22 * span(t, B13 + 0.6, BREAK);
      cam.pos = [dx * (1 - 0.6 * e), lerp(1.3, r.cy, e) + f + dy * (1 - 0.6 * e), z]; aim = [0, r.cy + f, 0];
      cam.aperture = 0.03;
    } else if (t < SLIT) {                                // CUT 43.4: wide - he is out of the crop
      const u = span(t, BREAK, SLIT);
      cam.pos = [dx, 1.3 + dy, 5.45 - 0.2 * u]; aim = [0, 1.3, 0];
      cam.aperture = 0.03;
    } else if (t < RIP) {                                 // CUT 44.0: close on the slit - his eye, large
      const u = span(t, SLIT, RIP);
      cam.pos = [eye[0] * 0.9 + dx * 0.3, eye[1] + dy * 0.4, 1.9 - 0.1 * u]; aim = [eye[0] * 0.9, eye[1], 0];
      cam.aperture = 0.02;
    } else {                                              // CUT 44.4: wide - the mattes are ripped off the four edges, the camera rocks back
      const u = ease.outCubic(span(t, RIP, RIP + 0.3)), s = span(t, RIP, T1);
      cam.pos = [dx, 1.42 + dy, lerp(7.15, 7.9, u) - 0.2 * s]; aim = [0, 1.3, 0];
      cam.aperture = 0.03;
    }
    cam.look = aim;
    cam.focus = Math.hypot(cam.pos[0] - aim[0], cam.pos[1] - aim[1], cam.pos[2]);

    // ---------------------------------------------------------------- post
    const lbIn = lerp(0.45, 1, ease.outCubic(span(t, T0, T0 + 0.1))), lbOut = ease.inOutCubic(span(t, OUT, OUT + 0.3));
    post.letterbox = lbIn * (1 - lbOut);
    post.bloom = 0.55 + 0.3 * k * (1 - cold);
    post.vignette = bar12 ? 0.4 : 0.32;
    let shakeY = 0, shakeX = 0, zoom = 1, expo = 1;
    const hitY = (at, a, z) => { const d = t - at; if (d >= 0 && d < 0.6) { shakeY += a * ring(d, 9, 0.07); zoom += z * decay(d, 0.08); } };
    hitY(T0, 0.01, 0.03); hitY(T0 + 1.4, 0.013, 0.035); hitY(B13, 0.008, 0.02); hitY(B13 + 1.4, 0.012, 0.03);
    hitY(SLIT, 0.006, 0.045); hitY(RIP, 0.014, 0.04);
    if (t >= JAM && t < SLACK) shakeY += 0.0035 * judder(t);
    if (bar12 && t < OUT) {                                                   // gate weave: the picture floats a pixel behind the fixed letterbox
      shakeY += 0.0011 * noise1(t * 11, 21) * lbIn; shakeX += 0.0007 * noise1(t * 9, 22) * lbIn;
    }
    for (const [at, a] of [[BREAK, -0.016], [BREAK2, 0.016], [BREAK3, 0.008]]) { const d = t - at; if (d >= 0 && d < 0.4) shakeX += a * decay(d, 0.045) * Math.cos(d * 60); }
    if (t >= RIP) expo += 0.3 * decay(t - RIP, 0.1);
    if (bar12 && !cold) expo *= 1 + 0.02 * (hash(Math.floor(t * 30), 41) - 0.5);          // a breath of projector flicker
    if (t >= JAM && t < SLACK) expo *= 1 - 0.1 * Math.abs(judder(t)) - 0.05 * hash(Math.floor(t * 30), 43);   // the lamp stutters with the jam
    // the jammed film cooks in the gate: the picture runs hot and amber until the snare lets it go (one dark frame)
    const heat = t >= JAM && t < SLACK ? Math.pow(span(t, JAM, SLACK), 1.4) : 0;
    expo *= 1 + 0.22 * heat;
    if (t >= SLACK) expo *= 1 - 0.3 * decay(t - SLACK, 0.025);
    post.tint = [1 + 0.05 * heat, 1 - 0.03 * heat, 1 - 0.24 * heat];
    post.bloom += 0.3 * heat;
    post.shakeY = shakeY; post.shakeX = shakeX; post.zoom = zoom; post.exposure = expo;

    // ---------------------------------------------------------------- the room
    const movie = (1 - ease.inOutCubic(span(t, OUT, B13)));                 // 1 through the movie, 0 after
    const open = t >= RIP ? decay(t - RIP, 0.16) : 0;
    const wallWarm = lerp(0.85, 0.5, movie) + 0.3 * k + 0.45 * open;
    // (the shared kit objects keep whatever the last scene that was drawn did to them: put every part back first)
    const room = kit.use(kit.room, this.root);
    room.group.visible = true; room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1);
    room.wall.group.position.set(0, 7.5, -7.5); room.wall.group.rotation.set(0, 0, 0); room.wall.group.scale.set(1, 1, 1); room.wall.opacity = 1;
    room.floor.group.position.set(0, 0.002, -7.5);
    room.beam.group.position.set(0, 5, 0.3); room.beam.group.rotation.set(0, 0, 0); room.beam.group.scale.set(1, 1, 1);
    room.dust.points.position.set(0, 0, 0); room.dust.material.uniforms.uGain.value = 1.6;
    for (const L of [room.wall, room.floor, room.beam]) L.material.uniforms.uTint.value.set(1, 1, 1);
    room.set(t, {
      rays: 1, gain: cold ? 0.25 : wallWarm, glow: lerp(0.3, 0.2, movie) + 0.25 * open, floor: 0.55,
      beam: (cold ? 0.45 : lerp(0.55, 1.05, movie)) + 0.25 * open, words: false,
    });
    this.pool.group.visible = movie > 0.01; this.pool.opacity = movie * (cold ? 0.5 : 0.9);

    // ---------------------------------------------------------------- the deck: wall -> film strips -> wall
    const deck = kit.use(kit.deck, this.root);
    deck.group.visible = true; deck.group.position.set(0, 0, 0); deck.group.rotation.set(0, 0, 0); deck.group.scale.set(1, 1, 1);
    deck.base(t);
    for (let i = 0; i < 56; i++) {                                           // (other scenes swap faces and tint cards)
      const c = deck.cards[i];
      c.face = this.faces[i]; c.material.uniforms.uTint.value.set(1, 1, 1);
    }
    const stripsOn = t < OUT + 0.3;
    const S = filmRun(t), jd = 0.1 * judder(t), slack = t >= SLACK ? 0.32 * snapStep(t - SLACK, 0.05, 18) : 0;
    const run = { "-1": S + jd + slack, "1": S + jd - slack };          // slack: both strips sag downward
    const bump = t > T0 + 0.2 && t < OUT ? 0.1 * k : 0;                   // the film jumps toward the lens on kicks
    if (t < OUT + 0.6) {
      for (let i = 0; i < 56; i++) {
        const g = deck.cards[i].group, sl = deck.slot(i), side = sl.side, j = this.sj[i];
        const uo = span(t, this.tout[i], this.tout[i] + 0.3);
        if (uo >= 1) continue;                                                   // back on the wall: deck.base has it
        const di = 0.03 * hash(i, 5), ui = span(t, T0 - 0.06 + di, T0 + 0.07 + di);      // the restack is already under way on the cut
        const e = ease.outCubic(ui) * (1 - ease.outCubic(uo)), fly = Math.sin(Math.PI * e);
        const sc = lerp(1, STRIP.s, e), h2 = 0.7 * sc;
        const ys = stripY(side, j, run[side]);
        let y = lerp(g.position.y, ys, e) + 0.5 * fly * (uo > 0 ? 1 : 0);
        const settled = smoothstep(0.96, 1, e);
        y = lerp(Math.max(y, h2 + 0.02), y, settled);                            // never under the mirror while it travels
        g.position.set(lerp(g.position.x, side * STRIP.x, e), y, lerp(g.position.z, STRIP.z + bump, e));
        g.rotation.set(0, lerp(g.rotation.y, -side * STRIP.ry, e), fly * side * (hash(i, 7) - 0.5) * 1.6 + (t >= JAM && t < SLACK ? 0.012 * judder(t) * (hash(i, 9) - 0.5) * 4 : 0));
        g.scale.setScalar(sc * (1 + 0.05 * decay(t - (T0 + di + 0.07), 0.05) * (ui >= 1 ? 1 : 0)));
        g.visible = !(settled > 0.5 && ys + h2 < 0.02);                          // a card wholly under the floor is not there
        deck.cards[i].gain = lerp(1, 0.86, e);                                   // the film is a little dimmer than the star
      }
    }
    for (const st of this.strips) {
      const side = st.side, on = stripsOn;
      st.base.visible = on; st.edge.group.visible = on;
      if (!on) continue;
      const inK = ease.outCubic(span(t, T0 - 0.06, T0 + 0.09)), outK = ease.outCubic(span(t, OUT, OUT + 0.13));
      // the edge print rides with the cards; it shoots in along its running direction and leaves the same way
      const slide = (1 - inK) * 2.2 + outK * 6;
      const gy = STRIP.y0 + (side < 0 ? STRIP.j0 - run[side] : STRIP.j0 - 3 + run[side]) * STRIP.pitch + (side < 0 ? slide : -slide);
      st.edge.group.position.set(side * STRIP.x, gy, STRIP.z + bump - 0.012);
      st.edge.opacity = 1 - span(t, OUT + 0.03, OUT + 0.12);
      st.base.position.set(side * STRIP.x, 2.2, STRIP.z + bump - 0.03);
      st.base.material.uniforms.uOpacity.value = 0.74 * inK * (1 - outK);
    }

    // ---------------------------------------------------------------- the credit roll
    const rise = creditRise(t), C = this.credits;
    C.group.visible = rise > -0.5 && t < SLACK + 0.34;
    if (C.group.visible) {
      const hv = 4.6, yb = (C.h / 2 - 0.5) - (rise - 0.24);                    // roll coordinate that sits on the floor line
      C.mesh.scale.set(C.w, hv, 1); C.mesh.position.set(0, hv / 2, 0);
      C.material.uniforms.uCell.value.set(0, (yb + C.h / 2) / C.h, 1, hv / C.h);
      C.gain = 1.0 + 0.5 * decay(t - (T0 + 1.4), 0.12);
      // (the first step and the drop are fast: let the roll come up out of / sink back into the dark, so the
      // shutter shows one streak instead of a stack of copies)
      C.opacity = span(t, T0 + 1.4, T0 + 1.45) * (1 - span(t, SLACK + 0.07, SLACK + 0.24));
    }

    // ---------------------------------------------------------------- the Jack
    const jack = kit.use(kit.jack, this.root);
    jack.group.visible = true; jack.group.position.set(0, jy, 0); jack.group.rotation.set(0, 0, 0); jack.group.scale.set(1, 1, 1);
    for (const L of [jack.warm, jack.twin]) { L.opacity = 1; L.gain = 1; L.material.uniforms.uTint.value.set(1, 1, 1); }
    jack.set(pose, {
      twinPose, featherLag: featherLag(DANCE, t), twinFeatherLag: featherLag(DANCE, t - lag),
      cracks: cracks(t), gild: gild(t),
    });
    // strings from the wrists, the cap and the chest; from 43.4 they are wrenched sideways
    const wrench = t < BREAK ? 0 : t < BREAK2 ? -4.6 * snapStep(t - BREAK) : t < SLIT ? lerp(-4.6, 4.8 + 0.8 * span(t, BREAK3, SLIT), snapStep(t - BREAK2)) : 4.8 * (1 - snapStep(t - SLIT));
    const outOfCrop = t >= BREAK && t < SLIT;
    const quiver = t >= JAM && t < SLACK ? 0.05 * judder(t) : 0;
    STR.forEach((n, i) => {
      const on = stringOn(i, t);
      const zs = i < 2 ? 0.014 : -0.03;                                       // wrist strings in front of the paper, cap and chest strings behind it
      const a = this.root.worldToLocal(jack.world(n)); a.z = zs;
      const top = new THREE.Vector3(a.x * 0.55 + wrench + quiver, 10, zs);
      this.strWarm.set(i, a, top, on);
      this.strOver.set(i, a, top, on && outOfCrop);
      const q = jointPoint(twinPose, n), b = new THREE.Vector3(q[0], q[1] + jy, zs);
      this.strTwin.set(i, b, new THREE.Vector3(b.x * 0.55 + wrench + quiver, 10, zs), on);
    });
    // the same drawing once more, over the mattes
    this.oobHolder.visible = outOfCrop;
    if (outOfCrop) { this.syncOob(); stage.preRender.add(this.syncOob); }      // (jack.set() queued the puppet's draw first)

    // ---------------------------------------------------------------- the crop
    const cropOn = t >= B13;
    this.crop.visible = cropOn;
    const fh = 2 * cam.pos[2] * TAN;                                        // frame height at his plane
    let tip = null, spin = 0;                                               // the pointer: where its tip is, and its tumble
    if (cropOn) {
      const follow = 0.92 * lp.lift;
      let r = cropRect(t);                                                  // what the brackets mark
      let m = r;                                                            // what the mattes leave open
      if (t < B13 + 0.2) {                                                  // 41.6-41.8: the mattes come in from the frame edges
        const e = ease.outCubic(span(t, B13, B13 + 0.2));
        m = { cx: 0, cy: lerp(1.12, R1.cy, e), hw: lerp(4.5, R1.hw, e), hh: lerp(2.5, R1.hh, e) };
      }
      let rot = 0;
      if (t >= BREAK2) rot = (9 * Math.PI / 180) * snapStep(t - BREAK2, 0.022, 30);
      if (t >= SLIT) {                                                      // 44.0: shut to a slit across his eye
        // shut ON the snare: a hard step, with a short tail of the last few centimetres closing
        const sq = 1 - 0.38 * decay(t - (SLIT + 0.2), 0.045) + 0.03 * Math.sin((t - SLIT) * 20);      // it trembles, and pinches on 44.2
        r = m = { cx: eye[0], cy: eye[1] + 0.012, hw: 0.64, hh: 0.078 * sq * (1 + 1.6 * decay(t - SLIT, 0.02)) };
      }
      // 44.4: the four black sheets are torn off. They jump open ON the kick and are out of the picture five frames later
      const dR = t >= RIP ? ripTravel(t - RIP) : 0;
      this.crop.position.set(r.cx, r.cy + follow, 0); this.crop.rotation.z = rot;
      const ox = m.cx - r.cx, oy = m.cy - r.cy;
      const lw = clamp(0.0065 * (cam.pos[2] / 5), 0.005, 0.01);
      const RIPK = [1, 0.88, 0.62, 0.72], RIPR = [0.06, -0.045, 0.04, -0.055];   // each sheet has its own speed and twist
      // what is cropped out is not gone at once: like a crop tool, the sheets leave a ghost of the room, and it
      // darkens with every press (41.6, 42.0, 42.2) until the slit shuts it out completely on 44.0
      const ghost = t >= SLIT ? 0 : lerp(lerp(lerp(0.3, 0.2, span(t, B13 + 0.05, B13 + 0.2)), 0.13, slam(t, B13 + 0.4)), 0.075, slam(t, B13 + 0.6));
      this.matteMat.uniforms.uOpacity.value = 1 - ghost;
      const solid = ghost === 0;
      this.mattes.forEach(({ sx, sy, pivot }, i) => {
        const d = dR * RIPK[i];
        pivot.position.set(ox + sx * (m.hw + d), oy + sy * (m.hh + d), 0);
        pivot.rotation.z = d * RIPR[i];
        pivot.visible = dR < 7;
        // while they are translucent the four sheets must not overlap (the corners would be darker): the side
        // sheets only span the window's height
        if (sx) pivot.children[0].scale.y = solid ? 2 * BIG : 2 * m.hh + 0.004;
      });
      // brackets: they appear ON 41.6 a little too wide and snap to him; on the rip they fly out ahead of the mattes
      const snapIn = 0.24 * decay(t - B13, 0.028) + 0.012 * (t < BREAK ? k : 0);
      const flash = 1.5 + 2.2 * decay(t - B13, 0.06) + 0.9 * decay(t - SLIT, 0.07) + 0.9 * decay(t - BREAK, 0.06) + 0.8 * decay(t - (B13 + 1.4), 0.07)
        + 0.7 * (decay(t - (B13 + 0.4), 0.05) + decay(t - (B13 + 0.6), 0.05)) + 1.5 * decay(t - RIP, 0.05);
      this.redMat.uniforms.uGain.value = flash;
      // (the rip is a cut to the wide shot: the editor's marks are simply gone with it - thin marks flying at
      // that speed would only strobe - and the four black sheets are what is torn away)
      const markFade = t >= RIP ? 0 : 1;
      this.marks.visible = markFade > 0;
      const th = clamp(0.03 * (cam.pos[2] / 5), 0.012, 0.04), la = Math.min(0.24, r.hw * 0.45, Math.max(0.05, r.hh * 0.8));
      const bo = snapIn + dR * 0.3;
      for (const b of this.brackets) {
        const cx = b.sx * (r.hw + bo), cy = b.sy * (r.hh + bo);
        b.h.position.set(cx + b.sx * (th - la) / 2, cy + b.sy * th / 2, 0); b.h.scale.set(la + th, th, 1);
        b.v.position.set(cx + b.sx * th / 2, cy + b.sy * (th - la) / 2, 0); b.v.scale.set(th, la + th, 1);
      }
      for (const hnd of this.handles) {
        hnd.m.position.set(hnd.sx * (r.hw + bo + th / 2), hnd.sy * (r.hh + bo + th / 2), 0);
        hnd.m.scale.set(hnd.sx ? th : Math.min(0.2, r.hw * 0.3), hnd.sy ? th : Math.min(0.2, r.hh * 0.6), 1);
        hnd.m.visible = (r.hh > 0.2 || hnd.sx !== 0) && dR === 0;
      }
      const gridOn = dR === 0 && r.hh > 0.15;
      this.grid.forEach((g, i) => {
        g.visible = gridOn;
        const s = i % 2 ? 1 : -1;
        if (i < 2) { g.position.set((s * r.hw) / 3, 0, 0); g.scale.set(lw, 2 * r.hh, 1); }
        else { g.position.set(0, (s * r.hh) / 3, 0); g.scale.set(2 * r.hw, lw, 1); }
      });
      this.rim.forEach((g, i) => {
        g.visible = dR === 0;
        const s = i % 2 ? 1 : -1;
        if (i < 2) { g.position.set(s * r.hw, 0, 0); g.scale.set(lw * 1.4, 2 * r.hh, 1); }
        else { g.position.set(0, s * r.hh, 0); g.scale.set(2 * r.hw, lw * 1.4, 1); }
      });
      this.cross[0].visible = this.cross[1].visible = false;
      this.lineMat.uniforms.uOpacity.value = 0.42 + 0.4 * decay(t - B13, 0.08);
      // the readout: 100 (the whole figure) - 064 - 032 - 000 (he is out of the frame) - 005 (the slit)
      const steps = [[B13, "100"], [B13 + 0.4, "064"], [B13 + 0.6, "032"], [BREAK, "000"], [SLIT, "005"]];
      let txt = "100", since = 0;
      for (const [at, v] of steps) if (t >= at) { txt = v; since = t - at; }
      if (txt !== this.readoutKey) {
        this.readoutKey = txt;
        this.readout.draw((g, L) => L.text(txt, -0.72, 0, 0.42, { font: "LatoBlk", weight: 900, color: PAL.red, align: "left", spacing: 0.05 }));
      }
      const rs = 0.085 * fh;                                                 // constant size on screen
      this.readout.group.scale.setScalar(rs);
      this.readout.group.position.set(-(r.hw + bo) + 0.72 * rs, r.hh + bo + th + 0.26 * rs, 0);
      this.readout.gain = 1.5 + 2.5 * decay(since, 0.06);                    // it flashes when it changes
      this.readout.opacity = markFade;
      // the pointer holds the bottom right corner of the crop
      const lx = r.hw + snapIn + th * 0.6, ly = -(r.hh + snapIn + th * 0.6), c = Math.cos(rot), s = Math.sin(rot);
      tip = [r.cx + lx * c - ly * s, r.cy + follow + lx * s + ly * c];
    } else if (t >= B13 - 0.36) {
      // 41.24-41.6: it glides in from the right on "they gon' crop", to the corner where the crop will snap on
      const e = ease.inOutCubic(span(t, B13 - 0.36, B13 - 0.03));
      const tx = R1.hw + 0.24 + 0.03, ty = R1.cy - R1.hh - 0.24 - 0.03;
      tip = [lerp(tx + 5.0, tx, e) , lerp(ty + 1.5, ty, e) + 0.35 * Math.sin(Math.PI * e)];
    }
    this.cursor.group.visible = !!tip && t < RIP;
    if (tip) {
      // it clicks on 41.6, drags on 42.0 and 42.2, shuts the slit on 44.0 (a small squeeze each time)
      let press = 0;
      for (const c of [B13, B13 + 0.4, B13 + 0.6, BREAK2, SLIT]) press += decay(t - c, 0.05);
      const jit = t >= BREAK && t < BREAK2 ? 0.012 * fh * ring(t - BREAK, 14, 0.06) : 0;      // 43.4: he is out - it starts
      this.cursor.group.position.set(tip[0] + jit, tip[1], 0);
      this.cursor.group.rotation.z = spin;
      this.cursor.group.scale.setScalar(0.17 * fh * (1 - 0.16 * Math.min(1, press)));
    }
  },
};
