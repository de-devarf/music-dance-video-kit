// The hook's signature routine: four bars, one per hook line. Danced solo (with the twin) in bars 17-20 (S17)
// and by the whole hall of mirrors in bars 21-24 (S21).
//   const d = hookDance(at(17));           // a dance whose first bar starts at that time
//   const pose = perform(d, t, { bounce: 0.06, nod: 4 });   then leapPose(pose, leap(t)) as in every gap bar
// Per bar: kick +0.0, snare +0.8 (take-off), GAP to +1.4, kick +1.4 (landing), ticks +1.6 +1.8, kick +2.0,
// snare +2.4, kick +2.8, tick +3.0.  The air poses (+0.9) are what he holds while he hangs.
import { BAR } from "./time.js";
import { dance, combine, reach, fullPose, POSES } from "./choreo.js";

const FL = "flat", FI = "fist", PT = "point", OP = "open";
const shh = () => {            // finger to the lips
  const p = fullPose({ aL: [22, 26, 0], hL: OP, hR: PT, head: 4, fL: [-0.2, 0, 0], fR: [0.2, 0, 0] });
  return reach(p, "R", 0.2, 1.67, 1, 128);
};
const eyeHand = () => {        // right hand flat across the eye
  const p = fullPose({ aL: [40, -96, 0], hL: FI, hR: FL, head: -3, fL: [-0.2, 0, 0], fR: [0.2, 0, 0] });
  return reach(p, "R", 0.2, 1.9, 1, 178);
};

/** The key list of the routine for the four bars starting at time B (seconds). `last` = true gives the film's
 *  final bar instead of bar 4's ending: he lands with his fingertip ON the mirror and stays there. */
