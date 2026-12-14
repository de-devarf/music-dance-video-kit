// 2D graphics drawn over the picture: title, rolling credits, the crop tool, impact flashes.
// Design space is 1920x1080; the canvas matches the render size.
import * as THREE from 'three';
import { clamp, lerp, ss, smooth, easeOut, easeInOut, win, hash } from './util.js';

const GOLD = 'rgb(255, 204, 122)';

// ---- the crop rectangle (bar 13), in uv with y up: [x0, y0, x1, y1]
const CROP_KEYS = [
  [41.60, [0.03, 0.04, 0.97, 0.96]],
  [41.92, [0.27, 0.05, 0.73, 0.80]],
  [42.36, [0.24, 0.05, 0.76, 0.82]],   // he pushes the edges out a little
  [42.62, [0.12, 0.05, 0.50, 0.80]],   // snare: it slides to screen-left
  [42.96, [0.12, 0.05, 0.50, 0.80]],
  [43.18, [0.50, 0.05, 0.88, 0.80]],   // kick: it jumps to screen-right
  [43.56, [0.50, 0.05, 0.88, 0.80]],
  [43.74, [0.33, 0.03, 0.67, 0.50]],   // "lose control": it drops and takes his head
  [44.26, [0.33, 0.03, 0.67, 0.50]],
  [44.62, [-0.2, -0.2, 1.2, 1.2]],     // he shoves it off the screen
];
export function cropRect(t) {
  if (t < CROP_KEYS[0][0] || t > 44.8) return null;
  let i = 0;
  while (i + 1 < CROP_KEYS.length && CROP_KEYS[i + 1][0] <= t) i++;
  const a = CROP_KEYS[i], b = CROP_KEYS[Math.min(i + 1, CROP_KEYS.length - 1)];
  const u = b[0] > a[0] ? easeInOut(clamp((t - a[0]) / (b[0] - a[0])), 2.6) : 1;
  return a[1].map((v, k) => lerp(v, b[1][k], u));
}
export function cropAmount(t) { return win(t, 41.6, 44.72, 0.08, 0.12); }

const CREDITS = [
  ['STARRING', 'MYSELF'],
  ['CO-STARRING', 'MY SHADOW'],
  ['WRITTEN BY', 'XXX XXXXXXX X XXXX'],
  ['PRODUCED BY', 'APPLAUSE'],
  ['WITH THANKS TO', 'MAMA'],
  ['', ''],
  ['', 'THE END'],
];
// scroll offset of the credit roll in px (design space): rolls, jams on "never", rewinds on "roll"
function creditScroll(t) {
  const v = 190;
  if (t < 40.16) return (t - 38.55) * v;
  const jam = (40.16 - 38.55) * v;
  if (t < 40.46) return jam + 5 * Math.sin((t - 40.16) * 70) * (1 - (t - 40.16) / 0.3);
  return jam - (t - 40.46) * 760;
}

export class Overlay {
  constructor(W, H) {
    this.W = W; this.H = H;
    this.cv = document.createElement('canvas');
    this.cv.width = W; this.cv.height = H;
    this.g = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.premultiplyAlpha = true;
    this.tex.colorSpace = THREE.NoColorSpace;
    this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter;
    this.empty = true;
  }

