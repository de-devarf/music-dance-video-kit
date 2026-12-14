// Card artwork: suits, pips, indices, court cards, the card back, and a texture cache / atlas for them.
// Everything is painted with Canvas 2D in pixel coordinates (origin top-left, y down) on a W x H card canvas.
//
// The deck has a fifth suit, MIRRORS, whose pip is an eye (suit "eye"). The hero card is the Jack of Mirrors.
// Court cards are double-ended like real ones: the figure upright in the top half, and upside-down in the
// bottom half. On the Jack of Mirrors the lower figure is the TWIN: painted as a cold negative, cracked.
import { PAL, canvasTexture, makeCanvas } from "./paper.js";
import { drawPuppet } from "./puppet.js";
import { TAU, hash, rgba, clamp } from "./util.js";

export const SUITS = ["spade", "heart", "diamond", "club", "eye"];
export const SUIT_COLOR = { spade: PAL.ink, club: PAL.ink, heart: PAL.red, diamond: PAL.red, eye: PAL.gold };
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

/** Path of a suit symbol centred on (0,0), about 1 unit tall, y down. */
export function suitPath(suit) {
  const p = new Path2D();
  if (suit === "heart") {
    p.moveTo(0, 0.5); p.bezierCurveTo(-0.58, 0.1, -0.6, -0.3, -0.31, -0.43); p.bezierCurveTo(-0.13, -0.5, 0, -0.38, 0, -0.2);
    p.bezierCurveTo(0, -0.38, 0.13, -0.5, 0.31, -0.43); p.bezierCurveTo(0.6, -0.3, 0.58, 0.1, 0, 0.5);
  } else if (suit === "diamond") {
    p.moveTo(0, -0.52); p.quadraticCurveTo(0.17, -0.2, 0.4, 0); p.quadraticCurveTo(0.17, 0.2, 0, 0.52);
    p.quadraticCurveTo(-0.17, 0.2, -0.4, 0); p.quadraticCurveTo(-0.17, -0.2, 0, -0.52);
  } else if (suit === "spade") {
    p.moveTo(0, -0.5); p.bezierCurveTo(0.56, -0.08, 0.6, 0.24, 0.31, 0.33); p.bezierCurveTo(0.16, 0.37, 0.07, 0.3, 0.04, 0.2);
    p.bezierCurveTo(0.05, 0.36, 0.11, 0.45, 0.2, 0.5); p.lineTo(-0.2, 0.5); p.bezierCurveTo(-0.11, 0.45, -0.05, 0.36, -0.04, 0.2);
    p.bezierCurveTo(-0.07, 0.3, -0.16, 0.37, -0.31, 0.33); p.bezierCurveTo(-0.6, 0.24, -0.56, -0.08, 0, -0.5);
  } else if (suit === "club") {
    p.arc(0, -0.25, 0.215, 0, TAU); p.closePath();
    p.moveTo(-0.02, 0.06); p.arc(-0.235, 0.06, 0.215, 0, TAU); p.closePath();
    p.moveTo(0.45, 0.06); p.arc(0.235, 0.06, 0.215, 0, TAU); p.closePath();
    p.moveTo(-0.045, -0.06); p.lineTo(0.045, -0.06); p.bezierCurveTo(0.05, 0.3, 0.1, 0.44, 0.2, 0.5); p.lineTo(-0.2, 0.5);
    p.bezierCurveTo(-0.1, 0.44, -0.05, 0.3, -0.045, -0.06);
  } else {
    p.moveTo(-0.56, 0); p.quadraticCurveTo(0, -0.5, 0.56, 0); p.quadraticCurveTo(0, 0.5, -0.56, 0);
  }
  p.closePath();
  return p;
}

