// The world: one scene holding every set and character, a light rig, and the camera. Each sub-frame the
// current shot resets it and sets everything from time alone.
import * as THREE from "three";
import { Floor, Dome, Glow, Beam } from "./stagecore.js";
import { Rig, makePose } from "./rig.js";
import { makeEnvironments, makePorcelain, makeGold } from "./materials.js";
import { halton } from "./post.js";
import { fbm1 } from "./util.js";

export class World {
  constructor(renderer, W, H) {
    this.renderer = renderer; this.W = W; this.H = H;
    const scene = (this.scene = new THREE.Scene());
    this.camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 400);
    this.envs = makeEnvironments(renderer);
    scene.environment = this.envs.studio;
    scene.fog = new THREE.FogExp2(0x000000, 0.03);

    this.dome = new Dome(); scene.add(this.dome.mesh);
    this.floor = new Floor(W, H); scene.add(this.floor.mesh);

    // Lights: fixed count so shaders compile once; unused ones sit at zero.
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0); scene.add(this.hemi);
    this.key = new THREE.SpotLight(0xffffff, 0, 0, 0.5, 0.6, 0);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    this.key.shadow.camera.near = 0.5; this.key.shadow.camera.far = 40;
    scene.add(this.key, this.key.target);
    this.rimA = new THREE.DirectionalLight(0xffffff, 0); scene.add(this.rimA, this.rimA.target);
    this.rimB = new THREE.DirectionalLight(0xffffff, 0); scene.add(this.rimB, this.rimB.target);
    this.front = new THREE.DirectionalLight(0xffffff, 0); scene.add(this.front, this.front.target);
    this.pointA = new THREE.PointLight(0xffffff, 0, 0, 2); scene.add(this.pointA);
    this.pointB = new THREE.PointLight(0xffffff, 0, 0, 2); scene.add(this.pointB);

    this.glows = []; for (let i = 0; i < 10; i++) { const g = new Glow(); scene.add(g.mesh); this.glows.push(g); }
    this.beams = []; for (let i = 0; i < 6; i++) { const b = new Beam(); scene.add(b.mesh); this.beams.push(b); }

    // Characters. The twin lives in a group that mirrors the world across the glass (x = 0 by default).
    this.man = new Rig({ seed: 1.3 });
    scene.add(this.man.root);
    this.mirror = new THREE.Group(); this.mirror.matrixAutoUpdate = false; scene.add(this.mirror);
    this.twin = new Rig({ seed: 1.3 });
    this.mirror.add(this.twin.root);
    this.setMirrorPlane([1, 0, 0], [0, 0, 0]);
    this.extras = [];            // further rigs, made on demand by sets
    this.sets = {};              // named set objects: { group, update(t, ...) }
    this.cam = { pos: [0, 1.5, 6], target: [0, 1, 0], fov: 35, roll: 0, focus: 6, aperture: 0, shake: 0 };
    this.t = 0;
    this._v = new THREE.Vector3(); this._r = new THREE.Vector3(); this._u = new THREE.Vector3();
    this.restPose = makePose();
  }

  newRig(opts = {}, parent = this.scene) { const r = new Rig(opts); parent.add(r.root); this.extras.push(r); return r; }

  // Reflection across the plane through point p with normal n.
  setMirrorPlane(n, p) {
    const l = Math.hypot(n[0], n[1], n[2]); const a = n[0] / l, b = n[1] / l, c = n[2] / l;
    const d = -(a * p[0] + b * p[1] + c * p[2]);
    this.mirror.matrix.set(
      1 - 2 * a * a, -2 * a * b, -2 * a * c, -2 * a * d,
      -2 * a * b, 1 - 2 * b * b, -2 * b * c, -2 * b * d,
      -2 * a * c, -2 * b * c, 1 - 2 * c * c, -2 * c * d,
      0, 0, 0, 1);
    this.mirror.matrixWorldNeedsUpdate = true;
  }

  // Defaults before a shot sets its look. Everything a shot does not touch is off.
  reset(t) {
    this.t = t;
    this.hemi.intensity = 0; this.key.intensity = 0; this.rimA.intensity = 0; this.rimB.intensity = 0; this.front.intensity = 0;
    this.pointA.intensity = 0; this.pointB.intensity = 0;
    this.key.angle = 0.5; this.key.penumbra = 0.6; this.key.shadow.camera.far = 40;
    for (const g of this.glows) { g.mesh.visible = false; g.uniforms.uRay.value = 0; g.uniforms.uPower.value = 2.5; }
    for (const b of this.beams) b.mesh.visible = false;
    this.dome.set([0, 0, 0], [0, 0, 0]); this.dome.clearGlows();
    const fu = this.floor.uniforms;
    fu.uBase.value.setRGB(0.006, 0.006, 0.008); fu.uReflect.value = 0.9; fu.uRough.value = 0.0035; fu.uFogDensity.value = 0.03;
    fu.uFogColor.value.setRGB(0, 0, 0); fu.uBoard.value = 0; fu.uF0.value = 0.1; fu.uHole.value.set(0, 0, 0, 0); fu.uRipple.value = 0; fu.uTime.value = t;
    this.floor.clearPools(); this.floor.mesh.visible = true;
    this.scene.fog.density = 0.03; this.scene.fog.color.setRGB(0, 0, 0);
    this.scene.environment = this.envs.studio; this.scene.environmentIntensity = 1;
    this.man.root.visible = true; this.twin.root.visible = false;
    this.man.setLook(); this.twin.setLook();
    this.man.setClip(null); this.twin.setClip(null); this.twin.setStencil(false); this.man.setStencil(false);
    for (const r of this.extras) r.root.visible = false;
    for (const k in this.sets) this.sets[k].group.visible = false;
    this.setMirrorPlane([1, 0, 0], [0, 0, 0]);
    const c = this.cam; c.roll = 0; c.aperture = 0; c.shake = 0; c.fov = 35; c.focus = 6;
  }

  light(l, { pos, target, color, intensity, angle, penumbra }) {
    if (pos) l.position.set(pos[0], pos[1], pos[2]);
    if (target && l.target) l.target.position.set(target[0], target[1], target[2]);
    if (color) l.color.setRGB(color[0], color[1], color[2]);
    if (intensity !== undefined) l.intensity = intensity;
    if (angle !== undefined) l.angle = angle;
    if (penumbra !== undefined) l.penumbra = penumbra;
  }

  // Place the camera for sub-sample k of K: anti-alias jitter plus a point on the lens for depth of field.
  lens(k, K) {
    const c = this.cam, cam = this.camera, t = this.t;
    cam.fov = c.fov;
    let px = c.pos[0], py = c.pos[1], pz = c.pos[2], tx = c.target[0], ty = c.target[1], tz = c.target[2];
    if (c.shake > 0) {
      const s = c.shake;
      px += fbm1(t * 7.3, 21) * 0.03 * s; py += fbm1(t * 6.7, 22) * 0.03 * s; pz += fbm1(t * 5.9, 23) * 0.02 * s;
      tx += fbm1(t * 6.1, 24) * 0.04 * s; ty += fbm1(t * 7.9, 25) * 0.04 * s;
    }
    cam.position.set(px, py, pz);
    cam.up.set(0, 1, 0);
    cam.lookAt(tx, ty, tz);
    if (c.roll) cam.rotateZ(c.roll);
    if (K > 1) {
      const i = k + 1;
      cam.setViewOffset(this.W, this.H, halton(i, 2) - 0.5, halton(i, 3) - 0.5, this.W, this.H);
      if (c.aperture > 0) {
        const r = Math.sqrt(halton(i, 5)) * c.aperture, a = halton(i, 7) * Math.PI * 2;
        const dx = Math.cos(a) * r, dy = Math.sin(a) * r;
        cam.translateX(dx); cam.translateY(dy);
        cam.rotateY(dx / c.focus); cam.rotateX(-dy / c.focus);
      }
    } else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  draw(target) {
    const r = this.renderer;
    this.scene.updateMatrixWorld();
    this.floor.renderReflection(r, this.scene, this.camera);
    r.setRenderTarget(target);
    r.setClearColor(0x000000, 1);
    r.clear();
    r.render(this.scene, this.camera);
  }
}
