// Bars 8-9 (25.6-32.0)  KINGS FALL, QUEENS DEAL - the drop.
//   bar 8  "X xxxx xxxxx xxxx xxxxx xxx x xxx xx x xxxx"
//     25.6  cut to the widest shot: the deck flips face-up, the room is at full gold, the Jack hits a big open pose;
//           the four Kings have come out of the wall and stand on their marks, marching on the spot
//     25.8 26.0 26.2 26.4  their feet slide from under them, from the middle outward, left right left right; each crown pops off
//     26.4-27.0  GAP: cold. The Jack hangs on his strings; Kings frozen half-fallen, crowns at the top of their arcs
//     27.0  "hit": cut to a high angle ON the impact: he lands, four Kings lie flat on the mirror (FALLEN_KINGS),
//           a ring from each, the crowns clatter away - but one bounces his way
//     27.6  punch in: the crown lands on his head.  28.0 he strikes a king's pose in it.
//     28.4  "queens": he bows, the crown falls off and tumbles back onto its King; the four Queens walk out of the wall behind him
//   bar 9  "Xxxx xxxxxx xxxxx xxxxxx xxx x xxx-xxxxxx xxxx"
//     28.8  cut to a low frontal wide: four Queens stand behind the fallen Kings, a crown hovering over each
//     29.0 29.2  the crowns lift off and cross, pair by pair
//     29.6-30.2  GAP: cold. Four crowns hang in an arch over the Jack, who is in the air reaching for them
//     30.2  "six": he lands; every Queen spins once and comes round as the six of her suit; the crowns drop and are gone;
//           in the wall the real six of each suit turns its face away
//     30.8  two sixes of Mirrors drop in beside him: six in a row
//     31.2  "deal": dealt away, one card per frame, in a fan.
//     31.6  shrug: the house deals four new Queens into the empty slots, the sixes turn back: the wall is whole again.
// The Kings and Queens that leave the wall are this scene's own cards (the deck's are hidden meanwhile), so that
// nothing about the shared deck is changed: no face texture of a deck card is ever touched.
import * as THREE from "three";
import { at, kick, snare, gap, gapEnv } from "../core/time.js";
import { ease, span, lerp, clamp, fbm1, decay, ring, smooth, noise1 } from "../core/util.js";
import { Card, ONLY_UPRIGHT, ONLY_REFLECTION } from "../core/paper.js";
import { solve, figurePoint } from "../core/rig.js";
import { perform, featherLag, leap, leapPose } from "../core/choreo.js";
import { twinLag, cracks, gild, stringOn } from "../core/story.js";
import { Strings } from "../core/set.js";
import {
  B8, B9, HIT, SIX, JOIN, DEAL, RESTOCK, CATCH, CROWN_OFF, CROWN_HOME, GAG, KINGS, ROW, QCROWNS,
  kingAt, kingCrownAt, jackCrownAt, headTop, rowAt, queenCrownAt,
  bareCourtTexture, makeCrown, makeMark, makeFloorFx, place, makeDance,
} from "./s08_kings_parts.js";

const T0 = at(8), T1 = at(10), QUEENS = B8 + 2.8;   // 28.4: the Queens step out
const SHOCKS = [[HIT, 0.3], [SIX, 0.2], [JOIN, 0.26], [DEAL, 0.14], [RESTOCK, 0.1]];   // [time, how far the wall cards rock back (rad)]
const GROOVE = { bounce: 0.05, rate: 1, nod: 4 };
const CROWN_Z = 0.035;                               // the worn crown floats this far in front of the Jack's sheet
const RESTOCK_ORDER = [0, 2, 1, 3];                  // QS, QD, QH, QC: left, right, left, right; the last lands ON the kick

