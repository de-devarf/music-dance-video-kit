// Pose library. Each entry is a partial pose merged over the rest pose (see rig.js for the fields).
// Arms are [upper-arm direction, forearm direction] in chest space; +x is the figure's left, +z forward.
// Feet are [x, sole height, z, yaw, pitch]. "m:" in front of a name anywhere in a dance means its mirror image.
import { makePose, mirrorPose } from "./rig.js";

// Arm shapes, written for the LEFT arm; R() mirrors one to the right.
const A = {
  down: [0.16, -0.98, 0.02, 0.1, -0.97, 0.2],
  loose: [0.22, -0.95, 0.1, 0.05, -0.8, 0.55],
  out: [1, 0.02, 0, 1, 0.08, 0.05],
  outLow: [0.8, -0.6, 0, 0.9, -0.42, 0.1],
  up: [0.3, 0.94, 0.05, 0.12, 0.99, 0.02],
  upV: [0.55, 0.83, 0.0, 0.5, 0.86, 0.05],
  upBent: [0.75, 0.6, 0.1, 0.1, 0.98, 0.15],
  flex: [0.98, 0.12, 0.05, 0.05, 0.99, 0.12],
  fwd: [0.12, -0.05, 0.99, 0.02, 0.02, 1],
  fwdLow: [0.15, -0.6, 0.78, 0.05, -0.25, 0.96],
  point: [0.05, 0.02, 1, -0.02, 0.03, 1],
  cross: [0.2, -0.82, 0.52, -0.95, 0.12, 0.28],
  crossHi: [0.2, -0.78, 0.58, -0.93, 0.3, 0.2],
  heart: [0.35, -0.82, 0.42, -0.8, 0.5, 0.33],
  pray: [0.38, -0.78, 0.5, -0.62, 0.62, 0.48],
  hip: [0.62, -0.74, -0.25, -0.55, -0.62, 0.55],
  pumpFwd: [0.1, -0.72, 0.68, -0.1, 0.55, 0.83],
  pumpBack: [0.18, -0.72, -0.67, 0.1, -0.35, 0.93],
  guard: [0.3, -0.75, 0.6, -0.15, 0.8, 0.58],
  shoulder: [-0.1, -0.5, 0.86, -0.72, 0.68, -0.1],     // hand brushes the opposite shoulder
  back: [0.35, -0.8, -0.48, 0.2, -0.75, -0.62],
  wide: [0.85, -0.45, 0.25, 0.8, -0.3, 0.5],
  reach: [0.25, 0.25, 0.94, 0.1, 0.2, 0.97],
  face: [0.3, -0.5, 0.8, -0.4, 0.88, 0.25],            // hand in front of the face
  sweepLow: [0.5, -0.8, 0.3, 0.75, -0.6, 0.25],
  floor: [0.25, -0.9, 0.35, 0.05, -0.95, 0.3],
  crownHold: [0.5, 0.55, 0.65, -0.35, 0.85, 0.4],
  shrug: [0.6, -0.72, 0.3, 0.75, 0.2, 0.62],
  slash: [-0.45, 0.35, 0.82, -0.75, 0.55, 0.35],       // arm thrown across the body, high
  clap: [0.3, -0.45, 0.84, -0.6, 0.35, 0.72],
};
const R = (a) => [-a[0], a[1], a[2], -a[3], a[4], a[5]];
const arms = (l, r = l) => ({ lArm: A[l].slice(), rArm: R(A[r]) });

const P = {};
const def = (name, ...parts) => { P[name] = makePose(...parts); };

def("rest");
def("stand", { lFoot: [0.13, 0, 0, 0.22, 0], rFoot: [-0.13, 0, 0, -0.22, 0], hip: [0, -0.015, 0] }, arms("down"));
def("neutral", { lFoot: [0.2, 0, 0.02, 0.3, 0], rFoot: [-0.2, 0, -0.02, -0.3, 0], hip: [0, -0.05, 0], spine: [0.04, 0, 0] }, arms("loose"));

// --- Statues and story poses ----------------------------------------------------------------------------------
def("crouch", { hip: [0, -0.52, -0.1], hipRot: [0.35, 0, 0], spine: [0.75, 0, 0], head: [0.5, 0, 0],
  lFoot: [0.16, 0, 0.1, 0.3, 0], rFoot: [-0.16, 0, 0.1, -0.3, 0], lKnee: [0.35, 0], rKnee: [-0.35, 0] },
  { lArm: [0.25, -0.75, 0.6, -0.2, -0.75, 0.62], rArm: [-0.25, -0.75, 0.6, 0.2, -0.75, 0.62] });
