// Choreography: pose library, keyed timelines on the beat grid, and the groove layer.
// Counts: a bar (3.2 s) has 8 counts of 0.4 s. In the full beat the kick is on counts 1, 4.5, 6, 8
// and the snare on 3 and 7; drums and bass drop out between count 3 and 4.5.
import { completePose, blendPose, flipPose, armTo, normArr } from './rig.js';
import { BAR, COUNT, KICK, SNARE, HAT, pulse, hitsIn } from './song.js';
import { clamp, lerp, smooth, easeIn, easeInOut, easeOut, noise1 } from './util.js';

// ------------------------------------------------------------------ arm shapes
// Written for the RIGHT arm (x < 0 is out to the dancer's right); A('l', shape) mirrors them.
const fx = (v) => [-v[0], v[1], v[2]];
const ik = (target, pole, o = {}) => {
  const r = armTo('r', target, pole, o.fing || null);
  return { u: r.u, f: r.f, ...o };
};
export const S = {
  hang: { u: [-0.20, -0.97, 0.06], f: [-0.10, -0.93, 0.34], curl: 0.35 },
  low: { u: [-0.46, -0.87, 0.10], f: [-0.42, -0.86, 0.28], curl: 0.45 },
  lowBack: { u: [-0.42, -0.84, -0.33], f: [-0.46, -0.88, 0.06], curl: 0.75 },
  lowOpen: { u: [-0.62, -0.76, 0.16], f: [-0.66, -0.66, 0.36], curl: 0.05, palm: [0, 0, 1] },
  side: { u: [-1, 0.02, 0.0], f: [-1, 0.0, 0.08], curl: 0.0 },
  up: { u: [-0.14, 0.99, 0.03], f: [-0.08, 0.99, 0.06], curl: 0.0, palm: [0, 0, 1] },
  vup: { u: [-0.52, 0.85, 0.02], f: [-0.48, 0.87, 0.08], curl: 0.0, palm: [0, 0, 1] },
  goal: { u: [-1, 0.0, 0.05], f: [-0.05, 1, 0.1], curl: 0.9 },
  flex: { u: [-0.95, 0.18, 0.0], f: [0.45, 0.88, 0.12], curl: 1 },
  bent: { u: [-0.30, -0.90, 0.20], f: [0.10, -0.25, 0.96], curl: 0.6 },
  guard: { u: [-0.36, -0.84, 0.30], f: [0.12, 0.72, 0.68], curl: 0.9 },
  back: { u: [-0.25, -0.80, -0.50], f: [-0.15, -0.95, -0.20], curl: 0.5 },
  fistUp: { u: [-0.72, 0.36, 0.18], f: [0.12, 0.98, 0.10], curl: 1 },
  punchDown: { u: [-0.32, -0.90, 0.28], f: [-0.12, -0.90, 0.40], curl: 1 },
  runUp: { u: [-0.36, -0.84, 0.36], f: [0.16, 0.78, 0.58], curl: 1 },
  runDown: { u: [-0.30, -0.76, 0.56], f: [-0.04, -0.56, 0.82], curl: 1 },
  point: { u: [-0.10, -0.03, 0.99], f: [-0.02, 0.05, 1.0], curl: 1, point: 1, palm: [0, -1, 0] },
  pointUp: { u: [-0.20, 0.97, 0.05], f: [-0.10, 0.99, 0.06], curl: 1, point: 1, palm: [0, 0, 1] },
  openOut: { u: [-0.56, -0.70, 0.44], f: [-0.62, -0.10, 0.78], curl: 0.08, palm: [0, 1, 0] },
  shrug: { u: [-0.46, -0.80, 0.36], f: [-0.52, -0.16, 0.84], curl: 0.08, palm: [0, 1, 0], shr: 0.05 },
  thumbBack: { u: [-0.76, 0.26, -0.18], f: [0.36, 0.70, -0.62], curl: 0.9 },
  chopHi: { u: [-0.30, -0.60, 0.74], f: [0.10, 0.56, 0.82], curl: 0, palm: [1, 0, 0] },
  chopLo: { u: [-0.30, -0.70, 0.65], f: [0.10, -0.16, 0.98], curl: 0, palm: [1, 0, 0] },
  pinDown: { u: [-0.26, -0.76, 0.60], f: [0.0, -0.82, 0.58], curl: 1, point: 1 },
  noNo: { u: [-0.26, -0.56, 0.79], f: [0.0, 0.98, 0.2], curl: 1, point: 1, palm: [0.3, 0, 0.95] },
  noNoL: { u: [-0.26, -0.56, 0.79], f: [0.36, 0.91, 0.2], curl: 1, point: 1, palm: [0.3, 0, 0.95] },
  noNoR: { u: [-0.26, -0.56, 0.79], f: [-0.36, 0.91, 0.2], curl: 1, point: 1, palm: [0.3, 0, 0.95] },
  eyesOut: { u: [-0.22, 0.16, 0.96], f: [0.06, 0.10, 0.99], curl: 1, point: 1, palm: [0, -1, 0] },
  // IK shapes: palm centre target in chest space
  mirror: ik([-0.27, 0.34, 0.30], [-0.55, -0.8, -0.1], { fing: [-0.08, 0.98, -0.16], palm: [0.72, -0.1, -0.68], curl: 0 }),
  wall: ik([-0.25, 0.10, 0.50], [-0.5, -0.86, 0.0], { fing: [-0.10, 0.99, 0.05], palm: [0, 0, 1], curl: 0 }),
  wallWide: ik([-0.52, 0.16, 0.38], [-0.3, -0.9, -0.2], { fing: [-0.30, 0.95, 0.0], palm: [0, 0, 1], curl: 0 }),
  chest: ik([0.04, 0.03, 0.165], [-0.72, -0.62, 0.2], { fing: [0.78, 0.6, 0.12], palm: [0, 0, -1], curl: 0.05 }),
  tall: ik([-0.02, 0.60, 0.06], [-0.9, 0.25, -0.3], { fing: [1, 0.0, 0.12], palm: [0, -1, 0], curl: 0 }),
  eye: ik([-0.135, 0.338, 0.165], [-0.9, 0.12, 0.2], { fing: [0.93, 0.05, -0.36], palm: [0, -1, 0], curl: 1, point: 1 }),
  maskOpen: ik([-0.20, 0.335, 0.10], [-0.72, -0.62, -0.2], { fing: [-0.22, 0.97, 0.0], palm: [0, 0, 1], curl: 0 }),
  maskShut: ik([-0.048, 0.34, 0.170], [-0.82, -0.52, 0.2], { fing: [0.26, 0.96, -0.08], palm: [0, 0, -1], curl: 0 }),
  visor: ik([-0.03, 0.40, 0.14], [-0.92, 0.1, 0.0], { fing: [0.96, 0.02, 0.22], palm: [0, -1, 0], curl: 0 }),
  shh: ik([-0.013, 0.20, 0.162], [-0.6, -0.76, 0.2], { fing: [0.15, 0.97, -0.15], palm: [1, 0, 0.1], curl: 1, point: 1 }),
  crossA: ik([0.15, 0.0, 0.19], [-0.6, -0.72, 0.3], { fing: [0.9, 0.3, -0.2], palm: [0, 0, -1], curl: 0.3 }),
  crossB: ik([0.13, -0.07, 0.24], [-0.6, -0.72, 0.3], { fing: [0.9, 0.2, -0.1], palm: [0, 0, -1], curl: 0.3 }),
  hip: ik([-0.215, -0.30, 0.03], [-0.72, 0.0, -0.7], { fing: [0.3, -0.62, 0.72], curl: 1 }),
  pray: ik([-0.014, 0.03, 0.27], [-0.62, -0.76, 0.1], { fing: [0.0, 0.97, 0.24], palm: [1, 0, 0], curl: 0 }),
  crown: ik([-0.12, 0.555, 0.05], [-0.95, 0.0, -0.1], { fing: [0.52, 0.80, 0.0], palm: [1, 0.25, 0], curl: 0.15 }),
  crownOff: ik([-0.15, 0.50, 0.40], [-0.9, -0.3, 0.0], { fing: [0.4, 0.75, 0.5], palm: [1, 0.2, 0], curl: 0.15 }),
  grip: ik([-0.17, 0.22, 0.38], [-0.7, -0.7, 0.0], { fing: [0, 1, 0.0], palm: [0, 0, 1], curl: 0.8 }),
  pushSide: ik([-0.54, 0.12, 0.06], [-0.2, -0.95, -0.2], { fing: [0, 1, 0], palm: [-1, 0, 0], curl: 0 }),
  heart: ik([-0.03, 0.05, 0.19], [-0.7, -0.66, 0.2], { fing: [0.72, 0.66, 0.1], palm: [0, 0, -1], curl: 0.1 }),
  count: ik([-0.17, 0.20, 0.34], [-0.7, -0.7, 0.1], { fing: [0, 1, 0], palm: [0, 0, -1], curl: 0 }),
  tap: ik([-0.02, 0.17, 0.36], [-0.7, -0.6, 0.1], { fing: [0.9, 0.3, 0.0], palm: [0, -1, 0], curl: 1, point: 1 }),
  scarA: ik([0.13, 0.13, 0.20], [-0.7, -0.6, 0.3], { fing: [0.5, 0.5, -0.7], curl: 1, point: 1 }),
  scarB: ik([-0.10, -0.08, 0.20], [-0.7, -0.5, 0.3], { fing: [0.3, -0.3, -0.9], curl: 1, point: 1 }),
  glass: ik([-0.16, 0.20, 0.52], [-0.5, -0.85, 0.0], { fing: [-0.05, 0.99, 0.05], palm: [0, 0, 1], curl: 0 }),
  fist: ik([-0.12, 0.16, 0.52], [-0.6, -0.5, -0.3], { fing: [0, 0.1, 1], palm: [0, -1, 0], curl: 1 }),
  cock: ik([-0.26, 0.10, 0.02], [-0.7, 0.2, -0.7], { fing: [0, 0.2, 1], palm: [0, -1, 0], curl: 1 }),
  snap: { u: [-0.32, -0.86, 0.28], f: [0.25, 0.18, 0.95], curl: 0.7 },
  talkA: ik([-0.07, 0.25, 0.23], [-0.75, -0.6, 0.1], { fing: [0.45, 0.6, 0.66], palm: [0.3, 0.3, -0.9], curl: 0.2 }),
  talkB: { u: [-0.30, -0.50, 0.81], f: [-0.12, 0.06, 0.99], curl: 0.05, palm: [0, 1, 0] },
  warn: { u: [-0.42, -0.74, 0.52], f: [-0.10, 0.95, 0.28], curl: 1, point: 1, palm: [1, 0, 0.2] },
  offer: { u: [-0.25, -0.62, 0.74], f: [-0.05, -0.04, 1.0], curl: 0.08, palm: [0, 1, 0] },
  keep: ik([0.03, 0.05, 0.175], [-0.72, -0.62, 0.2], { fing: [0.8, 0.5, 0.2], palm: [0, 0, -1], curl: 1 }),
  ears: ik([-0.118, 0.335, 0.035], [-0.92, -0.2, 0.2], { fing: [0.0, 0.99, -0.1], palm: [1, 0, 0], curl: 0.15 }),
  deal: { u: [-0.20, -0.46, 0.86], f: [0.0, 0.0, 1.0], curl: 0.15, palm: [1, 0, 0] },
  xBlock: ik([0.11, 0.22, 0.30], [-0.7, -0.62, 0.3], { fing: [0.5, 0.85, 0.1], curl: 1 }),
  temple: ik([-0.135, 0.365, 0.06], [-0.86, 0.2, 0.3], { fing: [0.82, 0.42, -0.3], curl: 1, point: 1 }),
  frameHi: ik([-0.17, 0.37, 0.50], [-0.6, -0.75, 0.1], { fing: [1, 0.0, 0.0], palm: [0, 0, 1], curl: 0 }),
  frameLo: ik([-0.17, 0.16, 0.50], [-0.6, -0.75, 0.1], { fing: [1, 0.0, 0.0], palm: [0, 0, 1], curl: 0 }),
  rollA: { u: [-0.32, -0.76, 0.56], f: [0.80, 0.34, 0.50], curl: 0.9 },
  rollB: { u: [-0.32, -0.76, 0.56], f: [0.80, -0.30, 0.52], curl: 0.9 },
  swingF: { u: [-0.16, -0.86, 0.48], f: [0.06, -0.42, 0.90], curl: 0.6 },
  swingB: { u: [-0.20, -0.86, -0.46], f: [-0.14, -0.98, 0.10], curl: 0.6 },
  reach: ik([-0.16, 0.16, 0.50], [-0.5, -0.86, 0.0], { fing: [-0.04, 0.6, 0.8], palm: [0, -0.3, 0.95], curl: 0.05 }),
  wave: { u: [-0.70, 0.66, 0.10], f: [-0.30, 0.95, 0.08], curl: 0, palm: [0, 0, 1] },
  flourish: { u: [-0.80, -0.50, 0.30], f: [-0.86, -0.2, 0.46], curl: 0, palm: [0, 0.6, 0.8] },
  over: { u: [-0.50, 0.70, 0.5], f: [0.45, 0.80, 0.4], curl: 0.6 },
};

