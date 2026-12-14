// Parts of S14 (bars 14-15): the Jack's routine, the big-pip spade faces of the fan, the giant J / mirrored-J
// letters and the FAKE LOVE lettering. Everything here is built once (init) or is a pure function of time.
import * as THREE from "three";
import { at } from "../core/time.js";
import { DEG } from "../core/util.js";
import { dance, combine, reach, fullPose, mirrorPose, POSES } from "../core/choreo.js";
import { solve } from "../core/rig.js";
import { Layer, PAL, canvasTexture, makeCanvas } from "../core/paper.js";
import { drawSuit, paintStock } from "../core/cards.js";

const FL = "flat", FI = "fist", PT = "point", OP = "open";

// ---- the musical grid of the two bars -----------------------------------------------------------------
export const T = {
  t0: at(14),            // 44.8  kick: megaphone, the spades fly out and fan
  bristle: [45.0, 45.2, 45.4],
  gapA: at(14, 1),       // 45.6  take-off (no snare in this bar); the spades turn upside-down
  fake: 45.86, love: 46.1,
  landA: at(14, 1.75),   // 46.2  kick "louder": false hearts flush red, 1.4x
  sw2: at(14, 2.5),      // 46.8  kick: 1.7x
  sw3: 47.0,             //       hat, "ape": 2.0x
  drop: 47.2,            //       the bass is gone ("Every scar"): the hearts drop away
  home: 47.6,            //       kick: the last spade is back in the wall
  b15: at(15),           // 48.0  kick: the low two-shot
  gapB: at(15, 1),       // 48.8  snare: take-off
  landB: at(15, 1.75),   // 49.4  kick "learning": J and its mirror image
  p1: 49.8, p2: 50.0,    //       kicks: the letters pulse
  shrug: 50.4,           //       snare "ain't perfect"
  topL: 50.6, topR: 50.8, //      kicks: the left block, then the right, topples backward
  t1: at(16),            // 51.2
};

// ---- poses ---------------------------------------------------------------------------------------------
/** A point of the head (head-local coordinates, see puppet.js HEADS) in figure coordinates. */
function headPoint(p, hx, hy) {
  const J = solve(p), c = Math.cos(J.headA), s = Math.sin(J.headA), x = hx * p.face;
  return [J.neck[0] + x * c - hy * s, J.neck[1] + x * s + hy * c];
}
/** Megaphone: the screen-right hand cupped at the mouth, calling out to screen-right. */
function megaphone(lean = 1) {
  const p = fullPose({ x: 0.03 * lean, y: -0.05, pelvis: -3 * lean, spine: -7 * lean, head: 9, hL: FI, hR: OP,
    aL: [50, -112, 0], fL: [-0.32, 0, 0], fR: [0.22, 0, 0] });
  const m = headPoint(p, 0.096, 0.064);
  return reach(p, "R", m[0] + 0.1, m[1] - 0.105, -1, 74);
}
/** The same call to screen-left (a true mirror image: mirrorPose keeps `head`, which flips the chin). */
function megaphoneL() { const p = mirrorPose(megaphone(1.3)); p.head = -p.head; return p; }
/** Hands clapped over the ears, elbows out. depth = how far he is pressed down. */
function ears(depth) {
  const p = fullPose({ y: -0.1 - 0.24 * depth, head: -10 - 8 * depth, hL: FL, hR: FL, shrugL: 0.03 + 0.02 * depth, shrugR: 0.03 + 0.02 * depth,
    fL: [-0.3 - 0.06 * depth, 0, 0], fR: [0.3 + 0.06 * depth, 0, 0], spine: depth > 0.5 ? 4 : -3 });
  const e = headPoint(p, -0.03, 0.13);
  reach(p, "L", e[0] - 0.16, e[1] - 0.11, -1, 62);
  reach(p, "R", e[0] + 0.2, e[1] - 0.11, 1, 118);
  return p;
}
/** Right hand flat on the chest: the scar. */
function scar() {
  const p = fullPose({ y: -0.03, head: -15, spine: 3, aL: [26, 14, 0], hL: OP, hR: FL, fL: [-0.2, 0, 0], fR: [0.2, 0, 0] });
  const J = solve(p);
  return reach(p, "R", J.chest[0] - 0.0, J.chest[1] - 0.2, 1, 172);
}
/** The preacher: screen-right hand raised beside the head, one finger up; the other hand on the chest. */
function sermon() {
  const p = fullPose({ y: -0.02, head: 7, spine: -3, hL: FL, hR: PT, aR: [96, 84, 0], fL: [-0.22, 0, 0], fR: [0.22, 0, 0] });
  const J = solve(p);
  return reach(p, "L", J.chest[0] + 0.02, J.chest[1] - 0.2, -1, 8);
}