/** Draw one suit symbol of height `size` px centred at (x, y). open (0..1) is the eye-opening of the "eye" suit. */
export function drawSuit(g, suit, x, y, size, { color = null, rotate = 0, open = 1 } = {}) {
  g.save();
  g.translate(x, y); if (rotate) g.rotate(rotate); g.scale(size, size);
  if (suit === "eye") {
    g.scale(1, 0.12 + 0.88 * clamp(open));
    const p = suitPath("eye");
    g.fillStyle = PAL.white; g.fill(p);
    g.save(); g.clip(p); g.scale(1, 1 / (0.12 + 0.88 * clamp(open)));
    g.fillStyle = color || PAL.gold; g.beginPath(); g.arc(0, 0, 0.215, 0, TAU); g.fill();
    g.fillStyle = PAL.ink; g.beginPath(); g.arc(0, 0, 0.1, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = PAL.ink; g.lineWidth = 0.07; g.lineJoin = "round"; g.stroke(p);
  } else {
    g.fillStyle = color || SUIT_COLOR[suit]; g.fill(suitPath(suit));
  }
  g.restore();
}

let _fibre = null;
function fibre() {       // a tile of paper grain (drawn once)
  if (_fibre) return _fibre;
  const c = makeCanvas(256, 256), g = c.getContext("2d");
  for (let i = 0; i < 2600; i++) {
    const x = hash(i, 1) * 256, y = hash(i, 2) * 256, a = hash(i, 3) * TAU, l = 2 + hash(i, 4) * 7;
    g.strokeStyle = hash(i, 5) < 0.5 ? "rgba(120,96,60,0.085)" : "rgba(255,255,255,0.11)";
    g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return (_fibre = c);
}

/** Ivory stock with grain, filling the whole canvas. */
export function paintStock(g, W, H, color = PAL.ivory) {
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  g.save(); g.fillStyle = g.createPattern(fibre(), "repeat"); g.fillRect(0, 0, W, H); g.restore();
}

/** Corner indices (rank over a small pip), top-left and bottom-right. */
export function paintIndex(g, W, H, rank, suit, { color = null, open = 1 } = {}) {
  const col = color || (suit === "eye" ? PAL.ink : SUIT_COLOR[suit]);
  const one = () => {
    g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = `900 ${Math.round(H * (rank === "10" ? 0.088 : 0.1))}px "LatoBlk"`;
    g.save(); if (rank === "10") { g.translate(W * 0.097, 0); g.scale(0.78, 1); g.translate(-W * 0.097, 0); }
    g.fillText(rank, W * 0.097, H * 0.118); g.restore();
    drawSuit(g, suit, W * 0.097, H * 0.168, suit === "eye" ? H * 0.058 : H * 0.062, { open });
  };
  one();
  g.save(); g.translate(W, H); g.rotate(Math.PI); one(); g.restore();
}

const PIP_LAYOUT = {
  A: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[0, -1], [0, 0], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  7: [[-1, -1], [1, -1], [0, -0.5], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  8: [[-1, -1], [1, -1], [0, -0.5], [-1, 0], [1, 0], [0, 0.5], [-1, 1], [1, 1]],
  9: [[-1, -1], [1, -1], [-1, -1 / 3], [1, -1 / 3], [0, 0], [-1, 1 / 3], [1, 1 / 3], [-1, 1], [1, 1]],
  10: [[-1, -1], [1, -1], [0, -2 / 3], [-1, -1 / 3], [1, -1 / 3], [-1, 1 / 3], [1, 1 / 3], [0, 2 / 3], [-1, 1], [1, 1]],
};

/** A whole number card (A, 2..10). */
export function paintPipCard(g, W, H, rank, suit, { open = 1 } = {}) {
  paintStock(g, W, H);
  paintIndex(g, W, H, rank, suit, { open });
  const big = rank === "A";
  for (const [cx, cy] of PIP_LAYOUT[rank]) {
    const x = W / 2 + cx * W * 0.2, y = H / 2 + cy * H * 0.29;
    drawSuit(g, suit, x, y, big ? H * 0.3 : H * 0.135, { rotate: cy > 0.01 ? Math.PI : 0, open });
  }
  if (big) { g.strokeStyle = PAL.gold; g.lineWidth = H * 0.006; g.beginPath(); g.arc(W / 2, H / 2, H * 0.215, 0, TAU); g.stroke(); }
}

/**
 * A court card. spec:
 *   rank "J"|"Q"|"K", suit, skin "jack"|"king"|"queen" (default from rank)
 *   pose      pose of the upright figure (rig.js pose; only waist-up matters)
 *   lowerPose pose of the upside-down figure (default: same as pose)
 *   twinLower true: the lower figure is the cold twin (negative), with cracks 0..1 and gild 0..1
 *   swap 0..1 on a twinLower card: 1 puts the twin on top and the warm figure below
 *   open      eye-opening of "eye" pips 0..1,  featherLag / lowerFeatherLag degrees
 *   bare      true: only the framed picture (no stock, no indices), for compositing
 */
export function paintCourtCard(g, W, H, spec) {
  const { rank, suit } = spec;
  const skin = spec.skin || { J: "jack", Q: "queen", K: "king" }[rank];
  if (!spec.bare) { paintStock(g, W, H); paintIndex(g, W, H, rank, suit, { open: spec.open ?? 1 }); }
  const fx = W * 0.185, fy = H * 0.075, fw = W - 2 * fx, fh = H - 2 * fy, cy = H / 2;
  // picture frame
  g.save();
  g.beginPath(); g.rect(fx, fy, fw, fh); g.clip();
  const half = (upper, pose, o) => {
    g.save();
    if (!upper) { g.translate(W / 2, cy); g.rotate(Math.PI); g.translate(-W / 2, -cy); }
    g.beginPath(); g.rect(fx, fy, fw, fh / 2); g.clip();
    // ground: a fan of gold rays from the mirror line
    g.fillStyle = o.ground; g.fillRect(fx, fy, fw, fh / 2);
    g.strokeStyle = PAL.gold; g.lineWidth = H * 0.0035;
    g.beginPath();
    for (let i = -8; i <= 8; i++) { const a = -Math.PI / 2 + i * 0.2; g.moveTo(W / 2 + Math.cos(a) * H * 0.06, cy + Math.sin(a) * H * 0.06); g.lineTo(W / 2 + Math.cos(a) * H, cy + Math.sin(a) * H); }
    g.stroke();
    // the figure, waist at the mirror line
    const s = fh * 0.5 / 1.06;                       // px per puppet unit
    g.translate(W / 2, cy + 1.2 * s); g.scale(s, -s);
    drawPuppet(g, pose, { skin, bust: true, ppu: s, shadow: 0.4, featherLag: o.lag || 0, cracks: o.cracks || 0, gild: o.gild || 0, seed: 5 });
    g.restore();
  };
  const pose = spec.pose || {}, lower = spec.lowerPose || pose;
  if (spec.twinLower) {
    const sw = (spec.swap ?? 0) > 0.5;
    half(!sw, pose, { ground: PAL.ivory, lag: spec.featherLag });
    half(sw, lower, { ground: PAL.ivory, lag: spec.lowerFeatherLag ?? spec.featherLag, cracks: spec.cracks, gild: spec.gild });
    // turn the twin's half into a cold negative. Gilded seams (PAL.kintsugi) come out as a green that the paper
    // shader also recognises as the gold-seam key, so they stay gold.
    g.save();
    g.beginPath(); g.rect(fx, sw ? fy : cy, fw, fh / 2); g.clip();
    g.globalCompositeOperation = "difference"; g.fillStyle = "#ffffff"; g.fillRect(fx, fy, fw, fh);
    g.globalCompositeOperation = "multiply"; g.fillStyle = "#a9cdfb"; g.fillRect(fx, fy, fw, fh);
    g.restore();
  } else { half(true, pose, { ground: PAL.ivory, lag: spec.featherLag }); half(false, lower, { ground: PAL.ivory, lag: spec.lowerFeatherLag ?? spec.featherLag }); }
  g.restore();
  // the mirror line and the frame
  g.fillStyle = PAL.gold; g.fillRect(fx, cy - H * 0.0075, fw, H * 0.015);
  g.strokeStyle = PAL.ink; g.lineWidth = H * 0.0022; g.strokeRect(fx, cy - H * 0.0075, fw, H * 0.015);
  g.lineJoin = "miter";
  g.strokeStyle = PAL.gold; g.lineWidth = H * 0.0105; g.strokeRect(fx, fy, fw, fh);
  g.strokeStyle = PAL.ink; g.lineWidth = H * 0.0024; g.strokeRect(fx - H * 0.0065, fy - H * 0.0065, fw + H * 0.013, fh + H * 0.013);
  g.strokeRect(fx + H * 0.0065, fy + H * 0.0065, fw - H * 0.013, fh - H * 0.013);
}

/** The card back: ink ground, gold foil lattice, an eye in a sunburst. */
export function paintBack(g, W, H) {
  g.fillStyle = PAL.ivory; g.fillRect(0, 0, W, H);
  const m = W * 0.055;
  g.fillStyle = PAL.ink; g.fillRect(m, m, W - 2 * m, H - 2 * m);
  g.save(); g.beginPath(); g.rect(m, m, W - 2 * m, H - 2 * m); g.clip();
  g.strokeStyle = PAL.gold; g.lineWidth = W * 0.0052; g.beginPath();
  const step = W * 0.083;
  for (let s = -H; s < W + H; s += step) { g.moveTo(s, 0); g.lineTo(s + H * 0.62, H); g.moveTo(s, 0); g.lineTo(s - H * 0.62, H); }
  g.stroke();
  // centre medallion
  g.fillStyle = PAL.ink; g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.36, W * 0.36, 0, 0, TAU); g.fill();
  g.strokeStyle = PAL.gold; g.lineWidth = W * 0.0055; g.beginPath();
  for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, r0 = W * 0.2, r1 = W * (i % 2 ? 0.3 : 0.345); g.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); g.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); }
  g.stroke();
  g.lineWidth = W * 0.012; g.beginPath(); g.arc(W / 2, H / 2, W * 0.36, 0, TAU); g.stroke();
  drawSuit(g, "eye", W / 2, H / 2, W * 0.3);
  g.restore();
  g.strokeStyle = PAL.gold; g.lineWidth = W * 0.014; g.strokeRect(m + W * 0.022, m + W * 0.022, W - 2 * m - W * 0.044, H - 2 * m - W * 0.044);
}

