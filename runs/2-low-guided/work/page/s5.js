// 67.2 - 79.17  Hook, third time: the glass is broken; trio dance; the shards rebuild one tall mirror; he steps into it.
import { C, W, H, clamp, lerp, span, inOut, inCubic, inQuad, outCubic, outBack, arrive, bump, ring, cam, camTrack, bgGrad, glow, rgba, drawLine, crackPts, TAU, hash, word, smooth, poly, HATS, hitEnv } from "./core.js";
import { track, fig, HERO, REFL, SHADOW, POSES, flip, blend, runPose, drawPose, mono } from "./rig.js";
import { mirror, shard, star } from "./props.js";

const S = 470, MX = 420, MW = 440, MH = 900;
const gapOn = (t) => { const u = (((t - 54.4) % 3.2) + 3.2) % 3.2; return u >= 0.8 && u < 1.38; };
const dance = track([[67.0, "tall"], [67.19, "open", 0.1], [67.59, "rockL", 0.14], [67.79, "rockR", 0.12], [67.99, "skyR", 0.1], [68.58, "slideR", 0.14], [68.79, "tut", 0.1], [68.99, "tutB", 0.1], [69.18, "kneeL", 0.12], [69.59, "hitDown", 0.12],
  [69.98, "skyL", 0.14], [70.38, "lowL", 0.14], [70.85, "idle", 0.25]]);
const RUNA = 70.9, STOP = 72.44;
const runClock = (t) => (t < 71.2 ? t - RUNA : t < 71.78 ? 0.3 : Math.min(t, STOP) - 71.78 + 0.3);
const scroll = (t) => (t < RUNA ? 0 : 700 * (1 - (1 - clamp(runClock(t) / 0.96)) ** 1.6));
const HXF = 35, RXF = 395;
const duet = track([[STOP, "tall", 0.16], [73.6, "tall"], [73.72, "reachR", 0.14], [74.16, "waveR", 0.16], [74.39, "rockR", 0.1], [74.6, "pointR", 0.12], [74.99, "palmR", 0.12], [77.4, "palmR"], [77.58, "stepR", 0.12], [78.18, "reachR", 0.12], [78.39, "kneeR", 0.1], [78.59, "open", 0.1], [78.79, "tall", 0.1], [79.3, "tall"]]);
const LOCK = [71.18, 71.78, 71.99, 72.18, 72.39, 72.78, 73.19];
const N = 49;
const SH = Array.from({ length: N }, (_, i) => {
  const an = hash(i) * TAU, r = 380 + hash(i + 50) * 800;
  const col = i % 7, row = Math.floor(i / 7);
  return { fx: Math.cos(an) * r * 1.25, fy: -420 + Math.sin(an) * r * 0.55, s: 34 + hash(i + 80) * 50, rot: hash(i + 20) * TAU, g: (row + col * 3) % 7,
    hx: MX - MW / 2 + (col + 0.5) * (MW / 7) + (hash(i + 5) - 0.5) * 20, hy: -(row + 0.5) * (MH / 7) + (hash(i + 6) - 0.5) * 20 };
});
const seams = Array.from({ length: 7 }, (_, i) => crackPts(MX + (hash(i * 4) - 0.5) * 300, -MH + 60 + hash(i * 9) * (MH - 200), hash(i * 5 + 2) * TAU, 420, 6, i * 13 + 100));
const CAM = [[67.19, { x: 0, y: -300, z: 1.15 }], [67.6, { x: 0, y: -340, z: 0.95 }, 0.4, outCubic], [70.8, { x: 0, y: -340, z: 0.95 }], [72.4, { x: 200, y: -400, z: 0.86 }, 1.5, smooth], [73.19, { x: 215, y: -440, z: 0.84 }, 0.5], [75.0, { x: 215, y: -440, z: 0.84 }],
  [76.2, { x: 215, y: -425, z: 2.5 }, 1.0, inOut], [77.1, { x: 215, y: -425, z: 2.5 }], [77.9, { x: 300, y: -420, z: 1.0 }, 0.7, inOut], [78.79, { x: MX, y: -450, z: 1.0 }, 0.5], [79.2, { x: MX, y: -460, z: 1.08 }, 0.4, outCubic]];

