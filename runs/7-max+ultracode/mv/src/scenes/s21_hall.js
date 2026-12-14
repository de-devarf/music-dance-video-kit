// S21 - bars 21-24 (67.2-79.172) - HALL OF MIRRORS, AND THE END
// "Mirror, mirror": add mirrors and one dancer becomes a troupe. The hook routine again, multiplied: a row of five
// (the lead and four Jacks standing in gold-framed panes of dark glass), then a wedge of nine dancing in canon (the
// B figures are a second puppet a sixteenth behind, so every move ripples outward from the lead), a giant with a
// ten-foot ruler on "ten feet tall", nine fingertips that do not touch on "lie", the mirrors folding back into one
// Jack, the eye, the last leap, the fingertip that finally MEETS the twin's on the mirror, the picture framed as the
// face of a card, the flip to the card back, and the title, held to the last frame.
import * as THREE from "three";
import { at, BAR, gap, barOf } from "../core/time.js";
import { ease, span, lerp, clamp, fbm1, decay, ring, TAU } from "../core/util.js";
import { dance, perform, featherLag, combine, leap, leapPose, reach, fullPose } from "../core/choreo.js";
import { hookKeys } from "../core/hookdance.js";
import { cracks, gild, selfSeams, gapTextAt } from "../core/story.js";
import { Layer } from "../core/paper.js";
import { paintBackWide, paintTitle, paintWallEye, paintRuler, paintFace, paintSpark, paintRings, paintTroupeRings, makePanes,
  RULER_FOOT, RULER_ROD_X } from "./s21_hall_parts.js";

const T0 = at(21), B22 = at(22), B23 = at(23), B24 = at(24), T1 = at(25);
const T_RAKE = T0 + 1.4;             // 68.6  the row lands: cut to the raked shot
const T_LIE = B23 + 1.4;             // 75.0  nine fingertips, not touching
const T_COLLAPSE = B23 + 2.0;        // 75.6  the mirrors fold into the lead
const T_STEP1 = B23 + 2.4;           // 76.0  camera step, the deck turns to its backs
const T_STEP2 = B23 + 2.8;           // 76.4  camera step, the eye on the wall opens
const T_LEAP = B24 + 0.8;            // 77.6  the last leap
const T_TOUCH = B24 + 1.4;           // 78.2  contact (close on the two hands)
const T_FACE = B24 + 1.6;            // 78.4  the picture is the face of a card
const T_FLIP = B24 + 1.8;            // 78.6  it flips over to the card back (frame 2358)
const T_TITLE = B24 + 2.0;           // 78.8  the title stamps in (frame 2364)
const FLIP_DUR = 0.1;                // 3 frames
const COLLAPSE_DUR = 4 / 30;
const T_GIANT = [B22 + 2.0, B22 + 2.2, B22 + 2.4];     // 72.4 kick, 72.6, 72.8 snare: he grows in three steps ...
const T_TALL = B22 + 2.8;                              // ... and on the 73.2 kick ("tall") throws both arms up
const GIANT_S = [3.0, 3.5, 4.0], GIANT_Z = -6;         // (below 3 he would be hidden behind the mirrors)
const KICKS_IN = [0, 1.4, 2.0, 2.8], SNARES_IN = [0.8, 2.4];     // the hook's grid inside a bar
const sinceIn = (x, list) => { let r = 9; for (const h of list) if (x >= h - 1e-6) r = x - h; return r; };

// the pointing hand: the paper tip of the index finger is 0.2 below the wrist and TIP_DX to its right
const TIP_DX = 0.027;
const NEAR = { x: 0.7, wy: 0.31, lean: { x: 0.1, spine: -20, pelvis: -4, head: -18 } };     // bar 23: almost
const TOUCH = { x: 0.9, wy: 0.2, lean: { x: 0.12, spine: -31, pelvis: -5, head: -12 } };    // bar 24: contact
const Y_MIN = -0.84;                 // lowest hip offset that keeps the tunic's hem on the floor
const G = { bounce: 0.06, rate: 1, nod: 4 };

