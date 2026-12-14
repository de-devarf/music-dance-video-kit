// 54.4 - 67.2  Hook, second time: the row of mirrors, the run, ten feet tall, the hand mirror, the eye, the cracks.
import { C, W, H, clamp, lerp, span, inOut, inCubic, inQuad, outCubic, outBack, arrive, bump, ring, cam, camTrack, bgGrad, glow, rgba, drawLine, crackPts, TAU, hash, word, smooth, poly, HATS, hitEnv } from "./core.js";
import { track, fig, HERO, REFL, POSES, flip, blend, runPose, solve } from "./rig.js";
import { mirror, eye, star } from "./props.js";

const S0 = 520, MW = 300, MH = 640, MBY = -70;
const gap = (t) => { const u = (((t - 54.4) % 3.2) + 3.2) % 3.2; return smooth(span(u, 0.8, 0.85)) * (1 - smooth(span(u, 1.33, 1.38))); };
const danceA = track([[54.2, "jump"], [54.38, "land", 0.08], [54.8, "hitDown", 0.16], [55.18, "open", 0.12], [55.79, "slideL", 0.14], [55.98, "tut", 0.1], [56.18, "tutB", 0.1], [56.39, "kickR", 0.12], [56.78, "rockR", 0.14], [57.19, "skyR", 0.12], [57.59, "hitDown", 0.12], [57.92, "idle", 0.16]]);
const RUN0 = 57.99, RUN1 = 59.82;
const runClock = (t) => (t < 58.4 ? t - RUN0 : t < 58.98 ? 0.41 : Math.min(t, RUN1) - 58.98 + 0.41); // seconds actually run (frozen in the gap)
const scroll = (t) => (t < RUN0 ? 0 : 1200 * (1 - (1 - clamp(runClock(t) / 1.25)) ** 1.5));
const grow = (t) => 1 + 0.5 * arrive(t, 60.1, 0.08, outBack) + 0.6 * arrive(t, 60.38, 0.08, outBack) + 0.7 * arrive(t, 60.62, 0.08, outBack);
const F = 0.035;
const GRAB = { ...POSES.lowR, hip: [0.08, 0.34], lean: 0.35, head: 0.2, fL: [-0.2, F], fR: [0.22, F], hR: [0.115, -0.34], eR: -1, hL: [-0.24, 0.02], eL: 1 };
const HOLD = { ...POSES.tall, hR: [0.25, 0.1], eR: -1, head: 0.12, hL: [-0.2, -0.22] };
const ACC = { ...HOLD, hL: [0.1, 0.12], eL: 1, lean: 0.05 };
const big = track([[59.82, "tall", 0.14], [60.9, "tall"], [61.36, GRAB, 0.3], [61.74, HOLD, 0.26], [62.18, ACC, 0.14], [62.3, HOLD, 0.08], [62.39, ACC, 0.07], [63.0, HOLD, 0.3]]);
const SG = S0 * 2.8;
const jH = solve(HOLD);
const HELD = [jH.haR[0] * SG + 60, -jH.haR[1] * SG - 90]; // centre of the held mirror
const CAM = [[54.38, { x: 0, y: -340, z: 1 }], [59.9, { x: 0, y: -340, z: 1 }], [60.7, { x: 0, y: -640, z: 0.5 }, 0.75], [61.2, { x: 0, y: -640, z: 0.5 }], [61.74, { x: 80, y: -800, z: 0.52 }, 0.5], [62.5, { x: 80, y: -800, z: 0.52 }],
  [63.4, { x: HELD[0] - 40, y: HELD[1], z: 1.25 }, 0.8], [64.5, { x: HELD[0] - 40, y: HELD[1], z: 1.25 }], [65.39, { x: HELD[0], y: HELD[1] - 10, z: 3.3 }, 0.75, inOut]];
const CR = [65.39, 65.58, 65.78, 65.99, 66.39, 66.58, 66.78, 66.99];
const CRP = CR.map((_, i) => { const x = (hash(i * 3.3) - 0.5) * 240, y = (hash(i * 5.7 + 1) - 0.5) * 460; return { x, y, lines: [0, 1, 2, 3, 4].map((k) => crackPts(x, y, (k / 5) * TAU + hash(i + k), 150 + hash(i * 7 + k) * 190, 5, i * 10 + k)) }; });

function stageBG(g, c, t) {
  bgGrad(g, "#05071a", "#1a2466", "#0a0d2a");
  cam(g, c, () => {
    for (let i = -3; i <= 3; i++) { // light cones
      const x = i * 400 - (scroll(t) * 0.5) % 400, gr = g.createLinearGradient(0, -1500, 0, 0);
      gr.addColorStop(0, "rgba(120,200,255,0.16)"); gr.addColorStop(1, "rgba(120,200,255,0)");
      g.fillStyle = gr; poly(g, [[x - 30, -1500], [x + 30, -1500], [x + 260, 0], [x - 260, 0]]); g.fill();
    }
    const fl = g.createLinearGradient(0, 0, 0, 400); fl.addColorStop(0, "#232c78"); fl.addColorStop(1, "#090b22");
    g.fillStyle = fl; g.fillRect(-6000, MBY + 40, 12000, 1200);
    g.fillStyle = "rgba(150,190,255,0.5)"; g.fillRect(-6000, MBY + 40, 12000, 3);
  });
}

