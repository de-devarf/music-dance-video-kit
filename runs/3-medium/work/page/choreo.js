// Choreography timelines, in beats (one beat = 0.8 s, bar = 4 beats).
import { compile, POSES } from "./poses.js";

const PI = Math.PI;
const kp = { ...POSES.kneel, lf: 0.2, hp: 0.5, lhx: 0.025, lhy: 0.04, lhz: 0.2, rhx: -0.025, rhy: 0.04, rhz: 0.2, lex: 0.8, ley: -0.7, lez: 0, rex: -0.8, rey: -0.7, rez: 0 };
const ears = { ...POSES.coverEyes, lhx: 0.13, rhx: -0.13, lhy: 0.37, rhy: 0.37, lhz: 0.03, rhz: 0.03, hp: 0.25, lf: 0.2, py: 0.86, lfx: 0.22, rfx: -0.22 };
const faceoff = { ...POSES.stand, lf: 0.14, hp: -0.04, lhx: 0.25, lhy: -0.34, rhx: -0.25, rhy: -0.34 };

// ---- hero ----
export const HERO = compile([
  // HOOK 1 (beats 0-16): facing the mirror, no drums: slow, held gestures
  [0, "still", 0],
  [2.5, "reach", 0.7, { ease: "io" }],
  [3.6, "rise", 0.45, { ease: "io" }],
  [4.2, "lookDown", 0.4, { ease: "io" }],
  [4.95, "runA", 0.5, { ease: "io" }],
  [5.5, "runB", 0.5, { ease: "io" }],
  [6.05, "runA", 0.5, { ease: "io" }],
  [7.1, "tall", 0.9, { ease: "io" }],
  [8.2, "tall", 0],
  [9.3, "pointFront", 0.45],
  [10.2, "pointFront", 0],
  [11.4, "stand", 1.0, { ease: "io", rz: 0.4, lf: 0.12 }],
  [12.75, "touch", 1.1, { ease: "io", rz: 0.83 }],
  [13.97, "touch", 0],
  [14.2, "palmOut", 0.22, { rz: 0.6, lf: -0.1 }],
  [14.97, "palmOut", 0],
  [15.35, "stagger", 0.35, { rz: 0.1 }],
  [16.0, "turnAway", 0.6, { ease: "io", rz: 0.0 }],
  // VERSE, quiet (16-32): the gold room, small smooth groove
  [16.01, "rockR", 0, { rz: 0, ry: 0 }],
  [17, "rockL", 0.5], [18, "stepR", 0.6, { ease: "io" }], [19, "pointUp", 0.4],
  [20, "rockL", 0.6, { ease: "io" }], [21, "lock", 0.35], [22, "waveR", 0.6, { ease: "io" }], [23, "waveL", 0.5],
  [24, "rockR", 0.6, { ease: "io" }], [25, "heart", 0.5], [26, "heart", 0, { hp: 0.4, lf: 0.14 }], [27, "open", 0.5, { ease: "io" }],
  [27.6, "open", 0],
  [29.4, "lookDown", 1.6, { ease: "io" }],
  [31.0, "lookDown", 0],
  [31.7, "stand", 0.5, { hp: -0.15 }],
  // VERSE, loud (32-64)
  [32, "lowWide", 0.28], [33, "chestPop", 0.3], [33.5, "contract", 0.3], [34, "slideR", 0.4], [34.75, "rockL", 0.4], [35, "pointUp", 0.25], [35.5, "low", 0.35],
  [36, "slideL", 0.4], [37, "flex", 0.3], [37.5, "hipsR", 0.3], [38, "hipsL", 0.35], [38.5, "hipsR", 0.35], [39, "dab", 0.3], [39.6, "low", 0.4],
  [40.45, "shrug", 0.5, { ease: "io" }], [41, "open", 0.4], [42, kp, 0.7, { ease: "io" }], [43.5, kp, 0],
  [43.95, "stand", 0.4], [44.05, "contract", 0.1], [45.2, "cageGrip", 0.4], [46, "lean", 0.4], [46.5, "leanL", 0.4], [47, "flex", 0.3], [47.5, "stagger", 0.35],
  [48, "low", 0.3], [49, "armsUp", 0.9, { ease: "io", ry: 2 * PI }], [49.5, "frameFace", 0.35], [50, "kick", 0.35], [50.5, "stepR", 0.35], [51, "pointFront", 0.3], [51.5, "cross", 0.4],
  [52, "rockR", 0.4], [52.5, "rockL", 0.4], [53, "tee", 0.3], [53.5, "hipsR", 0.35], [54.1, "stagger", 0.35], [54.6, "staggerL", 0.4], [55.0, "fallenL", 0.35], [55.4, "windR", 0.35],
  [55.7, "throwR", 0.25], [56.4, "throwR", 0], [57, "cross", 0.4], [58, "hipsR", 0.4], [58.6, ears, 0.4], [59.3, "scarL", 0.4],
  [60, "scarR", 0.5, { ease: "io" }], [61, "chestPop", 0.3], [61.4, "lock", 0.3], [62, "pointDown", 0.4], [63.35, "open", 0.6, { ease: "io" }], [64, "open", 0],
  // BREAK (64-68): back in the mirror room, back turned to the mirror
  [64.01, "still", 0, { ry: 3 * PI, rz: 0 }],
  [66.0, "turnAway", 0.35],
  [66.6, "still", 0.3],
  [67.1, "low", 0.5, { ry: 4 * PI, ease: "io" }],
  [67.62, "windR", 0.4, { rz: 0.35 }],
  [67.97, "throwR", 0.3, { rz: 0.85, ease: "in" }],
  // HOOK A (68-84): the reflection is out; mirrored duet
  [68.02, "low", 0, { rz: 0 }],
  [68.45, "lowWide", 0.4], [69, "armsUp", 0.3], [69.5, "lock", 0.3], [70, "slideR", 0.4], [70.75, "slideL", 0.5], [71.4, "rise", 0.4], [72, "lowWide", 0.45],
  [72.5, "runA", 0.35], [73, "runB", 0.4], [73.5, "runA", 0.4], [74, "runB", 0.4], [74.5, "contract", 0.35], [75, "flex", 0.3], [75.8, "tall", 0.5], [76.3, "tall", 0],
  [77, "palmOut", 0.6, { ry: 4 * PI + PI / 2, rx: 0.36, ease: "io" }], [78, "palmOutL", 0.45], [78.5, "lock", 0.3], [79, "frameFace", 0.3], [79.5, "frameFaceL", 0.35],
  [80.3, faceoff, 0.6, { rx: 0.64, ease: "io" }], [81.2, faceoff, 0],
  [82, "cross", 0.7, { ry: 4 * PI, rx: 0, ease: "io" }], [83, "tall", 0.4], [83.6, "low", 0.4],
  // HOOK B (84-99): the crew, unison
  [84, "lowWide", 0.3], [84.5, "lock", 0.3], [85, "armsUp", 0.3], [85.5, "contract", 0.3], [86, "slideR", 0.4], [86.6, "slideL", 0.45], [87.35, "rise", 0.45], [88, "lowWide", 0.45],
  [88.5, "tee", 0.35], [89, "waveR", 0.3], [89.5, "waveL", 0.4], [90, "waveR", 0.4], [90.5, "tee", 0.3], [91, "armsUp", 0.3], [91.8, "tall", 0.5], [92.2, "tall", 0],
  [92.6, "flex", 0.35], [93, "dab", 0.3], [93.5, "dabL", 0.4], [94, "pointFront", 0.35], [94.5, "cross", 0.35], [95, "lock", 0.3], [95.5, "frameFace", 0.35], [96.3, "still", 0.6, { ease: "io", hp: -0.05 }],
  [97, "rockR", 0.4], [97.35, "rockL", 0.3], [97.73, "lowWide", 0.3], [98.24, "armsUp", 0.3], [98.5, "proud", 0.24],
]);

