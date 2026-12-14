// Parts for s08_kings: the props of the two vignettes (Kings fall / Queens deal) as pure functions of t.
//   - card faces without the printed crown (the crown has left the card and is a prop of its own)
//   - the loose crowns (small foil Layers)
//   - where every King, Queen, six and crown is at time t
//   - the floor rings thrown by everything that lands
import * as THREE from "three";
import { at, S16, kick } from "../core/time.js";
import { ease, span, lerp, clamp, hash, ring, decay, smooth, TAU, DEG } from "../core/util.js";
import { Layer, PAL, canvasTexture, makeCanvas } from "../core/paper.js";
import { paintCourtCard } from "../core/cards.js";
import { FALLEN_KINGS } from "../core/story.js";
import { dance, combine, reach } from "../core/choreo.js";
import { solve, figurePoint } from "../core/rig.js";

export const B8 = at(8), B9 = at(9);
export const HIT = B8 + 1.4;         // 27.0  "hit": the Kings slam flat
export const SIX = B9 + 1.4;         // 30.2  "six": the Queens come round as sixes
export const JOIN = B9 + 2.0;        // 30.8  two more cards: six in a row
export const DEAL = B9 + 2.4;        // 31.2  "deal": dealt away
export const RESTOCK = B9 + 2.8;     // 31.6  the house deals four new Queens into the wall
export const CATCH = B8 + 2.0;       // 27.6  a fallen crown lands on the Jack's head
export const CROWN_OFF = B8 + 2.76;  // 28.36 his bow tips it off again
export const SC = 1.5;               // size of the cards that step out of the wall
export const CH = 1.4 * SC, CW = 1.0 * SC;
const FALL0 = B8 + 0.8 + 0.6 * 0.72; // 26.832: the Jack starts to come down (see choreo.leap) and so does everything else

// ---- card faces without the crown ---------------------------------------------------------------------
// The kit paints a court card through paintCourtCard -> drawPuppet, and the crown is part of the head. To get the
// same card with a bare head the 2D context is wrapped: everything drawn inside the crown's own frame
// (translate(-0.012, 0.2 | 0.205) followed by rotate(0.3) in puppet.js) is swallowed. If the kit ever changes
// those numbers the crown simply stays on the card.
const KING_POSE = { aL: [58, 100, 10], aR: [20, 20, 0], hL: "fist", hR: "open", head: -3 };      // as in cards.js
const QUEEN_POSE = { aL: [25, 35, 0], aR: [62, 108, -20], hL: "open", hR: "open", head: -3 };
const SUIT = { S: "spade", H: "heart", D: "diamond", C: "club", E: "eye" };
const PAINTS = new Set(["fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText", "drawImage"]);

