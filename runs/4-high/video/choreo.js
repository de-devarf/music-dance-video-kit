// Choreography: key poses and the hero's pose track for the whole passage.
// Bars count from 0 (bar b starts at b * 3.2 s). In the loud parts every bar has the same drum
// skeleton, measured from the audio: kick 0.0, bass re-hit 0.4, snare 0.8, silence until the
// kick at 1.4, kick 2.0, snare 2.4, kick 2.8. Key poses land on those offsets.
import { P, mirrorPose } from "./rig.js";
import { Track, barT } from "./anim.js";

// ---------- stances ----------
const S = {
  open: { lf: [0.2, 0, 0, 16, 0], rf: [0.2, 0, 0, 16, 0], hip: [0, -0.05, 0] },
  wide: { lf: [0.33, 0, 0, 24, 0], rf: [0.33, 0, 0, 24, 0], hip: [0, -0.15, 0], lk: [0.5, 1], rk: [0.5, 1] },
  low: { lf: [0.38, 0.02, 0, 32, 0], rf: [0.38, 0.02, 0, 32, 0], hip: [0, -0.32, 0], lk: [0.75, 1], rk: [0.75, 1] },
  narrow: { lf: [0.08, 0, 0, 4, 0], rf: [0.08, 0, 0, 4, 0] },
};
const HANG = [0.1, -0.54, 0.05];
const ONHIP = { h: [0.1, -0.34, 0.02], e: [1, -0.1, -0.6] };

// ---------- hook vocabulary ----------
// "Mirror": a squared-off frame made by the arms (tutting), flipped for the second "mirror"
export const FRAME_A = P(S.wide, {
  lh: [0.3, 0.27, 0.03], le: [1, -0.4, 0], lp: [-1, 0.05, 0],
  rh: [0.3, -0.27, 0.03], re: [1, 0.4, 0], rp: [-1, -0.05, 0],
  chest: [0, -2, 0], head: [0, 0, 8], hip: [0.04, -0.15, 0],
});
export const FRAME_B = P(S.wide, {
  rh: [0.3, 0.27, 0.03], re: [1, -0.4, 0], rp: [-1, 0.05, 0],
  lh: [0.3, -0.27, 0.03], le: [1, 0.4, 0], lp: [-1, -0.05, 0],
  chest: [0, -2, 0], head: [0, 0, -8], hip: [-0.04, -0.15, 0],
});
// "on the wall": both palms flat on an invisible pane
export const WALLP = P(S.wide, {
  lh: [0.1, 0.06, 0.46], rh: [0.1, 0.06, 0.46], le: [0.6, -0.8, 0], re: [0.6, -0.8, 0],
  lp: [0.15, 1, 0.1], rp: [0.15, 1, 0.1], lpn: [0, 0, 1], rpn: [0, 0, 1],
  chest: [0, 8, 0], head: [0, -4, 0], hip: [0, -0.2, 0.04],
});
// "tell me": hand to the ear, the other hand asks
export const TELL = P(S.open, {
  rh: [0.0, 0.26, 0.05], re: [1, 0.1, 0.4], rp: [0, 1, 0.2],
  lh: [0.16, -0.22, 0.4], le: [0.4, -1, -0.2], lp: [0.2, 0.1, 1],
  chest: [8, 4, -9], head: [24, 0, -10], hip: [-0.07, -0.1, 0],
});
// "who gon'": open arms, a question
export const WHO = P(S.wide, {
  lh: [0.46, -0.1, 0.16], rh: [0.46, -0.1, 0.16], le: [0.2, -1, -0.3], re: [0.2, -1, -0.3],
  lp: [1, 0.25, 0.3], rp: [1, 0.25, 0.3], sh: [0.045, 0.045],
  chest: [0, -6, 0], head: [0, -4, 10], hip: [0, -0.1, 0],
});
export const DIP = P(S.wide, {
  lh: [0.22, -0.38, 0.18], rh: [0.22, -0.38, 0.18], chest: [0, 16, 0], head: [0, 8, 0], hip: [0, -0.34, 0],
});
// "rise": up on the toes, arms thrown up
export const RISE = P({
  lf: [0.13, 0, 0, 8, 38], rf: [0.13, 0, 0, 8, 38], hip: [0, 0.08, 0],
  lh: [0.16, 0.56, 0.0], rh: [0.1, 0.57, 0.02], le: [1, 0, -0.2], re: [1, 0, -0.2],
  chest: [0, -9, 0], head: [0, -18, 0],
});
// "fall": dropped to the floor, one hand down
export const FALL = P(S.low, {
  hip: [0, -0.56, -0.06], lf: [0.4, 0.05, 0, 38, 0], rf: [0.4, 0.05, 0, 38, 0],
  rh: [0.02, -0.42, 0.36], re: [1, -0.2, 0], rp: [0, -1, 0.3],
  lh: [0.42, 0.12, -0.3], le: [0.4, 0.3, -1],
  chest: [-12, 34, -6], head: [10, 26, 0],
});
// "running": run on the spot
export const RUN_R = P({
  hip: [0, -0.06, 0], rf: [0.1, 0.16, 0.44, 0, 28], lf: [0.1, -0.1, 0, 4, 12], rk: [0.1, 1],
  lh: [0.0, -0.08, 0.36], le: [0.4, -1, -0.3], rh: [0.12, -0.3, -0.3], re: [0.5, 0.2, -1],
  chest: [-14, 14, 0], head: [10, 2, 0],
});
export const RUN_L = mirrorPose(RUN_R);
// "from my flaws": brush them off the shoulder
export const BRUSH = P(S.open, {
  rh: [-0.37, 0.03, 0.15], re: [0.3, -0.7, 0.7], rp: [-1, 0.3, -0.2],
  lh: ONHIP.h, le: ONHIP.e, chest: [10, -3, 6], head: [30, 8, 8], hip: [0.05, -0.08, 0],
});
export const BRUSH2 = P(S.open, {
  rh: [0.2, 0.05, 0.42], re: [0.5, -0.8, 0.2], rp: [0.6, 0.2, 1],
  lh: ONHIP.h, le: ONHIP.e, chest: [-8, -3, 2], head: [-8, 0, 4], hip: [0.02, -0.08, 0],
});
// "still I'm standing": feet together, straight
export const ATTN = P(S.narrow, { lh: [0.07, -0.56, 0.0], rh: [0.07, -0.56, 0.0], chest: [0, -4, 0], head: [0, -4, 0] });
export const ATTN_DIP = P(S.narrow, { lh: [0.12, -0.5, 0.06], rh: [0.12, -0.5, 0.06], hip: [0, -0.16, 0], chest: [0, 8, 0], head: [0, 6, 0] });
// "ten feet tall": on the toes, a flat hand measuring the height above the head
export const TALL = P({
  lf: [0.1, 0, 0, 6, 42], rf: [0.1, 0, 0, 6, 42], hip: [0, 0.1, 0],
  rh: [-0.16, 0.52, 0.04], re: [1, 0.2, -0.2], rp: [-1, 0.05, 0], rpn: [0, 1, 0],
  lh: ONHIP.h, le: ONHIP.e, chest: [0, -8, 0], head: [0, -14, 0],
});
// "don't": point straight out
export const POINT = P({
  lf: [0.24, -0.2, 0, 30, 0], rf: [0.14, 0.3, 0, 0, 0], hip: [0, -0.14, 0.06],
  rh: [-0.14, 0.03, 0.6], re: [0.6, -0.8, 0], rp: [-0.1, 0, 1],
  lh: ONHIP.h, le: ONHIP.e, chest: [18, 12, 0], head: [-16, -2, 0],
});
// "you lie": arms crossed, no
export const CROSS = P(S.wide, {
  rh: [-0.32, 0.1, 0.26], lh: [-0.32, 0.1, 0.33], le: [0.3, -1, 0.3], re: [0.3, -1, 0.3],
  lp: [-0.7, 0.75, 0], rp: [-0.7, 0.75, 0], chest: [0, -9, 0], head: [0, 6, 0], hip: [0, -0.12, -0.04],
});
// "I": both hands to the chest
export const SELF = P(S.open, {
  lh: [-0.1, -0.1, 0.2], rh: [-0.1, -0.1, 0.2], le: [1, -0.25, 0], re: [1, -0.25, 0],
  lp: [-1, 0.3, -0.4], rp: [-1, 0.3, -0.4], chest: [0, -7, 0], head: [0, -6, 0], hip: [0, -0.04, 0],
});
// "can see": hand up beside the eye
export const SEE_R = P(S.open, {
  rh: [-0.06, 0.24, 0.2], re: [1, 0.1, 0.3], rp: [-0.5, 0.6, 0.2],
  lh: ONHIP.h, le: ONHIP.e, chest: [10, 5, 0], head: [-6, 4, -6], hip: [0.03, -0.1, 0],
});
// "it in my": the hand goes from the eye out to you
export const WATCH = P({
  lf: [0.26, -0.12, 0, 26, 0], rf: [0.16, 0.22, 0, 0, 0], hip: [0, -0.16, 0.05],
  rh: [-0.08, 0.1, 0.6], re: [0.5, -0.8, 0], rp: [0, 0.1, 1],
  lh: ONHIP.h, le: ONHIP.e, chest: [14, 10, 0], head: [-12, 0, 0],
});
// "eyes": both hands frame the eyes
export const EYES = P(S.wide, {
  lh: [-0.03, 0.22, 0.16], rh: [-0.03, 0.22, 0.16], le: [0.9, -0.3, 0.5], re: [0.9, -0.3, 0.5],
  lp: [-0.25, 1, 0.1], rp: [-0.25, 1, 0.1], chest: [0, 10, 0], head: [0, 2, 0], hip: [0, -0.22, 0.03],
});
// dance break
export const ROCK_DOWN = P(S.low, {
  lh: [0.3, -0.42, 0.2], rh: [0.3, -0.42, 0.2], le: [1, 0.2, -0.3], re: [1, 0.2, -0.3],
  chest: [0, 22, 0], head: [0, 10, 0], hip: [0, -0.38, 0],
});
export const LOCK = P(S.wide, {     // a "lock": elbows out, wrists dropped, chest up
  lh: [0.2, -0.16, 0.16], rh: [0.2, -0.16, 0.16], le: [1, 0.5, -0.2], re: [1, 0.5, -0.2],
  lp: [0.1, -1, 0.2], rp: [0.1, -1, 0.2], sh: [0.04, 0.04],
  chest: [0, -10, 0], head: [0, -8, 0], hip: [0, -0.1, -0.03],
});
export const SWAG_L = P({
  lf: [0.46, 0.0, 0, 30, 0], rf: [0.12, 0, 0, 6, 22], hip: [0.2, -0.2, 0], hipRot: [0, 0, 6], lk: [0.5, 1],
  lh: [0.44, 0.22, 0.12], le: [0.3, -1, -0.2], lp: [1, 0.5, 0.2],
  rh: [-0.2, -0.16, 0.26], re: [1, -0.4, 0], chest: [14, 4, 10], head: [16, 0, 6],
});
export const SWAG_R = mirrorPose(SWAG_L);
export const STOMP = P(S.wide, {
  lh: [0.34, -0.36, 0.1], rh: [0.34, -0.36, 0.1], le: [1, 0.1, -0.4], re: [1, 0.1, -0.4],
  chest: [0, 10, 0], head: [0, 4, 0], hip: [0, -0.26, 0],
});
export const SPIN_PREP = P({
  lf: [0.1, 0.1, 0, 10, 0], rf: [0.26, -0.18, 0, 30, 10], hip: [0, -0.14, 0],
  lh: [0.4, -0.05, 0.25], rh: [-0.1, -0.1, 0.3], le: [0.5, -1, 0], re: [0.8, -0.6, 0],
  chest: [-28, 6, 0], head: [-10, 0, 0],
});
export const SPIN_MID = P(S.narrow, {
  lf: [0.07, 0, 0, 4, 30], rf: [0.07, 0.02, 0.1, 4, 30], hip: [0, 0.03, 0],
  lh: [-0.12, -0.14, 0.2], rh: [-0.12, -0.14, 0.2], le: [1, -0.5, 0], re: [1, -0.5, 0], chest: [0, -2, 0],
});
// last image: one palm on the glass
export const TOUCH = P({
  lf: [0.2, -0.16, 0, 22, 0], rf: [0.13, 0.2, 0, 0, 0], hip: [0, -0.06, 0.06],
  rh: [-0.06, 0.12, 0.56], re: [0.6, -0.8, 0], rp: [-0.15, 1, 0.15], rpn: [0, 0, 1],
  lh: HANG, chest: [8, 6, 0], head: [-4, -2, 0],
});