// formations. The lead stands at (0, 0, LZ). Eight extra figures: [puppet, x in the row of five (or null), wedge rank]
const FIG = [
  ["B", -2.3, -1], ["B", 2.3, 1], ["A", -4.6, -2], ["A", 4.6, 2],
  ["B", null, -3], ["B", null, 3], ["A", null, -4], ["A", null, 4],
];
const DX = 1.6, DZ = 1.02;           // the wedge: each rank steps out and back by this much (one pane's width along the line)
const WEDGE_A = Math.atan2(DZ, DX);  // the two mirror walls of the wedge stand at this angle to the footlights
const PANE_BACK = 0.62;              // ... and this far behind the line of dancers
const LZ = 3.0;                      // the troupe stands this far in front of centre stage
const END_D = 10;                    // camera distance of the end card
const FACE = { x: 0.34, d: 4.3 };    // the card-face shot: centre x, camera distance
const TAN = Math.tan((34 * Math.PI) / 360);
const RINGS = { w: 16, h: 8.4, z: LZ - 2.0 };

/** The crouch that points at the mirror, leaning out to screen-right so that the finger lands clear of the shoe. */
function touchPose(T, over = {}) {
  const p = combine("floorTouch", { hR: "point", turn: 360, y: Y_MIN, ...T.lean, ...over });
  return reach(p, "R", T.x, T.wy, 1, -90);
}
/** The routine for the lead and the A figures: the director's hook routine, with the leaning touch poses. */
function keysA() {
  return hookKeys(T0, { last: true }).map((k) => {
    const bar = Math.floor((k.t - T0) / BAR + 1e-6), x = Math.round((k.t - T0 - bar * BAR) * 10);
    if (bar === 2 && x === 14) return { ...k, pose: touchPose(NEAR) };
    if (bar === 2 && x === 16) return { ...k, pose: touchPose(NEAR, { face: -1, head: -4 }) };
    if (bar === 2 && x === 18) return { ...k, pose: touchPose(NEAR, { face: 1, head: -26 }) };
    if (bar === 3 && x === 14) return { ...k, pose: touchPose(TOUCH) };
    return k;
  });
}
/** The B figures: the same routine a sixteenth behind (a canon), except that everyone leaps and lands together,
 *  and on "rise / fall" they do the opposite of their neighbours. */
function keysB(K) {
  const out = [{ t: T0, pose: combine("stand", { aL: [6, 4, 0], aR: [6, 4, 0] }) }];
  const find = (bar, x) => K.find((k) => Math.abs(k.t - (T0 + bar * BAR + x)) < 1e-3);
  const rise = find(0, 2.8), fall = find(0, 3.0);
  for (const k of K) {
    const bar = Math.floor((k.t - T0) / BAR + 1e-6), x = Math.round((k.t - T0 - bar * BAR) * 10);
    const late = (dt = 0.2, o = {}) => out.push({ ...k, t: k.t + dt, ...o });
    if (x === 9 || x === 14) { out.push(k); continue; }                   // the air pose and the landing: unison
    if (bar === 0) {
      if (x === 28) out.push({ ...fall, t: k.t });                         // A rises, B falls ...
      else if (x === 30) out.push({ ...rise, t: k.t, in: 0.1 });           // ... and they swap
      else late();
    } else if (bar === 1) {
      if (x < 7) out.push({ ...k, pose: (x / 2) % 2 === 0 ? "runR" : "runL" });   // the other leg
      else if (x === 30) continue;
      else late();
    } else if (bar === 2) {
      if (x === 4) late(0.17, { in: 0.11 });
      else late();
    }
  }
  return out;
}

const flipEase = (u) => 1 - Math.pow(1 - clamp(u), 1.6);
const _q = new THREE.Quaternion(), _axis = new THREE.Vector3(0, Math.SQRT1_2, -Math.SQRT1_2);

