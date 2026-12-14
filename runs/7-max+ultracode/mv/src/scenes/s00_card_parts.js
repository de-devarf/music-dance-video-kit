// Parts of S00 "the card on the wall": geometry of the hero card's picture, the choreography of the two
// halves, the gold = bass envelope, and the painters of the scene's own props (wall, ruler, the sharp picture
// with the big eye, the cracks that creep over the twin, the lettering on the mirror line, the cracks in the glass).
import { PAL, CARD_H, makeCanvas } from "../core/paper.js";
import { P, reach, dance, lipsync, blink, mirrorPose } from "../core/choreo.js";
import { solve, fullPose } from "../core/rig.js";
import { drawPuppet } from "../core/puppet.js";
import { span, clamp, lerp, hash, noise1, decay, smooth, TAU, rgba } from "../core/util.js";

// ---- geometry ------------------------------------------------------------------------------------------
/** World units per card unit: the hero card is 3.0 x 4.2 in the world. */
export const CS = 3;
/** Card units per puppet unit inside the card's picture (see paintCourtCard: s = fh * 0.5 / 1.06). */
export const PU = (0.85 * 0.5 / 1.06) * CARD_H;
/** World units per puppet unit at card scale 1. */
export const U = CS * PU;
/** Puppet height that lies on the mirror line, half-width and top of the picture, all in puppet units. */
export const LINE = 1.2, PIC_X = 0.63 / PU / 2, PIC_TOP = LINE + 1.06, PIC_CY = LINE + 0.53;
/** The card's height in puppet units, and the half-thickness of the gold mirror line with its keyline. */
const HH = 1.06 / 0.425, BAND = 0.0075 * HH + 0.0011 * HH;
/** Puppet x of the spot on the mirror line where the Jack, and a beat later the twin, knock. */
export const KNOCK_X = 0.3;
/** "lie": the wrist of the pointing hand. The fingertip (0.2 beyond the wrist, with its paper margin) stops this
 *  far short of the mirror line; the twin's stops the same distance below it. They never touch. */
export const TIP_GAP = 0.036, POINT_X = 0.41, POINT_Y = LINE + BAND + TIP_GAP + 0.2;
/** Puppet point (x, y) -> card-local point (card units, origin at the card centre). */
export const toCard = (x, y) => [x * PU, (y - LINE) * PU];

export const T = {
  turn0: 2.4, turn1: 3.2, creep0: 3.3, whip: 4.6, tower: 5.0, tall: 6.165, front: 6.4, point: 7.72, tips: 8.52,
  push0: 8.55, push1: 9.32, see: 9.0, wide: 10.2, knock1: 11.2, knock2: 12.0, rush: 12.2, flash: 383 / 30, end: 12.8,
};
/** Bass notes of the first hook (bar + 0.0, 1.4, 2.0, 2.6); the bass is gone from 10.2 except under the knocks. */
const BASS = [0, 1.4, 2.0, 2.6, 3.2, 4.6, 5.2, 5.8, 6.4, 7.8, 8.4, 9.0, 9.6];
/** Bass rests (measured on the bass stem): [start of the fall, the note that ends it]. */
const RESTS = [[0.86, 1.4], [4.04, 4.6], [7.22, 7.8]];

/** How much the bass is resting (0..1): the gold dims with it. */
export function restAt(t) {
  let r = 0;
  for (const [a, b] of RESTS) if (t >= a && t < b - 1e-6) r = Math.max(r, smooth(span(t, a, a + 0.16)));
  return r;
}
/** Gold = bass: the foil gain of the whole frame at time t. */
export function goldAt(t) {
  if (t >= T.knock2 - 1e-6) return 1.4 + 0.6 * decay(t - T.knock2, 0.1) + 0.9 * smooth(span(t, T.rush, T.end));
  // first knock: the gold slams on for the length of the 808 (11.2 - 11.6) and is cut off again
  if (t >= T.knock1 - 1e-6) return lerp(0.05, 1.35, 1 - smooth(span(t, 11.56, 11.68))) + 0.5 * decay(t - T.knock1, 0.08);
  if (t >= T.wide - 1e-6) return 0.05;
  let g = 1 - 0.8 * restAt(t);
  for (const b of BASS) if (t >= b - 1e-6) g += 0.26 * decay(t - b, 0.17);
  return g * lerp(1, 0.4, span(t, 10.0, T.wide));
}

// ---- choreography --------------------------------------------------------------------------------------
/** The Jack's routine for the whole scene (bust only: everything happens above the mirror line, y > 1.2).
 *  Every move is made, then HELD for at least a beat, so that the twin's answer 0.8 s later is seen as an answer. */
