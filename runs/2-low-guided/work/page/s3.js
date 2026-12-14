// 25.6 - 38.4  Verse 1 main, first half: kings fall, the queen's trade, the prayer, the cage over the grave.
import { C, W, H, clamp, lerp, span, inOut, inCubic, inQuad, outCubic, outBack, arrive, bump, ring, cam, camTrack, bgGrad, glow, rgba, drawLine, TAU, hash, word, smooth, poly, crown } from "./core.js";
import { track, fig, HERO, POSES, flip, runPose, blend } from "./rig.js";
import { statue, coin, star } from "./props.js";
import { cam2 } from "./s2.js";

const S = 430;
const KX = [560, 1010, 1460], KH = 900, KW = KH * 0.3;
const D = Math.PI / 180;
const kAngle = (i, t) => {
  if (i === 0) return (24 * inQuad(span(t, 25.62, 26.39)) + 28 * inQuad(span(t, 26.98, 27.59)) + 28 * inQuad(span(t, 27.59, 28.05))) * D;
  if (i === 1) return (24 * inQuad(span(t, 26.98, 27.59)) + 54 * inQuad(span(t, 27.59, 28.0))) * D;
  return 90 * inQuad(span(t, 27.59, 27.98)) * D;
};
const POP = [26.39, 27.59, 27.98];
const SCX = 3400, QX = 3850, HX3 = 2950;
const shake = (t, list, amp) => { let x = 0, y = 0; for (const h of list) { const a = t - h; if (a >= 0 && a < 0.5) { const e = Math.exp(-a / 0.09) * amp; x += e * Math.sin(a * 70 + h); y += e * Math.cos(a * 55 + h * 3); } } return [x, y]; };

export function drawKings(g, t, light) {
  const pre = span(t, 24.85, 25.45);
  if (pre <= 0) return;
  for (let i = 2; i >= 0; i--) {
    const a = kAngle(i, t);
    g.save(); g.translate(KX[i] + KW / 2, 0); g.rotate(a); g.translate(-KW / 2, 0);
    g.globalAlpha = pre;
    const body = light > 0 ? ["#3a2466", "#46307a", "#523a8c"][i] : "#0b0914";
    statue(g, KH, "king", body, light > 0 ? C.gold : rgba(C.gold, 0.55 * span(t, 25.3, 25.5)), t < POP[i] ? 1 : 0);
    g.restore();
    if (t >= POP[i]) { // crown thrown off
      const a0 = kAngle(i, POP[i]), px = KX[i] + KW / 2, tt = (i === 0 ? (t < 26.42 ? t : t < 26.98 ? 26.42 : t - 0.56) : t) - POP[i];
      const x0 = px + Math.sin(a0) * KH * 0.9 - Math.cos(a0) * KW / 2 * 0, y0 = -Math.cos(a0) * KH * 0.9;
      if (i < 2) { const x = x0 + 380 * tt, y = y0 - 620 * tt + 1500 * tt * tt; if (y < 40) crown(g, x, Math.min(y, -30), KW * 0.5, C.gold, tt * 9); else crown(g, x0 + 380 * 0.9 + 60, -18, KW * 0.5, C.gold, 2.2); }
      else { // the last crown bounces away to the right, toward the queen
        const k = span(t, 27.98, 28.52), x = lerp(2440, QX - 190, k), y = -70 - 260 * Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k);
        crown(g, x, y + 40, KW * 0.5, C.gold, k * 14);
      }
    }
  }
}

function seg7(g, x, y, s, d) {
  const on = { 0: "abcdef", 1: "bc" }[d];
  const segs = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1] };
  g.lineCap = "round"; g.lineWidth = s * 0.16;
  for (const k of on) { const q = segs[k]; g.beginPath(); g.moveTo(x + q[0] * s * 0.55, y + q[1] * s * 0.5); g.lineTo(x + q[2] * s * 0.55, y + q[3] * s * 0.5); g.stroke(); }
}

