// Parts of s10_pray (bars 10-11): the choreography, the camera, the light, and the small painted props.
// Everything here is a pure function of t.
import { at } from "../core/time.js";
import { clamp, lerp, span, ease, smooth, fbm1, hash, TAU, springBounce } from "../core/util.js";
import { dance, perform, combine, reach, leap, leapPose } from "../core/choreo.js";
import { PAL, makeCanvas } from "../core/paper.js";
import { paintStock, paintIndex, drawSuit } from "../core/cards.js";

export const T0 = at(10), TB = at(11), T1 = at(12);
// the hits of the two bars (measured)
export const H = {
  pray: 33.4, bow: 34.0, release: 34.4, one: 34.8,            // bar 10: kick, kick, snare, kick
  mistake: 35.2, cageUp: 36.0, cage: 36.6,                    // bar 11: kick, snare (take-off), kick (landing)
  grave1: 37.0, grave2: 37.2, rattle: 37.6, outL: 37.8, outR: 37.9, inL: 38.0, inR: 38.1, lights: 38.255,   // the fill: kick kick hat hat snare
};

// ---- the cage ------------------------------------------------------------------------------------------
export const BAR_KEYS = ["AS", "QH", "QS", "KH", "KS", "KD", "KC", "QD", "QC"];   // left to right: the one mistake, then the fallen royalty
export const BAR_Z = 1.1, BAR_STRETCH = 3.2, BAR_THICK = 0.085;
export const barX = (j) => -2 + 0.5 * j;
/** Where the Jack stands behind the bars (between bar 4 and bar 5), and how he gets there during the leap. */
export const CELL = { x: 0.25, z: 0.52 };
export function jackSpot(t) {
  const s = smooth(span(t, H.cageUp, H.cageUp + 0.5));
  return [CELL.x * s, CELL.z * s];
}