// arm fields for one side
export function A(side, shape) {
  const m = side === 'l' ? fx : (v) => v;
  const o = {};
  o[side + 'u'] = m(shape.u); o[side + 'f'] = m(shape.f);
  o[side + 'curl'] = shape.curl ?? 0.35; o[side + 'point'] = shape.point ?? 0; o[side + 'shr'] = shape.shr ?? 0;
  if (shape.palm) { o[side + 'palm'] = normArr(m(shape.palm)); o[side + 'pw'] = 1; } else o[side + 'pw'] = 0;
  if (shape.fing) { o[side + 'fing'] = normArr(m(shape.fing)); o[side + 'fw'] = 1; } else o[side + 'fw'] = 0;
  return o;
}
const AR = (s) => A('r', s), AL = (s) => A('l', s);
const both = (s) => ({ ...A('r', s), ...A('l', s) });

// ------------------------------------------------------------------ stances (feet + hips)
const ST = {
  neutral: { rfoot: [-0.125, 0, 0], lfoot: [0.125, 0, 0], ryaw: -10, lyaw: 10 },
  mid: { rfoot: [-0.20, 0, 0], lfoot: [0.20, 0, 0], ryaw: -16, lyaw: 16, y: -0.04 },
  wide: { rfoot: [-0.30, 0, 0], lfoot: [0.30, 0, 0], ryaw: -24, lyaw: 24, y: -0.10, rknee: 12, lknee: 12 },
  power: { rfoot: [-0.36, 0, 0.02], lfoot: [0.36, 0, 0.02], ryaw: -30, lyaw: 30, y: -0.20, rknee: 16, lknee: 16 },
  // weight over one leg, the other knee popped (heel up)
  onL: { rfoot: [-0.19, 0, 0.06], lfoot: [0.13, 0, -0.02], ryaw: -20, lyaw: 14, x: 0.07, y: -0.035, roll: -4, rheel: 38 },
  onR: { rfoot: [-0.13, 0, -0.02], lfoot: [0.19, 0, 0.06], ryaw: -14, lyaw: 20, x: -0.07, y: -0.035, roll: 4, lheel: 38 },
  toes: { rfoot: [-0.12, 0, 0], lfoot: [0.12, 0, 0], ryaw: -8, lyaw: 8, rheel: 42, lheel: 42, y: 0.075 },
  squat: { rfoot: [-0.31, 0, 0.02], lfoot: [0.31, 0, 0.02], ryaw: -32, lyaw: 32, y: -0.50, rknee: 20, lknee: 20, pitch: 18, rheel: 8, lheel: 8 },
};

// ------------------------------------------------------------------ pose library
export const POSES = {};
const def = (name, ...parts) => { POSES[name] = completePose(Object.assign({}, ...parts)); return POSES[name]; };

