// 12.8 - 25.6  Verse 1 opening: the xxxx xxxx xx xxxx, the shadow duet, the count, applause, silence.
import { C, W, H, clamp, lerp, span, inOut, inCubic, inQuad, outCubic, outBack, arrive, bump, ring, cam, camTrack, bgGrad, glow, rgba, drawLine, TAU, hash, word, smooth, HITS, HATS, SNARES, hitEnv, poly } from "./core.js";
import { track, fig, HERO, SHADOW, POSES, flip, blend, drawPose, solve, mono } from "./rig.js";
import { hand, coin, star } from "./props.js";
import { drawKings } from "./s3.js";

const S = 430, HX = -130;
const CAM = [[12.8, { x: -130, y: -187, z: 0.535 }], [13.58, { x: 20, y: -330, z: 1 }, 0.74], [15.5, { x: 20, y: -330, z: 1 }], [18.0, { x: 440, y: -330, z: 0.72 }, 2.4, smooth], [22.1, { x: 440, y: -330, z: 0.72 }],
  [23.8, { x: 120, y: -360, z: 0.66 }, 1.6, smooth], [24.7, { x: 120, y: -360, z: 0.66 }], [25.59, { x: 760, y: -470, z: 0.66 }, 0.85, inOut]];
export const cam2 = (t) => camTrack(CAM, t);

const heroT = track([[12.8, "idle"], [13.58, "rockL", 0.2], [13.99, "stepR", 0.16], [14.4, "rockR", 0.16], [14.79, "stepL", 0.16], [15.19, "skyR", 0.16], [15.6, "slideL", 0.18], [15.99, "kneeR", 0.16], [16.4, "slideR", 0.18],
  [16.79, "open", 0.14], [17.19, "tut", 0.14], [17.6, "tutB", 0.14], [18.0, "crouch", 0.16], [18.38, "tall", 0.14], [19.26, "chest", 0.3], [19.76, "idle", 0.22], [20.08, "cross", 0.14], [20.56, "reachR", 0.2], [21.3, "reachR"],
  [21.58, "chest", 0.14], [22.3, "stand", 0.4], [22.9, "lookUp", 0.4], [23.8, "idle", 0.5], [24.9, "idle"], [25.4, "lookUp", 0.4]]);
export const hero2 = (t) => { const p = heroT(t); const b = t < 21.6 ? hitEnv(HATS, t, 0.06, 0.5) * 0.012 : 0; return { ...p, hip: [p.hip[0], p.hip[1] - b] }; };

const COUNTS = [15.76, 16.4, 16.79, 17.36, 18.04];
const slotX = (i) => 200 + 195 * i, slotS = (i) => S * (1 - 0.05 * i);

export function shadowOnFloor(g, p, x, y, s, k = -0.92, skew = 0) {
  g.save(); g.translate(x, y); g.transform(1, 0, skew, 1, 0, 0); g.scale(s, -s * k);
  drawPose(g, p, SHADOW); g.restore();
}

