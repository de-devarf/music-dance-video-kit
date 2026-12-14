# "Mirror Mirror" music video - director's brief for scene authors

This is the working brief for everyone who writes a scene. Read all of it once, then your own scene section again.

## 1. What we are making

A 79.172 s music video (1920x1080, 30 fps), motion graphics only, drawn entirely by code and rendered frame by
frame as a pure function of time. Title of the film: **Jack of Mirrors**.

**The idea.** The song is a man questioning a mirror: who will rise and who will fall, don't lie to me. A court
card is its own mirror: an upright figure joined to an upside-down twin, so every half-turn swaps who is risen and
who is fallen. The lyric already lives in a deck of cards (kings fall, queens trade crowns, x xxx-xxxxxx xxxx, a hit,
a rigged game, pivot, an L, and a "boy" - the Jack). So:

- The performer is the **Jack of Mirrors**: a jointed paper puppet (a jumping jack) from a deck with a fifth suit,
  Mirrors, whose pip is an eye.
- **The mirror is a horizontal line.** Above it is the WARM world: ivory card stock, stamped gold foil, red, blue.
  Below it is the **twin**: the same figure as a COLD negative (navy stock, silver lines), cracked, and late.
  In the first hook the line is the waist of a court card; from the verse on it is a mirror floor in a gold
  art-deco room and the twin is his reflection, joined to him at the feet.
- **The story is the gap between him and the twin closing.** The twin dances late: a whole beat (hook 1), half a
  beat (quiet verse), a sixteenth (after the drop), then in unison (final hooks). The twin's cracks spread through
  the verse and are filled with gold on "xxxxx xxxx xxx x xxxxxx xx xx" (kintsugi). He dances on puppet strings
  from 12.8 until the break, where they snap on the lone kicks and he pivots. In the final hooks he wears the gold
  seams himself and the two dance as one. Last image: his fingertip meets the twin's on the mirror, the frame flips
  over to the card back, and the title stamps in.
- **Gold = bass.** In every bar of the song the bass and drums vanish for about half a second after beat 2, and the
  voice is alone. That hole is the film's signature: the worlds SWAP (the upright world goes cold, the reflection
  goes warm) and the Jack is IN THE AIR. He takes off on the snare, hangs through the hole, and lands on the kick:
  rise and fall, once a bar. Because the floor is a mirror, the twin drops away beneath him and they come apart at
  the feet, then slam back together on the kick.

**The look.** Flat printed paper standing in a real 3D space: die-cut card pieces with an ivory margin and a soft
contact shadow, gold foil that glints and blooms, a black void, a gold-line art-deco room with a sunburst, a mirror
floor, drifting gold dust, shallow depth of field, real motion blur. Look at these reference renders before you
start (use the Read tool on them):

- `work/probe/close/still-0000.000.png` (Jack, King, Queen), `work/probe/close/still-0001.000.png` (their twins, gilded)
- `work/probe/cards/still-0001.000.png` (court cards), `work/probe/cards/still-0000.000.png` (the deck)
- `work/probe/lib/still-0000.000.png`, `still-0001.000.png`, `still-0002.000.png` (every named pose)
- `work/probe/s04/still-0015.200.png` and `work/sheets/s04_c.png` (the reference scene in the gold room)

## 2. The music, exactly

All times are seconds on the `passage.mp3` clock. Measured on the audio: every kick and snare sits on the 0.2 s
grid to within 2 ms, so at 30 fps **a sixteenth is 6 frames, a beat (0.8 s) is 24 frames, a bar (3.2 s) is 96
frames**, and bar k starts at 3.2*k. Bars count from 0. `at(bar, beat)` gives seconds (beat 0..4, fractions allowed).

| bars | time | part | what plays |
|---|---|---|---|
| 0-3 | 0.0-12.8 | HOOK 1 | voice + bass + faint keys, NO drums. Bass notes at bar+0.0, +1.4, +2.0, +2.6; bass rests ~bar+0.95..1.36. 10.2-11.2: bass and keys gone, voice alone. Two lone kicks: 11.2, 12.0 (first drums of the song). |
| 4-7 | 12.8-25.6 | VERSE A | the quietest part. Hi-hats on sixteenths (every 0.2 s), snare on beats 2 and 4 (bar+0.8, bar+2.4), no kick, faint bass. All hits stop at 23.8: 1.8 s without drums. |
| 8-15 | 25.6-51.2 | VERSE B | 25.6 = THE DROP (+7 dB): kick and heavy 808. Every bar: KICK +0.0, SNARE +0.8, **GAP +0.8..+1.4** (drums and bass gone, voice alone), KICK +1.4, KICK +2.0, SNARE +2.4, KICK +2.8. Bar 14 is thinner (no snares; bass out 45.2-46.2 and 47.2-47.6). |
| 16 | 51.2-54.4 | BREAK | drums and bass gone from 51.2. Lone kicks at 52.8, 53.6 and 54.4 (= the hook downbeat). Each lone kick carries about 0.37 s of 808. |
| 17-20 | 54.4-67.2 | HOOK 2 | the loudest part: the verse-B pattern plus snare ticks at bar+1.6, +1.8 and +3.0. |
| 21-24 | 67.2-79.17 | HOOK 3 | the same. The audio STOPS DEAD at 79.172, mid-line, at full level. Last hits: kick 78.2, snare 78.4, kick 78.6, kick 78.8. Last frame is 2374 (t = 79.133). |

Lyric line and word times are in `LINES` (`core/time.js`), accurate to about +-0.1 s:
tie moves to beats and hits, use word times only to order things.

**Text on screen.** `[?]` is a word nobody is sure of: it must never appear as text. The only lyric words that may
appear as lettering are the ones the voice sings alone in the gaps of the hooks - THE WALL / FROM MY / DON'T YOU LIE /
ON SURFACE - plus THE CAGE (bar 11), FAKE LOVE (bar 14), and XX XXXXXXX XXXXX XXXX in bar 3. `room.set()` shows
the gap words automatically as big silver lettering above the dancer (see `Room.set` in `core/world.js`). Other allowed text: card indices and numerals, the end title MIRROR, and
what your scene section names. No running subtitles, no artist name, no invented slogans.