def("kneel", { hip: [0, -0.5, 0.0], hipRot: [0.05, 0, 0], spine: [0.1, 0, 0], head: [0.25, 0, 0],
  lFoot: [0.15, 0, 0.32, 0.1, 0], rFoot: [-0.14, 0, -0.42, 0, 1.25], rKnee: [0, 0.3] }, arms("down"));
def("kneelPray", P.kneel, arms("pray"), { head: [0.42, 0, 0], spine: [0.22, 0, 0], lGrip: 0.05, rGrip: 0.05, lPalm: [-1, 0, 0.1], rPalm: [1, 0, 0.1] });
def("kneelFall", { hip: [0.04, -0.56, -0.05], hipRot: [0.3, 0, 0.08], spine: [0.7, 0.15, 0.1], head: [0.55, 0.1, 0],
  lFoot: [0.2, 0, 0.3, 0.2, 0], rFoot: [-0.14, 0, -0.4, 0, 1.25], rKnee: [0, 0.3] },
  { lArm: [0.3, -0.7, 0.65, 0.1, -0.9, 0.42], rArm: [-0.4, -0.6, 0.7, -0.1, -0.92, 0.38], lGrip: 0, rGrip: 0 });
def("tall", { hip: [0, 0.0, 0.02], spine: [-0.14, 0, 0], head: [-0.2, 0, 0],
  lFoot: [0.26, 0, 0, 0.4, 0], rFoot: [-0.26, 0, 0, -0.4, 0], lGrip: 1, rGrip: 1 },
  { lArm: [0.42, -0.88, -0.18, 0.3, -0.92, 0.25], rArm: [-0.42, -0.88, -0.18, -0.3, -0.92, 0.25] });
def("proud", { hip: [0.0, 0.0, 0.02], spine: [-0.12, 0, 0], head: [-0.1, 0.0, 0],
  lFoot: [0.15, 0, 0.0, 0.3, 0], rFoot: [-0.15, 0, 0.0, -0.3, 0],
  lArm: [0.2, -0.96, -0.16, 0.14, -0.98, 0.1], rArm: [-0.2, -0.96, -0.16, -0.14, -0.98, 0.1], lGrip: 0.6, rGrip: 0.6 });
def("lookHands", { hip: [0, -0.04, 0], spine: [0.22, 0, 0], head: [0.5, 0, 0], lFoot: [0.15, 0, 0, 0.25, 0], rFoot: [-0.15, 0, 0, -0.25, 0],
  lArm: [0.3, -0.72, 0.62, -0.25, 0.3, 0.92], rArm: [-0.3, -0.72, 0.62, 0.25, 0.3, 0.92], lGrip: 0, rGrip: 0, lPalm: [0, 1, -0.3], rPalm: [0, 1, -0.3] });
def("pointMirror", { hip: [0, -0.06, 0.05], hipRot: [0, -0.3, 0], spine: [0.12, -0.25, 0], head: [0.05, 0.3, 0],
  lFoot: [0.2, 0, 0.22, 0.2, 0], rFoot: [-0.2, 0, -0.2, -0.5, 0], rArm: R(A.back), lArm: A.point.slice(), lGrip: 1, lPoint: 1, rGrip: 1 });
def("reachGlass", { hip: [0, -0.03, 0.08], spine: [0.1, 0, 0], head: [0.0, 0, 0], lFoot: [0.14, 0, 0.16, 0.15, 0], rFoot: [-0.14, 0, -0.16, -0.3, 0],
  lArm: A.reach.slice(), rArm: R(A.down), lGrip: 0, lPalm: [0, 0, 1] });
def("stumble", { hip: [-0.16, -0.2, -0.12], hipRot: [-0.1, 0.25, -0.22], spine: [-0.3, 0.3, -0.25], head: [-0.2, -0.3, 0.2],
  lFoot: [0.28, 0.25, 0.3, 0.4, -0.5], rFoot: [-0.2, 0, -0.2, -0.3, 0], lArm: A.upBent.slice(), rArm: R(A.wide), lGrip: 0, rGrip: 0 });
def("shield", { hip: [0, -0.12, -0.06], spine: [0.1, 0.35, 0], head: [0.25, 0.5, 0], lFoot: [0.2, 0, 0.1, 0.3, 0], rFoot: [-0.2, 0, -0.14, -0.4, 0],
  lArm: A.face.slice(), rArm: R(A.guard), lGrip: 0, rGrip: 0.2 });
