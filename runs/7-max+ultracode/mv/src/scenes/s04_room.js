// S04 - bars 4-7 (12.8-25.6) - X XXXX XXXX XX XXXX
// The card has opened into the gold room. The Jack hangs from four gold strings and performs for the deck: one small
// isolated move on every hat tick, and on every snare the strings yank him into a jumping-jack shape. His
// reflection in the mirror floor is the cold twin, half a beat late (with strings of its own). One card is dealt
// on every tick.
//   bar 4  WIDE, pushing in: the sunburst switches on; footwork with the late twin
//   bar 5  FULL: the deal is a tally - a gold numeral on the wall counts the cards, his forearm is the ratchet
//   bar 6  TWO-SHOT: Mama, the Queen of Mirrors, flies out of the wall and plants herself at his shoulder;
//          "don't" = her card snaps upright, palm out; then the deck applauds and he dances for it anyway
//   bar 7  the applause stops dead, Mama turns her back and goes home, one last yank - and on the last hat (23.8)
//          the strings let go. 1.8 s of stillness; the four Kings are marked in red.
import * as THREE from "three";
import { snare, since, SNARES } from "../core/time.js";
import { ease, span, lerp, fbm1, decay, ring, keys } from "../core/util.js";
import { featherLag } from "../core/choreo.js";
import { twinLag, cracks, gild, stringOn } from "../core/story.js";
import { Layer, PAL, CARD_W, CARD_H, CARD_R } from "../core/paper.js";
import { paintCourtCard } from "../core/cards.js";
import {
  T0, T1, STILL, tickIndex, tickAge, tk, jackDance, jackPose, mamaDance, mamaPose,
  PuppetStrings, ONLY_WARM, ONLY_TWIN, jointOf,
} from "./s04_room_parts.js";

const PI = Math.PI;
const FLASH = [1.0, 0.78, 0.42];
const STRING_JOINTS = ["wrL", "wrR", "crown", "chest"];
const MARK_T = [24.8, 25.0, 25.2, 25.4], MARK_KEYS = ["KS", "KH", "KD", "KC"];
// Mama
const M_OUT = 18.4, M_LAND = 19.2, M_STOP = 20.0, M_TURN = 22.4, M_HOME = 23.2;
const M_STAND = [-2.25, 0.02, -0.55], M_SCALE = 2.3;
const CLAP0 = 20.8, CLAP1 = 22.4;

// ---- camera: five shots, cut on the bar line and on snares -----------------------------------------------------
function camera(t, cam, post) {
  const dx = fbm1(t * 0.25, 3) * 0.12, dy = fbm1(t * 0.2, 5) * 0.05;
  let ap = 0.035;
  if (t < 16.0) {                      // A: WIDE establishing shot, pushing in and tilting down until the frame holds him AND his shadow
    const u = span(t, T0, 16.0), e = ease.outCubic(u);
    cam.pos = [lerp(-1.1, 0.25, ease.inOutCubic(u)) + dx, lerp(1.9, 1.25, e) + dy, lerp(14.4, 9.0, e)];
    cam.look = [0, lerp(2.4, 0.3, e), 0];
    ap = 0.03;
  } else if (t < 18.4) {               // B: MEDIUM-FULL from his left, low: the numeral stands over him, the counting forearm is the action
    const u = span(t, 16.0, 18.4);
    cam.pos = [lerp(-2.5, -2.15, u) + dx, 0.95 + dy, lerp(8.0, 7.5, u)];
    cam.look = [0.3, 2.05, 0];
  } else if (t < 21.6) {               // C: two-shot from his side: the Jack and Mama
    const u = span(t, 18.4, 21.6);
    cam.pos = [lerp(1.7, 1.2, u) + dx, 1.3 + dy, lerp(7.3, 6.7, u)];
    cam.look = [-1.2, 1.62, -0.2];
    post.zoom = 1 + 0.03 * decay(t - M_STOP, 0.12) * (t >= M_STOP ? 1 : 0);
  } else if (t < 23.2) {               // D: WIDE and low: the whole house
    const u = span(t, 21.6, 23.2);
    cam.pos = [lerp(0.8, 0.4, u) + dx, 0.6 + dy, lerp(11.0, 11.5, u)];
    cam.look = [0, 2.2, -1];
    ap = 0.03;
  } else {                             // E: FULL -> MEDIUM. It rushes in on the last yank and the collapse, then only creeps through the
    const a = t - 23.2;                //    stillness, tilting up along the slack strings to the wall of eyes (the shadow goes limp half a beat late).
    const z = 6.9 + 2.5 * Math.exp(-a / 0.7) - 0.3 * a, p = (9.4 - z) / 3.139;
    cam.pos = [dx * 0.25, lerp(1.3, 0.75, p), z];
    cam.look = [0, lerp(0.55, 1.55, ease.inOutCubic(span(t, 23.9, 25.3))), 0];
    ap = lerp(0.035, 0.05, span(t, STILL, 25.0));      // the wall of eyes softens behind him
  }
  cam.fov = 34; cam.aperture = ap;
  cam.focus = Math.hypot(cam.pos[0], cam.pos[1] - 1.2, cam.pos[2]);
}

