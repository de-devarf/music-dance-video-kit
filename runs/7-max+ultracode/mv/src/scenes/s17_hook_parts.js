// Props and helpers of S17 (the duet): landing sparks, the hand flash, the ten-foot ruler, the giant eye on the
// wall, the eyelids of the 56 card backs, the gap lettering, and the deck's own choreography on top of deck.base().
// Everything here is stateless: a function of the passage time t.
import * as THREE from "three";
import { Layer, PAL, paperMaterial, paperMesh, canvasTexture, makeCanvas, CARD_W, CARD_H } from "../core/paper.js";
import { suitPath } from "../core/cards.js";
import { at, BAR, barOf } from "../core/time.js";
import { leap } from "../core/choreo.js";
import { clamp, lerp, span, ease, hash, decay, TAU } from "../core/util.js";

export const B17 = at(17);
/** Seconds into the current bar. */
export const inBar = (t) => t - barOf(t) * BAR;
/** Seconds since the last entry of `list` (times inside the bar) at bar-time x; Infinity before the first. */
export const sinceIn = (x, list) => { let r = Infinity; for (const h of list) if (x >= h - 1e-6) r = x - h; return r; };
// the hook's grid (brief, section 2): what plays in every bar of hook 2
export const G_KICK = [0, 1.4, 2.0, 2.8], G_SNARE = [0.8, 2.4], G_TICK = [1.6, 1.8, 3.0];

/** A ballistic hop: 0 at u<=0 and u>=1, 1 at the top. */
const hop = (u) => (u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u));

// ---------------------------------------------------------------------------------------------------------
/**
 * A burst of gold sparks thrown up from a point on the floor (landings, slaps). One draw call; the motion is a
 * closed form of the age, so it is stateless.   s.fire(age, [x, y, z], { speed, spread, life, gain })
 */