const CAM = [[25.59, { x: 760, y: -470, z: 0.66 }], [27.98, { x: 900, y: -470, z: 0.66 }, 2.3], [29.0, { x: 3430, y: -420, z: 0.84 }, 1.0, inOut], [31.4, { x: 3430, y: -420, z: 0.84 }],
  [32.06, { x: 3120, y: -310, z: 1.2 }, 0.6], [34.6, { x: 3120, y: -310, z: 1.2 }], [35.19, { x: HX3, y: -290, z: 1.12 }, 0.5], [36.9, { x: HX3, y: -290, z: 1.12 }], [37.19, { x: HX3, y: -250, z: 1.0 }, 0.28], [38.39, { x: HX3 + 40, y: -300, z: 1.3 }, 0.6, inCubic]];
const COINS = [30.19, 30.39, 30.6, 30.79, 31.0, 31.18];
const FILL = [37.79, 37.87, 37.99, 38.12, 38.25];
const heroK = track([[25.4, "lookUp"], [26.39, flip(POSES.stumble), 0.14], [26.98, "crouch", 0.22], [27.59, "cross", 0.14], [27.98, "land", 0.12], [28.5, "lookUp", 0.3]]);
const heroP = track([[31.3, "idle"], [31.62, "shrug", 0.18], [31.99, "idle", 0.22], [32.79, "chest", 0.2], [33.38, "kneel", 0.26], [34.4, "kneel"], [34.78, "stand", 0.3], [35.19, "stepR", 0.14], [35.6, "stumble", 0.16], [35.98, flip(POSES.stumble), 0.22],
  [36.3, "kneeR", 0.2], [36.58, "crouch", 0.1], [36.99, "crouch"], [37.19, "hang", 0.16], [37.6, "hang"], [37.79, "kickR", 0.1], [37.99, "kickL", 0.1], [38.25, "kickR", 0.1], [38.39, "jump", 0.1]]);

function backdrop(g, t, c) {
  bgGrad(g, "#07040f", "#22102e", "#3a1230");
  const lit = t < 25.59 ? 0 : 1;
  cam(g, c, () => {
    glow(g, 1000, -300, 1500, "#b3264a", 0.28 * lit);
    glow(g, 3400, -350, 1300, "#6a35c8", 0.25);
    if (t > 36.9) glow(g, HX3, 520, 800, C.red, 0.5 * arrive(t, 37.1, 0.2));
  });
}

function floor(g, t) {
  // slabs that fall away from under him, outside in
  for (let i = -24; i <= 12; i++) {
    const x = HX3 + i * 180, ai = Math.abs(i);
    let td = i === 0 ? 36.99 : ai === 1 ? (i < 0 ? 35.19 : 35.4) : ai === 2 ? 35.6 : 35.8 + Math.min(ai, 8) * 0.02;
    const a = t - td, dy = a > 0 ? 1700 * a * a : 0;
    if (dy > 1400) continue;
    g.save(); g.translate(x, dy); g.rotate(a > 0 ? (hash(i) - 0.5) * a * 1.4 : 0);
    g.fillStyle = "#170c26"; g.fillRect(-90, 0, 181, 900);
    g.fillStyle = "#6b4a9c"; g.fillRect(-90, 0, 181, 5);
    g.restore();
  }
}
const slabDrop = (x, t) => { const i = Math.round((x - HX3) / 180), ai = Math.abs(i); const td = i === 0 ? 36.99 : ai === 1 ? (i < 0 ? 35.19 : 35.4) : ai === 2 ? 35.6 : 35.8 + Math.min(ai, 8) * 0.02; const a = t - td; return a > 0 ? 1700 * a * a : 0; };