def('idle', ST.neutral, both(S.hang));
def('ready', ST.mid, both(S.low), { cpitch: 4, hpitch: 2, look: 0.8 });
// --- hook: bar A
def('mirrorR', ST.onL, AR(S.mirror), AL(S.lowBack), { cyaw: -12, croll: -4, hyaw: -34, hroll: 7, hpitch: -3, look: 0 });
def('mirrorL', ST.onR, AL(S.mirror), AR(S.lowBack), { cyaw: 12, croll: 4, hyaw: 34, hroll: -7, hpitch: -3, look: 0 });
def('wall', ST.wide, both(S.wall), { pitch: 6, cpitch: 8, z: 0.05, hpitch: -4, look: 0.9 });
def('wallWide', ST.wide, both(S.wallWide), { pitch: 4, cpitch: 4, z: 0.03, y: -0.14, hpitch: -2, look: 0.9 });
def('tellMe', ST.mid, AR(S.chest), AL(S.lowBack), { cpitch: -6, csz: 0.03, hpitch: -6, cyaw: -8, look: 0.9, x: 0.03 });
def('rise', ST.toes, both(S.vup), { cpitch: -8, hpitch: -22, pitch: -2 });
def('fall', ST.squat, AR({ ...S.punchDown, u: [-0.42, -0.62, 0.66], f: [0.2, -0.86, 0.46] }), AL({ ...S.punchDown, u: [-0.42, -0.62, 0.66], f: [0.2, -0.86, 0.46] }),
  { cpitch: 16, hpitch: 26 });
// --- hook: bar B (running man, then standing tall)
const RUN_ARMS_UP = both(S.runUp), RUN_ARMS_DN = both(S.runDown);
def('runUpR', RUN_ARMS_UP, { rfoot: [-0.09, 0.36, 0.20], lfoot: [0.09, 0, -0.02], ryaw: -4, lyaw: 6, rtoe: 30, y: -0.03, cpitch: 8, pitch: 4, hpitch: -4, look: 0.7 });
def('runDnR', RUN_ARMS_DN, { rfoot: [-0.09, 0, 0.12], lfoot: [0.09, 0, -0.30], ryaw: -4, lyaw: 6, lheel: 46, y: -0.11, cpitch: 12, pitch: 6, hpitch: -6, look: 0.7 });
def('runUpL', RUN_ARMS_UP, { lfoot: [0.09, 0.36, 0.20], rfoot: [-0.09, 0, -0.02], lyaw: 4, ryaw: -6, ltoe: 30, y: -0.03, cpitch: 8, pitch: 4, hpitch: -4, look: 0.7 });
def('runDnL', RUN_ARMS_DN, { lfoot: [0.09, 0, 0.12], rfoot: [-0.09, 0, -0.30], lyaw: 4, ryaw: -6, rheel: 46, y: -0.11, cpitch: 12, pitch: 6, hpitch: -6, look: 0.7 });
def('plant', ST.power, both(S.punchDown), { cpitch: 14, pitch: 8, hpitch: -10, look: 0.9 });
def('stand', ST.mid, both(S.lowBack), { y: 0.0, cpitch: -10, csz: 0.035, hpitch: -4, look: 0.8 });
def('tall', ST.toes, AR(S.tall), AL(S.hip), { cpitch: -8, csz: 0.02, hpitch: -20, hyaw: -6 });
// --- hook: bar C
def('pointCam', { rfoot: [-0.10, 0, 0.22], lfoot: [0.22, 0, -0.12], ryaw: -6, lyaw: 38, y: -0.10, x: 0.0, z: 0.05, yaw: 22, pitch: 6 },
  AR({ ...S.point, u: [-0.62, -0.03, 0.78], f: [-0.60, 0.03, 0.80] }), AL(S.lowBack), { cyaw: 18, cpitch: 8, hyaw: -34, hpitch: -2, look: 0.9 });
def('noA', { rfoot: [-0.12, 0, 0.14], lfoot: [0.22, 0, -0.08], ryaw: -6, lyaw: 30, y: -0.06, yaw: 14 }, AR(S.noNoL), AL(S.hip), { cyaw: 8, hyaw: -18, hroll: 6, look: 0.8 });
def('noB', { rfoot: [-0.12, 0, 0.14], lfoot: [0.22, 0, -0.08], ryaw: -6, lyaw: 30, y: -0.06, yaw: 14 }, AR(S.noNoR), AL(S.hip), { cyaw: 8, hyaw: -18, hroll: -6, look: 0.8 });
def('me', ST.mid, AR(S.chest), AL(S.lowOpen), { cpitch: -8, csz: 0.04, hpitch: -8, look: 0.9 });
def('eyes', ST.wide, both(S.eye), { cpitch: 4, y: -0.14, hpitch: 2, look: 1 });
def('eyesOut', ST.wide, both(S.eyesOut), { cpitch: 12, pitch: 8, y: -0.18, z: 0.06, hpitch: -8, look: 1 });
// --- hook: bar D
def('mask', ST.wide, both(S.maskOpen), { y: -0.12, cpitch: 2, hpitch: 4, look: 1 });
def('maskShut', ST.wide, both(S.maskShut), { y: -0.10, cpitch: 4, hpitch: 8, look: 1 });
def('leanR', { rfoot: [-0.34, 0, 0.0], lfoot: [0.16, 0, 0], ryaw: -22, lyaw: 12, x: -0.14, y: -0.12, roll: 7, lheel: 30 },
  AR(S.bent), AL(S.low), { croll: 8, cyaw: 12, hroll: -8, look: 0.7, rshr: 0.03 });
def('leanL', { lfoot: [0.34, 0, 0.0], rfoot: [-0.16, 0, 0], lyaw: 22, ryaw: -12, x: 0.14, y: -0.12, roll: -7, rheel: 30 },
  AL(S.bent), AR(S.low), { croll: -8, cyaw: -12, hroll: 8, look: 0.7, lshr: 0.03 });
def('spinPrep', { rfoot: [-0.10, 0, 0.0], lfoot: [0.22, 0, 0.10], ryaw: -10, lyaw: 30, y: -0.10, yaw: -30 }, AR(S.guard), AL(S.side), { cyaw: -20, hyaw: 20, look: 0.5 });
def('spinMid', { rfoot: [-0.06, 0, 0], lfoot: [0.07, 0.12, 0.04], ryaw: 0, lyaw: 0, y: 0.02, yaw: 190, fr: 1, rheel: 30, ltoe: 30 }, both(S.guard), { cyaw: 10 });
def('spinLand', { rfoot: [-0.30, 0, 0.02], lfoot: [0.30, 0, 0.02], ryaw: -26, lyaw: 26, y: -0.20, yaw: 360, fr: 1, rknee: 14, lknee: 14 }, both(S.low), { cpitch: 10, pitch: 6, hpitch: -8, look: 0.9 });
def('bboy', { rfoot: [-0.10, 0, 0.10], lfoot: [0.24, 0, -0.10], ryaw: 4, lyaw: 40, y: -0.04, yaw: 28, x: 0.02 }, AR(S.crossA), AL(S.crossB), { cyaw: 6, cpitch: -6, hyaw: -30, hpitch: -8, hroll: 4, look: 0.6 });
def('shh', { rfoot: [-0.13, 0, 0.16], lfoot: [0.20, 0, -0.08], ryaw: -6, lyaw: 26, y: -0.10, z: 0.06, pitch: 8 }, AR(S.shh), AL(S.back), { cpitch: 8, hroll: -6, hpitch: -4, look: 1 });
// --- ending
def('glassPalm', { rfoot: [-0.10, 0, 0.36], lfoot: [0.24, 0, -0.04], ryaw: -4, lyaw: 34, y: -0.08, z: 0.20, pitch: 5, yaw: 12 }, AR({ ...S.glass, palm: [-0.41, 0, 0.91] }), AL(S.lowBack),
  { cpitch: 4, cyaw: 12, hyaw: -20, look: 1, rik: [0.0, 1.40, 0.735], rikw: 1, groove: 0.4 });

