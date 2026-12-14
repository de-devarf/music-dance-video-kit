// Drawing of the paper puppets (the Jack, and the King / Queen that share his rig) and the Puppet object that
// stands one in the 3D world together with its twin.
//
// Look: a jointed paper doll. Every body part is its own die-cut piece of printed card: an ivory margin around
// the print, a soft contact shadow on the piece below, brass (foil) fasteners on the joints.
import * as THREE from "three";
import { Layer, PAL } from "./paper.js";
import { DIM, HIP_Y, solve, fullPose, figurePoint } from "./rig.js";
import { DEG, TAU, clamp, hash, lerp, rgba } from "./util.js";

// ---- skins -------------------------------------------------------------------------------------------
export const SKINS = {
  jack: {
    head: "jack", torsoL: PAL.red, torsoR: PAL.blue, armL: PAL.blue, armR: PAL.red,
    skirtL: PAL.blue, skirtR: PAL.red, legL: PAL.red, legR: PAL.blue, skirtLen: 0.25, collar: "ruff",
  },
  king: {
    head: "king", torsoL: PAL.red, torsoR: PAL.red, armL: PAL.red, armR: PAL.red,
    skirtL: PAL.blue, skirtR: PAL.blue, legL: PAL.blue, legR: PAL.blue, skirtLen: 0.95, collar: "ermine",
  },
  queen: {
    head: "queen", torsoL: PAL.blue, torsoR: PAL.blue, armL: PAL.blue, armR: PAL.blue,
    skirtL: PAL.red, skirtR: PAL.red, legL: PAL.red, legR: PAL.red, skirtLen: 0.98, collar: "pearls",
  },
};

// ---- path helpers --------------------------------------------------------------------------------------
/** Tapered capsule from (x0,y0) radius r0 to (x1,y1) radius r1. */
function capsule(x0, y0, r0, x1, y1, r1) {
  const p = new Path2D();
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1e-6;
  const th = Math.atan2(dy, dx), ph = Math.acos(clamp((r0 - r1) / d, -1, 1));
  p.arc(x0, y0, r0, th + ph, th - ph + TAU, false);
  p.arc(x1, y1, r1, th - ph, th + ph, false);
  p.closePath();
  return p;
}
/** Closed polygon with rounded corners (r) through pts = [[x,y],...]. */
function roundPoly(pts, r) {
  const p = new Path2D(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2), rr = Math.min(r, l1 / 2, l2 / 2);
    const p1 = [b[0] + (v1[0] / l1) * rr, b[1] + (v1[1] / l1) * rr], p2 = [b[0] + (v2[0] / l2) * rr, b[1] + (v2[1] / l2) * rr];
    if (i === 0) p.moveTo(p1[0], p1[1]); else p.lineTo(p1[0], p1[1]);
    p.quadraticCurveTo(b[0], b[1], p2[0], p2[1]);
  }
  p.closePath();
  return p;
}
/** Path from an SVG-like command list: ["M",x,y, "L",x,y, "C",x1,y1,x2,y2,x,y, "Q",x1,y1,x,y, "Z"]. */
function path(cmds) {
  const p = new Path2D();
  for (let i = 0; i < cmds.length;) {
    const c = cmds[i++];
    if (c === "M") p.moveTo(cmds[i++], cmds[i++]);
    else if (c === "L") p.lineTo(cmds[i++], cmds[i++]);
    else if (c === "C") p.bezierCurveTo(cmds[i++], cmds[i++], cmds[i++], cmds[i++], cmds[i++], cmds[i++]);
    else if (c === "Q") p.quadraticCurveTo(cmds[i++], cmds[i++], cmds[i++], cmds[i++]);
    else if (c === "Z") p.closePath();
  }
  return p;
}

/** Drawing state shared by all pieces of one figure. */
function makeStyle(g, ppu, opts) {
  return {
    g, ppu,
    margin: 0.016,                         // ivory die-cut margin around every piece
    key: 0.0055,                           // ink keyline
    shadow: opts.shadow ?? 0.55,           // contact shadow strength
    stock: PAL.ivory,
    cracks: opts.cracks ?? 0, gild: opts.gild ?? 0, seed: opts.seed ?? 1,
    pieceIndex: 0,
  };
}

/**
 * One die-cut piece: ivory margin + shadow, then `print(g)` clipped to the shape, then the keyline.
 * Call inside a transform; `shape` is a Path2D in the current coordinates.
 */
function piece(S, shape, print, { margin = S.margin, keyline = true, crackBox = null } = {}) {
  const g = S.g;
  g.save();
  g.lineJoin = "round"; g.lineCap = "round";
  if (S.shadow > 0) { g.shadowColor = `rgba(0,0,0,${S.shadow})`; g.shadowBlur = 0.03 * S.ppu; }
  g.strokeStyle = S.stock; g.lineWidth = margin * 2; g.stroke(shape);
  g.shadowColor = "transparent"; g.shadowBlur = 0;
  g.fillStyle = S.stock; g.fill(shape);
  g.save(); g.clip(shape);
  print(g);
  if (crackBox && S.cracks > 0) cracks(S, crackBox);
  g.restore();
  if (keyline) { g.strokeStyle = PAL.ink; g.lineWidth = S.key; g.stroke(shape); }
  g.restore();
  S.pieceIndex++;
}

