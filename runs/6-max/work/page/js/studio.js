// Debug stage (not part of the video): pose sheets and rehearsal strips on a plain floor.
//   ?mode=sheet&names=a,b,c[&view=front|q|side|back]     named poses side by side
//   ?mode=reh[&who=hero|shadow|twin][&cam=x,y,z,tx,ty,tz] a track played against the song clock
//   ?mode=face                                            close-up of the head (eyes on)
import * as THREE from 'three';
import { Dancer } from './body.js';
import { completePose } from './rig.js';
import { POST_DEFAULTS } from './post.js';
import * as C from './choreo.js';

function makeEnv(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0.03, 0.04, 0.06);
  const add = (w, h, pos, col, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...col).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); };
  add(7, 7, [0, 7, 1], [0.75, 0.86, 1.0], 2.2);
  add(0.5, 6, [-6, 1.5, 1.5], [1.0, 0.68, 0.28], 9); add(0.5, 6, [6, 1.5, 1.5], [0.7, 0.85, 1.0], 7);
  add(12, 5, [0, 2, 9], [0.8, 0.85, 1.0], 0.5);
  add(1.2, 7, [-2.5, 2, -7], [1.0, 0.8, 0.5], 6); add(1.2, 7, [2.5, 2, -7], [0.8, 0.9, 1.0], 6);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0, 0.1, 100); pm.dispose();
  return rt.texture;
}