// ------------------------------------------------------------------ timeline
const EASES = {
  hit: (u) => easeIn(u, 1.7),               // accelerate into the beat and stop dead
  smooth: (u) => easeInOut(u, 2.2),
  soft: (u) => easeOut(u, 2),
  lin: (u) => u,
  drop: (u) => easeIn(u, 2.4),
};
const NO_OVERSHOOT = ['rfoot', 'lfoot', 'ryaw', 'lyaw', 'x', 'z', 'yaw', 'fr', 'rheel', 'lheel', 'rik', 'lik', 'rikw', 'likw'];

export class Track {
  constructor() { this.keys = []; }
  // the pose is fully reached at time t; the move into it takes d seconds
  key(t, pose, o = {}) {
    const p = typeof pose === 'string' ? POSES[pose] : completePose(pose);
    if (!p) throw new Error('unknown pose ' + pose);
    this.keys.push({ t, p: o.flip ? flipPose(p) : p, d: o.d ?? 0.2, e: o.e ?? 'hit', arc: o.arc, ov: o.ov, drift: o.drift });
    return this;
  }
  // counts: [[count, pose, opts], ...] inside bar `bar`
  bar(bar, counts, flip = false) {
    for (const [c, pose, o] of counts) this.key(bar * BAR + (c - 1) * COUNT, pose, { ...(o || {}), flip });
    return this;
  }
  done() {
    this.keys.sort((a, b) => a.t - b.t);
    for (let i = 1; i < this.keys.length; i++) {
      const gap = this.keys[i].t - this.keys[i - 1].t;
      this.keys[i].d = Math.min(this.keys[i].d, gap * 0.94);
    }
    return this;
  }
  at(t) {
    const K = this.keys;
    if (t <= K[0].t) return K[0].p;
    let lo = 0, hi = K.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (K[m].t <= t) lo = m; else hi = m - 1; }
    const cur = K[lo], nxt = K[lo + 1];
    if (nxt && t > nxt.t - nxt.d) {
      const u = EASES[nxt.e]((t - (nxt.t - nxt.d)) / nxt.d);
      return blendPose(cur.p, nxt.p, u, { arc: nxt.arc });
    }
    // settle: a small damped rebound after a hit, then a slow drift so a hold is never frozen
    const tau = t - cur.t;
    const amp = cur.ov ?? (cur.e === 'hit' ? 0.045 : 0);
    if (lo > 0) {
      const holdEnd = nxt ? nxt.t - nxt.d : cur.t + 2;
      const hold = Math.max(0.05, holdEnd - cur.t);
      let k = (cur.drift ?? 0.04) * smooth(tau / Math.max(hold, 0.4)) * Math.min(1, hold / 0.4);
      if (amp > 0 && tau < 0.3) k += amp * Math.exp(-tau / 0.06) * Math.cos(tau * 2 * Math.PI / 0.17);
      if (Math.abs(k) > 0.0008) {
        const prev = K[lo - 1].p, o = { ...cur.p };
        const ex = blendExtra(prev, cur.p, 1 + k);
        for (const key in ex) if (!NO_OVERSHOOT.includes(key)) o[key] = ex[key];
        return o;
      }
    }
    return cur.p;
  }
}
function blendExtra(a, b, u) { // blendPose without the clamp at u >= 1
  const o = {};
  for (const k in a) {
    const va = a[k], vb = b[k];
    if (typeof va === 'number') o[k] = lerp(va, vb, u);
    else if (Array.isArray(va)) {
      const r = [lerp(va[0], vb[0], u), lerp(va[1], vb[1], u), lerp(va[2], vb[2], u)];
      o[k] = (k.length === 2 || k.endsWith('palm') || k.endsWith('fing')) ? normArr(r) : r;
    } else o[k] = vb;
  }
  return o;
}

// ------------------------------------------------------------------ groove layer
// A dip on every kick and snare: the body drops into the hit and floats back up.
function dipFrom(hits, t, pre, rel) {
  let v = 0;
  for (const [th, s] of hits) {
    const tau = t - th;
    const w = 0.55 + 0.45 * Math.sqrt(s);
    if (tau < 0) { if (tau > -pre) v = Math.max(v, w * smooth(1 + tau / pre)); }
    else if (tau < rel * 6) v = Math.max(v, w * (1 + tau / rel) * Math.exp(-tau / rel));
  }
  return v;
}
export function dip(t, pre = 0.10, rel = 0.15) {
  const a = t - 1.2, b = t + 0.2;
  return Math.max(dipFrom(hitsIn(KICK, a, b), t, pre, rel), 0.85 * dipFrom(hitsIn(SNARE, a, b), t, pre, rel));
}

export function applyGroove(p, t, amt, seed = 0) {
  const g = amt * (p.groove ?? 1);
  if (g <= 0.001) return p;
  const o = { ...p };
  const d = dip(t);
  o.y = p.y - 0.055 * g * d;
  o.cpitch = p.cpitch + 5 * g * d;
  o.hpitch = p.hpitch + 6 * g * d;
  o.rshr = p.rshr - 0.012 * g * d; o.lshr = p.lshr - 0.012 * g * d;
  // light sway so holds never look frozen
  o.croll = p.croll + 1.2 * g * noise1(t * 0.9, 3 + seed);
  o.cyaw = p.cyaw + 1.5 * g * noise1(t * 0.7, 7 + seed);
  return o;
}

// breathing / micro-motion for the quiet parts
export function applyIdle(p, t, amt = 1, seed = 0) {
  const o = { ...p };
  const br = Math.sin(t * 2 * Math.PI / 3.6);
  o.y = p.y + 0.004 * amt * br;
  o.cpitch = p.cpitch - 0.8 * amt * br + 0.8 * amt * noise1(t * 0.5, 11 + seed);
  o.croll = p.croll + 0.8 * amt * noise1(t * 0.45, 13 + seed);
  o.hyaw = p.hyaw + 1.6 * amt * noise1(t * 0.4, 17 + seed);
  o.hpitch = p.hpitch + 1.2 * amt * noise1(t * 0.38, 19 + seed);
  o.rshr = p.rshr + 0.004 * amt * br; o.lshr = p.lshr + 0.004 * amt * br;
  return o;
}

// ------------------------------------------------------------------ the hook routine (4 bars)
// `end` shortens the last bar for the cut at 79.17 s.
export function hookBars(track, bar0, flip = false, end = false) {
  track.bar(bar0, [
    [1, 'mirrorR', { d: 0.16 }],
    [2, 'mirrorL', { d: 0.22 }],
    [3, 'wall', { d: 0.20 }],
    [4.5, 'wallWide', { d: 0.14 }],
    [6, 'tellMe', { d: 0.24 }],
    [7, 'rise', { d: 0.24 }],
  ], flip);
  track.bar(bar0 + 1, [
    [1, 'fall', { d: 0.30, e: 'drop' }],
    [2.5, 'runUpR', { d: 0.26, e: 'smooth' }],
    [3, 'runDnR', { d: 0.17, arc: 0 }],
    [3.5, 'runUpL', { d: 0.19, e: 'smooth', arc: 0 }],
    [4, 'runDnL', { d: 0.17, arc: 0 }],
    [4.5, 'runUpR', { d: 0.19, e: 'smooth', arc: 0 }],
    [5, 'runDnR', { d: 0.17, arc: 0 }],
    [6, 'plant', { d: 0.22 }],
    [7, 'stand', { d: 0.22 }],
    [8, 'tall', { d: 0.24 }],
  ], flip);
  track.bar(bar0 + 2, [
    [1, 'mirrorR', { d: 0.18 }],
    [2, 'mirrorL', { d: 0.22 }],
    [3, 'pointCam', { d: 0.20 }],
    [4, 'noA', { d: 0.18, e: 'smooth' }],
    [4.5, 'noB', { d: 0.16, e: 'smooth' }],
    [5, 'noA', { d: 0.16, e: 'smooth' }],
    [6, 'me', { d: 0.22 }],
    [7, 'eyes', { d: 0.22 }],
    [8, 'eyesOut', { d: 0.20 }],
  ], flip);
  if (!end) {
    track.bar(bar0 + 3, [
      [1, 'maskShut', { d: 0.20 }],
      [1.75, 'mask', { d: 0.14 }],
      [3, 'leanR', { d: 0.24, e: 'smooth' }],
      [4, 'leanL', { d: 0.26, e: 'smooth' }],
      [4.5, 'spinPrep', { d: 0.16 }],
      [5.25, 'spinMid', { d: 0.26, e: 'lin', arc: 0 }],
      [6, 'spinLand', { d: 0.28, e: 'lin', arc: 0 }],
      [7, 'bboy', { d: 0.22 }],
      [8, 'shh', { d: 0.24 }],
    ], flip);
  } else {
    track.bar(bar0 + 3, [
      [1, 'maskShut', { d: 0.20 }],
      [1.75, 'mask', { d: 0.14 }],
      [3, 'leanR', { d: 0.24, e: 'smooth' }],
      [4, 'spinPrep', { d: 0.22 }],
      [4.75, 'spinMid', { d: 0.24, e: 'lin', arc: 0 }],
      [5.5, 'spinLand', { d: 0.26, e: 'lin', arc: 0 }],
      [6, 'glassPalm', { d: 0.18 }],
    ], flip);
  }
  return track;
}

