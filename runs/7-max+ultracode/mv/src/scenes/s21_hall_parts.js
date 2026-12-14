// Painters for S21 (hall of mirrors and the end): the landscape card back, the title, the eye on the wall,
// the ten-foot ruler, the mirror panes, the contact spark and the fine floor ripples.
import * as THREE from "three";
import { PAL, Layer } from "../core/paper.js";
import { drawSuit, paintStock } from "../core/cards.js";
import { TAU, clamp, rgba } from "../core/util.js";

/**
 * The card back as a 16:9 sheet (pixel coordinates, y down): ivory margin, ink ground, gold foil lattice, the
 * mirror line across the middle, the eye in its sunburst, and two clean plaques that will take the title.
 */
export function paintBackWide(g, W, H) {
  const cx = W / 2, cy = H / 2;
  g.fillStyle = PAL.ivory; g.fillRect(0, 0, W, H);
  const m = H * 0.03;
  g.fillStyle = PAL.ink; g.fillRect(m, m, W - 2 * m, H - 2 * m);
  g.save(); g.beginPath(); g.rect(m, m, W - 2 * m, H - 2 * m); g.clip();
  // lattice: diamonds with their nodes on the mirror line, symmetric about the centre
  g.strokeStyle = PAL.gold; g.lineWidth = H * 0.0036; g.beginPath();
  const step = H * 0.074, k = 0.62;
  for (let n = -40; n <= 40; n++) {
    const xm = cx + n * step;                                     // where the line crosses the mirror line
    g.moveTo(xm - H * k / 2, 0); g.lineTo(xm + H * k / 2, H);
    g.moveTo(xm + H * k / 2, 0); g.lineTo(xm - H * k / 2, H);
  }
  g.stroke();
  // the mirror line
  g.fillStyle = PAL.ink; g.fillRect(0, cy - H * 0.018, W, H * 0.036);
  g.fillStyle = PAL.gold; g.fillRect(0, cy - H * 0.0042, W, H * 0.0084);
  g.fillRect(0, cy - H * 0.0165, W, H * 0.002); g.fillRect(0, cy + H * 0.0145, W, H * 0.002);
  // little diamonds riding the line
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = cx + s * (H * 0.42 + i * H * 0.19), r = H * (0.017 - i * 0.003);
    g.fillStyle = PAL.ink; g.beginPath(); g.moveTo(x - r * 1.9, cy); g.lineTo(x, cy - r * 1.9); g.lineTo(x + r * 1.9, cy); g.lineTo(x, cy + r * 1.9); g.closePath(); g.fill();
    g.fillStyle = PAL.gold; g.beginPath(); g.moveTo(x - r, cy); g.lineTo(x, cy - r); g.lineTo(x + r, cy); g.lineTo(x, cy + r); g.closePath(); g.fill();
  }
  // title plaques (clean ink tablets with stepped deco ends), above and below the eye
  const pw = W * 0.5, ph = H * 0.158, py = H * 0.335, c = H * 0.028;
  for (const s of [-1, 1]) {
    const y0 = cy + s * py - ph / 2, y1 = y0 + ph, x0 = cx - pw / 2, x1 = cx + pw / 2;
    const tab = (o) => { g.beginPath(); g.moveTo(x0 - o + c, y0 - o); g.lineTo(x1 + o - c, y0 - o); g.lineTo(x1 + o - c, y0 - o + c); g.lineTo(x1 + o, y0 - o + c);
      g.lineTo(x1 + o, y1 + o - c); g.lineTo(x1 + o - c, y1 + o - c); g.lineTo(x1 + o - c, y1 + o); g.lineTo(x0 - o + c, y1 + o); g.lineTo(x0 - o + c, y1 + o - c);
      g.lineTo(x0 - o, y1 + o - c); g.lineTo(x0 - o, y0 - o + c); g.lineTo(x0 - o + c, y0 - o + c); g.closePath(); };
    tab(H * 0.014); g.fillStyle = PAL.ink; g.fill();
    g.lineJoin = "miter"; g.strokeStyle = PAL.gold; g.lineWidth = H * 0.0062; tab(0); g.stroke();
    g.lineWidth = H * 0.0022; tab(-H * 0.012); g.stroke();
  }
  // centre medallion: ink disc, gold ring, sunburst, eye
  const R = H * 0.212;
  g.fillStyle = PAL.ink; g.beginPath(); g.arc(cx, cy, R + H * 0.02, 0, TAU); g.fill();
  g.strokeStyle = PAL.gold; g.lineWidth = H * 0.0034; g.beginPath();
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU + TAU / 96, r0 = R * 0.6, r1 = R * (i % 2 ? 0.83 : 0.95); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); }
  g.stroke();
  g.lineWidth = H * 0.0075; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.lineWidth = H * 0.0022; g.beginPath(); g.arc(cx, cy, R + H * 0.012, 0, TAU); g.stroke();
  g.beginPath(); g.arc(cx, cy, R * 0.56, 0, TAU); g.stroke();
  drawSuit(g, "eye", cx, cy, R * 0.97);
  // corner fans
  g.strokeStyle = PAL.gold; g.lineWidth = H * 0.003;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const ox = sx < 0 ? m + H * 0.034 : W - m - H * 0.034, oy = sy < 0 ? m + H * 0.034 : H - m - H * 0.034;
    g.fillStyle = PAL.ink; g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, H * 0.135, sx < 0 ? (sy < 0 ? 0 : -TAU / 4) : (sy < 0 ? TAU / 4 : TAU / 2), sx < 0 ? (sy < 0 ? TAU / 4 : 0) : (sy < 0 ? TAU / 2 : TAU * 0.75)); g.closePath(); g.fill();
    g.beginPath();
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * (TAU / 4), dx = Math.cos(a) * -sx, dy = Math.sin(a) * -sy; g.moveTo(ox + dx * H * 0.03, oy + dy * H * 0.03); g.lineTo(ox + dx * H * (i % 2 ? 0.095 : 0.12), oy + dy * H * (i % 2 ? 0.095 : 0.12)); }
    g.stroke();
    g.beginPath(); g.arc(ox, oy, H * 0.135, sx < 0 ? (sy < 0 ? 0 : -TAU / 4) : (sy < 0 ? TAU / 4 : TAU / 2), sx < 0 ? (sy < 0 ? TAU / 4 : 0) : (sy < 0 ? TAU / 2 : TAU * 0.75)); g.stroke();
  }
  g.restore();
  // foil border
  g.lineJoin = "miter";
  g.strokeStyle = PAL.gold; g.lineWidth = H * 0.008; g.strokeRect(m + H * 0.017, m + H * 0.017, W - 2 * m - H * 0.034, H - 2 * m - H * 0.034);
  g.lineWidth = H * 0.0022; g.strokeRect(m + H * 0.031, m + H * 0.031, W - 2 * m - H * 0.062, H - 2 * m - H * 0.062);
}
/** Where the title sits on the 16 x 9 sheet (units, y up from the centre), to match the plaques above. */
export const TITLE_Y = 9 * 0.335, TITLE_SIZE = 1.1;