const SPARK = Array.from({ length: 80 }, (_, i) => [-1000 + hash(i) * 2700, -60 - hash(i + 100) * 900, 10 + hash(i + 200) * 16]);
export function roomBG(g, c, t) {
  bgGrad(g, "#2a1304", "#b06a14", "#e3a02c");
  cam(g, c, () => {
    for (let i = -8; i < 12; i++) { // gilded columns
      const x = i * 300 + 60;
      const gr = g.createLinearGradient(x - 50, 0, x + 50, 0); gr.addColorStop(0, "rgba(255,214,120,0)"); gr.addColorStop(0.5, "rgba(255,214,120,0.22)"); gr.addColorStop(1, "rgba(60,25,0,0.25)");
      g.fillStyle = gr; g.fillRect(x - 50, -1600, 100, 1600);
      g.fillStyle = "rgba(255,225,150,0.2)"; g.fillRect(x - 70, -40, 140, 40);
    }
    const fl = g.createLinearGradient(0, 0, 0, 500); fl.addColorStop(0, "#f3c458"); fl.addColorStop(1, "#a35f10");
    g.fillStyle = fl; g.fillRect(-5000, 0, 10000, 900);
    g.fillStyle = "rgba(255,240,190,0.5)"; g.fillRect(-5000, 0, 10000, 5);
    for (const [bx, n] of [[-760, 4], [1250, 5], [-1500, 3]]) { // stacks of bars
      for (let r = 0; r < n; r++) for (let k = 0; k < n - r; k++) {
        const x = bx + (k - (n - r) / 2) * 104 + 52, y = -r * 46;
        g.fillStyle = "#c98a1c"; poly(g, [[x - 50, y], [x + 50, y], [x + 38, y - 44], [x - 38, y - 44]]); g.fill();
        g.fillStyle = "#ffd978"; poly(g, [[x - 38, y - 44], [x + 38, y - 44], [x + 30, y - 36], [x - 30, y - 36]]); g.fill();
      }
    }
    const n = HATS.length; let idx = 0;
    while (idx < n && HATS[idx] <= t) idx++;
    const dark = smooth(span(t, 22.16, 23.8));
    SPARK.forEach((s, i) => {
      let a = 0.16 * (1 - dark) * (0.5 + 0.5 * Math.sin(t * 2 + i));
      for (let k = Math.max(0, idx - 4); k < idx; k++) if ((k * 37) % 80 === i || (k * 37 + 41) % 80 === i || (k * 53 + 7) % 80 === i) a += bump(t, HATS[k], 0.22);
      star(g, s[0], s[1], s[2] * (1 + a), "#fff3c4", clamp(a));
    });
  });
}

function applause(g, t) {
  const up = arrive(t, 21.2, 0.34, outCubic), down = inCubic(span(t, 22.2, 23.0));
  if (up <= 0 || down >= 1) return;
  let cl = 0;
  if (t < 22.14) for (const h of HITS) { if (h[0] > t) break; if (h[0] > 20.95) cl = Math.max(cl, Math.exp(-(t - h[0]) / 0.07)); }
  for (let i = 0; i < 9; i++) {
    const x = 110 + i * 215 + (hash(i) - 0.5) * 50, sz = 115 + hash(i + 3) * 40;
    const y = H + 260 - up * (300 + hash(i + 8) * 90) + down * (420 + i * 30);
    const sep = 16 + 60 * (1 - cl) * (i % 2 ? 1 : 0.8);
    hand(g, x - sep, y, sz, 1, C.ink, 0.12 * (1 - cl));
    hand(g, x + sep, y, sz, -1, C.ink, -0.12 * (1 - cl));
  }
}