**Fonts.** Only the open-licensed files in `mv/fonts/`: `"LatoBlk"` (weight 900 - the display face of the film:
big lettering, card indices, the title), `"LatoBold"` (700), `"LatoReg"` (400), `"LatoLight"` (300; elegant in
wide-tracked capitals) and `"InterVar"` (any weight). `layer.text()` defaults to LatoBlk. There is no serif.
Text may contain printable ASCII only; draw symbols (suits, eyes, arrows) as vector paths (`drawSuit`).
`core/fontguard.js` stops the render with an error if any other font or character is drawn.

## 3. The kit (read the files: they are short and fully commented)

`mv/` is the page. Everything is ES modules; three.js r186 is imported as `"three"`.

| file | what you get |
|---|---|
| `mv/src/core/util.js` | `clamp lerp span remap smooth ease.* springBounce decay ring hash rng noise1 fbm1 keys mixHex rgba` |
| `mv/src/core/time.js` | `at(bar, beat) barOf tInBar barPhase beatPhase`, hit lists `KICKS SNARES HATS`, `since until count pulse kick snare hat`, `tick(t) tickCount(t)` (the steady sixteenth ticks of verse A: use these, the detected `HATS` have holes), `gap(t) gapEnv(t) GAP_BARS`, `env vox bass loud`, `LINES wordT wordAt lineAt` |
| `mv/src/core/stage.js` | the renderer: `stage.cam` `stage.post` `stage.mirror` `stage.twin` `stage.world` `stage.fixed` (read the header) |
| `mv/src/core/paper.js` | `PAL` (palette), `Layer` (a sheet with a 2D canvas), `Card`, `Swarm`, `solidMaterial/solidMesh`, `canvasTexture/makeCanvas` |
| `mv/src/core/rig.js` | the pose format (READ THE HEADER: angle conventions), `REST fullPose mixPose withPose mirrorPose solve` |
| `mv/src/core/puppet.js` | `drawPuppet(g, pose, opts)` and the `Puppet` class (`set`, `world`, `clone`) |
| `mv/src/core/choreo.js` | `POSES` library, `P combine`, `dance(keys)`, `groove`, `perform`, `reach` (arm IK), `lipsync blink featherLag`, `leap leapPose` |
| `mv/src/core/cards.js` | `drawSuit suitPath paintCourtCard paintPipCard paintBack paintCard cardTexture makeAtlas` |
| `mv/src/core/set.js` | `makeDecoWall makeFloorRays makeBeam makeDust Strings` |
| `mv/src/core/world.js` | `Room`, `Deck`, `HeroCard` (the shared instances are `kit.room`, `kit.deck`, `kit.hero`) |
| `mv/src/core/hookdance.js` | `hookDance(B, { last })`: the hook's four-bar signature routine (used by S17 and S21) |
| `mv/src/core/story.js` | `twinLag(t) cracks(t) gild(t) selfSeams(t) stringOn(i,t) STRING_CUT gapWords(bar) gapTextAt(t) FALLEN_KINGS` |
| `mv/src/kit.js` | the shared objects: `kit.jack kit.jackB kit.room kit.deck kit.hero kit.back kit.card(key) kit.use(obj, root)` |
| `mv/src/scenes/_reference/s04_shadow.js` | **a complete small scene. Start by reading it.** |

Things people get wrong:

- **A scene is stateless.** `update(t, stage, kit)` is called 4-32 times per frame with slightly different `t`
  (motion-blur subframes), in any order, for any frame. Compute everything from `t`. No counters, no "previous
  value", no `Math.random()`, no `Date`. Use `hash(i, seed)` / `rng(seed)` for randomness.
- `stage.reset()` and `kit.reset()` run before every `update`: camera, post, mirror and twin start from defaults,
  and every shared kit object is back at neutral (origin, no rotation, scale 1, visible, opacity and gain 1, no
  tint); `deck.base()` restores each card's face, tint, gain, opacity and scale. So set what you need every time
  (`room.set`, `deck.base`, `jack.set`, `jack.group.position`, `hero.paint`, visibility): nothing carries over.
- **Mirror floor:** `stage.mirror.enabled = true`. Everything in your root is then drawn twice: flipped below
  y = 0 as the reflection (in the twin look), and upright. Keep all objects at y >= 0. Things that lie ON the
  floor: `layer.show("upright")`. `stage.mirror.gain` = brightness of the reflection (0.5), `stage.mirror.balance`
  0..1 moves brightness from the upright world to the reflection.
- **The swap:** `stage.twin = gap(t)` in every bar that has the gap. While it is 1 the upright world is cold and the
  reflection is warm; the upright figure is then the TWIN drawing (its own lagged pose, its cracks).
- **Gold is a key colour.** Paint with `PAL.gold` and the pixel becomes foil. Do not use gold-ish colours for
  anything else; `PAL.goldDeep` is the flat dark gold. `PAL.kintsugi` is the seam key: never paint with it yourself.
- **Ink on black is invisible** in the warm world and bright silver in the cold world (that is how the wall
  lettering works). Light things on the black void need ivory, gold, red, blue or white.
- **Layers:** `new Layer(stage, { w, h, pxW, pxH, mode })`. Inside `layer.draw((g) => ...)` units are world units,
  origin at the sheet centre, **y up**; use `layer.text()` for upright text. `mode: "cutout"` (default; hard-edged
  paper, depth-correct), `"alpha"` (soft / translucent; drawn after cutouts, no depth write), `"add"` (light).
  Build Layers in `init`, redraw them in `update` only when their content changes (cache a key), because a redraw
  uploads the whole canvas.
