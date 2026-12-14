// The scene list. Each scene owns a time range [t0, t1) on the passage clock; exactly one is active per frame and
// every boundary is a hard cut on a bar line. A scene is a module in this folder with a default export:
//   { id, t0, t1, init(stage, kit) -> THREE.Group (its root; added to stage.world), update(t, stage, kit) }
// Query "only=<id>[,<id>]" loads just those scenes (the frame is black outside their ranges) - use it while
// working on one scene so that other scenes cannot break your render.
export const SCENE_FILES = ["s00_card", "s04_room", "s08_kings", "s10_pray", "s12_movie", "s14_scars", "s16_break", "s17_hook", "s21_hall"];

export async function loadScenes(only = null) {
  const out = [];
  for (const f of only || SCENE_FILES) {
    try { out.push((await import(`./${f}.js`)).default); }
    catch (e) { console.error(`scene ${f} failed to load: ${(e && e.stack) || e}`); if (only) throw e; }
  }
  return out;
}
