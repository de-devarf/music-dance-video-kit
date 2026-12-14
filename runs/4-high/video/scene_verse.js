// Scene 3 (25.6 - 54.4 s): the verse at full beat - what he has seen. One picture per line:
// kings falling, crowns traded xxx x xxx-xxxxxx number, a prayer, the cage, the movie whose credits
// never roll, the crop frame, truth stamped as hate and hollow hearts, and the four L blocks that
// build a mirror frame. Then the break: he pins it, and pivots.
// In the silence inside every bar (0.8 - 1.4 s after the bar line) the picture flips to the other
// side of the glass: mirrored, cold, and it is the reflection who holds the pose.
import { scene, post, W, H, L_REAL, L_MIRROR, floorUniforms } from "./engine.js";
import { P } from "./rig.js";
import * as ST from "./stage.js";
import * as S from "./sets.js";
import { BAR, barT, clamp, lerp, ss, smooth, easeOut, easeIn, easeInOut, easeOutBack, easeOutExpo, decay, pulses, envAt, rng, hash, Track, groove, place } from "./anim.js";
import * as CH from "./choreo.js";
import { DATA } from "./data.js";
import { C, DISPLAY, SANS, txt, wallFill, wallGlow, wallTxt, wallRect, wallLine, heartPath } from "./gfx.js";
import { g2, wg, hero, twin, heroMats, twinMats, heroTrack, seg, cam, camMix, setLight, show, pop } from "./cast.js";

const { wx, wy, wpx, WALL } = ST;
export const FZ = -2.5;                       // where the frame of L blocks stands
const KX = [-5, -2.5, 0, 2.5, 5], KZ = -3.2;
const kingStart = (i) => 25.72 + 0.11 * i, KING_DUR = 0.38;
const CROWN_T = [29.6, 30.2, 30.4, 30.6, 30.8, 31.2];
const SLOT_X = [-3.1, -1.85, -0.6, 0.95, 2.2, 3.45];
const L_LAND = [49.05, 49.4, 49.8, 50.0];
const HEARTS = [];
{ const r = rng(63); for (let i = 0; i < 70; i++) HEARTS.push({ x: (r() * 2 - 1) * 9.5, y0: -0.6 - r() * 5, v: 2.4 + r() * 2.4, s: 0.35 + r() * 0.6, ph: r() * 6.28, fill: r() < 0.3 }); }
const WALL_CRACKS = [];
{
  const r = rng(88);
  for (let k = 0; k < 15; k++) {
    let a = (k / 15) * Math.PI * 2 + (r() - 0.5) * 0.3, x = 0, y = 1.6;
    const pts = [[x, y]];
    for (let s = 0; s < 22; s++) { if (s % 3 === 2) a += (r() - 0.5) * 0.7; x += Math.cos(a) * 0.5; y += Math.sin(a) * 0.5; pts.push([x, y]); }
    WALL_CRACKS.push({ pts, w: 0.03 + r() * 0.05 });
  }
}
const CREDITS = [["STARRING", "MYSELF"], ["ALSO STARRING", "MY FLAWS"], ["DIRECTED BY", "THE MIRROR"], ["PRODUCED BY", "EVERY L"], ["SCORE", "ONE HEARTBEAT"], ["", "TO BE CONTINUED"]];

const twinTrackB = new Track()             // the reflection in the new mirror, during the break
  .add(50.3, P(CH.T_TILT, {}))
  .add(52.9, P(CH.T_ARMS, {}), { d: 0.5, e: "smooth", rb: 0 })
  .add(53.62, CH.FRAME_B, { d: 0.2 })
  .done();

function darkWall(glow = 0.4, color = "rgba(255,150,40,0.5)") {
  wallFill("#060403", "#170e05");
  wallGlow(0, 0.2, 10, color, glow);
}

function drawKingsAndLetters(t, withLetters) {
  S.kings.forEach((k, i) => {
    const tau = t - kingStart(i);
    let e = tau <= 0 ? 0 : Math.min(1, Math.pow(tau / KING_DUR, 2.2));
    if (tau > KING_DUR) e = 1 - 0.05 * Math.exp(-(tau - KING_DUR) * 9) * Math.abs(Math.sin((tau - KING_DUR) * 22));
    k.visible = true;
    const sc = i === 2 ? 1.16 : 1;
    const hop = t > 26.9 ? 0.22 * (decay(t, 27.0, 0.1) * Math.abs(Math.sin((t - 27.0) * 16 + i)) + decay(t, 27.6, 0.1) * Math.abs(Math.sin((t - 27.6) * 16 + i))) : 0;
    k.position.set(KX[i] + 0.64 * sc, hop, KZ - (i === 2 ? 0.9 : 0));
    k.scale.setScalar(sc);
    k.userData.body.position.set(-0.64, 0, 0);
    k.rotation.set(0, 0, (-e * Math.PI) / 2);
    if (withLetters) {
      const drop = Math.max(0, tau);
      const y = 3.75 - 14 * drop * drop;
      if (y > -3) wallTxt("KINGS"[i], KX[i], y, 3.1, { color: C.ivory, rot: drop * 2.2 * (i % 2 ? 1 : -1), alpha: 0.95 });
    }
  });
}

