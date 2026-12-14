// Scene 1 (0 - 12.8 s): the question. The hero stands at the mirror; the reflection is flawless
// and ten feet tall, until he calls it a liar and the glass cracks on the first two drum hits.
import { scene, post, W, H, L_REAL, L_MIRROR, floorUniforms } from "./engine.js";
import { P } from "./rig.js";
import * as ST from "./stage.js";
import * as S from "./sets.js";
import { lerp, ss, easeOut, easeIn, easeInOut, easeOutExpo, decay, Track, place } from "./anim.js";
import * as CH from "./choreo.js";
import { C, SANS, txt, wallFill, wallGlow, wallTxt, wallLine } from "./gfx.js";
import { g2, hero, twin, heroMats, twinMats, heroTrack, seg, camMix, setLight, show, pop } from "./cast.js";

export const MZ = -5.42;                  // the mirror plane
const HERO_Z = -3.6;
const crk1 = S.defineCracks(21, [{ x: 0.55, y: 0.36, rays: 9, len: 0.5, rings: 2 }, { x: 0.46, y: 0.42, rays: 13, len: 1.1, rings: 4 }]);
const twinTrack1 = new Track()
  .add(7.72, heroTrack.at(7.72))
  .add(8.05, CH.T_TILT, { d: 0.3, e: "smooth", rb: 0 })
  .add(8.9, CH.T_ARMS, { d: 0.45, e: "smooth", rb: 0.02 })
  .add(9.8, CH.T_LEAN, { d: 0.75, e: "smooth", rb: 0 })
  .add(12.5, P(CH.M_STAND, { head: [0, -6, -12] }), { d: 0.45, e: "smooth", rb: 0 })
  .done();