// ---------- verse vocabulary ----------
const GROOVE = P(S.open, { lh: [0.16, -0.42, 0.14], rh: [0.16, -0.42, 0.14], hip: [0, -0.08, 0] });
export const POWER = P(S.wide, {        // the drop: planted, arms thrown down and out
  lh: [0.42, -0.34, 0.08], rh: [0.42, -0.34, 0.08], le: [1, 0.2, -0.4], re: [1, 0.2, -0.4],
  chest: [0, 14, 0], head: [0, 12, 0], hip: [0, -0.3, 0],
});
export const CROWN = P(S.open, {        // "kings": hands set a crown on the head
  lh: [-0.02, 0.4, 0.06], rh: [-0.02, 0.4, 0.06], le: [1, 0.25, 0], re: [1, 0.25, 0],
  lp: [-0.7, 0.7, 0], rp: [-0.7, 0.7, 0], chest: [0, -8, 0], head: [0, -10, 0], hip: [0, -0.02, 0],
});
export const STAGGER = P({              // "fall quick": thrown backwards
  lf: [0.2, 0.3, 0.3, 0, -10], rf: [0.2, -0.26, 0, 30, 0], hip: [0, -0.22, -0.2], hipRot: [0, -12, 0],
  lh: [0.46, 0.3, 0.2], rh: [0.5, 0.05, 0.1], le: [0.3, -1, 0], re: [0.3, -1, 0],
  chest: [-10, -22, 8], head: [0, -16, 0],
});
export const DOWNED = P(S.low, {        // fallen: low, head down, a hand on the floor
  hip: [0, -0.6, -0.12], lf: [0.36, 0.1, 0, 30, 0], rf: [0.36, 0.1, 0, 30, 0],
  lh: [0.06, -0.44, 0.34], rh: [0.3, -0.3, 0.3], le: [1, -0.2, 0], re: [1, 0.3, 0], lp: [0, -1, 0.3],
  chest: [8, 40, 0], head: [0, 30, 0],
});
export const PUNCH_R = P({              // "hit"
  root: [0, 0, -50],
  lf: [0.24, -0.16, 0, 30, 0], rf: [0.16, 0.26, 0, 0, 0], hip: [0, -0.2, 0.06],
  rh: [-0.16, 0.04, 0.6], re: [0.6, -0.6, 0], lh: [-0.08, -0.1, 0.22], le: [0.6, -1, 0],
  chest: [26, 10, 0], head: [-24, 2, 0],
});
export const PUNCH_L = P({
  root: [0, 0, 50],
  rf: [0.24, -0.1, 0, 30, 0], lf: [0.16, 0.2, 0, 0, 0], hip: [0, -0.2, 0.04],
  lh: [-0.16, 0.04, 0.6], le: [0.6, -0.6, 0], rh: [-0.08, -0.1, 0.22], re: [0.6, -1, 0],
  chest: [-26, 10, 0], head: [24, 2, 0],
});
export const RECOIL = P(S.wide, {
  lh: [0.05, -0.1, 0.24], rh: [0.05, -0.1, 0.24], le: [0.8, -0.8, 0], re: [0.8, -0.8, 0],
  chest: [0, -12, 0], head: [0, -6, 0], hip: [0, -0.18, -0.06],
});
export const UNCROWN = P(S.open, {      // "queens ... crowns": lifting the crown off
  lh: [0.02, 0.56, 0.1], rh: [0.02, 0.56, 0.1], le: [1, 0, 0], re: [1, 0, 0], lp: [-0.6, 0.8, 0], rp: [-0.6, 0.8, 0],
  chest: [0, -6, 0], head: [0, -16, 0], hip: [0, 0.0, 0],
});
export const OFFER = P({                // "trade": handing it away to the side
  lf: [0.2, 0, 0, 10, 0], rf: [0.44, 0.05, 0, 34, 0], hip: [-0.16, -0.2, 0], rk: [0.5, 1],
  rh: [0.5, -0.06, 0.26], lh: [-0.3, -0.08, 0.36], le: [0.3, -1, 0], re: [0.3, -1, 0],
  lp: [-1, 0.1, 0.4], rp: [1, 0.1, 0.4], lpn: [0, 1, 0], rpn: [0, 1, 0],
  chest: [-28, 10, -8], head: [-30, 4, 0],
});
export const COUNT_A = P(S.open, {      // "six-figure": counting notes off the palm
  lh: [-0.06, -0.14, 0.34], le: [0.5, -1, 0], lp: [-0.5, 0.1, 1], lpn: [0, 1, 0],
  rh: [-0.2, -0.04, 0.36], re: [0.8, -0.3, 0], rp: [-0.6, -0.5, 0.6],
  chest: [6, 8, 0], head: [8, 12, 0], hip: [0, -0.1, 0],
});
export const COUNT_B = P(S.open, {
  lh: [-0.06, -0.14, 0.34], le: [0.5, -1, 0], lp: [-0.5, 0.1, 1], lpn: [0, 1, 0],
  rh: [0.3, 0.14, 0.4], re: [0.8, -0.3, 0], rp: [0.8, 0.4, 0.5],
  chest: [-10, 4, 0], head: [-14, 2, 0], hip: [0, -0.1, 0],
});
export const DEAL = P({                 // "deal": a handshake held out
  root: [0, 0, -42],
  lf: [0.22, -0.14, 0, 26, 0], rf: [0.14, 0.26, 0, 0, 0], hip: [0, -0.12, 0.06],
  rh: [-0.06, -0.14, 0.58], re: [0.5, -1, 0], rp: [0, 0, 1], lh: [0.12, -0.5, -0.12], le: [0.5, -0.5, -1],
  chest: [14, 14, 0], head: [-10, -6, 0],
});
export const NOBLAME = P(S.open, {      // "X xxx'x xxxxx xxxx": open palms
  lh: [0.26, 0.02, 0.3], rh: [0.26, 0.02, 0.3], le: [0.4, -1, 0], re: [0.4, -1, 0],
  lp: [0.3, 1, 0.1], rp: [0.3, 1, 0.1], lpn: [0, 0, 1], rpn: [0, 0, 1],
  chest: [0, -4, 0], head: [-14, 4, -6], hip: [0, -0.06, -0.02],
});
export const NOBLAME2 = P(S.open, {
  lh: [0.3, -0.24, 0.28], rh: [0.3, -0.24, 0.28], le: [0.4, -1, -0.2], re: [0.4, -1, -0.2],
  lp: [0.4, 0.2, 1], rp: [0.4, 0.2, 1], lpn: [0, 1, 0], rpn: [0, 1, 0],
  chest: [0, 4, 0], head: [14, 8, 6], hip: [0, -0.1, 0],
});
export const PRAY = P({                 // "pray": down on one knee, hands together
  lf: [0.16, 0.26, 0, 4, 0], rf: [0.14, -0.34, 0, 6, 62], hip: [0, -0.52, -0.02], rk: [0, 1], lk: [0.1, 1],
  lh: [-0.2, -0.06, 0.24], rh: [-0.2, -0.06, 0.24], le: [0.7, -0.8, 0], re: [0.7, -0.8, 0],
  lp: [-0.2, 1, 0.3], rp: [-0.2, 1, 0.3], chest: [0, 10, 0], head: [0, 22, 0],
});
export const PRAY_UP = P({
  lf: [0.16, 0.26, 0, 4, 0], rf: [0.14, -0.34, 0, 6, 62], hip: [0, -0.5, -0.02], rk: [0, 1], lk: [0.1, 1],
  lh: [-0.2, 0.42, 0.2], rh: [-0.2, 0.42, 0.2], le: [1, 0, 0.3], re: [1, 0, 0.3],
  lp: [-0.2, 1, 0.1], rp: [-0.2, 1, 0.1], chest: [0, -8, 0], head: [0, -24, 0],
});
export const RELEASE = P(S.wide, {
  lh: [0.5, 0.06, 0.1], rh: [0.5, 0.06, 0.1], le: [0.2, -1, -0.3], re: [0.2, -1, -0.3], lp: [1, 0.2, 0.2], rp: [1, 0.2, 0.2],
  chest: [0, -8, 0], head: [0, -10, 0], hip: [0, -0.16, 0],
});
export const ONE = P(S.open, {          // "one": one arm straight up
  rh: [0.04, 0.57, 0.04], re: [1, 0, -0.2], lh: ONHIP.h, le: ONHIP.e,
  chest: [0, -4, -4], head: [0, -6, 0], hip: [0.03, -0.04, 0],
});
export const SLIP = P({                 // "mistake": a foot shoots out
  lf: [0.16, -0.06, 0, 10, 0], rf: [0.56, 0.2, 0.16, 20, -20], hip: [0.08, -0.3, -0.06], hipRot: [0, 0, 10],
  lh: [0.5, 0.16, 0.1], rh: [0.46, 0.3, 0.0], le: [0.2, -1, 0], re: [0.2, -1, 0],
  chest: [0, -4, 16], head: [0, 0, 14],
});
export const CAGE = P(S.wide, {         // "cage": forearms up like bars in front of the face
  lh: [-0.1, 0.14, 0.3], rh: [-0.1, 0.14, 0.3], le: [0.2, -1, 0.3], re: [0.2, -1, 0.3],
  lp: [0, 1, 0], rp: [0, 1, 0], lpn: [0, 0, 1], rpn: [0, 0, 1],
  chest: [0, 6, 0], head: [0, 6, 0], hip: [0, -0.24, 0],
});
export const TUT_1 = P(S.wide, {        // squared arm shapes
  lh: [-0.2, 0.3, 0.26], le: [1, 0.6, 0.2], lp: [-1, 0, 0],
  rh: [-0.02, 0.0, 0.3], re: [1, -0.6, 0.2], rp: [0, 1, 0],
  chest: [0, 2, 0], head: [0, 0, -6], hip: [0.05, -0.2, 0],
});
export const TUT_2 = mirrorPose(TUT_1);
export const MUMMY = P(S.narrow, {      // "grave": arms crossed on the chest, rigid
  rh: [-0.34, 0.02, 0.17], lh: [-0.34, 0.02, 0.21], le: [0.2, -1, 0.5], re: [0.2, -1, 0.5],
  lp: [-0.8, 0.6, 0], rp: [-0.8, 0.6, 0], chest: [0, -12, 0], head: [0, -14, 0], hip: [0, 0, -0.05],
});
export const BURST = P(S.wide, {
  lh: [0.52, 0.2, 0.06], rh: [0.52, 0.2, 0.06], le: [0.2, -1, -0.3], re: [0.2, -1, -0.3], lp: [1, 0.4, 0], rp: [1, 0.4, 0],
  chest: [0, -12, 0], head: [0, -12, 0], hip: [0, -0.2, 0],
});
export const CAMERA = P(S.open, {       // "movie": a film camera at the eye, cranking
  lh: [-0.1, 0.2, 0.3], le: [1, -0.2, 0.3], lp: [-0.2, 0.3, 1],
  rh: [-0.16, 0.06, 0.38], re: [1, -0.4, 0], rp: [-1, 0, 0.2],
  chest: [-10, 8, 0], head: [8, 4, -4], hip: [0, -0.12, 0],
});
export const CAMERA2 = P(S.open, {
  lh: [-0.1, 0.2, 0.3], le: [1, -0.2, 0.3], lp: [-0.2, 0.3, 1],
  rh: [-0.2, 0.26, 0.36], re: [1, -0.4, 0], rp: [-1, 0, 0.2],
  chest: [-14, 8, 0], head: [10, 4, -4], hip: [0, -0.16, 0],
});
export const STAR = P({                 // the movie-star pose
  lf: [0.26, 0.0, 0, 30, 0], rf: [0.1, 0.12, 0, 0, 30], hip: [0.12, -0.08, 0], hipRot: [10, 0, 8],
  lh: [0.02, 0.3, -0.08], le: [1, 0.6, 0.1], lp: [-0.8, 0.2, -0.5],
  rh: [0.1, -0.34, 0.02], re: [1, -0.1, -0.6],
  chest: [-8, -8, -8], head: [-18, -12, -8],
});
export const ROLL_A = P(S.wide, {       // "credits ... roll": forearms rolling over each other
  lh: [-0.16, 0.02, 0.3], rh: [-0.16, -0.14, 0.22], le: [1, -0.3, 0], re: [1, -0.3, 0],
  lp: [-1, 0, 0], rp: [-1, 0, 0], chest: [0, 6, 0], head: [0, 4, 6], hip: [0.06, -0.2, 0],
});
export const ROLL_B = P(S.wide, {
  lh: [-0.16, -0.14, 0.22], rh: [-0.16, 0.02, 0.3], le: [1, -0.3, 0], re: [1, -0.3, 0],
  lp: [-1, 0, 0], rp: [-1, 0, 0], chest: [0, 6, 0], head: [0, 4, -6], hip: [-0.06, -0.2, 0],
});
export const CUT = P(S.wide, {          // "never": cut!
  lh: [0.54, -0.04, 0.1], rh: [0.54, -0.04, 0.1], le: [0.1, -0.3, -1], re: [0.1, -0.3, -1], lp: [1, 0, 0], rp: [1, 0, 0],
  lpn: [0, 1, 0], rpn: [0, 1, 0], chest: [0, 4, 0], head: [0, 6, 0], hip: [0, -0.22, 0],
});
export const SQUEEZE = P(S.narrow, {    // "crop": squeezed in
  lh: [-0.12, -0.02, 0.16], rh: [-0.12, -0.02, 0.16], le: [0.2, -1, 0.2], re: [0.2, -1, 0.2], sh: [0.05, 0.05],
  lp: [0, 1, 0], rp: [0, 1, 0], chest: [0, 6, 0], head: [0, 8, 0], hip: [0, -0.12, 0],
});
export const PUSH = P(S.wide, {         // "frame": pushing the edges apart
  lh: [0.56, 0.04, 0.02], rh: [0.56, 0.04, 0.02], le: [0, -1, -0.4], re: [0, -1, -0.4],
  lp: [0.1, 1, 0], rp: [0.1, 1, 0], lpn: [1, 0, 0], rpn: [1, 0, 0],
  chest: [0, 4, 0], head: [0, 2, 0], hip: [0, -0.2, 0],
});
export const WOBBLE_A = P({             // "lose control"
  lf: [0.14, 0, 0, 8, 0], rf: [0.5, 0.1, 0.3, 20, 0], hip: [0.1, -0.1, 0], hipRot: [0, 0, 14],
  lh: [0.5, 0.24, 0.1], rh: [0.44, -0.2, -0.2], le: [0.2, -1, 0], re: [0.2, -0.4, -1],
  chest: [0, -6, 18], head: [0, 0, -12],
});
export const WOBBLE_B = P({
  rf: [0.14, 0, 0, 8, 30], lf: [0.4, 0.3, 0.4, 10, -20], hip: [-0.1, -0.16, -0.14], hipRot: [0, -14, -8],
  rh: [0.5, 0.34, 0.2], lh: [0.5, 0.3, 0.2], le: [0.2, -1, 0], re: [0.2, -1, 0],
  chest: [0, -24, -8], head: [0, -14, 0],
});
export const SPEAK = P(S.open, {        // "talk truth": the hand goes out from the mouth
  rh: [-0.1, 0.12, 0.5], re: [0.7, -0.7, 0], rp: [0, 0.3, 1], rpn: [0, 1, 0],
  lh: ONHIP.h, le: ONHIP.e, chest: [8, 6, 0], head: [-6, -6, 0], hip: [0, -0.08, 0.03],
});
export const BLOCK = P(S.wide, {        // "hate": an X held up in front
  rh: [-0.3, 0.26, 0.3], lh: [-0.3, 0.26, 0.36], le: [0.3, -1, 0.2], re: [0.3, -1, 0.2],
  lp: [-0.6, 0.8, 0], rp: [-0.6, 0.8, 0], chest: [0, -6, 0], head: [0, 10, 0], hip: [0, -0.2, -0.06],
});
export const HEART = P(S.open, {        // "love": hands meet at the chest
  lh: [-0.18, -0.02, 0.26], rh: [-0.18, -0.02, 0.26], le: [1, 0.3, 0], re: [1, 0.3, 0],
  lp: [-0.7, -0.7, 0], rp: [-0.7, -0.7, 0], chest: [0, 2, 6], head: [0, 0, 12], hip: [0.04, -0.06, 0],
});
export const TOSS = P(S.open, {         // ... and is thrown away
  lh: [0.1, -0.5, 0.0], rh: [0.5, 0.2, 0.1], le: [0.5, -0.6, -0.7], re: [0.3, -1, 0], rp: [1, 0.4, 0],
  chest: [-22, 0, -4], head: [-30, 0, 0], hip: [-0.04, -0.08, 0],
});
export const EARS = P(S.wide, {         // "louder": hands at the ears
  lh: [0.02, 0.24, 0.06], rh: [0.02, 0.24, 0.06], le: [1, 0.1, 0.3], re: [1, 0.1, 0.3], lp: [0, 1, 0.2], rp: [0, 1, 0.2],
  chest: [0, 8, 0], head: [0, 6, 0], hip: [0, -0.22, 0],
});
export const APE_L = P(S.low, {         // chest beats
  lh: [-0.14, -0.06, 0.2], le: [1, 0.2, 0], rh: [0.3, -0.2, 0.2], re: [1, 0.3, 0],
  chest: [-10, 10, 0], head: [0, -4, 0], hip: [0, -0.3, 0], sh: [0.04, 0.02],
});
export const APE_R = mirrorPose(APE_L);
export const SCAR = P(S.open, {         // "scar": a hand drawn across the chest
  rh: [-0.34, -0.02, 0.18], re: [0.6, -0.6, 0.6], rp: [-1, 0.2, 0], lh: [0.3, -0.36, 0.0], le: [1, 0, -0.5],
  chest: [8, -6, 0], head: [16, 14, 0], hip: [0, -0.06, 0],
});
export const SERMON = P(S.open, {       // "sermon": the hand raised, testifying
  rh: [0.18, 0.54, 0.1], re: [1, 0, 0.2], rp: [0, 1, 0.1], rpn: [0, 0, 1], lh: [-0.16, -0.12, 0.2], le: [1, -0.4, 0],
  chest: [-6, -8, 0], head: [-4, -16, 0], hip: [0, -0.02, 0],
});
export const ELL = P(S.wide, {          // "L": the arms make the letter, as the viewer reads it
  rh: [0.06, 0.57, 0.0], re: [1, 0, -0.2], rp: [0, 1, 0],
  lh: [0.57, 0.0, 0.0], le: [0, -1, -0.5], lp: [1, 0, 0], lpn: [0, 0, 1],
  chest: [0, 0, 0], head: [0, 0, 0], hip: [0, -0.14, 0],
});
export const LEARN = P(S.open, {        // "learning": a finger to the temple
  rh: [0.0, 0.3, 0.1], re: [1, 0.2, 0.2], rp: [-0.6, 0.6, -0.2], lh: ONHIP.h, le: ONHIP.e,
  chest: [6, 2, 4], head: [8, 4, 10], hip: [0.04, -0.06, 0],
});
export const SHRUG = P(S.open, {        // "I ain't perfect"
  lh: [0.4, -0.2, 0.2], rh: [0.4, -0.2, 0.2], le: [0.2, -1, -0.4], re: [0.2, -1, -0.4],
  lp: [1, 0.2, 0.4], rp: [1, 0.2, 0.4], lpn: [0, 1, 0], rpn: [0, 1, 0], sh: [0.05, 0.05],
  chest: [0, -4, 0], head: [0, 2, 12], hip: [0, -0.04, 0],
});
export const PIN = P(S.open, {          // "pin it": pressing a pin into the wall
  rh: [-0.12, 0.2, 0.56], re: [0.8, -0.6, 0], rp: [0, 0.2, 1], lh: HANG,
  chest: [10, 6, 0], head: [-6, -6, 0], hip: [0, -0.04, 0.04],
});
export const STILL = P(S.open, { lh: [0.12, -0.52, 0.04], rh: [0.12, -0.52, 0.04], hip: [0, -0.03, 0], head: [0, 10, 0], chest: [0, 4, 0] });
export const PIVOT = P({                // a tight pivot shape
  lf: [0.08, 0, 0, 6, 26], rf: [0.2, -0.14, 0.02, 20, 30], hip: [0, -0.12, 0],
  lh: [-0.1, -0.08, 0.22], rh: [0.3, -0.3, -0.1], le: [1, -0.4, 0], re: [1, 0, -0.5],
  chest: [-16, 6, 0], head: [-20, 4, 0],
});
export const PIVOT2 = mirrorPose(PIVOT);