export default {
  id: "s08_kings", t0: T0, t1: T1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());
    // two sets of strings: the figure in the floor dances a sixteenth late, and its strings must follow IT
    this.strings = [ONLY_UPRIGHT, ONLY_REFLECTION].map((layer) => {
      const S = new Strings(stage, 4, { radius: 0.007 });
      for (const m of S.items) m.layers.set(layer);
      root.add(S.group);
      return S;
    });
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3();

    // the four Kings: this scene's own cards, with a second face that has lost its crown
    this.kings = KINGS.map((K) => {
      const card = new Card(stage, { face: kit.card(K.key), back: kit.back, mirrorDim: 0.8 });
      const crown = makeCrown(stage, "K"), mark = makeMark(stage);
      card.group.add(mark.group);                               // the mark rides on the card
      root.add(card.group, crown.group);
      crown.gain = 1.1;
      return { K, card, crown, mark, faces: [kit.card(K.key), bareCourtTexture(K.key)] };
    });
    // the crown the Jack tries on is two sheets: one for the upright world, one for the floor, because the twin
    // in the floor wears it a sixteenth late
    this.gag = ["upright", "reflection"].map((pass) => { const L = makeCrown(stage, "K"); L.show(pass); L.gain = 1.1; root.add(L.group); return L; });
    // the row: four Queens (bare-headed: their crowns hover) that come round as sixes, and two sixes of Mirrors
    this.row = ROW.map((R) => {
      const faces = [R.key ? bareCourtTexture(R.key) : kit.card(R.six), kit.card(R.six)];
      const card = new Card(stage, { face: faces[0], back: kit.back, mirrorDim: 0.8 });
      root.add(card.group);
      return { R, card, faces };
    });
    this.qcrowns = QCROWNS.map((Q) => { const crown = makeCrown(stage, "Q"); crown.gain = 1.1; root.add(crown.group); return { Q, crown }; });
    this.fx = makeFloorFx(stage); root.add(this.fx.group);

    this.dance = makeDance();
    // where the cap is at the moment the crown comes off (on his sheet; the twin passes the same point a sixteenth later)
    this.sitOff = headTop(leapPose(perform(this.dance, CROWN_OFF, GROOVE), leap(CROWN_OFF)));
    return root;
  },

  update(t, stage, kit) {
    const root = this.root;
    const g = gap(t), ge = gapEnv(t, 0.03, 0.03), lp = leap(t);
    stage.mirror.enabled = true; stage.mirror.gain = lerp(0.5, 0.4, ge);            // the warm world in the floor is kept quiet while the room is cold
    stage.twin = g;

    // ---- camera: five shots, cut on the landings and on the kicks that bring the crown and the Queens ----
    const dx = fbm1(t * 0.3, 5) * 0.14, dy = fbm1(t * 0.27, 9) * 0.05;
    const cam = stage.cam;
    cam.fov = 34;
    let focusY = 1.1;
    if (t < HIT) {                         // A  the widest shot of the film, advancing slowly
      const u = span(t, T0, HIT);
      cam.pos = [dx, 2.5 + dy, lerp(15.4, 13.7, u)]; cam.look = [0, 2.3, 0]; cam.aperture = 0.05;
    } else if (t < CATCH) {                // B  high angle: the Jack among four fallen Kings
      const u = ease.outCubic(span(t, HIT, CATCH));
      cam.pos = [dx + lerp(-0.3, 0.1, u), lerp(5.7, 5.3, u) + dy, lerp(9.7, 9.4, u)]; cam.look = [0, 0.7, 0.9]; cam.aperture = 0.04;
    } else if (t < B9) {                   // B2 punch in on the same axis: the boy in a King's crown, his twin a sixteenth behind;
      const u = span(t, CATCH, QUEENS), v = ease.inOutCubic(span(t, QUEENS, B9));    // it eases back as the Queens walk up behind him
      cam.pos = [dx * 0.6 + lerp(0.25, -0.1, u), 2.6 + dy + 0.1 * v, lerp(7.7, 7.35, u) + 0.75 * v]; cam.look = [0, 0.95 + 0.12 * v, 0]; cam.aperture = 0.035;
      focusY = 1.4;
    } else if (t < SIX) {                  // C  low angle: the Queens over their Kings, the crowns overhead
      const u = span(t, B9, SIX);
      cam.pos = [dx, 1.25 + dy, lerp(10.3, 9.5, u)]; cam.look = [0, 2.2, 0]; cam.aperture = 0.055;
    } else {                               // D  wide and a little high: six in a row; the deal sucks the camera in to the Jack alone
      const u = span(t, SIX, T1), v = ease.outCubic(span(t, DEAL, DEAL + 0.6));
      cam.pos = [dx, lerp(3.0, 2.0, v) + dy, lerp(12.7, 12.1, u) - 3.3 * v]; cam.look = [0, lerp(1.45, 1.25, v), 0]; cam.aperture = 0.06;
    }
    cam.focus = Math.hypot(cam.pos[0], cam.pos[1] - focusY, cam.pos[2]);

    // ---- hits ----
    const dDrop = t - T0, dHit = t - HIT, dCatch = t - CATCH, dTut = t - (B8 + 2.4), dSix = t - SIX, dJoin = t - JOIN, dDeal = t - DEAL, dStock = t - RESTOCK;
    const imp = (d, hl) => (d >= 0 ? decay(d, hl) : 0);
    const post = stage.post;
    post.shakeY = 0.016 * ring(dDrop + 0.028, 9, 0.07) + (dHit >= 0 ? 0.02 * ring(dHit + 0.028, 9, 0.065) : 0) + (dSix >= 0 ? 0.013 * ring(dSix + 0.028, 9, 0.06) : 0)
      + (dJoin >= 0 ? 0.011 * ring(dJoin + 0.028, 9, 0.06) : 0) + (dCatch >= 0 ? 0.007 * ring(dCatch + 0.028, 9, 0.05) : 0);
    post.shakeX = dDeal >= 0 ? 0.006 * ring(dDeal + 0.03, 11, 0.05) : 0;
    cam.roll = (dHit >= 0 ? 0.022 * ring(dHit + 0.04, 5.5, 0.09) : 0) + (dSix >= 0 ? -0.014 * ring(dSix + 0.04, 5.5, 0.09) : 0);
    post.zoom = 1 + 0.05 * imp(dDrop, 0.11) + 0.045 * imp(dHit, 0.09) + 0.03 * imp(dCatch, 0.08) + 0.03 * imp(dTut, 0.08) + 0.035 * imp(dSix, 0.09) + 0.025 * imp(dJoin, 0.08)
      + 0.02 * imp(dDeal, 0.07) + 0.016 * imp(dStock, 0.07);
    post.bloom = lerp(0.62 + 0.3 * kick(t) + 0.2 * snare(t) + 0.7 * imp(dDrop, 0.12) + 0.3 * imp(dHit, 0.1), 0.42, ge);
    post.exposure = lerp(1 + 0.3 * imp(dDrop, 0.1) + 0.08 * imp(dHit, 0.08), 0.92, ge);
    stage.uniforms.uFoilGain.value = 1 + 0.5 * imp(dDrop, 0.15);

    // ---- the room and the wall of cards ----
    const room = kit.use(kit.room, root);
    room.set(t, {
      rays: 1, glow: lerp(0.5, 0.15, ge), gain: lerp(0.92 + 0.4 * kick(t) + 0.22 * snare(t) + 0.5 * imp(dDrop, 0.15), 0.25, ge),
      beam: lerp(0.75 + 0.25 * kick(t), 0.3, ge), floor: lerp(0.55, 0.4, ge),
    });
    // (other scenes move, tint and scale parts of the shared room: put everything back)
    room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1); room.group.visible = true;
    room.wall.group.position.set(0, 7.5, -7.5); room.wall.group.rotation.set(0, 0, 0); room.wall.group.scale.set(1, 1, 1); room.wall.opacity = 1;
    room.floor.group.position.set(0, 0.002, -7.5);
    room.beam.group.position.set(0, 5, 0.3); room.beam.group.rotation.set(0, 0, 0); room.beam.group.scale.set(1, 1, 1);
    room.dust.points.position.set(0, 0, 0); room.dust.material.uniforms.uGain.value = 1.6;
    for (const L of [room.wall, room.floor, room.beam]) L.material.uniforms.uTint.value.set(1, 1, 1);
    const deck = kit.use(kit.deck, root);
    deck.group.visible = true; deck.group.position.set(0, 0, 0); deck.group.rotation.set(0, 0, 0); deck.group.scale.set(1, 1, 1);
    deck.base(t);
    for (const { K } of this.kings) deck.cards[deck.find(K.key)].group.visible = false;       // the Kings have left the wall for good
    // the wall steps back in the light once the court has come forward, so that the front row reads against it
    const wall = (t < QUEENS ? lerp(1, 0.8, span(t, T0 + 0.15, T0 + 0.5)) : 0.5) + 0.12 * kick(t);
    for (let i = 0; i < 56; i++) {
      const c = deck.cards[i], sl = deck.slot(i), late = 0.03 * sl.col + 0.018 * sl.row;
      c.face = kit.card(deck.keys[i]); c.material.uniforms.uTint.value.set(1, 1, 1);          // (other scenes swap faces and tint cards)
      c.gain = wall;
      // every landing sends a shiver through the audience, from the middle outward
      let sh = 0;
      for (const [th, amp] of SHOCKS) { const d = t - th - late; if (d > 0 && d < 0.7) sh += amp * ring(d, 4.2, 0.085); }
      if (sh) { c.group.rotation.x = -sh; c.group.position.z += Math.abs(sh) * 0.35; }
    }
    // the wall keeps the books. A Queen's slot is empty while she is out front; while her six stands on the table
    // the wall's own six of that suit turns its face away; on the last kick the house deals four new Queens in.
    this.row.forEach(({ R }, j) => {
      if (!R.key) return;
      const qc = deck.cards[deck.find(R.key)], G = qc.group, sl = deck.slot(deck.find(R.key));
      if (t >= QUEENS) {
        const land = RESTOCK - (3 - RESTOCK_ORDER[j]) / 30, dt = t - land;
        if (dt < -0.3) G.visible = false;
        else if (dt < 0) {                                   // in flight: dealt from above centre stage, as in the verse, but face-up
          const u = 1 + dt / 0.3, e = ease.outCubic(u);
          G.position.set(lerp(sl.side * 0.7, G.position.x, e), lerp(9.2, G.position.y, ease.outQuad(u)), lerp(1.4, G.position.z, e));
          G.rotation.set((1 - e) * 1.2, sl.ry + (1 - e) * sl.side * 2.6, (1 - e) * sl.side * 1.3);
        } else {                                             // home: it knocks back into the wall and glints
          G.position.z -= 0.22 * Math.abs(ring(dt, 4.5, 0.06)); qc.gain = wall + 0.5 * decay(dt, 0.1);
        }
      }
      const six = deck.cards[deck.find(R.six)];
      const away = ease.outCubic(span(t, SIX + 0.03 * j, SIX + 0.03 * j + 0.3)) - ease.inOutCubic(span(t, RESTOCK - 0.16, RESTOCK));
      if (away > 0) { six.group.rotation.y += Math.PI * away; six.group.position.z += 0.4 * Math.sin(Math.PI * away); }
    });

    // ---- the Jack (his pose first: the crown he tries on needs to know where his head is) ----
    const jack = kit.use(kit.jack, root);
    jack.group.visible = true; jack.group.rotation.set(0, 0, 0); jack.group.scale.set(1, 1, 1);
    for (const L of [jack.warm, jack.twin]) { L.opacity = 1; L.gain = 1; L.material.uniforms.uTint.value.set(1, 1, 1); }
    jack.group.position.set(0, lp.lift, 0);
    const lag = twinLag(t);
    const pose = leapPose(perform(this.dance, t, GROOVE), lp);
    if (dDrop < 0.25) pose.stretch = 1 + 0.07 * decay(dDrop, 0.06);                            // the drop snaps him open
    const twinPose = leapPose(perform(this.dance, t - lag, GROOVE, { seed: 9 }), lp);
    jack.set(pose, {
      twinPose, featherLag: featherLag(this.dance, t), twinFeatherLag: featherLag(this.dance, t - lag),
      cracks: cracks(t), gild: gild(t),
    });
    // strings: the upright set follows the figure that stands upright (in the gap that is the twin), the other the one in the floor
    this.strings.forEach((S, n) => {
      const P = (n === 0) === (g === 0) ? pose : twinPose, J = solve(P);
      ["wrL", "wrR", "crown", "chest"].forEach((name, i) => {
        const pt = figurePoint(P, J[name]);
        const a = this._a.set(pt[0], pt[1] + lp.lift, -0.02);                                   // behind his sheet: a string never crosses his face
        const q = 0.014 * noise1(t * 9 + i * 3.1, 20 + i) * (1 - g);                            // they tremble under the load (not in the held gap)
        S.set(i, a, this._b.set(a.x * 0.55 + q, 11, a.z), stringOn(i, t));
      });
    });

    // ---- Kings and their crowns ----
    for (const { K, card, crown, mark, faces } of this.kings) {
      const s = kingAt(K, t, deck.slot(deck.find(K.key)));
      place(card.group, s.pos, -s.tip, s.yaw, s.rock, s.scale);
      const mk = span(t, HIT, HIT + 0.15);                      // the mark bursts off on the hit
      mark.group.visible = mk < 1; mark.group.scale.setScalar(1 + 0.55 * ease.outCubic(mk)); mark.opacity = (1 - mk) * (1 - mk);
      const crownBack = K.i === GAG && t >= SIX;                // his crown came home (see the gag): from the next cut it is printed on him again
      card.face = faces[s.bare && !crownBack ? 1 : 0]; card.gain = 1 + 0.16 * s.flash;
      const c = K.i === GAG ? null : kingCrownAt(K, t);
      crown.group.visible = !!c;
      if (c) place(crown.group, c.pos, c.rot[0], c.rot[1], c.rot[2], c.scale);
    }
    // the crown the Jack tries on: upright it follows his head, in the floor it follows the twin's, a sixteenth late
    const chit = KINGS[GAG].chit, so = this.sitOff;
    const sitOff = { x: so.x, y: so.y, z: CROWN_Z, rot: so.rot };
    this.gag.forEach((L, n) => {
      const tt = n ? t - lag * smooth(span(t, chit, chit + 0.3)) : t;
      const h = headTop(n ? twinPose : pose);
      const c = tt < SIX - (n ? lag : 0) ? jackCrownAt(tt, { x: h.x, y: h.y + lp.lift, z: CROWN_Z, rot: h.rot }, sitOff) : null;
      L.group.visible = !!c;
      if (!c) return;
      place(L.group, c.pos, c.rot[0], c.rot[1], c.rot[2], c.scale, c.scale * (c.sy ?? 1));
      L.gain = 1.1 + 0.35 * imp(tt - CATCH, 0.07) + 0.3 * imp(tt - CROWN_HOME, 0.07);
    });
    // ---- the row: Queens / sixes, and the crowns they trade ----
    const rowState = this.row.map(({ R, card, faces }) => {
      const s = rowAt(R, t, R.key ? deck.slot(deck.find(R.key)) : null);
      card.group.visible = !!s;
      if (s) { place(card.group, s.pos, s.rot[0], s.rot[1], s.rot[2], s.sx, s.sy); card.face = faces[s.six ? 1 : 0]; card.gain = s.gain; }
      return s;
    });
    for (const { Q, crown } of this.qcrowns) {
      const c = queenCrownAt(Q, t, rowState[Q.j]);
      crown.group.visible = !!c;
      if (c) place(crown.group, c.pos, c.rot[0], c.rot[1], c.rot[2], c.scale);
    }
    this.fx.update(t);
  },
};