export function draw(g, t) {
  const c = cam2(t);
  roomBG(g, c, t);
  const dark = smooth(span(t, 22.16, 23.8));
  const hp = hero2(t);
  let soulPos = null, heroJ = null;
  const soulOut = smooth(span(t, 20.3, 20.9)) * (1 - inCubic(span(t, 21.4, 21.58)));
  const soulOn = arrive(t, 18.7, 0.3);
  cam(g, c, () => {
    // tally on the wall
    g.lineCap = "round"; g.strokeStyle = rgba("#fff0c0", 0.9 * (1 - dark)); g.lineWidth = 12;
    COUNTS.forEach((ct, i) => {
      const k = arrive(t, ct, 0.1, outCubic); if (k <= 0) return;
      if (i < 4) drawLine(g, [[520 + i * 52, -790], [512 + i * 52, -650]], k);
      else drawLine(g, [[480, -680], [720, -765]], k);
    });
    // shadows: one live partner that leaves a frozen copy at each count
    const nFrozen = COUNTS.filter((ct) => ct <= t).length;
    for (let i = 4; i >= 0; i--) {
      const live = i === nFrozen;
      if (i > nFrozen) continue;
      let p, x = slotX(i), s = slotS(i), k = 1, sk = 0;
      if (live) {
        p = flip(hp);
        if (i === 0) { // peels off the floor on the snare
          const u = arrive(t, 13.58, 0.26, inOut);
          k = lerp(lerp(-0.92, -0.3, outCubic(span(t, 12.8, 13.15))), 1, u); sk = 0.5 * span(t, 12.8, 13.15) * (1 - u); x = lerp(HX, slotX(0), u);
          if (u < 0.01) p = hp;
          else p = blend(hp, flip(hp), u);
        } else x = lerp(slotX(i - 1), slotX(i), arrive(t, COUNTS[i - 1] + 0.14, 0.14, outCubic));
      } else {
        const fz = flip(hero2(COUNTS[i]));
        p = track([[COUNTS[i], fz], [19.26, "idle", 0.3], [20.28 + i * 0.05, "skyL", 0.16], [21.58, "skyL"], [21.75, "idle", 0.16]])(t);
        k = 1 - inCubic(span(t, 22.3 + (4 - i) * 0.2, 22.65 + (4 - i) * 0.2));
      }
      if (Math.abs(k) < 0.01) continue;
      g.save(); g.translate(x, -4 * i); g.transform(1, 0, sk, 1, 0, 0); g.scale(s, -s * k);
      const j = drawPose(g, p, SHADOW); g.restore();
      if (!live && t > 20.28 + i * 0.05 - 0.05 && t < 21.7) {
        const a = arrive(t, 20.28 + i * 0.05, 0.1, outBack) * (1 - span(t, 21.58, 21.7));
        coin(g, x + j.haL[0] * s - 4, -4 * i - j.haL[1] * s - 26, 24 * a, 1, 1);
      }
    }
    heroJ = fig(g, hp, HX, 0, S, HERO, { soul: soulOn * (1 - soulOut) });
    const cx = HX + lerp(heroJ.hip[0], heroJ.ch[0], 0.72) * S, cy = -lerp(heroJ.hip[1], heroJ.ch[1], 0.72) * S;
    soulPos = [lerp(cx, HX + 190, soulOut), lerp(cy, -330 - 40 * Math.sin(soulOut * Math.PI), soulOut)];
    if (soulOut > 0.02) { glow(g, soulPos[0], soulPos[1], 70, C.goldL, 0.9); star(g, soulPos[0], soulPos[1], 20 + 4 * Math.sin(t * 30), "#ffffff", 1); }
  });
  applause(g, t);
  if (dark > 0) {
    g.fillStyle = rgba("#04040a", 0.9 * dark); g.fillRect(0, 0, W, H);
    // the silent million
    const da = 0.5 * span(t, 23.5, 24.2) * (1 - span(t, 24.9, 25.5));
    if (da > 0) { g.fillStyle = rgba("#8d93c8", da); for (let r = 0; r < 20; r++) for (let k = 0; k < 64; k++) { const y = 150 + r * 34 + hash(r * 70 + k) * 10; g.beginPath(); g.arc(k * 31 + (r % 2) * 15 + hash(k + r * 3) * 8, y, 2.5 + r * 0.22, 0, TAU); g.fill(); } }
    cam(g, c, () => {
      drawKings(g, t, 0);
      g.save(); g.globalAlpha = lerp(1, 0.5, dark); fig(g, hp, HX, 0, S, HERO, { soul: 1 }); g.restore();
      const cx = HX + lerp(heroJ.hip[0], heroJ.ch[0], 0.72) * S, cy = -lerp(heroJ.hip[1], heroJ.ch[1], 0.72) * S;
      glow(g, cx, cy, 240, C.gold, 0.22 * dark);
      g.fillStyle = rgba("#6a70b0", 0.25 * dark); g.fillRect(-3000, 0, 8000, 3);
    });
  }
}
