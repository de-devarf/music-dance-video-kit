// S00 - bars 0-3 (0.0-12.8) - THE CARD ON THE WALL
// "Xxxxxx, xxxxxx xx xxx xxxx, xxxx xx xxx xxx' xxxx xxx xxxx / X'xx xxxx xxxxxxx xxxx xx xxxxx, xxxxx X'x xxxxxxxx
//  xxx xxxx xxxx / Xxxxxx, xxxxxx, xxx'x xxx xxx, X xxx xxx xx xx xx xxxx / (...) xx xxxxxxx xxxxx xxxx, xxxx xxxx..."
//
// A court card arguing with its own lower half. The live hero card hangs on a nail in front of a black wall; the
// Jack sings in the upper picture and his cold twin, below the mirror line, repeats every move one beat (0.8 s)
// late. No drums in this hook: everything is legato and rides the bass notes (bar + 0.0, 1.4, 2.0, 2.6).
// Gold = bass: whenever the bass rests, the foil of the whole frame dims.
//   bars 0-1  ONE slow push with a slow arc from left to right (the card slides over its shadow and the wall):
//             hands up, hands up (the twin answers); palms on the mirror line (bass 1.4), the twin's meet them (2.2);
//             the card half-turns on "rise and fall"; twin on top, the first cracks creep over him as light while
//             the Jack pumps running arms; whip back on "flaws" (4.6); the camera drops, the card towers, a ruler
//             ticks 1..10, palms flat under the top of the picture on "tall"
//   bar 2     frame, frame; a raised finger on "don't you"; fingertip to the line on "lie" (7.72), the twin's
//             arrives a beat later and they do not touch; then into the Jack's eye: a tiny twin stands in the pupil
//   bar 3     10.2 the bass is gone: the card small in the void, all gold drained, the mirror line a silver hairline
//             with XX XXXXXXX XXXXX XXXX surfacing on it. 11.2 the Jack knocks on the line, 12.0 the twin knocks
//             back (he is one beat late): the glass cracks, the gold slams on; rush into the picture, gold flash.
import * as THREE from "three";
import { at } from "../core/time.js";
import { ease, span, lerp, clamp, fbm1, decay, ring, smooth, TAU, DEG } from "../core/util.js";
import { Layer, PAL, solidMaterial, solidMesh } from "../core/paper.js";
import { featherLag, mirrorPose, fullPose } from "../core/choreo.js";
import { twinLag, cracks, gild } from "../core/story.js";
import { makeDust } from "../core/set.js";
import {
  CS, PU, U, KNOCK_X, T, RULER, TYPE, PIC, SCAR, SHADOW, toCard, goldAt, restAt, buildDance, buildTinyDance, jackPose,
  eyeOf, paintLattice, paintPool, paintShadow, paintNail, paintRuler, makeTiny, drawPicture, drawScars, paintWord,
  measureWords, makeStar, drawStar,
} from "./s00_card_parts.js";

const T0 = at(0), T1 = at(4), EPS = 1e-6;
const FLASH = [1.0, 0.78, 0.42];
const WORDS = [["XX", 10.44], ["XXXXXXX", 10.6], ["XXXXX", 10.9], ["XXXX", 11.3]];
const RISE = 0.1;                                         // a word surfaces in this time and is fully up ON its word time
const KX = KNOCK_X * U;                                   // world x of the knock on the mirror line
const WALL_Z = -0.9;                                      // the wall behind the card
const NAIL_Y = 2.24;                                      // the nail the card hangs from (world y): the pivot of its sway
const TAN17 = Math.tan(17 * DEG);
const hexLin = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2)); };
const GOLD_LIN = hexLin(PAL.gold), COLD_LIN = [0.35, 0.55, 1.0];

/** Displacement of the mirror line at world x: each knock sends a ripple out along it from the knock point. */
function ripple(x, t) {
  let y = 0;
  for (const [tk, A] of [[T.knock1, -0.16], [T.knock2, 0.3]]) {
    const d = Math.abs(x - KX), s = t - tk - d / 34;
    if (s > 0) y += A * Math.sin(TAU * 6.5 * s) * Math.pow(0.5, s / 0.1) / (1 + d * 0.07);
  }
  return y;
}