// ---------- verse opening vocabulary (light, flowing) ----------
export const STEP_L = P({
  lf: [0.4, 0.02, 0, 18, 0], rf: [0.1, 0, 0, 8, 24], hip: [0.2, -0.1, 0], hipRot: [0, 0, 5],
  lh: [0.5, 0.1, 0.1], le: [0.2, -1, -0.2], lp: [1, 0.3, 0.2], rh: [-0.12, -0.2, 0.26], re: [1, -0.5, 0],
  chest: [10, 2, 8], head: [20, -2, 4],
});
export const TOUCH_L = P({
  lf: [0.4, 0.02, 0, 18, 0], rf: [-0.16, 0.04, 0, 8, 30], hip: [0.3, -0.06, 0], hipRot: [0, 0, 3],
  lh: [0.3, -0.34, 0.1], rh: [0.3, -0.3, 0.14], le: [1, 0, -0.4], re: [1, 0, -0.4],
  chest: [-6, -2, -4], head: [-10, 0, -4],
});
export const STEP_R = mirrorPose(STEP_L);
export const TOUCH_R = mirrorPose(TOUCH_L);
export const PRESENT = P(S.open, {      // "x xxxx xxxx xx xxxx": showing the room
  lh: [0.54, 0.16, 0.12], rh: [0.54, 0.16, 0.12], le: [0.2, -1, -0.3], re: [0.2, -1, -0.3], lp: [1, 0.3, 0.2], rp: [1, 0.3, 0.2],
  lpn: [0, 1, 0], rpn: [0, 1, 0], chest: [0, -10, 0], head: [0, -14, 0], hip: [0, -0.02, 0],
});
const tally = (x, up) => P(S.open, {    // counting strokes drawn in the air
  rh: [x, up, 0.5], re: [0.6, -0.8, 0], rp: [0, 0.6, 1], lh: ONHIP.h, le: ONHIP.e,
  chest: [10, 4, 0], head: [-8, up > 0 ? -6 : 6, 0], hip: [0.02, -0.06, 0.02],
});
export const BOOK_SHUT = P(S.open, {    // "xxx xxxxxxx X xxxx": a book opens
  lh: [-0.19, -0.1, 0.34], rh: [-0.19, -0.1, 0.34], le: [0.6, -1, 0], re: [0.6, -1, 0], lp: [0, 0.3, 1], rp: [0, 0.3, 1],
  chest: [0, 8, 0], head: [0, 14, 0], hip: [0, -0.08, 0],
});
export const BOOK_OPEN = P(S.open, {
  lh: [0.1, -0.12, 0.38], rh: [0.1, -0.12, 0.38], le: [0.5, -1, 0], re: [0.5, -1, 0], lp: [0.5, 0.3, 1], rp: [0.5, 0.3, 1],
  lpn: [0, 1, 0], rpn: [0, 1, 0], chest: [0, 6, 0], head: [0, 12, 0], hip: [0, -0.08, 0],
});
export const WAG = (x) => P(S.open, {   // "Mama said": the warning finger
  rh: [0.08 + x, 0.3, 0.3], re: [0.6, -1, 0.2], rp: [x * 2, 1, 0], lh: ONHIP.h, le: ONHIP.e,
  chest: [4, -2, -3], head: [-4 + x * 60, 2, -6], hip: [0.04, -0.04, 0],
});
export const STOPHAND = P(S.open, {     // "don't"
  rh: [0.02, 0.1, 0.56], re: [0.6, -0.8, 0], rp: [0, 1, 0.1], rpn: [0, 0, 1], lh: ONHIP.h, le: ONHIP.e,
  chest: [10, 2, 0], head: [-8, 0, 0], hip: [0, -0.06, 0.02],
});
export const SOUL = P(S.open, {         // "soul": a hand over the heart
  rh: [-0.3, -0.06, 0.16], re: [0.7, -0.7, 0.5], rp: [-1, 0.3, 0], lh: [0.14, -0.5, 0.0],
  chest: [0, -4, 0], head: [10, 12, 0], hip: [0, -0.03, 0],
});
export const CLAP = P(S.open, {         // "applause"
  lh: [-0.2, 0.1, 0.36], rh: [-0.2, 0.1, 0.36], le: [0.8, -0.7, 0], re: [0.8, -0.7, 0], lp: [0, 1, 0.4], rp: [0, 1, 0.4],
  chest: [0, 2, 0], head: [0, -2, 0], hip: [0, -0.1, 0],
});
export const CLAP_OPEN = P(S.open, {
  lh: [0.16, 0.08, 0.36], rh: [0.16, 0.08, 0.36], le: [0.8, -0.7, 0], re: [0.8, -0.7, 0], lp: [0, 1, 0.4], rp: [0, 1, 0.4],
  chest: [0, -2, 0], head: [0, -4, 0], hip: [0, -0.04, 0],
});
export const HUSH = P(S.narrow, {       // "silence": a finger to the lips
  rh: [-0.17, 0.1, 0.24], re: [0.6, -1, 0.3], rp: [-0.1, 1, 0], lh: HANG,
  chest: [0, 2, 0], head: [0, 2, 0], hip: [0, -0.02, 0],
});
export const LISTEN = P(S.narrow, {     // alone, looking up into the dark
  lh: [0.14, -0.52, 0.02], rh: [0.14, -0.52, 0.02], chest: [0, -6, 0], head: [0, -20, 6], hip: [0, 0, 0],
});
export const CROUCH = P(S.wide, {       // gathering before the drop
  lh: [0.2, -0.36, 0.2], rh: [0.2, -0.36, 0.2], chest: [0, 26, 0], head: [0, 4, 0], hip: [0, -0.42, 0],
});