/** The title on a 16 x 9 Layer: MIRROR in ivory above the eye; below it the same word flipped top-to-bottom, silver. */
export function paintTitle(L) {
  L.draw((g) => {
    const size = TITLE_SIZE, sp = size * 0.52, cap = 0.72 * size;
    const word = (flip, color) => {
      g.save();
      g.translate(sp / 2, flip ? -(TITLE_Y - cap / 2) : TITLE_Y - cap / 2);
      if (!flip) g.scale(1, -1);                                   // the layer's y is up: un-flip for upright text
      g.font = `900 ${size}px "LatoBlk"`; g.textAlign = "center"; g.textBaseline = "alphabetic";
      g.letterSpacing = `${sp}px`; g.fillStyle = color;
      g.fillText("MIRROR", 0, 0);
      g.restore();
    };
    word(false, PAL.ivory);
    word(true, PAL.silver);
  });
}

/** The eye on the wall. open 0..1 (may overshoot). Layer 8.6 x 5.4, eye centred. */
export const EYE_SZ = 5.4;
export function paintWallEye(L, open) {
  L.draw((g) => {
    const o = clamp(open, 0, 1.25);
    if (o <= 0.001) return;
    const sz = EYE_SZ, sy = 0.08 + 0.92 * o;
    // short rays round the eye (the card back's sunburst)
    g.strokeStyle = PAL.gold; g.lineCap = "butt";
    const n = 30;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + TAU / (2 * n), ca = Math.cos(a), sa = Math.sin(a);
      const ex = 0.62 * sz, ey = 0.37 * sz * (0.3 + 0.7 * Math.min(1, o));
      const r1 = (i % 2 ? 1.1 : 1.19);
      g.lineWidth = i % 2 ? 0.028 : 0.045;
      g.beginPath(); g.moveTo(ca * ex, sa * ey); g.lineTo(ca * ex * r1, sa * ey * r1); g.stroke();
    }
    // the lens
    g.save(); g.scale(sz, sz * sy);
    const p = new Path2D(); p.moveTo(-0.56, 0); p.quadraticCurveTo(0, 0.5, 0.56, 0); p.quadraticCurveTo(0, -0.5, -0.56, 0); p.closePath();
    g.fillStyle = PAL.ivory; g.fill(p);
    g.save(); g.clip(p); g.scale(1, 1 / sy);
    g.fillStyle = PAL.ivoryDark; g.beginPath(); g.arc(0, 0, 0.245, 0, TAU); g.fill();
    g.fillStyle = PAL.gold; g.beginPath(); g.arc(0, 0, 0.215, 0, TAU); g.fill();
    g.strokeStyle = PAL.goldDeep; g.lineWidth = 0.007; g.beginPath();
    for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; g.moveTo(Math.cos(a) * 0.125, Math.sin(a) * 0.125); g.lineTo(Math.cos(a) * 0.205, Math.sin(a) * 0.205); }
    g.stroke();
    g.fillStyle = PAL.ink; g.beginPath(); g.arc(0, 0, 0.112, 0, TAU); g.fill();
    g.restore();
    g.restore();
    // outline in ink with a heavy upper lid, drawn unscaled so that the line keeps its weight
    const lid = (dir, lw) => { g.beginPath(); g.moveTo(-0.56 * sz, 0); g.quadraticCurveTo(0, dir * 0.5 * sz * sy, 0.56 * sz, 0); g.lineWidth = lw; g.stroke(); };
    g.strokeStyle = PAL.ink; g.lineJoin = "round"; g.lineCap = "round";
    lid(1, 0.15); lid(-1, 0.075);
    g.strokeStyle = PAL.gold; lid(1, 0.035);
  });
}

