// Parts of S12 (bars 12-13, 38.4-44.8): the choreography, the timing curves shared by the dance and the set
// (film transport, crop window), and the painters for the credit roll and the film-strip edges.
// Everything here is a pure function of t.
import { at } from "../core/time.js";
import { clamp, ease, span, lerp } from "../core/util.js";
import { dance, combine, reach, perform, fullPose } from "../core/choreo.js";
import { solve, figurePoint } from "../core/rig.js";
import { PAL } from "../core/paper.js";
import { drawSuit } from "../core/cards.js";

export const T0 = at(12), B13 = at(13), T1 = at(14);          // 38.4, 41.6, 44.8
const S16 = 0.2;

// ---- small timing helpers ---------------------------------------------------------------------------------
/** A step that STARTS on its tick: 0 before, most of the way within one frame, a small overshoot, then 1. */
export const snapStep = (dt, tau = 0.022, w = 36) => (dt <= 0 ? 0 : 1 - Math.exp(-dt / tau) * Math.cos(dt * w));
/** A move that ARRIVES on its tick (accelerating: a press closing), travel time `dur` before it. */
export const slam = (t, tick, dur = 0.1) => ease.inQuad(span(t, tick - dur, tick));
/** Stutter between two positions: 0 -> 1 -> 0 -> 1 ... one flip every `period` seconds from t0 (snappy, then held). */
export function stutter(t, t0, period = 0.1) {
  if (t < t0) return 0;
  const x = (t - t0) / period, n = Math.floor(x), f = x - n;
  const from = n % 2, to = 1 - from;
  return lerp(from, to, ease.outCubic(f / 0.55));
}

// ---- the film transport (bar 12) -----------------------------------------------------------------------------
// S = how many card pitches the strips have run. One card height per beat, stepping on the sixteenths. In the
// gap (39.2-39.8) the film hangs mid-step; on 40.4 it jams and judders; on 40.8 it goes slack.
export const JAM = T0 + 2.0, SLACK = T0 + 2.4, OUT = T0 + 2.8;          // 40.4, 40.8, 41.2
export function filmRun(t) {
  let S = 0;
  for (const k of [1, 2, 3]) S += 0.25 * snapStep(t - (T0 + k * S16));     // 38.6 38.8 39.0
  // 39.2: the step starts and is suspended half way while he hangs; it completes ON the landing kick
  S += 0.25 * (0.4 * snapStep(t - (T0 + 0.8)) + 0.12 * span(t, T0 + 0.8, T0 + 1.4) + 0.48 * snapStep(t - (T0 + 1.4)));
  for (const k of [8, 9]) S += 0.25 * snapStep(t - (T0 + k * S16));        // 40.0 40.2
  return S;
}
/** The jam: -1..1, a lurch forward and back on every sixteenth from 40.4 (the mechanism tries and fails). */
export function judder(t) {
  if (t < JAM || t >= SLACK + 0.3) return 0;
  let j = 0;
  for (const k of [0, 1]) { const dt = t - (JAM + k * S16); if (dt >= 0) j += Math.sin(dt * 2 * Math.PI * 10) * Math.pow(0.5, dt / 0.07); }
  // a fine continuous rattle between the lurches
  j += 0.22 * Math.sin((t - JAM) * 2 * Math.PI * 15) * (t < SLACK ? 1 : 0);
  return clamp(j, -1.2, 1.2);
}
/** Credit roll height in units (how far the head of the roll has risen above the floor line). */
export function creditRise(t) {
  const a = T0 + 1.4;                                         // 39.8 "credits"
  if (t < a) return -1;
  let s = 1.28 * snapStep(t - a, 0.03, 30) + 0.84 * snapStep(t - (a + 0.2), 0.026, 32) + 0.84 * snapStep(t - (a + 0.4), 0.026, 32);
  s += 0.11 * judder(t);
  if (t >= SLACK) { const u = span(t, SLACK, SLACK + 0.28); s -= 5.4 * (0.3 * u + 0.7 * u * u); }   // 40.8: the credits drop away
  return s;
}