export default {
  id: "s00_card", t0: T0, t1: T1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());
    this.dance = buildDance(); this.tinyDance = buildTinyDance(); this.tiny = makeTiny();
    this._v = new THREE.Vector3();

    // ---- the wall: a pool of light, a faint foil lattice inside it, the nail the card hangs from
    this.pool = new Layer(stage, { w: 30, h: 18, pxW: 640, pxH: 384, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.pool.group.position.set(0, 0, WALL_Z - 0.05); paintPool(this.pool);
    this.lattice = new Layer(stage, { w: 22, h: 14, pxW: 2048, pxH: 1303, mode: "alpha", lit: 0 });
    this.lattice.group.position.set(0, 0, WALL_Z); paintLattice(this.lattice);
    this.nail = new Layer(stage, { w: 1.2, h: 0.7, pxW: 480, pxH: 280, lit: 0 });
    paintNail(this.nail);
    root.add(this.pool.group, this.lattice.group, this.nail.group);

    // ---- the card: its cast shadow on the wall, the live hero card (parented here in update), the sharp picture
    //      for the close shots, and the sheet on which the twin's first cracks creep in as light
    this.shadowRig = new THREE.Group();
    this.shadow = new Layer(stage, { w: SHADOW.w, h: SHADOW.h, pxW: 384, pxH: 474, mode: "alpha", lit: 0, foil: 0, twin: 0 });
    paintShadow(this.shadow); this.shadowRig.add(this.shadow.group);
    this.rig = new THREE.Group();
    this.pic = new Layer(stage, { w: PIC.w, h: PIC.h, pxW: 2048, pxH: 1152, mode: "alpha", lit: 0.6 });
    this.pic.group.scale.setScalar(PU); this.pic.group.position.set(0, 0, 0.004);
    this.scar = new Layer(stage, { w: SCAR.w, h: SCAR.h, pxW: 1100, pxH: 1039, mode: "alpha", lit: 0, foil: 0, twin: 0 });
    this.scar.group.scale.setScalar(PU); this.scar.group.position.set(0, -0.53 * PU, 0.006);
    this.rig.add(this.pic.group, this.scar.group);
    root.add(this.shadowRig, this.rig);

    // ---- "ten feet tall": the ruler beside the card
    this.ruler = new Layer(stage, { w: RULER.w, h: RULER.h, pxW: 536, pxH: 2048, lit: 0 });
    this.ruler.group.position.set(1.95 + 0.42 - RULER.x, 0, -0.2);
    root.add(this.ruler.group); this._rulerKey = "";

    // ---- the void: the mirror line as a hairline right across the frame, the words on it, the glass over the card
    const N = 260, W = 70, pos = new Float32Array((N + 1) * 6), idx = [];
    this.lineX = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { this.lineX[i] = (i / N - 0.5) * W; if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    this.line = solidMesh(geo, solidMaterial(stage, { color: PAL.silver, gain: 1.5, twinColor: false }));
    this.line.frustumCulled = false; this.line.position.z = 0.06;
    root.add(this.line);

    const widths = measureWords(WORDS.map((w) => w[0])), gapW = 0.62, edge = 2.35;
    const xs = [-edge - widths[1] - gapW - widths[0] / 2, -edge - widths[1] / 2, edge + widths[2] / 2, edge + widths[2] + gapW + widths[3] / 2];
    this.words = WORDS.map(([w, tw], i) => {
      const L = new Layer(stage, { w: widths[i] + 0.7, h: 2 * (TYPE.cap + 0.4), ppu: 170, mode: "alpha", lit: 0, foil: 0, twin: 0 });
      L.group.position.set(xs[i], 0, 0.07); root.add(L.group);
      return { L, w, t: tw, x: xs[i], key: "" };
    });

    this.glass = new Layer(stage, { w: 12, h: 12, pxW: 1664, pxH: 1664, mode: "alpha", lit: 0, foil: 0, twin: 0 });
    this.glass.group.position.set(KX, 0, 0.9); root.add(this.glass.group); this._glassKey = "";
    this.starA = makeStar(3, 9, 1.55, 0.3); this.starB = makeStar(8, 11, 2.7, 0.05);
    this.flare = new Layer(stage, { w: 4, h: 4, pxW: 256, pxH: 256, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.flare.draw((g) => {
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 2);
      gr.addColorStop(0, "rgba(235,242,255,1)"); gr.addColorStop(0.12, "rgba(200,220,255,0.5)"); gr.addColorStop(0.4, "rgba(160,195,255,0.1)"); gr.addColorStop(1, "rgba(160,195,255,0)");
      g.fillStyle = gr; g.fillRect(-2, -2, 4, 4);
      g.strokeStyle = "rgba(235,242,255,0.9)"; g.lineCap = "round";
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI + 0.2; g.lineWidth = i % 2 ? 0.02 : 0.035; const r = i % 2 ? 1.0 : 1.8; g.beginPath(); g.moveTo(-Math.cos(a) * r, -Math.sin(a) * r); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    });
    this.flare.group.position.set(KX, 0, 1.0); root.add(this.flare.group);

    // ---- dust
    this.dust = makeDust(stage, { count: 340, box: [26, 16, 9], size: 0.055, seed: 5 });
    this.dust.points.position.set(0, -8, 5.2); root.add(this.dust.points);
    return root;
  },

  update(t, stage, kit) {
    const st = stage, u = st.uniforms, rig = this.rig, post = st.post, cam = st.cam;
    const inWide = t >= T.wide - EPS, inFront = t >= T.front - EPS && !inWide, inA = t < T.front - EPS;
    const k1 = t - T.knock1, k2 = t - T.knock2;            // seconds since the knocks (negative before)

    // ---- gold = bass
    const gold = goldAt(t), rest = restAt(t);
    u.uFoilGain.value = gold;
    const lit = inWide ? clamp(gold / 1.3) : 1;            // how much of the warm world is switched on

    // ---- the performance: the Jack, and the twin as his true reflection one beat late
    const lag = twinLag(t);
    const pose = jackPose(this.dance, t), low = mirrorPose(jackPose(this.dance, t - lag));
    const fl = featherLag(this.dance, t), flLow = featherLag(this.dance, t - lag);

    // ---- the card: it turns in its own plane, and it sways a hint on its nail
    let rz = 0;
    if (t < T.turn1 - EPS) rz = Math.PI * ease.inOutCubic(span(t, T.turn0, T.turn1));
    else if (t < T.whip - EPS) rz = Math.PI + 0.034 * ring(t - T.turn1, 2.4, 0.13);
    else if (inA) rz = Math.PI * (1 + ease.outBack(span(t, T.whip, T.whip + 0.36), 1.5));
    let sc = 1;
    if (inA) sc = lerp(1, 1.3, ease.inOutCubic(span(t, T.tower, 6.2)));
    if (inWide) sc = 1 + 0.17 * decay(k1, 0.07) + 0.3 * decay(k2, 0.08);
    const calm = inFront ? 1 - span(t, 8.2, 8.5) : 1;       // no sway while the camera is on the fingertips and the eye
    const hang = inWide ? 0.25 : calm;                      // (in the void nothing holds it)
    const sway = (0.0125 * Math.sin(t * 1.72 + 0.5) + 0.004 * Math.sin(t * 2.9 + 2) + 0.01 * ring(t - T.turn1, 0.9, 0.5) + 0.014 * ring(t - T.whip - 0.3, 0.9, 0.45)) * hang
      + 0.014 * ring(k1, 9, 0.06) - 0.024 * ring(k2, 9, 0.07);
    const tx = (0.02 * Math.sin(t * 0.53 + 1) + 0.06 * ring(k1, 7, 0.07) - 0.1 * ring(k2, 7, 0.08)) * (inWide ? 1 : calm);
    const ty = 0.035 * Math.sin(t * 0.7) * (inWide ? 1 : calm);
    const px = inWide ? 0 : NAIL_Y * Math.sin(sway), py = inWide ? 0 : NAIL_Y * (1 - Math.cos(sway));
    rig.position.set(px, py, 0); rig.rotation.set(tx, ty, rz + sway); rig.scale.setScalar(CS * sc);
    rig.updateWorldMatrix(true, false);

    const hero = kit.use(kit.hero, rig);

    // ---- camera
    const dx = fbm1(t * 0.23, 3), dy = fbm1(t * 0.19, 8);   // slow drift, -1..1
    let pushK = 0, frameH = 4.6, lowK = 0;
    if (inA) {
      // ONE slow push through bars 0 and 1 (the card passes the frame height at 1.7 s), on a slow arc from left to
      // right so that card, shadow and wall slide over each other; the whip throws the camera back a step; then
      // it drops to the floor and looks up: the card towers
      let f = 0.88 * Math.pow(1.22 / 0.88, Math.min(t, 4.8) / 4.55);          // card height / frame height
      f /= 1 + 0.26 * ease.outCubic(span(t, T.whip, T.whip + 0.34));
      const h = 4.2 / f, d = h / (2 * TAN17), arc = t / 4.8;
      const ax = lerp(-0.125, 0.1, arc) + 0.012 * dx, ay = lerp(0.05, -0.035, arc) + 0.01 * dy;
      lowK = ease.inOutCubic(span(t, 4.8, 5.65));
      const lc = span(t, 5.0, T.front);
      const lowPos = [0.34 + 0.1 * dx, -3.85 - 0.12 * lc, 4.75 - 0.3 * lc], lowLook = [0.32, -0.3 + 0.25 * lc, 0];
      cam.pos = [lerp(ax * d, lowPos[0], lowK), lerp(0.03 + ay * d, lowPos[1], lowK), lerp(d, lowPos[2], lowK)];
      cam.look = [lerp(0, lowLook[0], lowK), lerp(0.03, lowLook[1], lowK), 0];
      cam.fov = lerp(34, 48, lowK);
      cam.aperture = lerp(0.09, 0.012, lowK); cam.focus = Math.hypot(cam.pos[0], cam.pos[1], cam.pos[2]);
      frameH = h;
    } else if (inFront) {
      // frontal again; from "lie" a push to a close shot of the Jack and the two fingertips at the line; a breath
      // there; then one straight push into the Jack's eye, which is the fixed point of the whole move
      const e = eyeOf(pose), [ex, ey] = toCard(e.x, e.y);
      const eye = rig.localToWorld(this._v.set(ex, ey, 0));
      const HM = 1.95, H1 = 0.118, CM = [0.4, 0.44];
      const hF = 4.2 / lerp(0.98, 1.07, span(t, T.front, 7.8));
      const g1 = ease.inOutQuad(span(t, 7.8, T.push0));
      pushK = ease.inOutCubic(span(t, T.push0, T.push1));
      const hG = hF * Math.pow(HM / hF, g1);
      const h = hG * Math.pow(H1 / HM, pushK) * (1 - 0.14 * span(t, T.push1, T.wide));
      const fov = lerp(34, 17, smooth(pushK)), d = h / (2 * Math.tan((fov * DEG) / 2));
      const cgx = lerp(0.03, CM[0], g1), cgy = lerp(0.03, CM[1], g1);
      const r = (1 - smooth(span(t, T.push0, 8.97))) * (h / hG);
      const lx = eye.x - r * (eye.x - cgx), ly = eye.y - r * (eye.y - cgy);
      const wide = (1 - g1) * (1 - pushK);                                   // the arc and the drift die away as it closes in
      const ax = lerp(0.085, 0.01, span(t, T.front, 7.8)) * wide + 0.012 * dx * (h / hF);
      const ay = -0.02 * wide + 0.01 * dy * (h / hF);
      cam.pos = [lx + ax * d, ly + ay * d, d]; cam.look = [lx, ly, 0]; cam.fov = fov;
      cam.aperture = 0.09 * (h / hF) * (1 - pushK); cam.focus = d;
      frameH = h;
    } else {
      // the void: wide, slowly closing; then the rush into the upper picture
      const s = ease.inQuad(span(t, T.rush, T.end)), z = lerp(23.2, 22.4, span(t, T.wide, T.rush)) * Math.pow(1.25 / 22.4, s);
      const [ax, ay] = toCard(0.04, 1.8), aim = rig.localToWorld(this._v.set(ax, ay, 0));
      const a = smooth(span(s, 0, 0.45)), dk = z / 22;
      cam.pos = [aim.x * a + dx * 0.22 * dk, aim.y * a + dy * 0.15 * dk, z]; cam.look = [aim.x * a, aim.y * a, 0]; cam.fov = 34;
      cam.aperture = 0.05 * dk; cam.focus = z;
      frameH = 2 * z * TAN17;
    }

    // ---- paint the card (skipped while the sharp picture covers the whole frame)
    const tw = cracks(t);
    let open = 1 - 0.9 * pose.blink;
    if (inWide) open = k2 >= 0 ? 1 : k1 >= 0 ? 1 - smooth(span(t, 11.55, 11.75)) : 0;
    if (!(inFront && frameH < 0.85)) hero.paint({ pose, lowerPose: low, cracks: tw, gild: gild(t), featherLag: fl, lowerFeatherLag: flLow, open });

    // ---- the sharp picture: the whole of bar 2 (the shots are close), and the last rush
    const picOn = inFront ? 1 : t >= T.rush ? span(t, 12.24, 12.38) : 0;
    this.pic.group.visible = picOn > 0;
    if (picOn > 0) {
      this.pic.opacity = picOn;
      this.pic.fitToCamera();
      const v = this.pic.view;
      let eye = null;
      if (inFront && pushK > 0) {
        // (one blink in the long look, between "see" and "eyes")
        const lid = t < 9.5 ? smooth(span(t, 9.44, 9.5)) : 1 - ease.outCubic(span(t, 9.5, 9.62));
        const tinyAlpha = span(t, T.see - 0.07, T.see);
        if (tinyAlpha > 0) {
          const tp = fullPose(this.tinyDance.at(t));
          tp.spine += Math.sin(t * 2.3) * 1.6; tp.pelvis -= Math.sin(t * 2.3) * 0.8; tp.x += Math.sin(t * 2.3) * 0.012;
          this.tiny.paint(tp, tw);
        }
        eye = { detail: smooth(span(pushK, 0.3, 0.8)), lid, tiny: tinyAlpha > 0 ? this.tiny.canvas : null, tinyAlpha };
      }
      this.pic.draw((g, L) => drawPicture(g, L, {
        pose, low, featherLag: fl, lowFeatherLag: flLow, cracks: tw, eye, strings: inWide ? span(t, 12.34, 12.5) : 0,
        upper: v.y1 > -0.03, lower: v.y0 < 0.03,
      }));
    }

    // ---- the first cracks creep over the twin while he is on top: drawn once more as light, so that they are seen
    const scarOn = inA && tw > 0 ? 1 - span(t, T.whip, T.whip + 0.14) : 0;
    this.scar.group.visible = scarOn > 0;
    if (scarOn > 0) {
      this.scar.opacity = scarOn; this.scar.gain = 1.5;
      this.scar.draw((g, L) => drawScars(g, L, { low, lowFeatherLag: flLow, amount: tw, t }));
    }

    // ---- wall, shadow, nail, ruler
    const wallOn = inWide ? lit * (1 - span(t, 12.3, 12.6)) : 1;
    this.pool.group.visible = wallOn > 0.001; this.pool.opacity = wallOn * (1 - 0.6 * rest);
    this.lattice.group.visible = wallOn > 0.001; this.lattice.opacity = wallOn * (inA ? lerp(1, 0.16, lowK) : 1); this.lattice.gain = 0.2;
    this.nail.group.visible = !inWide && sc < 1.01;
    this.nail.group.position.set(0.1 * Math.sin(sway), NAIL_Y - 0.1 * Math.cos(sway), -0.03); this.nail.group.rotation.z = sway;
    this.shadowRig.visible = !inWide;
    this.shadowRig.position.set(px - 0.2 * sc, py - 0.3 * sc, WALL_Z + 0.02); this.shadowRig.rotation.set(0, 0, rz + sway); this.shadowRig.scale.setScalar(CS * sc * 1.03);
    this.shadow.opacity = 0.8;
    const rk = inA ? clamp((t - 5.2) / ((T.tall - 5.2) / 10), -1, 10) : -1;          // tick 10 arrives with "tall"
    this.ruler.group.visible = inA && t >= T.tower;
    if (this.ruler.group.visible) {
      const rise = Math.max(0, rk), key = rise.toFixed(2);
      if (key !== this._rulerKey) { paintRuler(this.ruler, rise); this._rulerKey = key; }
      this.ruler.group.position.y = -1.2 * (1 - ease.outCubic(span(t, T.tower, 5.25)));      // it slides up into place
      this.ruler.gain = 1.15;
    }

    // ---- the void: hairline, lettering, glass
    this.line.visible = inWide; this.glass.group.visible = false; this.flare.group.visible = false;
    for (const w of this.words) w.L.group.visible = false;
    if (inWide) {
      const ext = 1.5 + 34 * ease.outExpo(span(t, T.wide - 0.02, T.wide + 0.3)), th = 0.036, p = this.line.geometry.attributes.position, xs = this.lineX;
      for (let i = 0; i < xs.length; i++) {
        const x = clamp(xs[i], -ext, ext), y = ripple(x, t);
        p.setXYZ(i * 2, x, y + th / 2, 0); p.setXYZ(i * 2 + 1, x, y - th / 2, 0);
      }
      p.needsUpdate = true;
      this.line.material.uniforms.uGain.value = (1.5 + 2.0 * decay(k1, 0.07) + 2.8 * decay(k2, 0.08)) * (1 - span(t, 12.3, 12.55));
      this.line.visible = t < 12.55;
      for (const w of this.words) {
        const on = t >= w.t - RISE - EPS;
        w.L.group.visible = on;
        if (!on) continue;
        const rise = ease.outBack(span(t, w.t - RISE, w.t), 1.1), key = rise.toFixed(3);
        if (key !== w.key) { paintWord(w.L, w.w, Math.min(1.04, rise)); w.key = key; }
        w.L.group.position.set(w.x, ripple(w.x, t), 0.07);
        w.L.group.rotation.z = (ripple(w.x + 0.4, t) - ripple(w.x - 0.4, t)) * 0.6;
        w.L.gain = 1.25 + 1.2 * decay(t - w.t, 0.09) + 0.9 * decay(k1, 0.07) + 1.3 * decay(k2, 0.08);
        w.L.opacity = 1 - span(t, 12.3, 12.5);
      }
      if (k1 >= -EPS) {
        // the glass: a star of cracks on the first knock; the second knock doubles it
        const g1 = 0.72 + 0.28 * ease.outCubic(span(t, T.knock1, T.knock1 + 0.28)), on2 = k2 >= -EPS;
        const g2 = on2 ? 0.72 + 0.28 * ease.outCubic(span(t, T.knock2, T.knock2 + 0.3)) : 0;
        const key = g1.toFixed(2) + "|" + g2.toFixed(2);
        if (key !== this._glassKey) {
          this.glass.draw((g) => {
            drawStar(g, this.starA, 0, 0, g1, on2 ? 0.066 : 0.052, PAL.silver);
            drawStar(g, this.starB, 0, 0, g2, 0.058, PAL.silver);
          });
          this._glassKey = key;
        }
        const burst = ease.inQuad(span(t, T.rush, 12.62));
        this.glass.group.visible = true; this.glass.group.position.set(KX, 0, 0.9 + 3 * burst); this.glass.group.scale.setScalar(1 + 0.6 * burst);
        this.glass.gain = 1.6 + 3.2 * decay(k1, 0.07) + 4 * decay(k2, 0.08);
        this.glass.opacity = 1 - span(t, 12.28, 12.6);
        const f = Math.max(decay(k1, 0.045) * 0.8, decay(k2, 0.055));
        this.flare.group.visible = f > 0.02; this.flare.opacity = f;
        this.flare.group.scale.setScalar((on2 ? 1.5 : 1) * (0.5 + 0.9 * (1 - f)));
      }
    }

    // ---- dust: gold in the warm world, cold and thin in the void
    const dm = this.dust.material.uniforms;
    dm.uAmount.value = inWide ? lerp(0.55, 1, lit) : 0.85;
    dm.uGain.value = (inWide ? lerp(0.9, 1.9, lit) : 1.5) * (1 - 0.65 * rest);
    dm.uColor.value.set(lerp(COLD_LIN[0], GOLD_LIN[0], lit), lerp(COLD_LIN[1], GOLD_LIN[1], lit), lerp(COLD_LIN[2], GOLD_LIN[2], lit));

    // ---- post
    const back = Math.max(decay(t - 1.4, 0.12), decay(t - 4.6, 0.12), decay(t - 7.8, 0.12));      // the bass comes back
    post.exposure = 1 - 0.13 * rest + 0.07 * back;
    post.bloom = 0.5 + 0.3 * back;
    post.vignette = 0.36;
    if (inWide) {
      const rush = span(t, T.rush, T.end);
      post.saturation = lerp(0.72, 1, lit); post.tint = [lerp(0.93, 1, lit), lerp(0.97, 1, lit), lerp(1.07, 1, lit)];
      post.bloom = 0.55 + 0.6 * decay(k1, 0.08) + 0.9 * decay(k2, 0.09) + 0.9 * rush;
      post.exposure = 1 + 0.16 * decay(k1, 0.07) + 0.22 * decay(k2, 0.08) + 0.5 * ease.inQuad(rush);
      post.zoom = 1 + 0.035 * decay(k1, 0.06) + 0.06 * decay(k2, 0.07);
      post.shakeY = 0.008 * ring(k1, 11, 0.05) - 0.014 * ring(k2, 11, 0.06);
      post.shakeX = 0.005 * ring(k2, 13, 0.05);
      post.vignette = lerp(0.5, 0.32, rush);
      // the gold flash: exactly 1 on the last frame (383), where S04 takes it over
      post.fadeColor = FLASH; post.fade = ease.inCubic(span(t, 12.55, T.flash - 0.003));
    }
  },
};