/** Hairline cracks inside the current clip. box = [x0, y0, x1, y1] in current coordinates. */
function cracks(S, box) {
  const g = S.g, [x0, y0, x1, y1] = box, n = 3;
  const seed = S.seed * 31 + S.pieceIndex * 7;
  g.save();
  g.lineJoin = "miter"; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    // a jagged walk from one edge of the box across it
    let x = lerp(x0, x1, hash(seed, i, 1)), y = lerp(y0, y1, hash(seed, i, 2));
    let a = hash(seed, i, 3) * TAU;
    const steps = 7, len = Math.hypot(x1 - x0, y1 - y0) * 0.16;
    const pts = [[x, y]];
    for (let k = 0; k < steps; k++) {
      a += (hash(seed, i, 10 + k) - 0.5) * 1.9;
      x += Math.cos(a) * len * (0.5 + hash(seed, i, 30 + k)); y += Math.sin(a) * len * (0.5 + hash(seed, i, 50 + k));
      pts.push([x, y]);
      if (k === 2 || k === 4) {        // a short branch
        const b = a + (hash(seed, i, 70 + k) < 0.5 ? 1 : -1) * 1.1;
        pts.push([x + Math.cos(b) * len * 0.7, y + Math.sin(b) * len * 0.7], [x, y]);
      }
    }
    const shown = clamp(S.cracks * n - i);          // cracks appear one after another
    if (shown <= 0) continue;
    const m = Math.max(2, Math.round(shown * pts.length));
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < m; k++) g.lineTo(pts[k][0], pts[k][1]);
    if (S.gild > 0) {
      g.strokeStyle = PAL.kintsugi; g.lineWidth = 0.0075 + 0.0115 * S.gild; g.globalAlpha = 1; g.stroke();
    } else { g.strokeStyle = PAL.ink; g.lineWidth = 0.0065; g.stroke(); }
  }
  g.restore();
}

function brad(S, x, y, r = 0.02) {
  const g = S.g;
  g.save();
  g.fillStyle = PAL.goldDeep; g.beginPath(); g.arc(x, y, r * 1.28, 0, TAU); g.fill();
  g.fillStyle = PAL.gold; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.restore();
}
function frame(g, x, y, ang, fn) { g.save(); g.translate(x, y); g.rotate(ang); fn(g); g.restore(); }

// ---- prints --------------------------------------------------------------------------------------------
function diamonds(g, x0, y0, x1, y1, step, color, lw) {
  g.save(); g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
  const span = (x1 - x0) + (y1 - y0);
  for (let s = -span; s <= span; s += step) { g.moveTo(x0 + s, y0); g.lineTo(x0 + s + (y1 - y0), y1); g.moveTo(x0 + s, y1); g.lineTo(x0 + s + (y1 - y0), y0); }
  g.stroke(); g.restore();
}
function stripes(g, x0, y0, x1, y1, step, color, lw, vertical = true) {
  g.save(); g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
  if (vertical) for (let x = x0; x <= x1; x += step) { g.moveTo(x, y0); g.lineTo(x, y1); }
  else for (let y = y0; y <= y1; y += step) { g.moveTo(x0, y); g.lineTo(x1, y); }
  g.stroke(); g.restore();
}

// ---- limbs (drawn in a local frame: origin at the upper joint, +x toward the lower joint) ------------------
function limb(S, len, r0, r1, color, deco) {
  const shape = capsule(0, 0, r0, len, 0, r1);
  piece(S, shape, (g) => {
    g.fillStyle = color; g.fillRect(-r0 - 0.02, -r0 - 0.02, len + r0 + r1 + 0.04, 2 * r0 + 0.04);
    // a soft darker underside gives the tube a little form
    g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(-r0, -r0 - 0.02, len + r0 + r1, r0 * 0.62);
    if (deco) deco(g);
  }, { crackBox: [0, -r0, len, r0] });
}

function hand(S, shapeName, s) {
  // local frame: origin at the wrist, +x toward the finger tips; thumb on the side given by s
  const g = S.g, t = s;
  let shape, lines = null;
  if (shapeName === "fist") {
    shape = roundPoly([[-0.01, -0.05], [0.085, -0.052], [0.1, 0], [0.085, 0.052], [-0.01, 0.05]], 0.03);
    lines = (g) => { g.beginPath(); for (const y of [-0.022, 0.002, 0.026]) { g.moveTo(0.052, y); g.lineTo(0.094, y); } g.stroke(); };
  } else if (shapeName === "flat") {
    shape = roundPoly([[-0.012, -0.034], [0.07, -0.036], [0.158, -0.026], [0.168, 0], [0.158, 0.026], [0.07, 0.036], [0.03, 0.036 + 0.02 * 1], [-0.012, 0.034]], 0.02);
    lines = (g) => { g.beginPath(); g.moveTo(0.075, -0.012); g.lineTo(0.15, -0.009); g.moveTo(0.075, 0.012); g.lineTo(0.15, 0.009); g.stroke(); };
  } else if (shapeName === "point") {
    // a fist with the index finger out (the finger is on the thumb side)
    if (t > 0) shape = roundPoly([[-0.01, -0.05], [0.082, -0.05], [0.094, -0.01], [0.094, 0.006], [0.172, 0.008], [0.184, 0.027], [0.172, 0.046], [0.07, 0.05], [-0.01, 0.05]], 0.016);
    else shape = roundPoly([[-0.01, -0.05], [0.07, -0.05], [0.172, -0.046], [0.184, -0.027], [0.172, -0.008], [0.094, -0.006], [0.094, 0.01], [0.082, 0.05], [-0.01, 0.05]], 0.016);
    lines = (g) => { g.beginPath(); for (const y of [-0.014, 0.012]) { g.moveTo(0.055, y * 1 - 0.012 * t); g.lineTo(0.09, y * 1 - 0.012 * t); } g.stroke(); };
  } else {
    // open hand: a mitten with the thumb out
    shape = path(["M", -0.012, -0.036 * 1, "L", 0.05, -0.044, "C", 0.1, -0.05, 0.15, -0.04, 0.158, -0.012, "C", 0.162, 0.008, 0.155, 0.03, 0.135, 0.04,
      "C", 0.11, 0.05, 0.08, 0.048, 0.06, 0.044, "L", 0.05, 0.044 + 0.0, "L", -0.012, 0.036, "Z"]);
    lines = (g) => { g.beginPath(); g.moveTo(0.085, -0.02); g.lineTo(0.148, -0.016); g.moveTo(0.088, 0.002); g.lineTo(0.152, 0.004); g.moveTo(0.085, 0.024); g.lineTo(0.142, 0.024); g.stroke(); };
  }
  // thumb (not for the blade, where it lies along the palm)
  if (shapeName === "open" || shapeName === "fist") {
    const th = shapeName === "open"
      ? roundPoly([[0.0, 0.02 * t], [0.035, 0.03 * t], [0.07, 0.085 * t], [0.05, 0.1 * t], [0.012, 0.06 * t]], 0.014)
      : roundPoly([[0.02, 0.03 * t], [0.07, 0.04 * t], [0.075, 0.068 * t], [0.03, 0.066 * t]], 0.012);
    piece(S, th, (g) => { g.fillStyle = PAL.white; g.fillRect(-0.1, -0.2, 0.4, 0.4); });
  }
  piece(S, shape, (g) => {
    g.fillStyle = PAL.white; g.fillRect(-0.1, -0.2, 0.4, 0.4);
    g.strokeStyle = PAL.ink; g.lineWidth = 0.005; g.lineCap = "round"; if (lines) lines(g);
  });
  // gold cuff
  const cuff = roundPoly([[-0.04, -0.052], [0.006, -0.05], [0.006, 0.05], [-0.04, 0.052]], 0.008);
  piece(S, cuff, (g) => { g.fillStyle = PAL.gold; g.fillRect(-0.1, -0.1, 0.2, 0.2); }, { margin: S.margin * 0.7 });
}