// ---- the reflection while it is still inside the mirror (hook 1 and the break) ----
export const REFL = compile([
  [0, "still", 0],
  [2.5, "reach", 0.7, { ease: "io" }],
  [3.6, "kneel", 0.6, { ease: "io" }],            // "rise and fall": he rises, the mirror shows the fall
  [4.6, "kneel", 0],
  [5.5, "lookHands", 0.8, { ease: "io" }],        // "xxxxxxx xxxx xx xxxxx": the mirror stays and looks
  [7.1, "still", 0.9, { ease: "io", hp: 0.15 }],
  [9.3, "still", 0],
  [9.9, "still", 0.3, { hy: 0.5 }], [10.4, "still", 0.4, { hy: -0.5 }], [10.9, "still", 0.4, { hy: 0.4 }], [11.3, "still", 0.35, { hy: 0 }],  // "don't you lie"
  [11.4, "stand", 0.1, { rz: 0.4, lf: 0.12 }],
  [12.75, "touch", 1.1, { ease: "io", rz: 0.83 }],
  [16.0, "touch", 0],
  [64, "touch", 0, { rz: 0.83 }],
  [66.0, "touch", 0],
  [67.1, "low", 0.5, { rz: 0.0, ease: "io" }],
  [67.62, "windR", 0.4, { rz: 0.35 }],
  [67.97, "throwR", 0.3, { rz: 0.85, ease: "in" }],
]);
