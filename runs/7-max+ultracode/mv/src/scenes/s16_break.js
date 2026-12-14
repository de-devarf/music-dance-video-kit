// Bar 16 (51.2-54.4)  THE BREAK  "X xxxx xxx xx xxx X xxxxx xx / Xx xxx xxxx xxxxxx, xxxx X'x xxxxx xxxxx"
//
// Drums and bass are gone: the longest hole of the song, so the cold world is SUSTAINED. The upright figure is the
// cracked, gilded twin, the warm Jack is the reflection under the floor, the room is dark and bare, and the four
// gold strings are the only bright lines.
//   51.37  "pin"   a brass pin stabs into the mirror floor between his feet, dead centre (its point is the pivot)
//   51.7-52.8      he drags his strings down, they yank him back, he looks up along them and pulls with all his weight
//   52.8   KICK    the two wrist strings SNAP: the warm world slams back for the length of the 808, camera a step
//                  closer. His fists fly down, he reels, and goes for the pin; the last two strings hold him short
//   53.6   KICK    the last two strings snap: his palm drives the pin home, so that its head and its reflection
//                  become ONE brass disc on the mirror line. Warm again, camera on the floor, the disc dead centre
//   53.97-54.4     cold. THE PIVOT: the whole frame turns about the pin; the warm world swings up toward the top.
//                  The cut to S17 (54.4) is the landing.
import * as THREE from "three";
import { ease, span, lerp, clamp, fbm1, decay, ring, TAU, PI } from "../core/util.js";
import { Layer, PAL, solidMaterial, solidMesh, ONLY_UPRIGHT, ONLY_REFLECTION } from "../core/paper.js";
import { featherLag } from "../core/choreo.js";
import { twinLag, cracks, gild, stringOn, STRING_CUT, selfSeams } from "../core/story.js";
import { EPS, T0, T1, T_PIN, K1, K2, K2E, PIV0, PIV1, PIN_Z, PIN_TALL, HEAD_OUT, isWarm, makeDance, poseAt, anchor,
  Ropes, NAMES, tautPoints, whipPoints, humAt, makePinHead } from "./s16_break_parts.js";

// the pin's flight: thrown in from off screen right, 0.1 s before it sticks
const FLY = 0.1, FROM = new THREE.Vector3(5.67, 3.1, 3.32), DIR = FROM.clone().normalize();
const UP = new THREE.Vector3(0, 1, 0), ZAX = new THREE.Vector3(0, 0, 1);