/** The tally: the numeral n and n strokes under it, struck through in fives. */
function paintCount(L, n) {
  L.draw((g) => {
    L.text(String(n), 0.07, 0.11, 2.0, { color: PAL.gold, spacing: 0.14 });
    const sp = 0.105, gp = 0.24, h = 0.3, y0 = -1.02, full = Math.floor(n / 5), rest = n % 5;
    let x = -(full * (3 * sp + gp) - gp + (rest ? gp + (rest - 1) * sp : 0)) / 2;
    g.strokeStyle = PAL.gold; g.lineCap = "round"; g.lineWidth = 0.036;
    const line = (x0, ya, x1, yb) => { g.beginPath(); g.moveTo(x0, ya); g.lineTo(x1, yb); g.stroke(); };
    for (let k = 0; k < full; k++) {
      for (let j = 0; j < 4; j++) line(x + j * sp, y0, x + j * sp, y0 + h);
      line(x - 0.07, y0 + 0.05, x + 3 * sp + 0.07, y0 + h - 0.05);
      x += 3 * sp + gp;
    }
    for (let j = 0; j < rest; j++) line(x + j * sp, y0, x + j * sp, y0 + h);
  });
}

export default {
  id: "s04_room", t0: T0, t1: T1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());
    this.dance = jackDance();
    this.mamaDance = mamaDance();
    // two sets of strings: his own, and the twin's (seen only in the mirror, half a beat late)
    this.strings = new PuppetStrings(stage, 4, ONLY_WARM); root.add(this.strings.group);
    this.stringsTwin = new PuppetStrings(stage, 4, ONLY_TWIN); root.add(this.stringsTwin.group);

    // Mama: a live Queen of Mirrors card that takes the place of the deck's card while she is out of her slot
    this.mama = new Layer(stage, { w: CARD_W, h: CARD_H, pxW: 732, pxH: 1024, round: CARD_R, edge: 0.35, lit: 0.85,
      mapBack: kit.back, backMode: 1, mirrorDim: 0.55 });
    this.mama.group.position.y = CARD_H / 2;
    this.mamaPivot = new THREE.Group(); this.mamaPivot.add(this.mama.group); root.add(this.mamaPivot);
    this._mamaKey = "";
    // the ring her card throws on the mirror when it lands
    this.ring = new Layer(stage, { w: 8, h: 8, pxW: 512, pxH: 512, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.ring.mesh.rotation.x = -PI / 2; this.ring.group.position.set(M_STAND[0], 0.005, M_STAND[2]); this.ring.show("upright");
    root.add(this.ring.group); this._ringKey = "";

    // the tally of bar 5: a big foil numeral on the wall and one stroke per card under it, struck through in fives
    this.count = new Layer(stage, { w: 7.2, h: 3.6, pxW: 1440, pxH: 720, mode: "alpha", lit: 0 });
    this.count.group.position.set(0, 3.75, -1.3); root.add(this.count.group); this._countKey = -1;

    // the one cone of light that is left on him in the silence
    // a narrow cone with a visible edge (a sheet just behind him) and its pool on the floor
    this.spot = new Layer(stage, { w: 3.4, h: 10.5, pxW: 256, pxH: 790, mode: "add", lit: 0, foil: 0, twin: 0.85 });
    this.spot.drawPx((g, W, H) => {
      for (let y = 0; y < H; y += 2) {
        const u = y / H, half = (0.05 + 0.43 * u) * W, a = 0.3 * (1 - 0.5 * u) * Math.min(1, u * 8) * (0.45 + 0.55 * Math.min(1, (1 - u) * 14));   // fades where it meets the floor
        const gr = g.createLinearGradient(W / 2 - half, 0, W / 2 + half, 0);
        gr.addColorStop(0, "rgba(255,220,160,0)"); gr.addColorStop(0.2, `rgba(255,220,160,${a * 0.72})`); gr.addColorStop(0.5, `rgba(255,220,160,${a})`);
        gr.addColorStop(0.8, `rgba(255,220,160,${a * 0.72})`); gr.addColorStop(1, "rgba(255,220,160,0)");
        g.fillStyle = gr; g.fillRect(W / 2 - half, y, half * 2, 2);
      }
    });
    this.spot.group.position.set(0, 5.25, -0.4); root.add(this.spot.group);
    this.pool = new Layer(stage, { w: 5.2, h: 5.2, pxW: 256, pxH: 256, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.pool.drawPx((g, W, H) => {
      const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
      gr.addColorStop(0, "rgba(255,214,150,0.34)"); gr.addColorStop(0.45, "rgba(255,214,150,0.2)"); gr.addColorStop(0.62, "rgba(255,214,150,0.05)"); gr.addColorStop(1, "rgba(255,214,150,0)");
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    this.pool.mesh.rotation.x = -PI / 2; this.pool.group.position.set(0, 0.006, 0); this.pool.group.scale.set(1, 1, 0.8); this.pool.show("upright");
    root.add(this.pool.group);
    this._p = new THREE.Vector3(); this._top = new THREE.Vector3();

    // the marks on the four Kings: a thin red outline each
    this.marks = MARK_KEYS.map(() => {
      const L = new Layer(stage, { w: 1.4, h: 1.8, pxW: 420, pxH: 540, mode: "alpha", lit: 0, foil: 0 });
      L.show("upright");                                  // the marks are not mirrored: nothing answers them in the floor
      L.draw((g) => {
        const w = CARD_W + 0.01, h = CARD_H + 0.01, r = 0.085;     // drawn ON the card's rim: the ivory edge turns red, and two marks never merge
        g.strokeStyle = PAL.red; g.lineWidth = 0.036; g.lineJoin = "round";
        g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.stroke();
      });
      root.add(L.group);
      return L;
    });
    return root;
  },

  update(t, stage, kit) {
    const root = this.root, ti = tickIndex(t), tick = tk(t), still = t >= STILL;
    const sn = snare(t);
    const dim = t < STILL ? 0 : 0.42 + 0.58 * ease.outCubic(span(t, STILL, STILL + 0.9));     // the last hat throws a switch; then the lights sink with the silence

    stage.mirror.enabled = true; stage.mirror.gain = 0.5;
    stage.twin = 0;
    camera(t, stage.cam, stage.post);
    stage.post.fade = 1 - span(t, T0, T0 + 0.25); stage.post.fadeColor = FLASH;      // the gold flash of the cut
    stage.post.bloom = 0.6 + sn * 0.35;
    stage.post.zoom *= 1 + 0.012 * sn;                                  // every yank tugs the frame a little
    stage.post.exposure = lerp(1, 0.94, dim);
    stage.post.vignette = lerp(0.32, 0.5, dim);
    const goldHit = t >= 15.2 ? decay(t - 15.2, 0.22) : 0;              // "x xxxx xxxx xx XXXX": on the snare under the word every foil in the room flares
    stage.uniforms.uFoilGain.value = lerp(1, 0.72, dim) + 0.6 * goldHit;
    stage.post.bloom += 0.25 * goldHit;

    // ---- the room ----
    const counting = t >= 16.0 && t < 18.25;
    this.count.group.visible = counting;
    if (counting) {
      const n = Math.min(ti, 26) + 1, out = t >= 18.0;                 // n = cards landed so far; on "told" the count goes out like a bulb
      if (n !== this._countKey) { this._countKey = n; paintCount(this.count, n); }
      this.count.gain = out ? 0.72 + 1.6 * decay(t - 18.0, 0.04) : 0.72 + 0.3 * tick;
      this.count.opacity = out ? decay(t - 18.0, 0.055) : 1;
      this.count.group.scale.setScalar(out ? 1 : 1 + 0.045 * tick);
    }
    const clapping = t >= CLAP0 && t < CLAP1;
    let wallGain = 0.8 + 0.25 * sn + 0.08 * tick;
    wallGain += 0.45 * goldHit;
    if (counting) wallGain *= 0.6;
    if (clapping) wallGain += 0.14 * tick;
    if (t >= CLAP1) wallGain *= 0.82;                                   // the applause is gone: the room holds its breath
    wallGain = lerp(wallGain, 0.09, dim);
    const room = kit.use(kit.room, root);
    room.group.visible = true; room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1);
    room.set(t, {
      rays: ease.outCubic(span(t, T0, T0 + 1.0)), arch: span(t, T0 + 0.15, T0 + 0.7), flutes: span(t, T0 + 0.45, T0 + 1.05), gain: wallGain, floor: lerp(t < 16.0 ? 0.36 : 0.55, 0.22, dim),
      beam: lerp(0.5 * ease.outCubic(span(t, T0, T0 + 0.8)), 0.1, dim), dust: lerp(1, 0.6, dim), words: false, ripple: false,
    });
    this.spot.group.visible = dim > 0.001; this.spot.gain = 1.5 * dim;
    this.pool.group.visible = dim > 0.001; this.pool.gain = 1.1 * dim;

    // ---- the deck ----
    const deck = kit.use(kit.deck, root);
    deck.group.visible = true; deck.group.position.set(0, 0, 0); deck.group.rotation.set(0, 0, 0); deck.group.scale.set(1, 1, 1);
    deck.base(t, { faceUp: false, pulse: 0 });
    const clapK = clapping ? lerp(0.7, 1, span(t, CLAP0, 21.6)) : 0;
    const wind = clapping && t < CLAP1 - 0.2 ? ease.inQuad(span(tickAge(t), 0.1, 0.2)) : 0;     // they open before each clap
    for (let i = 0; i < 56; i++) {
      const c = deck.cards[i], g = c.group, s = deck.slots[i], dt = t - deck.dealTime(i);
      if (dt < 0) continue;
      let gain = lerp(1, 0.56, dim) + (dt < 0.4 ? 0.9 * decay(dt, 0.06) : 0);                 // a glint as it lands: the tally
      if (clapK > 0 && dt > 0.2) {
        const dir = (s.col % 2 === 0 ? 1 : -1) * s.side, a = clapK * (0.75 + 0.5 * ((i * 7) % 5) / 4);
        g.rotation.z = -dir * (0.2 * tick - 0.1 * wind) * a;
        g.position.x += dir * (0.07 * tick - 0.04 * wind) * a;
        g.position.z += 0.1 * tick * a;
        gain += 0.35 * tick * a;
      }
      c.gain = gain;
    }

    // ---- Mama ----
    const qi = deck.find("QE"), qs = deck.slots[qi], out = t >= M_OUT && t < M_HOME;
    this.mamaPivot.visible = out; this.ring.group.visible = false;
    if (out) {
      deck.cards[qi].group.visible = false;
      const home = [qs.pos[0], qs.pos[1] - CARD_H / 2, qs.pos[2]], homeRy = qs.ry + PI, standRy = 2 * PI + 0.32;
      let pos, ry, rz, sc, sy = 1;
      if (t < M_LAND) {                                  // out of the wall, turning face-up, growing; she comes down ON 19.2
        const u = span(t, M_OUT, M_LAND), e = lerp(ease.inOutCubic(u), u, 0.4), pop = ease.outCubic(span(t, M_OUT, M_OUT + 0.12));
        pos = [lerp(home[0], M_STAND[0], e), keys(t, [[M_OUT, home[1]], [18.78, 2.15, ease.outQuad], [M_LAND, M_STAND[1], ease.inQuad]]),
          lerp(home[2] + 0.45 * pop, M_STAND[2], e)];
        ry = lerp(homeRy, standRy, ease.inOutCubic(span(u, 0.05, 0.82)));
        rz = 0.32 * Math.sin(PI * u) * (1 - u) - 0.19 * ease.inCubic(u);
        sc = lerp(1, M_SCALE, ease.inOutQuad(u));
      } else if (t < M_TURN) {
        pos = M_STAND; sc = M_SCALE;
        const a = t - M_LAND;
        sy = 1 - 0.07 * decay(a, 0.045);                 // the card squashes on the floor
        rz = -0.11 - 0.08 * Math.exp(-a / 0.08) * Math.cos(2 * PI * 4.5 * a);       // leans over him, rocks, settles
        ry = standRy;
        if (t < M_STOP - 0.07) rz -= (a > 0.15 ? 0.045 * tick : 0);                // she bobs on the hats
        else if (t < M_STOP) { const k = ease.outQuad(span(t, M_STOP - 0.07, M_STOP)); rz = lerp(rz, 0.045, k); ry = lerp(standRy, 2 * PI + 0.1, k); }
        else {                                           // "don't": bolt upright. STOP.
          const b = t - M_STOP;
          rz = 0.045 * Math.exp(-b / 0.05) * Math.cos(2 * PI * 9 * b); ry = 2 * PI + 0.1;
          sc = M_SCALE * (1 + 0.035 * decay(b, 0.05));
        }
      } else {                                           // she turns her back on him and goes home
        const f = ease.inOutCubic(span(t, M_TURN, M_TURN + 0.24)), u = span(t, M_TURN + 0.16, M_HOME), e = ease.inOutCubic(u);
        pos = [lerp(M_STAND[0], home[0], e), lerp(M_STAND[1], home[1], e) + 0.5 * Math.sin(PI * u), lerp(M_STAND[2], home[2], e)];
        ry = lerp(2 * PI + 0.1, 2 * PI + homeRy, f); rz = 0.12 * Math.sin(PI * u);
        sc = lerp(M_SCALE, 1, ease.inOutQuad(u));
      }
      this.mamaPivot.position.set(pos[0], pos[1], pos[2]);
      this.mamaPivot.rotation.set(0, ry, rz);
      this.mamaPivot.scale.set(sc, sc * sy, sc);
      const mp = mamaPose(this.mamaDance, t), ml = mamaPose(this.mamaDance, t - 0.4);
      const key = JSON.stringify([mp.aL, mp.aR, mp.head, mp.face, mp.mouth, mp.hR, ml.aL, ml.aR, ml.head, ml.face, ml.mouth, ml.hR], (k, v) => (typeof v === "number" ? Math.round(v * 50) / 50 : v));
      if (key !== this._mamaKey) {
        this.mama.drawPx((g, W, H) => paintCourtCard(g, W, H, { rank: "Q", suit: "eye", pose: mp, lowerPose: ml }));
        this._mamaKey = key;
      }
      this.mama.gain = lerp(1, 0.62, dim);
      // the ring on the mirror where she lands
      const ra = t - M_LAND;
      if (ra >= 0 && ra < 0.8) {
        this.ring.group.visible = true;
        const rk = ra.toFixed(3);
        if (rk !== this._ringKey) {
          this.ring.draw((g) => {
            const r = 0.9 + ra * 4.2, al = (1 - ra / 0.8) ** 2 * 0.7;
            g.strokeStyle = `rgba(255,214,140,${al})`; g.lineWidth = 0.09 * (1 - ra / 0.8) + 0.02;
            g.beginPath(); g.ellipse(0, 0, r, r * 0.8, 0, 0, 2 * PI); g.stroke();
          });
          this._ringKey = rk;
        }
      }
      if (ra >= 0) stage.post.shakeY = 0.004 * ring(ra, 9, 0.06);
    }

    // ---- the marked Kings ----
    this.marks.forEach((L, k) => {
      const a = t - MARK_T[k], i = deck.find(MARK_KEYS[k]), s = deck.slots[i];
      L.group.visible = a >= 0;
      if (a < 0) return;
      L.group.position.set(s.pos[0], s.pos[1], s.pos[2] + 0.03);
      L.group.rotation.set(0, s.ry, 0);
      L.group.scale.setScalar(1 + 0.3 * decay(a, 0.03));
      L.gain = 2.1 + 3.5 * decay(a, 0.07);
      deck.cards[i].gain = 0.95 + 0.5 * decay(a, 0.08);
    });

    // ---- the Jack and his twin ----
    const jack = kit.use(kit.jack, root);
    jack.group.visible = true; jack.group.position.set(0, 0, 0); jack.group.rotation.set(0, 0, 0); jack.group.scale.set(1, 1, 1);
    for (const L of [jack.warm, jack.twin]) { L.opacity = 1; L.gain = 1; L.material.uniforms.uTint.value.set(1, 1, 1); }
    jack.twin.gain = 1.45;                                               // the shadow must read on the dark floor (the scenes after this one set it back to 1)
    const lag = twinLag(t), d = this.dance, settle = (tt) => (tt < STILL ? 1 : decay(tt - STILL, 0.07));    // the plume comes to rest
    const pose = jackPose(d, t), twinPose = jackPose(d, t - lag, 9);
    jack.set(pose, {
      twinPose, featherLag: featherLag(d, t) * settle(t), twinFeatherLag: featherLag(d, t - lag) * settle(t - lag),
      cracks: cracks(t), gild: gild(t),
    });
    // strings from the wrists, the cap and the chest up into the dark; the twin's own set hangs into the mirror
    const tmp = this._p, top = this._top;
    const doStrings = (S, P, tt) => {
      const alive = tt < STILL;
      const yank = alive ? 0.03 * ring(since(SNARES, tt), 11, 0.07) + 0.007 * ring(tickAge(tt), 15, 0.03) : 0;
      const let1 = 0.3 * span(tt, 23.53, 23.6) + 0.7 * ease.inQuad(span(tt, STILL - 0.13, STILL));      // right wrist
      const let2 = 0.25 * span(tt, 23.33, 23.4) + 0.65 * ease.inQuad(span(tt, STILL - 0.13, STILL));    // cap
      STRING_JOINTS.forEach((n, i) => {
        const p = jack.group.localToWorld(jointOf(P, n, tmp)); root.worldToLocal(p);
        if (i === 3) p.z -= 0.03;                          // the chest string runs up BEHIND him (never across his face)
        top.set(p.x * 0.55, 10, p.z);
        const loose = i === 1 || i === 2;
        const wob = alive || !loose ? yank * (i % 2 ? -1 : 1) : 0.05 * ring(tt - STILL, 2.4, 0.09);         // a slack string swings once and is still
        S.set(i, p, top, { slack: i === 1 ? let1 : i === 2 ? let2 : 0, side: i === 2 ? -1 : 1, wob, phase: alive ? i * 1.7 + tt * 31 : 1.2 }, stringOn(i, t));
      });
    };
    doStrings(this.strings, pose, t);
    doStrings(this.stringsTwin, twinPose, t - lag);
    this.strings.material.uniforms.uGain.value = 1.5 + 1.8 * sn;                 // a yank runs down the strings as light
    this.stringsTwin.material.uniforms.uGain.value = 1.5 + 1.8 * snare(t - lag);
  },
};
