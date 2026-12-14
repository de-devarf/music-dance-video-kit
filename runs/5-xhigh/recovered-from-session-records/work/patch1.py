import io
R = 'C:/Users/User/Documents/Music Video Runs/D/project/'

def rd(p): return io.open(R + p, encoding='utf8').read()
def wr(p, s): io.open(R + p, 'w', encoding='utf8', newline='\n').write(s)
def rep(s, a, b, count=1):
    if a not in s: raise SystemExit('pattern not found: ' + a[:70])
    return s.replace(a, b, count)

# ---------------- rig: longer flat brim
s = rd('src/js/rig.js')
a = s.index("      const band = G(new THREE.TorusGeometry(1, 0.035, 8, 48), cg);")
b = s.index("      const button = G(")
s = s[:a] + '''      const band = G(new THREE.TorusGeometry(1, 0.022, 8, 48), cg); band.rotation.x = Math.PI / 2; band.scale.set(0.109, 0.124, 0.2);
      const brim = new THREE.CylinderGeometry(0.128, 0.128, 0.013, 36, 1, false, -Math.PI * 0.4, Math.PI * 0.8);
      brim.scale(1, 1, 1.75);
      const bm = G(brim, cg, [0, 0.006, 0.022]); bm.rotation.x = 0.05;
''' + s[b:]
wr('src/js/rig.js', s)

# ---------------- sets
s = rd('src/js/sets.js')
a = s.index("    const a = new THREE.Mesh(addRest(new THREE.BoxGeometry(0.03 * height")
b = s.index("  } else {\n    crown = new THREE.Group();")
s = s[:a] + '''    // The finial of a king is a plain orb on a short stem.
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * height, 0.02 * height, 0.05 * height, 12), gold); stem.position.y = 0.915 * height; group.add(stem);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.034 * height, 20, 14), gold); orb.position.y = 0.965 * height; group.add(orb);
''' + s[b:]

a = s.index("export function buildCage(")
b = s.index("// ---- Hearts: hollow neon outlines")
s = s[:a] + '''export function buildCage(n = 26, radius = 1.6, height = 3.3) {
  const group = new THREE.Group();
  const gold = makeGold({ roughness: 0.2 });
  const bars = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.12;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, height, 10), gold);
    b.userData.x = Math.cos(a) * radius; b.userData.z = Math.sin(a) * radius; b.castShadow = true;
    group.add(b); bars.push(b);
  }
  // The top: a ring, a dome of ribs and a finial. It comes down as one piece.
  const top = new THREE.Group(); group.add(top);
  const ringGeo = new THREE.TorusGeometry(radius, 0.05, 10, 64); ringGeo.rotateX(Math.PI / 2);
  top.add(new THREE.Mesh(ringGeo, gold));
  for (let i = 0; i < n / 2; i++) {
    const a = (i / (n / 2)) * TAU + 0.12;
    const pts = []; for (let j = 0; j <= 10; j++) { const u = (j / 10) * Math.PI * 0.5; pts.push(new THREE.Vector3(Math.cos(a) * radius * Math.cos(u), radius * 0.75 * Math.sin(u), Math.sin(a) * radius * Math.cos(u))); }
    top.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.025, 6), gold));
  }
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), gold); fin.position.y = radius * 0.75 + 0.08; top.add(fin);
  const mid = new THREE.Mesh(ringGeo, gold); mid.scale.set(1, 0.6, 1); group.add(mid);
  const base = new THREE.Mesh(ringGeo, gold); base.position.y = 0.05; group.add(base);
  return { group, bars, top, mid, base, height, radius, n,
    // drops: landing time of each bar. ringT: when the top slams on.
    update(t, drops, ringT) {
      bars.forEach((b, i) => {
        const tl = drops[i];
        const fall = 0.26;
        const x = clamp((t - (tl - fall)) / fall, 0, 1);
        let y = lerp(9, height / 2, x * x);
        if (t > tl) y = height / 2 + 0.1 * Math.abs(Math.sin((t - tl) * 26)) * Math.exp(-(t - tl) * 9);
        b.position.set(b.userData.x, y, b.userData.z);
        b.visible = t > tl - fall;
      });
      const xr = clamp((t - (ringT - 0.32)) / 0.32, 0, 1);
      const bounce = t > ringT ? 0.08 * Math.abs(Math.sin((t - ringT) * 24)) * Math.exp(-(t - ringT) * 8) : 0;
      top.position.y = lerp(11, height, xr * xr) + bounce; top.visible = t > ringT - 0.32;
      mid.position.y = lerp(11, height * 0.5, xr * xr) + bounce; mid.visible = top.visible;
      base.visible = t > Math.min(...drops);
    } };
}

// A headstone: a rounded slab that rises out of the floor.
export function buildStone() {
  const sh = new THREE.Shape();
  sh.moveTo(-0.38, 0); sh.lineTo(-0.38, 0.7); sh.absarc(0, 0.7, 0.38, Math.PI, 0, true); sh.lineTo(0.38, 0); sh.lineTo(-0.38, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 18 });
  geo.translate(0, 0, -0.07);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2a2a31, roughness: 0.55, metalness: 0.1 }));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 32), makeGold()); rim.position.set(0, 0.72, 0.085); mesh.add(rim);
  return { group: mesh, set(x, z, rise) { mesh.position.set(x, -1.12 * (1 - rise), z); mesh.visible = rise > 0.001; } };
}

''' + s[b:]

