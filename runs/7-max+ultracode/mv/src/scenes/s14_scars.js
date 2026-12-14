// S14 - bars 14-15 (44.8-51.2) - FAKE LOVE / EVERY SCAR
//
// Bar 14  "Xxxx xxxxx, xxxx xxxx xx xxxx, xxx xxx xxxx xxxx xxxxxx xxxx xx xxx"
//   44.8  kick: megaphone; the thirteen spades leave the wall and fan out behind him like a peacock's tail
//   45.0-45.4  the fan bristles on the hats; he calls the other way on 45.2
//   45.6-46.2  the long hole (cold): he hangs; every spade turns upside-down in its own plane: a heart with a stem
//   46.2  kick "louder": he lands; the false hearts flush red and swell 1.4x; 46.8 1.7x; 47.0 ("ape") 2.0x; they clap in pairs
//   47.2-47.6  the bass is gone again ("Every scar"): the hearts deflate and drop away, back into the wall;
//              the lens rushes in past them and lands CLOSE on him ON the kick at 47.6: the last card is
//              home and his hand is on the scar
// Bar 15  "Xxxxx xxxx xxx x xxxxxx xx xx, xxxxx X xxx x xxxxxxxx xx xx / I ain't perfect"
//   48.0  kick: the LOW two-shot: the mirror line across the middle, the Jack above, the twin below, the same size;
//         the twin's cracks fill with gold (kintsugi): glints run over his seams, and the same gold is poured
//         along the mirror line from under their feet (the court card's gold mirror line)
//   48.8-49.4  leap: the two part at the feet
//   49.4  kick "learning": a giant gold J on the right, its mirror image (an L) in cold silver on the left;
//         in the mirror the two trade metals; the seam shoots out to both edges of the frame
//   49.8, 50.0  the letters pulse;  50.4 shrug;  50.6 / 50.8 the left, then the right card block topples backward
//   51.2  bare room, the Jack proud on his four strings
import * as THREE from "three";
import { kick, gap } from "../core/time.js";
import { ease, span, lerp, clamp, fbm1, hash, decay, ring, springBounce, TAU } from "../core/util.js";
import { perform, featherLag, leap, leapPose } from "../core/choreo.js";
import { solve, figurePoint } from "../core/rig.js";
import { twinLag, cracks, gild, stringOn } from "../core/story.js";
import { Strings, makeDust } from "../core/set.js";
import { Card, PAL, ONLY_WARM, ONLY_TWIN, solidMaterial, solidMesh } from "../core/paper.js";
import { T, scarsDance, FAN_ORDER, paintSpadeFace, makeLetter, makeWords, makeSeam, makeGlint, makeGlow, seamPoints } from "./s14_scars_parts.js";

const N = 13, MID = 6;
const HALF_W = 0.5, HALF_H = 0.7;                 // half size of a card
const CLAPS = [T.landA, 46.4, 46.6, T.sw2, T.sw3];
const SHOUTS = [[T.t0, 1], [45.2, -1]];           // megaphone calls: [time, direction]
const DECK_DIM = 0.26;                            // the wall of cards behind the kintsugi two-shot
const SEAM_IN = 3.4, SEAM_OUT = 5.9;              // half length of the gold seam: poured to here, then off both sides of the frame
/** The seam's two ends [a, b] at time t: poured from under his feet while the cracks fill (it follows gild), held
 *  while he hangs, shot out to both edges ON the landing; each half is pulled back in when its card block goes. */
function seamEnds(t) {
  if (t < T.b15) return [0, 0];
  const g0 = gild(T.b15), g1 = (gild(Math.min(t, T.gapB)) - g0) / (gild(T.gapB) - g0);
  let half = SEAM_IN * g1 + 0.12 * span(t, T.gapB, T.landB);
  if (t >= T.landB) half = lerp(half, SEAM_OUT, ease.outCubic(span(t, T.landB, T.landB + 0.1)));
  return [-half * (1 - ease.inOutQuad(span(t, T.topL, T.topL + 0.3))), half * (1 - ease.inOutQuad(span(t, T.topR, T.topR + 0.3)))];
}
/** A value that is `amp` too big ON the hit and rings down to nothing: the pop of an impact. */
const pop = (dt, amp, hl = 0.045, f = 7) => (dt < 0 ? 0 : amp * Math.pow(0.5, dt / hl) * Math.cos(TAU * f * dt));