// ---- the dance ------------------------------------------------------------------------------------------
const OP = "open", FI = "fist", FL = "flat";
export function makeDance() {
  const feet = (w) => ({ fL: [-w, 0, 0], fR: [w, 0, 0] });
  // the shrug shifts its weight from one block of cards to the other: "X xxx'x xxxxx XXXX"
  const shrugA = combine("stand", "shrug", { face: 1, head: 8, x: 0.07, pelvis: -3, spine: 5, aL: [28, 60, 40], aR: [38, 66, 46], shrugL: 0.04, shrugR: 0.065 });
  const shrugB = combine("stand", "shrug", { face: -1, head: 10, x: -0.1, pelvis: 4, spine: -6, aL: [42, 68, 48], aR: [26, 58, 38], shrugL: 0.075, shrugR: 0.03 });
  const air10 = combine(feet(0.2), { aL: [112, 22, 12], aR: [112, 22, 12], hL: OP, hR: OP, head: 18, face: 1 });
  const pray = combine("pray", feet(0.1), { face: 1, y: 0 });
  const prayBow = combine("pray", feet(0.1), { face: 1, head: -38, y: -0.012, shrugL: 0.035, shrugR: 0.035, aL: [18, -144, -44], aR: [18, -144, -44] });
  const release = combine("stand", { aL: [36, 80, 26], aR: [36, 80, 26], hL: OP, hR: OP, head: 22, face: 1, shrugL: 0.02, shrugR: 0.02 });
  const one = combine("stand", "pointUp", { head: 16, stretch: 1.03, face: 1 });
  const accuse = combine("stepL", "pointL");
  const recoil = combine("stepR", { aL: [72, 80, 28], aR: [46, 86, 22], hL: OP, hR: OP, face: -1, head: 6, spine: -9 });
  const flee = combine("runR", { face: 1, head: 6 });
  const grip = combine(feet(0.2), { y: -0.08, head: 2, face: 1, hL: FI, hR: FI, aL: [70, 100, 0], aR: [70, 100, 0] });
  const crossHalf = combine(feet(0.12), { head: -10, face: 1, hL: FL, hR: FI, aL: [-8, -112, 0], aR: [70, 100, 0] });
  const laid = combine("jackClosed", "cross", { head: -32, blink: 1, stretch: 1.02, face: 1 });
  const grip2 = combine(feet(0.24), { y: -0.14, head: 12, face: 1, hL: FI, hR: FI, aL: [70, 100, 0], aR: [70, 100, 0] });
  const burstL = combine({ fL: [-0.4, 0, 0], fR: [0.24, 0, 0], y: -0.06, head: 8, face: -1, hL: OP, hR: FI, aL: [114, 8, 0], aR: [70, 100, 0], spine: 4 });
  const burst = combine("jackOpen", { head: 12, face: 1, aL: [120, 6, 0], aR: [120, 6, 0] });
  const tee = combine({ fL: [-0.42, 0, 0], fR: [0.42, 0, 0], y: -0.04, head: 4, face: -1, hL: FL, hR: FL, aL: [90, 0, 0], aR: [90, 0, 0] });
  const low = combine({ fL: [-0.34, 0, 0], fR: [0.34, 0, 0], y: -0.02, head: 4, face: 1, hL: FL, hR: FL, aL: [50, 0, 0], aR: [50, 0, 0] });
  const free = combine("proud", { face: 1 });
  return dance([
    { t: T0 - 0.4, pose: shrugA },                               // he arrives from S08 in the shrug
    { t: T0 + 0.4, pose: shrugB, in: 0.14 },                     // "...blame them": the other block
    { t: 32.8 + 0.16, pose: air10, in: 0.16 },                   // in the air: arms open to the sky
    { t: H.pray, pose: pray, in: 0.12 },                         // LAND: palms together
    { t: H.bow, pose: prayBow, in: 0.12 },                       // head bows
    { t: H.release, pose: release, in: 0.1 },                    // snare: the hands open, he looks up after them
    { t: H.one - 0.03, pose: one, in: 0.1 },                     // ONE (a frame early, so that the finger is sharp on the kick)
    { t: H.mistake, pose: accuse, in: 0.08 },                    // head snaps to the Ace
    { t: 35.6, pose: recoil, in: 0.14 },
    { t: H.cageUp + 0.15, pose: flee, in: 0.15 },                // in the air: running
    { t: H.cage, pose: grip, in: 0.1 },                          // LAND behind bars (the arms are placed by reach)
    { t: H.grave1, pose: crossHalf, in: 0.08 },
    { t: H.grave2, pose: laid, in: 0.08 },                       // laid out
    { t: H.rattle - 0.03, pose: grip2, in: 0.07 },               // snare: he grabs the bars again and rattles them (a frame early: the face is sharp on the hit)
    { t: H.outL, pose: burstL, in: 0.07 },
    { t: H.outR, pose: burst, in: 0.07 },
    { t: H.inL, pose: tee, in: 0.06 },                            // the left block claps shut: he looks, the arms click down a notch
    { t: H.inR, pose: low, in: 0.06 },                            // the right block: another notch
    { t: H.lights, pose: free, in: 0.09 },                        // lights: fists on hips
  ]);
}

/** How much the groove lives: nothing moves while he is laid out. */
function grooveAmount(t) {
  if (t >= H.grave2 - 0.03 && t < H.rattle - 0.04) return 0;
  return 1;
}
/** Hip bounce in units: a prayer stands still on straight legs (only the head nods). */
function bounceAt(t) {
  if (t >= H.pray - 0.2 && t < H.release - 0.1) return 0.004;
  if (t >= H.release - 0.1 && t < H.mistake - 0.1) return 0.02;
  return 0.05;
}
/** 0..1: how firmly hand `side` holds its bar at time t. */
export function gripW(t, side) {
  const offA = side === "L" ? H.grave1 : H.grave2, offB = side === "L" ? H.outL : H.outR;
  const a = span(t, H.cage - 0.09, H.cage - 0.01) * (1 - span(t, offA - 0.08, offA - 0.02));
  const b = span(t, H.rattle - 0.07, H.rattle - 0.01) * (1 - span(t, offB - 0.07, offB - 0.01));
  return Math.max(a, b);
}
/** Sideways rattle of the bars (and of the hands that hold them), in units. */
export function rattle(t) {
  let s = 0;
  if (t >= H.cage) s += Math.sin((t - H.cage) * TAU * 15) * 0.03 * Math.pow(0.5, (t - H.cage) / 0.05);
  if (t >= H.rattle && t < H.outR) s += Math.sin((t - H.rattle) * TAU * 12.5) * 0.045 * (1 - 0.3 * span(t, H.rattle, H.outL));
  return s;
}
/**
 * The complete performance pose at time t. grip = { xL, xR, y } figure-local wrist targets on the two bars
 * (where the bars appear on his own sheet, seen from the camera).
 */