// ---- the crop window (bar 13) --------------------------------------------------------------------------------
// Rectangles at the Jack's plane (units, his floor point = origin): centre x/y, half width, half height.
export const R1 = { cx: 0, cy: 1.12, hw: 0.84, hh: 1.27 };      // the whole figure, arms out: fingertips on the sides
export const R2 = { cx: 0, cy: 1.43, hw: 0.74, hh: 0.93 };      // waist up
export const R3 = { cx: 0, cy: 1.67, hw: 0.65, hh: 0.53 };       // head and chest
const mixRect = (a, b, k) => ({ cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), hw: lerp(a.hw, b.hw, k), hh: lerp(a.hh, b.hh, k) });
/** The crop rectangle the brackets mark (without the leap offset). It presses in ON 42.0 and 42.2. */
export function cropRect(t) {
  const k2 = slam(t, B13 + 0.4), k3 = slam(t, B13 + 0.6);
  let r = mixRect(mixRect(R1, R2, k2), R3, k3);
  // rebound after each slam
  const rb = 0.03 * (Math.pow(0.5, Math.max(0, t - (B13 + 0.4)) / 0.03) * (t >= B13 + 0.4 ? 1 : 0) + Math.pow(0.5, Math.max(0, t - (B13 + 0.6)) / 0.03) * (t >= B13 + 0.6 ? 1 : 0));
  r.hw += rb; r.hh += rb * 0.6;
  return r;
}

/** 44.4: how far (units) the black sheets have been torn away, dt seconds after the kick. A jump ON the kick
 *  (most of a unit inside the first frame), then they sail out: the last one leaves the picture about five frames later. */
export function ripTravel(dt) {
  if (dt <= 0) return 0;
  return 0.9 * (1 - Math.exp(-dt / 0.012)) + 30 * dt;
}

// ---- choreography --------------------------------------------------------------------------------------------
const FRAME = combine("stand", "frame", { head: 2 });
const ROLL_BASE = combine("plie", { aL: [40, 70, 0], aR: [40, 70, 0], hL: "fist", hR: "fist", head: 4, y: -0.16, fL: [-0.3, 0, 0], fR: [0.3, 0, 0] });
// the strings wrench him: limbs at odd angles, one knee in
const BROKEN_A = { tilt: 17, y: -0.05, pelvis: -6, spine: 9, head: -26, face: 1, aL: [160, 16, 46], aR: [34, -98, 52], hL: "open", hR: "open",
  fL: [-0.2, 0, 0], fR: [0.36, 0.17, 30], kL: 1, kR: -1 };
const BROKEN_B = { tilt: -16, y: -0.16, pelvis: 8, spine: -12, head: 22, face: -1, aL: [74, -150, -34], aR: [166, -52, 74], hL: "open", hR: "open",
  fL: [-0.42, 0.2, 36], fR: [0.16, 0, 0], kL: -1, kR: 1 };
const BROKEN_C = { tilt: -21, y: -0.1, pelvis: 10, spine: -6, head: 12, face: -1, aL: [124, 64, -80], aR: [112, -128, 30], hL: "open", hR: "fist",
  fL: [-0.34, 0.32, 40], fR: [0.2, 0, 0], kL: -1, kR: -1 };
const LIMP = combine("slump", { tilt: -6, y: -0.22, head: -22, face: 1, aL: [150, -30, -64], aR: [12, 10, 0], spine: 8 });