/** Size of the fan's cards (1 = a normal card): the swell of the false hearts. */
function swell(t) {
  if (t < T.landA) return 1;
  if (t < T.sw2) return 1.4 + pop(t - T.landA, 0.2);
  if (t < T.sw3) return 1.7 + pop(t - T.sw2, 0.18);
  return 2.0 + pop(t - T.sw3, 0.18);
}
/** Clap envelope: the pairs open a little before a hit, are together ON it, and spring apart. */
function clap(t) {
  let c = 0;
  for (const h of CLAPS) {
    if (t >= h) c = Math.max(c, decay(t - h, 0.06));
    else if (t > h - 0.13) c = Math.min(c, -0.45 * ease.inOutQuad((t - (h - 0.13)) / 0.13));
  }
  return c;
}

export default {
  id: "s14_scars", t0: T.t0, t1: T.t1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());
    // strings: one set on the warm figure, one on the twin (each shown only where its figure is drawn)
    this.strings = new Strings(stage, 4, { radius: 0.006 });
    this.stringsT = new Strings(stage, 4, { radius: 0.006 });
    for (const m of this.strings.items) m.layers.set(ONLY_WARM);
    for (const m of this.stringsT.items) m.layers.set(ONLY_TWIN);
    root.add(this.strings.group, this.stringsT.group);
    this.dance = scarsDance();
    this.faces = kit.deck.keys.map((key) => kit.card(key));       // the deck's own faces

    // the fan: thirteen cards of our own (the deck's spades are hidden while these are out of the wall)
    const deck = kit.deck;
    this.fan = FAN_ORDER.map((rank, j) => {
      const key = rank + "S", idx = deck.find(key);
      const card = new Card(stage, { face: kit.card(key), back: kit.card("back"), mirrorDim: 0.55 });
      root.add(card.group);
      return { j, key, idx, card, plain: kit.card(key), black: paintSpadeFace(rank, false), red: paintSpadeFace(rank, true) };
    });
    // the ribs of the fan: thin gold sticks from behind his belt out to every card
    this.ribs = new Strings(stage, N, { radius: 0.013, gain: 1.15 }); root.add(this.ribs.group);

    // the megaphone's sound: three arcs that leave his mouth
    const arcGeo = new THREE.RingGeometry(0.93, 1, 28, 1, -0.55, 1.1);
    this.arcs = [0, 1, 2].map(() => {
      const mat = solidMaterial(stage, { color: PAL.ivory, gain: 1.5, opacity: 0, mode: "add" });
      const mesh = solidMesh(arcGeo, mat); root.add(mesh);
      return { mesh, mat };
    });

    // the letters: a gold J on the right; on the left its mirror image - cold silver foil in the upright world,
    // gold in the mirror (the J's own reflection is cold: the two letters trade metals across the mirror line)
    this.J = makeLetter(stage, { mirror: false, look: "gold", opts: { mirrorDim: 0.7 } });
    this.Lcold = makeLetter(stage, { mirror: true, look: "cold", opts: { twin: 0 } }); this.Lcold.layer.show("warm");
    this.Lgold = makeLetter(stage, { mirror: true, look: "gold", opts: { twin: 0 } }); this.Lgold.layer.show("twin");
    root.add(this.J.pivot, this.Lcold.pivot, this.Lgold.pivot);

    // gold dust shaken loose when the letters are stamped in
    this.puff = makeDust(stage, { count: 260, box: [10.5, 3.3, 1.2], size: 0.06, seed: 7 });
    this.puff.points.position.set(0, 0, -1.0); this.puff.material.uniforms.uGain.value = 2.6; root.add(this.puff.points);

    this.words = makeWords(stage); root.add(this.words.group);

    // kintsugi: the gold bar poured along the mirror line (the court card's mirror line), its two molten heads,
    // and glints that run over the twin's seams while they fill
    this.seam = makeSeam(stage); root.add(this.seam.group);
    this.heads = [-1, 1].map(() => { const h = makeGlow(stage); const p = new THREE.Group(); p.add(h.group); root.add(p); return { layer: h, pivot: p }; });
    this.glints = Array.from({ length: 7 }, () => { const gl = makeGlint(stage); gl.show("twin"); root.add(gl.group); return gl; });
    return root;
  },

  update(t, stage, kit) {
    const bar15 = t >= T.b15, g = gap(t), lp = leap(t);

    // ------------------------------------------------------------------ camera
    const cam = stage.cam; cam.fov = 34;
    let closeIn = 0;
    const dx = fbm1(t * 0.23, 3) * 0.1, dy = fbm1(t * 0.2, 9) * 0.04;
    if (t < T.sw2) {
      // the peacock: starts low and close on the megaphone, then rises and pulls back as the tail opens
      // (the first frames hold on the megaphone; then the lens whips back to take in the whole tail)
      const u = ease.inOutCubic(span(t, T.t0 - 0.02, 45.42));
      const z = lerp(5.4, 11.6, u) + 0.25 * span(t, 45.42, T.landA) - 0.55 * ease.outCubic(span(t, T.landA, T.sw2));
      cam.pos = [dx - 0.8 * (1 - u), lerp(0.4, 1.8, u) + dy, z];
      cam.look = [0, lerp(1.5, 2.8, u), 0];
    } else if (!bar15) {
      // medium, from low down: the hearts loom over him. When they let go (47.2, the bass is gone) the lens rushes
      // in past the falling cards and lands CLOSE on him ON the kick at 47.6: the hand on the scar.
      const rel = ease.inOutCubic(span(t, T.drop + 0.02, T.home)), creep = span(t, T.home, T.b15), k = 1 - 0.65 * rel;
      cam.pos = [lerp(0.3, 0.4, rel) + dx * k, lerp(0.35, 1.5, rel) + dy * k, lerp(7.4 - 0.3 * ease.outCubic(span(t, T.sw3, T.sw3 + 0.2)), 3.2, rel) - 0.14 * creep];
      cam.look = [lerp(0, 0.05, rel), lerp(1.92, 1.55, rel), 0];
      closeIn = rel;
    } else {
      // the low two-shot: the lens almost on the mirror, looking level
      const wide = t >= T.gapB;
      const z = wide ? lerp(10.5, 9.7, ease.inOutQuad(span(t, T.gapB, T.t1))) : lerp(8.4, 8.05, span(t, T.b15, T.gapB));
      cam.pos = [dx * 0.5, 0.06, z]; cam.look = [dx * 0.3, 0.06, 0];
    }
    cam.aperture = bar15 ? 0.05 : lerp(0.04, 0.026, closeIn);
    cam.focus = Math.hypot(cam.pos[0], cam.pos[1] - 1.2, cam.pos[2]);

    // ------------------------------------------------------------------ light and post
    const k = kick(t), post = stage.post, gd = gild(t);
    stage.mirror.enabled = true; stage.mirror.gain = bar15 ? (g ? 0.7 : 0.9) : 0.5;      // (in the gap the warm half is the reflection: keep it quieter than the twin)
    stage.twin = g;
    // gold = bass: the gold sags when the bass leaves (45.2 and 47.2), and is gone in the cold gap
    const bassOut = Math.max(span(t, 45.2, 45.45) * (t < T.landA ? 1 : 0), span(t, T.drop, T.drop + 0.12) * (t < T.home ? 1 : 0));
    stage.uniforms.uFoilGain.value = (bar15 ? 1.2 + 0.4 * gd : 1) * lerp(1, 0.45, bassOut);
    post.exposure = (g ? 0.92 : 1) * lerp(1, 0.9, bassOut);
    post.bloom = (bar15 ? 0.62 : 0.55) + 0.3 * k;
    for (const h of [T.landA, T.landB]) {
      post.shakeY += ring(t - h, 11, 0.05) * 0.012;
      post.zoom += 0.03 * decay(t - h, 0.07);
      post.bloom += 0.2 * decay(t - h, 0.1);
    }
    for (const h of [T.sw2, T.sw3, T.home, T.topL, T.topR]) { post.zoom += 0.014 * decay(t - h, 0.06); post.shakeY += ring(t - h, 12, 0.04) * 0.005; }

    // the shared kit objects keep whatever the last scene did to them: put everything back
    const room = kit.use(kit.room, this.root);
    room.group.visible = true; room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1);
    room.wall.group.position.set(0, 7.5, -7.5); room.wall.group.rotation.set(0, 0, 0); room.wall.group.scale.set(1, 1, 1); room.wall.opacity = 1;
    room.floor.group.position.set(0, 0.002, -7.5);
    room.beam.group.position.set(0, 5, 0.3); room.beam.group.rotation.set(0, 0, 0); room.beam.group.scale.set(1, 1, 1);
    room.dust.points.position.set(0, 0, 0); room.dust.material.uniforms.uGain.value = 1.6;
    for (const S of [room.wall, room.floor, room.beam]) S.material.uniforms.uTint.value.set(1, 1, 1);
    const wallGain = g ? 0.22 : lerp(bar15 ? 0.5 : 0.85, 0.4, bassOut) + (bar15 ? 0.15 : 0.3) * k;
    room.set(t, { rays: 1, gain: wallGain, beam: g ? 0.25 : bar15 ? 0.6 : 0.5, words: false, glow: 0.3 });

    // ------------------------------------------------------------------ the deck
    const deck = kit.use(kit.deck, this.root);
    deck.group.position.set(0, 0, 0); deck.group.rotation.set(0, 0, 0); deck.group.scale.set(1, 1, 1);
    deck.base(t);
    for (let i = 0; i < 56; i++) {
      const s = deck.slot(i), c = deck.cards[i], h = s.side < 0 ? T.topL : T.topR;
      c.face = this.faces[i]; c.material.uniforms.uTint.value.set(1, 1, 1);          // (other scenes swap faces and tint cards)
      // the wall steps back: dim behind the fan (until the spades are home), and dim behind the kintsugi two-shot
      c.gain = t < T.home ? 0.32 : bar15 ? (g ? DECK_DIM * 0.62 : DECK_DIM + 0.45 * decay(t - h, 0.07)) : 0.62;
      if (t < h) continue;
      // bar 15: the block topples backward about its foot line, column after column, and is gone
      const u = clamp((t - h - s.col * 0.012) / 0.3);
      const a = (0.1 * span(t, h, h + 0.02) + 0.9 * ease.inQuad(u)) * Math.PI / 2;      // a jolt on the kick, then the fall
      const y = s.pos[1], fade = span(u, 1, 0.6);
      c.group.position.set(s.pos[0], Math.max(0.012, y * Math.cos(a)), s.pos[2] - y * Math.sin(a));
      c.group.rotation.set(-a, s.ry, 0);
      c.opacity = fade; c.group.visible = fade > 0.01;
    }

    // ------------------------------------------------------------------ the fan of spades
    const out = t < T.home;                               // our cards are out of the wall
    const sw = swell(t), cl = clap(t), hearts = t >= T.landA;
    const spread = springBounce(t - (T.t0 - 0.03), 19, 0.45);
    let bristle = 0, puff = 0;
    for (const h of T.bristle) { bristle += ring(t - h, 14, 0.055); puff += decay(t - h, 0.07); }
    const R = 2.5 + 0.3 * (sw - 1) + 0.2 * puff;
    const py = 1.32 + 0.5 * (sw - 1), zf = -1.75 + 0.5 * (sw - 1);
    const st = [];
    let need = 0;
    for (const f of this.fan) {
      const j = f.j, d = j - MID, ad = Math.abs(d);
      // clap: neighbours lean together in pairs (the Ace in the middle has no partner: it throbs)
      const pairDir = d === 0 ? 0 : (d < 0 ? (j % 2 === 0 ? 1 : -1) : ((j - 7) % 2 === 0 ? 1 : -1));
      const je = j + (hearts ? pairDir * 0.4 * cl : 0);
      const th = (90 - (je - MID) * (98 / MID) * spread) * Math.PI / 180;     // 188 deg .. -8 deg
      const s = sw * (d === 0 && hearts ? 1 + 0.07 * Math.max(0, cl) : 1);
      // the turn in the gap: a wave from the Ace outward, each card a half-turn in its own plane
      const turn = Math.PI * ease.outBack(span(t, T.gapA + ad * 0.036, T.gapA + ad * 0.036 + 0.22), 1.3);
      const flutter = 0.014 * Math.sin(t * 5.2 + j * 0.9) + bristle * 0.17 * (j % 2 ? 1 : -1) * (0.6 + 0.4 * hash(j, 3));
      const rz = th - Math.PI / 2 + turn + flutter;
      const Rj = R + 0.03 * Math.sin(t * 3.7 + j * 1.7) + 0.08 * puff * (j % 2 ? 1 : -1);
      const x = Math.cos(th) * Rj, y = py + Math.sin(th) * Rj;
      const ext = s * (HALF_H * Math.abs(Math.cos(rz)) + HALF_W * Math.abs(Math.sin(rz)));
      need = Math.max(need, 0.05 - (y - ext));
      st.push({ x, y, z: zf - ad * 0.014 + Math.max(0, cl) * 0.1 * (pairDir ? 1 : 0), rz, s, th, ad });
    }
    for (const f of this.fan) {
      const o = st[f.j], c = f.card, grp = c.group, homeCard = deck.cards[f.idx].group, hs = deck.slot(f.idx);
      grp.visible = out;
      if (!out) continue;
      homeCard.visible = false;
      const fx = o.x, fy = o.y + need, fz = o.z;
      const rxFan = -0.09, ryFan = -0.16 * Math.cos(o.th);
      c.twin = 1; c.opacity = 1;
      let face = hearts ? f.red : f.black, gain = 1;
      if (t < T.drop) {
        // fly out of the wall slot, one turn about the long axis on the way (the face changes behind its back)
        const d0 = T.t0 - 0.11 + o.ad * 0.011, u = clamp((t - d0) / 0.3), e = ease.outCubic(u), arc = Math.sin(Math.PI * u);
        grp.position.set(lerp(hs.pos[0], fx, e), lerp(hs.pos[1], fy, e) + arc * 0.25, lerp(hs.pos[2], fz, e) + arc * 0.9);
        const spin = (1 - e) * (hs.ry + hs.side * TAU);
        grp.rotation.set(rxFan * e, ryFan * e + spin, o.rz * ease.inOutCubic(u));
        grp.scale.setScalar(o.s);
        if (1 - e > 0.5) face = f.plain;
        gain = g ? 0.9 : 0.96 + 0.14 * decay(t - T.landA, 0.08) + (hearts ? 0.1 * Math.max(0, cl) : 0) + 0.05 * puff;
      } else {
        // drop away: the hearts deflate, sink, and are sucked back into their slots; the last ones are home on the kick
        const a1 = T.home - (MID - o.ad) * 0.012, d0 = T.drop + (MID - o.ad) * 0.005, u = clamp((t - d0) / (a1 - d0));
        const eh = ease.inCubic(u), es = ease.inOutCubic(u);
        const hx = homeCard.position.x, hy = homeCard.position.y, hz = homeCard.position.z;
        const sNow = lerp(o.s, 1, ease.outCubic(u));
        const sink = Math.sin(Math.PI * Math.pow(u, 0.62)) * (0.5 + 0.28 * fy);
        grp.position.set(lerp(fx, hx, eh), Math.max(lerp(fy, hy, eh) - sink, 0.05 + sNow * 0.87), lerp(fz, hz, eh));
        const target = o.rz > Math.PI ? TAU : 0;                              // unwind the upside-down turn the short way
        grp.rotation.set(lerp(rxFan, 0, eh) - Math.sin(Math.PI * u) * 0.75, lerp(ryFan, hs.ry, eh) + hs.side * TAU * es, lerp(o.rz, target, es));
        grp.scale.setScalar(sNow);
        if (es > 0.5) face = f.plain;
        gain = lerp(0.8, 0.5, u);
        if (u >= 1) { grp.visible = false; homeCard.visible = true; }
      }
      c.face = face; c.gain = gain;
      const blush = decay(t - T.landA, 0.12) * (t < T.drop ? 1 : 0);              // the flush: the stock itself goes red for a moment
      c.material.uniforms.uTint.value.set(1, 1 - 0.3 * blush, 1 - 0.34 * blush);
    }
    // the ribs shoot out from behind his belt as the cards fly in, and are pulled back in when the hearts let go
    const ribLen = ease.outCubic(span(t, T.t0 - 0.02, T.t0 + 0.2)) * (1 - ease.inCubic(span(t, T.drop, T.drop + 0.16)));
    const pv = new THREE.Vector3(0, py + need, zf - 0.12);
    for (const f of this.fan) {
      const o = st[f.j], len = Math.max(0, R - HALF_H * o.s * 0.5) * ribLen;
      this.ribs.set(f.j, pv, new THREE.Vector3(Math.cos(o.th) * len, py + need + Math.sin(o.th) * len, zf - 0.12), out && ribLen > 0.01);
    }

    // ------------------------------------------------------------------ FAKE LOVE
    const W = this.words;
    const nWords = t < T.fake || t >= T.sw2 ? 0 : t < T.love ? 1 : 2;
    W.group.visible = nWords > 0;
    if (nWords) {
      W.set(nWords, hearts ? "red" : "cold");
      W.show(hearts ? "both" : "twin");
      W.gain = hearts ? 1.05 + 0.5 * decay(t - T.landA, 0.1) : 1.3;
      const sc = hearts ? 1 + pop(t - T.landA, 0.06) : 1;
      W.group.position.set(0, hearts ? 5.4 : 5.1, -1.3); W.group.scale.set(sc, sc, 1);
    }

    // ------------------------------------------------------------------ the letters
    const letters = t >= T.landB;
    for (const [L, h, pulseT, x] of [[this.J, T.topR, T.p2, 3.35], [this.Lcold, T.topL, T.p1, -3.35], [this.Lgold, T.topL, T.p1, -3.35]]) {
      const P = L.pivot;
      P.visible = letters;
      if (!letters) continue;
      const u = clamp((t - h) / 0.3), a = t < h ? 0 : (0.1 + 0.9 * ease.inQuad(u)) * Math.PI / 2;      // tips back with its block
      const s = 1 + pop(t - T.landB, 0.09, 0.06, 6) + 0.06 * decay(t - pulseT, 0.07);
      P.position.set(x, 0, -1.25); P.rotation.set(-a, 0, 0); P.scale.set(s, s, 1);
      const base = L === this.Lgold ? 0.85 : L === this.Lcold ? 0.62 : 0.95;
      L.layer.gain = (base * (1 + 0.16 * decay(t - T.landB, 0.09) + 0.4 * decay(t - pulseT, 0.09))) * (t < h ? 1 : lerp(0.5, 0.2, u));
      L.layer.opacity = t < h ? 1 : span(u, 1, 0.55);
      if (t >= h && u >= 1) P.visible = false;
    }

    // ------------------------------------------------------------------ kintsugi: the seam on the mirror line
    const [sa, sb] = seamEnds(t);
    this.seam.reveal(sa, sb);
    this.seam.gain = 1 + 0.7 * decay(t - T.landB, 0.1) + 0.35 * decay(t - T.p1, 0.08) + 0.35 * decay(t - T.p2, 0.08);
    const dt = 1 / 240, [pa, pb] = seamEnds(t - dt);
    [[sa, (pa - sa) / dt], [sb, (sb - pb) / dt]].forEach(([x, v], i) => {
      const H = this.heads[i], on = clamp(Math.abs(v) / 5) * (sb - sa > 0.02 ? 1 : 0);
      H.pivot.visible = on > 0.02;
      H.pivot.position.set(x, 0, -0.05); H.pivot.scale.set(0.24 + 0.14 * on, 0.3 + 0.14 * on, 1);
      H.layer.gain = 0.95 * on;
    });

    const dustAmt = letters ? clamp(decay(t - T.landB, 0.2) + 0.6 * decay(t - T.p1, 0.14) + 0.6 * decay(t - T.p2, 0.14)) : 0;
    this.puff.material.uniforms.uAmount.value = dustAmt; this.puff.points.visible = dustAmt > 0.01;

    // ------------------------------------------------------------------ the Jack and his twin
    const jack = kit.use(kit.jack, this.root);
    jack.group.position.set(0, lp.lift, 0); jack.group.rotation.set(0, 0, 0); jack.group.scale.set(1, 1, 1); jack.group.visible = true;
    for (const L of [jack.warm, jack.twin]) { L.opacity = 1; L.gain = 1; L.material.uniforms.uTint.value.set(1, 1, 1); }
    const G = bar15 ? { bounce: 0.03, rate: 1, nod: 2 } : { bounce: 0.05, rate: 1, nod: 3 }, lag = twinLag(t);
    const pose = leapPose(perform(this.dance, t, G), lp);
    const twinPose = leapPose(perform(this.dance, t - lag, G, { seed: 9 }), leap(t - lag));
    jack.set(pose, { twinPose, featherLag: featherLag(this.dance, t), twinFeatherLag: featherLag(this.dance, t - lag), cracks: cracks(t), gild: gd });
    // four strings from wrists, cap and chest up into the dark - on him, and on the twin's own (late) pose.
    // The wrist and belt strings are tied on at the back of the paper, so that a hand held to the mouth or the
    // chest does not draw a line across his face.
    const Jt = solve(twinPose), v = new THREE.Vector3();
    ["wrL", "wrR", "crown", "chest"].forEach((n, i) => {
      const zs = n === "crown" ? 0 : -0.014;
      const p = this.root.worldToLocal(jack.world(n)); p.z += zs;
      this.strings.set(i, p, new THREE.Vector3(p.x * 0.55, 10, p.z), stringOn(i, t));
      const q = figurePoint(twinPose, Jt[n]);
      const pt = this.root.worldToLocal(jack.group.localToWorld(v.set(q[0], q[1], zs))).clone();
      this.stringsT.set(i, pt, new THREE.Vector3(pt.x * 0.55, 10, pt.z), stringOn(i, t));
    });

    // kintsugi: glints run over the twin's seams while the gold fills them (one every 0.1 s, each seam in turn),
    // all of them at once on the landing at 49.4, and now and then afterwards
    const sp = seamPoints(Jt), CYC = 0.7, LIFE = 0.3;
    this.glints.forEach((gl, i) => {
      let a = 0;
      const ph = t - 47.4 - ((i * 3) % 7) * 0.1;
      if (ph >= 0) {
        const n = Math.floor(ph / CYC), age = ph - n * CYC;
        const keep = t < T.landB ? 1 : hash(n, i, 4) < 0.45 ? 0.7 : 0;
        if (age < LIFE) a = Math.sin(Math.PI * age / LIFE) * keep * (0.75 + 0.5 * hash(n, i, 2));
      }
      if (i % 2 === 0) a = Math.max(a, 1.05 * decay(t - T.landB, 0.09) * (t < T.landB + 0.4 ? 1 : 0));
      gl.group.visible = a > 0.02 && gd > 0.01;
      if (!gl.group.visible) return;
      const q = figurePoint(twinPose, sp[i]), sc = 0.25 + 0.45 * a;
      gl.group.position.set(q[0], lp.lift + q[1], 0.03);
      gl.group.rotation.z = 0.2 + 0.5 * hash(i, 9) + t * 0.9;
      gl.group.scale.set(sc, sc, 1);
      gl.gain = 1.25 * Math.min(1.2, a);
    });

    // the megaphone's sound: three arcs leave his mouth on each call
    const Jw = jack.joints;
    for (let i = 0; i < 3; i++) {
      const A = this.arcs[i];
      let on = false;
      for (const [h, dir] of SHOUTS) {
        const u = (t - h - i * 0.07) / 0.4;
        if (u < 0 || u >= 1) continue;
        on = true;
        const c = Math.cos(Jw.headA), s = Math.sin(Jw.headA), mx = 0.1 * pose.face, my = 0.064;
        const m = figurePoint(pose, [Jw.neck[0] + mx * c - my * s, Jw.neck[1] + mx * s + my * c]);
        const r = lerp(0.22, 1.5, ease.outCubic(u));
        A.mesh.position.set(m[0], m[1] + lp.lift, 0.04);
        A.mesh.rotation.set(0, 0, dir > 0 ? 0.2 : Math.PI - 0.2);
        A.mesh.scale.set(r, r, 1);
        A.mat.uniforms.uOpacity.value = Math.pow(1 - u, 1.4);
      }
      A.mesh.visible = on;
    }
  },
};