export function poseAt(d, t, grip = { xL: -0.28, xR: 0.28, y: 1.7 }) {
  let p = perform(d, t, { bounce: bounceAt(t), rate: 1, nod: 3, amount: grooveAmount(t) });
  const lp = leap(t);
  if (t >= H.pray && t < H.pray + 0.4) lp.squash *= 0.4;          // he lands softly into the prayer (feet together)
  p = leapPose(p, lp);
  if (t >= H.mistake - 0.04 && t < 35.5) p.hL = "point";         // the finger is already out on the kick's own frame
  const sh = rattle(t);
  if (t >= H.rattle && t < H.outR) p.x += sh * 0.7;
  if (t >= T0 && t < T0 + 0.5) { const k = Math.pow(0.5, (t - T0) / 0.1); p.shrugL += 0.04 * k; p.shrugR += 0.04 * k; p.aL[1] += 10 * k; p.aR[1] += 10 * k; }   // the shrug re-hits on the downbeat
  for (const side of ["L", "R"]) {
    const w = gripW(t, side);
    if (w <= 0) continue;
    const q = { ...p, aL: p.aL.slice(), aR: p.aR.slice() };
    reach(q, side, (side === "L" ? grip.xL : grip.xR) + sh, grip.y, side === "L" ? 1 : -1, 90);
    const k = "a" + side, e = ease.outCubic(w);
    p[k] = p[k].map((v, i) => lerp(v, q[k][i], e));
    if (w > 0.5) p["h" + side] = FI;
  }
  return p;
}

// ---- the light -----------------------------------------------------------------------------------------
/** The room's light 0..1: it dies in two steps on "grave" (37.0, 37.2) and comes back on the last snare. */
export function light(t) {
  if (t < H.grave1) return 1;
  if (t < H.grave2) return 0.5;
  if (t < H.lights) return 0.12;
  return 1;
}

// ---- the camera ----------------------------------------------------------------------------------------
/** Which shot t is in: A the shrug, the leap and the prayer, A2 the lanterns and ONE (a low medium), B the two-shot
 *  with the Ace, C the wide tableau of the gap, D behind bars and the release.
 *  Cuts: 34.4 (snare), 35.2 (bar line), 36.0 (snare), 36.6 (kick). */
export function shotAt(t) { return t < H.release ? "A" : t < H.mistake ? "A2" : t < H.cageUp ? "B" : t < H.cage ? "C" : "D"; }
export function camAt(t) {
  const dx = fbm1(t * 0.23, 3), dy = fbm1(t * 0.19, 9);
  const shot = shotAt(t);
  if (shot === "A2") {
    // snare 34.4, a new line ("Xx xxx xxx xxxxxxx..."): an axial cut in to a low MEDIUM. He opens his hands and looks
    // up after the lanterns, which climb past the lens left and right; then ONE finger, big in the frame.
    const u = span(t, H.release, TB), e = ease.outCubic(u);
    return { shot, pos: [dx * 0.06, 0.5 + 0.1 * e + dy * 0.03, 5.3 - 0.32 * e], look: [dx * 0.02, 1.3 + 0.08 * e, 0], aperture: 0.035, focusOn: 0 };
  }
  if (shot === "A") {
    const pre = span(t, T0, 32.8);
    const back = ease.outCubic(span(t, 32.8, 33.22));                   // pulls back as he takes off
    const down = ease.inCubic(span(t, 33.14, H.pray));                  // comes down WITH him and stops on the kick
    const hold = span(t, H.pray, H.release);                            // the prayer: a court card - he and the whole twin, all four hands, a slow push
    const z = lerp(lerp(5.5, 5.3, pre), 8.1, back) - 0.22 * hold;
    const y = lerp(0.9, 0.4, down);
    const ly = lerp(lerp(1.16, 0.92, back), 0.05, down);               // (the gap: the twin hangs high, the warm legs dangle below the line)
    return { shot, pos: [dx * 0.1, y + dy * 0.03, z], look: [dx * 0.03, ly, 0], aperture: 0.035, focusOn: 0 };
  }
  if (shot === "B") {
    const u = span(t, H.mistake, H.cageUp);
    return { shot, pos: [0.78 - 0.16 * u + dx * 0.05, 1.14 + dy * 0.03, 5.1 - 0.25 * u], look: [-1.05, 1.31, -0.2], aperture: 0.03, focusOn: 0 };
  }
  if (shot === "C") {
    const u = span(t, H.cageUp, H.cage);
    return { shot, pos: [0.3 + dx * 0.05, 1.25, 9.7 - 0.4 * u], look: [0.14, 2.42, 0], aperture: 0.02, focusOn: 0.3 };
  }
  // D: behind bars; then the release pulls back to a full shot
  const u = span(t, H.cage, H.outL), out = ease.outCubic(span(t, H.outL, H.outL + 0.32)), o2 = span(t, H.outL, T1);
  // (the release ends LOW and close, looking up at him and the wall: the next scene opens on a level wide shot)
  const pos = [lerp(CELL.x + 0.02 + dx * 0.04, 0.62, out), lerp(0.82 + dy * 0.02, 0.4, out), lerp(5.45 - 0.4 * u, 6.75, out) - 0.2 * o2];
  const look = [lerp(CELL.x, 0.2, out), lerp(1.2, 1.6, out), lerp(CELL.z, 0.2, out)];
  return { shot, pos, look, aperture: 0.03, focusOn: CELL.z };
}