/** The routine of bars 14-15. Poses are REACHED on the given times. */
export function scarsDance() {
  const push = (s) => {          // one palm thrown out sideways, the other fist on the hip
    const a = s < 0 ? "aL" : "aR", h = s < 0 ? "hL" : "hR", b = s < 0 ? "aR" : "aL", hb = s < 0 ? "hR" : "hL";
    return fullPose({ ...POSES.plie, y: -0.12, x: -0.04 * s, [a]: [92, 0, 84], [h]: FL, [b]: [58, -122, 0], [hb]: FI, face: s, spine: -6 * s, pelvis: 3 * s, head: 4 * s });
  };
  return dance([
    // ---- bar 14: "Xxxx xxxxx, xxxx xxxx xx xxxx, xxx xxx xxxx xxxx xxxxxx xxxx xx xxx"
    { t: T.t0, pose: megaphone() },                                                                             // kick: megaphone
    { t: 45.2, pose: megaphoneL(), in: 0.13 },                                                                  // "xxxx xxxx xx xxxx": the other way
    { t: 45.82, pose: combine("cross", { head: 12, y: 0.0 }), in: 0.2, ease: "soft" },                          // air: arms folded on the heart
    { t: T.landA, pose: { aL: [126, 10, 12], aR: [126, 10, 12], hL: OP, hR: OP, fL: [-0.42, 0, 0], fR: [0.42, 0, 0], y: -0.1, head: 15, mouth: 1 }, in: 0.08 },   // LAND "louder": the peacock displays
    { t: T.sw2, pose: ears(0), in: 0.09 },                                                                      // the applause is too loud
    { t: T.sw3, pose: ears(1), in: 0.08 },                                                                      // pressed down
    { t: 47.52, pose: combine("stand", { aL: [22, 18, 0], aR: [22, 18, 0], head: 17, spine: 2 }), in: 0.3, ease: "soft" },   // the bass is gone: he straightens, watches them go
    { t: T.home, pose: scar(), in: 0.09 },                                                                      // kick: hand on the scar
    // ---- bar 15: "Xxxxx xxxx xxx x xxxxxx xx xx, xxxxx X xxx x xxxxxxxx xx xx / I ain't perfect"
    { t: T.b15, pose: { aL: [44, 10, 0], aR: [44, 10, 0], hL: OP, hR: OP, fL: [-0.2, 0, 0], fR: [0.2, 0, 0], head: -9, y: -0.02 }, in: 0.1 },   // shows his open hands
    { t: 48.4, pose: sermon(), in: 0.16 },                                                                      // "x xxxxxx xx xx"
    { t: 49.02, pose: { aL: [24, 4, 0], aR: [24, 4, 0], hL: OP, hR: OP, head: -22, spine: 0 }, in: 0.2, ease: "soft" },      // air: both reach down for the other
    { t: T.landB, pose: combine("plie", { aL: [90, 0, 0], aR: [90, 0, 0], hL: OP, hR: OP, head: 8 }), in: 0.08 },             // LAND "learning": presents the two letters
    { t: T.p1, pose: combine("pointL", { y: -0.1, fL: [-0.34, 0, 0], fR: [0.3, 0, 0] }), in: 0.08 },            // kick: the L
    { t: T.p2, pose: combine("pointR", { y: -0.1, fL: [-0.3, 0, 0], fR: [0.34, 0, 0] }), in: 0.08 },            // kick: the J
    { t: T.shrug, pose: combine("stand", "shrug", { head: 8 }), in: 0.11 },                                     // snare: "ain't perfect"
    { t: T.topL, pose: push(-1), in: 0.07 },                                                                    // kick: the left block goes
    { t: T.topR, pose: push(1), in: 0.07 },                                                                     // kick: the right block goes
    { t: 51.0, pose: combine("proud", { head: 12 }), in: 0.13 },                                                // proud
  ]);
}