def("openArms", { hip: [0, -0.02, 0], spine: [-0.12, 0, 0], head: [-0.22, 0, 0], lFoot: [0.2, 0, 0, 0.35, 0], rFoot: [-0.2, 0, 0, -0.35, 0],
  lGrip: 0, rGrip: 0, lPalm: [0, 0.4, 1], rPalm: [0, 0.4, 1] }, arms("outLow"));
def("speak", { hip: [0, -0.03, 0.03], spine: [0.08, 0, 0], head: [-0.05, 0, 0], lFoot: [0.16, 0, 0.08, 0.2, 0], rFoot: [-0.16, 0, -0.06, -0.3, 0],
  lArm: [0.4, -0.6, 0.7, 0.3, 0.3, 0.9], rArm: R(A.heart), lGrip: 0, rGrip: 0.1, lPalm: [0, 1, 0] });

// --- Groove vocabulary ----------------------------------------------------------------------------------------
// Two-step: weight shifts side to side, free foot taps next to the standing one.
def("stepL", { root: [0.0, 0, 0], hip: [0.12, -0.08, 0], hipRot: [0, 0.12, 0.07], spine: [0.07, -0.16, -0.09], head: [0.05, 0.1, 0.05],
  lFoot: [0.28, 0, 0.02, 0.35, 0], rFoot: [0.05, 0, 0.0, -0.1, 0.45],
  lArm: [0.35, -0.85, -0.3, 0.2, -0.6, 0.76], rArm: [-0.3, -0.8, 0.5, 0.0, -0.1, 0.99], lGrip: 0.7, rGrip: 0.7 });
def("stepLdown", P.stepL, { hip: [0.14, -0.2, 0.0], spine: [0.16, -0.2, -0.1] });
// Rock back / lean with crossed arms (b-boy stance).
def("bboy", { hip: [-0.05, -0.07, -0.05], hipRot: [-0.05, 0.2, -0.05], spine: [-0.2, 0.1, 0.06], head: [0.1, -0.25, -0.08],
  lFoot: [0.2, 0, 0.14, 0.5, 0], rFoot: [-0.16, 0, -0.12, -0.25, 0], lGrip: 0.6, rGrip: 0.6 },
  { lArm: A.crossHi.slice(), rArm: R(A.cross) });
// Rise: up on the toes, arms thrown high.
def("rise", { hip: [0, 0.05, 0], spine: [-0.2, 0, 0], head: [-0.38, 0, 0], lFoot: [0.15, 0, 0, 0.2, 0.6], rFoot: [-0.15, 0, 0, -0.2, 0.6], lGrip: 0, rGrip: 0 },
  arms("upV"));
def("riseOne", { hip: [-0.04, 0.03, 0], hipRot: [0, 0, 0.08], spine: [-0.16, -0.12, 0.1], head: [-0.3, 0.15, 0], lFoot: [0.16, 0, 0, 0.25, 0.45], rFoot: [-0.18, 0, 0, -0.3, 0],
  lArm: A.up.slice(), rArm: R(A.outLow), lGrip: 0, rGrip: 0.3 });
// Fall: drop low, one hand to the floor.
def("drop", { hip: [0.02, -0.56, -0.02], hipRot: [0.2, 0, 0], spine: [0.5, 0.1, 0], head: [0.1, 0, 0],
  lFoot: [0.3, 0, 0.12, 0.6, 0], rFoot: [-0.3, 0, 0.0, -0.6, 0], lKnee: [0.6, 0], rKnee: [-0.6, 0],
  lArm: [0.3, -0.8, 0.52, 0.0, -0.95, 0.3], rArm: [-0.75, -0.3, -0.58, -0.6, -0.6, 0.52], lGrip: 0, rGrip: 0.8 });
def("dropWide", { hip: [0, -0.45, -0.06], hipRot: [0.25, 0, 0], spine: [0.35, 0, 0], head: [-0.3, 0, 0],
  lFoot: [0.36, 0, 0.05, 0.65, 0], rFoot: [-0.36, 0, 0.05, -0.65, 0], lKnee: [0.7, 0], rKnee: [-0.7, 0], lGrip: 1, rGrip: 1 },
  { lArm: [0.5, -0.5, 0.7, -0.3, -0.75, 0.58], rArm: [-0.5, -0.5, 0.7, 0.3, -0.75, 0.58] });