/** The gold ruler: a rod from the floor up to `top` units, ten ticks one "foot" apart with numerals on its left.
 *  Layer 2.6 x 10.4, origin (layer centre) at mid-height: the floor is at y = -5.2; the rod is at local x = +0.7. */
export const RULER_FOOT = 0.936, RULER_ROD_X = 0.7;
export function paintRuler(L, top) {
  L.draw((g) => {
    const y0 = -5.2, x = RULER_ROD_X;
    if (top <= 0.02) return;
    g.fillStyle = PAL.gold;
    g.fillRect(x - 0.05, y0, 0.1, top);
    g.fillRect(x - 0.16, y0, 0.32, 0.07);
    for (let i = 1; i <= 40; i++) {
      const h = (i / 4) * RULER_FOOT;
      if (h > top + 1e-6) break;
      const major = i % 4 === 0;
      g.fillRect(x - (major ? 0.62 : 0.26), y0 + h - (major ? 0.035 : 0.014), major ? 0.62 : 0.26, major ? 0.07 : 0.028);
      if (major) L.text(String(i / 4), x - 0.74, y0 + h - 0.02, 0.66, { color: PAL.ivory, align: "right", baseline: "middle" });
    }
    // the cap that rides the top
    g.beginPath(); g.moveTo(x - 0.16, y0 + top - 0.05); g.lineTo(x + 0.75, y0 + top - 0.05); g.lineTo(x + 0.75, y0 + top + 0.05); g.lineTo(x - 0.16, y0 + top + 0.05); g.closePath(); g.fill();
  });
}

/**
 * The face of the card, as a frame round the live picture (pixel coordinates, y down): ivory stock with the
 * corner indices of the Jack of Mirrors and a transparent picture window. WIN = the window in fractions of the sheet.
 */