export function bareCourtTexture(key, W = 512, H = 716) {
  const c = makeCanvas(W, H), g = c.getContext("2d");
  let depth = 0, skipAt = -1, armed = false;
  const proxy = new Proxy(g, {
    get(target, prop) {
      const v = target[prop];
      if (typeof v !== "function") return v;
      return (...a) => {
        if (prop === "save") depth++;
        else if (prop === "restore") { if (skipAt === depth) skipAt = -1; depth--; }
        else if (prop === "translate") armed = skipAt < 0 && Math.abs(a[0] + 0.012) < 1e-9 && (Math.abs(a[1] - 0.2) < 1e-9 || Math.abs(a[1] - 0.205) < 1e-9);
        else if (prop === "rotate") { if (armed && Math.abs(a[0] - 0.3) < 1e-9) skipAt = depth; armed = false; }
        else if (skipAt >= 0 && PAINTS.has(prop)) return undefined;
        return v.apply(target, a);
      };
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
  const rank = key.slice(0, -1);
  paintCourtCard(proxy, W, H, { rank, suit: SUIT[key.slice(-1)], pose: rank === "K" ? KING_POSE : QUEEN_POSE });
  return canvasTexture(c);
}

// ---- the loose crowns ------------------------------------------------------------------------------------
const CROWN_K = 2.6;                 // a loose crown is this much bigger than a puppet's (it has to read in a wide shot)
export const CROWN_ON_CARD = 0.34;   // ...and this much smaller while it still sits on the printed head
/** A crown as its own little sheet of foil, drawn like the King's / Queen's crown in puppet.js. kind "K" | "Q". */
export function makeCrown(stage, kind) {
  const L = new Layer(stage, { w: 0.98, h: 0.6, pxW: 392, pxH: 240, lit: 0.3 });
  L.draw((g) => {
    g.scale(CROWN_K, CROWN_K); g.translate(0, -0.066);
    const pts = kind === "K"
      ? [[-0.125, -0.012], [-0.145, 0.105], [-0.085, 0.052], [-0.05, 0.135], [0, 0.058], [0.05, 0.135], [0.085, 0.052], [0.145, 0.105], [0.125, -0.012]]
      : [[-0.118, -0.012], [-0.128, 0.06], [-0.08, 0.035], [-0.045, 0.1], [0, 0.04], [0.045, 0.1], [0.08, 0.035], [0.128, 0.06], [0.118, -0.012]];
    const shape = new Path2D();
    pts.forEach((p, i) => (i ? shape.lineTo(p[0], p[1]) : shape.moveTo(p[0], p[1])));
    shape.closePath();
    g.lineJoin = "round"; g.lineCap = "round";
    g.shadowColor = "rgba(0,0,0,0.5)"; g.shadowBlur = 5;
    g.strokeStyle = PAL.ivory; g.lineWidth = 0.034; g.stroke(shape);
    g.shadowColor = "transparent"; g.shadowBlur = 0;
    g.fillStyle = PAL.ivory; g.fill(shape);
    g.save(); g.clip(shape);
    g.fillStyle = PAL.gold; g.fillRect(-0.2, -0.1, 0.4, 0.3);
    if (kind === "K") {
      g.fillStyle = PAL.red; for (const x of [-0.075, 0, 0.075]) { g.beginPath(); g.arc(x, 0.012, 0.013, 0, TAU); g.fill(); }
      g.fillStyle = PAL.goldDeep; g.fillRect(-0.2, -0.02, 0.4, 0.012); g.fillRect(-0.2, 0.03, 0.4, 0.006);
    } else {
      g.fillStyle = PAL.blue; for (const x of [-0.07, 0, 0.07]) { g.beginPath(); g.arc(x, 0.008, 0.011, 0, TAU); g.fill(); }
      g.fillStyle = PAL.goldDeep; g.fillRect(-0.2, -0.02, 0.4, 0.01);
    }
    g.restore();
    g.strokeStyle = PAL.ink; g.lineWidth = 0.0055; g.stroke(shape);
    const balls = kind === "K" ? [[-0.145, 0.105], [-0.05, 0.135], [0.05, 0.135], [0.145, 0.105]] : [[-0.045, 0.1], [0.045, 0.1]];
    for (const [x, y] of balls) {
      g.fillStyle = PAL.ivory; g.beginPath(); g.arc(x, y, 0.021, 0, TAU); g.fill();
      g.fillStyle = kind === "K" ? PAL.gold : PAL.white; g.beginPath(); g.arc(x, y, 0.013, 0, TAU); g.fill();
      g.strokeStyle = PAL.ink; g.lineWidth = 0.004; g.stroke();
    }
  });
  return L;
}
export const CROWN_SIZE = 1.15;      // loose crowns are drawn this much larger again
/** Height of a loose crown's centre when it touches the floor, for its roll angle rz and scale. */
const crownGround = (rz, sc = 1) => 0.5 * (Math.abs(Math.sin(rz)) * 0.76 + Math.abs(Math.cos(rz)) * 0.44) * sc * CROWN_SIZE + 0.03;

/** The thin red outline that marked the four Kings at the end of the verse (S04): they wear it until the hit. */
export function makeMark(stage) {
  const L = new Layer(stage, { w: 1.2, h: 1.6, pxW: 300, pxH: 400, lit: 0, foil: 0, gain: 1.1 });
  L.draw((g) => {
    const w = 1.09, h = 1.49, r = 0.085;
    g.strokeStyle = PAL.red; g.lineWidth = 0.024; g.lineJoin = "round";
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.stroke();
  });
  L.group.position.z = 0.012;
  return L;
}             // height of a loose crown's centre when it sits on the floor

// ---- the Kings ------------------------------------------------------------------------------------------
// They topple from the middle outward, left / right / left / right, one per sixteenth. A King stands ON his
// FALLEN_KINGS mark: when he goes, his feet slide out from under him on the mirror (the bottom edge skids toward
// the camera, the top goes back) and the card comes down flat exactly where it stood. Standing on the marks keeps
// the four cards side by side, so that all four read in the first frame.
export const KINGS = ["KH", "KD", "KS", "KC"].map((key, i) => {
  const f = FALLEN_KINGS.find((k) => k.key === key), yaw = f.rz, sn = Math.sin(yaw), cs = Math.cos(yaw);
  const side = Math.sign(f.pos[0]), outer = i >= 2;
  return {
    key, i, side, yaw, sn, cs,
    topple: B8 + S16 * (i + 1),                                   // 25.8, 26.0, 26.2, 26.4
    arrive: B8 + [0.2, 0.3, 0.1, 0.25][i], walk: [0.95, 1.05, 1.0, 1.1][i],   // they left the wall before the cut and are nearly there on the drop
    spot: [f.pos[0], 0, f.pos[2]],                                // where he stands, and where the middle of the card stays while he falls
    flatY: f.pos[1] + (outer ? 0.014 : 0),                        // the outer Kings overlap the inner ones a little
    head: [f.pos[0] - sn * 0.444 * SC, f.pos[2] - cs * 0.444 * SC],   // where the printed crown is once he lies on the floor (x, z)
    // his crown: how high it flies, how long it climbs, when it first hits the floor, how it leaves
    apex: [4.25, 3.85, 4.0, 3.45][i], out: [0.5, 0.55, 1.25, 1.1][i], rise: [0.58, 0.5, 0.42, 0.34][i],
    chit: HIT + [0.1, 0.17, 0.13, 0.22][i], vx: [3.3, 3.7, 3.0, 3.4][i], vz: [-0.5, 0.4, 0.7, -0.3][i],
  };
});
/** The little hop every later kick gives a King lying on the floor. */
export const kingHop = (K, t) => (t > HIT + 0.3 ? 0.07 * kick(t, 0.05) * (0.7 + 0.3 * hash(K.i, 4)) : 0);

/** King k at time t -> { pos, tip (rad from upright), yaw, rock, scale, bare, flash } */
export function kingAt(K, t, slot) {
  if (t < K.topple) {                                             // striding out, then marking time: a step lands on every sixteenth
    const w = span(t, K.arrive - K.walk, K.arrive), e = 1 - Math.pow(1 - w, 1.5);
    const ph = (K.topple - t) / S16, st = Math.sin(Math.PI * ph);
    const s = lerp(1, SC, e), amp = 0.4 + 0.6 * (1 - w);
    return {
      pos: [lerp(slot.pos[0], K.spot[0], e), lerp(slot.pos[1], 0.7 * s, e) + Math.abs(st) * 0.36 * amp, lerp(slot.pos[2], K.spot[2], e)],
      tip: -0.05 * Math.abs(st), yaw: lerp(slot.ry, K.yaw, e), rock: st * 0.13 * amp, scale: s, bare: false, flash: 0,
    };
  }
  let tip, hop = 0;
  if (t >= HIT) {                                                                   // flat ON the hit, one small slap back
    tip = 90 - 2.6 * Math.abs(ring(t - HIT, 7, 0.05));
    hop = kingHop(K, t);                                                            // and every later kick lifts them a hair off the floor
  }
  else {
    const hold = 54 * ease.outCubic((t - K.topple) / 0.3) + 6 * span(t, K.topple + 0.3, FALL0);   // half-fallen, creeping
    tip = lerp(hold, 90, ease.inCubic(span(t, FALL0, HIT)));
  }
  const a = tip * DEG, c = Math.cos(a), s = Math.sin(a), h = CH / 2;
  return {
    pos: [K.spot[0], h * c + K.flatY * s + hop, K.spot[2]],
    tip: a, yaw: K.yaw, rock: 0, scale: SC, bare: true, flash: t >= HIT ? decay(t - HIT, 0.1) : 0,
  };
}

/** A King's crown from the pop to its first touch of the floor (t is clamped to that moment). */
function crownAir(K, t) {
  t = Math.min(t, K.chit);
  const p0 = [K.spot[0] + K.sn * 0.05, CH / 2 + 0.444 * SC, K.spot[2] + K.cs * 0.05];
  const u = ease.outCubic(span(t, K.topple, K.topple + K.rise));
  const hangT = Math.max(0, Math.min(t, FALL0) - K.topple);
  let x = lerp(p0[0], p0[0] + K.side * K.out, u), z = lerp(p0[2], p0[2] + 0.2, u);
  let y = lerp(p0[1], K.apex, u) + 0.07 * Math.sin(hangT * 2.4) * u;
  let rz = -K.side * (TAU * 0.75 * u + 0.45 * hangT);
  const ry = 0.6 * Math.sin(hangT * 3.3 + K.i);
  const sc = lerp(CROWN_ON_CARD / CROWN_SIZE, 1, ease.outBack(span(t, K.topple, K.topple + 0.16), 2.2));
  if (t > FALL0) {
    const f = span(t, FALL0, K.chit), f2 = f * f;
    rz -= K.side * 1.9 * f2;
    y = lerp(y, crownGround(rz), f2); x += K.side * 0.3 * f;
  }
  return { x, y, z, rz, ry, sc };
}

/** The crown of King k at time t -> null (still printed on the card, or gone) or { pos, rot: [x, y, z], scale } */
export function kingCrownAt(K, t) {
  if (t < K.topple) return null;
  let { x, y, z, rz, ry, sc } = crownAir(K, t);
  if (t >= K.chit) {                                              // clattering: bounces, each lower, running outward
    const dt = t - K.chit;
    if (dt > 1.2) return null;
    let b = dt, h = 0;
    for (const [d, bh] of CROWN_BOUNCES) { if (b < d) { const p = b / d; h = 4 * bh * p * (1 - p); break; } b -= d; }
    rz -= K.side * 8.5 * dt;
    sc *= 1 - ease.inQuad(span(dt, 0.95, 1.2));
    y = crownGround(rz, sc) + h; x += K.side * K.vx * dt; z += K.vz * dt;
  }
  return { pos: [x, y, z], rot: [0, ry, rz], scale: sc * CROWN_SIZE };
}
const CROWN_BOUNCES = [[0.4, 1.05], [0.29, 0.5], [0.19, 0.2], [0.12, 0.06]];

// ---- the crown the Jack tries on ---------------------------------------------------------------------------
// The King of Diamonds' crown does not clatter away: its first bounce carries it onto the Jack's head, ON the
// kick at 27.6. He wears it for two hits; his bow at "queens" tips it off, and it tumbles back to its owner and
// comes to rest on the fallen King's printed head.
export const GAG = 1;                // index into KINGS
const ON_HEAD = 0.5;                 // size on the Jack's head: a King's crown is too big for the boy
const OFF_FALL = 0.36;                                            // it is home at 28.72, before the cut
export const CROWN_HOME = CROWN_OFF + OFF_FALL;
/** Where a crown sits on the Jack's cap for a (complete) pose: { x, y } on his sheet (origin = his floor point) and its roll. */
export function headTop(pose) {
  const J = solve(pose), f = pose.face, c = Math.cos(J.headA), s = Math.sin(J.headA);
  const lx = -0.04 * f, ly = 0.335;                               // on top of the cap, in the head's own frame
  const pt = figurePoint(pose, [J.neck[0] + lx * c - ly * s, J.neck[1] + lx * s + ly * c]);
  return { x: pt[0], y: pt[1], rot: J.headA + 0.26 * f + pose.tilt * DEG };
}
/**
 * The crown of the gag at time t -> null or { pos, rot, scale, sy }.
 *   sit     where the cap is now, in world space: { x, y, z, rot }     sitOff  the same at CROWN_OFF
 * The floor reflection calls it with the twin's cap and the twin's (late) clock.
 */
export function jackCrownAt(t, sit, sitOff) {
  const K = KINGS[GAG];
  if (t < K.chit) return kingCrownAt(K, t);
  if (t < CATCH) {                                                // one high bounce off the floor, onto his head
    const a = crownAir(K, K.chit), u = (t - K.chit) / (CATCH - K.chit);
    return {
      pos: [lerp(a.x, sit.x, u), lerp(a.y, sit.y, u) + 1.55 * 4 * u * (1 - u), lerp(a.z, sit.z, u)],
      rot: [0, a.ry * (1 - u), lerp(a.rz, sit.rot, u)], scale: lerp(a.sc * CROWN_SIZE, ON_HEAD, smooth(u)), sy: 1,
    };
  }
  if (t < CROWN_OFF) {                                            // worn: it lands with a squash and rocks once
    const dt = t - CATCH, w = decay(dt, 0.055);
    return { pos: [sit.x, sit.y - 0.03 * w, sit.z], rot: [0, 0, sit.rot + 0.16 * ring(dt, 5.5, 0.08)], scale: ON_HEAD, sy: 1 - 0.3 * w * Math.cos(dt * 34) };
  }
  // tipped off by the bow: one tumbling arc down to its owner, landing flat on the fallen King's printed head
  const dt = t - CROWN_OFF, p = clamp(dt / OFF_FALL), e = smooth(span(p, 0.45, 1));
  const home = [K.head[0], K.flatY + 0.014 + kingHop(K, t), K.head[1]];
  const after = dt - OFF_FALL, settle = after > 0 ? 0.3 * Math.abs(ring(after, 7, 0.045)) : 0;
  return {
    pos: [lerp(sitOff.x, home[0], p), lerp(sitOff.y, home[1], p * p) + 0.34 * Math.sin(Math.PI * p) * (1 - p) + 0.08 * settle, lerp(sitOff.z, home[2], p)],
    rot: [-Math.PI / 2 * e + settle, K.yaw * e, lerp(sitOff.rot, -TAU, ease.outQuad(p))], scale: lerp(ON_HEAD, CROWN_ON_CARD, e) * (1 + 0.5 * Math.sin(Math.PI * p)), sy: 1,
  };
}

// ---- the Queens, and the six they turn into ------------------------------------------------------------------
export const ROW_Z = -0.5;                                        // the row stands a little behind the Jack
const STEP0 = B8 + 2.8, STAND = B9;                               // 28.4 step out, 28.8 stand
// the row of six: [0..3] are the Queens (each one stands right behind her fallen King), [4..5] the two sixes of
// Mirrors that join at the ends
export const ROW = [
  { key: "QS", six: "6S", x: -3.4, order: 2 }, { key: "QH", six: "6H", x: -1.75, order: 4 },
  { key: "QD", six: "6D", x: 1.75, order: 5 }, { key: "QC", six: "6C", x: 3.4, order: 3 },
  { key: null, six: "6E", x: -5.05, order: 0 }, { key: null, six: "6E", x: 5.05, order: 1 },
].map((r, j) => ({ ...r, j, side: Math.sign(r.x), launch: DEAL + r.order / 30, fan: [7, 7, 21, 21, 37, 37][r.order] * DEG }));

/** Card j of the row at time t -> null (not on stage) or { pos, rot: [x, y, z] (YXZ), sx, sy, six (bool), gain } */
export function rowAt(R, t, slot) {
  const queen = R.key !== null;
  if (queen && t < STEP0) return null;
  if (!queen && t < JOIN - 0.3) return null;
  let x = R.x, y = CH / 2, z = ROW_Z, rx = 0, ry = 0, rz = 0, sx = SC, sy = SC, six = !queen, gain = 1;
  if (queen && t < STAND) {                                       // stepping out of the wall: two hops, landing on 28.6 and 28.8
    const w = span(t, STEP0, STAND), e = 1 - Math.pow(1 - w, 1.35), ph = 2 * w, st = Math.sin(Math.PI * ph);
    const s = lerp(1, SC, e);
    return { pos: [lerp(slot.pos[0], R.x, e), lerp(slot.pos[1], 0.7 * s, e) + Math.abs(st) * 0.4, lerp(slot.pos[2], ROW_Z, e)],
      rot: [0, lerp(slot.ry, 0, e), st * 0.14], sx: s, sy: s, six: false, gain: 1 };
  }
  if (!queen && t < JOIN) {                                       // dropping in from above, landing ON the kick
    const u = span(t, JOIN - 0.3, JOIN);
    return { pos: [R.x, CH / 2 + 9 * (1 - ease.inQuad(u)), ROW_Z], rot: [0, 0, R.side * 1.3 * (1 - u)], sx: SC, sy: SC, six: true, gain: 1 };
  }
  // standing: the landing squash, a breath of sway, a hop on the kicks that belong to the row
  const land = queen ? STAND : JOIN, dl = t - land;
  let lift = 0;
  sy *= 1 - 0.09 * decay(dl, 0.05) * Math.cos(dl * 38); sx *= 1 + 0.04 * decay(dl, 0.05) * Math.cos(dl * 38);
  rz += R.side * 0.05 * ring(dl, 4.5, 0.09) + 0.012 * Math.sin(t * 2.7 + R.j * 1.9);
  if (queen) {
    const go = B9 + (Math.abs(R.x) < 3 ? 0.2 : 0.4), dg = t - go;                       // her crown leaves (see QCROWNS)
    if (dg >= 0 && t < SIX) { sy *= 1 + 0.07 * decay(dg, 0.07) * Math.cos(dg * 30); rz += -R.side * 0.07 * (1 - decay(dg, 0.12)); }
    const ts = SIX + (Math.abs(R.x) > 3 ? 1 / 30 : 0), us = span(t, ts, ts + 0.36);   // "six": once round the vertical axis
    const a = TAU * ease.outQuart(us);
    ry = a; six = a >= Math.PI / 2;
    lift += 0.32 * Math.sin(Math.PI * Math.min(1, us * 1.25));
    if (t >= ts + 0.105) gain += 0.3 * decay(t - ts - 0.105, 0.09);                       // the six arrives
    if (t >= JOIN) lift += 0.16 * Math.sin(Math.PI * span(t, JOIN, JOIN + 0.2));        // the row jumps as the last two land
  } else gain += 0.22 * decay(dl, 0.09);
  if (t >= DEAL - 0.2) {                                          // gathered in, then dealt: one card per frame, in a fan
    const g = ease.inQuad(span(t, DEAL - 0.2, DEAL));
    x -= R.side * 0.16 * g; rz += R.side * 0.09 * g; sy *= 1 - 0.05 * g;
    const dt = t - R.launch;
    if (dt >= 0) {
      if (dt > 0.42) return null;
      const d = 24 * dt + 85 * dt * dt, k = span(dt, 0, 0.09);
      sy = SC; sx = SC;
      x += R.side * Math.cos(R.fan) * d; lift += Math.sin(R.fan) * d + 0.3 * k; z += 0.5 * k + 0.1 * R.order;
      rx = -1.2 * k; rz += -R.side * (10 + 30 * dt) * dt;
    }
  }
  const half = rx ? 0.7 * sy : 0.7 * sy * Math.abs(Math.cos(rz)) + 0.5 * sx * Math.abs(Math.sin(rz));   // a leaning card stands on its corner
  return { pos: [x, half + lift, z], rot: [rx, ry, rz], sx, sy, six, gain };
}

// the crowns that the Queens trade: the inner pair goes first and high, the outer pair follows low; they are
// caught mid-crossing by the gap and hang over the Jack as an arch of four
const HOVER = CH + 0.52, CROSS_Z = -0.24;
export const QCROWNS = ROW.slice(0, 4).map((R, j) => {
  const inner = Math.abs(R.x) < 3;
  return { R, j, inner, go: B9 + (inner ? 0.2 : 0.4), arc: inner ? 1.85 : 1.3, freeze: inner ? 0.385 : 0.3, z: CROSS_Z + j * 0.03 };
});
const QDROP_G = 66;
/** Crown of Queen j at t -> null or { pos, rot, scale }. `card` = rowAt(...) of her card (to ride on it while she walks). */
export function queenCrownAt(Q, t, card) {
  if (t < STEP0 || !card) return null;
  const R = Q.R;
  if (t < STAND) {                                                // lifts off the printed head while she walks out
    const u = ease.outCubic(span(t, STEP0 + 0.04, STAND - 0.06)), s = card.sx;
    return { pos: [card.pos[0], card.pos[1] + lerp(0.444 * s, 0.7 * s + 0.52, u), card.pos[2] + lerp(0.04, ROW_Z - card.pos[2] + 0.26 + Q.j * 0.03, u) * 1],
      rot: [0, 0, card.rot[2] * (1 - u)], scale: lerp(CROWN_ON_CARD * s / SC, CROWN_SIZE, u) };
  }
  // 0..1 across the stage; frozen at `freeze` through the gap
  const gapT = clamp((t - (B9 + 0.8)) / 0.6), tq = Math.min(t, SIX);
  const c = Q.freeze * ease.outCubic(span(t, Q.go, B9 + 0.8 + 0.04)) + 0.025 * gapT;
  const bob = 0.06 * Math.sin(tq * 4.2 + Q.j * 1.7) * clamp((tq - STAND) * 4);
  let x = lerp(R.x, -R.x, c), y = HOVER + Q.arc * Math.sin(Math.PI * c) + bob * (1 - c);
  const q = clamp(c / Q.freeze);
  let rz = -R.side * Math.sin(Math.PI * q) * (1 - q) + 0.07 * Math.sin(tq * 3.1 + Q.j) * clamp((tq - STAND) * 4);
  const ry = 0.55 * Math.sin(tq * 2.3 + Q.j * 1.3) * clamp((tq - Q.go) * 4);
  let sc = 1;
  if (t >= SIX) {                                                 // the deal is struck: they drop and are gone
    const dt = t - SIX, tf = Math.sqrt((2 * (y - QREST)) / QDROP_G);
    if (dt > tf + 0.05) return null;
    y = Math.max(QREST, y - 0.5 * QDROP_G * dt * dt); rz += R.side * 5 * dt; sc = lerp(1, 0.62, dt / tf) * (1 - span(dt, tf, tf + 0.05));
    x += -R.side * 0.5 * dt;
  }
  return { pos: [x, y, Q.z], rot: [0, ry, rz], scale: sc * CROWN_SIZE };
}
const QREST = 0.42;
/** Where and when a traded crown hits the floor (for its little ring). */
export function queenCrownLanding(Q) {
  const c = Q.freeze + 0.025, y = HOVER + Q.arc * Math.sin(Math.PI * c), tf = Math.sqrt((2 * (y - QREST)) / QDROP_G);
  return { t: SIX + tf, x: lerp(Q.R.x, -Q.R.x, c) - Q.R.side * 0.5 * tf, z: Q.z };
}

// ---- floor rings ---------------------------------------------------------------------------------------------
// Everything that lands throws a ring on the mirror (the Jack's own ring is drawn by room.set).
const FX_W = 20, FX_H = 12, FX_CZ = 0.6;
export function floorEvents() {
  const ev = [];
  for (const k of FALLEN_KINGS) ev.push({ t: HIT, x: k.pos[0], z: k.pos[2], r0: 1.05, v: 3.4, life: 0.75, a: 0.85, lw: 0.11, sparks: 14, seed: ev.length });
  for (const K of KINGS) {
    let tb = K.chit, x = K.spot[0] + K.sn * 0.05 + K.side * (K.out + 0.3), z = K.spot[2] + K.cs * 0.05 + 0.2;
    CROWN_BOUNCES.slice(0, K.i === GAG ? 1 : 3).forEach(([d], n) => {
      ev.push({ t: tb, x: x + K.side * K.vx * (tb - K.chit), z: z + K.vz * (tb - K.chit), r0: 0.2, v: 1.6, life: 0.35, a: 0.55 - n * 0.14, lw: 0.05, sparks: n ? 0 : 6, seed: 20 + K.i * 3 + n });
      tb += d;
    });
  }
  for (const R of ROW) ev.push({ t: R.key ? B9 : JOIN, x: R.x, z: ROW_Z, r0: 0.7, v: 2.4, life: 0.5, a: R.key ? 0.4 : 0.75, lw: 0.07, sparks: R.key ? 0 : 8, seed: 40 + R.j });
  for (const R of ROW.slice(0, 4)) ev.push({ t: SIX, x: R.x, z: ROW_Z, r0: 0.75, v: 2.6, life: 0.55, a: 0.6, lw: 0.08, sparks: 0, seed: 50 + R.j });
  { const K = KINGS[GAG]; ev.push({ t: CROWN_HOME, x: K.head[0], z: K.head[1], r0: 0.1, v: 1.3, life: 0.3, a: 0.6, lw: 0.045, sparks: 7, seed: 70 }); }
  for (const Q of QCROWNS) { const l = queenCrownLanding(Q); ev.push({ t: l.t, x: l.x, z: l.z, r0: 0.12, v: 1.5, life: 0.3, a: 0.7, lw: 0.05, sparks: 9, seed: 60 + Q.j }); }
  return ev;
}
export function makeFloorFx(stage) {
  const L = new Layer(stage, { w: FX_W, h: FX_H, pxW: 1280, pxH: 768, mode: "add", lit: 0, foil: 0, twin: 0 });
  L.mesh.rotation.x = -Math.PI / 2; L.group.position.set(0, 0.008, FX_CZ); L.show("upright");
  const events = floorEvents();
  let key = "";
  L.update = (t) => {
    const live = events.filter((e) => t >= e.t && t < e.t + e.life);
    const k = live.map((e) => e.seed + ":" + (t - e.t).toFixed(3)).join();
    L.group.visible = live.length > 0;
    if (k === key) return;
    key = k;
    L.draw((g) => {
      g.lineCap = "round";
      for (const e of live) {
        const dt = t - e.t, u = dt / e.life, fade = (1 - u) * (1 - u);
        const r = e.r0 + e.v * dt * (1 - 0.35 * u);
        const cx = e.x, cy = -(e.z - FX_CZ);                      // the sheet lies on the floor: its +y is -z
        g.strokeStyle = `rgba(255,214,140,${e.a * fade})`; g.lineWidth = e.lw * (1 - u) + 0.018;
        g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
        if (u < 0.6) { g.strokeStyle = `rgba(255,236,190,${e.a * 0.5 * (1 - u / 0.6)})`; g.lineWidth = 0.02; g.beginPath(); g.arc(cx, cy, r * 0.62, 0, TAU); g.stroke(); }
        for (let i = 0; i < e.sparks; i++) {                      // short dashes thrown outward
          const a = (i + hash(i, e.seed, 1)) / e.sparks * TAU, sp = 0.7 + 0.6 * hash(i, e.seed, 2);
          const d0 = e.r0 * 0.9 + e.v * 1.5 * sp * dt * (1 - 0.4 * u), len = 0.22 * sp * (1 - u) + 0.03;
          g.strokeStyle = `rgba(255,224,160,${Math.min(1, e.a * 1.2) * fade})`; g.lineWidth = 0.035 * (1 - u) + 0.01;
          g.beginPath(); g.moveTo(cx + Math.cos(a) * d0, cy + Math.sin(a) * d0); g.lineTo(cx + Math.cos(a) * (d0 + len), cy + Math.sin(a) * (d0 + len)); g.stroke();
        }
      }
    });
  };
  return L;
}

const _e = new THREE.Euler();
/** Place a Card / Layer group: rotation as yaw (y), then pitch (x), then roll in its own plane (z). */
export function place(group, pos, rx, ry, rz, sx, sy = sx) {
  group.position.set(pos[0], pos[1], pos[2]);
  group.quaternion.setFromEuler(_e.set(rx, ry, rz, "YXZ"));
  group.scale.set(sx, sy, 1);
}

// ---- the Jack ---------------------------------------------------------------------------------------------
/** The Jack's two bars. */
export function makeDance() {
  // both hands on the rim of the crown he wears
  const holdCrown = (pose) => { const s = headTop(pose); reach(pose, "L", s.x - 0.33, s.y - 0.05, 1, 0); reach(pose, "R", s.x + 0.33, s.y - 0.05, -1, 180); return pose; };
  // the Jack: poses are REACHED at their times and held
  return dance([
    { t: B8, pose: combine("jackOpen", { head: 12 }) },                                                              // the drop
    { t: B8 + 0.2, pose: combine("jackOpen", { face: -1, aL: [92, 0, 0], hL: "point", aR: [150, 0, 0], spine: 6, head: 4 }), in: 0.1 },    // a King goes, left
    { t: B8 + 0.4, pose: combine("jackOpen", { face: 1, aL: [92, 0, 0], hL: "point", aR: [92, 0, 0], hR: "point", spine: -6, head: 4 }), in: 0.1 },   // right
    { t: B8 + 0.6, pose: combine("plie", "crown", { face: -1, head: -6 }), in: 0.1 },                                // left: he grabs his own cap
    { t: B8 + 0.8, pose: combine("hang", { face: 1 }), in: 0.1 },                                                    // snare: the strings take him up
    { t: HIT, pose: combine("plie", "goalDown", { y: -0.3, head: -12, hL: "fist", hR: "fist" }), in: 0.08 },         // "hit": both fists slammed down
    { t: B8 + 1.8, pose: combine("plie", { aL: [64, 44, 0], aR: [118, 40, 0], hL: "open", hR: "open", head: 20, y: -0.14 }), in: 0.14 },   // he looks up: a crown is coming his way
    { t: CATCH, pose: holdCrown(combine("plie", "crown", { y: -0.22, head: -4 })), in: 0.1 },                                    // 27.6: on his head; its weight sits him down
    { t: CATCH + 0.2, pose: holdCrown(combine("stand", "crown", { head: 10, y: 0.03, fL: [-0.12, 0, 0], fR: [0.12, 0, 0] })), in: 0.17, ease: "soft" },   // ...and he rises under it
    { t: B8 + 2.4, pose: combine("stepL", "kingTut"), in: 0.1 },                                                     // snare: a king's pose
    { t: B8 + 2.8, pose: "bow", in: 0.12 },                                                                          // "queens": a courtly bow, and the crown is gone
    { t: B9, pose: combine("proud", { head: 12 }), in: 0.1 },
    { t: B9 + 0.2, pose: combine("proud", "reachUpL", { face: -1 }), in: 0.11 },                                     // follows the first pair of crowns
    { t: B9 + 0.4, pose: combine("proud", "reachUpR", { face: 1 }), in: 0.11 },                                      // ...and the second
    { t: B9 + 0.6, pose: combine("plie", { aL: [150, 30, 0], aR: [150, 30, 0], head: 14 }), in: 0.1 },
    { t: B9 + 0.8, pose: combine("jackClosed", { aL: [170, 0, 0], aR: [170, 0, 0], hL: "open", hR: "open", head: 18 }), in: 0.08 },   // snare: he jumps for them
    { t: SIX, pose: combine("squat", "box", { y: -0.5, head: -12 }), in: 0.08 },                                     // "six": he ducks under his forearms as the crowns come down
    { t: JOIN, pose: combine("stand", "cross", { head: 8 }), in: 0.12 },                                             // the dealer squares the deck
    { t: DEAL, pose: combine("plie", { aL: [102, 0, 0], aR: [102, 0, 0], hL: "flat", hR: "flat", head: 6, y: -0.14 }), in: 0.07 },   // and deals
    { t: B9 + 2.8, pose: "shrug", in: 0.12 },
  ]);
}