// Running man: knee up, then the split slide.
def("runUpL", { hip: [0, -0.07, 0.0], spine: [0.2, 0.18, 0], head: [-0.08, -0.12, 0],
  lFoot: [0.1, 0.42, 0.22, 0.0, 0.5], rFoot: [-0.1, 0, 0.0, -0.15, 0], lKnee: [0, 0.6],
  lArm: A.pumpBack.slice(), rArm: R(A.pumpFwd), lGrip: 1, rGrip: 1 });
def("runSplitL", { hip: [0, -0.12, 0.02], spine: [0.12, -0.12, 0], head: [-0.03, 0.08, 0],
  lFoot: [0.1, 0, 0.3, 0.0, 0], rFoot: [-0.1, 0, -0.3, -0.15, 0.5],
  lArm: A.pumpFwd.slice(), rArm: R(A.pumpBack), lGrip: 1, rGrip: 1 });
// Real run cycle frames (for running on the spot, side-on).
def("sprintL", { hip: [0, -0.06, 0.03], hipRot: [0.2, 0.1, 0], spine: [0.3, -0.22, 0], head: [-0.25, 0.1, 0],
  lFoot: [0.09, 0.3, 0.42, 0, -0.3], rFoot: [-0.09, 0.12, -0.52, 0, 1.0], lKnee: [0, 0.8], rKnee: [0, 0.2],
  lArm: [0.12, -0.6, -0.78, 0.05, -0.75, 0.3], rArm: [-0.12, -0.65, 0.72, 0.1, 0.55, 0.8], lGrip: 1, rGrip: 1 });
def("sprintMidL", { hip: [0, -0.1, 0.0], hipRot: [0.18, 0, 0], spine: [0.28, 0, 0], head: [-0.22, 0, 0],
  lFoot: [0.09, 0, 0.1, 0, 0], rFoot: [-0.09, 0.42, -0.2, 0, 0.9], rKnee: [0, 0.6],
  lArm: [0.14, -0.95, -0.2, 0.05, -0.55, 0.8], rArm: [-0.14, -0.95, 0.15, 0.05, -0.3, 0.92], lGrip: 1, rGrip: 1 });
// Hits.
def("chestPop", { hip: [0, -0.06, -0.04], spine: [-0.3, 0, 0], head: [0.22, 0, 0], lFoot: [0.22, 0, 0.02, 0.35, 0], rFoot: [-0.22, 0, 0.02, -0.35, 0],
  lArm: [0.5, -0.8, -0.3, 0.45, -0.55, 0.68], rArm: [-0.5, -0.8, -0.3, -0.45, -0.55, 0.68], lGrip: 1, rGrip: 1 });
def("hunch", { hip: [0, -0.16, -0.03], spine: [0.42, 0, 0], head: [0.3, 0, 0], lFoot: [0.22, 0, 0.02, 0.35, 0], rFoot: [-0.22, 0, 0.02, -0.35, 0],
  lArm: [0.3, -0.7, 0.62, -0.5, -0.2, 0.83], rArm: [-0.3, -0.7, 0.62, 0.5, -0.2, 0.83], lGrip: 1, rGrip: 1 });
def("flexHit", { hip: [0, -0.1, 0], spine: [-0.1, 0, 0], head: [-0.1, 0, 0], lFoot: [0.26, 0, 0, 0.45, 0], rFoot: [-0.26, 0, 0, -0.45, 0], lGrip: 1, rGrip: 1 },
  arms("flex"));
def("tPose", { hip: [0, -0.04, 0], lFoot: [0.24, 0, 0, 0.4, 0], rFoot: [-0.24, 0, 0, -0.4, 0], lGrip: 0, rGrip: 0 }, arms("out"));
def("leanL", { hip: [0.2, -0.12, 0], hipRot: [0, 0, 0.14], spine: [0.05, 0.1, -0.3], head: [0, 0.1, 0.18],
  lFoot: [0.36, 0, 0.02, 0.5, 0], rFoot: [-0.24, 0, 0, -0.3, 0], lKnee: [0.4, 0],
  lArm: A.hip.slice(), rArm: R(A.out), lGrip: 0.8, rGrip: 0 });
def("slashL", { hip: [0.1, -0.12, 0.02], hipRot: [0, -0.3, 0], spine: [0.12, -0.5, -0.05], head: [0.05, 0.4, 0],
  lFoot: [0.26, 0, 0.1, 0.2, 0], rFoot: [-0.22, 0, -0.08, -0.6, 0.35],
  lArm: A.slash.slice(), rArm: R(A.back), lGrip: 0, rGrip: 1 });
