// 2D drawing helpers for the screen wall (canvas in the 3D world) and the overlay (in front of everything).
import { WALL, wallCtx, wx, wy, wpx } from "./stage.js";
import { clamp, hash, rng } from "./anim.js";

export const C = {
  black: "#050506", ink: "#0c0b0d", gold: "#f2b03a", goldHi: "#ffd98a", goldDeep: "#8a5a12", ivory: "#f1e7d0",
  cyan: "#5fdcff", cyanDeep: "#0d2c36", red: "#ff2f4f",
};
export const DISPLAY = '"Bebas Neue"';
export const SANS = '"Inter"';

// text with optional flip / stretch / letter spacing. x, y in canvas pixels; size in pixels.
export function txt(g, str, x, y, size, o = {}) {
  g.save();
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  g.scale((o.flipX ? -1 : 1) * (o.sx ?? 1), (o.flipY ? -1 : 1) * (o.sy ?? 1));
  g.font = `${o.weight ?? 400} ${size}px ${o.font ?? DISPLAY}`;
  g.textAlign = o.align ?? "center";
  g.textBaseline = o.base ?? "alphabetic";
  g.globalAlpha = (o.alpha ?? 1) * g.globalAlpha;
  if (o.track !== undefined) g.letterSpacing = `${o.track}px`;
  if (o.glow) { g.shadowColor = o.glowColor ?? o.color ?? "#fff"; g.shadowBlur = o.glow; }
  if (o.stroke) { g.strokeStyle = o.color ?? "#fff"; g.lineWidth = o.stroke; g.strokeText(str, 0, 0); }
  else { g.fillStyle = o.color ?? "#fff"; g.fillText(str, 0, 0); }
  g.restore();
}
export function textWidth(g, str, size, o = {}) {
  g.save();
  g.font = `${o.weight ?? 400} ${size}px ${o.font ?? DISPLAY}`;
  if (o.track !== undefined) g.letterSpacing = `${o.track}px`;
  const w = g.measureText(str).width;
  g.restore();
  return w;
}

// ---------- wall ----------
export function wallFill(top, bottom) {
  const g = wallCtx;
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  if (bottom === undefined) g.fillStyle = top;
  else { const gr = g.createLinearGradient(0, 0, 0, WALL.ch); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; }
  g.fillRect(0, 0, WALL.cw, WALL.ch);
}
export function wallGlow(xm, ym, rm, color, alpha = 1) {     // soft radial light on the wall
  const g = wallCtx;
  const x = wx(xm), y = wy(ym), r = rm * wpx;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = "lighter"; g.fillStyle = gr;
  g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
// text on the wall: position and size in metres
export function wallTxt(str, xm, ym, sizeM, o = {}) { txt(wallCtx, str, wx(xm), wy(ym), sizeM * wpx, o); }
export function wallRect(xm, ym, wm, hm, color, alpha = 1) {  // rectangle with its lower-left corner at (xm, ym)
  const g = wallCtx; g.save(); g.globalAlpha = alpha; g.fillStyle = color;
  g.fillRect(wx(xm), wy(ym + hm), wm * wpx, hm * wpx); g.restore();
}
export function wallLine(x0, y0, x1, y1, widthM, color, alpha = 1) {
  const g = wallCtx; g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = widthM * wpx; g.lineCap = "round";
  g.beginPath(); g.moveTo(wx(x0), wy(y0)); g.lineTo(wx(x1), wy(y1)); g.stroke(); g.restore();
}

// ---------- shapes ----------
export function heartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.3);
  g.bezierCurveTo(x - s * 0.02, y - s * 0.1, x - s * 0.55, y - s * 0.12, x - s * 0.5, y + s * 0.28);
  g.bezierCurveTo(x - s * 0.47, y + s * 0.62, x - s * 0.12, y + s * 0.8, x, y + s);
  g.bezierCurveTo(x + s * 0.12, y + s * 0.8, x + s * 0.47, y + s * 0.62, x + s * 0.5, y + s * 0.28);
  g.bezierCurveTo(x + s * 0.55, y - s * 0.12, x + s * 0.02, y - s * 0.1, x, y + s * 0.3);
  g.closePath();
}
export function crownPath(g, x, y, s) {      // x, y: bottom centre
  g.beginPath();
  g.moveTo(x - s * 0.5, y); g.lineTo(x - s * 0.58, y - s * 0.62); g.lineTo(x - s * 0.27, y - s * 0.32); g.lineTo(x, y - s * 0.8);
  g.lineTo(x + s * 0.27, y - s * 0.32); g.lineTo(x + s * 0.58, y - s * 0.62); g.lineTo(x + s * 0.5, y); g.closePath();
}
// one tally mark group (four strokes and a slash); n = how many strokes are drawn (0..5), fractional = being drawn
export function tally(g, x, y, s, n, color, lw) {
  g.save(); g.strokeStyle = color; g.lineWidth = lw; g.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const u = clamp(n - i);
    if (u <= 0) break;
    const xx = x + i * s * 0.3 + Math.sin(i * 12.9 + x) * s * 0.03;
    g.beginPath(); g.moveTo(xx, y - s); g.lineTo(xx + s * 0.04, y - s + s * u); g.stroke();
  }
  const u = clamp(n - 4);
  if (u > 0) { g.beginPath(); g.moveTo(x - s * 0.18, y - s * 0.2); g.lineTo(x - s * 0.18 + s * 1.26 * u, y - s * 0.2 - s * 0.62 * u); g.stroke(); }
  g.restore();
}
