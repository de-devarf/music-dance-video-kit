// Planar reflection: renders the scene from the camera mirrored in a plane into a render target.
// (Same construction as three.js' Reflector add-on, which is not in the local lib folder.)
import * as THREE from 'three';

const _refPos = new THREE.Vector3(), _camPos = new THREE.Vector3(), _rot = new THREE.Matrix4();
const _look = new THREE.Vector3(), _target = new THREE.Vector3(), _view = new THREE.Vector3();
const _plane = new THREE.Plane(), _clip = new THREE.Vector4(), _q = new THREE.Vector4();

export class PlanarMirror {
  constructor(point, normal, w, h, opts = {}) {
    this.point = new THREE.Vector3(...point);
    this.normal = new THREE.Vector3(...normal).normalize();
    this.cam = new THREE.PerspectiveCamera();
    this.texMat = new THREE.Matrix4();
    this.clipBias = opts.clipBias ?? 0.003;
    this.rt = new THREE.WebGLRenderTarget(Math.round(w), Math.round(h), {
      type: THREE.HalfFloatType, depthBuffer: true, samples: opts.samples ?? 0,
      generateMipmaps: !!opts.mips, minFilter: opts.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter,
    });
    this.valid = false;
  }

  set(point, normal) { this.point.copy(point); this.normal.copy(normal).normalize(); }

  // Returns false when the camera is behind the mirror plane.
  update(camera) {
    const n = this.normal, vc = this.cam;
    _refPos.copy(this.point);
    _camPos.setFromMatrixPosition(camera.matrixWorld);
    _view.subVectors(_refPos, _camPos);
    if (_view.dot(n) > 0) { this.valid = false; return false; }
    _view.reflect(n).negate().add(_refPos);
    _rot.extractRotation(camera.matrixWorld);
    _look.set(0, 0, -1).applyMatrix4(_rot).add(_camPos);
    _target.subVectors(_refPos, _look).reflect(n).negate().add(_refPos);
    vc.position.copy(_view);
    vc.up.set(0, 1, 0).applyMatrix4(_rot).reflect(n);
    vc.lookAt(_target);
    vc.near = camera.near; vc.far = camera.far;
    vc.updateMatrixWorld();
    vc.projectionMatrix.copy(camera.projectionMatrix);
    this.texMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.texMat.multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // oblique near plane so nothing behind the mirror is drawn (Lengyel)
    _plane.setFromNormalAndCoplanarPoint(n, _refPos).applyMatrix4(vc.matrixWorldInverse);
    _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
    const pm = vc.projectionMatrix, e = pm.elements;
    _q.x = (Math.sign(_clip.x) + e[8]) / e[0];
    _q.y = (Math.sign(_clip.y) + e[9]) / e[5];
    _q.z = -1.0;
    _q.w = (1.0 + e[10]) / e[14];
    _clip.multiplyScalar(2.0 / _clip.dot(_q));
    e[2] = _clip.x; e[6] = _clip.y; e[10] = _clip.z + 1.0 - this.clipBias; e[14] = _clip.w;
    vc.projectionMatrixInverse.copy(pm).invert();
    this.valid = true;
    return true;
  }

  render(renderer, scene, camera, clear = 0x000000) {
    if (!this.update(camera)) return false;
    const prevT = renderer.getRenderTarget();
    renderer.setRenderTarget(this.rt);
    renderer.setClearColor(clear, 1);
    renderer.clear(true, true, true);
    renderer.render(scene, this.cam);
    renderer.setRenderTarget(prevT);
    return true;
  }
}