export const FACE_WIN = { x: 0.105, y: 0.075 };
export function paintFace(g, W, H) {
  paintStock(g, W, H);
  const fx = W * FACE_WIN.x, fy = H * FACE_WIN.y, fw = W - 2 * fx, fh = H - 2 * fy, cy = H / 2;
  const index = () => {
    g.fillStyle = PAL.ink; g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = `900 ${Math.round(H * 0.135)}px "LatoBlk"`;
    g.fillText("J", fx * 0.5, fy + H * 0.125);
    drawSuit(g, "eye", fx * 0.5, fy + H * 0.192, H * 0.078);
  };
  index();
  g.save(); g.translate(W, H); g.rotate(Math.PI); index(); g.restore();
  g.clearRect(fx, fy, fw, fh);
  // the picture frame, and the ends of the mirror line
  g.lineJoin = "miter";
  g.strokeStyle = PAL.gold; g.lineWidth = H * 0.0105; g.strokeRect(fx, fy, fw, fh);
  g.strokeStyle = PAL.ink; g.lineWidth = H * 0.0024;
  g.strokeRect(fx - H * 0.0065, fy - H * 0.0065, fw + H * 0.013, fh + H * 0.013);
  g.strokeRect(fx + H * 0.0065, fy + H * 0.0065, fw - H * 0.013, fh - H * 0.013);
  for (const s of [0, 1]) {
    const x0 = s ? fx + fw - W * 0.05 : fx, w = W * 0.05;
    g.fillStyle = PAL.gold; g.fillRect(x0, cy - H * 0.0045, w, H * 0.009);
    g.fillStyle = PAL.ink; g.fillRect(x0, cy - H * 0.0065, w, H * 0.002); g.fillRect(x0, cy + H * 0.0045, w, H * 0.002);
  }
}

/** The contact spark: a soft core with a four-point flare (additive). Layer 2 x 2, centre = the contact point. */
export function paintSpark(L) {
  L.drawPx((g, W, H) => {
    const cx = W / 2, cy = H / 2;
    let gr = g.createRadialGradient(cx, cy, 0, cx, cy, W * 0.5);
    gr.addColorStop(0, "rgba(255,244,214,1)"); gr.addColorStop(0.06, "rgba(255,226,160,0.85)"); gr.addColorStop(0.22, "rgba(255,196,110,0.22)"); gr.addColorStop(1, "rgba(255,190,100,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    for (const [a, len, wd] of [[0, 0.5, 0.012], [Math.PI / 2, 0.3, 0.012], [Math.PI / 4, 0.14, 0.008], [-Math.PI / 4, 0.14, 0.008]]) {
      g.save(); g.translate(cx, cy); g.rotate(a);
      gr = g.createLinearGradient(-W * len, 0, W * len, 0);
      gr.addColorStop(0, "rgba(255,220,150,0)"); gr.addColorStop(0.5, "rgba(255,246,220,0.95)"); gr.addColorStop(1, "rgba(255,220,150,0)");
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(-W * len, 0); g.quadraticCurveTo(0, -W * wd * 2, W * len, 0); g.quadraticCurveTo(0, W * wd * 2, -W * len, 0); g.fill();
      g.restore();
    }
  });
}

/** Fine ripple rings on the mirror floor (additive, flat Layer): list = [[radius, alpha, width]]. */
export function paintRings(L, list) {
  L.draw((g) => {
    for (const [r, a, w] of list) {
      if (a <= 0.003 || r <= 0) continue;
      g.strokeStyle = `rgba(255,222,160,${a})`; g.lineWidth = w;
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    }
  });
}

// ---------------------------------------------------------------------------------------------------------
/**
 * THE MIRRORS of the hall: a standing pane per extra Jack. A dark sheet of glass in a gold deco frame (stepped
 * shoulders like the room's arch, the eye of the suit of Mirrors as its crest) on a plinth. Three sheets per pane,
 * all just behind its figure: the glass (it stays dark in both worlds), the frame (foil: gold when warm, ice when
 * cold) and a sheen on the glass (two glints). All panes share the three canvases.
 *   const P = makePanes(stage, 8);  root.add(P.group);  P.items[i] is a THREE.Group whose origin is the pane's foot.
 */