export function draw(g, t) {
  let c = t < 25.59 ? cam2(t) : camTrack(CAM, t);
  const sh = shake(t, [26.39, 27.59, 27.98, 36.58, 36.99], 16);
  c = { ...c, x: c.x + sh[0], y: c.y + sh[1] };
  backdrop(g, t, c);
  cam(g, c, () => {
    floor(g, t);
    drawKings(g, t, 1);
    // dust where the last king lands
    for (let k = 0; k < 14; k++) { const a = t - 27.98; if (a > 0 && a < 0.9) { g.fillStyle = rgba("#c9a6ff", 0.25 * (1 - a / 0.9)); g.beginPath(); g.arc(1700 + k * 60, -10 - a * (60 + hash(k) * 200), 20 + a * 90 * hash(k + 5), 0, TAU); g.fill(); } }

    // ---- the queen and the scale
    const qd = slabDrop(QX, t), sd = slabDrop(SCX, t);
    if (qd < 1400) {
      const crownOff = t >= 28.92 - 0.1;
      const slump = inCubic(span(t, 31.59, 32.0));
      g.save(); g.translate(QX, qd);
      glow(g, 0, -400, 520, "#ffd9a0", 0.2 * arrive(t, 28.52, 0.15) * (1 - slump));
      g.scale(1, 1 - 0.1 * slump);
      statue(g, 760, "queen", mix3(slump), C.gold, crownOff ? 0 : 1);
      g.restore();
      // the king's crown at her feet
      if (t > 28.52) crown(g, QX - 190, -30 + qd, KW * 0.5, C.gold, 14);
    }
    if (sd < 1400) {
      g.save(); g.translate(SCX, sd);
      const n = COINS.filter((x) => x <= t).length;
      const hasCrown = t >= 29.28 && t < 31.18;
      const target = (hasCrown ? -13 : 0) + n * 5.2 + (t >= 31.18 ? 6 : 0);
      let ang = 0; { // step response to each landing
        const ev = [[29.28, -13], ...COINS.map((x) => [x, 5.2]), [31.18, 6]];
        for (const [te, d] of ev) if (t >= te) ang += d * (1 - Math.exp(-(t - te) / 0.05) * Math.cos((t - te) * 26));
      }
      ang *= D;
      g.strokeStyle = C.goldD; g.lineWidth = 16; g.lineCap = "round";
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -440); g.stroke();
      poly(g, [[-90, 0], [90, 0], [50, -30], [-50, -30]]); g.fillStyle = C.goldD; g.fill();
      const ex = Math.cos(ang) * 240, ey = Math.sin(ang) * 240;
      g.strokeStyle = C.gold; g.lineWidth = 12; g.beginPath(); g.moveTo(-ex, -440 - ey); g.lineTo(ex, -440 + ey); g.stroke();
      g.fillStyle = C.goldL; g.beginPath(); g.arc(0, -440, 16, 0, TAU); g.fill();
      const pan = (px, py, f) => {
        g.strokeStyle = rgba(C.goldL, 0.8); g.lineWidth = 3;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px - 80, py + 170); g.moveTo(px, py); g.lineTo(px + 80, py + 170); g.stroke();
        g.fillStyle = C.gold; g.beginPath(); g.ellipse(px, py + 172, 96, 16, 0, 0, TAU); g.fill();
        f(px, py + 160);
      };
      pan(-ex, -440 - ey, (px, py) => { if (hasCrown) crown(g, px, py, 120, C.goldL); });
      pan(ex, -440 + ey, (px, py) => {
        COINS.forEach((ct, i) => { const a = t - ct; if (a > -0.22 && t < 33.98) coin(g, px + (i % 2 ? 22 : -22), py - 6 - Math.floor(i / 2) * 20 - (a < 0 ? 900 * (a / -0.22) ** 1.5 : 0) + (a < 0 ? 0 : 0), 34, 1, 1); });
      });
      // six figures light up, one per coin
      g.strokeStyle = C.goldL;
      for (let i = 0; i < n; i++) { const a = bump(t, COINS[i], 0.12); g.globalAlpha = (t < 33.98 ? 1 : 1 - span(t, 33.98, 34.3)); seg7(g, 60 + i * 62, -760 - a * 14, 70, i === 0 ? 1 : 0); }
      g.globalAlpha = 1;
      g.restore();
      // her crown: lifted off, set on the pan, flung away when the deal is done
      if (t >= 28.82 && t < 29.28) { const k = arrive(t, 28.99, 0.17, outCubic), k2 = inOut(span(t, 29.02, 29.28)); crown(g, lerp(QX, SCX - 233, k2), lerp(lerp(-680, -800, k), -335, k2), lerp(96, 120, k2), C.goldL, -0.2 * Math.sin(k2 * Math.PI)); }
      if (t >= 31.18) { const a = t - 31.18; if (a < 1) { g.globalAlpha = 1 - a; crown(g, SCX - 240 - 500 * a, -420 - 900 * a + 1500 * a * a + sd, 120, C.goldL, -a * 8); g.globalAlpha = 1; } }
      // coins become lights that rise
      if (t >= 33.98) COINS.forEach((ct, i) => { const a = t - 33.98 - i * 0.05; if (a < 0) return; const x = SCX + 235 + (i - 2.5) * 46 + Math.sin(a * 2 + i) * 30, y = -300 - a * (150 + i * 22) + sd * 0; const al = clamp(1.4 - a * 0.5); glow(g, x, y, 60, C.goldL, 0.8 * al); star(g, x, y, 13, "#fff", al); });
    }

    // ---- hero
    let hx = -130, hy = 0, pose, mir = false, st = HERO;
    if (t < 28.5) pose = heroK(t);
    else if (t < 31.3) { const k = span(t, 28.5, 31.3); hx = lerp(-130, HX3, k + 0.05 * Math.sin(k * Math.PI)); pose = runPose((t - 28.5) * TAU * 2.5); if (t > 31.1) pose = blend(pose, POSES.idle, span(t, 31.1, 31.3)); }
    else { hx = HX3; pose = heroP(t); if (t >= 37.0) { hy = -40 * arrive(t, 37.19, 0.16) + 14 * ring(t, 37.19, 9, 0.5); hx += 10 * ring(t, 37.19, 7, 0.6); } }
    if (t >= 38.3) { hx += 160 * inCubic(span(t, 38.25, 38.45)); hy -= 60 * span(t, 38.3, 38.45); }
    fig(g, pose, hx, hy, S, st, { soul: 0.9 });

    // ---- the cage
    if (t > 36.2) {
      const bars = 7;
      for (let i = 0; i < bars; i++) {
        const order = Math.abs(i - 3); const tl = 36.58 + (3 - order) * 0.07 + (i > 3 ? 0.03 : 0);
        const x = HX3 - 141 + i * 47; let y = -900 * (1 - arrive(t, tl, 0.16, inQuad));
        const bi = [3, 2, 4, 1, 5].indexOf(i);
        g.strokeStyle = "#cfc6e6"; g.lineWidth = 11; g.lineCap = "round";
        if (bi >= 0 && t >= FILL[bi]) {
          const a = t - FILL[bi], dir = i >= 3 ? 1 : -1;
          g.save(); g.translate(x + dir * 520 * a, -260 - 200 * a + 1300 * a * a); g.rotate(dir * a * 9); g.beginPath(); g.moveTo(0, -120); g.lineTo(0, 120); g.stroke(); g.restore();
          g.beginPath(); g.moveTo(x, -540); g.lineTo(x, -470); g.stroke();
        } else { g.beginPath(); g.moveTo(x, -540 + y); g.lineTo(x, -6 + y); g.stroke(); }
      }
      const yb = -900 * (1 - arrive(t, 36.62, 0.16, inQuad));
      g.strokeStyle = "#e8e0ff"; g.lineWidth = 18; g.beginPath(); g.moveTo(HX3 - 165, -545 + yb); g.lineTo(HX3 + 165, -545 + yb); g.stroke();
      g.lineWidth = 6; g.beginPath(); g.moveTo(HX3, -545 + yb); g.lineTo(HX3, -2000); g.stroke();
      if (t < 36.99) { g.lineWidth = 12; g.beginPath(); g.moveTo(HX3 - 165, -2 + yb); g.lineTo(HX3 + 165, -2 + yb); g.stroke(); }
    }
    // the grave: an open rectangle far below
    if (t > 36.95) { const a = arrive(t, 37.12, 0.14, outCubic); g.strokeStyle = rgba(C.red, 0.9 * a); g.lineWidth = 6; poly(g, [[HX3 - 150, 330], [HX3 + 150, 330], [HX3 + 110, 250], [HX3 - 110, 250]]); g.stroke(); g.fillStyle = rgba("#05020a", a); g.fill(); }
  });
  // lights-on flash on the first low hit of the beat
  const f = bump(t, 25.59, 0.07); if (f > 0.02) { g.fillStyle = rgba("#ffd9c0", 0.35 * f); g.fillRect(0, 0, W, H); }
}
const mix3 = (k) => (k > 0.5 ? "#1c1230" : "#5a3f9a");