// ---- painted props -------------------------------------------------------------------------------------
/** The misprinted Ace of Spades: the red plate and the black plate are both out of register. */
export function paintMisprintAce(W = 732, Hh = 1024) {
  const c = makeCanvas(W, Hh), g = c.getContext("2d");
  paintStock(g, W, Hh);
  g.strokeStyle = PAL.gold; g.lineWidth = Hh * 0.006; g.beginPath(); g.arc(W / 2, Hh / 2, Hh * 0.215, 0, TAU); g.stroke();
  const plate = (ox, oy, rot, color) => {
    g.save();
    g.translate(W / 2 + ox * W, Hh / 2 + oy * Hh); g.rotate(rot); g.translate(-W / 2, -Hh / 2);
    paintIndex(g, W, Hh, "A", "spade", { color });
    drawSuit(g, "spade", W / 2, Hh / 2, Hh * 0.3, { color });
    g.restore();
  };
  plate(-0.06, -0.026, -0.11, PAL.red);                      // the ghost
  g.globalCompositeOperation = "multiply";
  plate(0.04, 0.02, 0.075, PAL.ink);                         // the black plate, slipped the other way
  g.globalCompositeOperation = "source-over";
  // printer's registration marks, also doubled
  const mark = (x, y, color) => {
    g.strokeStyle = color; g.lineWidth = Hh * 0.0028; const r = Hh * 0.017;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.moveTo(x - r * 1.7, y); g.lineTo(x + r * 1.7, y); g.moveTo(x, y - r * 1.7); g.lineTo(x, y + r * 1.7); g.stroke();
  };
  for (const [x, y] of [[W * 0.9, Hh * 0.075], [W * 0.1, Hh * 0.925]]) { mark(x - W * 0.012, y - Hh * 0.006, PAL.red); mark(x + W * 0.008, y + Hh * 0.004, PAL.ink); }
  return c;
}