export function hookKeys(B, { last = false } = {}) {
  const b = (bar, x) => B + bar * BAR + x;
  const K = [
    // ---- bar 1: "(Xxxxxx,) xxxxxx xx xxx xxxx, xxxx xx xxx xxx' xxxx xxx xxxx"
    { t: b(0, 0.0), pose: combine("stand", "frame", { head: 6 }), in: 0.09 },
    { t: b(0, 0.4), pose: combine("stepR", "frameR", { head: -4 }), in: 0.13 },
    { t: b(0, 0.9), pose: { aL: [150, 0, 0], aR: [150, 0, 0], hL: OP, hR: OP, head: 12 }, in: 0.12 },                    // air: a star
    { t: b(0, 1.4), pose: combine("plie", "kingTut"), in: 0.08 },                                                       // LAND
    { t: b(0, 1.6), pose: combine("plie", "sL", { face: -1 }), in: 0.08 },
    { t: b(0, 1.8), pose: combine("plie", "sR", { face: 1 }), in: 0.08 },
    { t: b(0, 2.0), pose: combine("akimbo", { head: 8, spine: -5, pelvis: 4 }), in: 0.1 },
    { t: b(0, 2.4), pose: combine("stand", "shrug"), in: 0.12 },                                                        // "who gon'"
    { t: b(0, 2.8), pose: "tall", in: 0.13 },                                                                           // "rise"
    { t: b(0, 3.0), pose: combine("squat", { aL: [34, 40, 0], aR: [34, 40, 0], head: -16 }), in: 0.1, ease: "drop" },   // "fall"
    // ---- bar 2: "X'xx xxxx xxxxxxx xxxx xx xxxxx, xxxxx X'x xxxxxxxx xxx xxxx xxxx"
    { t: b(1, 0.0), pose: "runL", in: 0.12 },
    { t: b(1, 0.2), pose: "runR", in: 0.11 },
    { t: b(1, 0.4), pose: "runL", in: 0.11 },
    { t: b(1, 0.6), pose: "runR", in: 0.11 },
    { t: b(1, 0.9), pose: { aL: [165, 0, 0], aR: [-30, -60, 0], hL: FI, hR: FI, spine: -8, head: 8 }, in: 0.12 },       // air: frozen mid-stride
    { t: b(1, 1.4), pose: combine("plie", "cross", { head: -22, y: -0.3 }), in: 0.08 },                                 // LAND on "flaws": hides
    { t: b(1, 1.6), pose: combine("plie", "flexL", { head: -10 }), in: 0.08 },
    { t: b(1, 1.8), pose: combine("plie", "flexR", { head: 0 }), in: 0.08 },
    { t: b(1, 2.0), pose: "proud", in: 0.1 },                                                                           // "I'm standing"
    { t: b(1, 2.4), pose: combine("toes", "pointUp"), in: 0.11 },                                                       // "ten"
    { t: b(1, 2.8), pose: combine("tall", { stretch: 1.1 }), in: 0.11 },                                                // "feet tall"
    { t: b(1, 3.0), pose: combine("tall", { stretch: 1.13, head: 22 }), in: 0.07 },
    // ---- bar 3: "Xxxxxx, xxxxxx, xxx'x xxx xxx, X xxx xxx xx xx xx xxxx"
    { t: b(2, 0.0), pose: combine("stand", "frameR", { head: 4 }), in: 0.12 },
    { t: b(2, 0.4), pose: combine("stepL", "frame", { head: -4 }), in: 0.13 },
    { t: b(2, 0.9), pose: { aL: [-8, -112, 0], aR: [-8, -112, 0], hL: FL, hR: FL, turn: 360, head: -6 }, in: 0.3, ease: "soft" },   // air: one full paper spin
    { t: b(2, 1.4), pose: combine("floorTouch", { hR: PT, turn: 360, aR: [8, 0, 0], y: -0.8 }), in: 0.08 },             // LAND on "lie": fingertip to the mirror
    { t: b(2, 1.6), pose: combine("floorTouch", { hR: PT, turn: 360, aR: [8, 0, 0], y: -0.8, face: -1, head: -10 }), in: 0.08 },
    { t: b(2, 1.8), pose: combine("floorTouch", { hR: PT, turn: 360, aR: [8, 0, 0], y: -0.8, face: 1, head: -30 }), in: 0.08 },
    { t: b(2, 2.0), pose: { ...eyeHand(), turn: 360 }, in: 0.14 },                                                       // "I can": hand over the eye
    { t: b(2, 2.4), pose: combine("stand", "kingTut", { face: 1, turn: 360, aL: [20, -110, 0], aR: [90, 90, 90] }), in: 0.1 },   // "see": the hand opens away
    { t: b(2, 2.8), pose: combine("stand", "frame", { turn: 360 }), in: 0.1 },                                          // "in my"
    { t: b(2, 3.0), pose: combine("stand", "frameR", { turn: 360 }), in: 0.08 },
  ];
  if (!last) K.push(
    // ---- bar 4: "... xx xxxxxxx xxxxx xxxx, xxxx xxxx xx xxx xxxxxxx"
    { t: b(3, 0.0), pose: { ...eyeHand(), turn: 360 }, in: 0.12 },
    { t: b(3, 0.4), pose: combine("stand", "box", { turn: 360 }), in: 0.14 },                                           // "eyes": forearms across the eyes
    { t: b(3, 0.9), pose: { aL: [34, -118, 0], aR: [34, -118, 0], hL: FI, hR: FI, head: -20, turn: 360 }, in: 0.12 },   // air: tucked
    { t: b(3, 1.4), pose: combine("floorTouch", { turn: 360 }), in: 0.08 },                                             // LAND "every": palm on the mirror
    { t: b(3, 1.6), pose: combine("floorTouch", { turn: 360, aR: [52, 30, 0] }), in: 0.09 },                            // palm lifts
    { t: b(3, 1.8), pose: combine("floorTouch", { turn: 360 }), in: 0.07 },                                             // slap
    { t: b(3, 1.9), pose: combine("floorTouch", { turn: 360, aR: [52, 30, 0] }), in: 0.07 },
    { t: b(3, 2.0), pose: combine("floorTouch", { turn: 360 }), in: 0.07 },                                             // slap ("time")
    { t: b(3, 2.4), pose: combine("stand", "table", { turn: 360 }), in: 0.14 },                                         // "even": arms level
    { t: b(3, 2.8), pose: { ...shh(), turn: 360 }, in: 0.12 },                                                           // "no one": finger to lips
    { t: b(3, 3.0), pose: { ...shh(), turn: 360, face: -1 }, in: 0.09 },                                                 // the head snaps away
    { t: b(4, 0.0), pose: combine("stand", "frame", { turn: 360, head: 6 }), in: 0.09 },
  );
  else K.push(
    // ---- the last bar of the film: eyes, the last leap, and the touch
    { t: b(3, 0.0), pose: { ...eyeHand(), turn: 360 }, in: 0.12 },
    { t: b(3, 0.4), pose: combine("stand", "proud", { turn: 360, head: 4 }), in: 0.16 },                                // "eyes": he simply stands and looks
    { t: b(3, 0.9), pose: { aL: [150, 0, 0], aR: [150, 0, 0], hL: OP, hR: OP, head: 12, turn: 360 }, in: 0.12 },        // air: the star again
    { t: b(3, 1.4), pose: combine("floorTouch", { hR: PT, turn: 360, aR: [8, 0, 0], y: -0.86 }), in: 0.08 },            // LAND: fingertip ON the mirror. Hold.
  );
  return K;
}
/** The routine as a dance. */
export function hookDance(B, opts) { return dance(hookKeys(B, opts)); }
