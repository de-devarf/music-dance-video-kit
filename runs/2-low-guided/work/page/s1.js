// 0.0 - 12.8  Hook, first time: the mirror room, the run, the tall mirror, into the eye.
import { C, W, H, clamp, lerp, span, inOut, inCubic, inQuad, outCubic, arrive, bump, ring, cam, camTrack, bgGrad, glow, rgba, crackPts, drawLine, TAU, hash, word, env, smooth } from "./core.js";
import { track, fig, HERO, REFL, SHADOW, POSES, flip, runPose, solve, blend, mono } from "./rig.js";
import { mirror } from "./props.js";
import { poly } from "./core.js";
import { roomBG, cam2 } from "./s2.js";

const S = 430, HX = -330, MX = 330;
const tRise = word("rise", 2), tFall = word("fall", 2.9), tWho = word("who", 2);
const heroA = track([[0, "idle"], [1.02, "reachR", 0.42], [1.98, "idle", 0.3], [tWho, "pointR", 0.2], [tRise, "lookUp", 0.16], [tFall, "lookDown", 0.14], [3.3, "lookDown"], [3.5, "stumbleL", 0.16]]);
const RUN0 = 3.5, STOP = 5.42;
const runDist = (t) => { const v = 620; if (t < RUN0) return 0; if (t < 5.06) return v * (t - RUN0); const k = span(t, 5.06, STOP); return v * (5.06 - RUN0) + v * (STOP - 5.06) * (k - k * k / 2); };
const heroX = (t) => HX - runDist(t);
const HX2 = heroX(9);
const heroB = track([[STOP, "tall", 0.16], [6.5, "lookUp", 0.3], [7.36, "pointUpR", 0.22], [7.6, "lookUp", 0.12], [7.72, "pointUpR", 0.1], [8.6, "lookUp", 0.4]]);
const GX = HX2 - 440, GS = 930, GW = 480, GH = 1070;
const gBow = { ...POSES.lookDown, hip: [-0.1, 0.47], lean: 0.46, head: 0.3, hL: [0.02, -0.26], hR: [0.1, -0.24], fL: [-0.16, 0.035], fR: [0.02, 0.035] };
const giant = track([[6.2, "tall"], [7.72, "tall"], [8.5, gBow, 0.7]]);
const jb = solve(gBow);
const eyeLocal = (() => { const a = -jb.ha, ex = 0.035, ey = -0.012; return [jb.hd[0] + ex * Math.cos(a) - ey * Math.sin(a), jb.hd[1] + ex * Math.sin(a) + ey * Math.cos(a)]; })();
const EYE = [GX + eyeLocal[0] * GS, -10 - eyeLocal[1] * GS];
const HEAD = [GX + jb.hd[0] * GS + 120, -10 - jb.hd[1] * GS + 60];
const CAM = [[0, { x: 30, y: -400, z: 1.22 }], [3.45, { x: 30, y: -400, z: 1.22 }], [5.35, { x: HX2 + 150, y: -370, z: 1.1 }, 1.9, smooth], [6.2, { x: HX2 - 200, y: -520, z: 0.8 }, 0.85], [8.25, { x: HX2 - 200, y: -520, z: 0.8 }],
  [9.0, { x: HEAD[0], y: HEAD[1], z: 2.4 }, 0.75], [9.86, { x: EYE[0], y: EYE[1], z: 190 }, 0.62, inCubic]];
const floorCrack = (() => { const pts = [[MX - 215, -4]]; let x = MX - 215; let i = 0; while (x > HX2 - 205) { x -= 30 + hash(i) * 50; pts.push([x, -6 + (hash(i + 40) - 0.5) * 30]); i++; } pts.push([HX2 - 205, -10]); return pts; })();
const cracks1 = [crackPts(MX - 40, -420, 2.2, 330, 6, 3), crackPts(MX - 40, -420, -0.4, 240, 5, 9), crackPts(MX - 40, -420, 1.1, 300, 6, 17), crackPts(MX - 40, -420, -2.2, 260, 5, 23)];
const gCracks = [crackPts(GX - 60, -700, 0.9, 500, 8, 31), crackPts(GX + 120, -300, -2.4, 420, 7, 37), crackPts(GX - 150, -160, -1.0, 380, 6, 41)];

function room(g, c, t) {
  bgGrad(g, C.night0, C.night1, "#0c0e22");
  cam(g, c, () => {
    // wall panels + floor
    g.fillStyle = "#0b0d1e"; g.fillRect(-4000, 0, 8000, 900);
    g.strokeStyle = "rgba(120,130,220,0.08)"; g.lineWidth = 3;
    for (let x = -3200; x < 1600; x += 260) { g.beginPath(); g.moveTo(x, -1400); g.lineTo(x, 0); g.stroke(); }
    const fl = g.createLinearGradient(0, 0, 0, 300); fl.addColorStop(0, "#1a1d45"); fl.addColorStop(1, "#0b0d1e"); g.fillStyle = fl; g.fillRect(-4000, 0, 8000, 300);
    g.fillStyle = "rgba(99,224,212,0.10)"; poly(g, [[110, 0], [550, 0], [760, 300], [-100, 300]]); g.fill();
    g.strokeStyle = "rgba(140,150,240,0.25)"; g.lineWidth = 4; g.beginPath(); g.moveTo(-4000, 0); g.lineTo(4000, 0); g.stroke();
  });
}