// ---------- the opening: standing at the mirror (the hero faces the mirror; root yaw is set by the scene) ----------
export const M_STAND = P({ lf: [0.13, 0, 0, 8, 0], rf: [0.13, 0, 0, 8, 0], lh: [0.11, -0.54, 0.03], rh: [0.11, -0.54, 0.03], head: [0, 14, 0], chest: [0, 4, 0] });
export const M_LOOK = P(M_STAND, { head: [0, -2, 0], chest: [0, -1, 0] });
export const M_ASK = P(M_STAND, {       // "tell me"
  rh: [0.14, -0.2, 0.42], re: [0.4, -1, -0.2], rp: [0.2, 0.2, 1], rpn: [0, 1, 0], head: [0, -4, 4], chest: [4, 4, 0], hip: [0, -0.02, 0.03],
});
export const M_RISE = P(M_STAND, {      // "rise"
  rh: [0.2, 0.5, 0.2], re: [1, -0.2, 0], rp: [0, 1, 0.2], head: [-6, -14, 0], chest: [4, -4, 0],
});
export const M_FALL = P(M_STAND, {      // "fall"
  rh: [0.16, -0.5, 0.12], head: [-4, 14, 0], chest: [2, 6, 0], hip: [0, -0.05, 0],
});
export const M_FLAWS = P(M_STAND, {     // "my flaws": looking at the cracked forearms
  lh: [0.04, -0.16, 0.34], rh: [0.04, -0.2, 0.34], le: [0.6, -1, 0], re: [0.6, -1, 0], lp: [0, 0.5, 1], rp: [0, 0.5, 1], lpn: [0, 1, 0], rpn: [0, 1, 0],
  head: [8, 26, 0], chest: [0, 10, 0], hip: [0, -0.04, 0],
});
export const M_TALL = P(M_STAND, {      // "xxxxxxxx xxx xxxx xxxx"
  lf: [0.16, 0, 0, 12, 0], rf: [0.16, 0, 0, 12, 0], lh: [0.2, -0.5, 0.0], rh: [0.2, -0.5, 0.0], le: [1, 0, -0.5], re: [1, 0, -0.5],
  head: [0, -12, 0], chest: [0, -9, 0], hip: [0, 0.01, 0.02], sh: [0.01, 0.01],
});
export const M_POINT = P({              // "don't you lie"
  lf: [0.2, -0.14, 0, 24, 0], rf: [0.13, 0.22, 0, 0, 0], hip: [0, -0.08, 0.05],
  rh: [-0.1, 0.24, 0.54], re: [0.6, -0.8, 0], rp: [-0.05, 0.4, 1], lh: [0.14, -0.5, -0.06],
  chest: [14, 2, 0], head: [-12, -14, 0],
});
export const M_LEAN = P({               // "X xxx xxx xx xx xx xxxx": close to the glass
  lf: [0.2, -0.1, 0, 24, 0], rf: [0.13, 0.3, 0, 0, 0], hip: [0, -0.1, 0.16],
  rh: [0.0, 0.12, 0.5], re: [0.6, -0.8, 0], rp: [-0.1, 1, 0.2], rpn: [0, 0, 1], lh: [0.14, -0.5, -0.04],
  chest: [8, 14, 0], head: [-6, -8, 0],
});
// the reflection, when it stops copying
export const T_TILT = P(M_STAND, { head: [0, -2, 16], chest: [0, -2, 4], lh: [0.11, -0.54, 0.03], rh: [0.11, -0.54, 0.03] });
export const T_ARMS = P(M_STAND, {      // arms folded, unimpressed
  rh: [-0.3, -0.1, 0.2], lh: [-0.3, -0.14, 0.24], le: [0.6, -1, 0.2], re: [0.6, -1, 0.2], lp: [-1, 0.2, 0], rp: [-1, 0.2, 0],
  head: [0, -4, -10], chest: [0, -6, 0], hip: [0.03, 0, 0], lf: [0.18, 0, 0, 14, 0], rf: [0.14, 0, 0, 10, 0],
});
export const T_LEAN = P(M_LEAN, { rh: [0.0, 0.12, 0.5], head: [-6, -2, -8] });