  draw(t, st) {
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    g.setTransform(this.W / 1920, 0, 0, this.H / 1080, 0, 0);
    let any = false;

    // ---------------- title
    const ta = win(t, 0.45, 3.05, 0.5, 0.45);
    if (ta > 0.002) {
      any = true;
      const y = 1022, cx = 960;
      g.save();
      g.globalAlpha = ta;
      g.font = '50px "Bebas Neue"';
      g.letterSpacing = '15px';
      g.textBaseline = 'alphabetic';
      const w = g.measureText('MIRROR').width;
      const gap = 30 + 40 * (1 - easeOut(clamp((t - 0.45) / 1.2), 3));
      g.fillStyle = 'rgb(246, 240, 228)';
      g.textAlign = 'left';
      g.fillText('MIRROR', cx - gap - w, y);
      // its reflection: the same word flipped across the centre line
      g.save();
      g.translate(cx + gap + w, 0); g.scale(-1, 1);
      g.fillStyle = GOLD;
      g.fillText('MIRROR', 0, y);
      g.restore();
      g.fillStyle = GOLD;
      g.globalAlpha = ta * 0.9;
      g.fillRect(cx - 1, y - 46, 2, 56);
      g.restore();
    }

    // ---------------- credits (bar 12)
    const ca = win(t, 38.5, 41.3, 0.2, 0.3);
    if (ca > 0.002) {
      any = true;
      const sc = creditScroll(t);
      g.save();
      g.textAlign = 'center';
      const cx = 350;
      // only inside the letterboxed picture
      g.beginPath(); g.rect(0, 150, 1920, 780); g.clip();
      CREDITS.forEach((c, i) => {
        const y = 1010 + i * 150 - sc;
        const a = ca * clamp((y - 160) / 90) * clamp((960 - y) / 90);
        if (a <= 0.002) return;
        g.globalAlpha = a * 0.75;
        g.fillStyle = GOLD;
        g.font = '600 20px "Inter"'; g.letterSpacing = '7px';
        g.fillText(c[0], cx, y - 54);
        g.globalAlpha = a;
        g.fillStyle = 'rgb(248, 243, 232)';
        g.font = (c[1] === 'THE END' ? '96px' : '60px') + ' "Bebas Neue"'; g.letterSpacing = '5px';
        g.fillText(c[1], cx, y);
      });
      g.restore();
    }

    // ---------------- crop tool (bar 13)
    const r = cropRect(t);
    const cra = cropAmount(t);
    if (r && cra > 0.002) {
      any = true;
      const x0 = r[0] * 1920, x1 = r[2] * 1920, y0 = (1 - r[3]) * 1080, y1 = (1 - r[1]) * 1080;
      g.save();
      g.globalAlpha = cra;
      g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 2;
      g.strokeRect(x0, y0, x1 - x0, y1 - y0);
      g.strokeStyle = 'rgba(255,255,255,0.34)'; g.lineWidth = 1;
      for (let k = 1; k <= 2; k++) {
        const x = x0 + (x1 - x0) * k / 3, y = y0 + (y1 - y0) * k / 3;
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      }
      // corner and edge handles
      g.strokeStyle = GOLD; g.lineWidth = 7; g.lineCap = 'square';
      const L = 34;
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        g.beginPath(); g.moveTo(x + sx * L, y); g.lineTo(x, y); g.lineTo(x, y + sy * L); g.stroke();
      }
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      g.beginPath(); g.moveTo(mx - 18, y0); g.lineTo(mx + 18, y0); g.moveTo(mx - 18, y1); g.lineTo(mx + 18, y1);
      g.moveTo(x0, my - 18); g.lineTo(x0, my + 18); g.moveTo(x1, my - 18); g.lineTo(x1, my + 18); g.stroke();
      // size tag
      g.font = '600 18px "Inter"'; g.letterSpacing = '3px'; g.textAlign = 'left';
      const tag = `CROP  ${Math.round((x1 - x0))} × ${Math.round((y1 - y0))}`;
      const tw = g.measureText(tag).width + 22;
      const tx = clamp(x0, 10, 1920 - tw - 10), ty = clamp(y0 - 40, 10, 1040);
      g.fillStyle = 'rgba(0,0,0,0.72)'; g.fillRect(tx, ty, tw, 30);
      g.fillStyle = GOLD; g.fillText(tag, tx + 11, ty + 21);
      g.restore();
    }

    // ---------------- impact flashes (strikes on the glass)
    if (st && st.flashes) {
      for (const f of st.flashes) {
        if (f.a <= 0.003) continue;
        any = true;
        const x = f.x * 1920, y = (1 - f.y) * 1080, rad = f.r;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, `rgba(255,246,224,${0.95 * f.a})`);
        gr.addColorStop(0.25, `rgba(255,205,120,${0.55 * f.a})`);
        gr.addColorStop(1, 'rgba(255,180,80,0)');
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }

    if (any || !this.empty) this.tex.needsUpdate = true;
    this.empty = !any;
    return this.tex;
  }
}