export function draw(g, t) {
  if (t >= 10.02) return voidScene(g, t);
  const c = camTrack(CAM, t);
  room(g, c, t);
  const hx = heroX(t);
  cam(g, c, () => {
    // --- first mirror
    const lit = clamp(0.45 * (t >= 0 ? 1 : 0) + 0.55 * (t >= 0.22 ? 1 : 0) - 0.25 * bump(t, 0, 0.08) * (t < 0.22 ? 1 : 0)) * (1 - 0.15 * bump(t, 0.22, 0.1));
    const fr = arrive(t, 1.02, 0.4, outCubic);
    glow(g, MX, -420, 620, C.teal, 0.1 * lit);
    const ck = cracks1.map((p, i) => ({ pts: p, k: arrive(t, [3.26, 3.6, 4.16, 4.58][i] + 0.06, 0.1, outCubic) }));
    mirror(g, MX, -18, 440, 790, { lit, frame: 0.25 + 0.75 * fr, cracks: ck }, () => {
      const hp = heroA(t);
      if (t < tWho) fig(g, hp, MX, -8, S, REFL, { mirror: true });
      else {
        const sp = arrive(t, tWho + 0.14, 0.14, outCubic) * 78;
        // the one that rises
        const up = track([[tWho, flip(hp)], [tRise - 0.06, "crouch", 0.18], [tRise + 0.1, "armsUp", 0.12]])(t);
        fig(g, up, MX + sp, -8 - 1100 * inQuad(span(t, tRise - 0.02, tRise + 0.42)), S, mono("#aef6ee"), {});
        // the one that falls
        const dn = track([[tWho, flip(hp)], [tFall - 0.05, "stand", 0.2], [tFall + 0.12, "fallBack", 0.14]])(t);
        fig(g, dn, MX - sp, -8 + 950 * inQuad(span(t, tFall, tFall + 0.4)), S, mono("#1f8088"), {});
      }
    });
    // --- crack running along the floor after him
    g.lineCap = "round"; g.lineJoin = "round";
    const fk = span(t, 3.3, 5.5);
    g.strokeStyle = rgba("#dffcff", 0.85); g.lineWidth = 3.5; drawLine(g, floorCrack, fk);
    for (let i = 3; i < floorCrack.length - 2; i += 3) { // side splinters
      const k = clamp((fk * floorCrack.length - i) * 0.6); if (k <= 0) continue;
      const p = floorCrack[i]; g.lineWidth = 2; drawLine(g, crackPts(p[0], p[1], -1.2 - hash(i) * 0.9, 70 + hash(i + 5) * 70, 3, i), k);
    }
    // --- tall mirror made by the cracks
    const f2 = 0.34 * arrive(t, 5.72, 0.14, outCubic) + 0.33 * arrive(t, 5.98, 0.12, outCubic) + 0.33 * arrive(t, 6.18, 0.1, outCubic);
    if (f2 > 0) {
      const lit2 = clamp(arrive(t, 6.3, 0.12) * 0.5 + (t >= 6.5 ? 0.25 : 0) + (t >= 6.96 ? 0.25 : 0)) * (1 - 0.3 * bump(t, 6.5, 0.07) - 0.3 * bump(t, 6.96, 0.07) * 0);
      glow(g, GX, -560, 900, C.teal, 0.12 * lit2);
      const gold = arrive(t, 6.5, 0.2);
      mirror(g, GX, -10, GW, GH, { lit: lit2, frame: f2, frameColor: gold > 0.5 ? C.gold : "#dffcff", fw: 16, cracks: gCracks.map((p) => ({ pts: p, k: lit2 })) }, () => {
        if (lit2 > 0) fig(g, giant(t), GX, -6, GS, REFL, { alpha: clamp(lit2 * 1.4), eyes: arrive(t, word("see", 8.5), 0.12), eyeColor: C.gold });
      });
    }
    // --- hero
    if (t < RUN0) fig(g, heroA(t), HX, 0, S, HERO);
    else if (t < STOP - 0.16) fig(g, runPose((t - RUN0) * TAU * 2.5 + 0.6), hx, 0, S, HERO, { mirror: true });
    else fig(g, blend(flip(runPose((STOP - 0.16 - RUN0) * TAU * 2.5 + 0.6)), flip(heroB(t)), arrive(t, STOP, 0.16)), hx, 0, S, HERO);
    // dust puffs at foot strikes
    if (t > RUN0 && t < STOP) for (let k = 0; k < 9; k++) { const ts = RUN0 + 0.1 + k * 0.2, a = t - ts; if (a > 0 && a < 0.4) { g.fillStyle = rgba("#aab4ff", 0.25 * (1 - a / 0.4)); g.beginPath(); g.arc(heroX(ts) + 40 + a * 90, -8 - a * 40, 8 + a * 50, 0, TAU); g.fill(); } }
  });
  // --- into the eye: gold iris takes the screen, then the pupil opens
  const ga = span(t, 9.55, 9.84);
  if (ga > 0) {
    g.save(); g.globalAlpha = ga;
    const gr = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 1200);
    gr.addColorStop(0, C.goldL); gr.addColorStop(0.5, C.gold); gr.addColorStop(1, C.amber);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = rgba(C.amber, 0.5); g.lineWidth = 5;
    for (let i = 0; i < 70; i++) { const a = (i / 70) * TAU + hash(i) * 0.08, r0 = 200 + hash(i + 3) * 120, r1 = 700 + hash(i + 7) * 500; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); g.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); g.stroke(); }
    g.restore();
    const pr = 30 + 150 * span(t, 9.7, 9.86) + 1300 * inCubic(span(t, 9.86, 10.02));
    g.fillStyle = "#05060c"; g.beginPath(); g.arc(W / 2, H / 2, pr * ga, 0, TAU); g.fill();
  }
}

