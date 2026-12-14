// S17 - bars 17-20 (54.4-67.2) - THE DUET
// Hook 2, the loudest part and the dance centrepiece. The pivot lands on the kick at 54.4: full gold room, the
// deck face-up as corps de ballet, no strings, the Jack wearing his gold seams, the twin in unison. He dances the
// hook routine (core/hookdance.js). Every bar: leap on the snare, cold swap with the lettering in the gap, thud on
// the kick; each of the four gaps is its own composition (a poster). Bar 18: the ten-foot ruler. Bar 19: the
// fingertip that does not touch, then 56 eyes and the giant eye on the wall. Bar 20: the palm on the mirror, then
// finger to lips, every eye shuts and the room goes quiet.
import * as THREE from "three";
import { at, BAR, barOf, gap } from "../core/time.js";
import { clamp, lerp, span, ease, fbm1, noise1, decay, keys } from "../core/util.js";
import { groove, lipsync, blink as eyeBlink, leap, leapPose, featherLag, reach } from "../core/choreo.js";
import { solve } from "../core/rig.js";
import { hookDance } from "../core/hookdance.js";
import { cracks, gild, selfSeams, gapWords } from "../core/story.js";
import { sinceIn, G_KICK, G_SNARE, makeSparks, makeFlash, makeRuler, RULER, makeEye, makeLids, makeType, deckDance, backsAt, T_BACKS, T_SHUT } from "./s17_hook_parts.js";

const T0 = at(17), T1 = at(21);
const b = (bar, x) => at(bar) + x;                  // bar start + seconds into the bar
const hopc = (u) => (u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u));
const HOLD_END = b(20, 3.1);                        // the last frames hold "finger to lips" (the routine would already travel to bar 21)
const danceTime = (t) => Math.min(t, HOLD_END);

// where the right hand goes on the mirror floor (figure-local = world x: the Jack stands on the origin)
const FINGER_X = 0.66, FINGER_GAP = 0.055;          // bar 19: the fingertip stops this far above the floor
const PALM_X = 0.62;                                // bar 20: the wrist of the flat palm
const PALM_SLAPS = [b(20, 1.4), b(20, 1.8), b(20, 2.0)];
const TYPE_Z = -1.3;                                // the lettering stands behind him, in front of the card blocks