def("brushL", { hip: [-0.06, -0.06, 0], hipRot: [0, 0.1, -0.05], spine: [0.0, 0.15, 0.08], head: [0.1, 0.45, 0.12],
  lFoot: [0.2, 0, 0.04, 0.4, 0], rFoot: [-0.2, 0, 0, -0.3, 0], lArm: A.hip.slice(), rArm: R(A.shoulder), lGrip: 0.8, rGrip: 0 });
def("kickL", { hip: [-0.06, -0.04, -0.04], hipRot: [-0.15, 0, 0.06], spine: [-0.18, 0.2, 0.05], head: [0.05, -0.1, 0],
  lFoot: [0.14, 0.5, 0.6, 0, -0.35], rFoot: [-0.14, 0, 0, -0.35, 0], lKnee: [0, 0.4],
  lArm: A.back.slice(), rArm: R(A.fwdLow), lGrip: 1, rGrip: 1 });
def("heelL", { hip: [-0.08, -0.12, -0.03], hipRot: [0, 0.15, 0.05], spine: [0.1, -0.2, 0.06], head: [0, 0.15, 0],
  lFoot: [0.2, 0, 0.36, 0.25, -0.6], rFoot: [-0.14, 0, -0.04, -0.35, 0],
  lArm: A.back.slice(), rArm: R(A.pumpFwd), lGrip: 0.8, rGrip: 0.8 });
def("toeBackL", { hip: [0.04, -0.1, 0.04], hipRot: [0, -0.2, 0], spine: [0.08, 0.25, 0], head: [0, -0.15, 0],
  lFoot: [0.16, 0, -0.34, 0.5, 0.9], rFoot: [-0.14, 0, 0.04, -0.2, 0],
  lArm: A.pumpFwd.slice(), rArm: R(A.back), lGrip: 0.8, rGrip: 0.8 });
def("jumpTuck", { root: [0, 0.42, 0], hip: [0, 0.0, 0], spine: [0.15, 0, 0], head: [-0.1, 0, 0],
  lFoot: [0.18, 0.28, 0.08, 0.3, 0.5], rFoot: [-0.18, 0.28, 0.08, -0.3, 0.5], lKnee: [0.3, 0.5], rKnee: [-0.3, 0.5], lGrip: 1, rGrip: 1 },
  arms("upBent"));
def("land", { hip: [0, -0.3, -0.05], hipRot: [0.15, 0, 0], spine: [0.3, 0, 0], head: [-0.15, 0, 0],
  lFoot: [0.3, 0, 0.04, 0.5, 0], rFoot: [-0.3, 0, 0.04, -0.5, 0], lKnee: [0.5, 0], rKnee: [-0.5, 0], lGrip: 0, rGrip: 0 }, arms("wide"));
def("spinPrep", { hip: [0.03, -0.14, 0], hipRot: [0, 0.5, 0], spine: [0.1, 0.6, 0], head: [0, 0.3, 0],
  lFoot: [0.1, 0, 0, 0.3, 0], rFoot: [-0.3, 0, -0.1, -0.5, 0.3], lArm: A.cross.slice(), rArm: R(A.out), lGrip: 0.6, rGrip: 0 });
def("spinTight", { hip: [0.05, 0.0, 0], spine: [-0.05, -0.2, 0], head: [-0.05, 0, 0],
  lFoot: [0.08, 0, 0, 0.1, 0.5], rFoot: [-0.06, 0.2, 0.06, -0.1, 0.9], rKnee: [-0.5, 0.6], lGrip: 0.8, rGrip: 0.8 },
  { lArm: A.cross.slice(), rArm: R(A.crossHi) });
def("wavePass", { hip: [0, -0.08, 0], spine: [0.0, 0, -0.12], head: [0, 0, 0.1], lFoot: [0.22, 0, 0, 0.35, 0], rFoot: [-0.22, 0, 0, -0.35, 0],
  lArm: [0.9, 0.3, 0.1, 0.8, -0.45, 0.3], rArm: [-0.9, -0.2, 0.1, -0.7, 0.55, 0.3], lGrip: 0, rGrip: 0 });
def("clapHigh", { hip: [0, -0.05, 0], spine: [-0.08, 0, 0], head: [-0.15, 0, 0], lFoot: [0.2, 0, 0, 0.3, 0], rFoot: [-0.2, 0, 0, -0.3, 0],
  lArm: [0.3, 0.55, 0.78, -0.55, 0.75, 0.35], rArm: [-0.3, 0.55, 0.78, 0.55, 0.75, 0.35], lGrip: 0, rGrip: 0, lPalm: [-1, 0, 0], rPalm: [1, 0, 0] });