- `jack.set()` records the pose; the canvases are drawn after your `update()` returns, when the camera is final
  (close-ups are re-fitted to the camera and stay sharp, unless a clone of the puppet is on screen).
- **The puppet's sheet** is 3.6 x 3.6 around him (x +-1.8, y -0.45..3.15 from his floor point). Travel by moving
  `jack.group`, jump with `jack.group.position.y`. `turn: 180` shows his card back.
- **Pose angles** (rig.js header): L/R are SCREEN left/right. Arms `[shoulder, elbow, wrist]`: shoulder 0 = down,
  90 = out to its own side, 180 = up; elbow + bends further up/out, elbow - bends in across the body.
  Check your poses on a sheet; `reach(pose, "R", x, y, bend, handDeg)` puts a wrist exactly where you need it.
- `dance(keys)`: a pose is REACHED at its key time `t` (put `t` on the hit) and held; `in` is the travel time
  before it. Use `in: 0.07-0.1` for snaps on kicks, `0.15-0.2` for normal moves, `0.4+` for legato.
- **Forward shutter:** frame n shows the interval [n/30, n/30 + shutter]. A change scheduled exactly at a hit time
  is fully visible on the hit's own frame. Make impacts instantaneous AT the hit (then decay), not eased across it.

## 4. Scene contract and workflow

Your scene is one file `mv/src/scenes/<id>.js` with a default export:

```js
export default {
  id: "s08_kings", t0: at(8), t1: at(10),          // active for t0 <= t < t1 (bar lines)
  init(stage, kit) { const root = (this.root = new THREE.Group()); /* build your own props */ return root; },
  update(t, stage, kit) { /* set camera, post, mirror, twin, room, deck, jack, props - all from t */ },
};
```

You may add ONE helper file `mv/src/scenes/<id>_parts.js` if your scene gets long. **Do not edit anything else**:
not `core/`, `kit.js`, `main.js`, `scenes/index.js`, `build/`, other scenes, or `docs/`. Eight other authors are
working in the same folder at the same time. If the kit lacks something, build it inside your scene (you can
import anything from `core/`), and say what you missed in your final report.

Render only your own scene with the query `only=<id>`:

```bash
# from the project folder
# contact sheet: many moments of your scene in one image (960x540 tiles; sub=4 is quick)
python -X utf8 build/sheet.py --query "only=s08_kings&sub=4" --range 25.6 28.8 0.2 --cols 4 --tile 480 --out work/s08_kings/bar8.png
# frame-by-frame strip of a fast moment (every frame: step 0.0333)
python -X utf8 build/sheet.py --query "only=s08_kings&sub=4" --range 26.3 27.2 0.0333 --cols 7 --tile 270 --out work/s08_kings/land.png
# full-resolution stills for a close look at detail
python -X utf8 tools/web-engine/render_web.py mv --query "only=s08_kings&sub=12" --stills 25.6,27.0 --out work/s08_kings/stills
```

Then LOOK at the images with the Read tool. You cannot watch video; you judge motion from sheets and strips.
Add `&guides=1` to a query to burn in time / bar / beat and a safe-area box. Put all your output under
`work/<id>/`. A page error is printed by the sheet tool as `[page error] ...` - read it.

How to work: build the scene in passes. (1) Blocking: camera, set, the Jack's key poses on the right hits, the
vignette's main beats - render a sheet of the whole scene at sixteenth steps and check it against your section.
(2) Timing: strips around every hit; the impact must be on the hit's frame. (3) Polish: easing, overlap,
secondary motion, light, depth of field, small details that reward a second look. (4) A critical review of your
own sheets as if someone else made them: composition (is the eye led to the right place, is the frame balanced,
is anything cut off or floating), legibility at a glance, no dead frames (something should always be alive:
bounce, dust, drift, foil shimmer), no accidental overlaps, nothing below the floor, the cold swap in every gap,
brightness (not blown out, not murky), and continuity at your first and last frame (see the cut list).
Iterate until you would be proud to put your name on it.

Rules of the film (all scenes in the room, bars 8-15 and 17-24):

1. **Every bar has the leap.** `const lp = leap(t); stage.twin = gap(t); jack.group.position.y = lp.lift;` and
   `leapPose(pose, lp)`. He crouches before the snare, takes off ON the snare (bar+0.8), hangs, lands ON the kick
   (bar+1.4). The gap is a held tableau: whatever is in motion around him is suspended in the air (top of its
   arc) while he hangs, and comes down with him on the kick.