// A spin adds 360 degrees of yaw; later keys must continue from there.
function unwindSpins(track) {
  let off = 0, prev = null;
  for (const k of track.keys) {
    const p = { ...k.p, yaw: k.p.yaw + off };
    if (prev && Math.abs(k.p.yaw) < 100 && Math.abs(prev.rawYaw) >= 300) { off += Math.sign(prev.rawYaw) * 360; p.yaw = k.p.yaw + off; }
    prev = { rawYaw: k.p.yaw };
    k.p = p;
  }
  return track;
}

// ------------------------------------------------------------------ more poses (acts 1-3)
// Act 1: in front of the mirror
def('a1Stand', ST.neutral, both(S.hang), { hpitch: 9, cpitch: 3 });
def('a1Look', ST.neutral, both(S.hang), { hpitch: -3, cpitch: -1, y: 0.0 });
def('a1Reach', ST.onL, AR(S.reach), AL(S.hang), { z: 0.05, pitch: 3, cpitch: 4, hpitch: -2 });
def('a1Away', { rfoot: [-0.16, 0, -0.16], lfoot: [0.12, 0, 0.02], ryaw: -34, lyaw: 6, y: -0.03, z: -0.06, yaw: -24 }, AR(S.lowBack), AL(S.keep),
  { cyaw: -22, hyaw: -48, hpitch: 16, cpitch: 6 });
def('a1Tall', ST.mid, both(S.lowBack), { cpitch: -9, csz: 0.03, hpitch: -24 });
def('a1Point', { rfoot: [-0.11, 0, 0.20], lfoot: [0.20, 0, -0.10], ryaw: -4, lyaw: 30, y: -0.07, z: 0.04, yaw: 14, pitch: 5 },
  AR({ ...S.point, u: [-0.42, 0.02, 0.91], f: [-0.38, 0.06, 0.92] }), AL(S.lowBack), { cyaw: 10, cpitch: 6, hyaw: -22, hpitch: -2 });
def('a1NoA', { rfoot: [-0.11, 0, 0.20], lfoot: [0.20, 0, -0.10], ryaw: -4, lyaw: 30, y: -0.05, z: 0.03, yaw: 10 }, AR({ ...S.noNoL, u: [-0.66, -0.48, 0.58], f: [0.30, 0.93, 0.2] }), AL(S.lowBack), { cyaw: 6, hyaw: -14, hroll: 5 });
def('a1NoB', { rfoot: [-0.11, 0, 0.20], lfoot: [0.20, 0, -0.10], ryaw: -4, lyaw: 30, y: -0.05, z: 0.03, yaw: 10 }, AR({ ...S.noNoR, u: [-0.66, -0.48, 0.58], f: [-0.36, 0.91, 0.2] }), AL(S.lowBack), { cyaw: 6, hyaw: -14, hroll: -5 });
def('a1Eyes', ST.mid, AR(S.eye), AL(S.hang), { cpitch: 2, hpitch: -2 });
def('a1Still', ST.mid, both(S.hang), { cpitch: 0, hpitch: -2, y: 0.0 });
// palm on the glass: the glass is 0.8 m in front of the dancer's origin (world IK target)
def('a1Palm', { rfoot: [-0.10, 0, 0.30], lfoot: [0.18, 0, -0.06], ryaw: -4, lyaw: 24, y: -0.05, z: 0.20, pitch: 7 }, AR(S.glass), AL(S.hang),
  { cpitch: 5, hpitch: -6, rik: [-0.17, 1.42, 0.775], rikw: 1 });
def('a1Palm2', { rfoot: [-0.10, 0, 0.34], lfoot: [0.14, 0, 0.16], ryaw: -4, lyaw: 10, y: -0.06, z: 0.30, pitch: 9 }, AR(S.glass), AL(S.glass),
  { cpitch: 6, hpitch: -8, rik: [-0.19, 1.44, 0.775], rikw: 1, lik: [0.19, 1.44, 0.775], likw: 1 });
// Act 2: two-step with the shadow
def('twoR1', { rfoot: [-0.30, 0, 0.0], lfoot: [0.10, 0, 0.0], ryaw: -16, lyaw: 8, x: -0.18, y: -0.07, roll: 5, lheel: 30 }, AR(S.bent), AL(S.swingB),
  { croll: 6, cyaw: 10, hroll: -5, look: 0.5 });
def('twoR2', { rfoot: [-0.30, 0, 0.0], lfoot: [-0.08, 0, 0.02], ryaw: -16, lyaw: 6, x: -0.20, y: -0.10, roll: 0, lheel: 44 }, AR(S.snap), AL(S.snap),
  { croll: -3, cyaw: -6, hpitch: 5, look: 0.5 });
def('twoL1', { lfoot: [0.30, 0, 0.0], rfoot: [-0.10, 0, 0.0], lyaw: 16, ryaw: -8, x: 0.18, y: -0.07, roll: -5, rheel: 30 }, AL(S.bent), AR(S.swingB),
  { croll: -6, cyaw: -10, hroll: 5, look: 0.5 });
def('twoL2', { lfoot: [0.30, 0, 0.0], rfoot: [0.08, 0, 0.02], lyaw: 16, ryaw: -6, x: 0.20, y: -0.10, roll: 0, rheel: 44 }, AL(S.snap), AR(S.snap),
  { croll: 3, cyaw: 6, hpitch: 5, look: 0.5 });
def('glance', { rfoot: [-0.30, 0, 0.0], lfoot: [0.10, 0, 0.0], ryaw: -16, lyaw: 8, x: -0.16, y: -0.06, roll: 4, lheel: 30 }, AR(S.bent), AL(S.thumbBack),
  { cyaw: 28, hyaw: 46, hpitch: -4 });
def('count0', ST.mid, AL(S.count), AR(S.low), { cyaw: -6, hyaw: -8, hpitch: 10 });
def('count1', ST.mid, AL(S.count), AR(S.tap), { cyaw: -6, hyaw: -8, hpitch: 12, y: -0.06 });
def('count2', ST.mid, AL(S.count), AR({ ...S.tap, u: [-0.30, -0.72, 0.62], f: [0.5, 0.42, 0.76] }), { cyaw: -6, hyaw: -8, hpitch: 10, y: -0.03 });
def('talkA', ST.onL, AR(S.talkA), AL(S.low), { cyaw: -8, hpitch: -4, look: 0.7 });
def('talkB', ST.onR, AR(S.talkB), AL(S.lowOpen), { cyaw: 10, cpitch: 4, hpitch: -4, look: 0.7 });
def('heartBow', ST.neutral, AR(S.chest), AL(S.hang), { hpitch: 22, cpitch: 8, y: -0.03 });
def('warn', ST.onL, AR(S.warn), AL(S.hip), { cyaw: -10, hyaw: 4, hpitch: -4, look: 0.6 });
def('offer', { rfoot: [-0.12, 0, 0.18], lfoot: [0.18, 0, -0.08], ryaw: -6, lyaw: 24, y: -0.08, z: 0.04, pitch: 5 }, AR(S.offer), AL(S.lowBack),
  { cpitch: 6, hpitch: 8, hyaw: -8 });