export function buildDance() {
  const mk = (over, fn) => { const p = P("rest", over); if (fn) fn(p); return p; };
  const palms = (p) => { reach(p, "L", -0.43, 1.262, -1, 0); reach(p, "R", 0.43, 1.262, 1, 180); p.hL = p.hR = "flat"; };
  const palmL = (p) => { reach(p, "L", -0.43, 1.262, -1, 0); p.hL = "flat"; };
  const hip = (p) => { p.aL = [58, -122, 0]; p.hL = "fist"; };

  const idle = mk({ head: 6, aL: [10, 8, 0], aR: [10, 8, 0] });
  const oneUp = mk({ head: -18, spine: 3 }, (p) => { reach(p, "L", -0.42, 1.76, 1, 100); });
  const bothUp = mk({ head: -22 }, (p) => { reach(p, "L", -0.42, 1.76, 1, 100); reach(p, "R", 0.42, 1.76, -1, 80); });
  const press = mk({ head: -24, y: -0.015 }, palms);
  const pressDeep = mk({ head: -31, y: -0.05, shrugL: 0.04, shrugR: 0.04 }, palms);
  const pressLook = mk({ head: 12, y: -0.03, shrugL: 0.02, shrugR: 0.02 }, palms);
  const runA = mk({ spine: -7, head: 5, y: -0.03 }, (p) => { reach(p, "R", 0.39, 1.76, -1, 82); reach(p, "L", -0.34, 1.34, -1, null); p.hL = p.hR = "fist"; });
  const runB = mk({ spine: 7, head: -3, y: -0.03 }, (p) => { reach(p, "L", -0.39, 1.76, 1, 98); reach(p, "R", 0.34, 1.34, 1, null); p.hL = p.hR = "fist"; });
  const ready = mk({ head: 2 }, (p) => { p.aL = [40, -92, 0]; p.aR = [40, -92, 0]; p.hL = p.hR = "fist"; });
  const proud = mk({ head: 10 }, (p) => { hip(p); p.aR = [58, -122, 0]; p.hR = "fist"; });
  const prouder = mk({ head: 16, shrugL: 0.03, shrugR: 0.03 }, (p) => { hip(p); p.aR = [58, -122, 0]; p.hR = "fist"; });
  const tall = mk({ head: 17, shrugL: 0.05, shrugR: 0.05 }, (p) => { reach(p, "L", -0.27, 2.187, 1, 0); reach(p, "R", 0.27, 2.187, -1, 180); p.hL = p.hR = "flat"; });
  const frame = mk({ head: 0 }, (p) => { reach(p, "L", -0.47, 1.9, 1, 0); reach(p, "R", 0.47, 1.4, 1, 180); p.hL = p.hR = "flat"; });
  const frameR = { ...mirrorPose(frame), face: 1 };
  const dont = mk({ head: 3, spine: -3 }, (p) => { reach(p, "R", 0.38, 1.84, -1, 92); p.hR = "point"; hip(p); });
  const point = mk({ spine: 12, head: -30, y: -0.03 }, (p) => { reach(p, "R", POINT_X, POINT_Y, 1, -90); p.hR = "point"; hip(p); });
  const pointLook = mk({ spine: 12, head: -12, y: -0.03 }, (p) => { reach(p, "R", POINT_X, POINT_Y, 1, -90); p.hR = "point"; hip(p); });
  const relax = { ...pointLook, aL: [20, 20, 0], aR: [20, 20, 0], hL: "open", hR: "open" };
  const surface = mk({ head: -22, y: -0.02 }, palms);
  const windup = mk({ spine: -7, head: 8, y: -0.01 }, (p) => { palmL(p); reach(p, "R", 0.4, 1.93, -1, 110); p.hR = "fist"; });
  const knock = mk({ spine: 5, head: -22, y: -0.035 }, (p) => { palmL(p); reach(p, "R", KNOCK_X, 1.345, 1, -90); p.hR = "fist"; });
  const afterKnock = mk({ spine: 2, head: -26, y: -0.02 }, (p) => { palmL(p); reach(p, "R", KNOCK_X + 0.03, 1.47, 1, -90); p.hR = "fist"; });
  const startle = mk({ spine: -5, head: 12, shrugL: 0.05, shrugR: 0.05 }, (p) => { reach(p, "L", -0.42, 1.9, 1, 112); reach(p, "R", 0.42, 1.9, -1, 68); });
  const strung = mk({ head: -30, y: -0.03 }, (p) => { reach(p, "L", -0.4, 2.1, 1, 215); reach(p, "R", 0.4, 2.1, -1, -35); });

  return dance([
    { t: -1, pose: idle },
    { t: 0.2, pose: oneUp, in: 0.22 },                                // "Mirror,": he looks down at the line, one hand comes up
    { t: 0.46, pose: bothUp, in: 0.2 },                               // "mirror": the other. HOLD: the twin answers at 1.0 and 1.26
    { t: 1.38, pose: press, in: 0.18 },                               // bass 1.4: both palms land on the mirror line. HOLD: the twin's meet them at 2.18
    { t: 2.1, pose: pressDeep, in: 0.5, ease: "soft" },               // "xxxx xx xxx xxx'": he leans on it
    { t: 3.1, pose: pressLook, in: 0.5, ease: "soft" },               // "fall": upside-down now, he looks along the line
    { t: 3.58, pose: runA, in: 0.2 },                                 // running arms on 3.6, 4.0, 4.4
    { t: 3.98, pose: runB, in: 0.2 },
    { t: 4.38, pose: runA, in: 0.2 },
    { t: 4.95, pose: ready, in: 0.3, ease: "soft" },
    { t: 5.18, pose: proud, in: 0.2 },                                // bass 5.2 "standing"
    { t: 5.8, pose: prouder, in: 0.4, ease: "soft" },
    { t: T.tall, pose: tall, in: 0.2 },                               // "tall": both palms flat under the top of the picture
    { t: 6.54, pose: frame, in: 0.16 },                               // "Mirror," (he leaves "tall" on the cut at 6.4)
    { t: 6.98, pose: frameR, in: 0.2 },                               // "mirror,"
    { t: 7.42, pose: dont, in: 0.3, ease: "soft" },                   // "don't you": a raised finger
    { t: T.point, pose: point, in: 0.15, ease: "soft" },              // "lie": fingertip to the line (no overshoot: it must never touch)
    { t: 8.8, pose: pointLook, in: 0.27, ease: "soft" },              // the twin's fingertip has arrived (8.52): he lifts his eyes
    { t: 10.15, pose: relax, in: 0.3, ease: "soft" },                 // (arms only: unseen behind the eye close-up)
    { t: 10.6, pose: surface, in: 0.36, ease: "soft" },               // "on surface": palms on the line again
    { t: 11.04, pose: windup, in: 0.28, ease: "soft" },
    { t: 11.175, pose: knock, in: 0.08 },                             // lone kick 11.2: he raps on the mirror line
    { t: 11.55, pose: afterKnock, in: 0.25, ease: "soft" },
    { t: 12.1, pose: startle, in: 0.1 },                              // (the twin's knock at 12.0 startles him)
    { t: 12.62, pose: strung, in: 0.34, ease: "soft" },               // strings take his wrists
  ]);
}