// ---------- the hero's track ----------
function addHook(T, b, { ending = false } = {}) {
  // bar b: "Xxxxxx, xxxxxx xx xxx xxxx / xxxx xx xxx xxx' xxxx xxx xxxx"
  T.add(barT(b, 0.0), FRAME_A, { d: 0.2 });
  T.add(barT(b, 0.4), FRAME_B, { d: 0.17 });
  T.add(barT(b, 0.8), WALLP, { d: 0.17 });
  T.add(barT(b, 1.4), TELL, { d: 0.2 });
  T.add(barT(b, 2.0), WHO, { d: 0.2 });
  T.add(barT(b, 2.4), DIP, { d: 0.18 });
  T.add(barT(b, 2.76), RISE, { d: 0.28, e: "smooth" });
  T.add(barT(b, 3.2), FALL, { d: 0.3 });
  // bar b+1: "X'xx xxxx xxxxxxx xxxx xx xxxxx / xxxxx X'x xxxxxxxx xxx xxxx xxxx"
  T.add(barT(b + 1, 0.4), RUN_R, { d: 0.24 });
  T.add(barT(b + 1, 0.8), RUN_L, { d: 0.22, arc: 0.0 });
  T.add(barT(b + 1, 1.4), BRUSH, { d: 0.22 });
  T.add(barT(b + 1, 1.7), BRUSH2, { d: 0.14 });
  T.add(barT(b + 1, 2.0), ATTN, { d: 0.18 });
  T.add(barT(b + 1, 2.4), ATTN_DIP, { d: 0.16 });
  T.add(barT(b + 1, 3.0), TALL, { d: 0.42, e: "easeOut" });
  // bar b+2: "Xxxxxx, xxxxxx, xxx'x xxx xxx / X xxx xxx xx xx xx xxxx"
  T.add(barT(b + 2, 0.14), FRAME_A, { d: 0.18 });
  T.add(barT(b + 2, 0.5), FRAME_B, { d: 0.17 });
  T.add(barT(b + 2, 0.86), POINT, { d: 0.2 });
  T.add(barT(b + 2, 1.4), CROSS, { d: 0.18 });
  T.add(barT(b + 2, 2.0), SELF, { d: 0.18 });
  T.add(barT(b + 2, 2.4), SEE_R, { d: 0.18 });
  T.add(barT(b + 2, 2.8), WATCH, { d: 0.2 });
  T.add(barT(b + 3, 0.0), EYES, { d: 0.22 });
  if (ending) {
    // last bar of the passage: the dance stops and one palm goes to the glass
    T.add(barT(b + 3, 0.4), ROCK_DOWN, { d: 0.2 });
    T.add(barT(b + 3, 0.8), LOCK, { d: 0.18 });
    T.add(barT(b + 3, 1.6), TOUCH, { d: 0.5, e: "smooth", rb: 0 });
    return;
  }
  // bar b+3: the break
  T.add(barT(b + 3, 0.4), ROCK_DOWN, { d: 0.2 });
  T.add(barT(b + 3, 0.8), LOCK, { d: 0.18 });
  T.add(barT(b + 3, 1.4), SWAG_L, { d: 0.22 });
  T.add(barT(b + 3, 1.8), SWAG_R, { d: 0.22 });
  T.add(barT(b + 3, 2.0), STOMP, { d: 0.16 });
  T.add(barT(b + 3, 2.4), SPIN_PREP, { d: 0.2 });
  T.spin(barT(b + 3, 2.5), barT(b + 3, 3.14), 360);
  T.add(barT(b + 3, 2.85), SPIN_MID, { d: 0.3, e: "smooth", rb: 0 });
}

