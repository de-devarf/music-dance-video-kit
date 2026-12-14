// The stage floor: a grid of glossy tiles with a planar reflection. Tiles can flip (to the chessboard),
// drop away, and ripple on the kicks. All motion is closed-form in the vertex shader.
import * as THREE from 'three';
import { rng } from './util.js';

export class Floor {
  constructor(N = 28) {
    const geo = new THREE.BoxGeometry(0.985, 0.12, 0.985);
    const count = N * N;
    const aTile = new Float32Array(count * 4);
    const rnd = rng(5);
    const mesh = new THREE.InstancedMesh(geo, null, count);
    const m = new THREE.Matrix4();
    let i = 0;
    for (let ix = 0; ix < N; ix++) for (let iz = 0; iz < N; iz++) {
      const x = ix + 0.5 - N / 2, z = iz + 0.5 - N / 2;
      m.makeTranslation(x, -0.06, z);
      mesh.setMatrixAt(i, m);
      aTile.set([x, z, rnd(), (ix + iz) % 2], i * 4);
      i++;
    }
    geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(aTile, 4));
    const U = (v) => ({ value: v });
    this.u = {
      tRefl: U(null), uReflMat: U(new THREE.Matrix4()), uReflect: U(1.0), uBlur: U(0.55),
      uChecker: U(0), uColA: U(new THREE.Color(0x030304)), uColB: U(new THREE.Color(0x2a1a06)), uTintB: U(new THREE.Color(1.0, 0.72, 0.32)),
      uFlipT: U(-1), uDropT: U(-1), uSafeR: U(0.9), uHero: U(new THREE.Vector2()), uKicks: U(new THREE.Vector3(9, 9, 9)), uRipple: U(0),
      uCrackR: U(0), uCrackGlow: U(0), uReflB: U(1.8), uRough: U(0.34), uSpec: U(0.12),
    };
    const mat = new THREE.MeshStandardMaterial({ color: 0x030304, roughness: 0.34, metalness: 0.0, envMapIntensity: 0.0 });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
attribute vec4 aTile;
uniform float uFlipT, uDropT, uRipple, uSafeR; uniform vec2 uHero; uniform vec3 uKicks;
varying vec3 vWPos; varying vec4 vTile; varying float vChk; varying float vGone;
mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rotZ(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }`)
        .replace('#include <beginnormal_vertex>', `
  float tDist = length(aTile.xy - uHero);
  float fl = clamp((uFlipT - tDist * 0.05) / 0.42, 0.0, 1.0);
  fl = fl * fl * (3.0 - 2.0 * fl);
  float dr = max(0.0, uDropT - (tDist - uSafeR) * 0.022 - aTile.z * 0.10) * step(uSafeR, tDist) * step(0.0, uDropT);
  mat3 tRot = rotX(fl * 3.14159265) * rotZ(dr * (aTile.z - 0.5) * 2.6) * rotX(dr * (fract(aTile.z * 7.3) - 0.5) * 2.0);
  vec3 objectNormal = tRot * vec3(normal);`)
        .replace('#include <begin_vertex>', `
  vec3 transformed = tRot * vec3(position);
  float rip = 0.0;
  for (int k = 0; k < 3; k++) {
    float tau = uKicks[k];
    float w = (tDist - tau * 11.0) / 1.1;
    rip += exp(-w * w) * exp(-tau * 2.6) * smoothstep(0.0, 1.5, tDist);
  }
  transformed.y += rip * uRipple + sin(fl * 3.14159265) * 0.16 - 7.5 * dr * dr;
  vChk = step(0.5, fl); vTile = aTile; vGone = clamp(dr * 1.3, 0.0, 1.0);`)
        .replace('#include <project_vertex>', `#include <project_vertex>
  vec4 wp4 = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wp4 = instanceMatrix * wp4;
  #endif
  vWPos = (modelMatrix * wp4).xyz;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform sampler2D tRefl; uniform mat4 uReflMat; uniform float uReflect, uBlur, uChecker, uCrackR, uCrackGlow, uReflB, uRough, uSpec;
uniform vec3 uColA, uColB, uTintB; uniform vec2 uHero;
varying vec3 vWPos; varying vec4 vTile; varying float vChk; varying float vGone;
vec2 fh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float veins(vec2 x){
  vec2 n = floor(x), f = fract(x), mg = vec2(0.0), mr = vec2(0.0); float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(float(i), float(j)); vec2 r = g + fh2(n + g) - f; float d = dot(r, r); if (d < md){ md = d; mr = r; mg = g; } }
  md = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++){ vec2 g = mg + vec2(float(i), float(j)); vec2 r = g + fh2(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); }
  return md;
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  float chk = uChecker * vChk * vTile.w;
  diffuseColor.rgb = mix(uColA, uColB, chk);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(uRough, 0.24, chk);`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.directSpecular *= uSpec;`)
        .replace('#include <opaque_fragment>', `
  {
    vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    float top = smoothstep(0.90, 0.995, dot(normal, upV));
    vec4 ruv = uReflMat * vec4(vWPos.x, 0.0, vWPos.z, 1.0);
    vec2 r2 = ruv.xy / ruv.w;
    vec3 rs = textureLod(tRefl, r2, 0.0).rgb;
    vec3 rb = textureLod(tRefl, r2, 2.0).rgb * 0.6 + textureLod(tRefl, r2, 3.4).rgb * 0.4;
    float fres = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
    vec3 refl = mix(rs, rb, uBlur) * (0.10 + 0.90 * fres) * uReflect;
    refl *= mix(vec3(1.0), uTintB * uReflB, chk);
    outgoingLight += refl * top * (1.0 - vGone);
    if (uCrackGlow > 0.001) {
      float bd = veins(vWPos.xz * 1.35 + 3.1) / 1.35;
      float rr = length(vWPos.xz - uHero);
      float rev = smoothstep(uCrackR, uCrackR - 1.4, rr);
      float ln = (1.0 - smoothstep(0.006, 0.016, bd)) + 0.25 * exp(-bd / 0.05);
      outgoingLight += vec3(1.0, 0.62, 0.18) * ln * rev * uCrackGlow * top;
    }
    outgoingLight *= 1.0 - 0.7 * vGone;
  }
  #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'floor-v5';
    mesh.material = mat;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.mesh = mesh;
    this.mat = mat;
  }
}
