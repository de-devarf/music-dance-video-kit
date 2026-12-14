import { ENV, ENV_RATE } from "file:///C:/Users/User/Documents/Music Video Runs/F/project/mv/src/data.js";
const names = Object.keys(ENV);
console.log(names, ENV_RATE);
const row = (name, a, b, step) => { let s = name.padEnd(6); for (let t = a; t < b - 1e-9; t += step) s += " " + (ENV[name][Math.round(t * ENV_RATE)] ?? 0).toFixed(2); return s; };
for (const [a, b] of [[0, 3.2], [3.2, 6.4], [6.4, 9.6], [9.6, 12.8]]) {
  let h = "t     "; for (let t = a; t < b - 1e-9; t += 0.1) h += " " + t.toFixed(1).padStart(4); console.log(h);
  for (const n of ["bass", "vox", "other", "drums"]) console.log(row(n, a, b, 0.1));
}
console.log("vox 0..0.3 @10ms:", Array.from({length: 30}, (_, i) => ENV.vox[i].toFixed(2)).join(" "));
console.log("bass 10.0..10.5 @10ms:", Array.from({length: 50}, (_, i) => ENV.bass[1000 + i].toFixed(2)).join(" "));
console.log("bass 11.1..11.8:", Array.from({length: 70}, (_, i) => ENV.bass[1110 + i].toFixed(2)).join(" "));
console.log("bass 11.9..12.8:", Array.from({length: 90}, (_, i) => ENV.bass[1190 + i].toFixed(2)).join(" "));