2. **The kick at bar+1.4 is the punch line** of the bar: the landing, a thud (`stage.post.shakeY`, a zoom punch,
   a bloom pulse, the floor ripple that `room.set` draws by itself, the deck's hop that `deck.base` does by itself)
   and the bar's image arriving. The lyric puts its key word there: hit 27.0, six 30.2, pray 33.4, credits 39.8,
   love 46.2, flaws 59.0 and 71.8.
3. **Pose hits** on kick +0.0, kick +2.0, snare +2.4, kick +2.8 (and the hook's ticks at +1.6, +1.8, +3.0).
   Between hits he holds the pose and grooves (`perform(d, t, { bounce, rate, nod })`); he never drifts.
4. **He sings**: `perform()` opens his mouth with the measured voice level. Keep it.
5. **Twin**: `twinPose` = the same performance `twinLag(t)` seconds earlier; `cracks(t)`, `gild(t)`; from 54.4
   `selfCracks/selfGild = selfSeams(t)`.
6. **Strings** (bars 4-16): four gold strings from wrists, cap and chest up into the dark, while `stringOn(i, t)`.
7. **Camera**: every scene boundary is a hard cut on a bar line, so start on a clearly different shot from the
   previous scene's last one. Inside a scene cut only on a bar line, a kick or a snare. Always a little drift
   (`fbm1`). Shot sizes that work (fov 34): WIDE z = 13-15 (whole room, both card blocks), FULL z = 8-10 (figure
   and his whole reflection), MEDIUM z = 5-6.5, CLOSE z = 2.5-3.5. The Jack is 2.0 tall, the floor line is y = 0.
   Use `aperture` 0.02-0.06 with `focus` on the Jack for depth. Keep his whole silhouette inside the frame on
   every pose hit unless the shot is deliberately tight.
8. **Light**: warm frames live around exposure 1; let foil bloom but do not flood the frame. The cold frames in
   the gap should be visibly darker and quieter: dim the wall (`gain: 0.25`) so that the lettering and the twin
   carry the image.

## 5. The cut list (first and last frames must match this)

| scene file | time | bars | first frame | last frame |
|---|---|---|---|---|
| `s00_card` | 0.0-12.8 | 0-3 | the hero card fills the frame height on a black wall; the Jack is already singing | a gold flash: `post.fade = 1`, `fadeColor = [1.0, 0.78, 0.42]` at 12.8 |
| `s04_room` | 12.8-25.6 | 4-7 | the same gold flash, fading out in 0.25 s to the WIDE gold room; Jack on strings | 1.8 s of stillness; slow push on the Jack hanging limp; 56 gold backs; MEDIUM |
| `s08_kings` | 25.6-32.0 | 8-9 | DROP: WIDE, every card flips face-up, max gold | the sixes are dealt away; Jack shrugs |
| `s10_pray` | 32.0-38.4 | 10-11 | MEDIUM on the Jack, shrug | the cage of cards snaps back to the walls |
| `s12_movie` | 38.4-44.8 | 12-13 | letterbox slams in; film strips | black mattes ripped away |
| `s14_scars` | 44.8-51.2 | 14-15 | spade cards fan out behind the Jack | the card blocks fall away; bare room, Jack on strings |
| `s16_break` | 51.2-54.4 | 16 | dark, cold, bare room; Jack alone on four strings | the world mid-turn, a hair before the landing |
| `s17_hook` | 54.4-67.2 | 17-20 | the landing: full gold room, deck face-up, Jack free, gold seams, unison twin | finger to lips; heads snap outward |
| `s21_hall` | 67.2-79.17 | 21-24 | a row of five Jacks | the card back with the title MIRROR, held |

## 6. Scenes

### S00 `s00_card.js` - bars 0-3 (0.0-12.8) - THE CARD ON THE WALL

No drums: everything is legato, eased, and rides the bass notes (bar+0.0, +1.4, +2.0, +2.6) and the words. This is
a court card arguing with its own lower half. Use `kit.hero` (the live card: Jack upright on top, the twin
upside-down below) on a black wall; no mirror floor. The Jack sings (set `mouth` from `lipsync(t)` in the pose);
the twin repeats every move `twinLag(t)` = 0.8 s later (pass the lagged pose as `lowerPose`). Only waist-up poses
matter. A little dust and a soft pool of light on the wall keep the void alive.

- **Bar 0 (0.0-3.2)** "Xxxxxx, xxxxxx xx xxx xxxx, xxxx xx xxx xxx' xxxx xxx xxxx". Frame 0 is already the full
  image (no fade-in): the card hangs on the wall filling about 90 % of the frame height, slowly pushing in. The
  card is "the xxxxxx xx xxx xxxx": a thin gold nail-and-wire or a small cast shadow may sell that. 0.0 and 0.22
  ("Mirror, mirror"): the Jack looks down at the line and his two hands come up. Bass rest 0.95-1.36 ("the wall"):
  the gold dims for that moment (`stage.uniforms.uFoilGain.value` down to ~0.25, exposure a touch down) - the
  first, gentle statement of gold = bass. 1.5-2.4 "xxxx xx xxx xxx'": he presses both palms down on the mirror
  line; 0.8 s later the twin's palms press up to meet them. 2.4-3.2 "rise (2.66) and fall (3.00)": the card makes
  ONE eased half-turn in its own plane (rotation.z 0 -> PI) so that at 3.2 the twin is on top.
- **Bar 1 (3.2-6.4)** "X'xx xxxx xxxxxxx xxxx xx xxxxx, xxxxx X'x xxxxxxxx xxx xxxx xxxx". 3.2-4.6: the twin is on
  top, and the first cracks creep over him (`cracks(t)` does this); the Jack, hanging upside-down below, pumps
  running arms (`runL`/`runR` arms) on 3.6, 4.0, 4.4. Bass rest 4.2-4.6 ("from my"): gold dims. 4.6 "flaws": the
  card whips back (rotation.z PI -> 2 PI in about 0.35 s, overshoot): Jack on top. 5.0-6.4 "xxxxx X'x xxxxxxxx xxx
  xxxx xxxx": the card towers. Camera drops low and looks up, the card grows (scale up to ~1.3), a thin gold ruler
  with ten ticks and small numerals rises beside the card and ticks 1..10 between 5.2 and 6.2, the Jack hits
  `proud` then arms straight up on "tall" (6.18).
- **Bar 2 (6.4-9.6)** "Xxxxxx, xxxxxx, xxx'x xxx xxx, X xxx xxx xx xx xx xxxx". 6.4: frontal again, normal size
  (cut or a quick settle). 6.5 and 6.96: `frame` then `frameR` (hands boxing his own face). 7.2-7.8 (bass rest,
  "don't you lie"): gold dims; on "lie" (7.72) he points straight down, fingertip to the mirror line; at ~8.5 the
  twin's fingertip arrives from below. They stop either side of the line: they do NOT touch (this pays off in the
  last shot of the film). 8.3-9.6 "X xxx xxx xx xx xx xxxx": a continuous push in to an extreme close-up of the
  Jack's eye. Draw that eye as its own large Layer (do not zoom into the card texture, it is too coarse): the
  almond eye, heavy upper lid and ink iris of the puppet's face, big; at "see" (9.00) a tiny upright twin (cold)
  stands in the pupil.
- **Bar 3 (9.6-12.8)** "[?] xx xxxxxxx xxxxx xxxx, xxxx xxxx xx xxx xxxxxxx". 9.84 "eyes": the tiny twin in the
  pupil opens its own eye / raises a palm. 10.24: bass and keys are gone, the voice is alone: hard cut to a WIDE
  where the card is small (about 30 % of the frame height) in the black; all gold is drained
  (`uFoilGain` -> 0.05); a silver hairline - the mirror line - runs across the whole frame through the card's
  waist. On it, word by word at their times, small-caps lettering in `PAL.silver`: XX (10.44) XXXXXXX (10.60)
  XXXXX (10.90) XXXX (11.30), with a faint flipped reflection under the line. **11.2 lone kick = a knock from
  inside**: the card jolts toward the camera (a scale punch that decays), the gold slams back on for the length
  of the 808 (about 0.4 s), and a star of fine silver cracks appears on the glass over the card (a Layer in front
  of it). **12.0 second knock**: bigger jolt, the cracks double. 12.2-12.8: the camera rushes into the upper
  picture of the card, toward the sunburst behind the Jack; `post.fade` rises to 1 with `fadeColor [1.0, 0.78, 0.42]`
  exactly at 12.8.

### S04 `s04_room.js` - bars 4-7 (12.8-25.6) - X XXXX XXXX XX XXXX

The reference scene `_reference/s04_shadow.js` is bar 4 of this scene: take it over and extend it. Quiet, ticking,
elegant: hats on every sixteenth, a snare on beats 2 and 4. `kit.room`, `kit.deck` (it deals one card per hat by
itself in `deck.base(t)`: 56 cards, the last lands on the last hat at 23.8), the Jack on four strings, twin half a
beat late. Movement style here: one small isolated move per hat tick (a forearm clicks one notch, a head snap, a
heel), and on each snare the strings yank him into a bigger jumping-jack shape. He is a puppet performing for the
deck. Start: the gold flash of the cut fades out over 0.25 s (`post.fade` 1 -> 0, same colour).

- **Bar 4 (12.8-16.0)** "Xxxxxxx xxxx xx xxxxxx xx x xxxx xxxx xx xxxx": WIDE establishing shot pushing in; the
  sunburst switches on (`rays` 0 -> 1 over the first second). Footwork duet with the late twin.
- **Bar 5 (16.0-19.2)** "Xxxxx xxxxx xx xx xxxxxxx xxxx xxx xxxxxxx X xxxx": the deal is a tally. Each landing
  card is counted: a numeral on the wall (`room.set(t, { words: { text: String(n), color: PAL.gold, size: 2.2 } })`,
  n = cards landed so far) ticks up on every hat, and his right forearm clicks one notch per tick like a counter.
  Snare 16.8: yank. On "told" (18.04) the numeral goes out.
- **Bar 6 (19.2-22.4)** "Xxxx xxxx, xxx, xxx'x xxxx xxxx xxxx xxx xxxxxxxx": Mama is the Queen of Mirrors. Her
  card (`deck.find("QE")`, already in the left block) leaves its slot at 18.4 ("Mama"), flies forward and grows
  (scale ~2.3) to stand face-up at his left shoulder, leaning toward him, by 19.2; she bobs gently on the hats.
  20.0 snare, "don't": her card snaps upright - a STOP. 20.8-22.4 "for applause" (21.20): the applause is the deck:
  `deck.base(t, { clap: k })` makes neighbouring cards lean together and clap on every hat; each clap tugs his
  strings (small arm jerks), and the snare at 21.6 yanks him into `jackOpen`: he is dancing for them.
- **Bar 7 (22.4-25.6)** "Xxx xxx xxxxxxx xxxxxx xxx xxxx x xxxxxxx xxxx": 22.4 the clapping stops dead; Mama
  turns face-down and returns to her slot by 23.2. Snare 23.2: last yank. 23.8: the last card lands on the last
  hat ("million"). **23.8-25.6: nothing moves.** No bounce, no nod, no hats. The strings go slack and he hangs
  limp (`hang` / `slump`), the sunburst dims to almost nothing, one cone of light on him, a very slow push in to a
  MEDIUM shot. The only events: on 24.8, 25.0, 25.2, 25.4 ("I seen kings") the four King cards (backs) are
  marked one by one with a thin red outline (a small Layer frame around each): the marked cards.

### S08 `s08_kings.js` - bars 8-9 (25.6-32.0) - KINGS FALL, QUEENS DEAL

THE DROP. On frame 768 (25.6) everything changes at once: cut to the WIDEST shot, the deck flips face-up (done by
`deck.base`), sunburst and beam at full, a hard shake and bloom, the Jack hits a big open pose, the camera starts
a slow advance. From here every bar follows the rules in section 4 (leap, swap, thud).

- **Bar 8 (25.6-28.8)** "X xxxx xxxxx xxxx xxxxx xxx x xxx xx x xxxx". 25.6: the four Kings (`KS KH KD KC`, the
  inner columns) are already striding out of the wall toward the front (scale ~1.5, standing on the floor either
  side of the Jack, facing the camera). "fall (25.82) quick (26.04)": they topple outward one per sixteenth at
  25.8, 26.0, 26.2, 26.4 (rotating about their bottom edge), their small gold crowns (a little Layer each, drawn
  like the King's crown) popping off upward. GAP 26.4-27.0: the Jack hangs; the Kings are frozen half-fallen
  (about 60 degrees), crowns at the top of their arc. **Kick 27.0 "hit"**: he lands, and the four Kings slam flat
  onto the mirror floor at `FALLEN_KINGS` (face up, a ripple each), crowns clattering down and bouncing away.
  Kick 27.6, snare 28.0, kick 28.4 ("queens" 28.52): pose hits; on 28.4 the four Queens (`QS QH QD QC`) step out.
- **Bar 9 (28.8-32.0)** "Xxxx xxxxxx xxxxx xxxxxx xxx x xxx-xxxxxx xxxx". 28.8: the Queens stand in front
  (scale ~1.5), two each side, a gold crown hovering over each. "trade (28.92) crowns (29.28)": the crowns lift
  off and cross to the other side, pair by pair. GAP 29.6-30.2: crowns frozen mid-crossing over the hanging Jack.
  **Kick 30.2 "six"**: he lands; each Queen spins once about its vertical axis and comes round as the SIX of her
  suit (swap the face texture at the edge-on moment: `card.face = kit.card("6S")` ...), the crowns drop and vanish.
  Kick 30.8 "-figure": two more cards join so that SIX cards stand in a row across the front. Snare 31.2 "deal"
  (30.98): the six are dealt away - they shoot off left and right in a fan, one per frame. Kick 31.6: Jack `shrug`.
  The fallen Kings stay on the floor through the whole scene (and into S10).

### S10 `s10_pray.js` - bars 10-11 (32.0-38.4) - PRAY / THE CAGE

- **Bar 10 (32.0-35.2)** "X xxx'x xxxxx xxxx, X xxxx xxxx xxx xxxx". MEDIUM shot, lower and closer. 32.0: `shrug`,
  palms up; the whole deck bows (every wall card tips its top about 10 degrees toward centre stage). GAP 32.8-33.4
  ("I just"): leap. **Kick 33.4 "pray"**: he lands in `pray`; in the mirror the twin prays too, so four flat hands
  point at the line. From 33.4 the four fallen Kings (lying at `FALLEN_KINGS`) rise slowly off the floor like
  lanterns, glowing (`card.gain` up to ~1.6), turning, drifting up and out of the top of frame by 35.2.
  Kick 34.0: head bows. Snare 34.4. Kick 34.8 ("one" 34.98): he raises one arm, one finger: ONE.
- **Bar 11 (35.2-38.4)** "Xx xxx xxx xxxxxxx xxxx xxx xxxx xxx xx xxxxx". 35.2 "mistake" (35.16): one Ace
  (`AS`) steps out of the wall and hangs crooked (tilted 9 degrees) with a thin red ring round it; the Jack's head
  snaps to it. GAP 36.0-36.6 ("the cage"; `room.set` shows THE CAGE on the wall by itself): while he hangs, every
  wall card turns edge-on (rotation.y = slot.ry + PI/2): the audience becomes thin vertical lines. **Kick 36.6**:
  he lands, and nine cards, edge-on and stretched tall (scale.y ~3.2), slam down in a row in FRONT of him
  (z about +1.1, x from -2 to 2): bars. He grips two of them (`reach` both wrists to bar positions).
  Kicks 37.0 and 37.2 ("grave" 37.00): the light dies in two steps (rays 1 -> 0.5 -> 0.12, beam off) and he
  crosses his arms on his chest (`cross`), head down: laid out. Fill 37.6-38.3 (snare 37.6, kicks 37.8/37.9,
  snare 38.25): the bars shake, then snap back out to their wall slots as cards; lights return on 38.25.

### S12 `s12_movie.js` - bars 12-13 (38.4-44.8) - THE MOVIE / THE CROP

- **Bar 12 (38.4-41.6)** "X'x xxxxxx xxxx x xxxxx, xxx xxx xxxxxxx xxxxx xxxx". **Kick 38.4**: the letterbox slams
  in (`post.letterbox` 0 -> 1 in 3 frames) and the two card blocks restack as two vertical FILM STRIPS left and
  right of the Jack: columns of cards (one above the other, slightly overlapping the frame top and bottom) with a
  row of small ivory sprocket squares down each side, the left strip running down and the right strip up, one card
  height per beat, stepping on the sixteenths. He stands in a spotlight in `frame` (hands as a viewfinder), then a
  star pose. GAP 39.2-39.8 ("but the"): leap. **Kick 39.8 "credits"**: he lands and a credit roll starts rising
  behind him: a tall Layer of two-column credits in small caps (cast: THE KING, THE QUEEN, THE BOY, THE SHADOW,
  MAMA, THE DECK, A MILLION ... played by card names such as K OF SPADES, Q OF MIRRORS, J OF MIRRORS, HIMSELF, 56
  CARDS - no real names). **Kick 40.4 "never roll"** (40.16-40.9): it jams. The roll and both strips judder up and
  down by a few centimetres on every sixteenth and get nowhere; his forearms, circling in a "roll it" gesture,
  stall between the same two positions. Snare 40.8, kick 41.2: the credits drop away, the strips fall back toward
  the walls, the letterbox opens.
- **Bar 13 (41.6-44.8)** "Xxxx xxx' xxxx xxx xxx xxx xxxxx xx xxx xxxx xxxx xxxxxxx". **Kick 41.6** ("crop" 41.42):
  four red crop brackets and a rule-of-thirds grid snap around him (screen-space graphics: a Layer in
  `stage.fixed` close to the camera, or one standing just in front of him), and black mattes push in from all four
  sides to a small window holding only his head and chest ("out the frame" 41.66-42.18). GAP 42.4-43.0 ("if you"):
  inside the window, the cold twin hangs. Kick 43.0. "lose (43.28) control (43.58)" - kicks 43.4 and 43.6: his
  limbs leave the grid: a broken, asymmetric pose (arms at odd angles, one knee in), the strings wrench him
  sideways (`tilt` 15-20), the crop window itself tilts 9 degrees. Snare 44.0: the mattes shut to a slit.
  Kick 44.4 ("Talk truth"): the mattes are ripped away off all four edges.

### S14 `s14_scars.js` - bars 14-15 (44.8-51.2) - FAKE LOVE / EVERY SCAR

Bar 14 is thinner than the others: no snares, and the bass is out 45.2-46.2 and again 47.2-47.6.

- **Bar 14 (44.8-48.0)** "Xxxx xxxxx, xxxx xxxx xx xxxx, xxx xxx xxxx xxxx xxxxxx xxxx xx xxx". **Kick 44.8**: he
  cups a hand to his mouth (megaphone); every spade card of the deck (`deck.where((k) => k.endsWith("S"))`) flies
  out of the wall and fans behind him like a peacock's tail (an arc of upright cards, tops outward). "xxxx xxxx
  xx xxxx" (44.9-45.6): the fan bristles. GAP 45.6-46.2 (the long hole; `room.set` shows FAKE LOVE on the wall):
  he hangs, and every spade card of the fan turns upside-down in its own plane (rotation.z += PI): an upside-down
  spade is a heart with a stem. **Kick 46.2 "louder"** (46.32): he lands; the false hearts flush red (material
  tint toward red) and swell 1.4x, and on kicks 46.8 and 47.6 they swell again (1.7x, 2.0x), crowding the frame,
  clapping against each other in pairs. 47.2-47.6 (second hole, "Every scar" 47.24): the hearts drop away.
- **Bar 15 (48.0-51.2)** "Xxxxx xxxx xxx x xxxxxx xx xx, xxxxx X xxx x xxxxxxxx xx xx / I ain't perfect". The
  kintsugi bar. **Kick 48.0**: cut to a LOW two-shot: camera almost on the floor (y ~0.06) looking level, so the
  mirror line runs across the middle of the frame and the Jack above and the twin below are the same size - the
  court-card composition in 3D. Raise the reflection (`mirror.gain` ~0.9). Through this bar `gild(t)` fills the
  twin's cracks with gold: let them glow (`stage.uniforms.uFoilGain` 1.3). GAP 48.8-49.4 ("every L"): leap: the
  two figures part at the feet. **Kick 49.4 "learning"**: he lands; two giant letters stand on the wall either
  side of him: a gold J on the right and, on the left, the same glyph mirrored left-to-right (which reads as an
  L) in cold silver: J mirrored is L. (One Layer; draw the J with `LatoBlk`, the left one through
  `g.scale(-1, 1)`.) Kicks 49.8, 50.0: the letters pulse. Snare 50.4 "ain't perfect" (50.56): `shrug` into
  `proud`. Kicks 50.6 and 50.8: the left card block, then the right, topples backward and is gone (tip over and
  fade), leaving the bare room for the break.

### S16 `s16_break.js` - bar 16 (51.2-54.4) - PIN AND PIVOT

"X xxxx xxx xx xxx X xxxxx xx / Xx xxx xxxx xxxxxx, xxxx X'x xxxxx xxxxx". Drums and bass are gone from 51.2: this
is the longest hole in the song, so the cold world is sustained: `stage.twin = 1` from 51.2 (the upright figure is
the cracked, gilded twin; his reflection the warm Jack), room dark (`rays` ~0.1, `gain` ~0.2, beam low and cold),
no deck (`deck.base(t, { visible: false })`), four taut gold strings the only bright lines. FULL shot, slowly
tightening. The pose language: a puppet testing his strings - he pulls down against them, they pull back.

- 51.36 "pin": a brass pin (a small Layer: gold disc with a highlight) stabs into the floor at his feet, dead
  centre, with a tiny ring. Its point is the pivot of everything that follows.
- "xxx X xxxxx xx" 51.66-52.14, "Xx xxx xxxx xxxxxx" 52.26-53.0: he drags both arms down, the strings quiver
  (a small `noise1` on the string tops), he looks up along them.
- **Lone kick 52.8**: the two wrist strings SNAP (`stringOn` turns them off; show the loose ends whipping up and
  away for a few frames). For the length of the 808 (52.8-53.17) the warm world slams back (`stage.twin = 0`,
  gold on) and the camera jumps a step closer; then cold again. His arms drop free; he staggers into a crouch.
- **Lone kick 53.6** ("pivot" 53.38): the last two strings snap. Warm again for 53.6-53.97, camera a step closer.
  He drops to `floorTouch`: his right palm lands on the floor at the pin.
- 53.97-54.4: cold. THE PIVOT: the whole frame turns about the pin (`stage.cam.roll` 0 -> PI, accelerating,
  reaching about 0.95 PI on the last frame), so the twin swings up toward the top. The cut to S17 at 54.4 is
  the landing.

### S17 `s17_hook.js` - bars 17-20 (54.4-67.2) - THE DUET

The centrepiece: the most dance of the film. Loudest part. Full gold room at maximum, the deck face-up as corps
de ballet, no strings, the Jack wearing his gold seams (`selfCracks/selfGild: selfSeams(t)`), the twin in unison
(lag 0). **Kick 54.4 is the landing of the pivot**: start on the impact - hard shake, bloom, ripple, the whole
deck jumping. Follow the rules of section 4 in every bar (leap, swap with wall lettering, thud). Give the deck
choreography of its own on top of `deck.base`: on snares a flip wave runs through the wall (cards turn once
about their vertical axis, column after column, 2 frames apart); on the ticks at +1.6 and +1.8 rows hop in turn.
Use several shot sizes and cut on kicks and snares; go in close for attitude, wide for the leap.

The hook's signature routine already exists: `hookDance(at(17))` in `core/hookdance.js` (the director wrote it;
S21 dances the same routine with `hookDance(at(21), { last: true })`). See it with
`python -X utf8 tools/web-engine/render_web.py mv --query "dev=dancesheet&sub=1&from=54.4&to=57.6&step=0.2&cols=8" --stills 0 --out work/s17_hook/dance`.
Use it as it is (you may layer small additions on the pose it returns, e.g. `reach` a hand exactly onto the floor).
What the routine does, bar by bar, so that camera, deck and props can play with it:

- **Bar 17** "(Xxxxxx,) xxxxxx xx xxx xxxx, xxxx xx xxx xxx' xxxx xxx xxxx". +0.0 `frame` (hands box his face);
  +0.4 `frameR`. +0.8 leap; gap lettering THE WALL. +1.4 land `kingTut`-like hit. +1.6, +1.8 two forearm ticks.
  +2.0 `akimbo`. +2.4 `shrug` ("who gon'"). +2.8 "rise" (57.08): `tall` (on his toes, arms up, stretched).
  +3.0 "fall" (57.42): drop into `squat`.
- **Bar 18** "X'xx xxxx xxxxxxx xxxx xx xxxxx, xxxxx X'x xxxxxxxx xxx xxxx xxxx". +0.0, +0.2, +0.4, +0.6: running
  man (`runL`, `runR`, `runL`, `runR`). +0.8 leap; lettering FROM MY. +1.4 "flaws" (59.04): lands hiding his face
  (`coverEye` / forearms crossed). +2.0 "I'm standing": `proud`. +2.4 "ten" (60.10) and +2.8 "feet tall": `tall`
  in two steps, stretching (`stretch` 1.06 -> 1.12) while a gold ruler with ten ticks shoots up beside him and
  the camera drops low and looks up.
- **Bar 19** "Xxxxxx, xxxxxx, xxx'x xxx xxx, X xxx xxx xx xx xx xxxx". +0.0 `frame`, +0.4 `frameR`. +0.8 leap;
  lettering DON'T YOU LIE. **+1.4 "lie"** (62.12): he lands in a deep crouch pointing straight down
  (`floorTouch` with `hR: "point"`): his fingertip stops just above the floor, the twin's just below it. Not
  touching. Hold it; this is the image the last shot completes. +2.0 (62.8): he rises; "I can see (63.40) xx xx
  xx xxxx (64.24)": the eyes. From 62.8 a flip wave turns the whole deck to its backs - 56 eyes look at him - and
  on the wall a giant eye (`drawSuit(g, "eye", ...)` on a big Layer over the sunburst's hub, `open` 0 -> 1) opens.
- **Bar 20** "[?] xx xxxxxxx xxxxx xxxx, xxxx xxxx xx xxx xxxxxxx". +0.0: the eyes hold; he stands in `coverEye`
  then opens. +0.8 leap; lettering ON SURFACE. **+1.4 "every"** (65.34): he lands in `floorTouch`, palm flat on
  the mirror; then pat-a-cake with the floor: the palm lifts and slaps down again on 65.8 and 66.0 ("time"),
  each slap a ripple (`room.set` ripples on kicks by itself; add a small flash at the hand). +2.4 "even" (66.24):
  he stands, arms out level (`table`). +2.8 "no one" (66.84): finger to his lips (reach the right hand to the
  mouth, `hR: "point"`), head snaps away; the deck turns face-down in one move.

### S21 `s21_hall.js` - bars 21-24 (67.2-79.172) - HALL OF MIRRORS, AND THE END

"Mirror, mirror": add mirrors and one dancer becomes a troupe. The hook routine again
(`hookDance(at(21), { last: true })` from `core/hookdance.js`: bars 21-23 are the routine's first three bars, bar 24
is the film's ending - he lands with his fingertip on the mirror at 78.2 and stays), now multiplied. Use `kit.jack.clone()` for extra figures that show the same drawing (mirror every
second one with `scale.x = -1`), and `kit.jackB` (an independent second puppet, with its own clones) dancing the
same routine one sixteenth (0.2 s) EARLIER or LATER for a canon: A B A B A along the row makes every move ripple.
Clone shots must be medium or wide. Everyone leaps in the gaps (lift every clone the same way), everyone has a
twin in the floor. The room at maximum; the deck dances as in S17.

- **Bar 21 (67.2-70.4)**: kick 67.2: a row of five (x = -4.6, -2.3, 0, 2.3, 4.6). Routine bar 17. On "rise" /
  "fall" (69.86 / 70.22) alternate figures rise while their neighbours drop, then swap: a zigzag.
- **Bar 22 (70.4-73.6)**: kick 70.4: nine, in a wedge (lead at the front, four each side stepping back and out).
  Routine bar 18: nine running men. "ten feet tall" (72.4-73.4): behind the troupe a giant Jack (a clone at
  scale ~3.2, far back at z ~ -6) grows in three steps on 72.4, 72.6, 72.8 and stands ten times their height,
  arms up, with the gold ruler.
- **Bar 23 (73.6-76.8)**: routine bar 19. Gap 74.4-75.0: DON'T YOU LIE. **Kick 75.0 "lie"**: nine figures land
  pointing at the floor - nine fingertips and nine twins' fingertips, none touching. **Kick 75.6 ("I can")**: the
  extra mirrors were the lie: the clones slide into the lead and are gone in 4 frames. One Jack, one twin, the big
  room. Snare 76.0, kick 76.4: the camera steps in twice; the deck turns to its backs (56 eyes) and the giant eye
  on the wall opens.
- **Bar 24 (76.8-79.172)** - THE END. 76.8: MEDIUM-FULL on the Jack and his twin, eyes. Snare 77.6: the last leap.
  Gap 77.6-78.2: cold; lettering ON SURFACE; he hangs. **Kick 78.2 ("every" 78.12)**: he lands in `floorTouch`
  and this time his fingertip MEETS the twin's on the mirror: contact, a bright point and one clean ripple; cut or
  punch in close on the two hands (low camera, the line across the middle of the frame, gain up on the
  reflection so both hands are equal). Snare 78.4: the contact holds, the ripple spreads. **Kick 78.6 (frame
  2358)**: the whole picture flips over about the mirror line in 3 frames to the CARD BACK: a full-frame sheet
  with `paintBack`-style art (ink ground, gold foil lattice, the eye in its sunburst) - build it as one big Layer
  or Card whose face shows nothing and whose back fills the frame, rotating about the horizontal axis. **Kick
  78.8 (frame 2364)**: the title stamps in with a thud: the word MIRROR (`LatoBlk`, ivory, widely letter-spaced)
  above the eye and, below the eye, the same word upside-down as its reflection (flipped top-to-bottom) in
  `PAL.silver`. Then a dead hold to the last frame (2374, t = 79.133): only the foil shimmers. No fade. Xxx
  xxxxxxx xxxxx xxxx.
