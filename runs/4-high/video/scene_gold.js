// Scene 2 (12.8 - 25.6 s): x xxxx xxxx xx xxxx. He dances with his own shadow, counts regrets on
// the wall, is warned about applause - and then the hi-hats stop and the room goes silent.
import { scene, post, W, H, L_REAL, floorUniforms } from "./engine.js";
import { mirrorPose } from "./rig.js";
import * as ST from "./stage.js";
import * as S from "./sets.js";
import { BAR, barT, clamp, lerp, ss, easeIn, easeInOut, decay, pulses, rng, groove, place } from "./anim.js";
import { DATA } from "./data.js";
import { SANS, wallFill, wallGlow, wallTxt, wallRect, tally } from "./gfx.js";
import { g2, wg, hero, shade, heroMats, heroTrack, seg, camMix, setLight, show } from "./cast.js";

const { wx, wy, wpx, WALL } = ST;
const TALLY_SPOTS = [];
{ const r = rng(41); for (let i = 0; i < 46; i++) TALLY_SPOTS.push([(r() * 2 - 1) * 9.5, 1.3 + r() * 5.2, 0.5 + r() * 0.45, r()]); }
const FRAMES_ON_WALL = [[-8.2, 3.4, 1.7, 2.3], [-5.6, 4.6, 1.2, 1.5], [5.4, 3.2, 1.6, 2.2], [7.9, 4.9, 1.3, 1.6], [-10.6, 4.4, 1.3, 1.8], [10.3, 3.3, 1.5, 2.1]];
const HANDS = [];
{ const r = rng(77); for (let i = 0; i < 15; i++) HANDS.push({ x: (i + 0.5) / 15 + (r() - 0.5) * 0.04, s: 0.75 + r() * 0.6, ph: r(), depth: r() }); }
const COLS = [[-4.7, -3.4], [4.7, -3.4], [-7.4, -4.5], [7.4, -4.5], [-10.4, -4.9], [10.4, -4.9], [-6.2, 2.2], [6.2, 2.2]];

export function goldWall(t, level, pulse) {
  wallFill("#4a2804", "#d08618");
  const g = wg, cx = wx(0), cy = wy(1.0);
  g.save(); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 28; i++) {            // a sunburst behind the dancer
    const a0 = Math.PI + (i / 28) * Math.PI + t * 0.02, a1 = a0 + (Math.PI / 28) * 0.5;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 2600, a0, a1); g.closePath();
    g.fillStyle = `rgba(255,190,90,${0.1 + 0.05 * pulse})`; g.fill();
  }
  g.restore();
  wallGlow(0, 1.6, 6.5, "rgba(255,206,120,0.7)", 0.55 + 0.25 * pulse);
  for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(cx, cy, k * 1.55 * wpx, Math.PI, 2 * Math.PI); g.strokeStyle = "rgba(90,52,4,0.35)"; g.lineWidth = 5; g.stroke(); }
  for (const [x, y, w, h] of FRAMES_ON_WALL) {     // empty frames hanging on the wall
    wallRect(x - w / 2 - 0.12, y - h / 2 - 0.12, w + 0.24, h + 0.24, "#5a3606", 0.9);
    wallRect(x - w / 2, y - h / 2, w, h, "#ffd27a", 0.9);
    wallRect(x - w / 2 + 0.1, y - h / 2 + 0.1, w - 0.2, h - 0.2, "#2b1802", 0.92);
  }
  if (level < 1) { g.save(); g.globalAlpha = 1 - level; g.fillStyle = "#000"; g.fillRect(0, 0, WALL.cw, WALL.ch); g.restore(); }
}

