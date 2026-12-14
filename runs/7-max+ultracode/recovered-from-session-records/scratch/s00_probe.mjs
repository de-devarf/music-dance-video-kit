import { pathToFileURL } from "node:url";
const d = await import(pathToFileURL(process.argv[2]).href);
const { LINES, ENV, ENV_RATE, KICKS } = d;
for (const L of LINES.slice(0, 4)) console.log(L.t0, L.t1, L.text, "\n   ", L.words.map((w) => `${w.w}@${w.t0.toFixed(2)}-${w.t1.toFixed(2)}`).join(" "));
console.log(Object.keys(ENV), ENV_RATE);
const row = (name) => { let s = ""; for (let t = 0; t < 12.8; t += 0.05) { const v = ENV[name][Math.round(t * ENV_RATE)]; s += (Math.abs(t * 5 - Math.round(t * 5)) < 1e-6 ? "\n" + t.toFixed(1) + ": " : "") + (typeof v === "number" ? v.toFixed(2) : v) + " "; } return s; };
console.log("BASS", row("bass"));
console.log("VOX", row("vox"));
console.log(KICKS.filter((k) => k[0] < 13));
