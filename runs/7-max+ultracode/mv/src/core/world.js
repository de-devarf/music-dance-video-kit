// The shared world: one Room, one Deck and one HeroCard for the whole video (built once in kit.js).
// Their methods are STATELESS: a scene calls room.set(t, ...) / deck.base(t) every subframe and then overrides
// whatever it wants. Nothing remembers the previous frame.
import * as THREE from "three";
import { Layer, Card, PAL, CARD_W, CARD_H, CARD_R } from "./paper.js";
import { makeDecoWall, makeFloorRays, makeBeam, makeDust } from "./set.js";
import { cardTexture, paintCourtCard } from "./cards.js";
import { at, BAR, KICKS, HATS, kick, hat, since, tick } from "./time.js";
import { gapTextAt } from "./story.js";
import { clamp, ease, span, lerp, hash, TAU } from "./util.js";

// ---------------------------------------------------------------------------------------------------------
/**
 * THE XXXX "xxxx xx xxxx": deco back wall (z = -7.5) with the sunburst, mirror-floor markings, a light beam over
 * centre stage, gold dust, big lettering on the wall, and ripple rings on the floor.
 *   kit.use(kit.room, root);  kit.room.set(t, { rays, arch, flutes, glow, gain, floor, beam, dust, words, ripple });
 * Remember stage.mirror.enabled = true for the mirror floor. Centre stage is the origin; the dancer stands at z = 0.
 */
