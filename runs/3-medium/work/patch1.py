p = 'work/page/main.js'
s = open(p, encoding='utf8').read()


def rep(a, b):
    global s
    assert s.count(a) >= 1, a[:70]
    s = s.replace(a, b)


# --- glass cracks: finer, straighter
rep('crackCv.width = 384; crackCv.height = 644;', 'crackCv.width = 768; crackCv.height = 1288;')
rep('x = nx; y = ny; d += step; a += (r() - 0.5) * 0.9;', 'x = nx; y = ny; d += step; a += (r() - 0.5) * 0.42;')
rep('for (let i = 0; i < 13; i++) grow(cx, cy, (i / 13) * 2 * PI + r() * 0.3, 0, 2.6 + r() * 1.4, 26, 0);', 'for (let i = 0; i < 17; i++) grow(cx, cy, (i / 17) * 2 * PI + r() * 0.3, 0, 1.6 + r() * 1.2, 26, 0);')
rep('w: 1.3 });\n  }\n}', 'w: 1.1 });\n  }\n}')
rep("const frameMat = new THREE.MeshStandardMaterial({ color: 0xe2a94a, metalness: 1, roughness: 0.22,", "const frameMat = new THREE.MeshStandardMaterial({ color: 0xe2a94a, metalness: 1, roughness: 0.4,")
# --- hook 1 lighting / cams
rep("keyI: 2.6 * on2, keyAngle: 0.5, rimA: [0, 2.2, -6], rimACol: 0x8fb2ff, rimAI: 1.7 * on2, rimB: [0, 2.2, 6], rimBCol: 0x8fb2ff, rimBI: 1.7 * on2, hemi: 0.03, env: 0.45 * on2 });", "keyI: 4.2 * on2, keyAngle: 0.5, rimA: [1.5, 2.2, -6], rimACol: 0x8fb2ff, rimAI: 2.4 * on2, rimB: [-2.5, 2.6, 6], rimBCol: 0xa9c4ff, rimBI: 3.0 * on2, hemi: 0.05, env: 0.8 * on2 });")
rep("if (t < 3.2) cam([0, mix(1.45, 1.4, t / 3.2), mix(8.2, 6.6, eo(t / 3.6))], [0, 1.4, 0], 30);", "if (t < 3.2) cam([mix(1.9, 1.25, eo(t / 3.6)), 1.45, mix(7.4, 5.6, eo(t / 3.6))], [0.1, 1.38, 0], 30);")
rep("cam([0.3 * u, 1.35, mix(5.2, 6.4, eo(u))], [0, 1.4, 0], 30); shake(t, 0);", "cam([1.2 + 0.3 * u, 1.35, mix(4.8, 5.8, eo(u))], [0.05, 1.4, 0], 30);")
# --- gold room
rep("goldWallMat.color.setRGB(1, 1, 1).multiplyScalar(mix(1.15 + 0.12 * snare(t), 0.015, dark));", "goldWallMat.color.setRGB(1, 1, 1).multiplyScalar(mix(0.6 + 0.08 * snare(t), 0.012, dark));")
rep("shadowA.d.mat.opacity = 0.92 * (1 - ss(t, 22.2, 23.2));", "shadowA.holder.visible = t < 23.4;")
rep("shadowA.d.mat.transparent = true; shadowB.d.mat.transparent = true;", "")
rep("shadowA.d.mat.opacity = shadowB.d.mat.opacity = 1;", "")
rep("const y = H + 250 * sc - up * (300 + r() * 110) * sc", "const y = H + 250 * sc - up * (215 + r() * 90) * sc")
rep("for (let i = 0; i < 16; i++) { const sx = r() < 0.5 ? -1 : 1; INGOTS.push({ x: sx * (1.9 + r() * 5.5)", "for (let i = 0; i < 30; i++) { const sx = r() < 0.5 ? -1 : 1; INGOTS.push({ x: sx * (1.7 + r() * 5.5)")
rep("cam([mix(0.2, 0.7, u), 1.2, mix(7.6, 6.6, u)], [0.35, 1.75, -1], 30);", "cam([mix(0.2, 0.7, u), 1.15, mix(6.6, 5.7, u)], [0.35, 1.65, -1], 30);")
rep("cam([-0.8, mix(2.2, 4.6, eo(u)), mix(6.5, 9.5, eo(u))], [-0.8, 1.0, 0], 30);", "cam([-0.8, mix(1.8, 3.4, eo(u)), mix(5.2, 7.4, eo(u))], [-0.8, 1.0, 0], 30);")
# --- verse
rep("rimBI: 2.5 + 2 * kk, hemi: 0.05, env: 0.7 });\n  place(hero, 0, 0, 0);", "rimBI: 2.5 + 2 * kk, hemi: 0.1, env: 1.1 });\n  place(hero, 0, 0, 0);")
rep("checker.visible = showBoard; price.visible = false;", "checker.visible = showBoard; cyc.visible = false; price.visible = false;")
rep("cam([0, 0.5, mix(6.6, 5.8, u)], [0, 1.75, -1], 38); }", "cam([0, 0.5, mix(5.6, 4.9, u)], [0, 1.7, -1], 38); }")
rep("cam([mix(-4.6, -4.0, u), 1.0, 3.4], [0.4, 1.5, -1.4], 36); }", "cam([mix(-3.9, -3.4, u), 0.9, 3.0], [0.4, 1.45, -1.4], 36); }")
rep("cam([0, mix(10.5, 8.2, u), 0.02], [0, 0, 0], 34, mix(-0.5, 0.15, u));", "{ const a = mix(-0.7, 0.35, u), R = mix(4.6, 3.6, u); cam([Math.sin(a) * R, mix(4.4, 3.4, u), Math.cos(a) * R], [0, 0.7, 0], 34); }")
rep("key.position.set(0.5, 9, 0.5); key.intensity = 5; key.angle = 0.22; key.color.set(0xfff0d8); rimA.intensity = 0.6; rimB.intensity = 0.6;", "key.position.set(0.5, 9, 1.5); key.intensity = 7; key.angle = 0.2; key.color.set(0xfff0d8); rimA.intensity = 1.2; rimB.intensity = 1.2;")
rep("const mat = new THREE.MeshStandardMaterial({ color: 0x1a1a20, metalness: 1, roughness: 0.3 });", "const mat = new THREE.MeshStandardMaterial({ color: 0x8a8a94, metalness: 1, roughness: 0.3 });")
rep("new THREE.CylinderGeometry(0.03, 0.03, 3.6, 8)", "new THREE.CylinderGeometry(0.042, 0.042, 3.6, 8)")
rep("rimA.position.set(4, 2, 5); rimA.color.set(0x5a7cff); rimA.intensity = 1.2; rimB.intensity = 1.0;", "rimA.position.set(4, 2, 5); rimA.color.set(0x7c98ff); rimA.intensity = 3.0; rimB.position.set(-4, 3, 4); rimB.color.set(0xffd0b0); rimB.intensity = 1.6; hemi.intensity = 0.15;")
rep("post.flash.value = 0.12 * hit(t, 35.19, 9);", "post.flash.value = 0.07 * hit(t, 35.19, 12);")
rep("new THREE.MeshBasicMaterial({ map: scrTex, color: new THREE.Color(1.5, 1.5, 1.5) })", "new THREE.MeshBasicMaterial({ map: scrTex, color: new THREE.Color(1.1, 1.1, 1.1) })")
rep("cam([0, 1.3, 6.4], [0, 1.25, 0], 32);\n    key.position.set(2, 6, 5); key.intensity = 4; rimA.intensity = 2.2; rimB.intensity = 2.2;", "cam([0, 1.3, 6.4], [0, 1.25, 0], 32);\n    cyc.visible = true; cyc.material.color.setRGB(0.3, 0.36, 0.5);\n    key.position.set(2, 6, 5); key.intensity = 5; rimA.intensity = 2.6; rimB.intensity = 2.6;")
rep("tTruth.visible = !hate && t >= 44.5; tHate.visible = hate;", "tTruth.visible = !hate && t >= 44.5; tHate.visible = hate;\n    cyc.visible = true; if (hate) cyc.material.color.setRGB(0.5, 0.03, 0.04); else cyc.material.color.setRGB(0.28, 0.28, 0.32);")
rep("setK(tTruth, 1.5 + 3 * hit(t, 44.52, 6));", "setK(tTruth, 0.85 + 2 * hit(t, 44.52, 6));")
rep("setK(tHate, 2.0 + 4 * hit(t, 45.38, 6));", "setK(tHate, 1.0 + 2.5 * hit(t, 45.38, 6));")
rep("color: new THREE.Color(1.0, 0.07, 0.2).multiplyScalar(2.2), side: THREE.DoubleSide }), NH)", "color: new THREE.Color(1.0, 0.05, 0.16).multiplyScalar(1.15), side: THREE.DoubleSide }), NH)")
rep("keyI: 3.2, rimA: [-5, 3, -4], rimACol: hate ? 0xff2020 : 0xcfe0ff, rimAI: 3, rimB: [5, 3, -4], rimBCol: hate ? 0xff2060 : 0xcfe0ff, rimBI: 3, hemi: 0.04, env: 0.6 });", "keyI: 4.5, rimA: [-5, 3, -4], rimACol: hate ? 0xff2020 : 0xcfe0ff, rimAI: 4, rimB: [5, 3, -4], rimBCol: hate ? 0xff2060 : 0xcfe0ff, rimBI: 4, hemi: 0.12, env: 1.1 });")
rep("cam([mix(-0.4, 0.4, u), 0.95, mix(6.0, 5.0, u)], [0, 1.85, -1], 36);", "cam([mix(-0.4, 0.4, u), 0.95, mix(5.0, 4.3, u)], [0, 1.7, -1], 36);")
rep("// TRUTH / HATE\n", """// a studio backdrop with a soft pool of light
const cyc = (() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  const gr = g.createRadialGradient(256, 150, 10, 256, 150, 300); gr.addColorStop(0, "#fff"); gr.addColorStop(0.5, "#666"); gr.addColorStop(1, "#000");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 22), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(0, 7, -5.5); verseSet.add(m); return m;
})();
// TRUTH / HATE
""")
# --- finale
rep("const shardMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ff, metalness: 1, roughness: 0.04, flatShading: true });", "const shardMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ff, metalness: 1, roughness: 0.08, flatShading: true, envMapIntensity: 0.3 });")
rep("sx: 0.05 + r() * 0.3, sz: 0.05 + r() * 0.22,", "sx: 0.03 + r() * 0.17, sz: 0.03 + r() * 0.13,")
rep("V3.y = Math.abs(V3.y - 0.1) + 0.1 + Math.sin(tau * 0.6 + s.ph) * 0.15;", "V3.y = Math.abs(V3.y - 0.1) + 0.1 + Math.sin(tau * 0.6 + s.ph) * 0.15 + 1.6 * (1 - Math.exp(-0.5 * tau)) * (0.3 + (i % 7) / 7);")
rep("S3.set(s.sx, 1, s.sz).multiplyScalar(1 + 0.25 * kk);", "S3.set(s.sx, 1, s.sz);")
rep("eq.material.color.setRGB(1, 0.6, 0.2).multiplyScalar(1.1 + 1.4 * kk);", "eq.material.color.setRGB(1, 0.6, 0.2).multiplyScalar(0.8 + 1.0 * kk);")
rep("const VFORM = [[1.7, -0.7], [-1.7, -0.7], [3.4, -1.9], [-3.4, -1.9], [5.1, -3.1], [-5.1, -3.1], [0, -2.6], [1.7, -3.8], [-1.7, -3.8]];", "const VFORM = [[1.4, -0.7], [-1.4, -0.7], [2.8, -1.6], [-2.8, -1.6], [4.2, -2.5], [-4.2, -2.5], [0, -2.3], [1.4, -3.2], [-1.4, -3.2]];")
rep("post.flash.value = 0.55 * hit(t, 54.4, 7) + 0.1 * hit(t, 67.2, 8);", "post.flash.value = 0.4 * hit(t, 54.4, 11) + 0.08 * hit(t, 67.2, 10);")
rep("cam([mix(0.6, -0.3, u), mix(0.9, 1.05, u), mix(8.4, 6.6, eo(u))], [0, 1.45, 0], 33);", "cam([mix(0.6, -0.3, u), mix(0.9, 1.05, u), mix(6.8, 5.3, eo(u))], [0, 1.4, 0], 33);")
rep("cam([mix(-3.6, -2.4, u), 0.7, mix(4.6, 4.2, u)], [0.1, 1.3, 0], 34);", "cam([mix(-3.2, -2.2, u), 0.7, mix(4.0, 3.7, u)], [0.1, 1.25, 0], 34);")
rep("cam([0, 1.15, mix(10.8, 9.6, u)], [0, 1.5, -0.8], 34);", "cam([0, 1.1, mix(9.2, 8.2, u)], [0, 1.45, -0.8], 36);")
rep("cam([mix(-6.2, -4.6, u), 0.6, mix(5.0, 5.6, u)], [0.4, 1.4, -1.2], 36);", "cam([mix(-5.4, -4.0, u), 0.6, mix(4.4, 5.0, u)], [0.4, 1.35, -1.2], 36);")
rep("cam([0, mix(13, 11, u), 0.02], [0, 0, 0], 36, mix(0, 0.5, u));", "cam([0, mix(11.5, 9.5, u), 0.02], [0, 0, 0], 36, mix(0, 0.5, u));")
rep("cam([Math.cos(a) * 7.6, mix(0.5, 1.1, u), Math.sin(a) * 7.6], [0, 2.9, 0], 38);", "cam([Math.cos(a) * 6.8, mix(0.5, 1.1, u), Math.sin(a) * 6.8], [0, 2.7, 0], 38);")
rep("cam([0, mix(1.3, 1.5, u), mix(12.5, 11.2, eo(u))], [0, 2.5, 0], 36);", "cam([0, mix(1.2, 1.4, u), mix(10.8, 9.6, eo(u))], [0, 2.45, 0], 36);")
rep("frameMat.emissiveIntensity = 0.5 + 1.5 * kk;", "frameMat.emissiveIntensity = 0.15 + 0.5 * kk;")
rep("farFrame.visible = t > 77.4; farFrame.position.set(0, 0, -7);", "farFrame.visible = t > 77.4; farFrame.position.set(0, 0, -6);")
open(p, 'w', encoding='utf8').write(s)
print('ok')