// ---- the shots: every cut is on a bar line, a kick or a snare (ticks included) ---------------------------------
// f(t, u) -> { pos, look, fov, ap (aperture), foc (point the lens is focused on), mg / mb (mirror gain / balance),
//   dg (gain of the face-up deck: the ivory wall is taken down wherever he stands in front of it), beam,
//   eyeY / eyeS (the giant eye), type (the gap lettering: see TYPE below) }
const SHOTS = [
  // bar 17
  { t: b(17, 0.0), f: (t, u) => ({ pos: [0.15, 1.15, lerp(8.8, 8.45, u)], look: [0, 0.85, 0], ap: 0.05, dg: 0.6 }) },                // A full: the landing of the pivot; mirror, mirror
  { t: b(17, 0.8), f: (t, u) => ({ pos: [0, 0.25, lerp(6.3, 6.1, u)], look: [0, 2.1, 0], fov: 42, ap: 0.02,                           // GAP 1, low and frontal, looking up at him under THE WALL
    type: { size: 1.5, sc: 0.85, pos: [0, 4.5, TYPE_Z] } }) },
  { t: b(17, 1.4), f: (t, u) => ({ pos: [-1.4, 1.1, lerp(7.4, 7.1, u)], look: [0, 0.95, 0], ap: 0.05, dg: 0.6 }) },                  // B full: kingTut, the ticks
  { t: b(17, 2.0), f: (t, u) => ({ pos: [0.55, 1.55, lerp(3.35, 3.1, u)], look: [0, 1.6, 0], ap: 0.03, dg: 0.72 }) },                // C medium: akimbo, shrug
  { t: b(17, 2.8), f: (t, u) => ({ pos: [0, 0.4, lerp(5.7, 5.5, u)], look: [0, 1.45, 0], ap: 0.04, dg: 0.62 }) },                    // D low full: rise / fall
  // bar 18
  { t: b(18, 0.0), f: (t, u) => { const x = lerp(-2.7, 1.9, u); return { pos: [x, 1.2, 7.3], look: [x * 0.3, 1.1, 0], ap: 0.05, dg: 0.6 }; } },   // E full, trucking: the running man
  { t: b(18, 0.8), f: (t, u) => ({ pos: [-1.2, 0.07, lerp(10.1, 9.9, u)], look: [-1.2, 0.0, 0], ap: 0.02, mg: 0.95,                   // GAP 2, the two-shot across the mirror line: FROM | twin | MY
    type: { size: 1.7, sc: 1, holes: { 0: 2.0 }, hole: 0, pos: [0, 1.74, TYPE_Z] } }) },
  { t: b(18, 1.4), f: (t, u) => ({ pos: [-0.6, 1.15, lerp(4.7, 4.4, u)], look: [0, 1.05, 0], ap: 0.032, dg: 0.72 }) },               // F medium: he hides his face
  { t: b(18, 2.0), f: (t) => ({                                                                                                     // G low, a dolly-zoom up to him: ten feet tall
    pos: keys(t, [[b(18, 2.0), [0.55, 0.5, 5.35]], [b(18, 2.4), [0.5, 0.44, 5.1]], [b(18, 2.78), [0.3, 0.1, 3.0]], [b(18, 3.2), [0.27, 0.09, 2.88], ease.outCubic]]),
    look: keys(t, [[b(18, 2.0), [-0.12, 1.15, 0]], [b(18, 2.4), [-0.2, 1.2, 0]], [b(18, 2.78), [-0.3, 1.2, 0]], [b(18, 3.2), [-0.3, 1.22, 0], ease.outCubic]]),
    fov: keys(t, [[b(18, 2.0), 34], [b(18, 2.4), 34], [b(18, 2.78), 50], [b(18, 3.2), 51, ease.outCubic]]), ap: 0.022, dg: 0.58 }) },
  // bar 19
  { t: b(19, 0.0), f: (t, u) => ({ pos: [-0.4, 1.5, lerp(4.1, 3.8, u)], look: [0, 1.5, 0], ap: 0.03, dg: 0.72 }) },                  // H medium: mirror, mirror
  { t: b(19, 0.8), f: (t, u) => ({ pos: [lerp(3.95, 3.8, u), 1.1, 5.6], look: [-0.6, 1.3, -0.5], fov: 36, ap: 0.028, mg: 0.8,         // GAP 3, three-quarter: DON'T YOU | twin | LIE coming at the lens
    type: { size: 1.5, sc: 1, holes: { 1: 1.5 }, hole: 1, pos: [0, 1.74, TYPE_Z] } }) },
  { t: b(19, 1.4), f: () => ({ pos: [1.4, 0.14, 4.6], look: [0.3, 0.2, 0], mg: 0.9, dg: 0.7 }) },                                    // J1 low two-shot: he lands pointing down
  { t: b(19, 1.6), f: (t, u) => ({ pos: [1.0, 0.07, lerp(1.62, 1.46, u)], look: [0.72, 0.0, 0], ap: 0.014, mg: 0.9, dg: 0.7 }) },    // J2 the two fingertips (he rises out of it before the cut)
  { t: b(19, 2.0), f: (t, u) => ({ pos: [0, 1.7, lerp(13.4, 13.0, u)], look: [0, 2.3, 0], beam: 0.6, dg: 0.62 }) },                  // K wide: he stands; 56 eyes; the eye opens
  { t: b(19, 2.4), f: (t, u) => ({ pos: [0.35, 1.45, lerp(3.6, 3.3, u)], look: [0.05, 1.75, 0] }) },                                 // L close: the hand opens away from his eye
  // bar 20
  { t: b(20, 0.0), f: (t, u) => ({ pos: [-0.35, 1.2, lerp(7.8, 7.5, u)], look: [0, 1.75, 0] }) },                                    // M full: he hides his eyes from the eyes
  { t: b(20, 0.8), f: (t, u) => ({ pos: [0, lerp(3.0, 2.9, u), 4.6], look: [0, -0.45, 0.06], fov: 36, ap: 0.02, foc: [0, -1.7, 0],    // GAP 4, from above: ON SURFACE written on the mirror, the warm Jack hanging head-down under it
    mg: 0.5, mb: 0.9, wall: 0.45, noEye: true,
    type: { size: 1.5, flat: true, sc: [0.56, 1.36], pos: [0, 0.012, 0.03], gain: 2.3 } }) },
  { t: b(20, 1.4), f: (t, u) => ({ pos: [-0.8, 0.14, lerp(4.2, 3.9, u)], look: [0.32, 0.3, 0], ap: 0.026, mg: 0.9 }) },              // N low two-shot: the palm on the mirror
  { t: b(20, 2.4), f: (t, u) => ({ pos: [0, 1.15, lerp(8.3, 8.0, u)], look: [0, 1.2, 0], ap: 0.035 }) },                             // O full: arms level
  { t: b(20, 2.8), f: (t, u) => ({ pos: [0.1, 1.45, lerp(3.45, 3.3, u)], look: [0, 1.9, 0], ap: 0.03, eyeY: 4.6, eyeS: 0.85 }) },    // P medium: finger to lips under the shut eye; the room goes quiet
];