export function sceneGold(t) {
  const bar = Math.floor(t / BAR + 1e-6);
  const hat = pulses(DATA.hat, t, 0.05), snare = pulses(DATA.snare, t, 0.09);
  const level = 1 - ss(22.5, 23.8, t);      // the light dies during "silence": the hits stop at 23.8
  const dark = t >= 23.8;
  goldWall(t, dark ? 0 : level, snare);
  ST.wallMat.color.setScalar(1.1);
  scene.environment = ST.ENV.gold; scene.environmentIntensity = 0.9 * level + 0.03;
  ST.floorMat.color.set("#0a0703"); floorUniforms.uReflStrength.value = 0.75; floorUniforms.uReflTint.value.set(1, 0.92, 0.75);
  setLight(ST.key, 150 * level, "#fff0d0", [3.5, 7.5, 6.5], [0, 1, 0]);
  setLight(ST.rimA, 1.3 * level, "#ffb040", [-6, 5, -5]); setLight(ST.rimB, 1.1 * level, "#ffd27a", [6, 4, -5]);
  setLight(ST.hemi, 0.5 * level + 0.02, "#ffe2a8");
  S.columns.forEach((c, i) => { c.visible = level > 0.02; c.position.set(COLS[i][0], 0, COLS[i][1]); });
  S.setDust((i, r) => {
    if (i > 260 || level <= 0.02) return null;
    const y = (r[1] * 6 + t * (0.12 + r[3] * 0.2)) % 6;
    return [(r[0] - 0.5) * 16, y, -4.5 + r[2] * 8, (0.006 + r[4] * 0.016) * (0.6 + 0.8 * hat * (i % 3 === 0 ? 1 : 0))];
  }, "#ffd98a", 1.6 * level);

  // --- the dancer and the shadow
  const pose = groove(heroTrack.at(t), t, 0.022 * Math.max(level, bar < 7 ? 1 : 0), 2, 0.012);
  show(hero, pose, L_REAL);
  heroMats.body.emissiveIntensity = 1.2 + 0.6 * snare;
  if (level > 0.02) {
    // the shadow starts as a shadow, then takes its own time and its own side
    const lag = bar === 4 ? 0.34 * ss(13.3, 15.0, t) : 0.4;
    let sp = groove(heroTrack.at(t - lag), t - lag, 0.022, 2, 0.012);
    if (bar >= 5) sp = mirrorPose(sp);
    show(shade, place(sp, bar >= 5 ? 1.0 : -1.0, WALL.z + 0.06, 0), L_REAL);
    shade.group.scale.set(2.25, 2.25, 0.02);
    shade.group.position.y = -0.1;
  }

  // --- bar 5: counting regrets on the wall, a stroke for every hit of his hand
  if (bar >= 5 && !dark) {
    const g = wg, ink = "#1c0f02";
    const fadeT = level * (1 - ss(19.0, 19.6, t));
    if (fadeT > 0) {
      g.save(); g.globalAlpha = fadeT;
      const b0 = barT(5);
      const n = ss(b0 - 0.1, b0, t) + ss(b0 + 0.3, b0 + 0.4, t) + ss(b0 + 0.7, b0 + 0.8, t) + ss(b0 + 1.1, b0 + 1.2, t) + ss(b0 + 1.45, b0 + 1.62, t);
      tally(g, wx(3.3), wy(2.0), 1.5 * wpx, n, ink, 16);
      const upTo = (t - (b0 + 1.6)) / 0.1;      // ... and then the wall fills with them
      TALLY_SPOTS.forEach(([x, y, s], i) => {
        if (Math.abs(x - 3.9) < 1.7 && y < 4.3) return;
        if (Math.abs(x) < 1.3 && y < 3.6) return;
        const k = (clamp(upTo - i * 0.8, 0, 1.6) / 1.6) * 5;
        if (k > 0) tally(g, wx(x), wy(y), s * wpx, k, ink, 9);
      });
      g.restore();
    }
  }
  // --- bar 6: "xxx'x xxxx xxxx xxxx xxx xxxxxxxx": a bar code runs across the room, then the hands
  if (bar === 6 || (bar === 7 && !dark)) {
    const b0 = barT(6);
    const wipe = ss(b0 + 1.0, b0 + 1.7, t), out = (1 - ss(barT(7, 0.2), barT(7, 0.9), t)) * level;
    if (wipe > 0 && out > 0) {
      const r = rng(9);
      let x = -11;
      while (x < 11) {
        const w = 0.06 + r() * 0.3, gap = 0.06 + r() * 0.22, h = 3.3 + 0.5 * r();
        if ((x + 11) / 22 < wipe) wallRect(x, 0.9, w, h, "#120a01", 0.93 * out);
        x += w + gap;
      }
      if (wipe >= 1) wallTxt("0 00000 00000 0", 0, 0.38, 0.42, { font: SANS, weight: 700, color: "#120a01", alpha: out, track: 22 });
    }
  }
  if (t > 21.1 && t < 23.4) {
    // clapping hands rise along the bottom edge; they stop at "silence"
    const up = ss(21.1, 21.5, t) * (1 - ss(22.25, 22.9, t));
    const clap = t < 22.2 ? Math.pow(0.5 + 0.5 * Math.cos(((t - 21.2) / 0.2) * 2 * Math.PI), 2) : 0;
    g2.save();
    for (const h of HANDS) {
      const x = h.x * W, s = h.s * 120, y = H + 60 - up * (90 + h.depth * 100) + h.depth * 30;
      const open = (1 - clap) * 30 * h.s + 6;
      g2.fillStyle = "#020201";
      for (const sgn of [-1, 1]) {
        g2.save(); g2.translate(x + sgn * open, y); g2.rotate(sgn * (0.1 + (1 - clap) * 0.16));
        g2.beginPath(); g2.roundRect(-s * 0.2, -s, s * 0.4, s * 1.5, s * 0.2); g2.fill();
        g2.beginPath(); g2.roundRect(sgn > 0 ? s * 0.14 : -s * 0.34, -s * 0.5, s * 0.2, s * 0.5, s * 0.08); g2.fill();
        g2.fillRect(-s * 0.16, s * 0.3, s * 0.32, 400);
        g2.restore();
      }
    }
    g2.restore();
  }

  // --- silence: one cone of light and nothing else
  if (t > 22.6) {
    const sp = ss(22.6, 23.8, t);
    setLight(ST.key, lerp(150 * level, 190, sp), "#fff3dc", [0, 9, 0.6], [0, 0, 0]);
    ST.key.angle = lerp(0.5, 0.2, sp); ST.key.penumbra = 0.5;
    S.aimShaft(S.shafts[0], 0, 9.5, 0.3, 0, 0, 0, 1.5, 0.5 * sp);
    heroMats.body.emissiveIntensity = lerp(1.2, 0.5, sp) + 2.2 * ss(24.9, 25.55, t);
  }

  // --- camera
  if (bar === 4) camMix([-1.9, 1.15, 7.6, -0.3, 2.1, -1.5, 34], [0.4, 1.25, 6.9, -0.3, 2.0, -1.5, 34], easeInOut(seg(t, 12.8, 16.2)));
  else if (bar === 5) camMix([2.9, 1.3, 4.9, 1.0, 1.45, -1.0, 32], [2.3, 1.25, 4.4, 1.0, 1.45, -1.0, 32], seg(t, 16.0, 19.2));
  else if (bar === 6) camMix([-1.0, 0.95, 5.4, 0, 1.45, 0, 34], [0.3, 1.0, 4.7, 0, 1.4, 0, 34], easeInOut(seg(t, 19.2, 22.4)));
  else {
    const u = easeInOut(seg(t, 22.4, 24.4)), v = easeIn(seg(t, 24.6, 25.6));
    camMix([0.3, 1.3, 5.2, 0, 1.3, 0, 34], [0, 4.6, 10.5, 0, 0.9, 0, 34], u);
    if (v > 0) camMix([0, 4.6, 10.5, 0, 0.9, 0, 34], [0, 1.2, 6.4, 0, 1.1, 0, 34], v);
  }
  post.flash = decay(t, 12.8, 0.18) * 0.9;
  post.bloom = lerp(0.6, 0.9, 1 - level); post.vignette = 0.4;
  post.exposure = 0.85;
  return { floorObjs: [ST.floor, S.shafts[0]] };
}