/** The Jack's complete pose at time t (dance + the wagging finger + breath + the singing head and mouth + blink). */
export function jackPose(d, t) {
  const p = fullPose(d.at(t));        // a copy: before its first move dance.at() hands out the key's own pose object
  const wag = span(t, 7.38, 7.46) * (1 - span(t, 7.56, 7.64));
  if (wag > 0) p.aR = [p.aR[0], p.aR[1] + Math.sin((t - 7.42) * TAU * 3.3) * 12 * wag, p.aR[2] - Math.sin((t - 7.42) * TAU * 3.3) * 6 * wag];
  const calm = t > 8.5 && t < T.wide ? 0 : 1;                      // nothing may move the eye during the close-up
  const still = t > T.point - 0.2 && t < T.wide ? 0 : 1;           // ... nor the fingertip while it hangs over the line
  const br = Math.sin(t * 1.9) * 0.006 * still;
  p.shrugL += br; p.shrugR += br;
  const sing = t < 0 ? 0 : lipsync(t);
  // he sings with his whole head: the chin lifts on every loud syllable
  p.head += (noise1(t * 0.8, 11) * 1.5 + (sing - 0.35) * 4.5) * calm * (t < 8.5 ? 1 - span(t, 8.2, 8.5) : 1);
  p.mouth = clamp(sing * 1.25);
  p.blink = t < 7.9 || t > T.wide + 0.2 ? blink(t, 0) : 0;
  return p;
}

/** Position (puppet units) and tilt (radians) of the eye of a pose: the iris centre. */
export function eyeOf(pose) {
  const J = solve(fullPose(pose)), a = J.headA, f = pose.face ?? 1, c = Math.cos(a), s = Math.sin(a);
  const x = 0.058 * f, y = 0.16;
  return { x: J.neck[0] + x * c - y * s, y: J.neck[1] + x * s + y * c, a };
}

/** The tiny twin that stands in the pupil: asleep on its feet, then (9.8, "eyes") it looks up and shows a palm. */
export function buildTinyDance() {
  return dance([
    { t: 0, pose: P("stand", { head: -30, blink: 1, aL: [10, 8, 0], aR: [10, 8, 0] }) },
    { t: 9.8, pose: P("stand", { head: 5, blink: 0, aL: [150, 22, 12], aR: [16, 14, 0], hL: "open" }), in: 0.16 },
  ]);
}

// ---- painters ------------------------------------------------------------------------------------------
/** The wall: a faint foil lattice (the card-back pattern as wallpaper) that only shows inside the pool of light. */
export function paintLattice(L) {
  L.draw((g) => {
    const w = L.w, h = L.h, k = 0.62, step = 0.66;
    g.strokeStyle = PAL.gold; g.lineWidth = 0.02; g.beginPath();
    for (let s = -w; s < w; s += step) { g.moveTo(s - h * k / 2, -h / 2); g.lineTo(s + h * k / 2, h / 2); g.moveTo(s + h * k / 2, -h / 2); g.lineTo(s - h * k / 2, h / 2); }
    g.stroke();
    g.globalCompositeOperation = "destination-in";
    g.save(); g.translate(0, 0.3); g.scale(1.5, 1);
    const gr = g.createRadialGradient(0, 0, 0.8, 0, 0, 6.5);
    gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.42, "rgba(0,0,0,0.6)"); gr.addColorStop(0.75, "rgba(0,0,0,0.16)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(-w, -h, 2 * w, 2 * h);
    g.restore();
  });
}
/** The pool of light on the wall (additive). */
export function paintPool(L) {
  L.draw((g) => {
    const w = L.w, h = L.h;
    g.save(); g.translate(0, 0.5); g.scale(1.3, 1);
    const gr = g.createRadialGradient(0, 0, 0.3, 0, 0, 5.4);
    gr.addColorStop(0, "rgba(104,74,42,0.42)"); gr.addColorStop(0.4, "rgba(100,70,40,0.22)"); gr.addColorStop(0.75, "rgba(96,66,36,0.06)"); gr.addColorStop(1, "rgba(96,64,34,0)");
    g.fillStyle = gr; g.fillRect(-w, -h, 2 * w, 2 * h);
    g.restore();
  });
}
/** Soft cast shadow of the card on the wall behind it (the layer is 1.7 x 2.1 card units, the card 1.0 x 1.4). */
export const SHADOW = { w: 1.7, h: 2.1 };
export function paintShadow(L) {
  L.drawPx((g, W, H) => {
    const s = W / SHADOW.w, w = 1.0 * s, h = 1.4 * s, r = 0.07 * s;
    g.shadowColor = "rgba(0,0,0,0.95)"; g.shadowBlur = 0.15 * s; g.shadowOffsetX = W * 2;
    g.fillStyle = "#000"; g.beginPath(); g.roundRect(W / 2 - w / 2 - W * 2, H / 2 - h / 2, w, h, r); g.fill();
  });
}
/** The nail and the wire the card hangs from (layer 1.2 x 0.7; the nail head is the layer's point (0, 0.1),
 *  the card's top edge is at y = -0.15). */