def("eyes", { hip: [0, -0.05, 0.02], spine: [0.1, 0, 0], head: [-0.05, 0, 0], lFoot: [0.2, 0, 0, 0.3, 0], rFoot: [-0.2, 0, 0, -0.3, 0],
  lArm: [0.55, -0.35, 0.75, -0.5, 0.82, 0.25], rArm: [-0.55, -0.35, 0.75, 0.5, 0.82, 0.25], lGrip: 1, rGrip: 1, lPoint: 1, rPoint: 1 });
def("pointUp", { hip: [-0.05, -0.02, 0], hipRot: [0, 0, 0.1], spine: [-0.12, 0, 0.12], head: [-0.3, 0.1, 0], lFoot: [0.24, 0, 0, 0.4, 0], rFoot: [-0.2, 0, 0, -0.3, 0],
  lArm: A.up.slice(), rArm: R(A.hip), lGrip: 1, lPoint: 1, rGrip: 0.8 });
def("shrugPose", { hip: [0, -0.05, 0], spine: [-0.05, 0, 0], head: [0.05, 0, 0.12], lFoot: [0.22, 0, 0, 0.4, 0], rFoot: [-0.22, 0, 0, -0.4, 0], lGrip: 0, rGrip: 0,
  lPalm: [0, 1, 0.3], rPalm: [0, 1, 0.3] }, arms("shrug"));

// --- More story poses -----------------------------------------------------------------------------------------
def("float", { hip: [0, 0.0, 0], spine: [-0.2, 0, 0], head: [-0.3, 0, 0], lFoot: [0.1, 0.0, -0.03, 0.12, 0.85], rFoot: [-0.1, 0.06, 0.03, -0.12, 0.7],
  lArm: [0.5, -0.82, -0.25, 0.55, -0.8, 0.1], rArm: [-0.5, -0.82, -0.25, -0.55, -0.8, 0.1], lGrip: 0, rGrip: 0, lPalm: [0, 0, 1], rPalm: [0, 0, 1] });
def("lookUp", { hip: [0, -0.02, -0.02], spine: [-0.18, 0, 0], head: [-0.55, 0, 0], lFoot: [0.14, 0, 0, 0.25, 0], rFoot: [-0.14, 0, 0, -0.25, 0] }, arms("down"));
def("headDown", { hip: [0, -0.03, 0], spine: [0.14, 0, 0], head: [0.5, 0, 0], lFoot: [0.14, 0, 0, 0.25, 0], rFoot: [-0.14, 0, 0, -0.25, 0] }, arms("down"));
def("tilt", { hip: [0.02, -0.01, 0], spine: [0.02, 0, 0.04], head: [0.08, 0, 0.3], lFoot: [0.14, 0, 0, 0.25, 0], rFoot: [-0.14, 0, 0, -0.25, 0] }, arms("down"));
def("windup", { hip: [0, -0.08, -0.06], hipRot: [0, 0.35, 0], spine: [0.05, 0.4, 0], head: [0.0, -0.5, 0], lFoot: [0.18, 0, 0.1, 0.3, 0], rFoot: [-0.2, 0, -0.14, -0.5, 0],
  lArm: [0.35, -0.3, -0.85, -0.2, 0.75, 0.6], rArm: R(A.down), lGrip: 1, lPoint: 1, rGrip: 0.6 });
// Point sideways toward the glass (to the figure's left), head turned to follow.
def("pointSide", { hip: [0.08, -0.08, 0], hipRot: [0, 0.2, 0.08], spine: [0.0, 0.25, -0.14], head: [0.0, 1.0, 0], lFoot: [0.3, 0, 0.0, 0.7, 0], rFoot: [-0.22, 0, 0, -0.2, 0],
  lArm: [1, 0.02, 0.05, 1, 0.03, 0.02], rArm: R(A.hip), lGrip: 1, lPoint: 1, rGrip: 0.8 });
// Palm flat on the glass at the figure's left.
def("palmSide", { hip: [0.1, -0.04, 0], hipRot: [0, 0.25, 0.05], spine: [0.0, 0.3, -0.1], head: [0.0, 0.9, 0], lFoot: [0.26, 0, 0.0, 0.6, 0], rFoot: [-0.2, 0, 0, -0.2, 0],
  lArm: [0.96, 0.1, 0.25, 0.98, 0.18, 0.0], rArm: R(A.down), lGrip: 0, lPalm: [1, 0, 0], rGrip: 0.3 });
