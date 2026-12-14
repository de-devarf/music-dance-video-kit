// Reusable drawn props.
import { C, clamp, lerp, TAU, rgba, hash, poly, drawLine, glow, crown, W, H } from "./core.js";

// Arched mirror standing on (x, by). inside() is drawn clipped to the glass.
export function mirror(g, x, by, w, h, o = {}, inside) {
  const lit = o.lit ?? 1, fr = o.frame ?? 1, r = w / 2;
  const path = () => { g.beginPath(); g.roundRect(x - w / 2, by - h, w, h, [r, r, 6, 6]); };
  g.save();
  path(); g.clip();
  const gr = g.createLinearGradient(x - w / 2, by - h, x + w / 2, by);
  gr.addColorStop(0, o.c0 || "#06141c"); gr.addColorStop(1, o.c0 || "#06141c");
  g.fillStyle = gr; g.fillRect(x - w / 2, by - h, w, h);
  if (lit > 0) {
    const g2 = g.createLinearGradient(x - w / 2, by - h, x + w / 2, by);
    g2.addColorStop(0, rgba(o.c1 || "#1d6e80", lit)); g2.addColorStop(0.55, rgba(o.c2 || "#0e3a4a", lit)); g2.addColorStop(1, rgba(o.c3 || "#0a2634", lit));
    g.fillStyle = g2; g.fillRect(x - w / 2, by - h, w, h);
    // sheen
    g.globalAlpha = 0.1 * lit; g.fillStyle = "#ffffff";
    poly(g, [[x - w * 0.5, by - h * 0.62], [x + w * 0.1, by - h], [x + w * 0.32, by - h], [x - w * 0.5, by - h * 0.38]]); g.fill();
    poly(g, [[x - w * 0.5, by - h * 0.3], [x + w * 0.5, by - h * 0.86], [x + w * 0.5, by - h * 0.8], [x - w * 0.5, by - h * 0.24]]); g.fill();
    g.globalAlpha = 1;
  }
  if (inside) inside();
  if (o.cracks) {
    g.lineCap = "round"; g.lineJoin = "round";
    for (const c of o.cracks) {
      if (c.k <= 0) continue;
      g.strokeStyle = rgba(c.color || "#dffcff", 0.9); g.lineWidth = c.w || 3; drawLine(g, c.pts, c.k);
      g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 1.2; g.save(); g.translate(2, 2); drawLine(g, c.pts, c.k); g.restore();
    }
  }
  g.restore();
  if (fr > 0) {
    g.save();
    g.strokeStyle = o.frameColor || C.gold; g.lineWidth = o.fw || 14; g.lineJoin = "round";
    if (fr < 1) { g.setLineDash([(2 * h + 2 * w) * fr, 9999]); }
    path(); g.stroke();
    g.setLineDash([]);
    if (fr >= 1) { g.strokeStyle = rgba(C.goldL, 0.8); g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - w / 2 - 4, by - h - 4, w + 8, h + 8, [r + 4, r + 4, 8, 8]); g.stroke(); }
    g.restore();
  }
}

// Big graphic eye centred at x,y; w = width, open 0..1; pupil = radius factor
export function eye(g, x, y, w, open, o = {}) {
  const h = w * 0.3 * clamp(open, 0.02, 1);
  g.save();
  g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - h * 2, x + w / 2, y); g.quadraticCurveTo(x, y + h * 2, x - w / 2, y); g.closePath();
  g.fillStyle = o.white || "#f4efe4"; g.fill();
  g.save(); g.clip();
  const ir = w * 0.24, ix = x + (o.lx || 0) * w * 0.1, iy = y + (o.ly || 0) * w * 0.05;
  const gr = g.createRadialGradient(ix, iy, ir * 0.2, ix, iy, ir);
  gr.addColorStop(0, o.i0 || C.goldL); gr.addColorStop(0.7, o.i1 || C.gold); gr.addColorStop(1, o.i2 || C.amber);
  g.fillStyle = gr; g.beginPath(); g.arc(ix, iy, ir, 0, TAU); g.fill();
  g.strokeStyle = rgba(o.i2 || C.amber, 0.55); g.lineWidth = w * 0.004;
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + hash(i) * 0.1; g.beginPath(); g.moveTo(ix + Math.cos(a) * ir * 0.4, iy + Math.sin(a) * ir * 0.4); g.lineTo(ix + Math.cos(a) * ir * (0.8 + hash(i + 9) * 0.18), iy + Math.sin(a) * ir * (0.8 + hash(i + 9) * 0.18)); g.stroke(); }
  const pr = ir * (o.pupil ?? 0.42);
  g.fillStyle = o.pupilColor || "#05060c"; g.beginPath(); g.arc(ix, iy, pr, 0, TAU); g.fill();
  if (o.inPupil) { g.save(); g.beginPath(); g.arc(ix, iy, pr, 0, TAU); g.clip(); o.inPupil(ix, iy, pr); g.restore(); }
  g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.ellipse(ix - ir * 0.35, iy - ir * 0.4, ir * 0.13, ir * 0.09, -0.5, 0, TAU); g.fill();
  g.restore();
  g.strokeStyle = o.line || C.ink; g.lineWidth = w * 0.02; g.lineJoin = "round"; g.stroke();
  g.restore();
}

