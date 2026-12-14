const base = process.argv[2];
const { hookDance } = await import(base + "/core/hookdance.js");
const { solve } = await import(base + "/core/rig.js");
const { at } = await import(base + "/core/time.js");
const d = hookDance(at(17));
for (const x of [2.4, 2.6, 2.8, 2.9, 3.0, 3.1, 3.17]) {
  const p = d.at(at(18) + x), J = solve(p);
  console.log(x, "aL", p.aL.map((v) => v.toFixed(0)).join(","), "aR", p.aR.map((v) => v.toFixed(0)).join(","), "stretch", p.stretch.toFixed(3), "y", p.y.toFixed(2),
    "tipL", J.tipL[1].toFixed(3), "tipR", J.tipR[1].toFixed(3), "shL", J.shL[1].toFixed(3), "crown", J.crown[1].toFixed(3));
}