def("walkL", { hip: [0, -0.04, 0], hipRot: [0, 0.14, 0.03], spine: [0.04, -0.2, 0], head: [0, 0.06, 0], lFoot: [0.09, 0, 0.3, 0.05, -0.3], rFoot: [-0.09, 0, -0.3, -0.05, 0.55],
  lArm: [0.14, -0.9, -0.4, 0.1, -0.86, 0.0], rArm: [-0.14, -0.9, 0.4, -0.1, -0.5, 0.86], lGrip: 0.5, rGrip: 0.5 });
def("walkPassL", { hip: [0, 0.0, 0], spine: [0.03, 0, 0], lFoot: [0.09, 0, 0.0, 0.05, 0], rFoot: [-0.09, 0.14, -0.02, -0.05, 0.45], rKnee: [0, 0.4],
  lGrip: 0.5, rGrip: 0.5 }, arms("down"));
def("sit", { hip: [0, -0.62, -0.25], hipRot: [-0.25, 0, 0], spine: [0.35, 0, 0], head: [0.3, 0, 0], lFoot: [0.2, 0, 0.3, 0.25, 0], rFoot: [-0.2, 0, 0.3, -0.25, 0],
  lArm: [0.3, -0.6, 0.72, -0.3, -0.5, 0.8], rArm: [-0.3, -0.6, 0.72, 0.3, -0.5, 0.8], lGrip: 0.2, rGrip: 0.2 });
def("teeter", { hip: [0.0, -0.06, -0.14], hipRot: [-0.22, 0, 0.05], spine: [-0.35, 0, 0.08], head: [0.25, 0, 0], lFoot: [0.14, 0, 0.0, 0.25, -0.35], rFoot: [-0.14, 0, -0.02, -0.25, -0.2],
  lArm: [0.75, 0.4, 0.5, 0.6, 0.75, 0.2], rArm: [-0.8, 0.1, 0.55, -0.75, 0.6, 0.25], lGrip: 0, rGrip: 0 });
def("clapOpen", { hip: [0, -0.05, 0], spine: [-0.05, 0, 0], head: [-0.1, 0, 0], lFoot: [0.2, 0, 0, 0.3, 0], rFoot: [-0.2, 0, 0, -0.3, 0],
  lArm: [0.55, 0.45, 0.7, 0.2, 0.85, 0.48], rArm: [-0.55, 0.45, 0.7, -0.2, 0.85, 0.48], lGrip: 0, rGrip: 0, lPalm: [-1, 0, 0], rPalm: [1, 0, 0] });
def("accuse", { hip: [0, -0.08, 0.06], spine: [0.2, 0, 0], head: [0.05, 0, 0], lFoot: [0.2, 0, 0.2, 0.2, 0], rFoot: [-0.2, 0, -0.18, -0.4, 0],
  lArm: A.point.slice(), rArm: R(A.back), lGrip: 1, lPoint: 1, rGrip: 1 });

def("motherBend", { hip: [0, -0.1, -0.1], hipRot: [0.3, 0, 0], spine: [0.55, 0, 0], head: [0.1, 0, 0], lFoot: [0.12, 0, 0, 0.2, 0], rFoot: [-0.12, 0, 0, -0.2, 0],
  lArm: [0.15, -0.55, 0.82, 0.05, -0.7, 0.7], rArm: [-0.15, -0.55, 0.82, -0.05, -0.7, 0.7], lGrip: 0, rGrip: 0 });
def("motherWarn", { hip: [0, -0.04, -0.03], hipRot: [0.1, 0, 0], spine: [0.24, 0, 0], head: [0.3, 0, 0], lFoot: [0.12, 0, 0, 0.2, 0], rFoot: [-0.12, 0, 0, -0.2, 0],
  lArm: [0.2, -0.5, 0.84, 0.0, -0.25, 0.97], rArm: [-0.3, -0.75, 0.55, 0.55, 0.55, 0.6], lGrip: 0.1, rGrip: 0.1, lPalm: [0, -1, 0] });
def("boyLook", { hip: [0, 0, 0], spine: [-0.1, 0, 0], head: [-0.45, 0, 0], lFoot: [0.12, 0, 0, 0.2, 0], rFoot: [-0.12, 0, 0, -0.2, 0] }, arms("down"));
def("boyHold", { hip: [0, 0, 0], spine: [0.05, 0, 0], head: [0.3, 0, 0], lFoot: [0.12, 0, 0, 0.2, 0], rFoot: [-0.12, 0, 0, -0.2, 0],
  lArm: [0.35, -0.82, 0.42, -0.7, 0.4, 0.55], rArm: [-0.35, -0.82, 0.42, 0.7, 0.4, 0.55], lGrip: 0.2, rGrip: 0.2 });