export class Studio {
  constructor(renderer, pipe, W, H, Q) { Object.assign(this, { renderer, pipe, W, H, Q }); }
  async init() {
    const { renderer, W, H, Q } = this;
    C.buildTracks();
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020203);
    scene.environment = makeEnv(renderer);
    this.camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 200);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x18181c, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.0 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const grid = new THREE.GridHelper(20, 40, 0x555555, 0x2a2a2a); grid.position.y = 0.002; scene.add(grid);
    const key = new THREE.SpotLight(0xfff1dd, 160, 30, 0.6, 0.6, 2);
    key.position.set(2.5, 7, 5); key.target.position.set(0, 1, 0);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005;
    scene.add(key, key.target);
    this.mode = Q.get('mode');
    this.dancers = [];
    const crack = Number(Q.get('crack') ?? 0.6), eyes = Number(Q.get('eyes') ?? 0);
    if (this.mode === 'sheet') {
      const names = (Q.get('names') || 'ready').split(',');
      const view = Q.get('view') || 'front';
      const yaw = { front: 0, q: 35, side: 90, back: 180 }[view] ?? Number(view);
      names.forEach((nm, i) => {
        const d = new Dancer('shard');
        d.group.position.set((i - (names.length - 1) / 2) * 1.2, 0, 0);
        d.group.rotation.y = -yaw * Math.PI / 180;
        d.setCrack(crack, 0.5); d.setEyes(eyes);
        if (!C.POSES[nm]) console.log('missing pose', nm);
        d.group.updateMatrixWorld(true);
        d.apply(C.POSES[nm] || completePose({}), { lookTarget: d.group.worldToLocal(new THREE.Vector3(0, 1.5, 12)) });
        scene.add(d.group); this.dancers.push(d);
      });
      const span = names.length * 1.2;
      const dist = Math.max(5.0, span / (2 * Math.tan(15 * Math.PI / 180) * (W / H)) * 1.04);
      this.camera.position.set(0, 1.2, dist); this.camera.lookAt(0, 1.0, 0);
    } else if (this.mode === 'audit') {
      const d = new Dancer('shard'); scene.add(d.group); this.dancers.push(d);
      this.camera.position.set(0, 1.2, 6); this.camera.lookAt(0, 1, 0);
    } else if (this.mode === 'face') {
      const d = new Dancer(Q.get('look') || 'shard');
      d.setCrack(crack, 0.5); d.setEyes(Number(Q.get('eyes') ?? 1));
      d.apply(completePose({}), null);
      d.group.rotation.y = Number(Q.get('yaw') || 0) * Math.PI / 180;
      scene.add(d.group); this.dancers.push(d);
      this.camera.position.set(0.0, 1.72, 0.95); this.camera.lookAt(0, 1.72, 0);
    } else {
      const d = new Dancer('shard');
      d.setCrack(crack, 0.5);
      scene.add(d.group); this.dancers.push(d);
      const c = (Q.get('cam') || '0,1.2,5.6,0,1.12,0').split(',').map(Number);
      this.camera.position.set(c[0], c[1], c[2]); this.camera.lookAt(c[3], c[4], c[5]);
      this.who = Q.get('who') || 'hero';
    }
    this.camera.updateProjectionMatrix();
    this._v = new THREE.Vector3();
    if (this.mode === 'audit') this.audit();
  }
  // Motion audit of the hero's choreography at 30 fps (dancer space).
  audit() {
    const d = this.dancers[0];
    const dt = 1 / 30, N = 2375;
    const names = ['pelvis', 'head', 'handR', 'handL', 'footR', 'footL'];
    const P = names.map(() => []);
    const poses = [];
    for (let n = 0; n < N; n++) {
      const p = C.heroPose(n * dt);
      poses.push(p);
      const sk = d.apply(p, null);
      names.forEach((nm, k) => P[k].push(sk.pts[nm].clone()));
    }
    const out = { speed: {}, jumps: [], slides: [] };
    names.forEach((nm, k) => {
      let mx = 0, at = 0;
      for (let n = 1; n < N; n++) { const v = P[k][n].distanceTo(P[k][n - 1]) / dt; if (v > mx) { mx = v; at = n * dt; } }
      out.speed[nm] = [Number(mx.toFixed(2)), Number(at.toFixed(2))];
      // second difference: a pop shows as one huge acceleration sample
      for (let n = 1; n < N - 1; n++) {
        const a = P[k][n + 1].clone().sub(P[k][n]).sub(P[k][n].clone().sub(P[k][n - 1])).length();
        const lim = nm.startsWith('hand') ? 0.20 : nm.startsWith('foot') ? 0.16 : 0.07;
        if (a > lim) out.jumps.push([nm, Number((n * dt).toFixed(2)), Number(a.toFixed(3))]);
      }
    });
    // planted-foot sliding (both frames on the floor, horizontal travel)
    for (const [nm, k, key] of [['footR', 4, 'rfoot'], ['footL', 5, 'lfoot']]) {
      let run = null;
      for (let n = 1; n < N; n++) {
        const a = poses[n - 1][key], b = poses[n][key];
        const planted = a[1] < 0.015 && b[1] < 0.015 && poses[n].fr < 0.5;
        const dxy = Math.hypot(P[k][n].x - P[k][n - 1].x, P[k][n].z - P[k][n - 1].z);
        if (planted && dxy > 0.012) { if (!run) run = [nm, Number((n * dt).toFixed(2)), 0, 0]; run[2] = Number((n * dt).toFixed(2)); run[3] = Number((run[3] + dxy).toFixed(3)); }
        else if (run) { if (run[3] > 0.10) out.slides.push(run); run = null; }
      }
    }
    console.log('AUDIT ' + JSON.stringify(out));
  }
  renderSub(tk, t, jx, jy) {
    const { W, H } = this;
    if (this.mode === 'reh') {
      const d = this.dancers[0];
      d.group.updateMatrixWorld(true);
      const p = this.who === 'shadow' ? C.shadowPose(tk) : this.who === 'twin' ? C.twinPose(tk) : C.heroPose(tk);
      // keep the dancer in frame during the walk to the glass
      if (this.Q.get('follow')) this.camera.position.z = Number((this.Q.get('cam') || '0,1.2,5.6').split(',')[2]) + (p.z || 0);
      d.apply(p, { lookTarget: d.group.worldToLocal(this._v.copy(this.camera.position)) });
    }
    this.camera.setViewOffset(W, H, jx, jy, W, H);
    this.renderer.setRenderTarget(this.pipe.scene);
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.clear(true, true, true);
    this.renderer.render(this.scene, this.camera);
  }
  post() {
    const p = { ...POST_DEFAULTS, bloom: 0.2, streak: 0.05, vignette: 0.1, exposure: 1.2 };
    for (const k of ['bloom', 'streak', 'exposure', 'ca', 'vignette', 'grain']) if (this.Q.get(k) !== null) p[k] = Number(this.Q.get(k));
    return p;
  }
  overlayTexture() { return null; }
}
