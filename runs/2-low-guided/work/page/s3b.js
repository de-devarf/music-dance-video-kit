// 38.4 - 54.4  Verse 1 main, second half: the film strip, the crop, truth and hate, hollow hearts, scars, the stair of Ls, the pivot.
import { C, W, H, clamp, lerp, span, inOut, inCubic, inQuad, outCubic, outBack, arrive, bump, ring, cam, camTrack, bgGrad, glow, rgba, drawLine, TAU, hash, word, smooth, poly } from "./core.js";
import { track, fig, HERO, POSES, flip, blend, drawPose } from "./rig.js";
import { heart, star } from "./props.js";

// ------------------------------------------------------------------ film strip
const FW = 620, FH = 400, GAP = 50;
const movie = track([[38.2, "jump"], [38.39, "jump"], [38.6, "land", 0.14], [38.8, "rockL", 0.14], [39.0, "rockR", 0.14], [39.18, "open", 0.12], [39.79, "skyR", 0.14], [40.0, "tut", 0.12], [40.19, "tutB", 0.12], [40.39, "hitDown", 0.12],
  [40.79, "kickR", 0.14], [41.0, "stepL", 0.14], [41.18, "idle", 0.14], [42, "idle"]]);
function frameBG(g, x, y, w, h) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#1a1233"); gr.addColorStop(0.8, "#3a2466"); gr.addColorStop(1, "#231640");
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = "rgba(160,130,255,0.35)"; g.fillRect(x, y + h * 0.865, w, 3);
}
function film(g, t) {
  g.fillStyle = "#07050d"; g.fillRect(0, 0, W, H);
  const jam = t >= 39.2 && t < 39.79;
  const tq = Math.floor(t / 0.2 + 0.02) * 0.2;
  const zf = t < 40.9 ? lerp(2.2, 1, outCubic(span(t, 38.39, 38.78))) : lerp(1, 3.1, inCubic(span(t, 40.9, 41.18)));
  const kickX = jam ? (hash(Math.floor(t * 30)) - 0.5) * 6 : 24 * Math.exp(-(t - tq) / 0.035);
  g.save(); g.translate(W / 2, H / 2); g.scale(zf, zf); g.translate(-W / 2 + kickX, -H / 2 + (jam ? (hash(Math.floor(t * 30) + 9) - 0.5) * 5 : 0));
  g.fillStyle = "#15101f"; g.fillRect(-2000, 260, 6000, 560);
  g.fillStyle = "#07050d";
  for (let i = -30; i < 60; i++) { g.beginPath(); g.roundRect(i * 78 + 10, 278, 40, 26, 6); g.fill(); g.beginPath(); g.roundRect(i * 78 + 10, 776, 40, 26, 6); g.fill(); }
  for (let k = -3; k <= 3; k++) {
    const x = W / 2 - FW / 2 + k * (FW + GAP), y = H / 2 - FH / 2;
    g.save(); g.beginPath(); g.roundRect(x, y, FW, FH, 10); g.clip();
    frameBG(g, x, y, FW, FH);
    const tp = k === 0 ? t : tq + k * 0.2;
    fig(g, movie(Math.max(38.2, tp)), x + FW / 2, y + FH * 0.865, 250, HERO, { soul: 0.8 });
    if (k !== 0) { g.fillStyle = "rgba(7,5,13,0.45)"; g.fillRect(x, y, FW, FH); }
    if (jam) { const b = span(t, 39.25, 39.79); g.fillStyle = rgba("#ffb060", 0.25 * b * (0.6 + 0.4 * hash(Math.floor(t * 30) + k))); g.fillRect(x, y, FW, FH); }
    g.restore();
  }
  g.restore();
  // the credits start to roll, jam, and fall back
  if (t >= 39.7 && t < 41.3) {
    const roll = 1250 * clamp(t - 39.79, 0, 0.6), a = t - 40.79;
    const drop = a > 0 ? 3000 * a * a : 0, rat = t >= 40.39 && a < 0 ? 7 * Math.sin(t * 90) * Math.exp(-(t - 40.39) * 3) + 4 * Math.sin(t * 63) : 0;
    for (let i = 0; i < 10; i++) {
      const y = H + 60 + i * 66 - roll + drop * (1 + 0.15 * hash(i)) + (i % 2 ? rat : -rat);
      const wl = 110 + hash(i + 2) * 170, wr = 170 + hash(i + 6) * 260;
      g.fillStyle = "rgba(0,0,0,0.5)"; g.beginPath(); g.roundRect(1330 - wl + 4, y + 5, wl, 22, 11); g.roundRect(1390 + 4, y + 5, wr, 22, 11); g.fill();
      g.fillStyle = rgba(C.cream, 0.65); g.beginPath(); g.roundRect(1330 - wl, y, wl, 22, 11); g.fill();
      g.fillStyle = C.cream; g.beginPath(); g.roundRect(1390, y, wr, 22, 11); g.fill();
    }
  }
  const f = bump(t, 38.39, 0.05); if (f > 0.03) { g.fillStyle = rgba("#ffffff", 0.7 * f); g.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------------ the crop, truth, hearts, scars, stairs
const GY = 800, HX = 420, S = 400;
const OTH = [{ x: 1010, st: { top: "#b9a6ff", topD: "#9d88ee", bot: "#2a2f66", botD: "#232858", skin: "#e2b08a", hair: "#3b2a55", shoe: "#fff" }, p: "tall" },
  { x: 1240, st: { top: "#ff9ad5", topD: "#e57fbc", bot: "#2a2f66", botD: "#232858", skin: "#8d5a3c", hair: "#1a1020", shoe: "#fff" }, p: "cross" },
  { x: 1470, st: { top: "#8fd0ff", topD: "#74b6e6", bot: "#2a2f66", botD: "#232858", skin: "#f0c8a8", hair: "#6b3d1e", shoe: "#fff" }, p: "idle" }];
const heroC = track([[41.18, "idle"], [41.59, "pointR", 0.14], [41.84, "cross", 0.12], [42.39, "stand", 0.2], [42.98, "stumble", 0.2], [43.39, flip(POSES.stumble), 0.18], [43.58, "fallBack", 0.14], [43.98, "crouch", 0.22], [44.38, "pointR", 0.18], [45.25, "pointR"],
  [45.38, "cross", 0.1], [46.18, "cross"], [46.79, "leanL", 0.16], [47.4, "leanL"], [47.59, flip(POSES.stumble), 0.1], [47.98, "stumble", 0.12], [48.19, "tall", 0.18], [49.3, "tall"], [49.39, "crouch", 0.08], [49.62, "idle", 0.18]]);
const cropX = (t) => 120 + 170 * arrive(t, 41.59, 0.08, outCubic) + 130 * arrive(t, 41.84, 0.08, outCubic) + 220 * arrive(t, 42.39, 0.1, outCubic);
const LAND = [49.39, 49.78, 49.98, 50.39, 50.58, 50.78], HOP = [49.78, 49.98, 50.39, 50.58, 50.78, 51.0];
const stepPos = (i) => (i < 0 ? [HX, GY] : [238 - 150 * i, GY - 46 - 130 * i]);
const TOP = stepPos(5);
const hopKeys = [[49.62, "idle"]]; HOP.forEach((h, i) => { hopKeys.push([h - 0.07, "kneeL", 0.09], [h, i % 2 ? "rockL" : "stepL", 0.07]); });
hopKeys.push([51.2, "tall", 0.16], [51.36, "write", 0.14], [52.6, "write"], [52.79, "stumble", 0.1], [53.3, "kneeR", 0.22], [53.58, "skyR", 0.08], [53.8, "crouch", 0.16], [53.98, "jump", 0.12], [54.3, "jump"], [54.38, "land", 0.08]);
const heroL = track(hopKeys);
const CAM = [[41.18, { x: 960, y: 540, z: 1 }], [47.3, { x: 960, y: 540, z: 1 }], [48.19, { x: 520, y: 600, z: 1.7 }, 0.85], [48.7, { x: 520, y: 600, z: 1.7 }], [49.3, { x: 560, y: 520, z: 1 }, 0.55], [49.5, { x: 560, y: 520, z: 1 }],
  [51.0, { x: -260, y: 150, z: 1.0 }, 1.5, smooth], [51.3, { x: -260, y: 150, z: 1.0 }], [52.3, { x: 330, y: 380, z: 0.6 }, 0.95], [53.9, { x: 330, y: 380, z: 0.6 }], [54.38, { x: 330, y: 380, z: 1.21 }, 0.48, inOut]];
const JUMP_TO = [-40, GY];
const lifeLine = (() => {
  const p = [];
  for (let i = 5; i >= 0; i--) { const s = stepPos(i); p.push([s[0] - 72, s[1] - 6], [s[0] + 72, s[1] - 6], [s[0] + 78, s[1] + 124]); }
  let x = 330; p.push([x, GY - 6]);
  for (let i = 0; i < 26; i++) { x += 60 + hash(i) * 50; p.push([x, GY - 8 - (i % 5 === 2 ? 40 + hash(i + 3) * 60 : hash(i + 9) * 14)]); }
  return p.map((q, i) => [q[0] + (hash(i * 3.3) - 0.5) * 10, q[1] + (hash(i * 5.1) - 0.5) * 8]);
})();

function Lblock(g, ox, oy) {
  g.fillStyle = C.cream; poly(g, [[ox, oy], [ox, oy - 130], [ox + 46, oy - 130], [ox + 46, oy - 46], [ox + 190, oy - 46], [ox + 190, oy]]); g.fill();
  g.fillStyle = "#cdbf9f"; g.fillRect(ox, oy - 10, 190, 10); g.fillRect(ox + 36, oy - 130, 10, 84);
}

function stage(g, t) {
  let c = camTrack(CAM, t);
  const tilt = 0.15 * (arrive(t, 52.79, 0.07, outCubic) + 0.5 * ring(t, 52.79, 20, 0.15)) * (1 - arrive(t, 53.58, 0.1, outCubic));
  const shk = bump(t, 49.39, 0.08) * 12 * Math.sin(t * 80) + LAND.slice(1).reduce((s, l) => s + bump(t, l, 0.06) * 6 * Math.sin(t * 90), 0);
  if (t > 53.9) { const j = span(t, 53.95, 54.38), k = smooth(span(t, 53.9, 54.15)); const jx = lerp(TOP[0] + 26, JUMP_TO[0], j), jy = lerp(TOP[1], JUMP_TO[1], j * j) - 170 * Math.sin(j * Math.PI) * (1 - j * 0.4); c = { ...c, x: lerp(c.x, jx, k), y: lerp(c.y, jy - 329 + 60, k) }; }
  c = { ...c, r: tilt, y: c.y + shk };
  bgGrad(g, "#0b0718", "#2b1d4f", "#231640");
  cam(g, c, () => {
    glow(g, 900, 300, 1100, "#5a35c8", 0.22);
    g.fillStyle = "#150d2a"; g.fillRect(-6000, GY, 14000, 2000);
    g.fillStyle = "rgba(160,130,255,0.4)"; g.fillRect(-6000, GY, 14000, 4);
    const leave = inCubic(span(t, 47.7, 48.6)) * 1700;
    const hp = t < 49.62 ? heroC(t) : heroL(t);
    // ---- the others, inside the frame
    if (leave < 1690) OTH.forEach((o, i) => {
      const inK = arrive(t, 41.18 + i * 0.03, 0.14, outCubic);
      const p = track([[41, o.p], [45.2 + i * 0.04, "pointL", 0.16], [45.9, "pointL"], [46.18 + i * 0.2, "open", 0.14], [46.79, "armsUp", 0.12]])(t);
      fig(g, p, o.x + (1 - inK) * 900 + leave, GY, 380, o.st);
    });
    // ---- hero position
    let hx = HX, hy = GY, sx = 1;
    if (t < 49.62) hx = HX - 40 * arrive(t, 42.98, 0.2) - 40 * arrive(t, 43.58, 0.14) + 0 * arrive(t, 44.38, 0.3) - 30 * arrive(t, 47.59, 0.1);
    else {
      let i = -1; while (i < 5 && HOP[i + 1] <= t) i++;
      let a = stepPos(i), k = 0;
      if (i < 5) { k = inOut(span(t, HOP[i + 1] - 0.16, HOP[i + 1])); const b = stepPos(i + 1); a = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 60 * Math.sin(k * Math.PI)]; }
      hx = a[0]; hy = a[1];
      if (t > 52.79) hx += 26 * arrive(t, 52.9, 0.1);
      if (t > 53.25) sx = Math.cos(TAU * inOut(span(t, 53.3, 53.58)));
      if (t > 53.9) { const j = span(t, 53.95, 54.38); hx = lerp(hx, JUMP_TO[0], j); hy = lerp(TOP[1], JUMP_TO[1], j * j) - 170 * Math.sin(j * Math.PI) * (1 - j * 0.4); }
    }
    const scars = (arrive(t, 47.59, 0.05) + arrive(t, 47.98, 0.05) + arrive(t, 48.19, 0.05)) / 3;
    const dimA = t < 41.42 ? 0 : t < 42.39 ? 0.4 : 0.8;
    const dim = dimA * (1 - span(t, 47.6, 48.3));
    const drawHero = (alpha) => { g.save(); g.translate(hx, hy); g.scale(sx * S, -S); g.globalAlpha = alpha; const j = drawPose(g, hp, HERO, { soul: 1, scars, scarColor: t < 48.19 ? "#ff3355" : C.goldL }); g.restore(); return j; };
    const mirrorHero = t >= 49.62 && t < 51.2; // faces left while climbing: poses already lean left
    // ---- L blocks
    LAND.forEach((tl, i) => {
      let off = 0, al = 1;
      if (i === 0) { if (t < 49.04) return; al = arrive(t, 49.1, 0.06); off = -430 * (1 - arrive(t, 49.39, 0.12, inQuad)) - 8 * Math.sin(t * 30) * (t < 49.27 ? 1 : 0); }
      else { if (t < tl - 0.2) return; off = -1000 * (1 - arrive(t, tl, 0.2, inQuad)); }
      g.save(); g.globalAlpha = al; Lblock(g, 120 - 150 * i, GY - 130 * i + off); g.restore();
      const d = t - tl; if (d > 0 && d < 0.35) for (let k = 0; k < 5; k++) { g.fillStyle = rgba("#d9c8ff", 0.4 * (1 - d / 0.35)); g.beginPath(); g.arc(120 - 150 * i + k * 45, GY - 130 * i - d * 60 * hash(k + i), 10 + d * 60, 0, TAU); g.fill(); }
    });
    // ---- the line he pens: the way he lived it
    if (t > 51.3) { g.lineCap = "round"; g.lineJoin = "round"; const k = inOut(span(t, 51.36, 52.25)); g.strokeStyle = rgba(C.gold, 0.35); g.lineWidth = 18; drawLine(g, lifeLine, k); g.strokeStyle = C.goldL; g.lineWidth = 6; drawLine(g, lifeLine, k); }
    const hj = drawHero(1);
    // ---- crop frame
    if (t >= 41.42 && leave < 1690) {
      const x0 = cropX(t) + leave, x1 = 1780 + leave, y0 = 150, y1 = 905;
      g.fillStyle = rgba("#05040a", dim); g.fillRect(-3000, -2000, x0 + 3000, 5000); g.fillRect(x1, -2000, 5000, 5000); g.fillRect(x0, -2000, x1 - x0, 2000 + y0); g.fillRect(x0, y1, x1 - x0, 3000);
      const pop = arrive(t, 41.42, 0.08, outBack);
      g.strokeStyle = rgba("#ffffff", 0.9 * pop); g.lineWidth = 3; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
      g.strokeStyle = rgba("#ffffff", 0.18 * pop); g.lineWidth = 1.5; g.beginPath();
      for (const f of [1 / 3, 2 / 3]) { g.moveTo(lerp(x0, x1, f), y0); g.lineTo(lerp(x0, x1, f), y1); g.moveTo(x0, lerp(y0, y1, f)); g.lineTo(x1, lerp(y0, y1, f)); } g.stroke();
      g.strokeStyle = "#ffffff"; g.lineWidth = 10; g.lineCap = "square"; const hl = 44 * pop;
      for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.beginPath(); g.moveTo(cx + dx * hl, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + dy * hl); g.stroke(); }
      const fl = bump(t, 42.39, 0.08); if (fl > 0.03) { g.fillStyle = rgba("#ffffff", 0.5 * fl); g.fillRect(x0, y0, x1 - x0, y1 - y0); }
      // outside the frame he is still there, dimmer
      if (dim > 0.5) { g.save(); g.beginPath(); g.rect(-3000, -2000, x0 + 3000, 5000); g.clip(); drawHero(0.55); g.restore(); }
      // ---- truth goes out straight, comes back as hate
      const mouth = [hx + hj.hd[0] * S + 22, hy - hj.hd[1] * S + 8];
      if (t >= 44.3 && t < 46.18) {
        const reach = arrive(t, 44.52, 0.15, outCubic), hate = arrive(t, 45.38, 0.3, inCubic), fade = 1 - 0.6 * span(t, 45.6, 46.18);
        g.lineCap = "round"; g.lineJoin = "round";
        const n = 14, pts = [];
        for (let i = 0; i <= n; i++) { const f = i / n, back = clamp((hate * n - (n - i)) ); const amp = 46 * back * (i % 2 ? 1 : -1) * (i === 0 || i === n ? 0 : 1); pts.push([lerp(mouth[0], x0 - 4, f), mouth[1] + amp + (lerp(0, 0, f))]); }
        g.strokeStyle = rgba(hate > 0.02 ? C.red : C.gold, 0.3 * fade); g.lineWidth = 26; drawLine(g, pts, reach);
        if (hate < 1) { g.strokeStyle = rgba(C.goldL, fade); g.lineWidth = 9; drawLine(g, pts.slice(0, Math.max(2, Math.round((1 - hate) * n) + 1)), reach); }
        if (hate > 0) { g.strokeStyle = rgba(C.red, fade); g.lineWidth = 9; const from = Math.max(0, Math.round((1 - hate) * n)); drawLine(g, pts.slice(from), 1); }
        const sp = bump(t, 44.52, 0.12); if (sp > 0.03) star(g, x0 - 4, mouth[1], 70 * sp + 20, "#fff6d0", sp);
        const hit = bump(t, 45.38, 0.1); if (hit > 0.03) { glow(g, mouth[0], mouth[1] + 60, 260, C.red, 0.7 * hit); }
      }
    }
    // ---- fake love: hollow hearts, louder and louder, then they break
    if (t >= 46.1 && t < 48.6) {
      OTH.forEach((o, i) => {
        const tb = 46.18 + i * 0.2, big = arrive(t, 46.79, 0.07, outCubic), a = arrive(t, tb, 0.08, outBack);
        if (a <= 0) return;
        const cx = o.x - 150 - i * 40 + leave * 0, cy = GY - 330 - i * 30 - 40 * big, s = (150 + i * 20) * a * (1 + 1.2 * big) * (1 + 0.06 * Math.sin((t - 46.79) * 40) * big);
        if (t < 47.59) {
          g.lineJoin = "round"; g.strokeStyle = "#ff4f8b"; g.lineWidth = 9; heart(g, cx, cy, s); g.stroke();
          for (let e = 1; e <= 3; e++) { const ph = ((t - 46.79) * 2.2 + e / 3) % 1; if (big > 0) { g.strokeStyle = rgba("#ff4f8b", 0.5 * (1 - ph) * big); g.lineWidth = 4; heart(g, cx, cy, s * (1 + ph * 0.8)); g.stroke(); } }
          const ck = arrive(t, 47.4, 0.08, outCubic); if (ck > 0) { g.strokeStyle = "#fff"; g.lineWidth = 4; drawLine(g, [[cx - s * 0.1, cy - s * 0.3], [cx + s * 0.08, cy - s * 0.08], [cx - s * 0.06, cy + s * 0.1], [cx + s * 0.02, cy + s * 0.38]], ck); }
        } else { // shards
          const d = t - 47.59;
          for (let k = 0; k < 16; k++) { const an = (k / 16) * TAU + hash(k + i * 20), sp = 500 + hash(k * 3 + i) * 900, px = cx + Math.cos(an) * (s * 0.4 + sp * d) - 300 * d, py = cy + Math.sin(an) * (s * 0.4 + sp * d) + 700 * d * d;
            g.save(); g.translate(px, py); g.rotate(an + d * 8); g.strokeStyle = rgba("#ff4f8b", clamp(1 - d * 1.1)); g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(0, -18, 26, 0); g.stroke(); g.restore(); }
        }
      });
    }
    // scars speak: rings from the chest
    for (const ts of [48.19, 48.5, 48.79]) { const d = t - ts; if (d > 0 && d < 0.9) { g.strokeStyle = rgba(C.goldL, 0.7 * (1 - d / 0.9)); g.lineWidth = 5; g.beginPath(); g.arc(hx, hy - 0.72 * S, 60 + d * 420, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(hx, hy - 0.72 * S, 60 + d * 420, Math.PI - 0.9, Math.PI + 0.9); g.stroke(); } }
    for (const ts of [47.59, 47.98]) { const f = bump(t, ts, 0.07); if (f > 0.03) glow(g, hx, hy - 0.7 * S, 300, C.red, 0.6 * f); }
  });
}

export function draw(g, t) {
  if (t < 41.18) film(g, t); else stage(g, t);
}