function sky(g, c, t) {
  const warm = arrive(t, 78.79, 0.1, outCubic);
  bgGrad(g, "#0c0a2a", "#3a1c66", "#b0486f");
  cam(g, c, () => {
    const sx = -scroll(t) * 0.25;
    glow(g, sx + 250, 0, 1500, "#ff9a6a", 0.45 + 0.3 * warm);
    glow(g, sx + 250, 0, 600, "#ffd9a0", 0.5 + 0.3 * warm);
    // halo ring
    g.strokeStyle = rgba(C.goldL, 0.5 + 0.5 * warm); g.lineWidth = 6 + 14 * bump(t, 78.79, 0.15); g.beginPath(); g.arc(sx + 250, -420, 600 + 40 * bump(t, 78.79, 0.2), 0, TAU); g.stroke();
    g.strokeStyle = rgba(C.goldL, 0.2); g.lineWidth = 2; g.beginPath(); g.arc(sx + 250, -420, 680, 0, TAU); g.stroke();
    const fl = g.createLinearGradient(0, 0, 0, 500); fl.addColorStop(0, "#3d1746"); fl.addColorStop(1, "#12071c");
    g.fillStyle = fl; g.fillRect(-6000, 0, 12000, 1500);
    g.fillStyle = "rgba(255,200,150,0.55)"; g.fillRect(-6000, 0, 12000, 3);
    for (let i = 0; i < 14; i++) { const x = ((i * 310 - scroll(t)) % 4340 + 4340) % 4340 - 2170; g.fillStyle = "rgba(255,190,140,0.12)"; g.fillRect(x, 40 + (i % 4) * 46, 200, 5); }
  });
}
function outlined(g, p, x, y, s, k = 1, skew = 0) { // ink figure with a gold edge so it reads on the dark sky
  for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) { g.save(); g.translate(x + dx, y + dy); g.transform(1, 0, skew, 1, 0, 0); g.scale(s, -s * k); drawPose(g, p, mono(C.gold)); g.restore(); }
  g.save(); g.translate(x, y); g.transform(1, 0, skew, 1, 0, 0); g.scale(s, -s * k); drawPose(g, p, SHADOW); g.restore();
}