// mitten-style hand, pointing up, palm facing dir (+1 faces right). s = size px
export function hand(g, x, y, s, dir, color, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(dir * s, s);
  g.fillStyle = color;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-0.26 + i * 0.125, -1.02 + Math.abs(i - 1.4) * 0.07, 0.11, 0.6, 0.055); g.fill(); }
  g.beginPath(); g.roundRect(-0.27, -0.56, 0.51, 0.52, 0.14); g.fill();
  g.beginPath(); g.moveTo(-0.2, -0.1); g.lineTo(0.18, -0.1); g.lineTo(0.14, 1.6); g.lineTo(-0.16, 1.6); g.closePath(); g.fill();
  g.save(); g.translate(0.2, -0.3); g.rotate(0.7); g.beginPath(); g.roundRect(-0.06, -0.4, 0.14, 0.46, 0.07); g.fill(); g.restore();
  g.restore();
}

export function coin(g, x, y, r, squash = 1, a = 1) {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(squash, 1);
  g.fillStyle = C.goldD; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.fillStyle = C.gold; g.beginPath(); g.arc(0, -r * 0.08, r * 0.92, 0, TAU); g.fill();
  g.strokeStyle = C.goldL; g.lineWidth = r * 0.12; g.beginPath(); g.arc(0, -r * 0.08, r * 0.6, 0, TAU); g.stroke();
  g.restore();
}

// chess-like statue standing on (0,0) in local space; h px tall. kind: "king" | "queen"
export function statue(g, h, kind, colBody, colCrown, crownOn = 1) {
  const w = h * 0.3;
  g.fillStyle = colBody;
  poly(g, [[-w * 0.5, 0], [w * 0.5, 0], [w * 0.42, -h * 0.07], [w * 0.2, -h * 0.12], [w * 0.14, -h * 0.55], [w * 0.3, -h * 0.6], [w * 0.3, -h * 0.64], [w * 0.16, -h * 0.66],
    [w * 0.2, -h * 0.8], [-w * 0.2, -h * 0.8], [-w * 0.16, -h * 0.66], [-w * 0.3, -h * 0.64], [-w * 0.3, -h * 0.6], [-w * 0.14, -h * 0.55], [-w * 0.2, -h * 0.12], [-w * 0.42, -h * 0.07]]);
  g.fill();
  g.beginPath(); g.ellipse(0, -h * 0.84, w * 0.2, h * 0.07, 0, 0, TAU); g.fill();
  // rim light
  g.strokeStyle = rgba(colCrown, 0.5); g.lineWidth = h * 0.006;
  g.beginPath(); g.moveTo(-w * 0.5, 0); g.lineTo(-w * 0.42, -h * 0.07); g.lineTo(-w * 0.2, -h * 0.12); g.lineTo(-w * 0.14, -h * 0.55); g.lineTo(-w * 0.3, -h * 0.6); g.stroke();
  if (crownOn > 0) {
    g.globalAlpha *= crownOn;
    if (kind === "king") crown(g, 0, -h * 0.895, w * 0.5, colCrown);
    else { crown(g, 0, -h * 0.895, w * 0.42, colCrown); g.fillStyle = colCrown; g.beginPath(); g.arc(0, -h * 0.895 - w * 0.4, w * 0.07, 0, TAU); g.fill(); }
  }
}

export function heart(g, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.beginPath(); g.moveTo(0, 0.42);
  g.bezierCurveTo(-0.75, -0.1, -0.5, -0.62, 0, -0.25);
  g.bezierCurveTo(0.5, -0.62, 0.75, -0.1, 0, 0.42);
  g.closePath(); g.restore();
}

// sparkle (4-point star)
export function star(g, x, y, r, color, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.fillStyle = color; g.translate(x, y);
  g.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.22 : r, an = (i / 8) * TAU; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill();
  g.restore();
}

// triangular glass shard
export function shard(g, x, y, s, rot, seed, c0 = "#9ff3ea", a = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= a;
  const p = [[-s * (0.4 + hash(seed) * 0.5), s * 0.3], [s * (0.2 + hash(seed + 1) * 0.6), s * (0.2 + hash(seed + 2) * 0.4)], [s * (hash(seed + 3) - 0.5) * 0.6, -s * (0.5 + hash(seed + 4) * 0.6)]];
  const gr = g.createLinearGradient(p[0][0], p[0][1], p[2][0], p[2][1]);
  gr.addColorStop(0, "#134a5a"); gr.addColorStop(1, c0);
  g.fillStyle = gr; poly(g, p); g.fill();
  g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 1.5; g.stroke();
  g.restore();
}
export { glow };