a = s.index("  const roles = [")
b = s.index("  const tex = new THREE.CanvasTexture(cv);")
s = s[:a] + '''  const roles = ["STARRING", "DIRECTED BY", "WRITTEN BY", "PRODUCED BY", "EDITED BY", "MUSIC BY", "CASTING", "WARDROBE", "LIGHTING", "SOUND", "STUNTS", "MAKE-UP", "FIRST UNIT", "SECOND UNIT", "CRITIC", "WITNESS", "JUDGE", "AUDIENCE"];
  let y = 150;
  for (let i = 0; i < 40 && y < 4000; i++) {
    g.font = '40px "Bebas Neue"'; g.letterSpacing = "9px"; g.globalAlpha = 0.6;
    g.fillText(roles[i % roles.length], 512 + 4, y);
    g.font = '104px "Bebas Neue"'; g.letterSpacing = "10px"; g.globalAlpha = 1;
    g.fillText("HIMSELF", 512 + 5, y + 98);                       // every credit is the same name
    y += 212;
  }
''' + s[b:]
s = rep(s, "  const r = rng(77);\n  let y = 150;\n", "")
s = rep(s, "const mesh = new THREE.Mesh(new THREE.PlaneGeometry(6, 9), mat);\n  tex.repeat.set(1, 9 / 24);",
        "const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 8.4), mat);\n  tex.repeat.set(1, 8.4 / 16.8);")

s = rep(s, "uniform vec3 uColor; uniform float uLeft, uRight, uSpacing, uHeight;", "uniform vec3 uColor; uniform float uLeft, uRight, uSpacing, uHeight, uCentre;")
s = rep(s, "  gl_FragColor = vec4(uColor * side * w * h, 1.0);\n}`;\nexport function buildHall() {",
        "  float centre = mix(uCentre, 1.0, smoothstep(1.2, 2.6, abs(vW.x)));\n  gl_FragColor = vec4(uColor * side * w * h * centre, 1.0);\n}`;\nexport function buildHall() {")
s = rep(s, "uSpacing: { value: 5 }, uHeight: { value: 3.2 } };", "uSpacing: { value: 5 }, uHeight: { value: 3.2 }, uCentre: { value: 1 } };")
s = rep(s, "  const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.5, 0.285, 0.08), metalness: 0.35, roughness: 0.5, envMapIntensity: 0.6 });",
'''  const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.5, 0.285, 0.08), metalness: 0.35, roughness: 0.5, envMapIntensity: 0.6 });
  // Gold leaf: the wall is laid in small squares, each a slightly different tone and sheen.
  wallMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vWall;\\nvoid main() {").replace("#include <begin_vertex>", "#include <begin_vertex>\\nvWall = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying vec3 vWall;\\nfloat leafHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\\nvoid main() {")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          vec2 lp = vWall.xy / 0.16; vec2 cell = floor(lp); vec2 f = fract(lp);
          float h = leafHash(cell);
          float seam = smoothstep(0.0, 0.04, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
          diffuseColor.rgb *= (0.8 + 0.4 * h) * mix(0.78, 1.0, seam);
          roughnessFactor = clamp(roughnessFactor + (h - 0.5) * 0.3, 0.2, 0.9);
        }`);
  };''')
s = rep(s, "    const skirt = new THREE.Mesh(new THREE.BoxGeometry(30, 0.22, 0.12), colMat); skirt.position.set(15 * sgn, 0.11, -5.94); h.add(skirt);",
'''    const skirt = new THREE.Mesh(new THREE.BoxGeometry(30, 0.22, 0.12), colMat); skirt.position.set(15 * sgn, 0.11, -5.94); h.add(skirt);
    // A moulded frame in each bay.
    for (let i = 0; i < 6; i++) {
      const cx = (i * 5 + 5) * sgn;
      const fw = 3.5, f0 = 1.0, f1 = 7.6, th = 0.05;
      for (const [w, hh, x, y] of [[fw, th, cx, f0], [fw, th, cx, f1], [th, f1 - f0, cx - fw / 2, (f0 + f1) / 2], [th, f1 - f0, cx + fw / 2, (f0 + f1) / 2]]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.04), frameMat); m.position.set(x, y, -5.975); h.add(m);
      }
    }''')
s = rep(s, "  const colMat = makeGold({ roughness: 0.44 }); colMat.envMapIntensity = 0.8;",
        "  const colMat = makeGold({ roughness: 0.44 }); colMat.envMapIntensity = 0.8;\n  const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.62, 0.38, 0.12), metalness: 0.6, roughness: 0.62, envMapIntensity: 0.5 });")
s = rep(s, "    set(left, right, color) { washU.uLeft.value = left; washU.uRight.value = right; if (color) washU.uColor.value.setRGB(...color); },",
        "    set(left, right, color, centre = 1) { washU.uLeft.value = left; washU.uRight.value = right; washU.uCentre.value = centre; if (color) washU.uColor.value.setRGB(...color); },")
wr('src/js/sets.js', s)
print('ok')