export function paintNail(L) {
  L.draw((g) => {
    g.strokeStyle = PAL.gold; g.lineWidth = 0.012; g.lineCap = "round";
    g.beginPath(); g.moveTo(-0.5, -0.33); g.lineTo(0, 0.1); g.lineTo(0.5, -0.33); g.stroke();
    g.fillStyle = PAL.goldDeep; g.beginPath(); g.arc(0, 0.1, 0.05, 0, TAU); g.fill();
    g.fillStyle = PAL.gold; g.beginPath(); g.arc(0, 0.1, 0.037, 0, TAU); g.fill();
    g.fillStyle = PAL.white; g.beginPath(); g.arc(-0.011, 0.112, 0.009, 0, TAU); g.fill();
  });
}

/** Ruler geometry (layer units = world units): tick 0 at RULER.y0, one unit per tick. */
export const RULER = { w: 1.7, h: 6.5, y0: -2.73, unit: 0.546, x: -0.6 };
/** The gold ruler. k = how far it has risen in ticks (0..10, fractional); the newest tick is drawn in white.
 *  The numerals grow toward the top, where the low camera sees them from further away. */
export function paintRuler(L, k) {
  L.draw((g) => {
    const { y0, unit, x } = RULER, top = y0 + unit * clamp(k, 0, 10);
    g.fillStyle = PAL.gold;
    g.fillRect(x - 0.018, y0, 0.036, Math.max(0, top - y0));
    g.fillRect(x - 0.14, y0 - 0.034, 0.5, 0.034);
    const n = Math.floor(k + 1e-6);
    for (let i = 1; i <= 20; i++) {
      const v = i / 2;
      if (v > k + 1e-6) break;
      const y = y0 + unit * v, whole = i % 2 === 0, hot = whole && v === n, age = k - v;
      const pop = whole ? 1 + 0.5 * Math.pow(0.5, age / 0.35) : 1;
      g.fillStyle = hot ? PAL.white : PAL.gold;
      const len = (whole ? 0.32 : 0.16) * (whole ? Math.min(1.15, pop) : 1), th = whole ? 0.034 : 0.02;
      g.fillRect(x, y - th / 2, len, th);
      if (whole) {
        const size = (v === 10 ? 0.5 : lerp(0.27, 0.4, v / 10)) * (hot ? Math.min(1.22, pop) : 1);
        L.text(String(v), x + 0.47, y + 0.012, size, { color: hot ? PAL.white : PAL.gold, align: "left" });
      }
    }
  });
}

/** Deterministic paper fibres over the face for the close-up (head-local units). */
function fibres(g, amount) {
  if (amount <= 0.01) return;
  g.save(); g.lineCap = "round"; g.globalCompositeOperation = "multiply";
  g.strokeStyle = `rgba(170,150,120,${0.2 * amount})`; g.lineWidth = 0.0001;
  g.beginPath();
  for (let i = 0; i < 3200; i++) {
    const x = -0.02 + hash(i, 1, 9) * 0.16, y = 0.105 + hash(i, 2, 9) * 0.11, a = hash(i, 3, 9) * TAU, l = 0.0002 + hash(i, 4, 9) * 0.0009;
    g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
  }
  g.stroke();
  g.restore();
}

/**
 * The Jack's eye, big (head-local units, the head facing +x, exactly over the puppet's own small eye).
 *   detail 0..1  the fine print that only a close-up can show (the eye also opens a little wider: he SEES)
 *   lid 0..1     the upper lid coming down (a blink)
 *   tiny         a canvas with the twin standing in the pupil (or null), tinyAlpha 0..1
 */