def('keep', ST.mid, AR(S.keep), AL(S.lowBack), { cpitch: -8, csz: 0.03, hpitch: -10, look: 0.6 });
def('ears', ST.wide, both(S.ears), { y: -0.14, cpitch: 8, hpitch: 12 });
def('hush', ST.neutral, both(S.hang), { hpitch: 20, cpitch: 7, y: -0.02, groove: 0 });
def('rise0', ST.neutral, both(S.hang), { hpitch: 4, cpitch: 0, groove: 0 });
// the shadow's own act
def('shBoast', ST.wide, both(S.lowOpen), { y: -0.08, cpitch: -8, hpitch: -12 });
def('shFlex', ST.wide, both(S.flex), { y: -0.12, cpitch: -4 });
def('shWave', ST.onL, AR(S.wave), AL(S.hip), { cyaw: -6, croll: -6 });
def('shWave2', ST.onL, AR({ ...S.wave, u: [-0.50, 0.84, 0.1], f: [-0.75, 0.62, 0.08] }), AL(S.hip), { cyaw: -6, croll: -3 });
def('shBask', ST.wide, both(S.vup), { y: -0.04, cpitch: -12, hpitch: -26 });
def('shFlourish', { rfoot: [-0.34, 0, 0], lfoot: [0.20, 0, -0.1], ryaw: -30, lyaw: 20, y: -0.34, x: -0.10, roll: 6, pitch: 16, lheel: 40 }, AR(S.flourish), AL(S.chest),
  { cpitch: 16, croll: 10, hpitch: 20 });
// Act 3: the performance inside the game
def('rapA', ST.wide, AR(S.guard), AL(S.low), { cyaw: 10, cpitch: 6, hpitch: -4, look: 0.9, x: -0.05 });
def('rapB', ST.wide, AL(S.guard), AR(S.low), { cyaw: -10, cpitch: 6, hpitch: -4, look: 0.9, x: 0.05 });
def('kingsBack', ST.wide, AR(S.thumbBack), AL(S.hip), { cyaw: 18, yaw: 8, hyaw: -20, hpitch: -6, look: 0.8 });
def('chop', ST.wide, AR(S.chopLo), AL(S.hip), { cyaw: -8, cpitch: 10, y: -0.16, hpitch: -4, look: 0.9 });
def('punch', { rfoot: [-0.14, 0, 0.26], lfoot: [0.26, 0, -0.14], ryaw: -6, lyaw: 34, y: -0.12, z: 0.06, yaw: -16, pitch: 6 }, AR(S.fist), AL(S.guard),
  { cyaw: -22, cpitch: 6, hyaw: 30, look: 0.9 });
def('openBoth', ST.wide, both(S.openOut), { cpitch: -4, hpitch: -6, look: 0.9, rshr: 0.03, lshr: 0.03 });
def('crown', ST.mid, both(S.crown), { cpitch: -4, hpitch: -6, look: 0.8 });
def('crownOff', ST.mid, both(S.crownOff), { cpitch: 4, hpitch: 6, look: 0.4 });
def('toss', ST.toes, both(S.vup), { cpitch: -10, hpitch: -26, y: 0.07 });
def('offerDeal', { rfoot: [-0.12, 0, 0.20], lfoot: [0.20, 0, -0.10], ryaw: -6, lyaw: 28, y: -0.10, z: 0.05, pitch: 5 }, AR(S.offer), AL(S.hip), { cpitch: 6, hpitch: -4, look: 0.9 });
def('deal', { rfoot: [-0.12, 0, 0.24], lfoot: [0.20, 0, -0.12], ryaw: -6, lyaw: 28, y: -0.08, z: 0.08, pitch: 6 }, AR(S.deal), AL(S.lowBack), { cpitch: 8, hpitch: -6, look: 0.9 });
def('shrug', ST.mid, both(S.shrug), { hroll: 8, hpitch: -2, look: 0.8 });
def('kneel', { rfoot: [-0.13, 0, -0.42], lfoot: [0.15, 0, 0.16], ryaw: -6, lyaw: 8, rheel: 66, y: -0.50, z: -0.04, pitch: 6, rknee: 0, lknee: 4 }, both(S.pray),
  { cpitch: 10, hpitch: 26, groove: 0.3 });
def('one', ST.neutral, AR(S.pointUp), AL(S.low), { hpitch: 14, cpitch: 4, y: 0.0 });
def('balance', { rfoot: [-0.10, 0, 0.03], lfoot: [0.10, 0, -0.03], ryaw: -6, lyaw: 6, y: -0.06, roll: 5 }, both(S.side), { croll: -9, hpitch: 16 });
def('balance2', { rfoot: [-0.10, 0, 0.03], lfoot: [0.10, 0, -0.03], ryaw: -6, lyaw: 6, y: -0.06, roll: -5 }, both(S.side), { croll: 9, hpitch: 16 });
def('flinch', { rfoot: [-0.16, 0, 0.0], lfoot: [0.16, 0, 0.0], ryaw: -14, lyaw: 14, y: -0.30, pitch: 14 }, both(S.over), { cpitch: 16, hpitch: 18 });
def('gripBars', { rfoot: [-0.16, 0, 0.30], lfoot: [0.16, 0, 0.20], ryaw: -8, lyaw: 8, y: -0.06, z: 0.36, pitch: 8 }, both(S.grip), { cpitch: 6, hpitch: -8, look: 1 });
def('gripPull', { rfoot: [-0.16, 0, 0.30], lfoot: [0.16, 0, 0.20], ryaw: -8, lyaw: 8, y: -0.16, z: 0.24, pitch: 2 }, both(S.grip), { cpitch: -6, hpitch: -4, look: 1 });
def('frame', ST.mid, AR(S.frameHi), AL(S.frameLo), { cpitch: 4, hpitch: -2, look: 1 });
def('rollA', ST.wide, AR(S.rollA), AL(S.rollB), { y: -0.12, cpitch: 8, look: 0.9 });
def('rollB', ST.wide, AR(S.rollB), AL(S.rollA), { y: -0.16, cpitch: 10, look: 0.9 });
def('pushOut', ST.wide, both(S.pushSide), { y: -0.14, cpitch: 2, hpitch: -4, look: 0.9 });
def('lungeR', { rfoot: [-0.80, 0, 0.0], lfoot: [-0.10, 0, 0.0], ryaw: -30, lyaw: 4, x: -0.62, y: -0.22, roll: 8, lheel: 26 }, AR(S.pushSide), AL(S.low),
  { croll: 10, cyaw: 10, hroll: -8, look: 0.8 });
def('lungeL', { lfoot: [0.80, 0, 0.0], rfoot: [0.10, 0, 0.0], lyaw: 30, ryaw: -4, x: 0.62, y: -0.22, roll: -8, rheel: 26 }, AL(S.pushSide), AR(S.low),
  { croll: -10, cyaw: -10, hroll: 8, look: 0.8 });
def('duck', { rfoot: [-0.30, 0, 0.02], lfoot: [0.30, 0, 0.02], ryaw: -30, lyaw: 30, y: -0.56, pitch: 22, rknee: 18, lknee: 18, rheel: 10, lheel: 10 }, both(S.over),
  { cpitch: 22, hpitch: 10, look: 0.5 });
