import sys
def patch(p, pairs):
    s = open(p, encoding="utf-8").read()
    for a, b in pairs:
        if a not in s: sys.exit("missing in %s: %s" % (p, a[:80]))
        s = s.replace(a, b)
    open(p, "w", encoding="utf-8", newline="\n").write(s)
S = "mv/src/scenes/s08_kings.js"
patch(S, [
  ('import { Card } from "../core/paper.js";', 'import { Card, ONLY_UPRIGHT, ONLY_REFLECTION } from "../core/paper.js";\nimport { solve, figurePoint } from "../core/rig.js";'),
  ('''    this.strings = new Strings(stage, 4, { radius: 0.007 }); root.add(this.strings.group);
''',
   '''    // two sets of strings: the figure in the floor dances a sixteenth late, and its strings must follow IT
    this.strings = [ONLY_UPRIGHT, ONLY_REFLECTION].map((layer) => {
      const S = new Strings(stage, 4, { radius: 0.007 });
      for (const m of S.items) m.layers.set(layer);
      root.add(S.group);
      return S;
    });
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
'''),
  ('''    ["wrL", "wrR", "crown", "chest"].forEach((n, i) => {
      const p = root.worldToLocal(jack.world(n));
      p.z -= 0.02;                                                                              // behind his sheet: a string never crosses his face
      const q = 0.014 * noise1(t * 9 + i * 3.1, 20 + i) * (1 - g);                              // they tremble under the load (not in the held gap)
      this.strings.set(i, p, new THREE.Vector3(p.x * 0.55 + q, 11, p.z), stringOn(i, t));
    });''',
   '''    // strings: the upright set follows the figure that stands upright (in the gap that is the twin), the other the one in the floor
    this.strings.forEach((S, n) => {
      const P = (n === 0) === (g === 0) ? pose : twinPose, J = solve(P);
      ["wrL", "wrR", "crown", "chest"].forEach((name, i) => {
        const pt = figurePoint(P, J[name]);
        const a = this._a.set(pt[0], pt[1] + lp.lift, -0.02);                                   // behind his sheet: a string never crosses his face
        const q = 0.014 * noise1(t * 9 + i * 3.1, 20 + i) * (1 - g);                            // they tremble under the load (not in the held gap)
        S.set(i, a, this._b.set(a.x * 0.55 + q, 11, a.z), stringOn(i, t));
      });
    });'''),
])
print("ok")