// ---- the fan's card faces --------------------------------------------------------------------------------
/** Left-to-right order of the thirteen spades in the fan (the Ace at the top centre, the court beside it). */
export const FAN_ORDER = ["2", "4", "6", "8", "10", "Q", "A", "K", "J", "9", "7", "5", "3"];

/**
 * A spade card with ONE big pip (like the Ace) and its own rank in the corners, so that turning the card
 * upside-down turns the whole card into a heart with a stem. red = the flushed "false heart" version.
 */
export function paintSpadeFace(rank, red = false, W = 512, H = 716) {
  const c = makeCanvas(W, H), g = c.getContext("2d");
  paintStock(g, W, H);
  const col = red ? PAL.red : PAL.ink;
  if (red) {                                   // a blush in the stock around the pip
    const gr = g.createRadialGradient(W / 2, H / 2, H * 0.05, W / 2, H / 2, H * 0.46);
    gr.addColorStop(0, "rgba(194,51,43,0.30)"); gr.addColorStop(1, "rgba(194,51,43,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  const one = () => {
    g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = `900 ${Math.round(H * (rank === "10" ? 0.088 : 0.1))}px "LatoBlk"`;        // as paintIndex in core/cards.js
    g.save(); if (rank === "10") { g.translate(W * 0.097, 0); g.scale(0.78, 1); g.translate(-W * 0.097, 0); }
    g.fillText(rank, W * 0.097, H * 0.118); g.restore();
    drawSuit(g, "spade", W * 0.097, H * 0.168, H * 0.062, { color: col });
  };
  one();
  g.save(); g.translate(W, H); g.rotate(Math.PI); one(); g.restore();
  // the pip in its foil ring (the deck's Ace design)
  g.strokeStyle = PAL.gold; g.lineWidth = H * 0.007; g.beginPath(); g.arc(W / 2, H / 2, H * 0.232, 0, Math.PI * 2); g.stroke();
  g.lineWidth = H * 0.0028; g.beginPath(); g.arc(W / 2, H / 2, H * 0.25, 0, Math.PI * 2); g.stroke();
  drawSuit(g, "spade", W / 2, H / 2 + H * 0.004, H * 0.335, { color: col });
  return canvasTexture(c);
}

// ---- the giant letters -----------------------------------------------------------------------------------
/**
 * One giant die-cut "J" standing on the floor: returns { pivot (THREE.Group at the foot), layer }.
 *   mirror  true = drawn left-to-right mirrored (it reads as an L)
 *   look    "gold" (foil face, ivory margin, ink keyline) | "cold" (the same foil turned to cold silver by the
 *           material tint, on dark stock: use it with twin: 0 so that it is cold in the warm world)
 * The glyph's foot is on the pivot (y = 0), so the pivot can be scaled and tipped about the floor line.
 */
export function makeLetter(stage, { mirror = false, look = "gold", capH = 2.6, opts = {} } = {}) {
  const w = 3.4, h = capH + 0.7, cold = look === "cold";
  const L = new Layer(stage, { w, h, pxW: 832, pxH: Math.round(832 * h / w), mode: "alpha", lit: 0, ...opts });
  if (cold) L.material.uniforms.uTint.value.set(0.5, 0.82, 2.9);      // gold foil -> silver-blue foil
  L.draw((g, layer) => {
    g.save();
    g.scale(mirror ? -1 : 1, -1);                    // text space: y down; the mirror image for the left letter
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.font = `900 100px "LatoBlk"`;
    const fs = capH / (g.measureText("H").actualBoundingBoxAscent / 100);      // font size that gives the wanted cap height
    g.font = `900 ${fs}px "LatoBlk"`;
    const m = g.measureText("J");
    // the sheet's lower edge is the floor line: the foot of the glyph (with its margin) stands just above it
    const x = -(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y = h / 2 - 0.17 - m.actualBoundingBoxDescent;
    g.lineJoin = "round";
    g.shadowColor = "rgba(0,0,0,0.75)"; g.shadowBlur = 0.2 * layer.ppu;
    g.strokeStyle = cold ? "#2b2b2b" : PAL.ivory; g.lineWidth = 0.26; g.strokeText("J", x, y);
    g.shadowColor = "transparent"; g.shadowBlur = 0;
    g.strokeStyle = cold ? "#8a8a8a" : PAL.ink; g.lineWidth = 0.1; g.strokeText("J", x, y);
    g.fillStyle = PAL.gold; g.fillText("J", x, y);
    g.restore();
  });
  L.group.position.y = h / 2;                       // the sheet stands ON the floor: nothing of it is below y = 0
  const pivot = new THREE.Group();
  pivot.add(L.group);
  return { pivot, layer: L };
}

// ---- FAKE LOVE -------------------------------------------------------------------------------------------
/** The two words on one sheet, each at a fixed place, so that FAKE does not jump when LOVE arrives. */
export function makeWords(stage) {
  const L = new Layer(stage, { w: 11, h: 2.2, pxW: 2048, pxH: 410, mode: "alpha", lit: 0, foil: 0 });
  let key = "";
  /** n = 0 nothing, 1 FAKE, 2 FAKE LOVE;  look "cold" = ink (silver in the cold world, like the wall lettering of
   *  the other gaps), "red" = a red die-cut with an ivory margin for the warm world. */
  L.set = (n, look) => {
    const k = n + look;
    if (k === key) return;
    key = k;
    L.draw((g, layer) => {
      if (!n) return;
      const size = 1.2, sp = size * 0.07, gapW = size * 0.38;
      g.save(); g.scale(1, -1);
      g.font = `900 ${size}px "LatoBlk"`; g.letterSpacing = `${sp}px`; g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round";
      const wa = g.measureText("FAKE").width, wb = g.measureText("LOVE").width, x0 = -(wa + gapW + wb) / 2 + sp / 2;
      const word = (str, x) => {
        if (look === "red") {
          g.shadowColor = "rgba(0,0,0,0.7)"; g.shadowBlur = 0.09 * layer.ppu;
          g.strokeStyle = PAL.ivory; g.lineWidth = 0.13; g.strokeText(str, x, 0);
          g.shadowColor = "transparent"; g.shadowBlur = 0;
          g.strokeStyle = PAL.ink; g.lineWidth = 0.042; g.strokeText(str, x, 0);
          g.fillStyle = PAL.red; g.fillText(str, x, 0);
        } else { g.fillStyle = PAL.ink; g.fillText(str, x, 0); }
      };
      word("FAKE", x0);
      if (n > 1) word("LOVE", x0 + wa + gapW);
      g.restore();
    });
  };
  return L;
}
// ---- kintsugi --------------------------------------------------------------------------------------------
/**
 * The gold seam on the mirror line. On the court card the mirror line at the figures' waist is a bar of gold
 * foil; in the low two-shot the mirror floor IS that line, so the same bar is poured along it, from his feet
 * outward, while the twin's cracks fill with gold. A thin sheet standing on the floor (y 0..h): the mirror
 * doubles it into one bar centred on the line. It is gold in both worlds (twin: 0), like the seams.
 *   seam.reveal(a, b)   show the bar from x = a to x = b (redraws only when the ends moved)
 */
export function makeSeam(stage) {
  const W = 26, H = 0.12, TH = 0.017;
  const L = new Layer(stage, { w: W, h: H, pxW: 2048, pxH: 64, mode: "alpha", lit: 0, twin: 0 });
  L.group.position.set(0, H / 2, -0.06);
  let key = "x";
  L.reveal = (a, b) => {
    a = Math.max(-W / 2, a); b = Math.min(W / 2, b);
    const k = b - a < 0.004 ? "" : a.toFixed(3) + "|" + b.toFixed(3);
    L.group.visible = k !== "";
    if (k === key) return;
    key = k;
    L.draw((g) => {
      if (!k) return;
      const y0 = -H / 2;
      g.fillStyle = PAL.ivory; g.fillRect(a - 0.012, y0, b - a + 0.024, TH + 0.009);      // the die-cut margin
      g.fillStyle = PAL.ink; g.fillRect(a, y0, b - a, TH + 0.0035);                       // keyline
      g.fillStyle = PAL.gold; g.fillRect(a, y0, b - a, TH);                               // foil
      // the two ends run out to a point (a brush stroke of gold, not a ruler)
      const tl = Math.min(0.5, (b - a) * 0.25);
      g.globalCompositeOperation = "destination-out";
      for (const [x0, x1] of [[a - 0.02, a + tl], [b + 0.02, b - tl]]) {
        const gr = g.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr; g.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), H);
      }
      g.globalCompositeOperation = "source-over";
    });
  };
  return L;
}

