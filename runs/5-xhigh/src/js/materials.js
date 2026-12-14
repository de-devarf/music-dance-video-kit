// Materials: porcelain with a crack / kintsugi layer, gold, eyes, and the procedural environment maps.
import * as THREE from "three";

export const GOLD = new THREE.Color(1.0, 0.71, 0.29);
export const PORCELAIN = new THREE.Color(0.93, 0.9, 0.85);

const CRACK_PARS = /* glsl */ `
varying vec3 vRest;
uniform float uCrack, uGold, uMissing, uGlow, uCellScale, uCrackWidth, uSeed, uFine, uReach, uPartial;
uniform vec3 uCrackTint, uOrigin, uGoldColor;
vec3 h33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Voronoi: x = distance to the nearest cell border, y = a random number for the cell.
vec2 vor(vec3 x) {
  vec3 n = floor(x), f = fract(x), mg = vec3(0.0), mr = vec3(0.0);
  float md = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 g = vec3(float(i), float(j), float(k));
    vec3 r = g + h33(n + g) * 0.8 + 0.1 - f;
    float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  md = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 g = mg + vec3(float(i), float(j), float(k));
    vec3 r = g + h33(n + g) * 0.8 + 0.1 - f;
    vec3 dr = r - mr;
    if (dot(dr, dr) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(dr)));
  }
  return vec2(md, h13(n + mg + 3.7));
}
`;

const CRACK_MAIN = /* glsl */ `
#ifndef FLIP_SIDED
  if (!gl_FrontFacing) { diffuseColor.rgb = vec3(0.012, 0.011, 0.014); roughnessFactor = 1.0; metalnessFactor = 0.0; }
#endif
if (uCrack > 0.001) {
  // Warp the lookup so the seams wander instead of running in straight polygon edges.
  vec3 q0 = vRest * uCellScale + uSeed;
  vec3 q = q0 + (vec3(vnoise(q0 * 0.9 + 3.1), vnoise(q0 * 0.9 + 11.7), vnoise(q0 * 0.9 + 23.3)) - 0.5) * 0.9;
  vec2 v = vor(q);
  float e = v.x;
  float wv = uCrackWidth * (0.5 + 1.0 * vnoise(q * 2.3 + 1.7)) * (1.0 + 0.5 * uGold);
  float aa = fwidth(e) * 1.1 + 1e-4;
  float dist = length(vRest - uOrigin) / uReach + (vnoise(vRest * 3.1 / uReach * 1.9 + 7.0) - 0.5) * 0.4;
  float front = uCrack * 1.5;
  float rev = smoothstep(dist, dist + 0.1, front);
  // Only some stretches of the network break: a branching crack, not a net.
  float some = smoothstep(0.38, 0.5, vnoise(q0 * 0.55 + 41.0));
  float line = (1.0 - smoothstep(wv - aa, wv + aa, e)) * rev * mix(1.0, some, uPartial);
  // A finer, fainter second generation of hairlines.
  if (uFine > 0.0) {
    vec2 v2 = vor(q * 2.4 + 11.3);
    float a2 = fwidth(v2.x) * 1.1 + 1e-4;
    float w2 = uCrackWidth * 0.55 * step(0.55, v2.y);
    line = max(line, (1.0 - smoothstep(w2 - a2, w2 + a2, v2.x)) * rev * uFine * some * smoothstep(dist + 0.15, dist + 0.4, front));
  }
  float gone = step(v.y, uMissing) * smoothstep(dist + 0.25, dist + 0.3, front);   // this shard has fallen out
  float goldPatch = gone * smoothstep(0.35, 0.75, uGold);
  if (gone > 0.5 && goldPatch < 0.5 && gl_FrontFacing) discard;
  float gmask = max(line * uGold, goldPatch);
  float dark = line * (1.0 - uGold);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.018, 0.02), dark);
  diffuseColor.rgb = mix(diffuseColor.rgb, uGoldColor * mix(1.0, 0.5, goldPatch), gmask);
  metalnessFactor = mix(metalnessFactor, 1.0, gmask);
  roughnessFactor = mix(roughnessFactor, 0.9, dark);
  roughnessFactor = mix(roughnessFactor, mix(0.24, 0.5, goldPatch) + 0.12 * vnoise(q * 9.0), gmask);
  totalEmissiveRadiance += uCrackTint * (dark * uGlow) + uGoldColor * (line * uGold * (0.12 + uGlow * 1.6));
}
`;

