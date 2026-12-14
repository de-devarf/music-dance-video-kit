// Boot, and the frame function the renderer calls.
import * as THREE from "three";
import { Film, defaultPost } from "./post.js";
import { World } from "./world.js";
import { Overlay } from "./overlay.js";
import { buildShots } from "./shots.js";

const Q = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight;
const FPS = 30;
const SAMPLES = parseInt(Q.get("k") || "32", 10);
const DCAM = Q.get("dcam") ? Q.get("dcam").split(",").map(Number) : null;   // debug camera override
const SHUTTER = parseFloat(Q.get("shutter") || "0.5") / FPS;     // 180 degrees

try {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance", stencil: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.autoClear = false;
  document.body.appendChild(renderer.domElement);

  const film = new Film(renderer, W, H);
  const world = new World(renderer, W, H);
  const overlay = new Overlay(W, H);
  film.setOverlay(overlay.canvas);
  // The typeface must be in before anything draws text into a texture.
  await document.fonts.load('40px "Bebas Neue"');
  if (!document.fonts.check('40px "Bebas Neue"')) throw new Error("Bebas Neue did not load");
  const show = buildShots(world, overlay, Q);

  window.renderAt = async (t) => {
    const tc = t + 0.5 / FPS;                    // the frame shows the middle of its own interval
    const shot = show.shotAt(tc);
    const post = defaultPost();
    film.begin();
    for (let k = 0; k < SAMPLES; k++) {
      const ts = SAMPLES > 1 ? tc + ((k + 0.5) / SAMPLES - 0.5) * SHUTTER : tc;
      world.reset(ts);
      shot.fn(ts, world, k === 0 ? post : null);
      if (DCAM) Object.assign(world.cam, { pos: DCAM.slice(0, 3), target: DCAM.slice(3, 6), fov: DCAM[6], roll: 0, aperture: 0, shake: 0 });
      world.lens(k, SAMPLES);
      world.draw(film.sceneRT);
      film.accumulate(1 / SAMPLES);
    }
    const g = overlay.begin();
    post.overlay = show.overlay(tc, g, overlay, shot) !== false;
    post.seed = (Math.round(t * FPS) % 1024) / 1024 + 0.137;
    film.finish(post);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return "ok";
  };
  window.__info = { engine: "three", revision: THREE.REVISION, width: W, height: H, samples: SAMPLES, shots: show.list.map((s) => [s.name, +s.a.toFixed(3), +s.b.toFixed(3)]) };
  window.__ready = true;
} catch (e) {
  console.error(e);
  window.__error = String(e && e.stack ? e.stack : e);
}