export default {
  id: "s17_hook", t0: T0, t1: T1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());
    this.dance = hookDance(T0);
    this.sparks = makeSparks(stage, { count: 130, seed: 3 }); root.add(this.sparks.points);
    this.handSparks = makeSparks(stage, { count: 70, seed: 8, size: 0.045 }); root.add(this.handSparks.points);
    this.flash = makeFlash(stage); this.flash.show("upright"); root.add(this.flash.group);
    this.ruler = makeRuler(stage); root.add(this.ruler.group);
    this.eye = makeEye(stage); root.add(this.eye.group);
    this.lids = makeLids(stage); root.add(this.lids.group);
    this.type = makeType(stage); root.add(this.type.group);
    // the ruler's unit: ten ticks are exactly his fingertip height at full stretch
    const pt = this.dance.at(b(18, 3.04)), Jt = solve(pt);        // (from +3.08 the routine already travels to bar 19)
    this.tallY = Math.max(Jt.tipL[1], Jt.tipR[1]) * pt.stretch + 0.03;
    return root;
  },

  /** The Jack's pose at t: the routine, the leap, and the two exact hand placements on the mirror. */
  pose(t) {
    const bar = barOf(t), x = t - bar * BAR, lp = leap(t);
    const td = danceTime(t);
    const w19 = span(td, b(19, 1.31), b(19, 1.4)) * (1 - span(td, b(19, 1.86), b(19, 1.96)));   // finger above the mirror
    const w20 = span(t, b(20, 1.3), b(20, 1.4)) * (1 - span(t, b(20, 2.26), b(20, 2.36)));      // palm on the mirror
    let p = groove(this.dance.at(td), t, { bounce: 0.06, nod: 4, amount: 1 - Math.max(w19, w20) });
    p.mouth = Math.max(p.mouth, lipsync(t)); p.blink = Math.max(p.blink, eyeBlink(t));          // he sings (as choreo.perform)
    // floor-touch landings: he is already as low as he goes, so squash the whole sheet instead of the hips
    const deep = (bar === 19 || bar === 20) && x >= 1.4;
    p = leapPose(p, lp, { squash: !deep });
    if (deep) p.stretch *= 1 - 0.09 * decay(x - 1.4, 0.05);
    // 54.4: the landing of the pivot. He is down on the kick's own frame (held for it: a sharp first image), then comes up
    p.y -= 0.24 * (1 - ease.outCubic(span(t, T0 + 1 / 30, T0 + 0.32)));
    const st = p.stretch, sq = Math.sqrt(st);
    if (w19 > 0) {
      p.spine = lerp(p.spine, -15, w19); p.x = lerp(p.x, 0.05, w19);
      const cur = solve(p).wrR, tr = noise1(t * 9, 5) * 0.004;
      // a pointing hand, straight down: the fingertip is 0.2 below the wrist and 0.027 to its right
      const wx = lerp(cur[0], (FINGER_X - 0.027) * sq, w19), wy = lerp(cur[1], (FINGER_GAP + tr + 0.2) / st, w19);
      reach(p, "R", wx, wy, 1, -90);
    }
    if (w20 > 0) {
      // lean over the hand so that the arm comes straight down on a palm lying flat on the floor
      p.spine = lerp(p.spine, -33, w20); p.pelvis = lerp(p.pelvis, -2, w20); p.x = lerp(p.x, 0.08, w20);
      p.y = lerp(p.y, Math.max(p.y, -0.825), w20); p.head = lerp(p.head, -34, w20);
      const up = keys(t, [[b(20, 1.4), 0], [b(20, 1.5), 0], [b(20, 1.63), 0.3, ease.outCubic], [b(20, 1.71), 0.31], [b(20, 1.8), 0, ease.inCubic], [b(20, 1.83), 0],
        [b(20, 1.9), 0.24, ease.outCubic], [b(20, 1.94), 0.24], [b(20, 2.0), 0, ease.inCubic], [b(20, 2.4), 0]]);
      const cur = solve(p).wrR;
      const wx = lerp(cur[0], (PALM_X - up * 0.2) * sq, w20), wy = lerp(cur[1], (0.056 + up) / st, w20);
      reach(p, "R", wx, wy, 1, lerp(0, 34, clamp(up / 0.3)));
      p.hR = "flat";
    }
    return { pose: p, lp, td };
  },

  update(t, stage, kit) {
    const bar = barOf(t), x = t - bar * BAR, inGap = gap(t);
    // ---- hits on the hook's grid
    const softLand = bar === 19;                                // the fingertip landing is restraint, not a thud
    const kAll = decay(sinceIn(x, G_KICK), 0.09), kLand = x >= 1.4 ? decay(x - 1.4, 0.075) * (softLand ? 0.45 : 1) : 0;
    const sn = decay(sinceIn(x, G_SNARE), 0.07);
    const first = decay(t - T0, 0.1);                           // the landing of the pivot: light ...
    const tq = Math.max(0, t - T0 - 1 / 60), firstM = decay(tq, 0.1);   // ... and motion, which rings out once the shutter of the first frame has closed (a sharp frame one)
    const hush = ease.outCubic(span(t, T_SHUT, T_SHUT + 0.16)); // 66.8: the room goes quiet

    // ---- camera
    let si = 0;
    for (let i = 0; i < SHOTS.length; i++) if (SHOTS[i].t <= t + 1e-6) si = i;
    const sh = SHOTS[si], shEnd = si + 1 < SHOTS.length ? SHOTS[si + 1].t : T1;
    const S = sh.f(t, span(t, sh.t, shEnd));
    const dist = Math.hypot(S.pos[0] - S.look[0], S.pos[1] - S.look[1], S.pos[2] - S.look[2]);
    const dr = dist * 0.012;                                   // drift scales with the shot size
    const cam = stage.cam;
    cam.pos = [S.pos[0] + fbm1(t * 0.31, 3 + si) * dr, Math.max(0.06, S.pos[1] + fbm1(t * 0.27, 40 + si) * dr * 0.5), S.pos[2]];
    cam.look = [S.look[0] + fbm1(t * 0.23, 80 + si) * dr * 0.4, S.look[1], S.look[2]];
    const foc = S.foc ?? [0, 1.1, 0];
    cam.fov = S.fov ?? 34; cam.aperture = S.ap ?? 0.03; cam.focus = Math.hypot(cam.pos[0] - foc[0], cam.pos[1] - foc[1], cam.pos[2] - foc[2]);
    // the pivot lands: the last of the turn rings out
    cam.roll = 0.045 * Math.sin(tq * 34) * decay(tq, 0.07);

    // ---- post
    const post = stage.post;
    post.zoom = 1.012 + 0.03 * kLand + 0.012 * kAll + 0.045 * firstM;
    post.shakeY = 0.011 * kLand * Math.cos((x - 1.4) * 58) + 0.02 * firstM * Math.sin(tq * 52);
    post.bloom = inGap ? 0.5 : lerp(0.6 + 0.16 * kLand + 0.14 * kAll + 0.12 * sn + 0.25 * first, 0.5, hush);
    post.exposure = inGap ? 0.9 : lerp(1.0 + 0.06 * kLand + 0.03 * kAll + 0.12 * first, 0.97, hush);
    stage.uniforms.uFoilGain.value = lerp(1.1 + 0.25 * kLand + 0.12 * kAll + 0.3 * first, 1.0, hush);

    // ---- worlds
    stage.mirror.enabled = true; stage.mirror.gain = S.mg ?? 0.5; stage.mirror.balance = S.mb ?? 0;
    stage.twin = inGap;

    // ---- the Jack's pose first: the deck and the eye watch his head
    const { pose, lp, td } = this.pose(t);
    const J = solve(pose);
    const head = [J.neck[0] / Math.sqrt(pose.stretch), lp.lift + (J.neck[1] + 0.12) * pose.stretch];

    // ---- room (the gap lettering is our own sheet: see below)
    const onHand = t >= PALM_SLAPS[0] - 1e-6 && t < b(20, 2.4);
    const room = kit.use(kit.room, this.root);
    room.set(t, {
      rays: 1, arch: 1, flutes: 1, glow: 0.4 * (1 - 0.6 * hush), words: false,
      gain: inGap ? S.wall ?? 0.25 : lerp(0.92 + 0.35 * kAll + 0.18 * sn + 0.3 * first, 0.3, hush),
      beam: (inGap ? 0.14 : lerp(0.5 + 0.25 * kAll + 0.3 * first, 0.62, hush)) * (S.beam ?? 1), floor: inGap ? 0.4 : 0.6, dust: 1,
      rippleX: onHand ? PALM_X + 0.1 : 0, rippleZ: 0,
    });

    // ---- the gap lettering: one composition per gap. The words keep their places and cut in as they are sung.
    {
      const T = this.type, spec = inGap ? S.type : null, words = spec ? gapWords(bar) : [];
      T.group.visible = words.length > 0;
      if (T.group.visible) {
        const n = words.filter((o) => o.t0 <= t + 1e-6).length;
        T.paint(words.map((o) => o.w), n, spec.size, spec.holes || {});
        const sc = Array.isArray(spec.sc) ? spec.sc : [spec.sc ?? 1, spec.sc ?? 1];
        // a phrase with a hole in it: the hole is where the lens sees the hanging twin
        const hx = spec.hole === undefined ? 0 : (S.pos[0] * spec.pos[2]) / S.pos[2] - T.hole(spec.hole) * sc[0];
        T.group.position.set(spec.pos[0] + hx, spec.pos[1], spec.pos[2]);
        T.group.rotation.set(spec.flat ? -Math.PI / 2 : 0, 0, 0);
        T.group.scale.set(sc[0], sc[1], 1);
        T.gain = spec.gain ?? 1.3;
      }
    }

    // ---- deck
    const deck = kit.use(kit.deck, this.root);
    deck.base(t, { pulse: 1 });
    deckDance(t, deck, head, cam.pos);
    // the 56 eyes blink once on "eyes", and shut for good on 66.8
    const blink = hopc((t - b(20, 0.22)) / 0.15), shut = span(t, T_SHUT, T_SHUT + 0.05);
    const dg = S.dg ?? 0.8;
    for (let i = 0; i < 56; i++) {
      const c = deck.cards[i], isBack = t >= backsAt(deck.slots[i].col) + 0.13;
      // the Jack is the brightest thing in the room: the ivory faces are taken down behind him (the dark backs need less);
      // in the cold gap the deck is only a hint behind the lettering
      c.gain = inGap ? (isBack ? 0.5 : 0.45) : isBack ? lerp(0.84 + 0.1 * kAll, 0.42, hush) : dg + 0.08 * kAll;
      this.lids.place(deck, i, t >= T_BACKS + 0.4 ? Math.max(blink, shut) : 0);
    }

    // ---- the Jack
    const jack = kit.use(kit.jack, this.root);
    jack.group.position.set(0, lp.lift, 0);
    jack.set(pose, { featherLag: featherLag(this.dance, td), cracks: cracks(t), gild: gild(t), selfCracks: selfSeams(t), selfGild: selfSeams(t) });

    // ---- landing sparks (54.4 and the landing kicks of bars 17 and 18; the two floor-touch landings are quiet)
    {
      const big = bar === 17 && x < 1.4;
      const age = big ? t - T0 : x >= 1.4 && bar < 19 ? x - 1.4 : -1;
      this.sparks.fire(age, [pose.x, 0.03, -0.1], { speed: big ? 11 : 8.5, spread: [1.25, big ? 0.9 : 0.7, 0.8], life: big ? 0.8 : 0.55, gain: big ? 1.3 : 1.2 });
    }
    // ---- the palm on the mirror: a small flash and a few sparks on every slap
    {
      const ds = sinceIn(t, PALM_SLAPS), on = onHand && ds < 0.4;
      const hx = PALM_X + 0.1;
      this.flash.group.visible = on;
      if (on) {
        const k = decay(ds, 0.04);
        this.flash.group.position.set(hx, 0, 0.06); this.flash.group.scale.setScalar(0.2 + 0.3 * k);
        this.flash.gain = 1.5 * k;
      }
      this.handSparks.fire(on ? ds : -1, [hx, 0.02, 0.08], { speed: 6, spread: [0.9, 0.5, 0.7], life: 0.36, gain: 1.1 });
    }

    // ---- the ruler (bar 18, "ten feet tall")
    {
      const R = this.ruler, tA = b(18, 2.4), on = t >= tA - 1e-6 && t < at(19);
      R.group.visible = on;
      if (on) {
        R.group.position.set(-0.36, RULER.h / 2, -0.12);
        const H = this.tallY * ease.outCubic(span(t, tA, tA + 0.3));
        const tipY = Math.max(jack.world("tipL").y, jack.world("tipR").y) + 0.03;
        // the measuring arm rides on his fingertips up to the "10", and stays there when he comes down
        const armY = t >= b(18, 3.0) ? this.tallY : Math.min(H, tipY);
        R.paint(H, this.tallY / 10, armY, 1.34 * ease.outCubic(span(t, tA, tA + 0.12)));
      }
    }

    // ---- the giant eye on the wall (from 62.8)
    {
      const E = this.eye, on = t >= T_BACKS - 1e-6 && !S.noEye;
      E.group.visible = on;
      if (on) {
        E.group.position.set(0, S.eyeY ?? 3.8, -7.36); E.group.scale.setScalar(S.eyeS ?? 1);
        const opening = ease.outBack(span(t, T_BACKS + 0.1, T_BACKS + 0.36), 2.2);
        const gapShut = bar === 20 ? span(x, 0.8, 0.9) * (1 - span(x, 1.4, 1.46)) : 0;
        const endShut = span(t, T_SHUT, T_SHUT + 0.07);
        E.paint(opening * (1 - blink) * (1 - gapShut) * (1 - endShut), clamp(head[0] * 0.6, -1, 1), clamp((head[1] - 2.6) * 0.55, -1, 0.4));
        E.eye.gain = inGap ? 0.3 : lerp(1 + 0.25 * kAll, 0.7, hush);
      }
    }
  },
};