export function drawEye(g, { detail = 0, lid = 0, tiny = null, tinyAlpha = 1, foil = true }) {
  const IX = 0.058, IY = 0.16, IR = lerp(0.0125, 0.0138, detail);
  const UP = lerp(0.184, 0.1905, detail), LO = lerp(0.14, 0.1375, detail);       // control points of the almond
  const lidY = (x) => { const u = clamp((x - 0.022) / 0.064); return (1 - u) * (1 - u) * 0.158 + 2 * u * (1 - u) * (UP + 0.002) + u * u * 0.162; };
  g.save();
  g.lineCap = "round"; g.lineJoin = "round";
  const almond = new Path2D();
  almond.moveTo(0.024, 0.157); almond.quadraticCurveTo(0.05, UP, 0.082, 0.161); almond.quadraticCurveTo(0.052, LO, 0.024, 0.157); almond.closePath();
  g.fillStyle = PAL.white; g.fill(almond);
  g.save(); g.clip(almond);
  // the white of the eye gets a little shade under the lid
  if (detail > 0) {
    const sh = g.createLinearGradient(0, 0.18, 0, 0.16);
    sh.addColorStop(0, `rgba(60,48,40,${0.34 * detail})`); sh.addColorStop(1, "rgba(60,48,40,0)");
    g.fillStyle = sh; g.fillRect(0, 0.13, 0.12, 0.07);
  }
  // iris: ink, with a ring of fine foil rays round the rim (the eye of the card back, in small)
  g.fillStyle = PAL.ink; g.beginPath(); g.arc(IX, IY, IR, 0, TAU); g.fill();
  if (detail > 0.02) {
    g.globalAlpha = detail;
    g.strokeStyle = foil ? PAL.gold : PAL.goldDeep; g.lineWidth = 0.00034; g.beginPath();
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * TAU, r0 = IR - (i % 2 ? 0.0022 : 0.0029), r1 = IR - 0.0006;
      g.moveTo(IX + Math.cos(a) * r0, IY + Math.sin(a) * r0); g.lineTo(IX + Math.cos(a) * r1, IY + Math.sin(a) * r1);
    }
    g.stroke();
    g.lineWidth = 0.00028; g.beginPath(); g.arc(IX, IY, IR - 0.0033, 0, TAU); g.stroke();
    g.globalAlpha = 1;
  }
  // the twin in the pupil: a little pool of cold light under his feet, then the figure
  if (tiny && tinyAlpha > 0.004) {
    const k = 0.0086, fy = IY - 0.0094;                 // tiny puppet units -> head units; his floor
    g.save(); g.globalAlpha = tinyAlpha;
    g.save(); g.translate(IX, fy); g.scale(1, 0.3);
    const fl = g.createRadialGradient(0, 0, 0, 0, 0, 0.0062);
    fl.addColorStop(0, "rgba(150,200,255,0.5)"); fl.addColorStop(1, "rgba(150,200,255,0)");
    g.fillStyle = fl; g.fillRect(-0.007, -0.007, 0.014, 0.014);
    g.restore();
    g.translate(IX, fy); g.scale(k, -k);
    g.imageSmoothingQuality = "high";
    g.drawImage(tiny, -1.2, -2.3, 2.4, 2.4);
    g.restore();
  }
  // highlight: a dot from afar; from close it is the reflection of a card
  g.fillStyle = PAL.white;
  if (detail < 1) { g.globalAlpha = 1 - detail; g.beginPath(); g.arc(0.062, 0.164, 0.0035, 0, TAU); g.fill(); }
  if (detail > 0) {
    g.globalAlpha = detail;
    g.save(); g.translate(0.0668, 0.1664); g.rotate(-0.32);
    g.beginPath(); g.roundRect(-0.0013, -0.0019, 0.0026, 0.0038, 0.0004); g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
  // the lid coming down
  const cy = lerp(UP + 0.002, 0.1405, lid);
  if (lid > 0.001) {
    const skin = new Path2D();
    skin.moveTo(0.018, 0.158); skin.quadraticCurveTo(0.05, UP + 0.012, 0.09, 0.162); skin.quadraticCurveTo(0.05, cy, 0.018, 0.158); skin.closePath();
    g.fillStyle = PAL.ivory; g.fill(skin);
  }
  g.restore();
  g.strokeStyle = PAL.ink; g.lineWidth = 0.0045; g.stroke(almond);
  if (lid > 0.001) {                                    // the lid's skin also hides the upper keyline
    const skin = new Path2D();
    skin.moveTo(0.022, 0.158); skin.quadraticCurveTo(0.05, UP + 0.002, 0.086, 0.162); skin.quadraticCurveTo(0.05, cy, 0.022, 0.158); skin.closePath();
    g.save(); g.clip(almond); g.fillStyle = PAL.ivory; g.fill(skin); g.restore();
  }
  const TH = 0.0095, wing = 0.006 * detail;
  g.fillStyle = PAL.ink; g.beginPath();
  g.moveTo(0.022 - wing, 0.158 - wing * 0.25); g.quadraticCurveTo(0.05, cy + TH, 0.086 + wing * 0.4, 0.162);
  g.quadraticCurveTo(0.05, cy - TH, 0.022 - wing, 0.158 - wing * 0.25); g.closePath(); g.fill();
  if (detail < 0.995) {
    g.strokeStyle = PAL.ink; g.lineWidth = TH * (1 - detail);
    g.beginPath(); g.moveTo(0.022, 0.158); g.quadraticCurveTo(0.05, cy, 0.086, 0.162); g.stroke();
  }
  if (detail > 0.02) {                                  // a fine crease above the lid
    g.globalAlpha = detail * (1 - 0.6 * lid); g.lineWidth = 0.0011;
    g.beginPath(); g.moveTo(0.027, lidY(0.027) + 0.008); g.quadraticCurveTo(0.051, UP + 0.0145, 0.083, lidY(0.083) + 0.008); g.stroke();
    g.globalAlpha = 1;
  }
  fibres(g, detail);
  g.restore();
}