export function sceneVerse(t) {
  const bar = Math.floor(t / BAR + 1e-6), b0 = bar * BAR, bt = t - b0;
  const kick = pulses(DATA.kick, t, 0.09), snare = pulses(DATA.snare, t, 0.08), low = envAt("low", t);
  const gap = bar <= 14 && bt >= 0.8 && bt < 1.4;
  let env = { floorObjs: [ST.floor] };
  let shake = 0, flash = 0;

  // --- the dancer
  const pose = groove(heroTrack.at(t), t, gap || bar === 10 ? 0.008 : 0.026, 2);
  if (gap) { show(twin, pose, L_REAL); twinMats.body.emissiveIntensity = 2.2; }
  else show(hero, pose, L_REAL);
  heroMats.body.emissiveIntensity = 1.6 + 1.4 * kick;
  setLight(ST.key, 150, "#fff0d8", [3.0, 7.5, 6.0], [0, 1, 0]);
  setLight(ST.rimA, 2.0, "#ffb040", [-6, 5, -5]); setLight(ST.rimB, 1.8, "#58d0ff", [6, 4, -5]);
  setLight(ST.hemi, 0.3);
  floorUniforms.uReflStrength.value = 0.6;
  post.bloom = 0.85; post.vignette = 0.42;

  if (bar === 8) {
    // ---------------- "X xxxx xxxxx xxxx xxxxx xxx x xxx xx x xxxx"
    darkWall(0.55 + 0.3 * kick);
    drawKingsAndLetters(t, true);
    for (const pt of [27.0, 27.6]) {                    // the two hits
      const u = (t - pt) / 0.45;
      if (u > 0 && u < 1) { wg.save(); wg.globalAlpha = (1 - u) * 0.9; wg.strokeStyle = C.goldHi; wg.lineWidth = 26 * (1 - u) + 4; wg.beginPath(); wg.arc(wx(0), wy(1.5), easeOut(u) * 7 * wpx, 0, 6.283); wg.stroke(); wg.restore(); }
    }
    S.setDust((i, r) => {
      const k = i % 5, tau = t - (kingStart(k) + KING_DUR);
      if (tau < 0 || tau > 1.6 || i > 400) return null;
      const sp = 1 - Math.exp(-tau * 3);
      return [KX[k] + 0.6 + r[0] * 3.2 + (r[3] - 0.5) * 2 * sp, 0.15 + r[1] * 2.6 * sp - tau * tau * 0.25, KZ + (r[2] - 0.5) * 2.4 * sp + 0.5, (0.02 + r[4] * 0.04) * (1 - tau / 1.6)];
    }, "#ffcf7a", 1.4);
    for (let i = 0; i < 5; i++) shake += decay(t, kingStart(i) + KING_DUR, 0.12) * 0.7;
    shake += decay(t, 27.0, 0.1) + decay(t, 27.6, 0.1);
    flash = decay(t, 25.6, 0.07) * 0.45;
    camMix([0, 0.85, 7.6, 0, 2.0, -1.5, 36], [0, 1.0, 6.5, 0, 1.9, -1.5, 36], easeOut(seg(t, 25.6, 28.8)));
  } else if (bar === 9) {
    // ---------------- "Xxxx xxxxxx xxxxx xxxxxx xxx x xxx-xxxxxx xxxx"
    darkWall(0.45 + 0.25 * kick);
    drawKingsAndLetters(t, false);
    const allIn = t >= CROWN_T[5];
    wallTxt("$", -4.75, 3.2, 2.7, { color: allIn ? C.goldHi : C.gold, alpha: ss(28.8, 29.1, t) });
    wallTxt(",", 0.2, 3.2, 2.7, { color: C.gold, alpha: ss(28.8, 29.1, t) });
    for (let k = 0; k < 6; k++) {
      const locked = t >= CROWN_T[k];
      const d = locked ? (k === 0 ? "1" : "0") : String(Math.floor(hash(Math.floor(t * 20) * 7 + k * 13) * 10));
      const p = locked ? 1 + 0.35 * decay(t, CROWN_T[k], 0.08) : 1;
      wallTxt(d, SLOT_X[k], 3.2, 2.7 * p, { color: locked ? C.ivory : C.goldDeep, alpha: locked ? 1 : 0.75 * ss(28.8, 29.1, t), glow: locked ? 40 : 0, glowColor: C.gold });
      // the crown that pays for this digit
      const c = S.crowns[k], T = CROWN_T[k];
      if (t < T) {
        c.visible = true;
        const app = easeOutBack(seg(t, 28.8 + k * 0.05, 29.1 + k * 0.05));
        const hx = -4.4 + k * 1.75, hy = 1.5 + 0.05 * Math.sin(t * 3 + k), hz = KZ + 0.25;     // lying on the fallen kings
        const f = easeIn(seg(t, T - 0.32, T));
        c.position.set(lerp(hx, SLOT_X[k], f), lerp(hy, 4.1, f) + Math.sin(f * Math.PI) * 0.5, lerp(hz, WALL.z + 0.3, f));
        c.scale.setScalar(app * lerp(1.5, 2.2, f));
        c.rotation.set(0.25 + f * 3, t * 1.4 * f + k, 0.5 * (1 - f) * (k % 2 ? 1 : -1));
      }
      flash += decay(t, T, 0.05) * 0.16;
    }
    if (allIn) { wallRect(-5.4, 2.75, 9.6 * easeOut(seg(t, 31.2, 31.5)), 0.12, C.goldHi); }
    camMix([-2.8, 1.25, 6.9, 0.1, 2.3, -1.5, 36], [-1.7, 1.35, 6.2, 0.1, 2.25, -1.5, 36], easeInOut(seg(t, 28.8, 32.0)));
  } else if (bar === 10) {
    // ---------------- "X xxx'x xxxxx xxxx, X xxxx xxxx xxx xxxx"
    const ray = ss(33.1, 33.7, t);
    darkWall(0.3);
    wg.save(); wg.globalCompositeOperation = "lighter";
    const gr = wg.createLinearGradient(wx(-1.6), 0, wx(1.6), 0);
    gr.addColorStop(0, "rgba(255,220,150,0)"); gr.addColorStop(0.5, `rgba(255,226,160,${0.55 * ray})`); gr.addColorStop(1, "rgba(255,220,150,0)");
    wg.fillStyle = gr; wg.fillRect(wx(-1.6), 0, 3.2 * wpx, WALL.ch); wg.restore();
    wallTxt("PRAY", 0, 4.3, 3.4, { color: C.ivory, alpha: 0.2 * ray, track: 40 });
    S.aimShaft(S.shafts[0], 0, 10, -0.6, 0, 0, 0, 1.7, 0.8 * ray);
    S.aimShaft(S.shafts[1], -2.5, 10, -1.5, -0.6, 0, 0, 1.1, 0.35 * ray);
    S.aimShaft(S.shafts[2], 2.5, 10, -1.5, 0.6, 0, 0, 1.1, 0.35 * ray);
    env.floorObjs.push(S.shafts[0], S.shafts[1], S.shafts[2]);
    S.setDust((i, r) => (i > 220 ? null : [(r[0] - 0.5) * 3.2, (r[1] * 5 + t * (0.25 + r[3] * 0.3)) % 5, (r[2] - 0.5) * 3, (0.006 + r[4] * 0.014) * ray]), "#ffe2a8", 2.0);
    setLight(ST.key, lerp(120, 240, ray), "#fff3dc", [0, 9, 1.2], [0, 0.8, 0]); ST.key.angle = 0.3;
    setLight(ST.rimA, 1.2); setLight(ST.rimB, 0.9);
    heroMats.body.emissiveIntensity = 1.2 + 1.5 * ray;
    const u = easeInOut(seg(t, 32.2, 34.2));
    camMix([0.9, 1.15, 4.6, 0, 1.25, 0, 34], [0.4, 2.7, 3.5, 0, 0.9, 0, 34], u);
  } else if (bar === 11) {
    // ---------------- "Xx xxx xxx xxxxxxx xxxx xxx xxxx xxx xx xxxxx"
    wallFill("#030506", "#081218");
    wallGlow(0, 0.2, 9, "rgba(60,190,230,0.45)", 0.35 + 0.2 * kick);
    const wordsOut = 1 - ss(35.95, 36.1, t);
    if (wordsOut > 0) {
      wallTxt("ONE", -5.0, 2.2, 2.4, { color: C.ivory, alpha: wordsOut });
      wallTxt("MISTAKE", -0.6, 2.2 - 14 * Math.pow(Math.max(0, t - 35.56), 2), 2.4, { color: C.red, alpha: wordsOut * ss(35.2, 35.3, t), rot: Math.max(0, t - 35.56) * 0.9 });
    }
    // the floor: one lit tile, and the one beside it goes red when the foot slips
    const gc = S.gridCanvas.getContext("2d");
    gc.clearRect(0, 0, 1024, 1024);
    const tile = 1.7 * 64;
    gc.strokeStyle = "rgba(90,220,255,0.5)"; gc.lineWidth = 2;
    for (let i = -5; i <= 5; i++) { const p = 512 + (i - 0.5) * tile; gc.beginPath(); gc.moveTo(p, 0); gc.lineTo(p, 1024); gc.moveTo(0, p); gc.lineTo(1024, p); gc.stroke(); }
    gc.fillStyle = "rgba(255,190,90,0.5)"; gc.fillRect(512 - tile / 2, 512 - tile / 2, tile, tile);
    const slip = decay(t, 35.54, 0.35);
    if (slip > 0.02) { gc.fillStyle = `rgba(255,40,70,${0.9 * slip})`; gc.fillRect(512 - tile * 1.5, 512 - tile / 2, tile, tile); }
    S.gridTex.needsUpdate = true; S.grid.visible = true; env.floorObjs.push(S.grid);
    // the bars come down one by one, then burst apart
    const burst = t - 37.8;
    S.cageBars.forEach((b, i) => {
      const d = 36.0 + i * 0.07, tau = t - d;
      if (tau < -0.16 || burst > 0.6) return;
      b.visible = true;
      const fall = 1 - easeIn(clamp((tau + 0.16) / 0.16));
      const out = burst > 0 ? burst * burst * 26 + burst * 4 : 0;
      b.position.set(b.userData.x * (1 + out / S.CAGE_R), fall * 9 + (burst > 0 ? burst * 3 : 0), b.userData.z * (1 + out / S.CAGE_R));
      b.rotation.set(burst > 0 ? b.userData.z * burst * 3 : 0, 0, burst > 0 ? -b.userData.x * burst * 3 : 0);
      shake += decay(t, d, 0.05) * 0.35;
      wallLine(b.userData.x * 4.2, 9.6, b.userData.x * 4.2, 9.6 - 9.6 * (1 - fall) * (tau > -0.16 ? 1 : 0), 0.05, C.cyan, burst > 0 ? Math.max(0, 0.5 - burst) : 0.5);
    });
    if (t >= 36.0 && burst < 0) { S.cageRing.visible = true; S.cageRing.position.set(0, S.CAGE_H, 0); }
    shake += decay(t, 37.8, 0.15) * 1.2; flash = decay(t, 37.8, 0.08) * 0.5;
    setLight(ST.key, 190, "#eaf8ff", [0.5, 9, 1.5], [0, 0.6, 0]); ST.key.angle = 0.36;
    setLight(ST.rimA, 0.8, "#58d0ff"); setLight(ST.rimB, 2.4, "#58d0ff");
    scene.environment = ST.ENV.cold;
    const u = easeInOut(seg(t, 35.2, 38.4));
    cam(lerp(3.6, -2.2, u), lerp(2.3, 1.6, u), lerp(5.6, 6.0, u), 0, 1.45, 0, 36);
  } else if (bar === 12) {
    // ---------------- "X'x xxxxxx xxxx x xxxxx, xxx xxx xxxxxxx xxxxx xxxx"
    wallFill("#0d0803", "#261605");
    wallGlow(0, 2.5, 8, "rgba(255,190,110,0.5)", 0.35);
    // film perforations run along the wall
    const sx = (t * 2.2) % 1.3;
    for (let x = -13; x < 13; x += 1.3) { for (const y of [0.5, 8.2]) wallRect(x + sx, y, 0.7, 0.55, C.ivory, 0.5); }
    wallRect(-13, 1.35, 26, 0.06, C.ivory, 0.35); wallRect(-13, 7.9, 26, 0.06, C.ivory, 0.35);
    // credits: they start to roll and get yanked back, twice, and stop on "cut"
    const rollT = Math.min(t, 40.8);
    let off = Math.max(0, rollT - 39.7) * 2.6;
    off -= 1.5 * easeOut(seg(rollT, 40.16, 40.26)) + 1.3 * easeOut(seg(rollT, 40.4, 40.5));
    const cAlpha = ss(39.6, 39.85, t) * (1 - ss(41.0, 41.4, t));
    CREDITS.forEach(([a, b], i) => {
      const y = 1.6 - i * 1.9 + off;
      if (y < 1.5 || y > 7.6) return;
      const al = cAlpha * Math.min(ss(1.5, 2.2, y), 1 - ss(6.9, 7.6, y));
      if (a) wallTxt(a, 3.6, y + 0.82, 0.34, { font: SANS, weight: 700, color: C.goldHi, alpha: al, track: 8 });
      wallTxt(b, 3.6, y, 0.98, { color: "#fff6e0", alpha: al, glow: 18, glowColor: C.gold });
    });
    S.aimShaft(S.shafts[1], -6, 9.5, -3, -1.5 + 2.5 * Math.sin(t * 1.3), 0, -1, 1.2, 0.5);
    S.aimShaft(S.shafts[2], 6, 9.5, -3, 1.5 + 2.5 * Math.sin(t * 1.1 + 2), 0, -1, 1.2, 0.5);
    env.floorObjs.push(S.shafts[1], S.shafts[2]);
    setLight(ST.key, 170, "#ffe2b0", [-3.5, 7, 6]); setLight(ST.rimA, 2.2, "#ffb040"); setLight(ST.rimB, 1.4, "#ffd9a0");
    post.letterbox = 0.118 * easeOut(seg(t, 38.4, 38.6)) * (1 - ss(41.45, 41.6, t));
    post.grain = 0.085; post.sat = 0.82; post.tint = [1.06, 0.98, 0.84];
    // scratches and a time code, like a work print
    for (let k = 0; k < 3; k++) {
      const hsh = hash(Math.floor(t * 30) * 3.1 + k);
      if (hsh < 0.5) { g2.fillStyle = `rgba(255,240,210,${0.1 + 0.2 * hash(hsh * 91)})`; g2.fillRect(hash(hsh * 17) * W, 0, 1.5, H); }
    }
    const fr = Math.floor(t * 30) % 30, sec = Math.floor(t);
    txt(g2, `TC 00:00:${String(sec).padStart(2, "0")}:${String(fr).padStart(2, "0")}`, 150, H * 0.118 + 70, 30, { font: SANS, weight: 600, align: "left", color: C.ivory, alpha: 0.75 * ss(38.5, 38.7, t), track: 4 });
    txt(g2, "REEL 1  ·  TAKE 99", W - 150, H * 0.118 + 70, 30, { font: SANS, weight: 600, align: "right", color: C.ivory, alpha: 0.75 * ss(38.5, 38.7, t), track: 4 });
    const u = seg(t, 38.4, 41.6);
    cam(lerp(-2.6, 2.2, u), 1.1, 6.2, lerp(0.6, 1.2, u), 1.9, -1, 30);
  } else if (bar === 13) {
    // ---------------- "Xxxx xxx' xxxx xxx xxx xxx xxxxx xx xxx xxxx xxxx xxxxxxx"
    wallFill("#2a1c0a", "#0e0803");
    wallGlow(0, 2.2, 7, "rgba(255,190,110,0.6)", 0.5);
    for (let x = -12; x <= 12; x += 1.5) wallLine(x, 0, x, 9.6, 0.012, C.ivory, 0.1);
    for (let y = 0; y <= 9; y += 1.5) wallLine(-13, y, 13, y, 0.012, C.ivory, 0.1);
    cam(0, 1.25, 6.6, 0, 1.45, 0, 34);
    // the crop box (screen pixels): squeezes in, he pushes it apart, then it slides off him
    const cx0 = W / 2;
    let w = lerp(W, 470, easeInOut(seg(t, 41.6, 42.0)));
    w = lerp(w, 330, easeInOut(seg(t, 42.0, 42.35)));
    w = lerp(w, 1060, easeOutBack(seg(t, 42.33, 42.52)));
    let hgt = lerp(H, 900, easeInOut(seg(t, 41.6, 42.0)));
    hgt = lerp(hgt, 980, easeOutBack(seg(t, 42.33, 42.52)));
    let cx = cx0 + 300 * easeInOut(seg(t, 42.9, 43.05)) + 330 * easeInOut(seg(t, 43.5, 43.65)) + 260 * easeInOut(seg(t, 43.9, 44.05));
    w = lerp(w, 620, easeInOut(seg(t, 42.9, 43.65)));
    const snap = seg(t, 44.34, 44.44);                 // he stamps and the box breaks
    cx = lerp(cx, cx0, easeOut(snap)); w = lerp(w, W + 80, easeOut(snap)); hgt = lerp(hgt, H + 80, easeOut(snap));
    const x0 = cx - w / 2, y0 = (H - hgt) / 2 + 10;
    const ua = 1 - ss(44.4, 44.6, t);
    g2.save();
    g2.fillStyle = `rgba(0,0,0,${0.62 * ua})`;
    g2.beginPath(); g2.rect(0, 0, W, H); g2.rect(x0, y0, w, hgt); g2.fill("evenodd");
    g2.globalAlpha = ua; g2.strokeStyle = "#fff"; g2.lineWidth = 2; g2.strokeRect(x0, y0, w, hgt);
    g2.globalAlpha = 0.35 * ua; g2.lineWidth = 1;
    for (const f of [1 / 3, 2 / 3]) { g2.beginPath(); g2.moveTo(x0 + w * f, y0); g2.lineTo(x0 + w * f, y0 + hgt); g2.moveTo(x0, y0 + hgt * f); g2.lineTo(x0 + w, y0 + hgt * f); g2.stroke(); }
    g2.globalAlpha = ua; g2.lineWidth = 9; g2.lineCap = "square";
    for (const [hx, hy, dx, dy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + hgt, 1, -1], [x0 + w, y0 + hgt, -1, -1]]) {
      g2.beginPath(); g2.moveTo(hx + dx * 46, hy); g2.lineTo(hx, hy); g2.lineTo(hx, hy + dy * 46); g2.stroke();
    }
    g2.restore();
    txt(g2, `${Math.round(w)} × ${Math.round(hgt)}`, x0 + 14, y0 - 18, 28, { font: SANS, weight: 600, align: "left", color: "#fff", alpha: ua * (y0 > 30 ? 1 : 0) });
    shake = decay(t, 42.4, 0.1) * 0.8 + decay(t, 44.4, 0.12);
    flash = decay(t, 44.4, 0.07) * 0.5;
  } else if (bar === 14) {
    // ---------------- "Xxxx xxxxx, xxxx xxxx xx xxxx, xxx xxx xxxx xxxx xxxxxx xxxx xx xxx"
    wallFill("#070405", "#1a0a0c");
    wallGlow(0, 0.3, 9, "rgba(255,60,90,0.5)", 0.25 + 0.3 * ss(45.8, 46.4, t) * (0.6 + low * 0.6));
    // the speech bubble and the stamp
    const bub = easeOutBack(seg(t, 44.8, 44.95)) * (1 - ss(46.0, 46.3, t));
    if (bub > 0) {
      wg.save(); wg.translate(wx(3.3), wy(4.3)); wg.scale(bub, bub);
      wg.fillStyle = C.ivory; wg.beginPath(); wg.roundRect(-2.1 * wpx, -0.85 * wpx, 4.2 * wpx, 1.7 * wpx, 0.4 * wpx); wg.fill();
      wg.beginPath(); wg.moveTo(-1.5 * wpx, 0.8 * wpx); wg.lineTo(-2.4 * wpx, 1.7 * wpx); wg.lineTo(-0.7 * wpx, 0.8 * wpx); wg.fill();
      const st = seg(t, 45.38, 45.5);
      txt(wg, "TRUTH", 0, 0.5 * wpx, 1.45 * wpx, { color: "#0b0a0a", track: 10, alpha: 1 - 0.8 * st });
      if (st > 0) {
        wg.rotate(-0.2); const sc = lerp(2.6, 1, easeOut(st)); wg.scale(sc, sc); wg.globalAlpha = st;
        wg.strokeStyle = C.red; wg.lineWidth = 0.13 * wpx; wg.beginPath(); wg.roundRect(-1.75 * wpx, -0.75 * wpx, 3.5 * wpx, 1.5 * wpx, 0.14 * wpx); wg.stroke();
        txt(wg, "HATE", 0, 0.52 * wpx, 1.5 * wpx, { color: C.red, track: 16 });
      }
      wg.restore();
    }
    shake = decay(t, 45.4, 0.12) * 0.9;
    // hollow hearts flood the wall, swell with the bass, and break on the chest beats
    const hT = t - 45.86;
    if (hT > 0) {
      const broke = t - 47.6;
      wg.save(); wg.lineWidth = 0.06 * wpx; wg.strokeStyle = C.red; wg.fillStyle = C.red;
      for (const h of HEARTS) {
        const y = h.y0 + h.v * hT, x = h.x + Math.sin(hT * 2 + h.ph) * 0.25;
        if (y < -1 || y > 10.5) continue;
        const s = h.s * (1 + low * 0.35 + 0.3 * (decay(t, 47.2, 0.1) + decay(t, 47.4, 0.1)));
        if (broke > 0) {
          for (const sgn of [-1, 1]) {
            wg.save(); wg.translate(wx(x + sgn * broke * 1.5), wy(y - broke * broke * 9)); wg.rotate(sgn * broke * 3);
            wg.beginPath(); wg.rect(sgn > 0 ? 0 : -s * wpx, -s * wpx, s * wpx, 2 * s * wpx); wg.clip();
            heartPath(wg, 0, -0.5 * s * wpx, s * wpx); wg.globalAlpha = Math.max(0, 1 - broke * 2.2); h.fill ? wg.fill() : wg.stroke(); wg.restore();
          }
        } else { heartPath(wg, wx(x), wy(y) - 0.5 * s * wpx, s * wpx); wg.globalAlpha = 0.9; h.fill ? wg.fill() : wg.stroke(); }
      }
      wg.restore();
      // a few big ones in front of the lens
      if (broke < 0) {
        g2.save(); g2.filter = "blur(7px)"; g2.fillStyle = "rgba(255,47,79,0.5)";
        for (let k = 0; k < 7; k++) {
          const yy = H + 200 - ((hT * (260 + k * 60) + k * 190) % (H + 500));
          heartPath(g2, (0.08 + 0.14 * k + 0.03 * Math.sin(hT * 2 + k)) * W, yy, 150 + 40 * (k % 3)); g2.fill();
        }
        g2.restore();
      }
      shake += decay(t, 47.6, 0.12) * 0.8; flash += decay(t, 47.6, 0.07) * 0.4;
    }
    setLight(ST.rimA, 2.2, "#ff4466"); setLight(ST.rimB, 2.0, "#ff8a5a");
    camMix([0.7, 0.95, 5.3, 0.3, 1.7, 0, 34], [-0.4, 1.05, 4.8, 0.2, 1.65, 0, 34], easeInOut(seg(t, 44.8, 48.0)));
  } else if (bar === 15) {
    // ---------------- "Xxxxx xxxx xxx x xxxxxx xx xx, xxxxx X xxx x xxxxxxxx xx xx / I ain't perfect"
    darkWall(0.3);
    const grow = ss(47.6, 48.9, t), wOut = 1 - ss(49.0, 49.3, t);
    if (wOut > 0) {
      wg.save(); wg.strokeStyle = C.goldHi; wg.lineCap = "round"; wg.lineJoin = "round"; wg.shadowColor = C.gold; wg.shadowBlur = 30; wg.globalAlpha = wOut;
      for (const c of WALL_CRACKS) {
        const n = grow * (c.pts.length - 1);
        if (n <= 0) continue;
        wg.lineWidth = c.w * wpx; wg.beginPath(); wg.moveTo(wx(c.pts[0][0]), wy(c.pts[0][1]));
        for (let i = 1; i <= Math.floor(n); i++) wg.lineTo(wx(c.pts[i][0]), wy(c.pts[i][1]));
        wg.stroke();
      }
      wg.restore();
    }
    heroMats.body.emissiveIntensity = 2 + 5 * ss(47.9, 48.2, t) * (1 - ss(49.0, 49.6, t)) + 1.2 * kick;
    // the four L blocks drop in and make a frame
    S.ells.forEach((e, i) => {
      const tau = t - L_LAND[i];
      if (tau < -0.3) return;
      e.visible = true;
      const y = 10 * (1 - easeIn(clamp((tau + 0.3) / 0.3))) + (tau > 0 ? 0.12 * Math.exp(-tau * 9) * Math.abs(Math.sin(tau * 24)) : 0);
      e.position.set(0, S.FRAME.h / 2 + 0.02 + y, FZ);
      shake += decay(t, L_LAND[i], 0.12) * 1.1; flash += decay(t, L_LAND[i], 0.06) * 0.3;
      if (tau > 0 && tau < 0.5) wallTxt("L", (i === 0 || i === 3 ? -1 : 1) * 4.6, i < 2 ? 1.2 : 5.0, 3.0, { color: C.gold, alpha: 0.9 * (1 - tau / 0.5), flipX: e.userData.sx > 0, flipY: e.userData.sy > 0 });
    });
    S.setDust((i, r) => {
      const k = i % 4, tau = t - L_LAND[k];
      if (tau < 0 || tau > 1.2 || i > 320 || k > 1) return null;
      const sp = 1 - Math.exp(-tau * 3.5);
      return [(k === 0 ? -1 : 1) * (0.3 + r[0] * 1.6) + (r[3] - 0.5) * 1.5 * sp, 0.1 + r[1] * 1.6 * sp, FZ + (r[2] - 0.3) * 2 * sp, (0.02 + r[4] * 0.035) * (1 - tau / 1.2)];
    }, "#ffcf7a", 1.4);
    // ... and the glass fills in. The reflection does not show his back: it faces him.
    const gl = ss(50.35, 51.0, t);
    if (gl > 0) env = mirrorOn(t, gl, env);
    if (t < 49.0) camMix([1.05, 1.5, 2.7, 0, 1.42, 0, 32], [0.75, 1.5, 2.4, 0, 1.42, 0, 32], seg(t, 48.0, 49.0));
    else camMix([0.4, 1.15, 7.8, 0, 2.2, -1.5, 36], [2.3, 1.3, 6.8, 0.25, 2.0, -1.5, 36], easeInOut(seg(t, 49.0, 51.2)));
  } else {
    // ---------------- the break: "X xxxx xxx xx xxx X xxxxx xx / Xx xxx xxxx xxxxxx, xxxx X'x xxxxx xxxxx"
    darkWall(0.2);
    S.ells.forEach((e) => { e.visible = true; e.position.set(0, S.FRAME.h / 2 + 0.02, FZ); });
    env = mirrorOn(t, 1, env);
    const quiet = 0.45 + 0.55 * (decay(t, 52.8, 0.3) + decay(t, 53.6, 0.3));
    setLight(ST.key, 150 * Math.min(1, quiet + 0.25), "#fff0d8"); setLight(ST.rimA, 2.0 * quiet); setLight(ST.rimB, 1.8 * quiet);
    heroMats.body.emissiveIntensity = 1.2 + 3 * (decay(t, 52.8, 0.2) + decay(t, 53.6, 0.2));
    // the picture itself becomes a pinned photograph
    const pin = easeOut(seg(t, 51.42, 51.56)) * (1 - seg(t, 52.74, 52.8));
    if (pin > 0) {
      post.zoom = 1 - 0.07 * pin; post.roll = -0.022 * pin;
      g2.save(); g2.translate(W / 2, H / 2); g2.rotate(0.022 * pin); g2.globalAlpha = pin;
      const bw = W * 0.93, bh = H * 0.93;
      g2.fillStyle = "#000"; g2.beginPath(); g2.rect(-W, -H, 2 * W, 2 * H); g2.rect(-bw / 2, -bh / 2, bw, bh); g2.fill("evenodd");
      g2.strokeStyle = C.ivory; g2.lineWidth = 16; g2.strokeRect(-bw / 2, -bh / 2, bw, bh);
      g2.fillStyle = C.gold; g2.shadowColor = "rgba(0,0,0,0.7)"; g2.shadowBlur = 16; g2.shadowOffsetY = 8;
      g2.beginPath(); g2.arc(0, -bh / 2 + 4, 24 * (1 + 0.6 * decay(t, 51.44, 0.08)), 0, 6.283); g2.fill();
      g2.restore();
    }
    shake = decay(t, 52.8, 0.14) + decay(t, 53.6, 0.14);
    flash = decay(t, 52.8, 0.06) * 0.35 + decay(t, 53.6, 0.06) * 0.35 + easeIn(ss(54.3, 54.4, t)) * 0.5;
    const u = easeInOut(seg(t, 51.2, 54.4));
    cam(lerp(2.3, 1.9, u), lerp(1.3, 1.45, u), lerp(6.8, 5.2, u), lerp(0.25, 0.3, u), lerp(2.0, 1.75, u), -1.2, 36);
    post.zoom *= 1 + 0.05 * (decay(t, 52.8, 0.12) + decay(t, 53.6, 0.12));
  }

  // --- the pulse of the beat on the lens, and the flip in the gap
  if (bar <= 15) post.zoom *= 1 + 0.016 * kick;
  post.shakeX = shake * 0.008 * Math.sin(t * 173); post.shakeY = shake * 0.01 * Math.cos(t * 211);
  post.flash = flash;
  post.split = 0.25 * snare + shake * 0.3;
  if (gap) { post.flip = 1; post.cold = 1; post.flash += decay(bt, 0.8, 0.04) * 0.3; post.zoom *= 1.03; }
  return env;
}

// the mirror inside the frame of L blocks: glass on, the reflection facing out of it
function mirrorOn(t, level, env) {
  S.glass.visible = true; S.glass.position.set(0, S.FRAME.h / 2 + 0.02, FZ - 0.04);
  S.clearCracks();
  S.glassMat.uniforms.uOn.value = level; S.glassMat.uniforms.uSheen.value = 0.1;
  S.mirrorBars.visible = true;
  show(twin, place(twinTrackB.at(t), 0, 0, 180), L_MIRROR);
  twinMats.body.emissiveIntensity = 1.8;
  return { mirror: { z: FZ - 0.04 }, floorObjs: env.floorObjs, mirrorObjs: [S.glass] };
}