function shoe(S, s) {
  // local frame: origin at the ankle, +x toward the toes (already mirrored for the left foot), sole at y = -ankle
  const a = DIM.ankle;
  const upper = path(["M", -0.075, -a + 0.02, "L", -0.07, 0.035, "Q", -0.068, 0.06, -0.04, 0.06, "L", 0.03, 0.06, "Q", 0.05, 0.06, 0.06, 0.035,
    "C", 0.085, 0.0, 0.14, -0.012, 0.178, -0.03, "Q", 0.205, -0.045, 0.2, -a + 0.02, "Z"]);
  const sole = roundPoly([[-0.085, -a - 0.004], [0.205, -a - 0.004], [0.21, -a + 0.03], [-0.085, -a + 0.03]], 0.012);
  piece(S, upper, (g) => {
    g.fillStyle = PAL.white; g.fillRect(-0.2, -0.2, 0.6, 0.4);
    g.fillStyle = PAL.gold; g.beginPath(); g.moveTo(0.13, -0.2); g.lineTo(0.3, -0.2); g.lineTo(0.3, 0.1); g.lineTo(0.118, 0.02); g.closePath(); g.fill();   // toe cap
    g.fillStyle = PAL.red; g.fillRect(-0.1, 0.03, 0.2, 0.05);                                                      // collar
    g.strokeStyle = PAL.ink; g.lineWidth = 0.005; g.beginPath();
    for (let i = 0; i < 3; i++) { g.moveTo(0.045 + i * 0.022, 0.03 - i * 0.012); g.lineTo(0.072 + i * 0.022, 0.012 - i * 0.012); }
    g.stroke();
  });
  piece(S, sole, (g) => { g.fillStyle = PAL.ink; g.fillRect(-0.2, -0.3, 0.6, 0.4); g.fillStyle = PAL.gold; g.fillRect(-0.2, -a + 0.016, 0.6, 0.006); }, { margin: S.margin * 0.75 });
}

// ---- heads (local frame: origin at the head pivot = top of the neck, +y up, FACING +x) ---------------------
const FACE = ["M", -0.05, -0.05, "C", -0.085, 0.02, -0.118, 0.09, -0.11, 0.16, "C", -0.102, 0.238, -0.025, 0.272, 0.04, 0.258,
  "C", 0.078, 0.248, 0.096, 0.218, 0.093, 0.186, "L", 0.101, 0.171, "L", 0.096, 0.155, "L", 0.143, 0.106, "Q", 0.146, 0.094, 0.108, 0.094,
  "L", 0.114, 0.079, "L", 0.094, 0.067, "L", 0.109, 0.053, "C", 0.112, 0.03, 0.102, 0.004, 0.074, 0.0, "C", 0.045, -0.004, 0.03, -0.02, 0.028, -0.05, "Z"];