// ---- cache ---------------------------------------------------------------------------------------------
const _cache = new Map();
const KING_POSE = { aL: [58, 100, 10], aR: [20, 20, 0], hL: "fist", hR: "open", head: -3 };
const QUEEN_POSE = { aL: [25, 35, 0], aR: [62, 108, -20], hL: "open", hR: "open", head: -3 };
const JACK_POSE = { aL: [30, 30, 0], aR: [70, 95, 0], hL: "open", hR: "flat" };

/** Paint the card named by `key` on a new canvas. key: "back", "KS", "QH", "10D", "AC", "7E"... (S H D C E = suits). */
export function paintCard(key, W = 512, H = 716) {
  const c = makeCanvas(W, H), g = c.getContext("2d");
  if (key === "back") { paintBack(g, W, H); return c; }
  const suit = { S: "spade", H: "heart", D: "diamond", C: "club", E: "eye" }[key.slice(-1)], rank = key.slice(0, -1);
  if (rank === "K") paintCourtCard(g, W, H, { rank, suit, pose: KING_POSE });
  else if (rank === "Q") paintCourtCard(g, W, H, { rank, suit, pose: QUEEN_POSE });
  else if (rank === "J") paintCourtCard(g, W, H, { rank, suit, pose: JACK_POSE, twinLower: suit === "eye", cracks: 0 });
  else paintPipCard(g, W, H, rank, suit);
  return c;
}
/** Cached texture of a card: cardTexture("KS"), cardTexture("back"). size = canvas height in px (716 default; 1434 for hero close-ups). */
export function cardTexture(key, size = 716) {
  const id = key + "@" + size;
  if (!_cache.has(id)) _cache.set(id, canvasTexture(paintCard(key, Math.round(size * 512 / 716), size)));
  return _cache.get(id);
}
/**
 * Atlas for a Swarm: makeAtlas(["KS","KH","QS",...], cols) -> { texture, cols, rows, index: { KS: 0, ... } }.
 * Each cell is cellH px tall.
 */
export function makeAtlas(keys, cols = 4, cellH = 358) {
  const rows = Math.ceil(keys.length / cols), cw = Math.round(cellH * 512 / 716);
  const c = makeCanvas(cols * cw, rows * cellH), g = c.getContext("2d");
  const index = {};
  keys.forEach((k, i) => { g.drawImage(paintCard(k, cw * 2, cellH * 2), (i % cols) * cw, Math.floor(i / cols) * cellH, cw, cellH); index[k] = i; });
  return { texture: canvasTexture(c), cols, rows, index };
}