// 10.0 - 12.8: alone inside the pupil, standing on a surface; two stomps; gold floods in.
const SY = 640, VS = 230;
const voidHero = track([[10.0, "stand"], [10.6, "lookDown", 0.3], [11.0, "stompPrep", 0.2], [11.18, "stomp", 0.09], [11.72, flip(POSES.stompPrep), 0.25], [11.98, flip(POSES.stomp), 0.09], [12.45, "tall", 0.3], [12.78, "idle", 0.2]]);
function voidScene(g, t) {
  g.fillStyle = "#05060c"; g.fillRect(0, 0, W, H);
  const a0 = span(t, 10.0, 10.3);
  const below = g.createLinearGradient(0, SY, 0, H); below.addColorStop(0, rgba("#232a6a", 0.9 * a0)); below.addColorStop(1, rgba("#0b0e2a", a0));
  const lineK = arrive(t, 10.9, 0.34, outCubic);
  g.fillStyle = below; g.fillRect(W / 2 - 960 * lineK, SY, 1920 * lineK, H - SY);
  glow(g, W / 2, SY - 120, 520, "#3d4bd0", 0.25 * a0);
  // ripples from the two low hits
  for (const [th, amp] of [[11.18, 0.7], [11.98, 1]]) {
    const a = t - th; if (a < 0) continue;
    for (let k = 0; k < 3; k++) { const aa = a - k * 0.09; if (aa < 0) continue; const rx = 60 + aa * 950 * amp; g.strokeStyle = rgba(C.teal, 0.8 * Math.exp(-aa * 1.8)); g.lineWidth = 5 - k; g.beginPath(); g.ellipse(W / 2 + 14, SY, rx, rx * 0.16, 0, 0, TAU); g.stroke(); }
  }
  g.strokeStyle = rgba(C.teal, 0.9); g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 960 * lineK, SY); g.lineTo(W / 2 + 960 * lineK, SY); g.stroke();
  const p = voidHero(t);
  // reflection under the surface turns into a shadow
  const ink = span(t, 11.98, 12.4);
  const wob = 1 + 0.06 * ring(t, 11.18, 30, 0.2) + 0.1 * ring(t, 11.98, 30, 0.25);
  g.save(); g.translate(W / 2, SY); g.scale(VS, VS * 0.92 * wob); g.globalAlpha = a0 * lerp(0.4, 0.95, ink);
  import_drawPose(g, p, ink > 0.5 ? SHADOW : mono("#4fd0c8"));
  g.restore();
  fig(g, p, W / 2, SY, VS, HERO, { alpha: a0 });
  // gold floods outward from his feet
  const fl = inCubic(span(t, 12.3, 12.8));
  if (fl > 0) {
    g.save(); g.beginPath(); g.arc(W / 2, SY, 20 + 1250 * fl, 0, TAU); g.clip();
    roomBG(g, cam2(12.8), 12.8);
    cam(g, cam2(12.8), () => { shadowOnFloor(g, p, -130, 0, 430); fig(g, p, -130, 0, 430, HERO); });
    g.restore();
    g.strokeStyle = rgba(C.goldL, 0.9 * (1 - fl)); g.lineWidth = 8; g.beginPath(); g.arc(W / 2, SY, 20 + 1250 * fl, 0, TAU); g.stroke();
  }
}
import { drawPose as import_drawPose } from "./rig.js";
import { shadowOnFloor } from "./s2.js";