def('shove', ST.power, both(S.vup), { y: -0.10, cpitch: -6, hpitch: -10, look: 0.9 });
def('talkOut', ST.onR, AR(S.talkB), AL(S.hip), { cyaw: 12, cpitch: 4, look: 0.9 });
def('xBlock', ST.wide, both(S.xBlock), { y: -0.16, cpitch: 10, hpitch: 8, look: 0.8 });
def('heartHold', ST.mid, both(S.heart), { cpitch: 6, hpitch: 10 });
def('fling', ST.wide, both(S.lowOpen), { y: -0.10, cpitch: -8, hpitch: -8, look: 0.9 });
def('scarA', ST.mid, AR(S.scarA), AL(S.lowBack), { cpitch: -4, hpitch: 22, hyaw: 14 });
def('scarB', ST.mid, AR(S.scarB), AL(S.lowBack), { cpitch: -4, hpitch: 24, hyaw: -8 });
def('behold', ST.wide, both(S.lowOpen), { y: -0.06, cpitch: -10, csz: 0.03, hpitch: 20 });
def('temple', ST.onL, AR(S.temple), AL(S.hip), { cyaw: -8, hroll: 8, hpitch: -4, look: 0.9 });
def('pin', ST.wide, AR(S.pinDown), AL(S.hip), { y: -0.14, cpitch: 10, hpitch: 4, look: 0.9 });
def('lived', ST.mid, AR(S.keep), AL(S.lowBack), { cpitch: -8, csz: 0.035, hpitch: -8, look: 1 });
// bridge: strikes on the glass. z is set by the walk.
def('cock', { rfoot: [-0.16, 0, -0.18], lfoot: [0.14, 0, 0.14], ryaw: -34, lyaw: 0, y: -0.12, yaw: -34, pitch: 4 }, AR(S.cock), AL(S.guard), { cyaw: -26, hyaw: 54, look: 1 });
def('strike', { rfoot: [-0.14, 0, -0.14], lfoot: [0.14, 0, 0.20], ryaw: -20, lyaw: 0, y: -0.14, yaw: 14, pitch: 10, rheel: 40 }, AR(S.fist), AL(S.lowBack), { cyaw: 24, cpitch: 6, hyaw: -34, look: 1 });

// ------------------------------------------------------------------ tracks
export const tracks = {};
const T = (bar, count = 1) => bar * BAR + (count - 1) * COUNT;

// Feet positions of a pose shifted along z (used for the walk toward the glass).
function shiftZ(name, dz, extra = {}) {
  const p = POSES[name];
  return { ...p, z: p.z + dz, rfoot: [p.rfoot[0], p.rfoot[1], p.rfoot[2] + dz], lfoot: [p.lfoot[0], p.lfoot[1], p.lfoot[2] + dz], ...extra };
}
function walkPose(z, lead, stride = 0.34) {
  // lead: 'r' or 'l' foot in front
  const r = lead === 'r';
  return completePose({
    z, y: -0.05, pitch: 3, cpitch: 2, cyaw: r ? 12 : -12, yaw: r ? -6 : 6, look: 1, hpitch: -4,
    rfoot: [-0.10, 0, z + (r ? stride : -stride)], lfoot: [0.10, 0, z + (r ? -stride : stride)], ryaw: -6, lyaw: 6,
    rheel: r ? 0 : 42, lheel: r ? 42 : 0,
    ...A('r', r ? S.swingB : S.swingF), ...A('l', r ? S.swingF : S.swingB),
  });
}

export const WALK_Z = 2.36;      // how far he walks to reach the glass
export const BRIDGE_T0 = 51.0;   // from here to the hook the dancer's origin sits at the glass (z = WALK_Z)
export const heroGroupZ = (t) => (t >= BRIDGE_T0 && t < 54.4 ? WALK_Z : 0);