export const DANCE = dance([
  // ---- bar 12: "X'x xxxxxx xxxx x xxxxx, xxx xxx xxxxxxx xxxxx xxxx"
  { t: T0, pose: FRAME },                                                                                     // kick 38.4: the viewfinder
  { t: T0 + 0.2, pose: combine("stand", "frameR", { face: -1, head: 2 }), in: 0.09 },                          // 38.6 "movie": flip it
  { t: T0 + 0.4, pose: combine("jackOpen", { head: 13, face: 1, hL: "open", hR: "open" }), in: 0.1 },           // 38.8: the star
  { t: T0 + 0.76, pose: combine("stand", { aL: [22, -108, 0], aR: [22, -108, 0], hL: "fist", hR: "fist", head: -8 }), in: 0.2 },   // wind-up
  { t: T0 + 0.9, pose: combine("pointUp", { aL: [58, -122, 0], head: 16, fL: [-0.13, 0, 0], fR: [0.13, 0, 0] }), in: 0.1 },        // in the air: the poster pose
  { t: T0 + 1.4, pose: ROLL_BASE, in: 0.1 },                                                                    // kick 39.8 "credits": lands rolling
  { t: SLACK, pose: combine("stand", "shrug", { head: -16, face: 1, y: -0.06 }), in: 0.09 },                    // snare 40.8: they never roll
  { t: OUT, pose: combine("akimbo", { face: -1, head: 5 }), in: 0.1 },                                          // kick 41.2: watches the strips go
  { t: OUT + 0.2, pose: combine("akimbo", { face: 1, head: 5 }), in: 0.08 },                                    // 41.4
  // ---- bar 13: "Xxxx xxx' xxxx xxx xxx xxx xxxxx xx xxx xxxx xxxx xxxxxxx"
  { t: B13, pose: combine("stand", "table", { head: 6, face: 1, fL: [-0.2, 0, 0], fR: [0.2, 0, 0] }), in: 0.08 },   // kick 41.6: brackets snap, palms out
  { t: B13 + 0.4, pose: combine("stand", "table", { head: 0, y: -0.05, face: -1 }), in: 0.1 },                   // 42.0 the frame presses in
  { t: B13 + 0.6, pose: combine("stand", "table", { head: -9, y: -0.08, face: 1, shrugL: 0.04, shrugR: 0.04 }), in: 0.1 },   // 42.2 head and chest
  { t: B13 + 0.93, pose: combine("hang", { head: -30 }), in: 0.13 },                                            // gap: he hangs
  { t: B13 + 1.4, pose: FRAME, in: 0.1 },                                                                       // kick 43.0: lands composed, framing himself
  { t: B13 + 1.6, pose: combine("stand", "frameR", { face: -1, head: 2 }), in: 0.09 },                           // 43.2
  { t: B13 + 1.8, pose: BROKEN_A, in: 0.07 },                                                                   // kick 43.4 "lose"
  { t: B13 + 2.0, pose: BROKEN_B, in: 0.07 },                                                                   // kick 43.6 "control"
  { t: B13 + 2.2, pose: BROKEN_C, in: 0.07 },                                                                   // 43.8
  { t: B13 + 2.4, pose: LIMP, in: 0.07 },                                                                       // snare 44.0: cropped out
  { t: B13 + 2.8, pose: combine("jackOpen", { head: 14, face: 1, stretch: 1.03 }), in: 0.07 },                   // kick 44.4: rips the mattes away
]);

/** Groove settings at t: the puppet stops breathing when the film jams, when he is squeezed and when he breaks. */
function grooveAt(t) {
  let amount = 1;
  if (t >= JAM && t < SLACK) amount = 0;
  else if (t >= B13 && t < B13 + 1.4) amount = 0.25;
  else if (t >= B13 + 1.8 && t < B13 + 2.8) amount = 0;
  return { bounce: 0.05, rate: 2, nod: 3, amount };
}

const ROLL_W = (2 * Math.PI) / 0.4;                 // one turn of the forearms per eighth
/** "Roll it": the angle of the forearms' circle. Runs from 39.8, stalls between two positions from 40.4. */
function rollAngle(t) {
  const a = T0 + 1.4;
  if (t < JAM) return 0.6 - ROLL_W * (t - a);
  return 0.6 - ROLL_W * (JAM - a) - 0.75 * stutter(t, JAM, 0.1);
}
/** The complete performance pose at time t (dance + groove + voice), with the procedural arm work layered in. */
export function poseAt(t, seed = 0) {
  const p = perform(DANCE, t, grooveAt(t), { seed });
  // -- "roll it": forearms circle each other in front of the chest (39.8-40.8)
  const rw = Math.min(span(t, T0 + 1.32, T0 + 1.4), 1 - span(t, SLACK - 0.09, SLACK - 0.01));
  if (rw > 0) {
    const q = fullPose(p), J = solve(q), phi = rollAngle(t), r = 0.17;
    const cx = J.chest[0], cy = J.chest[1] - 0.2;
    reach(q, "L", cx - 0.03 + Math.cos(phi) * r, cy + Math.sin(phi) * r, -1, null);       // elbows out and down
    reach(q, "R", cx + 0.03 - Math.cos(phi) * r, cy - Math.sin(phi) * r, 1, null);
    for (const s of ["aL", "aR"]) p[s] = p[s].map((v, i) => lerp(v, q[s][i], rw));
    p.hL = p.hR = "fist";
    if (t >= JAM && t < SLACK) { const st = stutter(t, JAM, 0.1); p.y -= 0.022 * st; p.head -= 5 * st; }
  }
  // -- the mime: flat palms on the mattes as they close in from the sides (41.6-42.4)
  const mw = Math.min(span(t, B13 - 0.03, B13), 1 - span(t, B13 + 0.8, B13 + 0.93));
  if (mw > 0) {
    const q = fullPose(p), J = solve(q), r = cropRect(t);
    const wx = r.hw - 0.05, wy = J.shL[1] + 0.01;
    reach(q, "L", -wx, wy, 1, 90);
    reach(q, "R", wx, wy, -1, 90);
    for (const s of ["aL", "aR"]) p[s] = p[s].map((v, i) => lerp(v, q[s][i], mw));
    p.hL = p.hR = "flat";
  }
  return p;
}
/** Figure-local position (after tilt / stretch) of the eye of a pose. */
export function eyePoint(pose) {
  const p = fullPose(pose), J = solve(p), a = J.headA, ex = 0.056 * p.face, ey = 0.162;
  return figurePoint(p, [J.neck[0] + ex * Math.cos(a) - ey * Math.sin(a), J.neck[1] + ex * Math.sin(a) + ey * Math.cos(a)]);
}
/** Figure-local position (after tilt / stretch / turn) of a named joint of a pose. */
export function jointPoint(pose, name) { const p = fullPose(pose); return figurePoint(p, solve(p)[name]); }