export class Room {
  constructor(stage) {
    this.stage = stage;
    this.group = new THREE.Group();
    this.wall = makeDecoWall(stage, { w: 30, h: 15 }); this.wall.group.position.set(0, 7.5, -7.5);
    this.floor = makeFloorRays(stage, { size: 34 }); this.floor.group.position.z = -7.5;
    this.beam = makeBeam(stage, { w: 6.5, h: 10 }); this.beam.group.position.set(0, 5, 0.3);
    this.dust = makeDust(stage, { count: 520, box: [22, 10, 16] });
    // lettering on the wall (see words below)
    this.type = new Layer(stage, { w: 13, h: 3.2, pxW: 2048, pxH: 504, mode: "alpha", lit: 0, foil: 0 });
    this.type.group.position.set(0, 3.45, -1.3);      // in front of the card blocks, behind and above the dancer
    // ripple rings on the mirror floor, thrown by landings
    this.rings = new Layer(stage, { w: 14, h: 14, pxW: 768, pxH: 768, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.rings.mesh.rotation.x = -Math.PI / 2; this.rings.group.position.y = 0.004; this.rings.show("upright");
    this.group.add(this.wall.group, this.floor.group, this.beam.group, this.dust.points, this.type.group, this.rings.group);
    this._wallKey = ""; this._typeKey = ""; this._ringKey = "";
  }
  /** Back to the neutral state (main.js calls this before every scene update). */
  reset() {
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1); this.group.visible = true;
    const home = [[this.wall, 0, 7.5, -7.5], [this.floor, 0, 0.002, -7.5], [this.beam, 0, 5, 0.3], [this.type, 0, 3.45, -1.3], [this.rings, 0, 0.004, 0]];
    for (const [L, x, y, z] of home) {
      L.group.position.set(x, y, z); L.group.rotation.set(0, 0, 0); L.group.scale.set(1, 1, 1);
      const u = L.material.uniforms; u.uOpacity.value = 1; u.uTint.value.set(1, 1, 1);
    }
    this.floor.opacity = 0.55; this.wall.gain = 0.85; this.beam.gain = 0.5;
    this.dust.points.position.set(0, 0, 0); this.dust.points.scale.set(1, 1, 1); this.dust.material.uniforms.uGain.value = 1.6;
  }
  /**
   * Set the room for time t. All optional:
   *   rays 0..1 (sunburst drawn), arch 0..1, flutes 0..1, glow 0..1 (warm light at the foot of the wall)
   *   gain   brightness of the wall line work (0.85; push to ~1.3 on hits, 0.2 to dim it behind lettering)
   *   floor  opacity of the floor markings (0.55)      beam  brightness of the light cone (0.5)     dust 0..1
   *   words  null = automatic: during the gap of a hook bar (and bars 11, 14) the words the voice sings alone
   *          appear word by word as big lettering above the dancer (a sheet 13 x 3.2 centred at (0, 3.45, -1.3),
   *          in front of the card blocks). It is painted in ink: silver in the cold world, and it is hidden in
   *          the warm world. The whole phrase is laid out centred and the words appear in place (no jumping).
   *          false = never; or { text, full, size, color, y, opacity, gain, warm } to set lettering
   *          yourself: size = letter size in units (auto-shrinks to fit the sheet), y = offset on the sheet,
   *          color e.g. PAL.gold with warm: true to show it in the warm world as well.
   *          room.type.group.position / scale may be changed for a special shot (set them every update).
   *   ripple true (default) = a ring spreads on the floor from (rippleX, 0, rippleZ) on every kick; false = none
   */
  set(t, { rays = 1, arch = 1, flutes = 1, glow = 0.3, gain = 0.85, floor = 0.55, beam = 0.5, dust = 1, words = null, ripple = true, rippleX = 0, rippleZ = 0 } = {}) {
    const key = [rays, arch, flutes, glow].map((v) => v.toFixed(3)).join();
    if (key !== this._wallKey) { this.wall.paint({ rays, arch, flutes, glow }); this._wallKey = key; }
    this.wall.gain = gain;
    this.floor.opacity = floor; this.floor.group.visible = floor > 0.001;
    this.beam.gain = beam; this.beam.group.visible = beam > 0.001;
    this.dust.material.uniforms.uAmount.value = dust; this.dust.points.visible = dust > 0.001;
    // lettering
    let w = words;
    if (w === null) { const g = gapTextAt(t); w = g.text ? { text: g.text, full: g.full } : false; }
    const tk = w ? [w.text, w.full, w.size, w.color, w.y].join("|") : "";
    this.type.group.visible = !!w;
    this.type.group.position.set(0, 3.45, -1.3); this.type.group.scale.set(1, 1, 1);
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1);
    if (w && w.fit !== false) { if (!this._fit) this._fit = () => this._fitType(); this.stage.preRender.add(this._fit); }
    if (w) {
      this.type.opacity = w.opacity ?? 1; this.type.gain = w.gain ?? 1.3;
      this.type.show(w.warm ? "both" : "twin");
      if (tk !== this._typeKey) {
        this.type.draw((g, L) => {
          let size = w.size ?? 1.5;
          // lay out the WHOLE phrase (w.full) centred, and draw the words revealed so far in place: nothing jumps
          const full = w.full && w.full.startsWith(w.text) ? w.full : w.text;
          g.save(); g.scale(1, -1); g.font = `900 ${size}px "LatoBlk"`; g.letterSpacing = `${size * 0.07}px`;
          let width = g.measureText(full).width; g.restore();
          if (width > 12.2) { size *= 12.2 / width; width = 12.2; }
          L.text(w.text, -width / 2 + size * 0.035, (w.y ?? 0) - size * 0.03, size, { font: "LatoBlk", weight: 900, color: w.color || PAL.ink, spacing: size * 0.07, align: "left" });
        });
      }
    }
    this._typeKey = tk;
    // ripples
    this.rings.group.visible = !!ripple;
    if (ripple) {
      this.rings.group.position.set(rippleX, 0.004, rippleZ);
      const list = [];
      for (const [kt, ks] of KICKS) { const dt = t - kt; if (dt >= 0 && dt < 0.9) list.push([dt, ks]); }
      const rk = list.map((l) => l[0].toFixed(3)).join();
      if (rk !== this._ringKey) {
        this.rings.draw((g) => {
          for (const [dt, ks] of list) {
            const r = 0.5 + dt * 6.2, a = (1 - dt / 0.9) ** 2 * (0.35 + 0.5 * ks);
            g.strokeStyle = `rgba(255,214,140,${a})`; g.lineWidth = 0.1 * (1 - dt / 0.9) + 0.02;
            g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
          }
        });
        this._ringKey = rk;
      }
    }
  }
}

/** After the scene's update: if the scene left the lettering sheet where set() put it, shrink / lower it so that
 *  it sits inside the frame of the final camera (close shots would crop it). A scene that moves or scales
 *  room.type.group itself, or passes words.fit = false, is left alone. */