/** Offscreen canvases for the tiny twin: the puppet, then turned into the card's cold negative. */
export function makeTiny() {
  const N = 640, a = makeCanvas(N, N), m = makeCanvas(N, N);
  const ga = a.getContext("2d"), gm = m.getContext("2d");
  const ppu = N / 2.4;
  return {
    canvas: a,
    /** Draw the twin in `pose`. */
    paint(pose, crk) {
      ga.setTransform(1, 0, 0, 1, 0, 0); ga.globalCompositeOperation = "source-over"; ga.globalAlpha = 1;
      ga.clearRect(0, 0, N, N);
      ga.setTransform(ppu, 0, 0, -ppu, N / 2, 2.3 * ppu);
      drawPuppet(ga, pose, { skin: "jack", ppu, shadow: 0, cracks: crk, seed: 5 });
      gm.setTransform(1, 0, 0, 1, 0, 0); gm.clearRect(0, 0, N, N); gm.drawImage(a, 0, 0);
      ga.setTransform(1, 0, 0, 1, 0, 0);
      ga.globalCompositeOperation = "difference"; ga.fillStyle = "#ffffff"; ga.fillRect(0, 0, N, N);
      ga.globalCompositeOperation = "multiply"; ga.fillStyle = "#c4e0ff"; ga.fillRect(0, 0, N, N);
      ga.globalCompositeOperation = "destination-in"; ga.drawImage(m, 0, 0);
      ga.globalCompositeOperation = "source-over";
    },
  };
}

// ---- the sharp picture ----------------------------------------------------------------------------------
/** Size of the sharp-picture layer in puppet units: the whole picture of the card (both halves, the mirror line
 *  and the gold frame) with a little margin. Its centre is the card's centre. */
export const PIC = { w: 2 * PIC_X + 0.08, h: 2.12 + 0.08 };
/**
 * The card's picture redrawn in vector at whatever size the camera needs (layer units = puppet units, origin at the
 * card centre, y up): the Jack above the mirror line, the twin as a cold negative below it, the line, the frame.
 * It is the same drawing as paintCourtCard and registers exactly with the card's own print.
 *   opts: { pose, low, featherLag, lowFeatherLag, cracks, eye (drawEye opts or null), strings 0..1, upper, lower (draw that half) }
 */
export function drawPicture(g, L, { pose, low, featherLag = 0, lowFeatherLag = 0, cracks = 0, eye = null, strings = 0, upper = true, lower = true }) {
  const ppu = Math.min(L.ppu, 2400);
  const half = (p, o) => {
    g.beginPath(); g.rect(-PIC_X, 0, 2 * PIC_X, 1.06); g.clip();
    g.fillStyle = PAL.ivory; g.fillRect(-PIC_X, 0, 2 * PIC_X, 1.06);
    g.strokeStyle = PAL.gold; g.lineWidth = 0.0035 * HH; g.beginPath();
    for (let i = -8; i <= 8; i++) {
      const a = Math.PI / 2 - i * 0.2;
      g.moveTo(Math.cos(a) * 0.06 * HH, Math.sin(a) * 0.06 * HH); g.lineTo(Math.cos(a) * HH, Math.sin(a) * HH);
    }
    g.stroke();
    g.translate(0, -LINE);
    if (o.strings > 0) {                                  // the first strings come down for his wrists
      const J0 = solve(fullPose(p));
      g.save(); g.globalAlpha = clamp(o.strings); g.strokeStyle = PAL.gold; g.lineWidth = 0.007; g.beginPath();
      for (const n of ["wrL", "wrR"]) { g.moveTo(J0[n][0], J0[n][1]); g.lineTo(J0[n][0] * 0.82, PIC_TOP + 0.1); }
      g.stroke(); g.restore();
    }
    return drawPuppet(g, p, { skin: "jack", bust: true, ppu, shadow: 0.4, featherLag: o.lag || 0, cracks: o.cracks || 0, seed: 5 });
  };
  if (upper) {
    g.save();
    const J = half(pose, { lag: featherLag, strings });
    if (eye) {
      g.save();
      g.translate(J.neck[0], J.neck[1]); g.rotate(J.headA); g.scale(J.pose.face < 0 ? -1 : 1, 1);
      drawEye(g, eye);
      g.restore();
    }
    g.restore();
  }
  if (lower) {
    g.save(); g.rotate(Math.PI);
    half(low, { lag: lowFeatherLag, cracks });
    g.restore();
    // the twin's half becomes the cold negative (as paintCourtCard does it)
    g.save();
    g.beginPath(); g.rect(-PIC_X, -1.06, 2 * PIC_X, 1.06); g.clip();
    g.globalCompositeOperation = "difference"; g.fillStyle = "#ffffff"; g.fillRect(-PIC_X - 0.1, -1.2, 2 * PIC_X + 0.2, 1.3);
    g.globalCompositeOperation = "multiply"; g.fillStyle = "#a9cdfb"; g.fillRect(-PIC_X - 0.1, -1.2, 2 * PIC_X + 0.2, 1.3);
    g.restore();
  }
  // the mirror line and the frame
  const y0 = lower ? -1.06 : 0, y1 = upper ? 1.06 : 0;
  g.fillStyle = PAL.gold; g.fillRect(-PIC_X, -0.0075 * HH, 2 * PIC_X, 0.015 * HH);
  g.strokeStyle = PAL.ink; g.lineWidth = 0.0022 * HH; g.strokeRect(-PIC_X, -0.0075 * HH, 2 * PIC_X, 0.015 * HH);
  g.lineJoin = "miter";
  g.strokeStyle = PAL.gold; g.lineWidth = 0.0105 * HH; g.strokeRect(-PIC_X, y0, 2 * PIC_X, y1 - y0);
  g.strokeStyle = PAL.ink; g.lineWidth = 0.0024 * HH; const o = 0.0065 * HH;
  g.strokeRect(-PIC_X - o, y0 - o, 2 * PIC_X + 2 * o, y1 - y0 + 2 * o);
  g.strokeRect(-PIC_X + o, y0 + o, 2 * PIC_X - 2 * o, y1 - y0 - 2 * o);
}

