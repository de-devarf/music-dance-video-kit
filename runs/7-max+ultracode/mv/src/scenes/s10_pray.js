// S10 - bars 10-11 (32.0-38.4) - PRAY / THE CAGE
//   bar 10  "X xxx'x xxxxx xxxx, X xxxx xxxx xxx xxxx"
//           32.0 shrug, the whole deck bows; gap: leap; KICK 33.4 he lands praying (so does the twin, a sixteenth
//           late) and the four fallen Kings lift off the mirror like lanterns; 34.0 head bows; 34.4 the hands open;
//           34.8 one finger: ONE.
//   bar 11  "Xx xxx xxx xxxxxxx xxxx xxx xxxx xxx xx xxxxx"
//           35.2 the misprinted Ace steps out of the wall and hangs crooked in a red proof-reader's ring;
//           gap (THE CAGE): cut wide - every wall card turns edge-on, nine of them hang over him like a portcullis;
//           KICK 36.6 they slam down in front of him: bars; he grips two. 37.0 / 37.2 the light dies in two steps and
//           he crosses his arms, laid out. 37.6 he rattles the bars, 37.8 / 37.9 he throws them back to the wall,
//           38.25 the lights return.
import * as THREE from "three";
import { gap, kick, hat } from "../core/time.js";
import { clamp, lerp, span, ease, smooth, hash, noise1, decay, springBounce, TAU, DEG } from "../core/util.js";
import { Layer, Card, CARD_W, CARD_H, canvasTexture } from "../core/paper.js";
import { leap, featherLag } from "../core/choreo.js";
import { solve, figurePoint } from "../core/rig.js";
import { twinLag, cracks, gild, stringOn, FALLEN_KINGS } from "../core/story.js";
import { Strings } from "../core/set.js";
import {
  T0, TB, T1, H, BAR_KEYS, BAR_Z, BAR_STRETCH, barX, jackSpot, makeDance, poseAt, gripW, rattle, light, camAt,
  paintMisprintAce, drawRing, drawFingers, bowAmount, edgeAmount, edgeAngle, barBottom, barHomeTime, HOME_DUR,
} from "./s10_pray_parts.js";

const PI = Math.PI;
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
// the lanterns: when each King lifts off after the landing, and where it drifts to (x, z) on its way up
// (they drift back past him and inward, so that in the low medium shot from 34.4 all four hang in the air round him)
const KING_FLY = {
  KH: { delay: 0.0, to: [-1.3, -0.5], spin: -1 }, KD: { delay: 0.2, to: [1.3, -0.5], spin: 1 },       // one per sixteenth:
  KS: { delay: 0.4, to: [-2.45, -1.1], spin: 1 }, KC: { delay: 0.6, to: [2.45, -1.1], spin: -1 },    // 33.4 33.6 33.8 34.0
};
const ACE_OUT = 35.0;                         // the Ace leaves its slot, to arrive on the kick
const ACE_HANG = [-2.45, 1.74, -0.8], ACE_SCALE = 1.25;
/** impact: a jolt that is full on the hit's own frame and rings out */
const thud = (dt, a, f = 14, hl = 0.045) => (dt >= 0 ? a * Math.cos(dt * TAU * f) * Math.pow(0.5, dt / hl) : 0);