// ---- painters ------------------------------------------------------------------------------------------------
const K = 200;       // text is set at K px per unit and scaled, so that tiny unit sizes shape cleanly
/** Small caps (first letter of every word larger) at (x, y) in a y-up context. Returns the width in units. */
export function smallCaps(g, str, x, y, size, { font = "LatoBold", weight = 700, color = PAL.ivory, align = "left", track = 0.08, low = 0.78, shadowPx = 0 } = {}) {
  const runs = [];
  str.split(" ").forEach((word, i) => {
    if (i) runs.push([" ", low]);
    const digits = /^[0-9]+$/.test(word);
    if (word === "OF") { runs.push([word, low]); return; }
    runs.push([word[0], 1]);
    if (word.length > 1) runs.push([word.slice(1), digits ? 1 : low]);
  });
  g.save();
  g.translate(x, y); g.scale(1 / K, -1 / K);
  g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillStyle = color;
  if (shadowPx) { g.shadowColor = "rgba(0,0,0,0.95)"; g.shadowBlur = shadowPx; }
  const setFont = (k) => { g.font = `${weight} ${size * k * K}px "${font}"`; g.letterSpacing = `${size * k * K * track}px`; };
  const ws = runs.map(([txt, k]) => { setFont(k); return g.measureText(txt).width; });
  const w = ws.reduce((a, b) => a + b, 0);
  let cx = align === "right" ? -w : align === "center" ? -w / 2 : 0;
  runs.forEach(([txt, k], i) => { setFont(k); g.fillText(txt, cx, 0); cx += ws[i]; });
  g.restore();
  return w / K;
}

// The cast, in small caps: the role, and the card that plays it. No real names.
export const CREDITS = [
  ["THE KING", "K OF SPADES", "spade"],
  ["THE QUEEN", "Q OF HEARTS", "heart"],
  ["THE BOY", "J OF MIRRORS", "eye"],
  ["THE SHADOW", "HIMSELF", null],
  ["MAMA", "Q OF MIRRORS", "eye"],
  ["THE DECK", "56 CARDS", null],
  ["A MILLION", "10 OF MIRRORS", "eye"],
  ["THE KING", "K OF HEARTS", "heart"],
  ["THE QUEEN", "Q OF DIAMONDS", "diamond"],
  ["THE KING", "K OF CLUBS", "club"],
  ["THE QUEEN", "Q OF SPADES", "spade"],
  ["THE DECK", "56 CARDS", null],
];
export const CREDIT_PITCH = 0.43, CREDIT_GUTTER = 0.86, CREDIT_SIZE = 0.2;
/** Paint the whole roll on a Layer of size w x h (units). Line k sits at y = h/2 - 0.5 - k * CREDIT_PITCH. */
export function paintCredits(L) {
  L.draw((g) => {
    const top = L.h / 2 - 0.5;
    // head ornament: a hairline either side of the gutter, a small diamond at each inner end
    g.fillStyle = PAL.gold;
    for (const s of [-1, 1]) {
      g.fillRect(s > 0 ? CREDIT_GUTTER : -CREDIT_GUTTER - 1.9, top + 0.3, 1.9, 0.012);
      g.save(); g.translate(s * CREDIT_GUTTER, top + 0.306); g.rotate(Math.PI / 4); g.fillRect(-0.035, -0.035, 0.07, 0.07); g.restore();
    }
    CREDITS.forEach(([role, name, suit], k) => {
      const y = top - k * CREDIT_PITCH;
      const sh = 0.07 * L.ppu;
      for (let pass = 0; pass < 2; pass++)       // twice: the first pass lays a dark halo that lifts the type off the sunburst
        smallCaps(g, role, -CREDIT_GUTTER, y, CREDIT_SIZE * 0.9, { font: "LatoBold", weight: 700, color: "#e9dcc0", align: "right", track: 0.2, shadowPx: pass ? 0 : sh });
      let w = 0;
      for (let pass = 0; pass < 2; pass++)
        w = smallCaps(g, name, CREDIT_GUTTER, y, CREDIT_SIZE, { font: "LatoBlk", weight: 900, color: PAL.ivory, align: "left", track: 0.09, shadowPx: pass ? 0 : sh });
      if (suit) {
        g.save(); g.translate(CREDIT_GUTTER + w + 0.17, y + CREDIT_SIZE * 0.36); g.scale(1, -1);
        const col = suit === "heart" || suit === "diamond" ? PAL.red : suit === "eye" ? PAL.gold : PAL.ivory;
        drawSuit(g, suit, 0, 0, suit === "eye" ? 0.13 : 0.17, { color: col });
        g.restore();
      }
    });
  });
}