function faceFeatures(g, p, opt = {}) {
  // eye
  g.save();
  g.lineCap = "round"; g.lineJoin = "round";
  if (p.blink > 0.6) {
    g.strokeStyle = PAL.ink; g.lineWidth = 0.008; g.beginPath(); g.moveTo(0.026, 0.156); g.quadraticCurveTo(0.052, 0.148, 0.08, 0.158); g.stroke();
  } else {
    const eye = path(["M", 0.024, 0.157, "Q", 0.05, 0.184, 0.082, 0.161, "Q", 0.052, 0.14, 0.024, 0.157, "Z"]);
    g.fillStyle = PAL.white; g.fill(eye);
    g.save(); g.clip(eye); g.fillStyle = opt.iris || PAL.ink; g.beginPath(); g.arc(0.058, 0.16, 0.0125, 0, TAU); g.fill();
    g.fillStyle = PAL.white; g.beginPath(); g.arc(0.062, 0.164, 0.0035, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = PAL.ink; g.lineWidth = 0.0045; g.stroke(eye);
    g.lineWidth = 0.0095; g.beginPath(); g.moveTo(0.022, 0.158); g.quadraticCurveTo(0.05, 0.186, 0.086, 0.162); g.stroke();   // heavy upper lid
    if (opt.lashes) { g.lineWidth = 0.005; g.beginPath(); g.moveTo(0.086, 0.162); g.lineTo(0.1, 0.172); g.moveTo(0.078, 0.169); g.lineTo(0.089, 0.182); g.stroke(); }
  }
  // brow
  g.strokeStyle = PAL.ink; g.lineWidth = opt.brow ?? 0.011; g.beginPath(); g.moveTo(0.02, 0.19); g.quadraticCurveTo(0.055, 0.208, 0.09, 0.193); g.stroke();
  // nostril, ear
  g.lineWidth = 0.005; g.beginPath(); g.moveTo(0.118, 0.103); g.quadraticCurveTo(0.108, 0.108, 0.106, 0.118); g.stroke();
  g.beginPath(); g.arc(-0.034, 0.128, 0.022, 0.6, 5.2); g.stroke();
  // cheek
  g.fillStyle = rgba(PAL.red, 0.75); g.beginPath(); g.arc(0.046, 0.092, 0.017, 0, TAU); g.fill();
  // mouth
  const m = clamp(p.mouth);
  if (m > 0.06) {
    g.fillStyle = PAL.redDeep; g.beginPath(); g.ellipse(0.096, 0.064, 0.016, 0.004 + 0.02 * m, -0.25, 0, TAU); g.fill();
    g.strokeStyle = PAL.ink; g.lineWidth = 0.004; g.stroke();
  } else {
    g.strokeStyle = opt.lips || PAL.ink; g.lineWidth = opt.lips ? 0.009 : 0.006; g.beginPath(); g.moveTo(0.074, 0.062); g.quadraticCurveTo(0.09, 0.06, 0.104, 0.067); g.stroke();
  }
  g.restore();
}

const HEADS = {
  jack(S, p, lag) {
    // hair: a gold page-boy bob with a curl at the nape (behind the face)
    const hair = path(["M", -0.01, 0.262, "C", -0.125, 0.285, -0.168, 0.165, -0.148, 0.06, "C", -0.14, 0.012, -0.108, -0.018, -0.078, 0.004,
      "C", -0.058, 0.02, -0.066, 0.052, -0.09, 0.05, "L", -0.05, 0.13, "L", 0.0, 0.2, "Z"]);
    piece(S, hair, (g) => {
      g.fillStyle = PAL.gold; g.fillRect(-0.3, -0.1, 0.5, 0.5);
      g.strokeStyle = PAL.goldDeep; g.lineWidth = 0.006; g.beginPath();
      for (let i = 0; i < 4; i++) { g.moveTo(-0.03 - i * 0.022, 0.25 - i * 0.012); g.quadraticCurveTo(-0.1 - i * 0.014, 0.16, -0.085 - i * 0.012, 0.03 + i * 0.006); }
      g.stroke();
    });
    piece(S, path(FACE), (g) => { g.fillStyle = S.stock; g.fillRect(-0.3, -0.1, 0.6, 0.5); faceFeatures(g, p); }, { crackBox: [-0.1, 0.0, 0.12, 0.24] });
    // feather (lags behind the head's motion)
    frame(S.g, -0.055, 0.262, lag * DEG, (g) => {
      const f = path(["M", 0.0, 0.0, "C", -0.03, 0.12, -0.16, 0.2, -0.3, 0.16, "C", -0.2, 0.13, -0.09, 0.085, -0.035, -0.012, "Z"]);
      piece(S, f, (g) => {
        g.fillStyle = PAL.white; g.fillRect(-0.4, -0.1, 0.5, 0.4);
        g.strokeStyle = PAL.blue; g.lineWidth = 0.007; g.beginPath(); g.moveTo(-0.01, 0.0); g.quadraticCurveTo(-0.09, 0.12, -0.27, 0.156); g.stroke();
        g.lineWidth = 0.004; g.beginPath();
        for (let i = 1; i < 8; i++) { const u = i / 8, x = -0.01 - u * 0.24, y = 0.02 + u * 0.135 - (u * u) * 0.0; g.moveTo(x, y); g.lineTo(x - 0.012, y + 0.045 * (1 - u)); g.moveTo(x, y); g.lineTo(x + 0.03, y - 0.03 * (1 - u * 0.5)); }
        g.stroke();
      }, { margin: S.margin * 0.7 });
    });
    // cap: a soft red beret with a gold band
    const cap = path(["M", -0.132, 0.178, "C", -0.165, 0.275, -0.05, 0.345, 0.06, 0.305, "C", 0.118, 0.284, 0.135, 0.245, 0.108, 0.224, "L", -0.118, 0.158, "Z"]);
    piece(S, cap, (g) => {
      g.fillStyle = PAL.red; g.fillRect(-0.3, 0.1, 0.6, 0.3);
      g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.ellipse(-0.06, 0.24, 0.1, 0.035, 0.28, 0, TAU); g.fill();
      g.strokeStyle = PAL.gold; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-0.14, 0.166); g.lineTo(0.12, 0.242); g.stroke();
    });
  },
  king(S, p, lag) {
    const hair = path(["M", -0.01, 0.262, "C", -0.125, 0.285, -0.172, 0.165, -0.155, 0.04, "C", -0.15, -0.03, -0.11, -0.06, -0.075, -0.035,
      "C", -0.05, -0.012, -0.066, 0.03, -0.09, 0.03, "L", -0.05, 0.13, "L", 0.0, 0.2, "Z"]);
    piece(S, hair, (g) => {
      g.fillStyle = PAL.ivoryDark; g.fillRect(-0.3, -0.1, 0.5, 0.5);
      g.strokeStyle = PAL.ink; g.lineWidth = 0.0045; g.beginPath();
      for (let i = 0; i < 4; i++) { g.moveTo(-0.03 - i * 0.022, 0.25 - i * 0.012); g.quadraticCurveTo(-0.1 - i * 0.014, 0.16, -0.09 - i * 0.012, 0.0 + i * 0.006); }
      g.stroke();
    });
    piece(S, path(FACE), (g) => { g.fillStyle = S.stock; g.fillRect(-0.3, -0.1, 0.6, 0.5); faceFeatures(g, p, { brow: 0.014 }); }, { crackBox: [-0.1, 0.0, 0.12, 0.24] });
    // beard and moustache
    const beard = path(["M", -0.052, 0.12, "C", -0.085, 0.03, -0.045, -0.115, 0.05, -0.12, "C", 0.1, -0.118, 0.128, -0.05, 0.112, 0.048, "L", 0.094, 0.06,
      "C", 0.07, 0.03, 0.03, 0.045, 0.01, 0.075, "C", -0.01, 0.1, -0.03, 0.12, -0.052, 0.12, "Z"]);
    piece(S, beard, (g) => {
      g.fillStyle = PAL.ivoryDark; g.fillRect(-0.2, -0.2, 0.4, 0.4);
      g.strokeStyle = PAL.ink; g.lineWidth = 0.0045; g.beginPath();
      for (let i = 0; i < 6; i++) { const x = -0.04 + i * 0.028; g.moveTo(x, 0.06 - Math.abs(i - 2.5) * 0.004); g.quadraticCurveTo(x + 0.012, -0.03, x + 0.004 + (i - 2.5) * 0.004, -0.1); }
      g.stroke();
    });
    const tash = path(["M", 0.118, 0.092, "C", 0.09, 0.07, 0.05, 0.062, 0.02, 0.085, "C", 0.05, 0.098, 0.085, 0.104, 0.118, 0.092, "Z"]);
    piece(S, tash, (g) => { g.fillStyle = PAL.ivoryDark; g.fillRect(-0.2, -0.2, 0.4, 0.4); }, { margin: S.margin * 0.6 });
    // crown
    frame(S.g, -0.012, 0.2, 0.3, (g) => {
      const c = path(["M", -0.125, -0.012, "L", -0.145, 0.105, "L", -0.085, 0.052, "L", -0.05, 0.135, "L", 0.0, 0.058, "L", 0.05, 0.135, "L", 0.085, 0.052, "L", 0.145, 0.105, "L", 0.125, -0.012, "Z"]);
      piece(S, c, (g) => {
        g.fillStyle = PAL.gold; g.fillRect(-0.2, -0.1, 0.4, 0.3);
        g.fillStyle = PAL.red; for (const x of [-0.075, 0, 0.075]) { g.beginPath(); g.arc(x, 0.012, 0.013, 0, TAU); g.fill(); }
        g.fillStyle = PAL.goldDeep; g.fillRect(-0.2, -0.02, 0.4, 0.012); g.fillRect(-0.2, 0.03, 0.4, 0.006);
      });
      for (const [x, y] of [[-0.145, 0.105], [-0.05, 0.135], [0.05, 0.135], [0.145, 0.105]]) piece(S, capsule(x, y, 0.013, x, y, 0.013), (g) => { g.fillStyle = PAL.gold; g.fillRect(-0.3, -0.1, 0.6, 0.4); }, { margin: S.margin * 0.5 });
    });
  },
  queen(S, p, lag) {
    // long hair down the back
    const hair = path(["M", 0.0, 0.265, "C", -0.13, 0.29, -0.175, 0.17, -0.165, 0.03, "C", -0.16, -0.06, -0.2, -0.13, -0.165, -0.2, "C", -0.12, -0.17, -0.07, -0.13, -0.06, -0.05,
      "L", -0.05, 0.13, "L", 0.0, 0.2, "Z"]);
    piece(S, hair, (g) => {
      g.fillStyle = PAL.gold; g.fillRect(-0.3, -0.3, 0.5, 0.7);
      g.strokeStyle = PAL.goldDeep; g.lineWidth = 0.006; g.beginPath();
      for (let i = 0; i < 4; i++) { g.moveTo(-0.03 - i * 0.02, 0.25 - i * 0.012); g.bezierCurveTo(-0.11 - i * 0.012, 0.16, -0.08 - i * 0.02, 0.0, -0.11 - i * 0.014, -0.17); }
      g.stroke();
    });
    piece(S, path(FACE), (g) => { g.fillStyle = S.stock; g.fillRect(-0.3, -0.1, 0.6, 0.5); faceFeatures(g, p, { lashes: true, lips: PAL.red, brow: 0.007 }); }, { crackBox: [-0.1, 0.0, 0.12, 0.24] });
    frame(S.g, -0.012, 0.205, 0.3, (g) => {
      const c = path(["M", -0.118, -0.012, "L", -0.128, 0.06, "L", -0.08, 0.035, "L", -0.045, 0.1, "L", 0.0, 0.04, "L", 0.045, 0.1, "L", 0.08, 0.035, "L", 0.128, 0.06, "L", 0.118, -0.012, "Z"]);
      piece(S, c, (g) => {
        g.fillStyle = PAL.gold; g.fillRect(-0.2, -0.1, 0.4, 0.3);
        g.fillStyle = PAL.blue; for (const x of [-0.07, 0, 0.07]) { g.beginPath(); g.arc(x, 0.008, 0.011, 0, TAU); g.fill(); }
      });
      for (const [x, y] of [[-0.045, 0.1], [0.045, 0.1]]) piece(S, capsule(x, y, 0.012, x, y, 0.012), (g) => { g.fillStyle = PAL.white; g.fillRect(-0.3, -0.1, 0.6, 0.4); }, { margin: S.margin * 0.5 });
    });
  },
};