export default {
  id: "s16_break", t0: T0, t1: T1,

  init(stage, kit) {
    const root = (this.root = new THREE.Group());
    this.dance = makeDance();

    // strings: one set for the upright figure, one for the figure in the mirror (they are different figures)
    this.ropesUp = new Ropes(stage, 4, { layer: ONLY_UPRIGHT });
    this.ropesDn = new Ropes(stage, 4, { layer: ONLY_REFLECTION });
    root.add(this.ropesUp.group, this.ropesDn.group);
    // where the loose ends start: at each cut the warm world is back, so the upright figure is the Jack himself
    this.cut = STRING_CUT.map((tc, i) => ({
      up: anchor(poseAt(this.dance, tc), NAMES[i]),
      dn: anchor(poseAt(this.dance, tc - twinLag(tc)), NAMES[i]),
    }));

    // the brass pin: a needle and a round head. Its point (the group origin) is the pivot of the frame.
    const pin = (this.pin = new THREE.Group()); pin.position.set(0, 0, PIN_Z); root.add(pin);
    this.needleMat = solidMaterial(stage, { color: PAL.gold, gain: 1.6, twinColor: false });
    const needleGeo = new THREE.CylinderGeometry(1, 0.2, 1, 6, 1, false); needleGeo.translate(0, 0.5, 0);   // tapers to the point at the bottom (the origin)
    this.needle = solidMesh(needleGeo, this.needleMat); pin.add(this.needle);
    this.head = makePinHead(stage); this._headKey = "full";
    pin.add(this.head.group);

    // light thrown by the pin: a four-point glint, a soft ember, a streak along the mirror line, two rings
    this.glint = new Layer(stage, { w: 1.6, h: 1.6, pxW: 256, pxH: 256, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.glint.draw((g) => {
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 0.3);
      gr.addColorStop(0, "rgba(255,236,190,0.9)"); gr.addColorStop(0.35, "rgba(255,200,110,0.25)"); gr.addColorStop(1, "rgba(255,200,110,0)");
      g.fillStyle = gr; g.fillRect(-0.8, -0.8, 1.6, 1.6);
      g.fillStyle = "rgba(255,240,205,0.95)";
      for (const [len, wd, a] of [[0.78, 0.022, 0], [0.5, 0.018, PI / 2]]) {
        g.save(); g.rotate(a); g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(0, wd, len, 0); g.quadraticCurveTo(0, -wd, -len, 0); g.fill(); g.restore();
      }
    });
    this.glint.show("upright"); this.glint.group.position.z = 0.02; pin.add(this.glint.group);
    this.ember = new Layer(stage, { w: 4, h: 4, pxW: 256, pxH: 256, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.ember.draw((g) => {
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 2);
      gr.addColorStop(0, "rgba(255,196,110,0.55)"); gr.addColorStop(0.25, "rgba(255,180,90,0.16)"); gr.addColorStop(1, "rgba(255,170,80,0)");
      g.fillStyle = gr; g.fillRect(-2, -2, 4, 4);
    });
    this.ember.show("upright"); this.ember.group.position.set(0, 0, PIN_Z - 0.3); root.add(this.ember.group);
    // the mirror line lights up from the pin outward when the palm lands
    this.streak = new Layer(stage, { w: 12, h: 0.5, pxW: 1024, pxH: 64, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.streak.drawPx((g, W, H) => {
      const gx = g.createLinearGradient(0, 0, W, 0);
      gx.addColorStop(0, "rgba(255,214,150,0)"); gx.addColorStop(0.36, "rgba(255,214,150,0.35)"); gx.addColorStop(0.5, "rgba(255,244,214,1)");
      gx.addColorStop(0.64, "rgba(255,214,150,0.35)"); gx.addColorStop(1, "rgba(255,214,150,0)");
      g.fillStyle = gx; g.fillRect(0, 0, W, H);
      const gy = g.createLinearGradient(0, 0, 0, H);        // soft above and below the line
      gy.addColorStop(0, "rgba(0,0,0,1)"); gy.addColorStop(0.42, "rgba(0,0,0,0.6)"); gy.addColorStop(0.5, "rgba(0,0,0,0)"); gy.addColorStop(0.58, "rgba(0,0,0,0.6)"); gy.addColorStop(1, "rgba(0,0,0,1)");
      g.globalCompositeOperation = "destination-out"; g.fillStyle = gy; g.fillRect(0, 0, W, H);
    });
    this.streak.show("upright"); this.streak.group.position.set(0, 0, PIN_Z + 0.03); root.add(this.streak.group);
    const ringLayer = () => {
      const L = new Layer(stage, { w: 2, h: 2, pxW: 512, pxH: 512, mode: "add", lit: 0, foil: 0, twin: 0 });
      L.draw((g) => { g.strokeStyle = "rgba(255,220,150,1)"; g.lineWidth = 0.022; g.beginPath(); g.arc(0, 0, 0.94, 0, TAU); g.stroke(); });
      L.show("upright");
      return L;
    };
    this.floorRing = ringLayer(); this.floorRing.mesh.rotation.x = -PI / 2; this.floorRing.group.position.set(0, 0.006, PIN_Z); root.add(this.floorRing.group);
    this.faceRing = ringLayer(); this.faceRing.group.position.set(0, 0, PIN_Z + 0.04); root.add(this.faceRing.group);

    // a little burst of ticks where each string lets go (one drawing; a sheet per string and per world)
    this.spark = new Layer(stage, { w: 1, h: 1, pxW: 192, pxH: 192, mode: "add", lit: 0, foil: 0, twin: 0 });
    this.spark.draw((g) => {
      g.strokeStyle = "rgba(255,236,190,1)"; g.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.2, r0 = 0.2 + 0.05 * (i % 2), r1 = 0.46 - 0.1 * (i % 3 === 0 ? 1 : 0);
        g.lineWidth = i % 2 ? 0.016 : 0.026;
        g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
      }
    });
    this.sparks = [];
    for (let i = 0; i < 4; i++) for (const [pos, layer] of [[this.cut[i].up, ONLY_UPRIGHT], [this.cut[i].dn, ONLY_REFLECTION]]) {
      const m = new THREE.Mesh(this.spark.mesh.geometry, this.spark.material);
      m.onBeforeRender = this.spark.mesh.onBeforeRender; m.layers.set(layer);
      m.position.set(pos[0], pos[1] + 0.06, 0.06); m.rotation.z = i * 1.3; root.add(m);
      this.sparks.push({ m, tc: STRING_CUT[i] });
    }
    return root;
  },

  update(t, stage, kit) {
    const warm = isWarm(t), twinUp = !warm;
    const d1 = t - K1, d2 = t - K2, dp = t - T_PIN;
    const shot = t < K1 - EPS ? 1 : t < K2 - EPS ? 2 : 3;
    const turn = ease.inQuad(span(t, PIV0, PIV1));               // 0..1 through the pivot (accelerating)
    const hit = shot === 2 ? decay(d1, 0.06) : shot === 3 ? decay(d2, 0.06) : 0;
    const boom = warm ? (shot === 2 ? decay(d1, 0.16) : decay(d2, 0.16)) : 0;     // the 808 dying away

    // ---- worlds ----
    stage.twin = twinUp ? 1 : 0;
    stage.mirror.enabled = true;
    stage.mirror.gain = shot === 3 ? lerp(0.72, 0.5, turn) : shot === 2 ? 0.45 : 0.4;
    stage.mirror.balance = turn;                                 // the pivot hands the brightness to the world that rises
    stage.uniforms.uFoilGain.value = warm ? 0.95 + 0.3 * boom : 1.15 + 0.35 * turn;

    // ---- camera: high and wide, then eye level, then on the floor with the pin dead centre ----
    const drift = fbm1(t * 0.3, 5) * 0.1, driftY = fbm1(t * 0.27, 9) * 0.05;
    const cam = stage.cam;
    if (shot === 1) {
      const u = span(t, T0, K1);
      cam.pos = [lerp(3.3, 2.3, u) + drift, lerp(3.6, 3.3, u) + driftY, lerp(8.4, 7.5, u)];
      cam.look = [lerp(0.4, 0.25, u), lerp(0.5, 0.6, u), 0];
    } else if (shot === 2) {
      const u = span(t, K1, K2);
      cam.pos = [-0.45 + drift, 1.0 + driftY, lerp(6.3, 6.0, u) + 0.5 * decay(Math.max(0, d1 - 1 / 30), 0.05)];   // the cut lands wide for one crisp frame, then crashes in
      cam.look = [-0.05, 0.5, 0];
    } else {
      cam.pos = [drift * 0.25, 0.06, 5.5 + 0.9 * decay(Math.max(0, d2 - 1 / 30), 0.05) + 0.7 * turn];   // (it backs off as the world swings, so that the rising figure stays in frame)
      cam.look = [0, 0, PIN_Z];
      // the frame creaks the wrong way while the 808 rings, then lets go
      cam.roll = PI * turn - 0.06 * ease.inOutQuad(span(t, K2 + 0.08, K2E)) * (1 - span(t, K2E, K2E + 0.1));
    }
    cam.fov = 34; cam.aperture = 0.03;
    cam.focus = Math.hypot(cam.pos[0], cam.pos[1] - 0.9, cam.pos[2]);

    // ---- post ----
    const post = stage.post;
    post.exposure = warm ? 0.98 + 0.06 * boom : 1.0;
    post.bloom = warm ? 0.5 + 0.3 * boom : 0.6 + 0.3 * turn;
    post.vignette = warm ? 0.3 : 0.42;
    post.tint = warm ? [1, 1, 1] : [0.95, 0.98, 1.05];
    post.zoom = 1 + 0.035 * hit + 0.012 * decay(dp, 0.05);
    const thud = (d, amp) => (d < 0 ? 0 : amp * Math.cos(TAU * 8 * d) * decay(d, 0.07));     // full offset ON the hit, then it rings out
    post.shakeY = -thud(shot === 2 ? d1 : shot === 3 ? d2 : -1, 0.009) - thud(dp, 0.003);
    post.aberration = 0.001 + 0.0012 * hit + 0.002 * turn;

    // ---- room: dark and bare; the gold slams back with each 808 ----
    const room = kit.use(kit.room, this.root);
    room.group.visible = true; room.group.position.set(0, 0, 0); room.group.rotation.set(0, 0, 0); room.group.scale.set(1, 1, 1);
    // (the room is shared: put back whatever another scene may have moved or tinted)
    room.wall.group.position.set(0, 7.5, -7.5); room.wall.group.rotation.set(0, 0, 0); room.wall.group.scale.set(1, 1, 1); room.wall.opacity = 1;
    room.floor.group.position.set(0, 0.002, -7.5);
    room.beam.group.position.set(0, 5, 0.3); room.beam.group.rotation.set(0, 0, 0); room.beam.group.scale.set(1, 1, 1);
    room.dust.points.position.set(0, 0, 0); room.dust.material.uniforms.uGain.value = 1.6;
    for (const L of [room.wall, room.floor, room.beam]) L.material.uniforms.uTint.value.set(1, 1, 1);
    const full = warm || t >= K2 - EPS;                          // (the sunburst stays drawn through the pivot, dim and cold)
    room.set(t, {
      rays: full ? 1 : 0.1, glow: warm ? 0.2 : 0, arch: 1, flutes: shot === 1 ? 0.35 : 1,
      gain: warm ? 0.78 + 0.3 * boom : shot === 3 ? lerp(0.24, 0.7, turn) : 0.2,
      floor: warm ? 0.55 : shot === 2 ? 0.07 : 0.12, beam: warm ? 0.55 + 0.25 * boom : 0.5, dust: warm ? 1 : 0.6,
      words: false, ripple: warm, rippleZ: PIN_Z,          // the ring of each lone kick lives as long as its 808
    });
    // (no deck: it is never put into this root, so it is not drawn)

    // ---- the Jack and his twin ----
    const jack = kit.use(kit.jack, this.root);
    jack.group.visible = true; jack.group.position.set(0, 0, 0); jack.group.rotation.set(0, 0, 0); jack.group.scale.set(1, 1, 1);
    for (const L of [jack.warm, jack.twin]) if (L) { L.opacity = 1; L.gain = 1; L.material.uniforms.uTint.value.set(1, 1, 1); }
    const lag = twinLag(t);
    const pose = poseAt(this.dance, t), tpose = poseAt(this.dance, t - lag);
    const spin = 34 * turn;                                      // the feather trails the turn
    jack.set(pose, {
      twinPose: tpose, featherLag: featherLag(this.dance, t) + spin, twinFeatherLag: featherLag(this.dance, t - lag) + spin,
      cracks: cracks(t), gild: gild(t), selfCracks: selfSeams(t), selfGild: selfSeams(t),
    });

    // ---- strings ----
    const upPose = twinUp ? tpose : pose, dnPose = twinUp ? pose : tpose;
    for (let i = 0; i < 4; i++) {
      if (stringOn(i, t)) {
        this.ropesUp.set(i, tautPoints(i, anchor(upPose, NAMES[i]), t, humAt(i, t, twinUp ? t - lag : t)));
        this.ropesDn.set(i, tautPoints(i, anchor(dnPose, NAMES[i]), t, humAt(i, t, twinUp ? t : t - lag)));
      } else {
        const dt = t - STRING_CUT[i], on = dt < 0.5;
        this.ropesUp.set(i, on ? whipPoints(i, this.cut[i].up, dt) : null, on, 0.012);
        this.ropesDn.set(i, on ? whipPoints(i, this.cut[i].dn, dt) : null, on, 0.012);
      }
    }
    let sg = 0;
    for (const s of this.sparks) {
      const su = (t - s.tc) / 0.1;
      s.m.visible = su >= 0 && su < 1; s.m.scale.setScalar(0.2 + 0.36 * ease.outCubic(su));
      if (s.m.visible) sg = 2.4 * (1 - su) ** 1.5;
    }
    this.spark.gain = sg;
    const ropeGain = warm ? 2.2 + 1.5 * boom : 2.3;
    this.ropesUp.material.uniforms.uGain.value = ropeGain; this.ropesDn.material.uniforms.uGain.value = ropeGain;

    // ---- the pin ----
    const falling = t < T_PIN - EPS, home = t >= K2 - EPS;
    const h = home ? 0 : PIN_TALL;                                           // the palm drives it home ON the kick
    this.pin.visible = t >= T_PIN - FLY - EPS;
    if (falling) {
      // thrown like a dart from off screen right: a gold streak (the needle, drawn long) and its reflection close on the spot
      const u = span(t, T_PIN - FLY, T_PIN);
      this.pin.position.set(FROM.x * (1 - u), FROM.y * (1 - u), PIN_Z + FROM.z * (1 - u));
      this.pin.quaternion.setFromUnitVectors(UP, DIR);
    } else {
      this.pin.position.set(0, 0, PIN_Z);
      // it sticks leaning the way it came and twangs upright
      this.pin.quaternion.setFromAxisAngle(ZAX, home ? 0 : -0.42 * Math.cos(TAU * 11 * dp) * decay(dp, 0.065));
    }
    const key = home ? "half" : "full";                                      // home: only the half above the mirror; the mirror supplies the rest
    if (key !== this._headKey) { this.head.paint(home ? 0 : -1); this._headKey = key; }
    this.head.group.position.set(0, h, 0.004);
    this.head.group.visible = !falling;                                      // in the air it is a streak, not a row of discs
    // one brass disc on the mirror line: its mirrored half is as bright as the real one
    const m = stage.mirror;
    this.head.material.uniforms.uMirrorDim.value = home ? lerp(1, m.gain, m.balance) / lerp(m.gain, 1, m.balance) : 1;
    this.needle.visible = !home;
    this.needle.scale.set(falling ? 0.016 : 0.0085, falling ? 1.3 : h, falling ? 0.016 : 0.0085);
    const flash = 2.6 * decay(dp, 0.07) + 1.4 * decay(d1, 0.1) + 2.2 * decay(d2, 0.1);
    this.head.gain = 1.25 + flash + 1.2 * turn;
    this.needleMat.uniforms.uGain.value = falling ? 6 : 1.6 + flash;
    // glint on the head when it lands and when the palm hits it
    const gl = Math.max(0.75 * decay(dp, 0.05), decay(d2, 0.04));
    this.glint.group.visible = gl > 0.02;
    this.glint.group.position.set(0, h, 0.02);
    this.glint.group.scale.setScalar(home ? 0.3 + 0.2 * gl : 0.42 + 0.3 * gl);
    this.glint.group.rotation.z = 0.5 - 1.2 * dp;
    this.glint.gain = (home ? 1.05 : 1.5) * gl;
    // a small ember of warm light around it: gold = bass, and this is the only gold that stays through the hole
    this.ember.group.visible = !falling;
    this.ember.gain = 0.22 + 0.5 * decay(dp, 0.2) + 0.6 * boom + 0.9 * turn;
    this.ember.group.scale.setScalar(0.34 + 0.2 * boom + 0.9 * turn);
    // the mirror line flashes from the pin outward when the palm lands
    const sk = decay(d2, 0.055);
    this.streak.group.visible = d2 >= 0 && sk > 0.02;
    this.streak.group.scale.set(0.35 + 0.65 * ease.outCubic(span(d2, 0, 0.1)), 0.5 + 0.5 * sk, 1);
    this.streak.gain = 1.6 * sk;
    // rings: a tiny one on the floor when it stabs in; one in the picture plane when the palm drives it home
    const ru = dp / 0.5;
    this.floorRing.group.visible = ru >= 0 && ru < 1;
    this.floorRing.group.scale.setScalar(0.12 + 0.85 * ease.outCubic(ru));
    this.floorRing.gain = 1.6 * (1 - ru) ** 2;
    const fu = d2 / 0.36;
    this.faceRing.group.visible = fu >= 0 && fu < 1;
    this.faceRing.group.scale.setScalar(0.12 + 1.9 * ease.outCubic(fu));
    this.faceRing.gain = 1.3 * (1 - fu) ** 2;
  },
};