export function buildTracks() {
  // ============ hero
  const h = new Track();
  // ---- Act 1 (he faces the mirror)
  h.key(0.0, 'a1Stand');
  h.key(0.55, 'a1Look', { d: 0.5, e: 'smooth' });
  h.key(1.25, 'a1Reach', { d: 0.6, e: 'smooth' });           // "on the wall"
  h.key(2.85, 'a1Look', { d: 0.7, e: 'smooth' });
  h.key(4.25, 'a1Away', { d: 0.8, e: 'smooth' });            // "xxxxxxx xxxx xx xxxxx"
  h.key(5.75, 'a1Tall', { d: 0.9, e: 'smooth' });            // "xxxxxxxx xxx xxxx xxxx"
  h.key(6.4, 'a1Tall', { d: 0.1 });
  h.key(7.36, 'a1Point', { d: 0.26 });                       // "don't"
  h.key(7.74, 'a1NoA', { d: 0.2, e: 'smooth' });             // "you lie"
  h.key(7.94, 'a1NoB', { d: 0.18, e: 'smooth' });
  h.key(8.14, 'a1NoA', { d: 0.18, e: 'smooth' });
  h.key(9.05, 'a1Eyes', { d: 0.5, e: 'smooth' });            // "X xxx xxx xx xx xx xxxx"
  h.key(10.35, 'a1Still', { d: 0.5, e: 'smooth' });
  h.key(11.2, 'a1Palm', { d: 0.5, e: 'hit', ov: 0 });        // kick: palm meets the surface
  h.key(12.0, 'a1Palm2', { d: 0.34, e: 'hit', ov: 0 });      // kick: both palms
  // ---- Act 2 (inside the gold room): two-step, then the lyric gestures
  h.bar(4, [[1, 'twoR1', { d: 0.3, e: 'smooth' }], [1.9, 'glance', { d: 0.26, e: 'smooth' }], [3, 'twoR2', { d: 0.24 }], [4, 'twoL1', { d: 0.3, e: 'smooth' }], [5, 'twoL2', { d: 0.24 }],
    [6, 'spinPrep', { d: 0.24 }], [6.8, 'spinMid', { d: 0.3, e: 'lin', arc: 0 }], [7.6, 'spinLand', { d: 0.3, e: 'lin', arc: 0 }]]);
  h.bar(5, [[1, 'count0', { d: 0.3, e: 'smooth' }], [2, 'count1', { d: 0.14 }], [2.5, 'count2', { d: 0.12, e: 'smooth' }], [3, 'count1', { d: 0.14 }], [3.5, 'count2', { d: 0.12, e: 'smooth' }],
    [4, 'count1', { d: 0.14 }], [5, 'talkA', { d: 0.3, e: 'smooth' }], [6.2, 'talkB', { d: 0.34, e: 'smooth' }], [7.5, 'heartBow', { d: 0.4, e: 'smooth' }]]);
  h.bar(6, [[2.5, 'warn', { d: 0.24 }], [4, 'offer', { d: 0.3, e: 'smooth' }], [6, 'keep', { d: 0.24 }]]);
  h.bar(7, [[1.5, 'ears', { d: 0.3 }], [4.6, 'hush', { d: 0.9, e: 'smooth' }], [7.6, 'rise0', { d: 1.0, e: 'smooth' }]]);
  // ---- Act 3
  h.bar(8, [[1, 'plant', { d: 0.14 }], [2, 'kingsBack', { d: 0.2 }], [3, 'chop', { d: 0.18 }], [4.5, 'punch', { d: 0.16 }], [6, 'rapB', { d: 0.22 }], [7, 'openBoth', { d: 0.2 }], [8, 'rapA', { d: 0.22 }]]);
  h.bar(9, [[1, 'crown', { d: 0.24 }], [2.2, 'crownOff', { d: 0.24, e: 'smooth' }], [3, 'toss', { d: 0.18 }], [4.5, 'offerDeal', { d: 0.2 }], [6, 'deal', { d: 0.2 }], [7, 'rapB', { d: 0.22 }], [8, 'rapA', { d: 0.22 }]]);
  h.bar(10, [[1, 'shrug', { d: 0.26 }], [3, 'ready', { d: 0.3, e: 'smooth' }], [4.4, 'kneel', { d: 0.5, e: 'smooth' }]]);
  h.bar(11, [[1, 'one', { d: 0.3 }], [3, 'balance', { d: 0.24 }], [4, 'balance2', { d: 0.3, e: 'smooth' }], [4.5, 'flinch', { d: 0.14 }], [6, 'gripBars', { d: 0.26 }],
    [7, 'gripPull', { d: 0.16 }], [7.5, 'gripBars', { d: 0.14 }], [8, 'gripPull', { d: 0.14 }], [8.5, 'gripBars', { d: 0.14 }]]);
  h.bar(12, [[1, 'stand', { d: 0.3 }], [4.5, 'frame', { d: 0.5, e: 'smooth' }], [5.5, 'rollA', { d: 0.22, e: 'smooth' }], [6, 'rollB', { d: 0.16, e: 'lin' }], [6.5, 'rollA', { d: 0.16, e: 'lin' }],
    [7, 'rollB', { d: 0.16, e: 'lin' }], [7.5, 'rollA', { d: 0.16, e: 'lin' }], [8, 'rollB', { d: 0.16, e: 'lin' }]]);
  h.bar(13, [[1, 'pushOut', { d: 0.2 }], [3, 'lungeR', { d: 0.26 }], [4.5, 'lungeL', { d: 0.38, arc: 1.6 }], [6, 'duck', { d: 0.24 }], [8, 'shove', { d: 0.22 }]]);
  h.bar(14, [[1, 'talkOut', { d: 0.26 }], [2.5, 'xBlock', { d: 0.2 }], [4.5, 'heartHold', { d: 0.24 }], [6, 'fling', { d: 0.2 }], [7.2, 'scarA', { d: 0.3, e: 'smooth' }]]);
  h.bar(15, [[1.4, 'scarB', { d: 0.7, e: 'smooth' }], [3, 'behold', { d: 0.3 }], [4.5, 'temple', { d: 0.24 }], [6, 'shrug', { d: 0.26 }], [8, 'pin', { d: 0.3 }]]);
  // ---- bridge: fist to chest, walk to the glass, strike on the two kicks, pivot between them
  h.key(BRIDGE_T0, shiftZ('pin', -WALK_Z), { d: 0.001, e: 'lin', ov: 0, drift: 0 });  // same pose, new origin (see heroGroupZ)
  h.key(T(16, 1.6), shiftZ('lived', -WALK_Z), { d: 0.3, e: 'smooth' });
  const w0 = T(16, 2.2), steps = 4, sd = 0.27;
  for (let k = 0; k < steps; k++) h.key(w0 + (k + 1) * sd, walkPose(WALK_Z * (k + 1) / steps - (k === steps - 1 ? 0.1 : 0) - WALK_Z, k % 2 ? 'l' : 'r'), { d: sd, e: 'lin', arc: 1.2 });
  h.key(T(16, 5) - 0.16, 'cock', { d: 0.2, e: 'smooth' });
  h.key(T(16, 5), 'strike', { d: 0.12, ov: 0 });                                         // kick 52.8
  h.key(T(16, 6), 'cock', { d: 0.26, e: 'smooth' });
  h.key(T(16, 6.55), { ...POSES.cock, yaw: -214, fr: 1, y: 0.0 }, { d: 0.2, e: 'lin', arc: 0 });   // the pivot
  h.key(T(16, 7) - 0.11, { ...POSES.cock, yaw: -394, fr: 1 }, { d: 0.14, e: 'lin', arc: 0 });
  h.key(T(16, 7), { ...POSES.strike, yaw: -346 }, { d: 0.11, ov: 0 });                   // kick 53.6
  h.key(T(16, 8.3), { ...POSES.cock, yaw: -394 }, { d: 0.3, e: 'smooth' });
  h.key(T(17, 1) - 0.02, { ...POSES.strike, yaw: -346 }, { d: 0.12, ov: 0 });            // kick 54.4 -> burst (then the cut)
  // ---- hooks
  const h2 = new Track();
  h2.key(54.3, 'ready');
  hookBars(h2, 17, false);
  hookBars(h2, 21, true, true);
  h2.done(); unwindSpins(h2);
  h.done(); unwindSpins(h);
  tracks.hero = h; tracks.hook = h2;

  // ============ the twin in the mirror (act 1): it stands prouder and never looks away
  const tw = new Track();
  tw.key(0.0, 'a1Tall');
  tw.key(1.15, { ...POSES.a1Reach, cpitch: -4, hpitch: -8 }, { d: 0.6, e: 'smooth' });
  tw.key(2.9, 'a1Tall', { d: 0.7, e: 'smooth' });
  tw.key(5.6, { ...POSES.a1Tall, cpitch: -12, hpitch: 10 }, { d: 1.2, e: 'smooth' });   // the giant looks down at him
  tw.key(10.3, 'a1Tall', { d: 0.5, e: 'smooth' });
  tw.key(11.05, 'a1Palm', { d: 0.5, e: 'smooth' });       // the reflection moves first
  tw.key(11.9, 'a1Palm2', { d: 0.34, e: 'smooth' });
  tw.done(); tracks.twin = tw;

  // ============ the shadow (act 2): starts as his shadow, then performs for the applause
  const sh = new Track();
  sh.key(12.0, 'a1Stand');
  sh.bar(4, [[1, 'twoR1', { d: 0.3, e: 'smooth' }], [3, 'twoR2', { d: 0.24 }], [4, 'twoL1', { d: 0.3, e: 'smooth' }], [5, 'twoL2', { d: 0.24 }],
    [6, 'spinPrep', { d: 0.24 }], [6.8, 'spinMid', { d: 0.3, e: 'lin', arc: 0 }], [7.6, 'spinLand', { d: 0.3, e: 'lin', arc: 0 }]]);
  sh.bar(5, [[1, 'shBoast', { d: 0.34, e: 'smooth' }], [3, 'shFlex', { d: 0.24 }], [5, 'shWave', { d: 0.3 }], [6, 'shWave2', { d: 0.2, e: 'smooth' }], [7, 'shWave', { d: 0.2, e: 'smooth' }], [8, 'shWave2', { d: 0.2, e: 'smooth' }]]);
  sh.bar(6, [[1, 'shBoast', { d: 0.3, e: 'smooth' }], [3, 'shFlex', { d: 0.24 }], [5, 'shBask', { d: 0.3 }], [6, 'shFlourish', { d: 0.26 }], [7.5, 'shBask', { d: 0.3 }]]);
  sh.bar(7, [[1, 'shFlourish', { d: 0.3 }], [2.5, 'shBask', { d: 0.3 }], [4.6, 'hush', { d: 0.8, e: 'smooth' }]]);
  sh.done(); unwindSpins(sh); tracks.shadow = sh;
}

const HOOK_T0 = 54.4;
const LAG_FORE = ['rf', 'lf', 'rcurl', 'lcurl', 'rpoint', 'lpoint', 'rpalm', 'lpalm', 'rpw', 'lpw', 'rfing', 'lfing', 'rfw', 'lfw'];
const LAG_HEAD = ['hyaw', 'hpitch', 'hroll'];
function withLag(at, t, fore = 0.034, head = 0.026) {
  const p = { ...at(t) };
  const a = at(t - fore), b = at(t - head);
  for (const k of LAG_FORE) p[k] = a[k];
  for (const k of LAG_HEAD) p[k] = b[k];
  return p;
}
export function heroBase(t) {
  // no lag across the cut into the hook or the re-origin at the bridge (both are jumps in dancer space)
  if (t >= HOOK_T0) return withLag((x) => tracks.hook.at(Math.max(x, HOOK_T0)), t);
  if (t >= BRIDGE_T0) return withLag((x) => tracks.hero.at(Math.max(x, BRIDGE_T0)), t);
  return withLag((x) => tracks.hero.at(x), t);
}

// groove amount by section
export function grooveAmt(t) {
  if (t < 12.8) return 0;
  if (t < 23.8) return 0.5;
  if (t < 25.6) return 0;
  if (t < 51.0) return 1.0;
  if (t < 54.4) return 0.25;
  return 1.1;
}
export function heroPose(t) {
  let p = heroBase(t);
  const g = grooveAmt(t);
  if (g > 0) p = applyGroove(p, t, g);
  if (t < 12.8 || (t >= 23.8 && t < 25.6)) p = applyIdle(p, t, 1);
  return p;
}
export function twinPose(t) { return applyIdle(tracks.twin.at(t), t + 0.4, 0.7, 5); }
export function shadowPose(t) { return applyGroove(withLag((x) => tracks.shadow.at(x), t), t, 0.5, 3); }
// crew: the hook routine, optionally mirrored and delayed
export function crewPose(t, delay, flip, seed) {
  let p = withLag((x) => tracks.hook.at(Math.max(x, HOOK_T0)), Math.max(t - delay, HOOK_T0));
  if (flip) p = flipPose(p);
  return applyGroove(p, t - delay, 1.1, seed);
}