// ---- the cracks that creep over the twin (3.3 - 4.6) -----------------------------------------------------------
// The puppet's own cracks are hairlines of ink: right, but too faint to be SEEN creeping from this distance. So the
// scene draws them once more on a sheet over the card, as light: the puppet is drawn through a context that keeps
// only the crack strokes (everything else erases, so the pieces in front still hide the cracks behind them).
function crackContext(g, onCrack) {
  let pts = [];
  const erase = (fn) => { const op = g.globalCompositeOperation; g.globalCompositeOperation = "destination-out"; fn(); g.globalCompositeOperation = op; };
  const own = {
    beginPath: () => { pts = []; g.beginPath(); },
    moveTo: (x, y) => { pts.push([x, y]); g.moveTo(x, y); },
    lineTo: (x, y) => { pts.push([x, y]); g.lineTo(x, y); },
    stroke: (p) => { if (!p && g.lineJoin === "miter") onCrack(g, pts); else erase(() => (p ? g.stroke(p) : g.stroke())); },
    fill: (...a) => erase(() => g.fill(...a)),
    fillRect: (...a) => erase(() => g.fillRect(...a)),
  };
  return new Proxy(g, {
    get: (o, k) => (k in own ? own[k] : typeof o[k] === "function" ? o[k].bind(o) : o[k]),
    set: (o, k, v) => { o[k] = v; return true; },
  });
}
/** Size of the scar layer (puppet units): the twin's half of the picture. */
export const SCAR = { w: 2 * PIC_X, h: 1.06 };
/**
 * The twin's cracks as light (draw into a layer that lies over the twin's half; layer units = puppet units).
 *   amount = story.cracks(t), t = time (the newest piece of every crack flashes, a glint runs along each crack)
 */
export function drawScars(g, L, { low, lowFeatherLag = 0, amount, t, glow = 1 }) {
  if (amount <= 0) return;
  // every crack grows by one segment at the same moments: (m - 0.5) / 36 of the amount (see cracks() in puppet.js)
  const m = Math.max(2, Math.round(clamp(amount * 3) * 12));
  const tStep = m <= 2 ? T.creep0 : T.creep0 + ((m - 0.5) / 36 / 0.25) * (T.whip - T.creep0);
  const flash = decay(Math.max(0, t - tStep), 0.09);
  let n = 0;
  const onCrack = (c, pts) => {
    const i = n++;
    c.save();
    c.globalCompositeOperation = "source-over"; c.lineJoin = "round"; c.lineCap = "round";
    c.strokeStyle = `rgba(150,200,255,${0.3 * glow})`; c.lineWidth = 0.026; c.stroke();
    c.strokeStyle = `rgba(232,244,255,${0.95 * glow})`; c.lineWidth = 0.0085; c.stroke();
    if (pts.length >= 2) {
      // the newest piece: it has just split
      const a = pts[pts.length - 2], b = pts[pts.length - 1];
      if (flash > 0.02) {
        c.strokeStyle = `rgba(255,255,255,${flash})`; c.lineWidth = 0.0085 + 0.016 * flash;
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        c.fillStyle = `rgba(255,255,255,${flash})`; c.beginPath(); c.arc(b[0], b[1], 0.012 + 0.012 * flash, 0, TAU); c.fill();
      }
      // a glint that runs along the crack, again and again
      let total = 0; const seg = [];
      for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(d); total += d; }
      const s = ((t * 1.25 + hash(i, 3, 41)) % 1.3) * (total + 0.08) - 0.04, len = 0.05;
      if (total > 1e-4 && s > -len && s < total + len) {
        const at = (q) => { let r = clamp(q, 0, total); for (let k = 0; k < seg.length; k++) { if (r <= seg[k] || k === seg.length - 1) { const u = seg[k] > 0 ? Math.min(1, r / seg[k]) : 0; return [lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u)]; } r -= seg[k]; } return pts[pts.length - 1]; };
        c.strokeStyle = `rgba(255,255,255,${0.95 * glow})`; c.lineWidth = 0.014;
        c.beginPath();
        for (let q = 0; q <= 4; q++) { const p = at(s - len / 2 + (len * q) / 4); if (q === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); }
        c.stroke();
      }
    }
    c.restore();
  };
  g.save();
  g.translate(0, 0.53); g.rotate(Math.PI); g.translate(0, -LINE);          // the twin hangs head-down from the line
  g.beginPath(); g.rect(-PIC_X, LINE, 2 * PIC_X, 1.06); g.clip();
  drawPuppet(crackContext(g, onCrack), low, { skin: "jack", bust: true, ppu: L.ppu, shadow: 0, featherLag: lowFeatherLag, cracks: amount, seed: 5 });
  g.restore();
}