export function makeSparks(stage, { count = 150, seed = 3, size = 0.05 } = {}) {
  const pos = new Float32Array(count * 3), rnd = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) rnd.set([hash(i, seed, 1), hash(i, seed, 2), hash(i, seed, 3), hash(i, seed, 4)], i * 4);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 4));
  const u = stage.uniforms;
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uTwinPass: u.uTwinPass, uPassGain: u.uPassGain, uAge: { value: 9 }, uOrigin: { value: new THREE.Vector3() },
      uSpread: { value: new THREE.Vector3(1, 1, 0.5) }, uSpeed: { value: 3 }, uLife: { value: 0.6 }, uGain: { value: 2.2 },
      uSize: { value: size }, uScale: { value: stage.H },
    },
    vertexShader: `uniform float uAge, uSpeed, uLife, uSize, uScale; uniform vec3 uOrigin, uSpread; attribute vec4 aRnd; varying float vA;
      void main(){
        float a = aRnd.x * 6.2832, el = 0.12 + aRnd.y * 1.25;
        vec3 dir = vec3(cos(a) * cos(el) * uSpread.x, sin(el) * uSpread.y, sin(a) * cos(el) * uSpread.z);
        float sp = uSpeed * (0.3 + 0.7 * aRnd.z), life = uLife * (0.45 + 0.55 * aRnd.w), t = max(uAge, 0.0);
        vec3 p = uOrigin + dir * sp * (1.0 - exp(-6.0 * t)) / 6.0;      // a burst: fast out, then it hangs and falls
        p.x += (aRnd.w - 0.5) * 0.5 * uSpread.x * 0.6;                 // start along a short line (two feet), not one point
        p.y -= 2.4 * t * t;
        float alive = step(0.0, uAge) * (1.0 - smoothstep(life * 0.45, life, t)) * step(0.0, p.y);
        alive *= smoothstep(0.0, 0.06, t);                            // no flare on the feet: the burst lights up as it spreads
        vA = alive * (0.6 + 0.4 * sin(t * 40.0 + aRnd.x * 30.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(uScale * 0.02, uSize * (0.45 + aRnd.z) * uScale * projectionMatrix[1][1] / max(0.1, -mv.z) * 0.5);
      }`,
    fragmentShader: `uniform float uTwinPass, uPassGain, uGain; varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);
        float a = smoothstep(0.25, 0.0, d) * vA;
        vec3 col = mix(vec3(1.0, 0.72, 0.28), vec3(0.45, 0.65, 1.0), uTwinPass) * uGain * uPassGain;
        gl_FragColor = vec4(col * a, a);
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.onBeforeRender = () => { material.uniformsNeedUpdate = true; };
  const U = material.uniforms;
  return {
    points,
    fire(age, origin, { speed = 3, spread = [1, 1, 0.5], life = 0.6, gain = 2.2 } = {}) {
      points.visible = age >= 0 && age < life;
      if (!points.visible) return;
      U.uAge.value = age; U.uOrigin.value.set(origin[0], origin[1], origin[2]); U.uSpeed.value = speed;
      U.uSpread.value.set(spread[0], spread[1], spread[2]); U.uLife.value = life; U.uGain.value = gain;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------
/** A small additive flash (soft core + four-point star), drawn once. Scale and gain it from the scene. */
export function makeFlash(stage) {
  const L = new Layer(stage, { w: 2, h: 2, pxW: 256, pxH: 256, mode: "add", lit: 0, foil: 0, twin: 0 });
  L.drawPx((g, W, H) => {
    const cx = W / 2, cy = H / 2;
    let gr = g.createRadialGradient(cx, cy, 0, cx, cy, W * 0.5);
    gr.addColorStop(0, "rgba(255,236,190,1)"); gr.addColorStop(0.12, "rgba(255,214,140,0.7)"); gr.addColorStop(0.45, "rgba(255,190,100,0.12)"); gr.addColorStop(1, "rgba(255,190,100,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    for (const [sx, sy] of [[1, 0.035], [0.035, 0.55]]) {
      g.save(); g.translate(cx, cy); g.scale(sx, sy);
      gr = g.createRadialGradient(0, 0, 0, 0, 0, W * 0.5);
      gr.addColorStop(0, "rgba(255,244,214,0.95)"); gr.addColorStop(1, "rgba(255,220,150,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, W * 0.5, 0, TAU); g.fill();
      g.restore();
    }
  });
  return L;
}

// ---------------------------------------------------------------------------------------------------------
/**
 * The ten-foot ruler: a height gauge in the livery of the card backs (ink plate, gold foil, ivory numerals) that
 * shoots up beside the Jack. The numerals stand on the ink plate, so they read in front of ivory cards, gold wall
 * or the void alike. A sheet 2.4 x 3.6 standing on the floor; the spine is at local x = RULER.spine.
 * paint(height, unit, bar, arm) draws it up to `height` units above the floor with a tick every `unit`
 * (numerals 1..10); `bar` = height of the sliding measuring arm (null = none), `arm` = how far the arm reaches to
 * the right of the spine.
 */
export const RULER = { w: 2.4, h: 3.6, spine: -0.78 };
export function makeRuler(stage) {
  const L = new Layer(stage, { w: RULER.w, h: RULER.h, pxW: 960, pxH: 1440, lit: 0.1 });
  L.group.position.y = RULER.h / 2;
  L._key = "";
  const PW = 0.34;                                 // width of the numeral plate, to the left of the spine
  L.paint = (height, unit, bar, arm) => {
    const key = [height.toFixed(3), unit.toFixed(3), bar === null ? "-" : bar.toFixed(3), arm.toFixed(2)].join();
    if (key === L._key) return;
    L._key = key;
    L.draw((g) => {
      const y0 = -RULER.h / 2, sx = RULER.spine;
      g.lineCap = "butt"; g.lineJoin = "round";
      if (height > 0.01) {
        // the plate: die-cut ivory margin, ink ground, a fine gold line
        const x0 = sx - PW - 0.03, top = y0 + height + 0.045;
        g.fillStyle = PAL.ivory; g.fillRect(x0 - 0.022, y0, PW + 0.03 + 0.075, top - y0 + 0.022);
        g.fillStyle = PAL.ink; g.fillRect(x0, y0, PW + 0.03, top - y0);
        g.strokeStyle = PAL.gold; g.lineWidth = 0.011; g.strokeRect(x0 + 0.03, y0 - 0.1, PW - 0.04, top - y0 + 0.07);
        // the spine: gold foil core
        g.fillStyle = PAL.ivory; g.fillRect(sx - 0.05, y0, 0.1, height + 0.067);
        g.fillStyle = PAL.gold; g.fillRect(sx - 0.032, y0, 0.064, height + 0.045);
        for (let k = 1; k <= 20; k++) {              // half ticks and whole ticks
          const y = k * unit * 0.5;
          if (y > height + 1e-4) break;
          const whole = k % 2 === 0, n = k / 2;
          const pop = 1 + 0.8 * decay(height - y, 0.05) * (height < 10 * unit - 1e-3 ? 1 : 0);   // a tick flicks out as the tip passes it
          const len = (whole ? (n % 5 === 0 ? 0.3 : 0.2) : 0.1) * pop;
          g.fillStyle = PAL.ivory; g.fillRect(sx, y0 + y - 0.02, len + 0.012, 0.04);
          g.fillStyle = PAL.gold; g.fillRect(sx, y0 + y - 0.011, len, 0.022);
          if (whole) L.text(String(n), sx - 0.03 - PW / 2, y0 + y - 0.004, n === 10 ? 0.185 : 0.17, { color: n % 5 === 0 ? PAL.gold : PAL.ivory, align: "center", font: "LatoBlk", weight: 900 });
        }
        // foot plate
        g.fillStyle = PAL.ivory; g.fillRect(sx - PW - 0.1, y0, PW + 0.3, 0.05);
        g.fillStyle = PAL.gold; g.fillRect(sx - PW - 0.085, y0, PW + 0.27, 0.034);
      }
      if (bar !== null && arm > 0.02) {
        // the measuring arm resting on his fingertips
        const y = y0 + bar;
        g.fillStyle = PAL.ivory; g.fillRect(sx - 0.07, y - 0.031, arm + 0.085, 0.062);
        g.fillStyle = PAL.gold; g.fillRect(sx - 0.055, y - 0.018, arm + 0.055, 0.036);
        g.fillStyle = PAL.ivory; g.beginPath(); g.arc(sx, y, 0.068, 0, TAU); g.fill();
        g.fillStyle = PAL.red; g.beginPath(); g.arc(sx, y, 0.046, 0, TAU); g.fill();
      }
    });
  };
  return L;
}

// ---------------------------------------------------------------------------------------------------------
/**
 * The giant eye on the wall: the pip of the suit of Mirrors (cards.js drawSuit "eye"), big, in a ring of gold
 * rays. Two sheets: a black lens that masks the sunburst behind it (it stays black in the cold world too) and
 * the eye itself. eye.paint(open 0..1, lookX, lookY) redraws only when something changed.
 */
export const EYE = { w: 7.2, h: 4.6, size: 4.5 };          // size = the unit of suitPath("eye"): almond width 1.12 * size
export function makeEye(stage) {
  const group = new THREE.Group();
  const matte = new Layer(stage, { w: EYE.w, h: EYE.h, pxW: 720, pxH: 460, lit: 0, foil: 0, twin: 0 });
  const eye = new Layer(stage, { w: EYE.w, h: EYE.h, pxW: 1440, pxH: 920, lit: 0 });
  eye.group.position.z = 0.05;
  group.add(matte.group, eye.group);
  const S = EYE.size;
  const almond = (g, k, sy = 1) => {              // the pip's outline scaled by k (and squeezed by sy), y up
    g.beginPath(); g.moveTo(-0.56 * S * k, 0); g.quadraticCurveTo(0, -0.5 * S * k * sy, 0.56 * S * k, 0); g.quadraticCurveTo(0, 0.5 * S * k * sy, -0.56 * S * k, 0); g.closePath();
  };
  matte.draw((g) => { g.fillStyle = "#000000"; almond(g, 1.16, 1.25); g.fill(); });
  let key = "";
  const paint = (open, lx = 0, ly = 0) => {
    const o = clamp(open), k = [o.toFixed(3), lx.toFixed(2), ly.toFixed(2)].join();
    if (k === key) return;
    key = k;
    eye.draw((g) => {
      g.lineJoin = "round"; g.lineCap = "round";
      // rays: they shoot out as the eye opens
      const n = 34;
      g.strokeStyle = PAL.gold;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + TAU / n / 2, c = Math.cos(a), s = Math.sin(a);
        const r0x = 0.66 * S, r0y = 0.36 * S, long = i % 2 === 0;
        const reach = (long ? 0.2 : 0.11) * S * ease.outCubic(clamp(o * 1.4 - 0.25 * hash(i, 9)));
        if (reach < 0.01) continue;
        g.lineWidth = long ? 0.05 : 0.03;
        g.beginPath(); g.moveTo(c * r0x, s * r0y); g.lineTo(c * (r0x + reach), s * (r0y + reach)); g.stroke();
      }
      // the socket: a gold line round the whole almond (it is there even when the eye is shut)
      g.strokeStyle = PAL.gold; g.lineWidth = 0.06; almond(g, 1.08, 1.12); g.stroke();
      // the open eye (below a sliver it is drawn as a shut lid instead)
      const sy = 0.03 + 0.97 * o, shut = 1 - span(o, 0.04, 0.3);
      if (o > 0.04) {
        g.save();
        almond(g, 1, sy); g.fillStyle = PAL.white; g.fill();
        g.save(); g.clip();
        const ix = lx * 0.12 * S, iy = ly * 0.1 * S * sy;
        g.fillStyle = PAL.gold; g.beginPath(); g.arc(ix, iy, 0.215 * S, 0, TAU); g.fill();
        g.strokeStyle = PAL.goldDeep; g.lineWidth = 0.035; g.beginPath(); g.arc(ix, iy, 0.215 * S, 0, TAU); g.stroke();
        g.lineWidth = 0.018; g.beginPath();
        for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; g.moveTo(ix + Math.cos(a) * 0.115 * S, iy + Math.sin(a) * 0.115 * S); g.lineTo(ix + Math.cos(a) * 0.2 * S, iy + Math.sin(a) * 0.2 * S); }
        g.stroke();
        g.fillStyle = PAL.ink; g.beginPath(); g.arc(ix, iy, 0.1 * S, 0, TAU); g.fill();
        g.fillStyle = PAL.white; g.beginPath(); g.arc(ix + 0.045 * S, iy + 0.05 * S, 0.026 * S, 0, TAU); g.fill();
        // the shadow of the upper lid
        g.fillStyle = "rgba(11,11,16,0.16)"; g.beginPath(); g.moveTo(-0.56 * S, 0); g.quadraticCurveTo(0, 0.5 * S * sy, 0.56 * S, 0); g.quadraticCurveTo(0, 0.5 * S * sy * 0.6, -0.56 * S, 0); g.fill();
        g.restore();
        almond(g, 1, sy); g.strokeStyle = PAL.ink; g.lineWidth = 0.07 * S * 0.35; g.stroke();
        g.restore();
      }
      // the shut lid: one gold curve with lashes hanging from it
      if (shut > 0.01) {
        const dip = 0.1 * S * shut;                       // the lid line sags a little: a sleeping eye
        const lidY = (x) => -dip * (1 - (x / (0.56 * S)) ** 2);
        g.strokeStyle = PAL.gold; g.globalAlpha = shut;
        g.lineWidth = 0.075; g.beginPath(); g.moveTo(-0.56 * S, 0); g.quadraticCurveTo(0, -2 * dip, 0.56 * S, 0); g.stroke();
        g.lineWidth = 0.05;
        for (let i = -5; i <= 5; i++) {
          const x = i * 0.09 * S, y = lidY(x), len = (0.085 - 0.004 * Math.abs(i)) * S * shut;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + i * 0.014 * S, y - len); g.stroke();
        }
        g.globalAlpha = 1;
      }
    });
  };
  paint(0);
  return { group, matte, eye, paint };
}

// ---------------------------------------------------------------------------------------------------------
/**
 * Eyelids for the 56 card backs: a small sheet per card showing the back's eye SHUT. They are our own meshes
 * (the shared deck is not touched); lids.place(deck, i, amount) lays lid i on the back of card i.
 */
export function makeLids(stage) {
  const c = makeCanvas(256, 128), g = c.getContext("2d");
  // card back: the eye is drawSuit("eye", size 0.3 W) at the centre -> almond 0.336 x 0.15 card widths
  g.translate(128, 64); g.scale(256 / 0.44, 256 / 0.44);                // canvas = 0.44 x 0.22 card units
  const p = suitPath("eye");
  g.save(); g.scale(0.3, 0.3);
  g.fillStyle = PAL.ink; g.lineJoin = "round"; g.strokeStyle = PAL.ink; g.lineWidth = 0.1; g.fill(p); g.stroke(p);
  g.restore();
  g.strokeStyle = PAL.gold; g.lineCap = "round"; g.lineWidth = 0.011;
  g.beginPath(); g.moveTo(-0.16, -0.004); g.quadraticCurveTo(0, 0.05, 0.16, -0.004); g.stroke();
  g.lineWidth = 0.008;
  for (let i = -3; i <= 3; i++) { const x = i * 0.04, y = 0.022 - (i / 3.4) ** 2 * 0.024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + i * 0.006, y + 0.03); g.stroke(); }
  const tex = canvasTexture(c);
  const group = new THREE.Group(), items = [];
  for (let i = 0; i < 56; i++) {
    const mat = paperMaterial(stage, { map: tex, lit: 0.85, mirrorDim: 0.55 });
    const mesh = paperMesh(mat);
    mesh.scale.set(0.44 * CARD_W, 0.22 * CARD_W, 1);
    const holder = new THREE.Group(); holder.add(mesh); group.add(holder);
    items.push({ holder, mesh, mat });
  }
  return {
    group,
    /** amount 0 = hidden, 1 = lid shut. Copies the card's transform; the lid sits just above its back side. */
    place(deck, i, amount) {
      const it = items[i], cg = deck.cards[i].group;
      it.holder.visible = amount > 0.02 && cg.visible;
      if (!it.holder.visible) return;
      it.holder.position.copy(cg.position); it.holder.rotation.copy(cg.rotation); it.holder.scale.copy(cg.scale);
      it.mesh.position.set(0, 0, -0.012);                 // the back side of the card is its local -z
      it.mesh.rotation.y = Math.PI;
      it.mesh.scale.set(0.44 * CARD_W, 0.22 * CARD_W * amount, 1);
    },
    hide() { for (const it of items) it.holder.visible = false; },
  };
}

// ---------------------------------------------------------------------------------------------------------
/**
 * The gap lettering of this scene: the same look as the room's own (LatoBlk, painted in ink: silver in the cold
 * world, nothing in the warm one, shown only where the cold look is drawn), but on a sheet that the scene places
 * itself, one composition per gap. The words of a phrase keep their places: a word cuts in where it will stand.
 *   const slots = T.paint(words, n, size, holes)   words = the whole phrase, n = how many are up,
 *       holes = { k: extra space (units) after word k }  ->  [{ x0, x1 }] of every word, in sheet units
 *   T.hole(k) -> sheet x of the middle of the space after word k
 */
export const TYPE = { w: 13, h: 3.2 };
export function makeType(stage) {
  const L = new Layer(stage, { w: TYPE.w, h: TYPE.h, pxW: 3120, pxH: 768, maxPx: 3120, mode: "alpha", lit: 0, foil: 0 });
  L.show("twin");
  let key = "", slots = [];
  L.paint = (words, n, size = 1.5, holes = {}) => {
    const k = [words.join(" "), n, size, JSON.stringify(holes)].join("|");
    if (k === key) return slots;
    key = k;
    L.draw((g) => {
      const measure = (sz) => {
        g.save(); g.scale(1, -1); g.font = `900 ${sz}px "LatoBlk"`; g.letterSpacing = `${sz * 0.07}px`;
        const sp = g.measureText(" ").width, ws = words.map((w) => g.measureText(w).width - sz * 0.07);
        g.restore();
        let total = 0;
        ws.forEach((w, i) => { total += w + (i < ws.length - 1 ? sp + (holes[i] || 0) : 0); });
        return { sp, ws, total };
      };
      let m = measure(size);
      if (m.total > TYPE.w - 0.5) { size *= (TYPE.w - 0.5) / m.total; m = measure(size); }
      let x = -m.total / 2;
      slots = m.ws.map((w, i) => { const o = { x0: x, x1: x + w }; x += w + m.sp + (holes[i] || 0); return o; });
      for (let i = 0; i < n && i < words.length; i++)
        L.text(words[i], slots[i].x0, -size * 0.03, size, { font: "LatoBlk", weight: 900, color: PAL.ink, spacing: size * 0.07, align: "left" });
    });
    return slots;
  };
  L.hole = (k) => (slots[k] && slots[k + 1] ? (slots[k].x1 + slots[k + 1].x0) / 2 : 0);
  return L;
}

// ---------------------------------------------------------------------------------------------------------
/** When the flip wave that turns the deck to its backs reaches column `col` (seconds). */
export const T_BACKS = at(19, 2.5);                       // 62.8
export const T_SHUT = at(20, 3.5);                        // 66.8: every eye shuts, the deck bows
export const backsAt = (col) => T_BACKS + col * (2 / 30);

/**
 * The deck's own dance, on top of deck.base(t). Call after deck.base(). `head` = [x, y] of the Jack's head (the
 * 56 eyes follow it once the deck shows its backs); `cam` = the camera position (the cards hang edge-on to it in
 * the gap). Returns nothing; writes position / rotation of every card.
 * The backs are the reveal of 62.8: until then no move may show them, so the cards never turn further than
 * edge-on and always INWARD (faces toward centre stage), and come back the same way.
 *
 *  - 54.4: the landing of the pivot throws the whole wall into the air, column after column outward. The jump
 *    starts on the kick: on the kick's own frame every card is still at rest (and sharp)
 *  - "mirror, mirror" (+0.0 / +0.4 of bars 17 and 19): the two blocks lean in, then out
 *  - take-off snare (+0.8): column after column the cards turn edge-on to the camera and rise with him; they
 *    hang in the gap as slits, and swing back flat, slamming, on the landing kick (+1.4)
 *  - ticks +1.6 / +1.8: the even rows hop, then the odd rows; tick +3.0: a shimmy
 *  - snare +2.4: a wave, column after column 2 frames apart: each card swings to face centre stage and snaps back
 *  - bar 17 "rise" / "fall": the wall rises on +2.8 and drops on +3.0
 *  - bar 18 running: neighbouring columns bob in opposition on the four sixteenths
 *  - 62.8: a flip wave turns the deck to its backs: 56 eyes, and they turn to follow his head
 *  - 66.8: every card bows its head and drops a little, in one move (the eyes shut: see makeLids)
 */
export function deckDance(t, deck, head, cam = [0, 1.2, 9]) {
  const bar = barOf(t), x = t - bar * BAR, lp = leap(t);
  for (let i = 0; i < 56; i++) {
    const c = deck.cards[i], s = deck.slots[i], g = c.group, col = s.col, row = s.row;
    let spin = 0, yaw = 0, rz = 0, rx = 0, dy = 0, dz = 0;      // spin: about the vertical axis, mirrored left / right
    const backs = ease.outBack(span(t, backsAt(col), backsAt(col) + 0.26), 1.1);          // 0 faces .. 1 backs

    // --- the landing of the pivot (launched when the shutter of the kick's frame has closed)
    {
      const t0 = B17 + 1 / 60 + col * 0.022;
      const h = hop((t - t0) / 0.4), h2 = hop((t - t0 - 0.4) / 0.2);
      dy += 0.62 * h + 0.12 * h2;
      rx += -0.5 * h * (0.6 + 0.4 * hash(i, 4));
      rz += s.side * 0.22 * h * (hash(i, 5) - 0.3);
      dz += 0.5 * h;
    }
    // --- "mirror, mirror": the two blocks lean in (bar 19 only: bar 17 opens with the landing), then out
    if (bar === 17 || bar === 19) {
      const a = bar === 19 ? ease.outBack(span(x, 0, 0.09), 2) : 0;
      const b = ease.outBack(span(x, 0.32, 0.41), 2), e = ease.inOutCubic(span(x, 0.62, 0.8));
      rz += s.side * 0.13 * (a * (1 - b) - b * (1 - e));
    }
    // --- bar 18: the wall runs with him (neighbouring columns bob in opposition on the four sixteenths)
    if (bar === 18 && x < 0.95) {
      const n = Math.floor(x / 0.2 + 1e-6), u = ease.outCubic(span(x - n * 0.2, 0, 0.08));
      const v = (k) => (k < 0 || k > 3 ? 0 : (k + col) % 2 ? 1 : -1);
      const p = lerp(v(n - 1), v(n), u);
      dy += 0.2 * Math.max(0, p);
      rz += -0.08 * p;
    }
    // --- take-off snare: turn (inward) until the card is a slit for the camera, and rise; hang; slam flat on the kick
    if (x >= 0.8 && x < 1.75) {
      const view = Math.atan2(s.side * (s.pos[0] - cam[0]), Math.max(0.5, cam[2] - s.pos[2]));   // how far off the camera's axis the card stands
      const slit = Math.PI / 2 + view - 0.13;                    // 7 degrees short of edge-on: a sliver of the face, never the back
      let e;
      if (x < 1.4) { e = ease.outCubic(span(x, 0.8 + col / 30, 0.8 + col / 30 + 0.16)); dy += 0.42 * (lp.lift / 0.66); }
      else e = 1 - ease.outBack(span(x, 1.4, 1.53), 2.4);
      spin -= slit * e;
    }
    // --- ticks: rows hop in turn; a shimmy on +3.0
    dy += 0.26 * hop((x - 1.6) / 0.17) * (row % 2 === 0 ? 1 : 0) + 0.26 * hop((x - 1.8) / 0.17) * (row % 2 === 1 ? 1 : 0);
    if (x >= 3.0) rz += 0.1 * ((row + col) % 2 ? 1 : -1) * decay(x - 3.0, 0.05) * Math.cos((x - 3.0) * 38);
    // --- snare +2.4: column after column the cards swing to face centre stage and snap back (never past edge-on)
    if (bar !== 19 && x >= 2.4) {
      const step = bar === 20 ? 1 : 2, k = bar === 20 ? 0.7 : 1, u = x - 2.4 - (col * step) / 30;
      spin -= 1.5 * ease.outCubic(span(u, 0, 0.09 * k)) * (1 - ease.outBack(span(u, 0.11 * k, 0.3 * k), 1.8));
    }
    // --- bar 17: rise and fall
    if (bar === 17 && x >= 2.8) {
      const up = ease.outBack(span(x, 2.8, 2.93), 1.6), down = ease.inQuad(span(x, 3.0, 3.06));
      dy += 0.4 * up * (1 - down) + 0.06 * hop((x - 3.06) / 0.12);
    }
    // --- 62.8: to the backs; the 56 eyes follow his head
    spin += Math.PI * backs;
    if (backs > 0) {
      const px = s.pos[0], py = s.pos[1], pz = s.pos[2], k = clamp(backs);
      yaw += (Math.atan2(head[0] - px, 0.6 - pz) - s.ry) * 0.3 * k;
      rx += Math.atan2(py - head[1], Math.hypot(px - head[0], pz - 0.6)) * 0.55 * k;
    }
    // --- 66.8: the deck bows, in one move: every card tips its head forward, drops a hand's breadth and looks away
    const shut = ease.outBack(span(t, T_SHUT, T_SHUT + 0.1), 1.4);
    if (shut > 0) { rx = lerp(rx, 0.2, shut); yaw *= 1 - clamp(shut); rz *= 1 - clamp(shut); dy -= 0.1 * shut; }

    g.position.y += dy; g.position.z += dz;
    g.rotation.x += rx; g.rotation.y += s.side * spin + yaw; g.rotation.z += rz;
  }
}