/** A small additive glint: a soft core with a four-point star (the gold catching the light). Not foil: plain light. */
export function makeGlint(stage, size = 0.6) {
  const L = new Layer(stage, { w: size, h: size, pxW: 128, pxH: 128, mode: "add", lit: 0, foil: 0, twin: 0 });
  L.drawPx((g, W) => {
    const c = W / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c * 0.55);
    gr.addColorStop(0, "rgba(255,238,196,1)"); gr.addColorStop(0.3, "rgba(255,205,120,0.4)"); gr.addColorStop(1, "rgba(255,190,90,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, W);
    g.fillStyle = "rgba(255,242,210,0.95)";
    for (const a of [0, Math.PI / 2]) {
      g.save(); g.translate(c, c); g.rotate(a);
      g.beginPath(); g.moveTo(-c * 0.96, 0); g.quadraticCurveTo(0, -c * 0.06, c * 0.96, 0); g.quadraticCurveTo(0, c * 0.06, -c * 0.96, 0); g.fill();
      g.restore();
    }
  });
  return L;
}

/** A soft additive streak of warm light (the molten head of the seam while it is poured). */
export function makeGlow(stage, w = 1.3, h = 0.34) {
  const L = new Layer(stage, { w, h, pxW: 128, pxH: 64, mode: "add", lit: 0, foil: 0, twin: 0 });
  L.drawPx((g, W, H) => {
    g.save(); g.translate(W / 2, H); g.scale(1, (H / (W / 2)));                 // half an ellipse sitting on the lower edge (the floor)
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, W / 2);
    gr.addColorStop(0, "rgba(255,236,190,1)"); gr.addColorStop(0.25, "rgba(255,200,110,0.5)"); gr.addColorStop(1, "rgba(255,190,90,0)");
    g.fillStyle = gr; g.fillRect(-W / 2, -W / 2, W, W / 2);
    g.restore();
  });
  L.group.position.y = h / 2;
  return L;
}

/** Points on a figure where its seams run (figure coordinates, from rig.solve joints): where the glints sit. */
export function seamPoints(J) {
  const mid = (a, b, k = 0.5, ox = 0, oy = 0) => [a[0] + (b[0] - a[0]) * k + ox, a[1] + (b[1] - a[1]) * k + oy];
  const c = Math.cos(J.headA), s = Math.sin(J.headA);
  return [
    mid(J.waist, J.chest, 0.55, 0.07, 0),                         // chest
    [J.neck[0] + 0.02 * c - 0.13 * s, J.neck[1] + 0.02 * s + 0.13 * c],   // face
    mid(J.shR, J.elR, 0.55),                                      // upper arm
    mid(J.hipL, J.knL, 0.5),                                      // thigh
    mid(J.elL, J.wrL, 0.45),                                      // forearm
    mid(J.knR, J.anR, 0.4),                                       // shin
    mid(J.hip, J.waist, 0.0, -0.06, -0.14),                       // skirt
  ];
}
export const DEGREE = DEG;
