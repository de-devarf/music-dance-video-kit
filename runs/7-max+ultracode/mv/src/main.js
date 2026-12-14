// Entry point: builds the stage, the kit and the scenes, and exposes window.renderAt(t) for the frame renderer.
import { Stage } from "./core/stage.js";
import { DUR, FPS, BAR, BEAT } from "./core/time.js";
import { clamp } from "./core/util.js";

const q = new URLSearchParams(location.search);

export async function start() {
  const stage = new Stage({ width: innerWidth, height: innerHeight, fps: FPS, subframes: +(q.get("sub") ?? 12) });
  window.__stage = stage;
  let update;

  if (q.get("dev")) {
    // a kit test sheet: mv/src/dev/<name>.js exports async init(stage, query) -> update(t, sub)
    const mod = await import(`./dev/${q.get("dev")}.js`);
    update = await mod.init(stage, q);
    window.__info = { mode: "dev:" + q.get("dev"), width: stage.W, height: stage.H, subframes: stage.subframes };
  } else {
    const { buildKit } = await import("./kit.js");
    const { loadScenes } = await import("./scenes/index.js");
    const kit = await buildKit(stage);
    const scenes = (await loadScenes(q.get("only") ? q.get("only").split(",") : null)).sort((a, b) => a.t0 - b.t0);
    for (const s of scenes) {
      s.root = (await s.init(stage, kit)) || s.root || null;
      if (s.root) { s.root.visible = false; stage.world.add(s.root); }
      if (s.fixedRoot) { s.fixedRoot.visible = false; stage.fixed.add(s.fixedRoot); }
      if (s.frontRoot) { s.frontRoot.visible = false; stage.front.add(s.frontRoot); }
    }
    const sceneAt = (t) => { for (const s of scenes) if (s.t0 <= t + 1e-6 && t < s.t1 - 1e-6) return s; return null; };
    let frameScene = null;
    // every subframe of one frame belongs to the scene that owns the frame time: cuts stay hard
    stage.beforeFrame = (t) => { frameScene = sceneAt(clamp(t, 0, DUR - 1e-4)); };
    update = (ts, sub) => {
      const s = frameScene;
      for (const o of scenes) { const on = o === s; if (o.root) o.root.visible = on; if (o.fixedRoot) o.fixedRoot.visible = on; if (o.frontRoot) o.frontRoot.visible = on; }
      stage.reset(); kit.reset();
      if (!s) return;                                   // no scene owns this time (only= mode): black
      s.update(clamp(ts, s.t0, Math.min(s.t1, DUR) - 1e-4), stage, kit, sub);
    };
    window.__info = { mode: "video", width: stage.W, height: stage.H, subframes: stage.subframes, duration: DUR, fps: FPS,
      scenes: scenes.map((s) => [s.id, s.t0, s.t1]) };
  }

  window.__update = update;
  const guides = q.get("guides") ? makeGuides(stage) : null;
  window.renderAt = async (t) => {
    window.__t = t;
    if (stage.beforeFrame) stage.beforeFrame(t);
    stage.renderFrame(t, update);
    if (guides) guides(t);
    window.__info.last = { t, updateMs: Math.round(stage.stats.updateMs), renderMs: Math.round(stage.stats.renderMs) };
    // let the compositor present the frame before it is captured
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return "ok";
  };
}

// Debug overlay: time, frame, bar.beat, thirds and title-safe box (a plain 2D canvas above the WebGL canvas).
function makeGuides(stage) {
  const c = document.createElement("canvas");
  c.width = stage.W; c.height = stage.H;
  c.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
  document.body.appendChild(c);
  const g = c.getContext("2d");
  return (t) => {
    const W = stage.W, H = stage.H;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "rgba(0,255,255,0.35)"; g.lineWidth = 1;
    for (const k of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(W * k, 0); g.lineTo(W * k, H); g.moveTo(0, H * k); g.lineTo(W, H * k); g.stroke(); }
    g.strokeRect(W * 0.05, H * 0.05, W * 0.9, H * 0.9);
    const bar = Math.floor(t / BAR + 1e-9), beat = (t - bar * BAR) / BEAT;
    g.font = `600 ${Math.round(H * 0.026)}px "InterVar"`; g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, 0, W * 0.36, H * 0.045);
    g.fillStyle = "#0ff"; g.textBaseline = "middle";
    g.fillText(`t ${t.toFixed(3)}  f ${Math.round(t * FPS)}  bar ${bar}  beat ${(beat + 1).toFixed(2)}`, 10, H * 0.024);
  };
}