// ---- the whole figure ---------------------------------------------------------------------------------
/**
 * Draw a puppet in a 2D context whose units are puppet-local units with y UP and the origin on the floor under
 * the figure (use inside Layer.draw after translating to the floor point).
 *   pose:  a pose (see rig.js); missing fields are filled from REST
 *   opts:  { skin: "jack"|"king"|"queen", ppu (canvas pixels per unit, for shadows), featherLag (deg),
 *            cracks 0..1, gild 0..1 (cracks filled with gold), shadow 0..1, bust: true (only waist-up),
 *            armsFront: { L: bool, R: bool } (draw the whole arm in front of the torso; default forearm+hand only) }
 * Returns the solved joints (rig.solve) so callers can attach strings and props.
 */
export function drawPuppet(g, pose, opts = {}) {
  const p = fullPose(pose), J = solve(p), skin = SKINS[opts.skin || "jack"];
  const S = makeStyle(g, opts.ppu || 400, opts);
  g.save();
  // whole-figure transform: tilt about the floor point, card-flip turn, stretch
  g.rotate(p.tilt * DEG);
  const c = Math.cos(p.turn * DEG);
  g.scale((Math.abs(c) < 0.02 ? 0.02 : c) / Math.sqrt(p.stretch), p.stretch);
  const back = c < 0;      // seen from behind: the shader shows the card back inside the silhouette

  const legs = () => {
    for (const s of ["L", "R"]) {
      const sg = s === "L" ? -1 : 1, col = skin["leg" + s];
      frame(g, J["hip" + s][0], J["hip" + s][1], J["th" + s], () => limb(S, DIM.thigh, 0.088, 0.064, col, (g) => {
        g.fillStyle = PAL.gold; g.fillRect(0, -0.012, DIM.thigh, 0.024);
      }));
      frame(g, J["kn" + s][0], J["kn" + s][1], J["shn" + s], () => limb(S, DIM.shin, 0.064, 0.046, col, (g) => {
        g.fillStyle = PAL.gold; g.fillRect(0, -0.012, DIM.shin, 0.024);
        g.fillRect(DIM.shin - 0.1, -0.1, 0.022, 0.2);
      }));
      brad(S, J["kn" + s][0], J["kn" + s][1], 0.02);
      g.save();
      g.translate(J["an" + s][0], J["an" + s][1]); g.scale(sg, 1); g.rotate(-J["footRot" + s]);
      shoe(S, sg);
      g.restore();
    }
  };
  const upperArm = (s) => frame(g, J["sh" + s][0], J["sh" + s][1], J["up" + s], () => limb(S, DIM.upper, 0.082, 0.056, skin["arm" + s], (g) => {
    stripes(g, 0.0, -0.1, DIM.upper, 0.1, 0.05, PAL.gold, 0.012, true);
  }));
  const foreArm = (s) => {
    frame(g, J["el" + s][0], J["el" + s][1], J["fo" + s], () => limb(S, DIM.fore, 0.056, 0.044, skin["arm" + s], null));
    brad(S, J["el" + s][0], J["el" + s][1], 0.018);
    frame(g, J["wr" + s][0], J["wr" + s][1], J["ha" + s], () => hand(S, p["h" + s], s === "L" ? -1 : 1));
  };
  const front = opts.armsFront || {};

  if (!opts.bust) legs();
  for (const s of ["L", "R"]) if (!front[s]) upperArm(s);

  // skirt / robe (pelvis frame: origin at the hip centre)
  if (!opts.bust) frame(g, J.hip[0], J.hip[1], J.pelvisA, () => {
    const len = skin.skirtLen, top = DIM.waist + 0.01, wTop = 0.135, wBot = 0.15 + len * 0.42;
    let shape;
    if (len < 0.5) {
      // short tunic with a dagged (pointed) hem
      const pts = [[-wTop, top], [wTop, top]];
      const n = 5;
      for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(wBot, -wBot, u); pts.push([x, -len + 0.085]); if (i < n) pts.push([x - wBot / n, -len]); }
      shape = roundPoly(pts, 0.012);
    } else shape = roundPoly([[-wTop, top], [wTop, top], [wBot, -len], [-wBot, -len]], 0.03);
    piece(S, shape, (g) => {
      g.fillStyle = skin.skirtL; g.fillRect(-1, -1.2, 1, 1.5);
      g.fillStyle = skin.skirtR; g.fillRect(0, -1.2, 1, 1.5);
      if (len < 0.5) {
        diamonds(g, 0, -len, wBot, top, 0.075, PAL.gold, 0.009);
        stripes(g, -wBot, -len, 0, top, 0.05, PAL.gold, 0.009, true);
      } else {
        g.fillStyle = PAL.gold; g.fillRect(-1, -len, 2, 0.06);
        g.fillStyle = PAL.ivory; g.fillRect(-0.045, -len, 0.09, len + top);
        g.fillStyle = PAL.ink; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse((i % 2 ? 0.014 : -0.014), -len + 0.1 + i * 0.1, 0.007, 0.014, 0, 0, TAU); g.fill(); }
        stripes(g, -wBot, -len + 0.06, wBot, top, 0.11, rgba(PAL.gold, 1), 0.008, true);
      }
      g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(-1, top - 0.05, 2, 0.06);
    }, { crackBox: [-wBot, -len, wBot, top] });
  });

  // neck
  frame(g, J.chest[0], J.chest[1], J.chestA, () => {
    piece(S, roundPoly([[-0.045, -0.03], [0.045, -0.03], [0.04, DIM.neck + 0.03], [-0.04, DIM.neck + 0.03]], 0.01), (g) => {
      g.fillStyle = PAL.ivoryDark; g.fillRect(-0.1, -0.1, 0.2, 0.3);
    });
  });

  // torso (chest frame: origin at the waist joint)
  frame(g, J.waist[0], J.waist[1], J.chestA, () => {
    const H = DIM.chest, sw = DIM.shW + 0.055;
    const shape = path(["M", -0.125, -0.045, "L", 0.125, -0.045, "L", 0.135, 0.02, "C", 0.15, 0.2, sw + 0.01, 0.26, sw, H - 0.045, "Q", sw, H + 0.02, sw - 0.07, H + 0.03,
      "L", 0.07, H + 0.045, "L", -0.07, H + 0.045, "L", -sw + 0.07, H + 0.03, "Q", -sw, H + 0.02, -sw, H - 0.045, "C", -sw - 0.01, 0.26, -0.15, 0.2, -0.135, 0.02, "Z"]);
    piece(S, shape, (g) => {
      g.fillStyle = skin.torsoL; g.fillRect(-0.5, -0.1, 0.5, 0.7);
      g.fillStyle = skin.torsoR; g.fillRect(0, -0.1, 0.5, 0.7);
      diamonds(g, -0.4, -0.05, 0, H + 0.06, 0.085, PAL.gold, 0.009);
      stripes(g, 0.045, -0.05, 0.4, H + 0.06, 0.05, PAL.gold, 0.009, true);
      g.fillStyle = PAL.gold; g.fillRect(-0.014, -0.1, 0.028, 0.7);                         // centre seam
      g.fillStyle = PAL.gold; g.fillRect(-0.5, -0.02, 1, 0.055);                             // belt
      g.fillStyle = PAL.ink; g.fillRect(-0.5, -0.026, 1, 0.006); g.fillRect(-0.5, 0.035, 1, 0.006);
      g.fillStyle = PAL.ivory; g.fillRect(-0.038, -0.03, 0.076, 0.075); g.fillStyle = PAL.ink; g.fillRect(-0.02, -0.012, 0.04, 0.04);   // buckle
      g.fillStyle = PAL.white; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0.12 + i * 0.085, 0.013, 0, TAU); g.fill(); }      // buttons
      g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(-0.5, 0.04, 1, 0.05);
    }, { crackBox: [-sw, 0, sw, H] });
    // shoulder pads
    for (const sg of [-1, 1]) {
      const pad = path(["M", sg * (DIM.shW - 0.095), H - 0.02, "Q", sg * (DIM.shW - 0.08), H + 0.062, sg * (DIM.shW + 0.01), H + 0.05, "Q", sg * (DIM.shW + 0.105), H + 0.03, sg * (DIM.shW + 0.09), H - 0.075, "Z"]);
      piece(S, pad, (g) => {
        g.fillStyle = PAL.gold; g.fillRect(-0.5, 0, 1, 0.7);
        g.strokeStyle = PAL.goldDeep; g.lineWidth = 0.006; g.beginPath();
        for (let i = 0; i < 4; i++) { g.moveTo(sg * (DIM.shW - 0.06 + i * 0.04), H + 0.06); g.lineTo(sg * (DIM.shW - 0.02 + i * 0.04), H - 0.08); }
        g.stroke();
      }, { margin: S.margin * 0.8 });
    }
    // collar
    if (skin.collar === "ruff") {
      const n = 7, pts = [];
      for (let i = 0; i <= n * 2; i++) { const u = i / (n * 2), x = lerp(-0.125, 0.125, u), y = H + 0.03 + (i % 2 ? -0.035 : 0.022) - Math.abs(u - 0.5) * 0.02; pts.push([x, y]); }
      pts.push([0.105, H + 0.075], [-0.105, H + 0.075]);
      piece(S, roundPoly(pts, 0.012), (g) => { g.fillStyle = PAL.white; g.fillRect(-0.3, 0.2, 0.6, 0.5); g.strokeStyle = PAL.ivoryDark; g.lineWidth = 0.005; g.beginPath(); for (let i = 1; i < n * 2; i += 2) { const x = lerp(-0.125, 0.125, i / (n * 2)); g.moveTo(x, H + 0.0); g.lineTo(x * 0.8, H + 0.07); } g.stroke(); }, { margin: S.margin * 0.8 });
    } else if (skin.collar === "ermine") {
      const shape = roundPoly([[-0.2, H + 0.05], [0.2, H + 0.05], [0.12, H - 0.085], [0, H - 0.13], [-0.12, H - 0.085]], 0.03);
      piece(S, shape, (g) => { g.fillStyle = PAL.white; g.fillRect(-0.3, 0.2, 0.6, 0.5); g.fillStyle = PAL.ink; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(-0.14 + (i % 5) * 0.07 + (i > 4 ? 0.035 : 0), H + (i > 4 ? -0.05 : 0.01), 0.007, 0.015, 0, 0, TAU); g.fill(); } });
    } else {
      for (let i = 0; i < 7; i++) { const u = i / 6, x = lerp(-0.11, 0.11, u), y = H + 0.035 - Math.sin(u * Math.PI) * 0.06; piece(S, capsule(x, y, 0.017, x, y, 0.017), (g) => { g.fillStyle = PAL.white; g.fillRect(-0.3, 0.2, 0.6, 0.5); }, { margin: S.margin * 0.5 }); }
    }
  });

  // head (flips like paper when `face` passes through 0)
  g.save();
  g.translate(J.neck[0], J.neck[1]); g.rotate(J.headA);
  const f = p.face;
  g.scale(Math.abs(f) < 0.05 ? 0.05 * (f < 0 ? -1 : 1) : f, 1);
  HEADS[skin.head](S, p, opts.featherLag || 0);
  g.restore();

  for (const s of ["L", "R"]) { if (front[s]) upperArm(s); brad(S, J["sh" + s][0], J["sh" + s][1], 0.02); }
  foreArm("L"); foreArm("R");
  g.restore();
  J.pose = p; J.back = back;
  return J;
}