Room.prototype._fitType = function () {
  const g = this.type.group, st = this.stage;
  if (!g.visible || g.position.x !== 0 || g.position.y !== 3.45 || g.position.z !== -1.3 || g.scale.x !== 1) return;
  const c = st.cam, d = Math.max(0.5, c.pos[2] - g.position.z);
  if (Math.abs(c.roll) > 0.02 || Math.abs(c.pos[0] - c.look[0]) > d * 0.5) return;        // odd angles: leave it
  const fh = 2 * d * Math.tan((c.fov * Math.PI) / 360), fw = fh * st.aspect;
  // centre of the frame on the lettering plane
  const k = (g.position.z - c.pos[2]) / ((c.look[2] - c.pos[2]) || -1e-6);
  const cx = c.pos[0] + (c.look[0] - c.pos[0]) * k, cy = c.pos[1] + (c.look[1] - c.pos[1]) * k;
  const sc = Math.min(1, (fw * 0.9) / 13);
  const top = cy + fh / 2 - 0.06 * fh, half = 0.82 * sc;                                   // letters are about 1.6 units tall at scale 1
  g.scale.set(sc, sc, 1);
  g.position.set(cx + (0 - cx) * 0.5, Math.min(3.45, top - half), -1.3);
};

// ---------------------------------------------------------------------------------------------------------
const NCOL = 7, NROW = 4;
/**
 * THE DECK: 56 cards. Their home is two blocks of 7 columns x 4 rows flanking centre stage (the audience / the
 * wall of cards). They are dealt one per hi-hat tick from 12.8 (card i lands exactly at 12.8 + 0.2*i; the last
 * lands on the last hat, 23.8), stand as gold backs through the silence, and all flip face-up on the drop (25.6).
 *
 *   kit.use(kit.deck, root);
 *   deck.base(t, opts)            // put every card where the story has it at time t; then override single cards:
 *   const c = deck.cards[deck.find("KS")];  c.group.position / rotation / scale ...   (c.group.visible too)
 *   deck.slot(i) -> { pos: [x,y,z], ry, side (-1|1), row (0 bottom..3), col (0 inner..6) }   the home of card i
 *   deck.keys[i] -> "KS";  deck.find(key) -> i;  deck.where((key, slot) => bool) -> [i...]
 * base() also restores every card's own face, tint, gain, opacity and scale, and resets the deck group's transform.
 * Homes: the four KINGS are the inner column, rows 1-2 (two each side); the four QUEENS next to them (col 1);
 * the four ACES inner column rows 0 and 3; the four SIXES col 1 rows 0 and 3; the Queen of Mirrors "QE" is at
 * left col 2 row 1 and the King of Mirrors "KE" at right col 2 row 1.
 */