def("count", { hip: [0.04, -0.03, 0.03], spine: [-0.05, -0.15, 0.06], head: [-0.25, -0.3, 0], lFoot: [0.16, 0, 0.05, 0.25, 0], rFoot: [-0.18, 0, -0.04, -0.3, 0],
  rArm: [-0.55, 0.45, 0.7, -0.3, 0.72, 0.62], lArm: A.down.slice(), rGrip: 1, rPoint: 1 });
def("countLow", P.count, { rArm: [-0.6, 0.05, 0.8, -0.45, 0.3, 0.84], head: [-0.1, -0.35, 0] });

// --- Hook gestures ----------------------------------------------------------------------------------------------
// "Mirror": one hand held up like a looking-glass, the other on the hip.
def("vanity", { hip: [-0.1, -0.07, 0], hipRot: [0, 0.15, -0.1], spine: [0.02, 0.2, 0.14], head: [0.05, 0.35, -0.12],
  lFoot: [0.16, 0, 0.12, 0.3, 0.5], rFoot: [-0.22, 0, 0, -0.35, 0],
  lArm: [0.4, -0.4, 0.82, -0.25, 0.92, 0.3], rArm: R(A.hip), lGrip: 0, lPalm: [-0.3, 0, -1], rGrip: 0.8 });
// "tell me": both hands pulled in to the chest, leaning in.
def("tellMe", { hip: [0, -0.14, 0.04], spine: [0.26, 0, 0], head: [-0.2, 0, 0], lFoot: [0.24, 0, 0.06, 0.4, 0], rFoot: [-0.24, 0, 0.06, -0.4, 0],
  lArm: [0.5, -0.6, 0.62, -0.72, 0.3, 0.62], rArm: [-0.5, -0.6, 0.62, 0.72, 0.3, 0.62], lGrip: 0.2, rGrip: 0.2, lPalm: [0, 0.3, -1], rPalm: [0, 0.3, -1] });
// Big side lunge with a punch across: reads from far away.
def("lungeL", { hip: [0.3, -0.26, 0], hipRot: [0, -0.15, 0.1], spine: [0.1, -0.3, -0.16], head: [0, 0.3, 0.1],
  lFoot: [0.55, 0, 0.04, 0.7, 0], rFoot: [-0.4, 0, 0, -0.2, 0], lKnee: [0.5, 0],
  lArm: [0.6, -0.5, -0.6, 0.3, -0.2, 0.93], rArm: [0.55, 0.2, 0.8, 0.9, 0.3, 0.3], lGrip: 1, rGrip: 1 });
def("whoShrug", { hip: [0, -0.1, 0], spine: [-0.1, 0, 0], head: [0.0, 0, 0.16], lFoot: [0.28, 0, 0, 0.45, 0], rFoot: [-0.28, 0, 0, -0.45, 0], lGrip: 0, rGrip: 0,
  lPalm: [0, 1, 0.3], rPalm: [0, 1, 0.3], lArm: [0.75, -0.55, 0.35, 0.8, 0.35, 0.5], rArm: [-0.75, -0.55, 0.35, -0.8, 0.35, 0.5] });

def("grip", { hip: [0, -0.06, -0.08], spine: [0.16, 0, 0], head: [-0.1, 0, 0], lFoot: [0.22, 0, 0.08, 0.3, 0], rFoot: [-0.22, 0, -0.12, -0.35, 0],
  lArm: [0.42, -0.2, 0.88, -0.1, 0.5, 0.86], rArm: [-0.42, -0.2, 0.88, 0.1, 0.5, 0.86], lGrip: 1, rGrip: 1, lPalm: [0, 0, 1], rPalm: [0, 0, 1] });

export const POSES = P;

// Resolve "name" or "m:name" (mirror) to a pose object.
const cache = new Map();
export function pose(name) {
  if (typeof name !== "string") return name;
  let p = cache.get(name);
  if (p) return p;
  if (name.startsWith("m:")) p = mirrorPose(pose(name.slice(2)));
  else { p = P[name]; if (!p) throw new Error("unknown pose " + name); }
  cache.set(name, p);
  return p;
}
export const ARMS = A;
export { R as mirrorArm };