export function draw(g, t) {
  let c = camTrack(CAM, t);
  const sk = bump(t, 54.38, 0.08) * 14 + bump(t, 60.79, 0.1) * 18 + CR.reduce((s, h) => s + bump(t, h, 0.05) * 5, 0);
  c = { ...c, y: c.y + sk * Math.sin(t * 85), x: c.x + sk * 0.5 * Math.cos(t * 70) };
  stageBG(g, c, t);
  const sc = scroll(t), gp = gap(t), gr = grow(t), S = S0 * gr;
  const running = t >= RUN0 && t < RUN1 - 0.12;
  const hp = t < RUN0 ? danceA(t) : running ? runPose(runClock(t) * TAU * 2.5 + 0.5) : t < 60 ? blend(runPose(runClock(RUN1) * TAU * 2.5 + 0.5), POSES.tall, arrive(t, RUN1, 0.14)) : big(t);
  const held = t >= 61.3;
  let heroJ;
  cam(g, c, () => {
    // ---- mirrors on the wall
    const first = Math.floor((sc - 1500) / 400), LIT = { "-1": 54.38, "1": 54.8, "-2": 55.18, "2": 55.4 };
    const nk = [58.99, 59.39, 59.58].filter((x) => x <= t).length;
    for (let k = first; k < first + 9; k++) {
      if (k === 0) continue;
      const x = k * 400 - sc;
      if (held && k === 4) continue; // the one he picks up
      const lt = LIT[k] ?? 0, lit = (t >= lt ? 1 : 0) * (1 - 0.85 * gp) * (t < lt + 0.3 ? 1 - 0.4 * bump(t, lt, 0.06) : 1);
      const up = (k % 2 ? -150 : 0) * arrive(t, 57.19, 0.09, outBack) * (1 - arrive(t, 57.95, 0.14)) + (k % 2 ? 0 : 130) * arrive(t, 57.59, 0.09, outBack) * (1 - arrive(t, 57.95, 0.14));
      const flaws = Math.max(0, k - 2) + nk;
      const cks = []; for (let q = 0; q < Math.min(flaws, 6); q++) cks.push({ pts: crackPts(x + (hash(k * 9 + q) - 0.5) * 160, MBY + up - 120 - hash(k + q * 4) * 400, hash(k * 3 + q) * TAU, 260, 5, k * 20 + q), k: q >= flaws - nk && nk > 0 ? arrive(t, [58.99, 59.39, 59.58][Math.min(2, q - (flaws - nk))] + 0.05, 0.08, outCubic) : 1 });
      mirror(g, x, MBY + up, MW, MH, { lit, cracks: cks, fw: 10 }, () => {
        if (lit <= 0.1) return;
        const delay = Math.abs(k) >= 2 && t < RUN0 ? 0.2 : 0;
        let p = t - delay < RUN0 ? danceA(t - delay) : running || t < RUN1 ? runPose(runClock(t) * TAU * 2.5 + 0.5 + k) : POSES.tall;
        if (t >= 57.15 && t < 57.95) p = k % 2 ? blend(p, POSES.armsUp, arrive(t, 57.19, 0.1)) : blend(p, POSES.crouch, arrive(t, 57.59, 0.1));
        fig(g, p, x, MBY + up - 10, 400, REFL, { mirror: t < RUN0 && k < 0, alpha: lit });
      });
    }
    // ---- hero
    if (t > 60.7) { const d = t - 60.79; if (d > 0 && d < 0.7) { g.strokeStyle = rgba(C.goldL, 0.8 * (1 - d / 0.7)); g.lineWidth = 10; g.beginPath(); g.ellipse(0, 10, 200 + d * 1700, 30 + d * 180, 0, 0, TAU); g.stroke(); } }
    const scars = arrive(t, 60.1, 0.1);
    // held mirror (behind the arm)
    const drawHeld = () => {
      const j = solve(hp), hx = j.haR[0] * S, hy = -j.haR[1] * S;
      const k = arrive(t, 61.36, 0.05), mx = lerp(1600 - sc, hx + 60, k), my = lerp(MBY - MH / 2, hy - 90, k);
      g.save(); g.translate(mx, my); g.rotate(0.06 * Math.sin(t * 3) * (t < 63 ? 1 : 0));
      const open = arrive(t, 63.4, 0.16, outBack) * (1 - 0.9 * bump(t, 64.24, 0.07));
      const n = CR.filter((x) => x <= t).length;
      const cks = []; CRP.forEach((cp, i) => cp.lines.forEach((l) => cks.push({ pts: l, k: arrive(t, CR[i] + 0.04, 0.06, outCubic), w: 2.2 })));
      mirror(g, 0, MH / 2, MW, MH, { lit: 1, fw: 10, cracks: cks, c1: "#2a8fa6" }, () => {
        if (open > 0) eye(g, 0, 0, 250, open, { pupil: 0.5 - 0.04 * n, lx: -0.3 + 0.3 * Math.sin(t * 2), i0: C.goldL, i1: C.gold, inPupil: (ix, iy, pr) => { fig(g, danceA(55 + ((t * 1) % 2.8)), ix, iy + pr * 0.75, pr * 1.5, HERO); } });
        CRP.forEach((cp, i) => { const b = bump(t, CR[i], 0.09); if (b > 0.03) star(g, cp.x, cp.y, 60 * b + 10, "#ffffff", b); });
      });
      g.restore();
    };
    if (held) drawHeld();
    heroJ = fig(g, hp, 0, 0, S, HERO, { scars, soul: 1 });
  });
  // gap: everything but him goes dim
  if (gp > 0 && t < 59.9) { g.fillStyle = rgba("#02030a", 0.25 * gp); g.fillRect(0, 0, W, H); }
  const f = bump(t, 54.38, 0.06); if (f > 0.03) { g.fillStyle = rgba("#cfe6ff", 0.5 * f); g.fillRect(0, 0, W, H); }
}