export class Deck {
  constructor(stage) {
    this.stage = stage; this.group = new THREE.Group();
    const back = cardTexture("back");
    // which card lives in which slot
    const special = {
      "-1,1,0": "KS", "-1,2,0": "KH", "1,1,0": "KD", "1,2,0": "KC",
      "-1,1,1": "QS", "-1,2,1": "QH", "1,1,1": "QD", "1,2,1": "QC",
      "-1,0,0": "AS", "-1,3,0": "AH", "1,0,0": "AD", "1,3,0": "AC",
      "-1,0,1": "6S", "-1,3,1": "6H", "1,0,1": "6D", "1,3,1": "6C",
      "-1,1,2": "QE", "1,1,2": "KE", "-1,2,2": "AE", "1,2,2": "10E",
    };
    const rest = [];
    for (const s of ["S", "H", "D", "C"]) for (const r of ["2", "3", "4", "5", "7", "8", "9", "10", "J"]) rest.push(r + s);
    rest.sort((a, b) => hash(a.charCodeAt(0) * 7 + a.charCodeAt(a.length - 1), a.length, 3) - hash(b.charCodeAt(0) * 7 + b.charCodeAt(b.length - 1), b.length, 3));
    this.cards = []; this.keys = []; this.slots = []; this.faces = [];
    let ri = 0;
    for (let i = 0; i < 56; i++) {
      const side = i % 2 === 0 ? -1 : 1, k = i >> 1, row = Math.floor(k / NCOL), col = NCOL - 1 - (k % NCOL);   // bottom row first, outside in
      const x = side * (2.6 + 1.13 * col), z = -3.7 + 0.062 * col * col, y = 0.8 + row * 1.52;
      const slot = { pos: [x, y, z], ry: -side * 0.085 * col, side, row, col };
      const key = special[`${side},${row},${col}`] || rest[ri++];
      const card = new Card(stage, { face: cardTexture(key), back, mirrorDim: 0.55 });
      this.group.add(card.group);
      this.cards.push(card); this.keys.push(key); this.slots.push(slot); this.faces.push(cardTexture(key));
    }
  }
  slot(i) { return this.slots[i]; }
  find(key) { return this.keys.indexOf(key); }
  where(fn) { const out = []; this.keys.forEach((k, i) => { if (fn(k, this.slots[i], i)) out.push(i); }); return out; }
  /** Time at which card i lands in its slot during the deal. */
  dealTime(i) { return at(4) + 0.2 * i; }
  /**
   * The story state of every card at time t.  opts:
   *   pulse  0..1 how much the wall hops on kicks after the drop (default 1)
   *   clap   0..1: neighbouring cards lean together and clap on every hat tick (the applause)
   *   faceUp force: true = all faces, false = all backs, null (default) = by the story (backs until 25.6)
   *   visible false hides the whole deck
   */
  base(t, { pulse = 1, clap = 0, faceUp = null, visible = true } = {}) {
    this.group.visible = visible;
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1);
    if (!visible) return;
    const flip = faceUp === null ? ease.inOutCubic(span(t, at(8) - 1 / 30, at(8) + 2 / 30)) : faceUp ? 1 : 0;
    const k = t >= at(8) ? kick(t, 0.1) * pulse : 0;
    const hk = clap > 0 ? tick(t, 0.05) : 0;                   // the nominal sixteenth grid (steady, unlike the detected hats)
    for (let i = 0; i < 56; i++) {
      const c = this.cards[i], s = this.slots[i], g = c.group, dt = t - this.dealTime(i);
      c.opacity = 1; c.gain = 1; c.twin = 1; c.tint = [1, 1, 1];
      c.face = this.faces[i];                       // a scene may have swapped faces or tinted cards: start clean
      const cu = c.material.uniforms; cu.uLit.value = 0.85; cu.uEdge.value = 0.35; cu.uFoil.value = 1; cu.uMirrorDim.value = 0.55;
      c.mesh.position.set(0, 0, 0); c.mesh.rotation.set(0, 0, 0); c.mesh.scale.set(c.w, c.h, 1); c.mesh.visible = true; c.mesh.layers.set(0);
      g.scale.set(1, 1, 1);
      if (dt < -0.34) { g.visible = false; continue; }
      g.visible = true;
      if (dt < 0) {                              // in flight: dealt from above centre stage, spinning in
        const u = 1 + dt / 0.34, e = ease.outCubic(u);
        g.position.set(lerp(s.side * 0.6, s.pos[0], e), lerp(8.6, s.pos[1], ease.outQuad(u)) , lerp(1.5, s.pos[2], e));
        g.rotation.set((1 - e) * 1.2, s.ry + Math.PI + (1 - e) * s.side * 2.6, (1 - e) * s.side * 1.3);
        continue;
      }
      const land = dt < 0.25 ? Math.sin((dt / 0.25) * Math.PI) * 0.07 * (1 - dt / 0.25) : 0;      // little settle
      const hop = k * (0.1 + 0.05 * hash(i, 2));
      g.position.set(s.pos[0], s.pos[1] + land + hop * 0.6, s.pos[2] + hop);
      g.rotation.set(0, s.ry + Math.PI * (1 - flip), 0);
      if (clap > 0) {                             // pairs (even/odd column) lean in and touch
        const dir = (s.col % 2 === 0 ? 1 : -1) * s.side;
        g.rotation.z = -dir * 0.22 * clap * hk; g.position.x += dir * 0.07 * clap * hk;
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------------------
/**
 * THE HERO CARD: the Jack of Mirrors as a live court card (the Jack upright on top, his cold cracked twin
 * upside-down below), repainted every subframe so that the two can move and sing.
 *   kit.use(kit.hero, root);  hero.paint({ pose, lowerPose, cracks, gild, open, swap, featherLag });
 *   hero.group is the card (1.0 x 1.4 units at scale 1): position / rotate / scale it. rotation.y = PI shows the back.
 * In the picture the waist of both figures is on the mirror line (the card's centre line).
 */
export class HeroCard {
  constructor(stage) {
    this.layer = new Layer(stage, { w: CARD_W, h: CARD_H, pxW: 1024, pxH: 1434, round: CARD_R, edge: 0.35, lit: 0.6, mapBack: cardTexture("back", 1434), backMode: 1 });
    this.group = this.layer.group;
  }
  paint(spec = {}) {
    this.layer.drawPx((g, W, H) => paintCourtCard(g, W, H, { rank: "J", suit: "eye", twinLower: true, ...spec }));
  }
  /** Back to the neutral state (main.js calls this before every scene update). */
  reset() {
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1); this.group.visible = true;
    const u = this.layer.material.uniforms; u.uOpacity.value = 1; u.uGain.value = 1; u.uTint.value.set(1, 1, 1); u.uLit.value = 0.6; u.uFoil.value = 1;
    this.layer.show("both");
  }
}