export const PANE = { w: 1.9, h: 3.1, sheetW: 2.4, sheetH: 3.56 };
function paneShape(g, inset = 0) {
  const x = PANE.w / 2 - inset, y0 = -PANE.sheetH / 2 + inset, y1 = -PANE.sheetH / 2 + PANE.h - inset, s = 0.17;
  g.beginPath();
  g.moveTo(-x, y0); g.lineTo(-x, y1 - 2 * s); g.lineTo(-x + s, y1 - 2 * s); g.lineTo(-x + s, y1 - s); g.lineTo(-x + 2 * s, y1 - s); g.lineTo(-x + 2 * s, y1);
  g.lineTo(x - 2 * s, y1); g.lineTo(x - 2 * s, y1 - s); g.lineTo(x - s, y1 - s); g.lineTo(x - s, y1 - 2 * s); g.lineTo(x, y1 - 2 * s); g.lineTo(x, y0);
  g.closePath();
}
export function makePanes(stage, count) {
  const o = { w: PANE.sheetW, h: PANE.sheetH, pxW: 512, pxH: 760, lit: 0 };
  const glass = new Layer(stage, { ...o, mode: "alpha", foil: 0, twin: 0 });
  const frame = new Layer(stage, { ...o, pxW: 768, pxH: 1140 });
  const sheen = new Layer(stage, { ...o, mode: "alpha", foil: 0 });
  const y0 = -PANE.sheetH / 2, y1 = y0 + PANE.h;
  glass.draw((g) => {
    paneShape(g, 0.02);
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, "rgba(6,8,18,0.62)"); gr.addColorStop(0.55, "rgba(10,15,38,0.74)"); gr.addColorStop(1, "rgba(17,27,64,0.82)");
    g.fillStyle = gr; g.fill();
  });
  frame.draw((g) => {
    g.lineJoin = "miter"; g.lineCap = "butt";
    // a die-cut strip of card with a foil face
    paneShape(g); g.strokeStyle = PAL.ivory; g.lineWidth = 0.092; g.stroke();
    paneShape(g); g.strokeStyle = PAL.gold; g.lineWidth = 0.06; g.stroke();
    paneShape(g, 0.105); g.strokeStyle = PAL.gold; g.lineWidth = 0.016; g.stroke();
    // plinth
    const pw = PANE.w + 0.34;
    g.fillStyle = PAL.ivory; g.fillRect(-pw / 2 - 0.016, y0, pw + 0.032, 0.118);
    g.fillStyle = PAL.gold; g.fillRect(-pw / 2, y0, pw, 0.1);
    g.fillStyle = PAL.goldDeep; g.fillRect(-pw / 2, y0 + 0.034, pw, 0.014);
    // crest: the eye, on a small ink tablet
    const cy = y1 + 0.03;
    g.fillStyle = PAL.ivory; g.beginPath(); g.ellipse(0, cy, 0.3, 0.2, 0, 0, TAU); g.fill();
    g.fillStyle = PAL.ink; g.beginPath(); g.ellipse(0, cy, 0.272, 0.172, 0, 0, TAU); g.fill();
    g.strokeStyle = PAL.gold; g.lineWidth = 0.018; g.beginPath(); g.ellipse(0, cy, 0.232, 0.135, 0, 0, TAU); g.stroke();
    drawSuit(g, "eye", 0, cy, 0.3);
  });
  sheen.draw((g) => {
    g.save(); paneShape(g, 0.06); g.clip();
    g.lineCap = "round";
    // a faint veil, and the glints that say "glass"
    const gr = g.createLinearGradient(-1, y1, 1, y0);
    gr.addColorStop(0, "rgba(255,250,240,0.1)"); gr.addColorStop(0.4, "rgba(255,250,240,0.0)"); gr.addColorStop(1, "rgba(255,250,240,0.05)");
    g.fillStyle = gr; g.fillRect(-PANE.sheetW / 2, y0, PANE.sheetW, PANE.h);
    const glint = (x, y, len, lw, a) => { g.strokeStyle = rgba(PAL.white, a); g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len * 0.5, y + len); g.stroke(); };
    glint(-0.76, y1 - 1.08, 0.5, 0.042, 0.62); glint(-0.63, y1 - 1.02, 0.26, 0.028, 0.5);
    glint(0.5, y0 + 0.36, 0.34, 0.03, 0.34); glint(0.63, y0 + 0.44, 0.17, 0.022, 0.28);
    g.restore();
  });
  const share = (L, z) => {
    const m = new THREE.Mesh(L.mesh.geometry, L.material);
    m.layers.mask = L.mesh.layers.mask; m.onBeforeRender = L.mesh.onBeforeRender;
    m.scale.set(PANE.sheetW, PANE.sheetH, 1); m.position.set(0, PANE.sheetH / 2, z);
    return m;
  };
  const group = new THREE.Group(), items = [];
  for (let i = 0; i < count; i++) {
    const p = new THREE.Group();
    p.add(share(glass, -0.075), share(frame, -0.05), share(sheen, -0.035));
    group.add(p); items.push(p);
  }
  return { group, items, glass, frame, sheen };
}

/** Ripples under the whole troupe (additive, flat Layer): list = [[x, y, radius, alpha, width]] in the sheet's units. */
export function paintTroupeRings(L, list) {
  L.draw((g) => {
    for (const [x, y, r, a, w] of list) {
      if (a <= 0.004 || r <= 0) continue;
      g.strokeStyle = `rgba(255,214,140,${a})`; g.lineWidth = w;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    }
  });
}