export default {
  id: "s10_pray", t0: T0, t1: T1,

  async init(stage, kit) {
    const root = (this.root = new THREE.Group());
    this.dance = makeDance();
    // The four fallen Kings are this scene's own cards (the deck's are hidden while these lie and rise), so that no
    // face of the shared deck is touched. They lost their crowns in bar 8 and S08 paints them bare-headed: they
    // lie and rise bare-headed here too. If that scene's painter is not there, the ordinary faces do.
    let bare = {};
    try {
      const m = await import("./s08_kings_parts.js");
      for (const k of FALLEN_KINGS) bare[k.key] = m.bareCourtTexture(k.key);
    } catch (e) { bare = {}; }
    this.kings = FALLEN_KINGS.map((k) => {
      const c = new Card(stage, { face: bare[k.key] || kit.card(k.key), back: kit.back, mirrorDim: 0.8 });
      root.add(c.group);
      return c;
    });
    this.strings = new Strings(stage, 4, { radius: 0.006 }); root.add(this.strings.group);

    // the misprinted Ace (our own card: the deck's Ace of Spades is hidden while this one is out of the wall)
    this.ace = new Card(stage, { face: canvasTexture(paintMisprintAce()), back: kit.back, mirrorDim: 0.55 });
    root.add(this.ace.group);
    this.ring = new Layer(stage, { w: 2.7, h: 3.1, pxW: 700, pxH: 804, mode: "alpha", lit: 0, foil: 0 });
    root.add(this.ring.group); this._ringKey = -1;

    // warm light round each rising King
    this.halos = FALLEN_KINGS.map(() => {
      const L = new Layer(stage, { w: 3.6, h: 3.6, pxW: 256, pxH: 256, mode: "add", lit: 0, foil: 0, twin: 0.8 });
      L.drawPx((g, W, Hh) => {
        const gr = g.createRadialGradient(W / 2, Hh / 2, 0, W / 2, Hh / 2, W / 2);
        gr.addColorStop(0, "rgba(255,196,118,0.62)"); gr.addColorStop(0.3, "rgba(255,180,96,0.26)"); gr.addColorStop(0.65, "rgba(255,170,90,0.07)"); gr.addColorStop(1, "rgba(255,170,90,0)");
        g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      });
      root.add(L.group);
      return L;
    });

    // ... and the candle inside it: a warm core laid over the card's face
    this.cores = FALLEN_KINGS.map(() => {
      const L = new Layer(stage, { w: CARD_W, h: CARD_H, pxW: 128, pxH: 180, mode: "add", lit: 0, foil: 0, twin: 0.8 });
      L.drawPx((g, W, Hh) => {
        const gr = g.createRadialGradient(W / 2, Hh * 0.5, 0, W / 2, Hh * 0.5, Hh * 0.6);
        gr.addColorStop(0, "rgba(255,170,70,0.75)"); gr.addColorStop(0.45, "rgba(255,150,60,0.34)"); gr.addColorStop(1, "rgba(255,140,50,0)");
        g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      });
      L.material.polygonOffset = true; L.material.polygonOffsetFactor = -2; L.material.polygonOffsetUnits = -4;
      root.add(L.group);
      return L;
    });

    // his fingers round the front of the two bars he holds
    this.fingers = ["L", "R"].map(() => {
      const L = new Layer(stage, { w: 0.3, h: 0.3, pxW: 300, pxH: 300, lit: 0 });
      L.draw(drawFingers);
      L.material.depthTest = false; L.mesh.renderOrder = 20;
      root.add(L.group);
      return L;
    });

    // the flash along the floor where the bars come down
    this.slam = new Layer(stage, { w: 6, h: 1.8, pxW: 768, pxH: 230, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.slam.mesh.rotation.x = -PI / 2; this.slam.group.position.set(0, 0.006, BAR_Z); this.slam.show("upright");
    this.slam.drawPx((g, W, Hh) => {
      for (let j = 0; j < 9; j++) {
        const x = ((barX(j) + 3) / 6) * W, r = Hh * 0.5;
        const gr = g.createRadialGradient(x, Hh / 2, 0, x, Hh / 2, r);
        gr.addColorStop(0, "rgba(255,226,170,0.9)"); gr.addColorStop(0.25, "rgba(255,200,120,0.3)"); gr.addColorStop(1, "rgba(255,190,110,0)");
        g.fillStyle = gr; g.fillRect(x - r, 0, 2 * r, Hh);
      }
      const lg = g.createLinearGradient(0, 0, W, 0);
      lg.addColorStop(0, "rgba(255,214,150,0)"); lg.addColorStop(0.2, "rgba(255,214,150,0.5)"); lg.addColorStop(0.8, "rgba(255,214,150,0.5)"); lg.addColorStop(1, "rgba(255,214,150,0)");
      g.fillStyle = lg; g.fillRect(0, Hh * 0.47, W, Hh * 0.06);
    });
    root.add(this.slam.group);
    // ... and the sparks they strike from the mirror (a small sheet standing just in front of the bars)
    this.sparks = new Layer(stage, { w: 5.6, h: 1.8, pxW: 896, pxH: 288, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.sparks.group.position.set(0, 0.9, BAR_Z + 0.56);
    root.add(this.sparks.group);

    // "grave": when the room's light is dead one thin shaft is left standing on him, with its pool on the mirror
    this.shaft = new Layer(stage, { w: 2.8, h: 6.4, pxW: 256, pxH: 512, mode: "add", lit: 0, foil: 0, twin: 0.85 });
    this.shaft.drawPx((g, W, Hh) => {
      for (let i = 0; i < Hh; i++) {                                  // one pixel row at a time: no seams
        const v = i / (Hh - 1), half = (0.07 + 0.26 * v) * W, a = 0.34 * (0.34 + 0.66 * (1 - v) * (1 - v)) * Math.min(1, v * 5);
        const gr = g.createLinearGradient(W / 2 - half, 0, W / 2 + half, 0);
        gr.addColorStop(0, "rgba(255,214,160,0)"); gr.addColorStop(0.3, `rgba(255,214,160,${(a * 0.45).toFixed(4)})`);
        gr.addColorStop(0.5, `rgba(255,214,160,${a.toFixed(4)})`);
        gr.addColorStop(0.7, `rgba(255,214,160,${(a * 0.45).toFixed(4)})`); gr.addColorStop(1, "rgba(255,214,160,0)");
        g.fillStyle = gr; g.fillRect(0, i, W, 1);
      }
    });
    root.add(this.shaft.group);
    this.pool = new Layer(stage, { w: 3.2, h: 2.0, pxW: 256, pxH: 160, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.pool.mesh.rotation.x = -PI / 2; this.pool.show("upright");
    this.pool.drawPx((g, W, Hh) => {
      g.translate(W / 2, Hh / 2); g.scale(1, Hh / W);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, W / 2);
      gr.addColorStop(0, "rgba(255,214,160,0.5)"); gr.addColorStop(0.35, "rgba(255,206,150,0.2)"); gr.addColorStop(1, "rgba(255,200,140,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, W / 2, 0, TAU); g.fill();
    });
    root.add(this.pool.group);

    const deck = kit.deck;
    this.kingOf = {}; FALLEN_KINGS.forEach((k, n) => { this.kingOf[k.key] = n; });
    this.barOf = {}; BAR_KEYS.forEach((k, j) => { this.barOf[k] = j; });
    this.aceSlot = deck.slot(deck.find("AS"));
    return root;
  },

  update(t, stage, kit) {
    const root = this.root;
    const g = gap(t), lp = leap(t), L = light(t), bar10 = t < TB;
    stage.mirror.enabled = true;
    stage.twin = g;

    // ---- camera -------------------------------------------------------------------------------------
    const C = camAt(t), cam = C.pos;
    const [jx, jz] = jackSpot(t);
    stage.cam.pos = cam; stage.cam.look = C.look; stage.cam.fov = 34;
    stage.cam.aperture = C.aperture; stage.cam.focus = Math.hypot(cam[0] - jx, cam[1] - 1.2, cam[2] - C.focusOn);

    // ---- light and lens -----------------------------------------------------------------------------
    const dark = 1 - L;                                                       // 0, 0.5, 0.88
    const flash = decay(t - H.lights, 0.07);
    stage.post.exposure = (L >= 1 ? 1 : L >= 0.5 ? 0.8 : 0.58) + 0.1 * flash;
    stage.post.bloom = (g ? 0.5 : 0.55 + 0.3 * kick(t)) + 0.5 * decay(t - H.pray, 0.09) + 0.3 * decay(t - H.release, 0.08) + 0.6 * decay(t - H.cage, 0.08) + 0.35 * flash;
    stage.post.saturation = lerp(1, 0.72, dark);
    stage.post.tint = [lerp(1, 0.86, dark), lerp(1, 0.94, dark), lerp(1, 1.07, dark)];
    stage.post.vignette = 0.32 + 0.3 * dark;
    stage.post.shakeY = thud(t - H.pray, -0.012) + thud(t - H.cage, -0.017) + thud(t - H.mistake, -0.006) + thud(t - H.grave1, -0.006) + thud(t - H.grave2, -0.007) + thud(t - H.outL, 0.006);
    stage.post.shakeX = thud(t - H.rattle, 0.004, 12.5, 0.08);
    stage.post.zoom = 1 + 0.03 * decay(t - H.pray, 0.07) + 0.022 * decay(t - H.one, 0.06) + 0.04 * decay(t - H.cage, 0.07) + 0.012 * decay(t - H.grave1, 0.06) + 0.016 * decay(t - H.grave2, 0.06);
    stage.uniforms.uFoilGain.value = 0.45 + 0.55 * L;
    stage.mirror.gain = 0.5 + 0.22 * smooth(span(t, H.pray - 0.05, H.pray + 0.1)) * (1 - smooth(span(t, H.one, TB)));

    // ---- room ---------------------------------------------------------------------------------------
    const prayLight = smooth(span(t, H.pray, H.pray + 0.25)) * (1 - smooth(span(t, H.one, TB)));
    const room = kit.use(kit.room, root);
    // (other scenes move, tint and dim the shared room: put every part back where this scene expects it)
    room.group.visible = true; room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1);
    room.wall.group.position.set(0, 7.5, -7.5); room.wall.group.rotation.set(0, 0, 0); room.wall.group.scale.set(1, 1, 1); room.wall.opacity = 1;
    room.floor.group.position.set(0, 0.002, -7.5);
    room.beam.group.position.set(0, 5, 0.3); room.beam.group.rotation.set(0, 0, 0); room.beam.group.scale.set(1, 1, 1);
    room.dust.points.position.set(0, 0, 0); room.dust.material.uniforms.uGain.value = 1.6;
    for (const S of [room.wall, room.floor, room.beam]) S.material.uniforms.uTint.value.set(1, 1, 1);
    room.set(t, {
      rays: L, glow: 0.3 * L, gain: g ? 0.25 : (0.25 + 0.6 * L) * (1 + 0.3 * kick(t)) + 0.35 * flash,
      beam: g ? 0.16 : L >= 1 ? 0.5 + 0.4 * prayLight : L >= 0.5 ? 0.2 : 0,
      floor: 0.55 * lerp(0.45, 1, L), dust: lerp(0.5, 1, L), rippleX: jx, rippleZ: t >= H.cage && t < H.outL ? BAR_Z : jz,
    });

    // ---- deck ---------------------------------------------------------------------------------------
    const deck = kit.use(kit.deck, root);
    deck.group.position.set(0, 0, 0); deck.group.rotation.set(0, 0, 0); deck.group.scale.set(1, 1, 1);
    deck.base(t, { pulse: 1 });
    const showBack = t < H.cage;                       // in the cold gap the slivers are backs (silver); then faces (ivory)
    const lift10 = bar10 ? lp.lift * 0.45 : 0;         // bar 10: the whole deck leaps with him
    const hop = 0.14 * decay(t - H.lights, 0.07);     // and jumps when the lights return
    const clackL = thud(t - H.inL, 0.085, 9, 0.05), clackR = thud(t - H.inR, 0.085, 9, 0.05);   // each block claps shut on its hat
    const prayDim = smooth(span(t, H.pray + 0.1, H.bow)) * (1 - smooth(span(t, H.one + 0.1, TB)));      // the wall steps back while the lanterns rise
    const cardGain = lerp(1, 0.62, dark) + 0.08 * flash;
    this.halos.forEach((h) => { h.group.visible = false; }); this.cores.forEach((h) => { h.group.visible = false; });
    for (let i = 0; i < 56; i++) {
      const c = deck.cards[i], s = deck.slots[i], G = c.group, key = deck.keys[i];
      c.face = kit.card(key);                          // other scenes swap faces and tint cards: put the real one back
      c.material.uniforms.uTint.value.set(1, 1, 1);
      c.gain = cardGain * (1 - 0.3 * prayDim);
      const kn = this.kingOf[key], bj = this.barOf[key];
      if (g && !bar10) c.gain = bj !== undefined ? 2.5 : 0.6;        // gap of bar 11: the nine outshine the audience of lines
      if (bj !== undefined && t >= H.grave2 && t < H.outL) c.gain = cardGain * (1.32 - 0.15 * Math.abs(bj - 4.5));   // the last light falls off along the bars
      if (kn !== undefined && t < H.cageUp) { G.visible = false; continue; }      // (our own bare-headed King is out instead)
      if (key === "AS" && t >= ACE_OUT && t < H.cageUp) { G.visible = false; continue; }
      let landed = -1;
      if (bj !== undefined && t >= H.cageUp) {
        const v = (t - barHomeTime(bj)) / HOME_DUR;
        if (v < 1) { this.bar(c, s, bj, t, v, cam, showBack); continue; }
        landed = (v - 1) * HOME_DUR;
      }
      // a card in the wall: bow (bar 10), edge-on (gap of bar 11), back again
      const px = G.position.x, pz = G.position.z;
      let py = G.position.y + lift10 + (hop + (s.side < 0 ? clackL : clackR)) * (0.6 + 0.8 * hash(i, 5));
      const b = t < H.cageUp ? bowAmount(t, s) : 0;
      const e = landed >= 0 ? 0 : edgeAmount(t, s);
      let ry = G.rotation.y;
      if (e !== 0) ry = lerp(ry, edgeAngle(px, pz, cam, s.side, showBack), e);
      let fz = 0;
      if (landed >= 0 && landed < 0.22) fz = 0.16 * Math.sin((landed / 0.22) * PI) * (1 - landed / 0.22);   // settles into its slot
      G.rotation.set(b * 9.5 * DEG, ry, s.side * b * 7 * DEG);
      _v.set(0, CARD_H / 2, 0).applyEuler(G.rotation);               // the bow pivots on the card's bottom edge
      G.position.set(px + _v.x, py - CARD_H / 2 + _v.y, pz + _v.z + fz);
    }

    this.kings.forEach((c, n) => {
      if (t >= H.cageUp) { c.group.visible = false; return; }
      c.gain = cardGain; this.king(c, n, t);
    });
    this.aceOut(t, cam);

    // ---- the Jack ------------------------------------------------------------------------------------
    const jack = kit.use(kit.jack, root);
    jack.group.visible = true;
    jack.group.position.set(jx, lp.lift, jz); jack.group.rotation.set(0, 0, 0); jack.group.scale.set(1, 1, 1);
    for (const S of [jack.warm, jack.twin]) { S.opacity = 1; S.gain = 1; S.material.uniforms.uTint.value.set(1, 1, 1); }
    // where the two bars either side of him appear on his own sheet, seen from the camera
    const kf = (cam[2] - jz) / (cam[2] - BAR_Z);
    const grip = { xL: cam[0] + (barX(4) - cam[0]) * kf - jx, xR: cam[0] + (barX(5) - cam[0]) * kf - jx, y: 1.64 };
    const lag = twinLag(t);
    const pose = poseAt(this.dance, t, grip), twinPose = poseAt(this.dance, t - lag, grip);
    jack.set(pose, {
      twinPose, featherLag: featherLag(this.dance, t), twinFeatherLag: featherLag(this.dance, t - lag),
      cracks: cracks(t), gild: gild(t),
    });
    // strings and fingers follow the figure that stands upright (in the gap that is the twin, a sixteenth late)
    const up = g ? twinPose : pose, J = solve(up);
    const world = (name, dy = 0) => { const pt = figurePoint(up, J[name]); return jack.group.localToWorld(_w.set(pt[0], pt[1] + dy, 0)); };
    ["wrL", "wrR", "crown", "chest"].forEach((n, i) => {
      const p = world(n);
      p.z -= 0.025;                                                    // behind his sheet: a string never crosses his face
      const q = 0.012 * noise1(t * 9 + i * 3.1, 20 + i);
      this.strings.set(i, p, _v.set(jx + (p.x - jx) * 0.55 + q, 10, p.z), stringOn(i, t));
    });
    ["L", "R"].forEach((side, n) => {
      const F = this.fingers[n], on = t >= H.cage - 0.001 && gripW(t, side) > 0.5;
      F.group.visible = on;
      if (!on) return;
      const p = world("wr" + side, 0.05), k = (cam[2] - BAR_Z) / (cam[2] - p.z);
      F.group.position.set(cam[0] + (p.x - cam[0]) * k, cam[1] + (p.y - cam[1]) * k, BAR_Z);
      F.group.scale.set(k, k, 1);
      F.gain = cardGain;
    });

    // ---- the last light ------------------------------------------------------------------------------
    const tomb = t >= H.grave2 && t < H.lights;
    this.shaft.group.visible = tomb; this.pool.group.visible = tomb;
    if (tomb) {
      const fl = (0.86 + 0.14 * noise1(t * 6.5, 61)) * (0.55 + 0.45 * Math.min(1, (t - H.grave2) / 0.05));
      this.shaft.group.position.set(jx, 3.2, jz - 0.14); this.shaft.gain = 1.15 * fl;
      this.pool.group.position.set(jx, 0.007, jz + 0.1); this.pool.gain = 0.9 * fl;
    }

    // ---- the slam -----------------------------------------------------------------------------------
    const sl = decay(t - H.cage, 0.075);
    this.slam.group.visible = t >= H.cage && sl > 0.02;
    this.slam.gain = 1.3 * sl; this.slam.opacity = Math.min(1, sl * 1.4);
    const sd = t - H.cage;
    this.sparks.group.visible = sd >= 0 && sd < 0.5;
    if (this.sparks.group.visible) {
      this.sparks.draw((c) => {
        c.lineCap = "round";
        for (let j = 0; j < 9; j++) for (let n = 0; n < 7; n++) {
          const life = 0.22 + 0.26 * hash(j, n, 3);
          if (sd > life) continue;
          const vx = (hash(j, n, 1) - 0.5) * 2.6, vy = 1.5 + 2.6 * hash(j, n, 2);
          const x = barX(j) + (hash(j, n, 4) - 0.5) * 0.08 + vx * sd, y = vy * sd - 4.6 * sd * sd;
          if (y < 0.004) continue;
          const a = Math.pow(1 - sd / life, 1.4), k = 0.035;
          c.strokeStyle = `rgba(255,${200 + Math.round(40 * hash(j, n, 5))},140,${a.toFixed(3)})`;
          c.lineWidth = 0.014 * (0.6 + 0.8 * hash(j, n, 6));
          c.beginPath(); c.moveTo(x, y - 0.9); c.lineTo(x - vx * k, y - 0.9 - (vy - 9.2 * sd) * k); c.stroke();
        }
      });
      this.sparks.gain = 2.2;
    }
  },

  /** A fallen King: lying on the mirror until the landing, then rising like a lantern. */
  king(c, n, t) {
    const FK = FALLEN_KINGS[n], fly = KING_FLY[FK.key], G = c.group, halo = this.halos[n], core = this.cores[n];
    const T = H.pray + fly.delay;
    G.scale.set(1, 1, 1);
    if (t < T) { G.visible = true; G.position.set(FK.pos[0], FK.pos[1], FK.pos[2]); G.rotation.set(-PI / 2, 0, FK.rz); return; }
    const u = (t - T) / (TB - T);                                   // 1 at the bar line: out of the top of frame
    if (u > 1.25) { G.visible = false; return; }
    G.visible = true;
    const stand = smooth(span(u, 0.0, 0.42)), k = smooth(clamp(u));
    const climb = 0.22 * (1 - Math.pow(0.5, (t - T) / 0.05)) + 3.0 * (0.25 * u + 0.75 * u * u);   // a pop off the floor on its tick, then the slow rise
    const rx = -PI / 2 * (1 - stand) - 0.1 * stand;
    const x = lerp(FK.pos[0], fly.to[0], k) + 0.07 * Math.sin(t * 1.7 + n * 2.1) * stand;
    const z = lerp(FK.pos[2], fly.to[1], k);
    const y = FK.pos[1] + (CARD_H / 2 + 0.02) * Math.abs(Math.cos(rx)) + climb;
    G.position.set(x, y, z);
    G.rotation.set(rx, fly.spin * (0.25 + 0.95 * u) * stand + 0.2 * Math.sin(t * 2.3 + n) * stand, lerp(FK.rz, 0.1 * Math.sin(t * 2.0 + n * 1.3), stand));
    const glow = smooth(span(u, 0.02, 0.3));
    const flick = 1 + 0.07 * noise1(t * 11, 30 + n) + 0.05 * hat(t);
    c.gain = (1 + 0.16 * glow) * flick;
    core.group.visible = glow > 0.01;
    core.group.position.copy(G.position); core.group.rotation.copy(G.rotation);
    core.opacity = glow; core.gain = 0.9 * flick;
    halo.group.visible = glow > 0.01;
    halo.group.position.set(x, Math.max(1.82, y), z - 0.12);        // (kept above the floor: the sheet is 3.6 tall)
    halo.opacity = glow * 0.8; halo.gain = 0.95 * flick;
    const hs = Math.min(1, y / 1.8) * (0.9 + 0.1 * flick);
    halo.group.scale.set(hs, hs, 1);
  },

  /** One of the nine: hanging over him in the gap, a bar from 36.6, thrown back to its slot at the end. */
  bar(c, s, j, t, v, cam, showBack) {
    const G = c.group;
    G.visible = true;
    const held = j === 4 || j === 5;
    const sh = rattle(t) * (held ? 1 : (hash(j, 7) < 0.5 ? -1 : 1) * (0.55 + 0.8 * hash(j, 9)));
    const x0 = barX(j) + (t >= H.cage ? sh : 0);
    const th = edgeAngle(x0, BAR_Z, cam, s.side, showBack);
    if (v <= 0) {
      G.scale.set(1, BAR_STRETCH, 1);
      G.position.set(x0, barBottom(t, j) + (CARD_H * BAR_STRETCH) / 2, BAR_Z);
      G.rotation.set(0, th, 0);
      return;
    }
    // thrown home: un-stretch, turn face-on, land in the slot
    const k = ease.outCubic(v), sy = lerp(BAR_STRETCH, 1, ease.outCubic(clamp(v * 1.7)));
    G.scale.set(1, sy, 1);
    G.position.set(lerp(x0, s.pos[0], k) + s.side * 0.5 * Math.sin(PI * k) * (1 - k), lerp((CARD_H * BAR_STRETCH) / 2, s.pos[1], k), lerp(BAR_Z, s.pos[2], k));
    G.rotation.set(0, lerp(th, s.ry, ease.outBack(clamp(v * 1.05), 1.3)), s.side * 0.5 * Math.sin(PI * v));
  },

  /** The misprinted Ace: out of the wall on the kick, crooked on its nail, ringed in red; a line by the snare. */
  aceOut(t, cam) {
    const A = this.ace, G = A.group, R = this.ring;
    if (t < ACE_OUT || t >= H.cageUp) { G.visible = false; R.group.visible = false; return; }
    G.visible = true;
    const s = this.aceSlot;
    if (t < H.mistake) {
      const u = span(t, ACE_OUT, H.mistake), k = ease.inQuad(u);       // it accelerates and stops dead on the kick
      G.position.set(lerp(s.pos[0], ACE_HANG[0], k), lerp(s.pos[1], ACE_HANG[1], k) + 0.25 * Math.sin(PI * k), lerp(s.pos[2], ACE_HANG[2], k));
      const sc = lerp(1, ACE_SCALE, k);
      G.scale.set(sc, sc, 1);
      G.rotation.set(0.3 * (1 - k), s.ry * (1 - k), -0.12 * (1 - k));
      R.group.visible = false;
      return;
    }
    const dt = t - H.mistake;
    const turn = ease.inOutCubic(span(t, 35.8, 35.96));                // on the last hat it turns edge-on: the first bar
    let tilt = -9 * DEG * springBounce(dt, 17, 0.24);
    for (const ht of [35.4, 35.6]) if (t >= ht) tilt += -1.6 * DEG * Math.sin((t - ht) * TAU * 6) * Math.pow(0.5, (t - ht) / 0.07);
    tilt *= 1 - turn;
    const hh = (CARD_H / 2) * ACE_SCALE, sy = 1 + 0.45 * turn;
    // it hangs from a nail at its top centre
    G.position.set(ACE_HANG[0] + Math.sin(tilt) * hh, ACE_HANG[1] + hh - Math.cos(tilt) * hh, ACE_HANG[2]);
    G.scale.set(ACE_SCALE, ACE_SCALE * sy, 1);
    G.rotation.set(0, lerp(0, edgeAngle(ACE_HANG[0], ACE_HANG[2], cam, -1, false, 0.07), turn), tilt);
    // the red ring is drawn round it in a few frames
    R.group.visible = true;
    R.group.position.set(ACE_HANG[0], ACE_HANG[1], ACE_HANG[2] + 0.04);
    const key = Math.round(span(dt, 0.0, 0.2) * 48);
    if (key !== this._ringKey) { R.draw((g) => drawRing(g, key / 48)); this._ringKey = key; }
  },
};