/** The proof-reader's red ring, drawn on from 0 to p (0..1): a quick pencil loop that overshoots its start. */
export function drawRing(g, p, rx = 0.96, ry = 1.2) {
  if (p <= 0) return;
  g.save();
  g.rotate(-0.1);
  g.strokeStyle = PAL.red; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 0.034;
  const n = 96, a0 = 2.05, m = Math.max(2, Math.round(n * clamp(p)));
  g.beginPath();
  for (let i = 0; i <= m; i++) {
    const u = i / n, a = a0 - u * TAU * 1.13, r = 1 + 0.03 * Math.sin(u * 9.2 + 1) + 0.07 * u;
    const x = Math.cos(a) * rx * r, y = Math.sin(a) * ry * r;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  g.restore();
}

/** Four gloved fingers wrapped round the front of a bar (drawn once; local units, origin at the fist centre). */
export function drawFingers(g) {
  g.lineCap = "round"; g.lineJoin = "round";
  const ys = [0.058, 0.02, -0.018, -0.056], half = 0.062;
  g.strokeStyle = PAL.ivory; g.lineWidth = 0.062;
  g.shadowColor = "rgba(0,0,0,0.5)"; g.shadowBlur = 6;
  for (const y of ys) { g.beginPath(); g.moveTo(-half, y); g.lineTo(half, y); g.stroke(); }
  g.shadowColor = "transparent"; g.shadowBlur = 0;
  for (const y of ys) {
    g.strokeStyle = PAL.ink; g.lineWidth = 0.041; g.beginPath(); g.moveTo(-half, y); g.lineTo(half, y); g.stroke();
    g.strokeStyle = PAL.white; g.lineWidth = 0.031; g.beginPath(); g.moveTo(-half, y); g.lineTo(half, y); g.stroke();
  }
}

// ---- the deck's own moves ------------------------------------------------------------------------------
/** The bow of a wall card, in units of "ten degrees": a wave from the centre out on 32.0, deeper while he
 *  prays, snapped upright on "mistake". */
export function bowAmount(t, slot) {
  const d = slot.col * 0.024 + slot.row * 0.012;
  let b = springBounce(t - (T0 + d), 34, 0.5) + 0.7 * springBounce(t - (H.pray + d * 0.4), 26, 0.5);
  for (const ht of [32.2, 32.4, 32.6]) b += 0.09 * springBounce(t - ht - d * 0.3, 34, 0.45);        // a little deeper on every hat
  b *= 1 - springBounce(t - (H.mistake + d * 0.5), 30, 0.42);
  return b * (0.88 + 0.24 * hash(slot.col, slot.row, slot.side + 3));
}
/** 0..1: how far a wall card has turned edge-on (in the gap of bar 11; back again on the two last kicks). */
export function edgeAmount(t, slot) {
  if (t < H.cageUp) return 0;
  const d = slot.col * 0.02 + slot.row * 0.008;
  const a = ease.outCubic(span(t, H.cageUp + d, H.cageUp + d + 0.13));
  // (the left block is face-on again by the hat at 38.0, the right block by the hat at 38.1)
  const r0 = (slot.side < 0 ? H.outL : H.outR) + 0.02 + slot.col * 0.012 + (3 - slot.row) * 0.004;
  return a - ease.outBack(span(t, r0, r0 + 0.1), 1.5);
}
/** rotation.y that puts a card standing at (x, z) edge-on to the camera, a sliver of its back or face showing. */
export function edgeAngle(x, z, cam, side, showBack, thick = BAR_THICK) {
  const th = Math.atan2(-(z - cam[2]), x - cam[0]), dl = Math.asin(thick);
  if (side > 0) return th - Math.PI + (showBack ? -dl : dl);
  return th + (showBack ? dl : -dl);
}
/** Height of the feet of the bars above the floor: yanked up on the snare with him, hung, dropped on the kick. */
export function barBottom(t, j) {
  if (t >= H.cage) { const dt = t - H.cage; return 0.07 * Math.abs(Math.sin(dt * TAU * 7)) * Math.pow(0.5, dt / 0.04); }
  const u = (t - H.cageUp) / (H.cage - H.cageUp);
  const rise = ease.outCubic(clamp(u / 0.3)), fall = ease.inCubic(clamp((u - 0.72) / 0.28));
  const top = 3.34 + 0.12 * (hash(j, 41) - 0.5);                  // (their points hang just clear of the lettering)
  return Math.max(0, lerp(1.5, top, rise) * (1 - fall) + 0.05 * Math.sin(clamp(u) * Math.PI) * (1 - fall));
}
/** When bar j starts to fly home: from his hands outward, the left ones on 37.8, the right ones on 37.9.
 *  The last of the left ones lands on the hat at 38.0, the last of the right ones on the hat at 38.1. */
export const barHomeTime = (j) => (j <= 4 ? H.outL + (4 - j) * 0.015 : H.outR + (j - 5) * 0.02);
export const HOME_DUR = 0.14;
