// Entry point: sets up the renderer, loads the song data and exposes window.renderAt(t).
import * as THREE from 'three';
import { loadSong, FPS } from './song.js';
import { Pipeline, POST_DEFAULTS } from './post.js';
import { Show } from './show.js';
import { Studio } from './studio.js';

const Q = new URLSearchParams(location.search);

export async function boot() {
  const W = innerWidth, H = innerHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.body.appendChild(renderer.domElement);

  await loadSong();
  await Promise.all([document.fonts.load('100px "Bebas Neue"'), document.fonts.load('600 40px "Inter"')]);

  const pipe = new Pipeline(renderer, W, H);
  const show = Q.get('mode') ? new Studio(renderer, pipe, W, H, Q) : new Show(renderer, pipe, W, H, Q);
  await show.init();

  const SS = Number(Q.get('ss') || 16);           // sub-frames per frame
  const SHUTTER = Number(Q.get('shutter') || 0.5) / FPS;
  // sub-pixel offsets (Halton 2,3) so the sub-frames also anti-alias
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

  function renderFrame(t) {
    pipe.begin();
    for (let k = 0; k < SS; k++) {
      const tk = t + ((k + 0.5) / SS) * SHUTTER;
      const jx = halton(k + 1, 2) - 0.5, jy = halton(k + 1, 3) - 0.5;
      show.renderSub(tk, t, jx, jy, halton(k + 1, 5), halton(k + 1, 7));
      pipe.accumulate(1 / SS);
    }
    const p = show.post(t);
    pipe.overlayTex = show.overlayTexture(t);
    pipe.finish(p, Math.round(t * FPS));
  }

  window.renderAt = async (t) => {
    renderFrame(t);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return 'ok';
  };
  window.__info = { engine: 'three', revision: THREE.REVISION, width: W, height: H, ss: SS };
  renderFrame(0);
  window.__ready = true;
}