// ---- Puppet: a figure standing in the 3D world, with its twin ---------------------------------------------
const LAYER = { w: 3.6, h: 3.6, cy: 1.35 };   // the sheet the figure is drawn on: local x -1.8..1.8, y -0.45..3.15

/**
 * A puppet in the world. this.group is its floor point: move/rotate it as you like (keep y >= 0).
 *   const jack = kit.use(kit.jack, root);
 *   jack.set(pose, { twinPose, cracks, gild, selfCracks, selfGild, featherLag, twinFeatherLag, armsFront, fit });   // every update()
 * The WARM drawing is shown wherever the warm world is drawn; the TWIN drawing (own pose, cracks) wherever the
 * twin is drawn: the mirror-floor reflection normally, the upright figure while stage.twin = 1.
 *   twinPose              pose of the twin (default: the same pose). Use the pose from story.twinLag(t) seconds ago.
 *   cracks, gild          0..1 cracks on the twin, and how far they are filled with gold    (story.cracks / story.gild)
 *   selfCracks, selfGild  the same on the warm figure (from the pivot on the Jack wears the gold seams himself)
 *   fit                   true (default): the canvases are re-fitted to what the camera sees, so close-ups stay sharp
 * The figure must stay inside its sheet: x within +-1.8 and y within -0.45..3.15 of the floor point. Travel further
 * by moving jack.group; jump by raising jack.group.position.y.
 * After set(): this.joints (rig.solve of the warm pose) and this.world("tipL") -> THREE.Vector3 (world space) for
 * strings and props. Joint names: hip waist chest neck crown shL shR elL elR wrL wrR tipL tipR hipL hipR knL knR anL anR toeL toeR.
 * clone() gives another figure showing the SAME drawing somewhere else (see the method).
 */