export function sceneMirror(t) {
  // --- set
  S.glass.visible = true; S.glass.position.set(0, 0.05 + S.MIRROR.h / 2, MZ);
  S.glassEdge.visible = true; S.glassEdge.position.copy(S.glass.position);
  S.mirrorBars.visible = true;
  const lit = ss(0.7, 2.0, t);                       // the room comes up after the title
  const crack1 = t >= 11.2 ? easeOutExpo((t - 11.2) / 0.5) : 0;
  const crack2 = t >= 12.0 ? easeOutExpo((t - 12.0) / 0.6) : 0;
  if (crack1 > 0) S.drawCracks(crk1, [crack1, crack2]); else S.clearCracks();
  const burst = decay(t, 11.2, 0.25) + decay(t, 12.0, 0.35) * 1.6;
  S.glassMat.uniforms.uCrackGlow.value = 1.6 + burst * 3 + crack2 * ss(12.3, 12.8, t) * 5;
  S.glassMat.uniforms.uOn.value = lit * (t > 9.9 && t < 11.2 ? lerp(1, 0.55, ss(9.9, 10.4, t)) : 1);
  S.glassEdgeMat.color.set("#ffc66a").multiplyScalar(0.3 + lit * (1.9 + burst * 2));
  scene.environmentIntensity = 0.5 * lit;
  floorUniforms.uReflStrength.value = 0.6;

  // --- wall
  wallFill("#0b0908", "#030303");
  for (let i = -12; i <= 12; i++) wallLine(i * 1.05, 0, i * 1.05, 9.6, 0.012, "#ffb648", 0.07 * lit);
  wallGlow(0, 2.2, 5.2, "rgba(255,170,70,0.5)", (0.35 + burst * 0.5) * lit);
  // "rise" goes up on one side, "fall" drops on the other
  const rise = ss(2.62, 3.1, t), fall = ss(2.98, 3.3, t), wordsOut = 1 - ss(4.3, 5.0, t);
  if (rise > 0 && wordsOut > 0) wallTxt("RISE", -2.75, 0.9 + rise * 2.6, 1.15, { color: C.gold, alpha: rise * wordsOut, glow: 30 });
  if (fall > 0 && wordsOut > 0) wallTxt("FALL", 2.75, 4.5 - easeIn(fall) * 3.7, 1.15, { color: C.ivory, alpha: fall * wordsOut * 0.9, rot: 0.14 * fall });
  // a ruler beside the glass: ten feet
  const rul = ss(5.0, 5.4, t) * (1 - ss(9.3, 9.9, t));
  if (rul > 0) {
    const grow = ss(5.1, 6.25, t) * 10;
    for (let f = 0; f <= 10; f++) {
      if (f > grow + 0.01) break;
      const y = f * 0.3048 + 0.05;
      wallLine(1.75, y, f % 5 === 0 ? 2.25 : 2.02, y, 0.022, f === 10 ? C.goldHi : C.gold, rul * (f === 10 ? 1 : 0.7));
    }
    if (grow >= 10) wallTxt("10 FT", 2.4, 3.0, 0.5, { color: C.goldHi, align: "left", alpha: rul * pop(t, 6.2, 9.9, 0.12, 0.6), glow: 20 });
  }

  // --- cast
  const hp = place(heroTrack.at(t), 0, HERO_Z, 180);
  show(hero, hp, L_REAL);
  heroMats.body.emissiveIntensity = 1.6 + 5.5 * ss(3.9, 4.6, t) * (1 - ss(5.0, 6.0, t)) + burst * 3;
  const tp = t < 7.72 ? heroTrack.at(t) : twinTrack1.at(t);
  show(twin, place(tp, 0, HERO_Z, 180), L_MIRROR);
  const tall = 1 + 0.86 * ss(5.1, 6.2, t) - 0.22 * ss(6.3, 6.4, t) - 0.64 * ss(8.4, 9.6, t);     // the reflection stands ten feet tall, then comes back down
  twin.group.scale.setScalar(tall);
  twinMats.body.emissiveIntensity = 3.5 * ss(10.1, 11.1, t) + burst * 3;   // its perfect surface starts to craze

  // --- light
  setLight(ST.key, 85 * lit, "#ffe2b8", [0.6, 5.2, -5.0], [0, 1.2, HERO_Z]);
  ST.key.angle = 0.55;
  setLight(ST.rimA, 1.5 * lit, "#ffb040", [-4, 4, 1], [0, 1.2, HERO_Z]);
  setLight(ST.rimB, 1.0 * lit, "#58d0ff", [3.5, 3, -1], [0, 1.2, HERO_Z]);
  setLight(ST.front, t >= 3.2 && t < 5.0 ? 0.6 : 0, "#7fe0ff", [0.5, 3.5, -9], [0, 1.3, HERO_Z]);   // the cold light of the glass on his face
  setLight(ST.hemi, 0.1 + 0.1 * lit);
  if (t >= 3.2 && t < 5.0) S.setDust((i, r) => (i > 140 ? null : [(r[0] - 0.5) * 7, r[1] * 3.4 + Math.sin(t * 0.3 + i) * 0.1, HERO_Z + 0.5 + r[2] * 7, 0.008 + r[3] * 0.018]), "#ffcf7a", 0.9);

  // --- camera
  let shake = 0;
  if (t < 3.2) camMix([2.3, 1.2, 3.6, 0.45, 1.75, MZ, 34], [1.9, 1.4, 1.9, 0.4, 1.8, MZ, 34], easeInOut(seg(t, 0, 3.4)));
  else if (t < 5.0) camMix([1.25, 1.5, -5.25, 0.05, 1.32, HERO_Z, 34], [0.95, 1.46, -5.3, 0.05, 1.32, HERO_Z, 34], seg(t, 3.2, 5.0));
  else if (t < 6.4) camMix([2.7, 0.85, 10.5, 0.55, 2.1, MZ, 18], [2.5, 0.8, 9.3, 0.55, 2.15, MZ, 18], easeOut(seg(t, 5.0, 6.4)));
  else if (t < 9.7333333) {
    const u = easeInOut(seg(t, 8.2, 9.7333333));
    camMix([1.15, 1.78, -1.75, -0.3, 2.1, MZ, 32], [0.7, 1.66, -2.9, -0.1, 1.72, MZ, 26], u);
  } else if (t < 12.0) {
    const u = seg(t, 9.7333333, 12.0);
    camMix([-0.42, 1.66, -4.45, 0.02, 1.62, -7.1, 22], [-0.36, 1.66, -4.6, 0.02, 1.62, -7.1, 20], u);
    shake = decay(t, 11.2, 0.16);
  } else {
    camMix([0, 1.3, 0.6, 0, 1.9, MZ, 36], [0, 1.4, 2.4, 0, 2.0, MZ, 36], easeOut(seg(t, 12.0, 12.8)));
    shake = decay(t, 12.0, 0.2) * 1.4;
  }
  post.shakeX = shake * 0.012 * Math.sin(t * 190); post.shakeY = shake * 0.012 * Math.cos(t * 233);
  post.flash = decay(t, 11.2, 0.07) * 0.5 + decay(t, 12.0, 0.09) * 0.8 + easeIn(ss(12.6, 12.8, t)) * 0.9;
  post.split = burst * 0.6;
  post.fade = Math.max(0, 0.92 - lit);                 // the room is nearly black behind the title
  post.vignette = 0.5; post.bloom = 1.0;
  if (t > 9.9 && t < 11.2) post.exposure = lerp(1, 0.75, ss(9.9, 10.4, t));

  // --- title
  const a1 = pop(t, 0.0, 1.75, 0.12, 0.5), a2 = pop(t, 0.22, 1.75, 0.12, 0.5);
  if (a1 > 0) txt(g2, "MIRROR", W / 2, H / 2 - 14, 330, { color: C.ivory, alpha: a1, track: 14, sx: lerp(1.08, 1, easeOut(seg(t, 0, 0.15))) });
  if (a2 > 0) txt(g2, "MIRROR", W / 2, H / 2 + 14, 330, { color: C.cyan, alpha: a2 * 0.85, flipY: true, track: 14, sx: lerp(1.08, 1, easeOut(seg(t, 0.22, 0.37))) });
  const a3 = pop(t, 0.64, 1.75, 0.3, 0.5);
  if (a3 > 0) txt(g2, "ANNO DOMINI BEATS", W / 2, H - 120, 34, { font: SANS, weight: 600, color: C.gold, alpha: a3 * 0.9, track: 12 });
  return { mirror: { z: MZ }, floorObjs: [ST.floor], mirrorObjs: [S.glass, S.glassEdge] };
}
