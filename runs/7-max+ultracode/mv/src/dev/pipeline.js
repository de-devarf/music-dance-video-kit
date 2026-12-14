// Pipeline test sheet: mirror floor with twin, foil, bloom, depth of field, motion blur, layer view fitting.
import * as THREE from "three";
import { Layer, Card, Swarm, PAL, canvasTexture, makeCanvas, solidMaterial, solidMesh, CARD_W, CARD_H } from "../core/paper.js";
import { at, kick, snare, gap, BAR } from "../core/time.js";
import { ease, span, hash, TAU } from "../core/util.js";

function face(label, color) {
  const c = makeCanvas(512, 716), g = c.getContext("2d");
  g.fillStyle = PAL.ivory; g.fillRect(0, 0, 512, 716);
  g.strokeStyle = PAL.gold; g.lineWidth = 10; g.strokeRect(34, 34, 444, 648);
  g.strokeStyle = PAL.ink; g.lineWidth = 3; g.strokeRect(50, 50, 412, 616);
  g.fillStyle = color; g.font = '900 150px "LatoBlk"'; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(label, 256, 250);
  g.fillStyle = PAL.gold; g.beginPath(); g.ellipse(256, 480, 120, 60, 0, 0, TAU); g.fill();
  g.fillStyle = PAL.ink; g.beginPath(); g.arc(256, 480, 34, 0, TAU); g.fill();
  return canvasTexture(c);
}
function back() {
  const c = makeCanvas(512, 716), g = c.getContext("2d");
  g.fillStyle = PAL.ink; g.fillRect(0, 0, 512, 716);
  g.strokeStyle = PAL.gold; g.lineWidth = 4;
  for (let i = -16; i < 32; i++) { g.beginPath(); g.moveTo(i * 40, 0); g.lineTo(i * 40 + 716, 716); g.moveTo(i * 40, 716); g.lineTo(i * 40 + 716, 0); g.stroke(); }
  g.lineWidth = 14; g.strokeRect(30, 30, 452, 656);
  return canvasTexture(c);
}

export async function init(stage) {
  const root = new THREE.Group(); stage.world.add(root);
  const bk = back(), fK = face("K", PAL.ink), fQ = face("Q", PAL.red), fJ = face("J", PAL.blue);
  const cards = [];
  for (let i = 0; i < 7; i++) { const c = new Card(stage, { face: [fK, fQ, fJ][i % 3], back: bk }); root.add(c.group); cards.push(c); }
  // a "puppet" layer: a big drawing with fine detail, to test view fitting
  const pup = new Layer(stage, { w: 3, h: 4, pxW: 1536, pxH: 2048, backMode: 2, mapBack: bk, lit: 0.5 });
  const pupTwin = new Layer(stage, { w: 3, h: 4, pxW: 1536, pxH: 2048, backMode: 2, mapBack: bk, lit: 0.5 });
  pup.show("warm"); pupTwin.show("twin");
  const holder = new THREE.Group(); holder.add(pup.group, pupTwin.group); root.add(holder);
  const drawFig = (g, twinFig, t) => {
    g.lineJoin = "round";
    g.fillStyle = PAL.red; g.beginPath(); g.roundRect(-0.45, -0.2, 0.9, 1.2, 0.2); g.fill();
    g.fillStyle = PAL.ink; g.beginPath(); g.roundRect(-0.45, -1.9, 0.38, 1.75, 0.15); g.roundRect(0.07, -1.9, 0.38, 1.75, 0.15); g.fill();
    g.fillStyle = PAL.ivory; g.beginPath(); g.arc(0, 1.4, 0.36, 0, TAU); g.fill();
    g.strokeStyle = PAL.gold; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.45, 0.6); g.lineTo(0.45, 0.2); g.stroke();
    const a = Math.sin(t * 3) * 1.2;
    g.strokeStyle = PAL.red; g.lineWidth = 0.22; g.lineCap = "round";
    g.beginPath(); g.moveTo(0.45, 0.85); g.lineTo(0.45 + Math.cos(a) * 0.9, 0.85 + Math.sin(a) * 0.9); g.stroke();
    g.beginPath(); g.moveTo(-0.45, 0.85); g.lineTo(-0.45 - Math.cos(a) * 0.9, 0.85 + Math.sin(a) * 0.9); g.stroke();
    g.fillStyle = PAL.ink; g.beginPath(); g.arc(0.12, 1.45, 0.05, 0, TAU); g.fill();
    if (twinFig) { g.strokeStyle = PAL.ink; g.lineWidth = 0.02; g.beginPath(); g.moveTo(-0.3, 1.0); g.lineTo(0.0, 0.5); g.lineTo(-0.15, 0.1); g.lineTo(0.2, -0.5); g.stroke(); }
  };
  // gold deco lines on a back wall
  const wall = new Layer(stage, { w: 16, h: 9, pxW: 2048, pxH: 1152, mode: "alpha", lit: 0 });
  wall.group.position.set(0, 4.5, -5);
  wall.draw((g) => { g.strokeStyle = PAL.gold; g.lineWidth = 0.03; for (let i = -20; i <= 20; i++) { g.beginPath(); g.moveTo(0, -4.5); g.lineTo(i * 0.8, 4.5); g.stroke(); } });
  root.add(wall.group);
  const swarm = new Swarm(stage, { count: 300, atlas: fK, back: bk });
  root.add(swarm.mesh);
  const bar = solidMesh(new THREE.BoxGeometry(0.05, 3, 0.05), solidMaterial(stage, { color: PAL.gold, gain: 3 }));
  bar.position.set(-4.5, 1.5, 0); root.add(bar);

  return (t) => {
    stage.reset();
    stage.mirror.enabled = true;
    stage.twin = gap(t);
    const k = kick(t), dolly = Math.sin(t * 0.4) * 0.5;
    stage.cam.pos = [Math.sin(t * 0.3) * 1.5, 1.6 + k * 0.03, 9 - dolly - k * 0.25]; stage.cam.look = [0, 1.5, 0];
    stage.cam.fov = 35; stage.cam.aperture = 0.06; stage.cam.focus = 9;
    stage.post.bloom = 0.6 + k * 0.5;
    cards.forEach((c, i) => {
      const x = (i - 3) * 1.25, ph = t * 1.5 + i * 0.6;
      c.group.position.set(x, 0.7 + 0.25 + Math.abs(Math.sin(ph)) * 0.5, -1.5 + (i % 2) * 0.5);
      c.group.rotation.set(0, ph * 1.3, Math.sin(ph) * 0.2);
    });
    holder.position.set(0, 2.0, 1.2);
    holder.rotation.y = ease.inOutCubic(span((t % 4), 3.0, 3.6)) * Math.PI * 2;
    pup.fitToCamera(stage.twin > 0.5); pupTwin.fitToCamera(!(stage.twin > 0.5));
    pup.draw((g) => drawFig(g, false, t)); pupTwin.draw((g) => drawFig(g, true, t - 0.2));
    for (let i = 0; i < swarm.count; i++) {
      const a = hash(i, 1) * TAU + t * 0.2, r = 6 + hash(i, 2) * 8, y = (hash(i, 3) * 9 + t * (0.3 + hash(i, 4))) % 9;
      swarm.set(i, { pos: [Math.cos(a) * r, y, Math.sin(a) * r - 6], rot: [t * (1 + hash(i, 5)), a + t, i], scale: 0.4 });
    }
    swarm.commit();
  };
}