export function makePorcelain({ color = PORCELAIN, seed = 0, roughness = 0.3 } = {}) {
  const mat = new THREE.MeshPhysicalMaterial({
    color, roughness, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide,
    sheen: 0.0, envMapIntensity: 1.0,
  });
  const u = {
    uCrack: { value: 0 }, uGold: { value: 0 }, uMissing: { value: 0 }, uGlow: { value: 0 }, uFine: { value: 0 },
    uCellScale: { value: 5.6 }, uCrackWidth: { value: 0.026 }, uSeed: { value: seed }, uReach: { value: 1.9 }, uPartial: { value: 0.75 },
    uCrackTint: { value: new THREE.Color(0.55, 0.8, 1.0) }, uOrigin: { value: new THREE.Vector3(0.05, 1.42, 0.1) },
    uGoldColor: { value: GOLD.clone() },
  };
  mat.userData.u = u;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "attribute vec3 rest;\nvarying vec3 vRest;\nvoid main() {")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", CRACK_PARS + "\nvoid main() {")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + CRACK_MAIN);
  };
  mat.customProgramCacheKey = () => "porcelain-crack-v3";
  return mat;
}

export function makeGold({ roughness = 0.26, color = GOLD } = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.25 });
}

export function makeEye() {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.02, 0.02) });
  m.toneMapped = false;
  return m;
}

// A material that draws nothing but still casts shadows.
export function makeGhost() {
  return new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
}

// --- Environment maps -------------------------------------------------------------------------------------------
// Tiny emissive "studios" baked into prefiltered cube maps; they are what the porcelain and gold reflect.
function panel(scene, w, h, pos, look, color, intensity) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
  m.position.set(...pos);
  m.lookAt(...look);
  scene.add(m);
}

export function makeEnvironments(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const out = {};
  {
    // Dark studio: a top soft box, a warm strip on one side, a cool strip on the other.
    const s = new THREE.Scene();
    s.background = new THREE.Color(0.012, 0.012, 0.016);
    panel(s, 9, 5, [0, 9, 1], [0, 0, 0], "#fff4e6", 5.5);
    panel(s, 1.6, 9, [-9, 3, 2], [0, 2, 0], "#ffc98a", 7);
    panel(s, 1.6, 9, [9, 3, 2], [0, 2, 0], "#a9c8ff", 7);
    panel(s, 6, 2.2, [0, 2.5, 10], [0, 1.5, 0], "#ffffff", 1.1);
    panel(s, 14, 0.5, [0, 0.4, -10], [0, 1, 0], "#ffd9a0", 3.5);
    out.studio = pm.fromScene(s, 0.035).texture;
  }
  {
    // Gold room: warm walls all round, bright fluted bands.
    const s = new THREE.Scene();
    s.background = new THREE.Color(0.09, 0.055, 0.018);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      panel(s, 1.5, 10, [Math.sin(a) * 10, 3, Math.cos(a) * 10], [0, 3, 0], "#ffbe55", i % 2 ? 2.2 : 5.5);
    }
    panel(s, 8, 8, [0, 10, 0], [0, 0, 0], "#fff0cf", 4.0);
    out.gold = pm.fromScene(s, 0.04).texture;
  }
  {
    // Cold glass: for the mirror side of things.
    const s = new THREE.Scene();
    s.background = new THREE.Color(0.01, 0.014, 0.022);
    panel(s, 9, 5, [0, 9, 1], [0, 0, 0], "#e9f2ff", 5.5);
    panel(s, 1.6, 9, [-9, 3, 2], [0, 2, 0], "#9fc4ff", 7);
    panel(s, 1.6, 9, [9, 3, 2], [0, 2, 0], "#d9e6ff", 6);
    panel(s, 14, 0.5, [0, 0.4, -10], [0, 1, 0], "#b9d4ff", 3.0);
    out.cold = pm.fromScene(s, 0.035).texture;
  }
  pm.dispose();
  return out;
}
