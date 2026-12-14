# Work folder

Everything that makes `final/music-video.mp4`. Nothing here was downloaded.

| Path | What it is |
|---|---|
| `page/index.html`, `page/js/` | The video itself: a web page that draws any frame from its time `t` (`window.renderAt(t)`). |
| `page/songdata.json` | Timing data the page reads (built by `scripts/build_songdata.py`). |
| `page/fonts/` | Bebas Neue and Inter, each with its licence file (SIL Open Font License 1.1). |
| `scripts/build_songdata.py` | Builds `songdata.json` from `song/report.json`, `song/envelopes.json` and the decoded audio. |
| `scripts/final_render.py` | Renders all 2,375 frames in chunks, joins them, encodes H.264, adds the song as AAC. |
| `scripts/verify.py` | Measured checks on the final file (writes `verify.json`; its printed output is `verify.txt`). |
| `scripts/playcheck.py` | Plays the final file to the end in headless Chrome, muted (writes `playcheck.json`). |
| `scripts/draft.sh`, `stills.sh`, `strip.sh`, `sheet.py` | Low-resolution drafts and contact sheets used for review. |
| `audio/passage.wav` | `song/passage.mp3` decoded to PCM (sample 0 = time 0). |
| `review/` | Pictures that were looked at. `final-sheet-*.jpg` (4 frames per second) and `final-last-frame.png` come from the delivered file. The pose sheets and rehearsal strips come from the debug stage during authoring; a few poses changed afterwards. |
| `tmp/` | Temp folder for the browser while rendering (empty). |

## The page (`page/js/`)

| File | Role |
|---|---|
| `main.js` | Renderer set-up; each frame is 16 sub-frames across a 1/60 s shutter (motion blur, anti-aliasing, lens blur). |
| `song.js` | Song clock: 75 BPM grid (1 beat = 24 frames), drum hits, measured envelopes. |
| `rig.js` | Skeleton solver: pose values to bone transforms (two-bone IK for legs, direction-based arms). |
| `body.js` | The dancer's faceted body, the gold-seam (kintsugi) shader, eyes, mirror facets. |
| `choreo.js` | Pose library, keyed timelines on the beat grid, groove layer, follow-through. |
| `floor.js`, `mirror.js` | Tile floor (flip, drop, ripple, gold veins) and planar reflections. |
| `props.js` | Gold wall, chess kings and queens, coins, cage, hearts, shards, beams, rays, glass pane, signs and words. |
| `overlay.js` | 2D graphics: title, credits, crop tool, impact flashes. |
| `post.js` | Accumulation, bloom, streak, grade, grain, letterbox, kaleidoscope. |
| `show.js` | The direction: sets, lights, cameras and cuts for every moment of the song. |
| `studio.js` | Debug stage only (pose sheets, rehearsal strips, motion audit). Not in the video. |

## Rebuild

Run from the project folder. The full render takes about 16 minutes on this PC.

```bash
python -X utf8 work/scripts/build_songdata.py
python -X utf8 work/scripts/final_render.py --ss 16 --workers 2
python -X utf8 work/scripts/verify.py
python -X utf8 work/scripts/playcheck.py
```