// ---- lettering on the mirror line ------------------------------------------------------------------------
export const TYPE = { size: 0.92, spacing: 0.21, font: "LatoBold", weight: 700, cap: 0.92 * 0.72, base: 0.075 };
/** One word standing on the line with its reflection under it. rise 0..1 = how far it has surfaced. */
export function paintWord(L, word, rise) {
  L.draw((g) => {
    const { size, spacing, font, weight, cap, base } = TYPE, sink = (1 - rise) * (cap + 0.14), lip = 0.026;
    const txt = (alpha) => L.text(word, spacing / 2, base - sink, size, { font, weight, color: rgba(PAL.silver, alpha), baseline: "alphabetic", spacing });
    g.save(); g.beginPath(); g.rect(-L.w / 2, lip, L.w, L.h); g.clip(); txt(1); g.restore();
    // the reflection: the same word upside-down under the line, fading with depth
    g.save(); g.beginPath(); g.rect(-L.w / 2, -L.h, L.w, L.h - lip); g.clip();
    g.scale(1, -1); txt(0.42);
    g.restore();
    g.save(); g.globalCompositeOperation = "destination-out";
    const gr = g.createLinearGradient(0, -0.04, 0, -(cap + 0.16));
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = gr; g.fillRect(-L.w / 2, -L.h / 2, L.w, L.h / 2 - lip);
    g.restore();
  });
}
/** Widths of words in world units (measured with the lettering font). */
export function measureWords(words) {
  const g = makeCanvas(8, 8).getContext("2d");
  g.font = `${TYPE.weight} 100px "${TYPE.font}"`; g.letterSpacing = `${(TYPE.spacing / TYPE.size) * 100}px`;
  return words.map((w) => (g.measureText(w).width / 100) * TYPE.size);
}

// ---- the cracks in the glass ------------------------------------------------------------------------------
/** A star of cracks: polylines from the centre with branches, plus chords between neighbours (a web). */
export function makeStar(seed, n, len, a0 = 0) {
  const lines = [];
  const radials = [];
  for (let i = 0; i < n; i++) {
    let a = a0 + ((i + (hash(i, seed, 1) - 0.5) * 0.7) / n) * TAU;
    const L = len * (0.55 + 0.9 * hash(i, seed, 2)), m = 5 + Math.floor(hash(i, seed, 3) * 3);
    let x = Math.cos(a) * 0.03, y = Math.sin(a) * 0.03;
    const pts = [[x, y]];
    for (let k = 0; k < m; k++) {
      a += (hash(i, seed, 10 + k) - 0.5) * 0.62;
      const st = (L / m) * (0.6 + 0.8 * hash(i, seed, 30 + k));
      x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push([x, y]);
      if ((k === 1 || k === 3) && hash(i, seed, 50 + k) < 0.55) {
        const b = a + (hash(i, seed, 60 + k) < 0.5 ? 1 : -1) * (0.55 + 0.5 * hash(i, seed, 70 + k)), bl = st * (0.6 + 0.7 * hash(i, seed, 80 + k));
        lines.push({ pts: [[x, y], [x + Math.cos(b) * bl * 0.55, y + Math.sin(b) * bl * 0.55], [x + Math.cos(b + 0.3) * bl, y + Math.sin(b + 0.3) * bl]], w: 0.55, from: (k + 1) / m });
      }
    }
    radials.push(pts); lines.push({ pts, w: 1, from: 0 });
  }
  for (const f of [0.3, 0.62]) for (let i = 0; i < n; i++) {
    if (hash(i, seed, 90 + f * 10) > 0.62) continue;
    const A = radials[i], B = radials[(i + 1) % n];
    const pa = A[Math.min(A.length - 1, Math.round(f * (A.length - 1)))], pb = B[Math.min(B.length - 1, Math.round(f * (B.length - 1) * (0.8 + 0.4 * hash(i, seed, 95))))];
    lines.push({ pts: [pa, [(pa[0] + pb[0]) / 2 * 0.96, (pa[1] + pb[1]) / 2 * 0.96], pb], w: 0.45, from: f });
  }
  return lines;
}
/** Draw a star at (cx, cy), grown to fraction `grow` (0..1) of every crack; width in layer units. */
export function drawStar(g, lines, cx, cy, grow, width, color) {
  if (grow <= 0) return;
  g.save(); g.translate(cx, cy); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = color;
  for (const ln of lines) {
    const k = clamp((grow - ln.from * 0.6) / (1 - ln.from * 0.6));
    if (k <= 0) continue;
    let total = 0; const seg = [];
    for (let i = 1; i < ln.pts.length; i++) { const d = Math.hypot(ln.pts[i][0] - ln.pts[i - 1][0], ln.pts[i][1] - ln.pts[i - 1][1]); seg.push(d); total += d; }
    let left = total * k, done = 0;
    for (let i = 1; i < ln.pts.length && left > 0; i++) {
      const d = seg[i - 1], u = Math.min(1, left / d), a = ln.pts[i - 1], b = ln.pts[i];
      g.lineWidth = width * ln.w * lerp(1, 0.3, done / total);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); g.stroke();
      left -= d; done += d;
    }
  }
  g.restore();
}