export class Puppet {
  constructor(stage, { skin = "jack", back = null, px = 2048, twin = true } = {}) {
    this.stage = stage; this.skin = skin;
    const mk = () => new Layer(stage, { w: LAYER.w, h: LAYER.h, pxW: px, pxH: px, lit: 0.25, mapBack: back, backMode: back ? 2 : 0 });
    this.warm = mk(); this.warm.show(twin ? "warm" : "both");
    this.twin = twin ? mk() : null; if (this.twin) this.twin.show("twin");
    this.group = new THREE.Group();
    for (const L of [this.warm, this.twin]) if (L) { L.group.position.y = LAYER.cy; this.group.add(L.group); }
    this.joints = null; this.pose = null; this.clones = [];
  }
  /** Set the figure for this subframe. (The canvases are drawn after your update() has finished, when the camera
   *  is final, so the order of jack.set() and stage.cam does not matter. Joints are available immediately.) */
  set(pose, opts = {}) {
    this.pose = fullPose(pose);
    this.joints = solve(this.pose);
    this._opts = opts;
    if (!this._flush) this._flush = () => this._draw();
    this.stage.preRender.add(this._flush);
    return this.joints;
  }
  _draw() {
    const { twinPose = null, cracks = 0, gild = 0, selfCracks = 0, selfGild = 0, featherLag = 0, twinFeatherLag = null, armsFront = null, shadow = 0.55, fit = true } = this._opts;
    const st = this.stage, twinUp = st.twin > 0.5;
    const draw = (L, p, o) => L.draw((g) => { g.translate(0, -LAYER.cy); drawPuppet(g, p, { skin: this.skin, ppu: L.ppu, armsFront, shadow, ...o }); });
    // a clone counts only if it is really drawn: itself and every ancestor visible, up to a live scene
    const live = (o) => { let top = o; for (let q = o; q; q = q.parent) { if (!q.visible) return false; top = q; } return top.isScene === true; };
    const cloned = this.clones.some(live);
    // the warm figure is upright unless the worlds are swapped; fit each canvas to what the camera sees of it
    if (fit && !cloned) this.warm.fitToCamera(st.mirror.enabled && twinUp); else this.warm.fitAll();
    draw(this.warm, this.pose, { featherLag, cracks: selfCracks, gild: selfGild, seed: 5 });
    if (this.twin) {
      if (fit && !cloned) this.twin.fitToCamera(st.mirror.enabled && !twinUp); else this.twin.fitAll();
      draw(this.twin, twinPose ? fullPose(twinPose) : this.pose, { featherLag: twinFeatherLag ?? featherLag, cracks, gild, seed: 5 });
    }
  }
  /** Back to the neutral state (main.js calls this before every scene update): floor point at the origin, no
   *  rotation, scale 1, visible, both sheets at full opacity / gain 1 / no tint, each shown in its own world. */
  reset() {
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.set(1, 1, 1); this.group.visible = true;
    for (const L of [this.warm, this.twin]) if (L) {
      const u = L.material.uniforms;
      u.uOpacity.value = 1; u.uGain.value = 1; u.uTint.value.set(1, 1, 1); u.uTwinAmount.value = 1; u.uFoil.value = 1; u.uLit.value = 0.25; u.uMirrorDim.value = 1;
      L.group.position.set(0, LAYER.cy, 0); L.group.rotation.set(0, 0, 0); L.group.scale.set(1, 1, 1); L.group.visible = true; L.mesh.visible = true;
    }
    this.warm.show(this.twin ? "warm" : "both"); if (this.twin) this.twin.show("twin");
  }
  /** World position of a joint of the warm figure (name as in rig.solve: "tipL", "wrR", "crown", "anL", ...). */
  world(name, target = new THREE.Vector3()) {
    const pt = figurePoint(this.pose, this.joints[name]);
    return this.group.localToWorld(target.set(pt[0], pt[1], 0));
  }
  /**
   * Another figure that shows this puppet's drawing (same pose, same twin) at another place: a THREE.Group whose
   * origin is its floor point. Add it to your root, position it, set clone.visible, and mirror it left-right with
   * clone.scale.x = -1. It costs nothing to draw: use it for rows, wedges and halls of mirrors.
   * While a clone is visible the canvases cover the whole figure (no camera fitting), so keep clone shots medium or wide.
   */
  clone() {
    const g = new THREE.Group();
    for (const L of [this.warm, this.twin]) if (L) {
      const m = new THREE.Mesh(L.mesh.geometry, L.material);
      m.layers.mask = L.mesh.layers.mask;
      m.onBeforeRender = L.mesh.onBeforeRender;
      m.scale.set(LAYER.w, LAYER.h, 1); m.position.set(0, LAYER.cy, 0);
      g.add(m);
    }
    this.clones.push(g);
    return g;
  }
}