export default {
  id: "s21_hall", t0: T0, t1: T1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());
    const live = (this.live = new THREE.Group()); root.add(live);          // the room and everything in it
    const KA = keysA();
    this.danceA = dance(KA);
    this.danceB = dance(keysB(KA));

    // the extra figures, each in its mirror
    this.holdB = new THREE.Group(); live.add(this.holdB);                   // kit.jackB lives in here (so that we can hide it)
    let firstB = true;
    this.figs = FIG.map(([who, rowX, rank]) => {
      let g = null;
      if (who === "B" && firstB) firstB = false;                           // the B puppet itself
      else { g = (who === "A" ? kit.jack : kit.jackB).clone(); live.add(g); }
      return { who, rowX, rank, g };
    });
    this.panes = makePanes(stage, FIG.length); live.add(this.panes.group);
    this.giant = kit.jack.clone(); live.add(this.giant);

    // the ten-foot ruler beside the giant
    this.ruler = new Layer(stage, { w: 2.6, h: 10.4, pxW: 512, pxH: 2048, lit: 0 });
    this.ruler.group.position.set(-1.8 - RULER_ROD_X, 5.2, GIANT_Z); live.add(this.ruler.group);
    this._rulerKey = "";

    // the eye on the wall, behind his head
    this.eye = new Layer(stage, { w: 8.6, h: 5.4, pxW: 1376, pxH: 864, lit: 0, gain: 0.92 });
    this.eye.group.position.set(0, 2.9, -7.36); live.add(this.eye.group);
    this._eyeKey = "";

    // ripples under the whole troupe on the landings
    this.troupeRings = new Layer(stage, { w: RINGS.w, h: RINGS.h, pxW: 1600, pxH: 840, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.troupeRings.mesh.rotation.x = -Math.PI / 2; this.troupeRings.show("upright");
    this.troupeRings.group.position.set(0, 0.006, RINGS.z); live.add(this.troupeRings.group);
    this._troupeKey = "";

    // the contact: a spark and clean ripples on the mirror
    this.spark = new Layer(stage, { w: 1, h: 1, pxW: 512, pxH: 512, mode: "add", lit: 0, foil: 0, twin: 0 });
    paintSpark(this.spark); live.add(this.spark.group);
    this.rings = new Layer(stage, { w: 7, h: 7, pxW: 1792, pxH: 1792, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.rings.mesh.rotation.x = -Math.PI / 2; this.rings.show("upright"); live.add(this.rings.group);
    this._ringKey = "";

    // the face of the card: a frame round the live picture (it stands in the Jack's plane; never mirrored)
    this.face = new Layer(stage, { w: 16, h: 9, pxW: 2880, pxH: 1620, maxPx: 2880, lit: 0, twin: 0 });
    this.face.drawPx((g, W, H) => paintFace(g, W, H));
    this.face.show("upright"); live.add(this.face.group);

    // the end card: the back of the card, and the title
    const end = (this.end = new THREE.Group()); root.add(end);
    this.back = new Layer(stage, { w: 16, h: 9, pxW: 3072, pxH: 1728, maxPx: 3072, lit: 0.35 });
    this.back.drawPx((g, W, H) => paintBackWide(g, W, H));
    this.title = new Layer(stage, { w: 16, h: 9, pxW: 2560, pxH: 1440, maxPx: 2560, mode: "alpha", lit: 0, foil: 0 });
    paintTitle(this.title);
    this.title.group.position.z = 0.02;
    end.add(this.back.group, this.title.group);
    const s = (2 * END_D * TAN) / 9 * 1.004;
    end.scale.set(s, s, s);
    return root;
  },

  /** The performance pose of one of the two puppets at t. pin = how firmly the pointing wrist is held at T. */
  pose(d, t, lp, pin, T, seed) {
    const p = leapPose(perform(d, t, G, { seed }), lp);
    if (p.y < Y_MIN) { p.head -= (Y_MIN - p.y) * 45; p.y = Y_MIN; }         // a crouch cannot squash further: the head takes it
    if (pin > 0) {
      const q = reach(fullPose(p), "R", T.x, T.wy, 1, -90);
      p.aR = p.aR.map((v, i) => lerp(v, q.aR[i], pin));
      if (pin > 0.5) p.hR = "point";
    }
    return p;
  },

  /** Camera for the live part: writes stage.cam and returns { typeY, typeS } for the wall lettering of the shot. */
  camera(t, stage) {
    const c = stage.cam, d1 = fbm1(t * 0.23, 3), d2 = fbm1(t * 0.19, 8);
    let pos, look, ap = 0.08, fz = LZ, fx = 0, typeY = 4.6, typeS = 1.3;
    if (t < T_RAKE) {                                   // 1. WIDE, frontal: the row of five
      const u = span(t, T0, T_RAKE);
      pos = [d1 * 0.12, 1.4 + d2 * 0.05, LZ + lerp(11.5, 10.9, ease.outCubic(u))]; look = [0, 1.3, LZ]; ap = 0.07; typeY = 5.25;
    } else if (t < B22) {                               // 2. raked from the left: the canon runs down the row
      const u = span(t, T_RAKE, B22);
      pos = [lerp(-6.0, -5.2, u) + d1 * 0.1, 1.45 + d2 * 0.05, LZ + lerp(8.4, 8.9, u)]; look = [-0.8, 1.1, LZ - 1.2]; ap = 0.07;
    } else if (t < T_GIANT[0]) {                        // 3. frontal, from above: the wedge of nine
      const u = span(t, B22, T_GIANT[0]);
      pos = [d1 * 0.1, lerp(2.75, 2.5, u), LZ + lerp(9.7, 9.2, ease.outCubic(u))]; look = [0, 1.3, LZ - 2]; fz = LZ - 1; typeY = 4.4; typeS = 1.25;
    } else if (t < B23) {                               // 4. low, off-axis, looking up: ten feet tall
      const u = span(t, T_GIANT[0], B23), e = ease.outCubic(u);
      pos = [-3.2 + d1 * 0.08, lerp(0.6, 0.4, e), LZ + lerp(11.5, 10.9, u)]; look = [-0.3, lerp(4.2, 4.7, e), -3]; ap = 0.04;
    } else if (t < T_LIE) {                             // 5. low, frontal, drifting across: the wedge under the lettering
      const u = span(t, B23, T_LIE);
      pos = [lerp(1.2, -0.8, u), 1.0 + d2 * 0.04, LZ + lerp(10.3, 9.7, u)]; look = [0, 1.7, LZ - 1.5]; fz = LZ - 1; typeY = 4.7;
    } else if (t < T_STEP1) {                           // 6. on the floor, frontal: nine fingertips; the collapse
      const u = span(t, T_LIE, T_STEP1);
      pos = [d1 * 0.08, 0.14 + d2 * 0.02, LZ + lerp(10.2, 9.8, ease.outCubic(u))]; look = [0, 0.58, LZ - 1]; fz = LZ - 0.6;
    } else if (t < T_STEP2) {                           // 7a. first step in
      const k = decay(t - T_STEP1, 0.035);
      pos = [d1 * 0.06, 0.85, LZ + 8.6 + 0.35 * k]; look = [0, 1.0, LZ]; ap = 0.07;
    } else if (t < B24) {                               // 7b. second step in
      const k = decay(t - T_STEP2, 0.035);
      pos = [d1 * 0.06, 1.05, LZ + 7.6 + 0.35 * k]; look = [0, 1.1, LZ]; ap = 0.07;
    } else if (t < T_LEAP) {                            // 7c. MEDIUM-FULL: the Jack, his twin, the eyes
      const u = span(t, B24, T_LEAP), k = decay(t - B24, 0.035);
      pos = [d1 * 0.05, 1.12, LZ + lerp(6.8, 6.5, u) + 0.3 * k]; look = [0, 1.02, LZ]; ap = 0.07;
    } else if (t < T_TOUCH) {                           // 7d. the last leap: FULL, room for the lettering
      const u = span(t, T_LEAP, T_TOUCH);
      pos = [d1 * 0.05, 1.0, LZ + lerp(12.1, 11.8, u)]; look = [0, 0.72, LZ]; ap = 0.06;
    } else if (t < T_FACE) {                            // 8. CLOSE: the two hands on the mirror line
      const u = span(t, T_TOUCH, T_FACE), cx = TOUCH.x + TIP_DX;
      pos = [cx + 0.05, 0.1, LZ + lerp(1.62, 1.5, ease.outCubic(u))]; look = [cx + 0.02, 0.0, LZ]; ap = 0.02; fx = cx;
    } else {                                            // 9. the card face: Jack above the line, twin below
      pos = [FACE.x, 0.1, LZ + FACE.d]; look = [FACE.x, 0, LZ]; ap = 0.06; fx = FACE.x;
    }
    c.pos = pos; c.look = look; c.fov = 34; c.aperture = ap;
    c.focus = Math.hypot(pos[0] - fx, pos[1] - (t < T_TOUCH ? 1 : 0), pos[2] - fz);
    return { typeY, typeS };
  },

  /** The deck dances as in the hook: leaps with the troupe, rows hop on the ticks, a flip wave on the snare. */
  deck(t, kit, lp) {
    const deck = kit.use(kit.deck, this.live);
    deck.base(t, { pulse: 1, faceUp: true });
    const b = barOf(t), x = t - b * BAR, air = lp.lift / 0.66;
    const cold = gap(t);
    for (let i = 0; i < 56; i++) {
      const c = deck.cards[i], s = deck.slots[i], g = c.group;
      let ry = 0, dy = 0, rz = 0, rx = 0;
      // everyone leaps: the cards hang in the air with him
      dy += air * (0.26 + 0.07 * s.row); rx -= air * 0.16;
      // ticks at +1.6 and +1.8: the rows hop in turn
      for (const [tk, par] of [[1.6, 0], [1.8, 1]]) {
        const u = (x - tk) / 0.17;
        if (u > 0 && u < 1 && s.row % 2 === par) dy += 0.2 * Math.sin(u * Math.PI);
      }
      // tick at +3.0: a lean
      { const u = x - 3.0; if (u > 0 && t < T_STEP1) rz += s.side * 0.1 * decay(u, 0.05) * (s.col % 2 ? 1 : -1); }
      // snare +2.4 (bars 21, 22): a flip wave, column after column, two frames apart
      if (b <= 22) ry += TAU * ease.inOutCubic(span(x, 2.4 + s.col * (2 / 30), 2.4 + s.col * (2 / 30) + 0.3));
      // 76.0: the whole deck turns to its backs: 56 eyes
      const toBack = ease.outBack(span(t, T_STEP1 + s.col * (1 / 30), T_STEP1 + s.col * (1 / 30) + 0.2), 1.2);
      ry += Math.PI * toBack;
      g.rotation.y = s.ry + ry; g.rotation.z += rz; g.rotation.x = rx;
      g.position.y += dy;
      // the wall makes way for the giant
      if (t >= T_GIANT[0] - 1e-6 && t < B23) g.position.x += s.side * 1.5;       // (it happens in the cut)
      // 67.2: the hook left the deck lying flat, face-down. It springs up, from the centre out: the wall opens
      const o0 = T0 + s.col * 0.024, open = ease.outBack(span(t, o0, o0 + 0.2), 1.6);
      if (t < o0 + 0.2) {
        _q.setFromAxisAngle(_axis, s.side * Math.PI * (1 - open));
        g.quaternion.premultiply(_q);
        g.position.y += 0.3 * Math.sin(clamp(open) * Math.PI);
      }
      // the faces are a quiet backdrop for the troupe; the backs (the eyes) are lit
      const k = clamp(toBack);
      c.gain = cold ? lerp(0.5, 0.42, k) : lerp(0.4, 0.85, k);
    }
    return deck;
  },

  update(t, stage, kit) {
    const live = this.live, end = this.end;
    const ang = t < T_FLIP ? 0 : Math.PI * flipEase((t - T_FLIP) / FLIP_DUR);   // the flip of the whole picture
    const showBack = ang > Math.PI / 2;
    live.visible = !showBack; end.visible = showBack;
    live.scale.set(1, Math.max(1e-3, Math.cos(Math.min(ang, Math.PI / 2))), 1);

    // ================= the end card =================
    if (showBack) {
      stage.mirror.enabled = false;
      stage.cam.pos = [0, 0, END_D]; stage.cam.look = [0, 0, 0]; stage.cam.fov = 34; stage.cam.aperture = 0; stage.cam.focus = END_D;
      end.rotation.set(Math.PI - ang, 0, 0);
      const dt = t - T_TITLE, on = dt >= 0, k = on ? 1 - span(dt, 0.14, 0.24) : 0;       // every impulse is over 0.24 s after the stamp
      this.title.group.visible = on;
      const punch = on ? decay(dt, 0.03) * k : 0;
      this.title.group.scale.setScalar(1 + 0.06 * punch);
      this.title.gain = 1 + 1.1 * (on ? decay(dt, 0.05) * k : 0);
      this.back.gain = 1 + 0.3 * (on ? decay(dt, 0.05) * k : 0);
      stage.post.zoom = 1 + 0.022 * punch;
      stage.post.shakeY = on ? 0.008 * ring(dt, 13, 0.04) * k : 0;
      stage.post.bloom = 0.5 + 0.3 * (on ? decay(dt, 0.06) * k : 0) + 0.5 * (1 - span(t, T_FLIP, T_FLIP + 0.2));
      stage.post.vignette = 0.38; stage.post.aberration = 0.0005;
      // a slow light along the mirror line, arriving at the eye: the only thing that moves in the hold
      const sw = span(t, T_FLIP + FLIP_DUR, T1 - 0.83);
      stage.uniforms.uLightDir.value.set(lerp(-0.42, 0.0, sw), 0.03, 1).normalize();
      return;
    }

    // ================= the hall =================
    const lp = leap(t), cold = gap(t), b = barOf(t), x = t - b * BAR;
    const close = t >= T_TOUCH, face = t >= T_FACE;
    const soft = b === 23 ? 0.5 : 1;                                    // the fingertip landing is restraint, not a thud
    stage.twin = cold;
    stage.mirror.enabled = true;
    stage.mirror.gain = close ? 1.0 : t >= T_LIE && t < T_STEP1 ? 0.85 : 0.5;
    const shot = this.camera(t, stage);

    // ---- post: thuds on the landings and the downbeats, a pulse on every other kick and snare
    const land = x >= 1.4 ? x - 1.4 : 9, down = x;                      // seconds since the landing kick / the downbeat
    const thud = soft * decay(land, 0.07) + 0.6 * decay(down, 0.07);
    const kAll = decay(sinceIn(x, KICKS_IN), 0.08), sn = decay(sinceIn(x, SNARES_IN), 0.07);
    stage.post.bloom = (cold ? 0.5 : 0.55) + 0.3 * thud + (cold ? 0 : 0.1 * kAll + 0.08 * sn);
    stage.post.shakeY = close ? 0 : 0.012 * soft * ring(land, 11, 0.05) + 0.007 * ring(down, 11, 0.05);
    stage.post.zoom = 1 + (close ? 0 : 0.018 * soft * decay(land, 0.05) + 0.01 * decay(down, 0.05));
    stage.post.exposure = cold ? 0.92 : 1.0 + 0.04 * thud;
    stage.uniforms.uFoilGain.value = cold ? 1 : 1.05 + 0.18 * thud + 0.1 * kAll;

    // ---- the room
    const room = kit.use(kit.room, live);
    room.group.visible = true; room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1);
    room.wall.group.position.set(0, 7.5, -7.5); room.wall.group.rotation.set(0, 0, 0); room.wall.group.scale.set(1, 1, 1); room.wall.opacity = 1;
    room.floor.group.position.set(0, 0.002, -7.5);
    room.beam.group.position.set(0, 5, 0.3); room.beam.group.rotation.set(0, 0, 0); room.beam.group.scale.set(1, 1, 1);
    room.dust.points.position.set(0, 0, 0); room.dust.material.uniforms.uGain.value = 1.6;
    for (const L of [room.wall, room.floor, room.beam]) L.material.uniforms.uTint.value.set(1, 1, 1);
    let words = null;                                                   // automatic, except the long phrase of bar 23, which
    if (b === 23) { const gt = gapTextAt(t); words = gt.text ? { text: gt.text, size: 1.2 } : false; }   // the kit's auto-fit lets run off its sheet
    room.set(t, {
      rays: 1, glow: cold ? 0.1 : 0.34 + 0.25 * thud, gain: cold ? 0.25 : 0.9 + 0.35 * thud + 0.15 * kAll + 0.1 * sn,
      beam: cold ? 0.2 : close ? 0.3 : 0.55 + 0.2 * thud,
      floor: close ? 0 : 0.55, dust: close ? 0.5 : 1, ripple: !close, rippleX: 0, rippleZ: LZ, words,
    });
    if (t < B24) { room.type.group.position.set(0, shot.typeY, -2.95); room.type.group.scale.setScalar(shot.typeS); }
    else { room.type.group.position.set(0, 4.55, -1.3); room.type.group.scale.setScalar(0.62); }
    this.deck(t, kit, lp);

    // ---- the two puppets
    const up = (T) => ease.inCubic(span(t, T - 0.08, T));
    const pinA = t < B24 ? up(T_LIE) * (1 - span(t, T_COLLAPSE - 0.14, T_COLLAPSE - 0.08)) : up(T_TOUCH);
    const pinB = up(T_LIE);
    const TP = t < B24 ? NEAR : TOUCH;
    const poseA = this.pose(this.danceA, t, lp, pinA, TP, 0);

    // ---- formation (set clone visibility before the puppets are drawn: it decides how their canvases are fitted)
    const nine = t >= B22, col = (t - T_COLLAPSE) / COLLAPSE_DUR, gone = col >= 1;
    const ce = ease.outCubic(clamp(col));
    const jackB = kit.use(kit.jackB, this.holdB);
    jackB.group.visible = true; jackB.group.rotation.set(0, 0, 0);
    this.holdB.visible = !gone;
    const born = t - (nine ? B22 : T0), pop = decay(born, 0.045) * Math.cos(born * 36);
    const P = this.panes, spots = [[0, LZ]];                             // spots: where feet land (for the ripples)
    P.glass.opacity = cold ? 0.75 : 1; P.sheen.opacity = cold ? 0.5 : 1; P.sheen.gain = 1 + 1.4 * thud + 0.5 * kAll; P.frame.gain = cold ? 0.8 : 1.0 + 0.22 * thud + 0.1 * kAll;
    this.figs.forEach((f, i) => {
      const g = f.g || jackB.group, k = Math.abs(f.rank), sgn = Math.sign(f.rank);
      const vis = !gone && (nine || f.rowX !== null);
      if (f.g) f.g.visible = vis;
      let px = nine ? sgn * DX * k : f.rowX || 0, pz = LZ + (nine ? -DZ * k : 0);
      if (vis) spots.push([px, pz]);
      if (col > 0) { px = lerp(px, 0, ce); pz = lerp(pz, LZ - 0.03 * k, ce); }
      g.position.set(px, lp.lift, pz);
      g.scale.set(sgn * (1 - 0.8 * (col > 0 ? ce : 0)), 1, 1);            // the left half of the hall is the mirror image
      // its mirror: it stays on the floor when he leaps, and folds shut like a card as it slides home
      // (row of five: square to the footlights; wedge: the panes of each side join into one angled wall behind the line)
      const pane = P.items[i], back = nine ? PANE_BACK + 0.006 * k : 0;
      pane.visible = vis;
      pane.position.set(px, 0, pz - back);
      pane.rotation.set(0, sgn * lerp(nine ? WEDGE_A : 0, 1.5, col > 0 ? ce : 0), 0);
      pane.scale.set(1 + 0.03 * pop, 1 + 0.07 * pop, 1);
    });
    // the giant: grows in three steps behind the troupe
    {
      let s = GIANT_S[0], wob = 1;
      const on = t >= T_GIANT[0] - 1e-6 && t < B23;                       // he is there on the first frame of the low shot
      for (let i = 0; i < 3; i++) {
        const T = T_GIANT[i];
        if (i > 0) s = lerp(s, GIANT_S[i], ease.inQuad(span(t, T - 0.07, T)));
        if (t >= T) wob *= 1 + 0.06 * decay(t - T, 0.04) * Math.cos((t - T) * 38);
      }
      if (t >= T_TALL) wob *= 1 + 0.04 * decay(t - T_TALL, 0.045) * Math.cos((t - T_TALL) * 38);
      this.giant.visible = on;
      this.giant.position.set(0, 0, GIANT_Z); this.giant.scale.set(s * wob, s * wob, 1);
      this.ruler.group.visible = on;
      if (on) {
        const top = Math.min(10 * RULER_FOOT, 2.34 * s), key = top.toFixed(2);       // (the ruler does not wobble with him)
        if (key !== this._rulerKey) { paintRuler(this.ruler, top); this._rulerKey = key; }
      }
    }

    const jack = kit.use(kit.jack, live);
    jack.group.visible = true; jack.group.position.set(0, lp.lift, LZ); jack.group.rotation.set(0, 0, 0); jack.group.scale.set(1, 1, 1);
    for (const pu of [jack, jackB]) for (const L of [pu.warm, pu.twin]) { L.opacity = 1; L.gain = 1; L.material.uniforms.uTint.value.set(1, 1, 1); }
    const seams = selfSeams(t);
    jack.set(poseA, { featherLag: featherLag(this.danceA, t), cracks: cracks(t), gild: gild(t), selfCracks: seams, selfGild: seams });
    if (!gone) {
      const poseB = this.pose(this.danceB, t, lp, pinB, TP, 4);
      jackB.set(poseB, { featherLag: featherLag(this.danceB, t), cracks: cracks(t), gild: gild(t), selfCracks: seams, selfGild: seams });
    }

    // ---- every landing of the troupe: a ripple under each pair of feet
    {
      const on = b <= 23 && land < 0.7 && !gone;
      this.troupeRings.group.visible = on;
      if (on) {
        const key = t.toFixed(3);
        if (key !== this._troupeKey) {
          const u = land / 0.7, r = 0.3 + 2.5 * land * (1 - 0.4 * land), a = 0.5 * soft * (1 - u) * (1 - u), w = 0.016 + 0.05 * (1 - u);
          paintTroupeRings(this.troupeRings, spots.map(([px, pz]) => [px, RINGS.z - pz, r, a, w]));
          this._troupeKey = key;
        }
      }
    }

    // ---- the eye on the wall: a slit on the snare, wide open on the kick, shut while he hangs, open on the touch
    {
      let open = 0;
      if (t >= T_STEP1) open = 0.07;
      if (t >= T_STEP2) open = 0.07 + 0.93 * ease.outBack(span(t, T_STEP2, T_STEP2 + 0.13), 2.2);
      if (t >= T_LEAP) open = lerp(1, 0.05, ease.outCubic(span(t, T_LEAP, T_LEAP + 0.08)));
      if (t >= T_LEAP + 0.08) open = 0;
      if (close) open = 1 + 0.15 * decay(t - T_TOUCH, 0.05);
      this.eye.group.visible = open > 0;
      if (open > 0) {
        // it sits exactly behind his head as the camera sees him
        const cp = stage.cam.pos, hy = 1.86;
        const ey = close ? 2.9 : clamp(cp[1] + ((hy - cp[1]) * (cp[2] + 7.36)) / (cp[2] - LZ), 2.5, 3.5);
        this.eye.group.position.set(0, ey, -7.36);
        const key = open.toFixed(3);
        if (key !== this._eyeKey) { paintWallEye(this.eye, open); this._eyeKey = key; }
      }
    }

    // ---- contact
    const cx = TOUCH.x + TIP_DX;
    this.spark.group.visible = close;
    this.rings.group.visible = close;
    this.face.group.visible = face;
    if (close) {
      const dt = t - T_TOUCH, ds = t - T_FACE;
      const amp = 0.3 + 1.0 * decay(dt, 0.045) + (ds >= 0 ? 0.5 * decay(ds, 0.05) : 0);
      this.spark.group.position.set(cx, 0.004, LZ + 0.03);
      this.spark.group.scale.setScalar((face ? 0.7 : 0.36) * (0.75 + 0.6 * decay(dt, 0.05)) + 0.015 * Math.sin(t * 31));
      this.spark.gain = amp;
      this.rings.group.position.set(cx, 0.005, LZ);
      const rr = (d) => 0.03 + 3.0 * d * (1 - 0.4 * d), aa = (d) => 0.85 * (1 - d / 0.7);
      const list = [[rr(dt), aa(dt), 0.012 + 0.02 * dt]];
      if (ds >= 0) list.push([rr(ds), 0.7 * aa(ds), 0.012 + 0.02 * ds]);
      const key = dt.toFixed(3);
      if (key !== this._ringKey) { paintRings(this.rings, list); this._ringKey = key; }
      stage.post.bloom = 0.55 + 0.45 * decay(dt, 0.07) + (ds >= 0 ? 0.3 * decay(ds, 0.06) : 0);
      if (face) {
        // the frame stands in the Jack's plane, square to the camera and exactly as large as the picture
        const cp = stage.cam.pos, sc = (2 * FACE.d * TAN) / 9 * 1.003;
        this.face.group.position.set(FACE.x, 0, LZ + 0.06);
        this.face.group.lookAt(cp[0], cp[1], cp[2]);
        this.face.group.scale.setScalar(sc * (1 + 0.035 * decay(ds, 0.03)));
      }
    }
  },
};