/** "They": the editor's pointer, as a die-cut paper arrow (ivory margin, ink keyline, a soft shadow under it).
 *  Painted on a 1 x 1 Layer with the TIP at the layer's centre; the arrow is 0.42 tall. */
export function paintCursor(L) {
  L.draw((g) => {
    const p = new Path2D();
    [[0, 0], [0, -0.36], [0.086, -0.283], [0.147, -0.418], [0.203, -0.392], [0.142, -0.26], [0.252, -0.26]]
      .forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    g.lineJoin = "round";
    g.save();
    g.shadowColor = "rgba(0,0,0,0.75)"; g.shadowBlur = 0.035 * L.ppu; g.shadowOffsetY = 0.014 * L.ppu;
    g.strokeStyle = PAL.ivory; g.lineWidth = 0.052; g.stroke(p);
    g.restore();
    g.fillStyle = PAL.red; g.fill(p);                                  // the crop tool's colour: it belongs to the brackets
    g.strokeStyle = PAL.ink; g.lineWidth = 0.012; g.stroke(p);
  });
}

/**
 * Paint the edge of a film strip on a tall Layer: a row of ivory sprocket squares down each side (four per card),
 * a hairline frame mark and a small frame number in every gap between two cards.
 * Card j of the strip sits at local y = (j - j0) * pitch.
 */
export function paintStripEdge(L, { pitch, cardW, cardH, j0 = 4, first = 1, side = -1 }) {
  L.draw((g) => {
    const xs = L.w / 2 - 0.085, sw = 0.074, sh = 0.092, n = Math.ceil(L.h / pitch) + 2;
    g.lineJoin = "round";
    for (let j = -n; j <= n; j++) {
      const y = j * pitch;
      for (let q = 0; q < 4; q++) {
        const sy = y + (q - 1.5) * (pitch / 4);
        for (const s of [-1, 1]) {
          g.beginPath(); g.roundRect(s * xs - sw / 2, sy - sh / 2, sw, sh, 0.016);
          g.fillStyle = PAL.ivory; g.fill();
          g.strokeStyle = PAL.ink; g.lineWidth = 0.012; g.stroke();        // ink keyline: silver in the cold world
        }
      }
      // the gap above this card: a frame mark and the frame number
      const gy = y + pitch / 2;
      g.fillStyle = PAL.ivoryDark;
      g.fillRect(side < 0 ? -cardW / 2 + 0.16 : -cardW / 2, gy - 0.004, cardW - 0.16, 0.008);
      const num = String(first + (j + j0)).padStart(2, "0");
      g.save(); g.translate(side * (cardW / 2 - 0.005), gy - 0.025); g.scale(1 / K, -1 / K);
      g.font = `700 ${0.07 * K}px "LatoBold"`; g.letterSpacing = `${0.07 * K * 0.14}px`;
      g.textAlign = side < 0 ? "left" : "right"; g.textBaseline = "alphabetic";
      g.lineWidth = 0.014 * K; g.strokeStyle = PAL.ink; g.strokeText(num, 0, 0);
      g.fillStyle = PAL.ivory; g.fillText(num, 0, 0);
      g.restore();
    }
  });
}