export function buildHeroTrack() {
  const T = new Track();
  // bars 0-3: at the mirror (acting, set in show.js by the scene) - placeholders so the track is continuous
  T.add(0, M_STAND);
  T.add(1.1, M_LOOK, { d: 0.9, e: "smooth", rb: 0 });
  T.add(1.95, M_ASK, { d: 0.4, e: "smooth", rb: 0.02 });
  T.add(2.75, M_RISE, { d: 0.32, e: "easeOut", rb: 0.02 });
  T.add(3.25, M_FALL, { d: 0.3, rb: 0.02 });
  T.add(4.5, M_FLAWS, { d: 0.6, e: "smooth", rb: 0 });
  T.add(5.75, M_TALL, { d: 0.5, e: "easeOut", rb: 0.02 });
  T.add(7.4, M_POINT, { d: 0.26, rb: 0.04 });
  T.add(9.3, M_LEAN, { d: 0.8, e: "smooth", rb: 0 });
  T.add(11.2, P(M_LEAN, { head: [-6, -14, 0], hip: [0, -0.06, 0.1], chest: [8, 6, 0] }), { d: 0.12, rb: 0.08 });   // first crack: flinch
  T.add(12.0, P(M_STAND, { hip: [0, -0.08, -0.12], chest: [0, -8, 0], head: [0, -6, 0], lh: [0.3, -0.3, 0.2], rh: [0.3, -0.2, 0.3] }), { d: 0.14, rb: 0.08 }); // second: thrown back

  // bars 4-7: verse opening, a light groove with the shadow
  let b = 4;
  T.add(barT(b, 0.0), STEP_L, { d: 0.34, e: "smooth", arc: 0.05, rb: 0.03 });
  T.add(barT(b, 0.8), TOUCH_L, { d: 0.3, e: "smooth", arc: 0.04, rb: 0.03 });
  T.add(barT(b, 1.6), STEP_R, { d: 0.34, e: "smooth", arc: 0.05, rb: 0.03 });
  T.add(barT(b, 2.25), PRESENT, { d: 0.4, e: "easeOut", arc: 0.04, rb: 0.03 });
  b = 5;   // "Xxxxx xxxxx xx xx xxxxxxx": four strokes and the slash, on the hi-hats
  T.add(barT(b, -0.3), tally(-0.3, 0.26), { d: 0.3, e: "smooth" });
  T.add(barT(b, 0.0), tally(-0.3, -0.1), { d: 0.14 });
  T.add(barT(b, 0.2), tally(-0.16, 0.26), { d: 0.12 });
  T.add(barT(b, 0.4), tally(-0.16, -0.1), { d: 0.14 });
  T.add(barT(b, 0.6), tally(-0.02, 0.26), { d: 0.12 });
  T.add(barT(b, 0.8), tally(-0.02, -0.1), { d: 0.14 });
  T.add(barT(b, 1.0), tally(0.12, 0.26), { d: 0.12 });
  T.add(barT(b, 1.2), tally(0.12, -0.1), { d: 0.14 });
  T.add(barT(b, 1.4), tally(-0.4, 0.2), { d: 0.14 });
  T.add(barT(b, 1.6), tally(0.24, -0.06), { d: 0.16 });
  T.add(barT(b, 2.0), BOOK_SHUT, { d: 0.26, e: "smooth" });
  T.add(barT(b, 2.4), BOOK_OPEN, { d: 0.22, e: "easeOut" });
  b = 6;   // "Xxxx xxxx, xxx, xxx'x xxxx xxxx xxxx xxx xxxxxxxx"
  T.add(barT(b, -0.5), WAG(0.0), { d: 0.3, e: "smooth" });
  T.add(barT(b, -0.2), WAG(0.1), { d: 0.16 });
  T.add(barT(b, 0.0), WAG(-0.08), { d: 0.16 });
  T.add(barT(b, 0.2), WAG(0.1), { d: 0.16 });
  T.add(barT(b, 0.4), WAG(-0.08), { d: 0.16 });
  T.add(barT(b, 0.8), STOPHAND, { d: 0.2 });
  T.add(barT(b, 1.4), SOUL, { d: 0.3, e: "smooth" });
  T.add(barT(b, 2.0), CLAP, { d: 0.16 });
  T.add(barT(b, 2.2), CLAP_OPEN, { d: 0.14 });
  T.add(barT(b, 2.4), CLAP, { d: 0.14 });
  T.add(barT(b, 2.6), CLAP_OPEN, { d: 0.14 });
  T.add(barT(b, 2.8), CLAP, { d: 0.14 });
  b = 7;   // "Xxx xxx xxxxxxx xxxxxx xxx xxxx x xxxxxxx xxxx"
  T.add(barT(b, 0.0), HUSH, { d: 0.36, e: "smooth", rb: 0.02 });
  T.add(barT(b, 2.0), LISTEN, { d: 1.1, e: "smooth", rb: 0 });
  T.add(barT(b, 2.9), CROUCH, { d: 0.36, e: "smooth", rb: 0 });

  // bars 8-15: verse, the full beat
  b = 8;   // "X xxxx xxxxx xxxx xxxxx xxx x xxx xx x xxxx"
  T.add(barT(b, 0.0), POWER, { d: 0.16, rb: 0.08 });
  T.add(barT(b, 0.4), STAGGER, { d: 0.24 });
  T.add(barT(b, 0.8), DOWNED, { d: 0.24 });
  T.add(barT(b, 1.4), PUNCH_R, { d: 0.2, rb: 0.08 });
  T.add(barT(b, 2.0), PUNCH_L, { d: 0.2, rb: 0.08 });
  T.add(barT(b, 2.4), RECOIL, { d: 0.18 });
  T.add(barT(b, 2.8), CROWN, { d: 0.22 });
  b = 9;   // "Xxxx xxxxxx xxxxx xxxxxx xxx x xxx-xxxxxx xxxx"
  T.add(barT(b, 0.0), UNCROWN, { d: 0.2 });
  T.add(barT(b, 0.5), OFFER, { d: 0.3, e: "easeOut" });
  T.add(barT(b, 1.4), COUNT_A, { d: 0.22 });
  T.add(barT(b, 1.6), COUNT_B, { d: 0.14 });
  T.add(barT(b, 1.8), COUNT_A, { d: 0.14 });
  T.add(barT(b, 2.0), COUNT_B, { d: 0.14 });
  T.add(barT(b, 2.4), DEAL, { d: 0.22 });
  T.add(barT(b, 2.9), NOBLAME, { d: 0.3, e: "smooth" });
  b = 10;  // "X xxx'x xxxxx xxxx, X xxxx xxxx xxx xxxx"
  T.add(barT(b, 0.0), NOBLAME2, { d: 0.2 });
  T.add(barT(b, 0.4), NOBLAME, { d: 0.2 });
  T.add(barT(b, 0.8), NOBLAME2, { d: 0.2 });
  T.add(barT(b, 1.4), PRAY, { d: 0.34, arc: 0.03 });
  T.add(barT(b, 2.0), PRAY_UP, { d: 0.3, e: "easeOut" });
  T.add(barT(b, 2.8), RELEASE, { d: 0.3, arc: 0.03 });
  b = 11;  // "Xx xxx xxx xxxxxxx xxxx xxx xxxx xxx xx xxxxx"
  T.add(barT(b, -0.2), ONE, { d: 0.26 });
  T.add(barT(b, 0.34), SLIP, { d: 0.22, arc: 0 });
  T.add(barT(b, 0.8), CAGE, { d: 0.22 });
  T.add(barT(b, 1.4), TUT_1, { d: 0.16 });
  T.add(barT(b, 1.8), TUT_2, { d: 0.16 });
  T.add(barT(b, 2.0), MUMMY, { d: 0.16 });
  T.add(barT(b, 2.6), BURST, { d: 0.2, rb: 0.08 });
  b = 12;  // "X'x xxxxxx xxxx x xxxxx, xxx xxx xxxxxxx xxxxx xxxx"
  T.add(barT(b, 0.0), CAMERA, { d: 0.22 });
  T.add(barT(b, 0.2), CAMERA2, { d: 0.14 });
  T.add(barT(b, 0.4), CAMERA, { d: 0.14 });
  T.add(barT(b, 0.8), STAR, { d: 0.24 });
  T.add(barT(b, 1.4), ROLL_A, { d: 0.2 });
  T.add(barT(b, 1.6), ROLL_B, { d: 0.14, rb: 0 });
  T.add(barT(b, 1.8), ROLL_A, { d: 0.14, rb: 0 });
  T.add(barT(b, 2.0), ROLL_B, { d: 0.14, rb: 0 });
  T.add(barT(b, 2.2), ROLL_A, { d: 0.14, rb: 0 });
  T.add(barT(b, 2.4), CUT, { d: 0.16, rb: 0.08 });
  T.add(barT(b, 2.9), SQUEEZE, { d: 0.26 });
  b = 13;  // "Xxxx xxx' xxxx xxx xxx xxx xxxxx xx xxx xxxx xxxx xxxxxxx"
  T.add(barT(b, 0.0), P(SQUEEZE, { hip: [0.0, -0.2, 0] }), { d: 0.12 });
  T.add(barT(b, 0.4), P(SQUEEZE, { hip: [0.0, -0.3, 0], head: [0, 14, 0], sh: [0.07, 0.07] }), { d: 0.16 });
  T.add(barT(b, 0.8), PUSH, { d: 0.2, rb: 0.08 });
  T.add(barT(b, 1.4), WOBBLE_A, { d: 0.22, arc: 0 });
  T.add(barT(b, 2.0), WOBBLE_B, { d: 0.26, arc: 0 });
  T.add(barT(b, 2.4), P(WOBBLE_A, { chest: [0, -6, -14] }), { d: 0.2, arc: 0 });
  T.add(barT(b, 2.8), STOMP, { d: 0.2, rb: 0.08 });
  b = 14;  // "Xxxx xxxxx, xxxx xxxx xx xxxx, xxx xxx xxxx xxxx xxxxxx xxxx xx xxx"
  T.add(barT(b, -0.1), SPEAK, { d: 0.26 });
  T.add(barT(b, 0.7), BLOCK, { d: 0.22, rb: 0.07 });
  T.add(barT(b, 1.4), HEART, { d: 0.22 });
  T.add(barT(b, 1.74), TOSS, { d: 0.18 });
  T.add(barT(b, 2.0), EARS, { d: 0.18 });
  T.add(barT(b, 2.4), APE_L, { d: 0.18 });
  T.add(barT(b, 2.6), APE_R, { d: 0.16 });
  T.add(barT(b, 2.8), APE_L, { d: 0.16 });
  b = 15;  // "Xxxxx xxxx xxx x xxxxxx xx xx, xxxxx X xxx x xxxxxxxx xx xx / I ain't perfect"
  T.add(barT(b, -0.5), SCAR, { d: 0.22 });
  T.add(barT(b, 0.0), SERMON, { d: 0.24 });
  T.add(barT(b, 0.4), P(SERMON, { rh: [0.3, 0.5, 0.2], chest: [-12, -8, 0] }), { d: 0.18 });
  T.add(barT(b, 1.0), ELL, { d: 0.24, rb: 0.07 });
  T.add(barT(b, 1.5), LEARN, { d: 0.2 });
  T.add(barT(b, 2.0), SELF, { d: 0.2 });
  T.add(barT(b, 2.68), SHRUG, { d: 0.26 });
  // bar 16: the break - "X xxxx xxx xx xxx X xxxxx xx / xx xxx xxxx xxxxxx, xxxx X'x xxxxx xxxxx"
  b = 16;
  T.add(barT(b, 0.24), PIN, { d: 0.34, e: "easeOut", rb: 0.03 });
  T.add(barT(b, 1.2), STILL, { d: 0.5, e: "smooth", rb: 0 });
  T.spin(barT(b, 1.44), barT(b, 1.6), 90);
  T.add(barT(b, 1.6), PIVOT, { d: 0.16, rb: 0.08 });
  T.spin(barT(b, 2.24), barT(b, 2.4), 90);
  T.add(barT(b, 2.4), PIVOT2, { d: 0.16, rb: 0.08 });
  T.spin(barT(b, 2.96), barT(b, 3.2), 180);
  // bars 17-24: the hook, twice
  addHook(T, 17);
  addHook(T, 21, { ending: true });
  return T.done();
}