export function draw(g, t) {
  let c = camTrack(CAM, t);
  const sk = bump(t, 67.19, 0.1) * 16 + bump(t, 73.19, 0.08) * 10 + bump(t, 78.59, 0.08) * 10 + bump(t, 78.79, 0.1) * 14;
  c = { ...c, x: c.x + sk * Math.cos(t * 70), y: c.y + sk * Math.sin(t * 85) };
  sky(g, c, t);
  const frozen = gapOn(t) && t > 71 && t < 72;
  const hpDance = dance(t);
  const hp = t < RUNA ? hpDance : t < STOP - 0.16 ? runPose(runClock(t) * TAU * 2.5 + 0.4) : t < 73.3 ? blend(runPose(runClock(STOP) * TAU * 2.5 + 0.4), POSES.tall, arrive(t, STOP, 0.16)) : duet(t);
  const built = arrive(t, 73.19, 0.06);
  const into = arrive(t, 78.18, 0.12, outCubic) * 0.5 + arrive(t, 78.59, 0.12, outCubic) * 0.5;
  const hx = t < 73.3 ? 0 : lerp(lerp(0, HXF, arrive(t, 74.99, 1.2, smooth)), MX, into);
  const rx = lerp(RXF, MX, into);
  const gold = arrive(t, 78.79, 0.1, outCubic);
  let hat = 0; for (const h of HATS) { if (h > t) break; if (t - h < 0.3) hat = Math.max(hat, Math.exp(-(t - h) / 0.1)); }
  let hidx = 0; while (hidx < HATS.length && HATS[hidx] <= t) hidx++;
  cam(g, c, () => {
    // ---- shards: burst, drift, then lock into the tall mirror in groups on the hits
    const burst = outCubic(span(t, 67.19, 67.95));
    const tf = frozen ? 71.2 : t;
    if (built < 1) SH.forEach((s, i) => {
      const lk = arrive(t, LOCK[s.g], 0.3, inCubic);
      const drift = [Math.sin(tf * 0.7 + i) * 26, Math.cos(tf * 0.9 + i * 2) * 20];
      const fx = s.fx * burst + drift[0] - scroll(t) * 0.5 * (1 - lk), fy = lerp(-420, s.fy, burst) + drift[1];
      const x = lerp(fx, s.hx, lk), y = lerp(fy, s.hy, lk), tw = (hidx * 31 + i * 7) % N < 6 ? hat : 0;
      shard(g, x, y, s.s * (1 + 0.25 * tw) * lerp(1, 1.5, lk), lerp(s.rot + tf * (0.4 + hash(i) * 0.6), 0, lk), i * 9, tw > 0.2 ? "#ffffff" : "#9ff3ea", clamp(burst * 3));
      if (tw > 0.3) star(g, x, y, 26 * tw, "#fff", tw);
    });
    for (const l of LOCK) { const b = bump(t, l, 0.1); if (b > 0.04 && t < 73.3) glow(g, MX, -MH / 2, 500, C.teal, 0.25 * b); }
    // ---- trio: shadow (left) and reflection (right)
    if (t < 70.9) {
      const drop = arrive(t, 70.38, 0.12, inQuad);
      outlined(g, hpDance, lerp(-340, 0, drop), 0, S * 0.94, lerp(1, -0.3, drop), 0.5 * drop);
      const rise = inQuad(span(t, 69.98, 70.5));
      const rp = track([[69.6, flip(hpDance)], [69.9, "crouch", 0.16], [70.05, "jump", 0.1]])(t);
      if (rise < 1) fig(g, t < 69.6 ? flip(hpDance) : rp, 340, -900 * rise, S * 0.94, REFL, { alpha: 1 - span(t, 70.3, 70.5) });
    } else if (t < 78.7) { // his shadow on the floor; it grows long when he stands tall
      const long = 1 + 0.6 * arrive(t, 72.96, 0.07, outBack) + 0.6 * arrive(t, 73.18, 0.07, outBack) + 0.7 * arrive(t, 73.4, 0.07, outBack);
      g.save(); g.globalAlpha = 0.75 * (1 - into); g.translate(hx, 0); g.transform(1, 0, -0.9, 1, 0, 0); g.scale(S, S * 0.3 * long); drawPose(g, hp, SHADOW); g.restore();
    }
    // ---- the tall mirror
    if (built > 0) {
      const fl = bump(t, 73.19, 0.12) + bump(t, 73.39, 0.1) * 0.7 + bump(t, 76.79, 0.2) * 0.8;
      glow(g, MX, -MH / 2, 900, gold > 0 ? C.gold : C.teal, 0.2 + 0.25 * fl + 0.4 * gold);
      const rip = [78.18, 78.59];
      mirror(g, MX, 0, MW, MH, { lit: 1, fw: 14, c1: gold > 0.5 ? "#c9871c" : "#2a8fa6", c2: gold > 0.5 ? "#8a4f12" : "#0e3a4a", c3: gold > 0.5 ? "#5a300a" : "#0a2634",
        cracks: seams.map((p, i) => ({ pts: p, k: 1, color: C.goldL, w: 4 + 3 * fl })) }, () => {
        const rs = S * lerp(1, 1.62, gold);
        if (into < 1) fig(g, t < 73.6 ? POSES.tall : flip(duet(t)), rx, -4, S, REFL, { eyes: arrive(t, word("see", 76), 0.1), eyeColor: C.goldL });
        if (into > 0) { // he is inside the glass now
          g.save(); g.beginPath(); g.rect(MX - MW / 2, -2000, MW, 2100); g.clip();
          fig(g, hp, hx, -4, rs, HERO, { scars: 1, soul: 1, eyes: 1, alpha: 1 });
          g.restore();
        }
        for (const r of rip) { const d = t - r; if (d > 0.11 && d < 0.6) for (let k = 0; k < 3; k++) { g.strokeStyle = rgba("#ffffff", 0.7 * (1 - d / 0.6)); g.lineWidth = 4; g.beginPath(); g.ellipse(MX - MW / 2 + 40, -340, (d - k * 0.05) * 500, (d - k * 0.05) * 900, 0, 0, TAU); if (d - k * 0.05 > 0) g.stroke(); } }
      });
      if (fl > 0.05) { g.fillStyle = rgba("#ffffff", 0.2 * fl); g.beginPath(); g.roundRect(MX - MW / 2, -MH, MW, MH, [MW / 2, MW / 2, 6, 6]); g.fill(); }
    }
    // ---- hero (the part of him still outside the glass)
    if (into < 1) {
      g.save(); if (into > 0) { g.beginPath(); g.rect(-5000, -3000, 5000 + MX - MW / 2, 6000); g.clip(); }
      fig(g, hp, hx, 0, S, HERO, { scars: 1, soul: 1, eyes: t > 75.4 ? arrive(t, word("see", 76), 0.1) : 0, eyeColor: C.goldL });
      g.restore();
    }
    // palms meet
    const pm = bump(t, 74.99, 0.25); if (pm > 0.03) { glow(g, 215, -395, 160, C.goldL, 0.8 * pm); star(g, 215, -395, 50 * pm, "#fff", pm); }
    // gold burst at the end
    if (gold > 0) for (let i = 0; i < 26; i++) { const an = (i / 26) * TAU, d = t - 78.79; g.strokeStyle = rgba(C.goldL, 0.7 * clamp(1 - d * 1.2)); g.lineWidth = 6; g.beginPath(); g.moveTo(MX + Math.cos(an) * (300 + d * 1500), -450 + Math.sin(an) * (300 + d * 1500)); g.lineTo(MX + Math.cos(an) * (380 + d * 2100), -450 + Math.sin(an) * (380 + d * 2100)); g.stroke(); }
  });
  const f = bump(t, 67.19, 0.09); if (f > 0.02) { g.fillStyle = rgba("#ffffff", 0.9 * f); g.fillRect(0, 0, W, H); }
}
