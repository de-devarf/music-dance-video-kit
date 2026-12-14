export const meta = {
  name: 'mv-fix',
  description: 'Fix round: one author per scene verifies the reviewers\' findings and the director\'s notes on fresh renders, fixes what is real, and re-checks',
  phases: [
    { title: 'Fix', detail: 'one author per scene: verify each finding, fix, re-render, check' },
  ],
}

const ROOT = 'C:\\Users\\User\\Documents\\Music Video Runs\\F\\project'
const byScene = (args && args.byScene) || {}
const best = (args && args.best) || []

const REPORT = {
  type: 'object',
  properties: {
    scene_id: { type: 'string' },
    items: {
      type: 'array',
      description: 'one entry per director\'s note and per reviewer finding, in the order given',
      items: {
        type: 'object',
        properties: {
          item: { type: 'string', description: 'short name of the note / finding (with its time)' },
          status: { type: 'string', enum: ['fixed', 'refuted', 'partly', 'not_done'] },
          detail: { type: 'string', description: 'what you saw when you checked it, what you changed, and which render shows the result' },
        },
        required: ['item', 'status', 'detail'],
      },
    },
    other_changes: { type: 'array', items: { type: 'string' } },
    final_sheets: { type: 'array', items: { type: 'string' } },
    known_issues: { type: 'array', items: { type: 'string' }, description: 'defects still visible in your final sheets, honestly' },
    self_score: { type: 'number', description: '0-10' },
  },
  required: ['scene_id', 'items', 'other_changes', 'final_sheets', 'known_issues', 'self_score'],
}

const COMMON = `You are a senior motion designer and creative coder finishing ONE scene of a music video that will be delivered to a client as an official music video. The scene exists and is in the rendered film; independent reviewers and the director have gone through the render and have notes. Your job: check each note on a fresh render, fix what is real, and leave the scene clearly better - without breaking what already works.

PROJECT FOLDER: ${ROOT}   (run every command from this folder)

READ FIRST: docs/BRIEF.md (the idea, the music, the kit, the rules, the cut list, then your scene's section), your scene's files in mv/src/scenes/, and the kit sources they use (mv/src/core/*.js are short and commented; mv/src/kit.js).

THINGS IN THE KIT YOU CAN RELY ON
- Before every scene update main.js calls stage.reset() and kit.reset(): camera, post, mirror, twin, and every shared object (jack, jackB, room and its parts, hero) are back at neutral; deck.base() restores each card's own face, tint, gain, opacity, scale and mesh. Nothing carries over between scenes or frames.
- Fonts: only "LatoBlk" (900), "LatoBold" (700), "LatoReg" (400), "LatoLight" (300), "InterVar". core/fontguard.js stops the render on any other font or on a non-ASCII character drawn as text.
- room.set(): the gap lettering is laid out as the whole phrase and the words appear in place (no jumping); for frontal shots it is fitted into the frame automatically as long as the scene leaves room.type.group where room.set() put it. If you move or scale room.type.group yourself, you own its framing: the WHOLE phrase must be inside the frame.
- Card backs stay dark in the cold look. leapPose(pose, lp, { squash: false }) skips the hip squash. Card has a tint setter. Puppet canvases are drawn after update() with the final camera (close-ups stay sharp unless a clone is on screen).

HOW TO SEE YOUR WORK (you cannot watch video or hear the song; you judge rendered images with the Read tool)
  python -X utf8 build/sheet.py --query "only=<id>&sub=4" --range <t0> <t1> 0.2 --cols 4 --tile 480 --out work/<id>/<name>.png          (a tile every sixteenth)
  python -X utf8 build/sheet.py --query "only=<id>&sub=4" --range <a> <b> 0.0333 --cols 6 --tile 320 --out work/<id>/<name>.png        (every frame)
  python -X utf8 tools/web-engine/render_web.py mv --query "only=<id>&sub=12" --stills <t>,<t> --out work/<id>/<new folder>            (full resolution; a NEW folder each time)
A line "[page error] ...", "[page exception] ..." or "page failed: ..." is a JavaScript error in the scene: fix it.
The film as reviewed is final/music-video.mp4, rendered from the code as it is now. Its sheets are in work/review_final/ (bar_NN.png: a tile every sixteenth; gap_NN.png: every frame around the gap; cuts.png), and you can pull any frame from it without rendering:
  python -X utf8 build/grab.py --times 27.0 --out work/<id>/before          python -X utf8 build/grab.py --strip 26.3 27.2 --out work/<id>/before_land.png
Use these as your "before".

HOW TO WORK
1. For every director's note (and reviewer finding, if any): look at it first (the "before" frames, or a fresh render). If it is not real, or is a deliberate rule of the film (the twin being late, the cold swap in the gap, hard cuts on bar lines), mark it refuted and say what you saw. Do not "fix" things that are not broken.
2. Fix what is real, most important first. After each group of changes render and LOOK. Check that you did not break a neighbouring moment.
3. Then look at your whole scene once more as a demanding art director who did not make it, and fix the worst thing you see that the notes did not mention.
4. When done: render ONE contact sheet per bar of your scene (work/<id>/fix_final_*.png, 0.2 s steps, sub=4), a frame-by-frame strip of your first 6 and last 6 frames, and two or three full-resolution stills (sub=12) of the moments you changed most; look at them; fix what you find; then report.

BUDGET - this matters. You have about 45 minutes. Every image you open stays in your working memory and makes each later step slower, so be economical:
- open at most about 30 images in total; prefer one sheet of many small tiles over many single stills; never open the same image twice;
- at most three render-look-fix rounds, then the final check;
- keep contact sheets at --tile 480 with at most 16 tiles, and frame strips at --tile 320 with at most 24 frames;
- if a note would need a rebuild of the scene, do the simplest change that makes the shot read, and say so.

RULES
- You may write ONLY your scene's files (mv/src/scenes/<id>.js and <id>_parts.js), dev pages mv/src/dev/<id>_*.js, and work/<id>/. Eight other authors are working on the other scenes right now: do not touch core/, kit.js, main.js, scenes/index.js, build/, docs/, final/ or their files.
- Stateless: update(t) is called several times per frame with slightly different t, in any order; everything is a pure function of t (no Math.random, no Date, no counters or caches that depend on what was rendered before). A cache keyed on its inputs is fine.
- Never show the uncertain first word of the fourth hook line. Only the lettering the brief allows; keep text spelled exactly.
- Hits are frame-exact: a sixteenth is 6 frames; an impact is fully visible on the hit's own frame.
- Keep your time range and the first / last frame the cut list demands.
- Do not make the scene slower to render than it is.`

const NOTES = {
  s00_card: `1. 10.8-11.0: the word EVERY shows as a garbled, half-drawn or flipped shape for a few frames while it appears (see work/review_final/bar_03.png, tile 10.8). Every word of XX XXXXXXX XXXXX XXXX must cut in cleanly on its time, complete and upright, with its reflection under the line.
2. 3.2-4.6 (twin on top): the first cracks must be seen creeping over the twin (story.cracks(t) rises 0 -> 0.25 between 3.3 and 4.6). Check at full resolution around 4.4; if they are too faint at this size help them (a glint running along them, a little more weight).
3. 7.7-8.6: he points down at the mirror line on "lie"; the twin's fingertip arrives from below 0.8 s later; the tips stop either side of the line and do NOT touch. The gap between them must be unmistakable (a clear sliver of the gold line between two fingertips), because the last shot of the film pays it off. Check a strip of 7.6-8.7.
4. 8.6-9.3, the push into the eye: check every frame. No frame may be a soft, upscaled card texture or an unreadable smear; the hand-over to the big eye drawing must be clean; the tiny twin in the pupil must be clearly a figure.
5. "ten feet tall" (5.2-6.4): the ruler numerals must be readable and the count must reach 10 on "tall" (6.18); the Jack's raised arms stay inside the picture.
6. Gold = bass: on the bass rests (about 0.95-1.36, 4.2-4.6, 7.2-7.8) the gold visibly dims and comes back; gentle but visible on a sheet.
7. Last frame (frame 383, t 12.767): post.fade exactly 1 with fadeColor [1.0, 0.78, 0.42]: it must match the first frame of the next scene (see cuts.png).`,
  s04_room: `1. 23.8-25.6, the silence: check a frame strip - nothing may move except the slow push, the dimming light and the four red marks arriving on 24.8, 25.0, 25.2, 25.4 (no bounce, no nod, no card settling, no dust swirl that reads as rhythm).
2. Bar 4 (12.8-16.0): he is small (about a quarter of the frame height) for the whole bar; let the push arrive at a FULL shot (figure plus his whole reflection filling most of the frame height) by about 14.4.
3. Keep everything else: the counter with tally marks, Mama leaning in and her STOP, the applause, the collapse into the cone of light.`,
  s08_kings: `1. THE DROP, frame 768 (t 25.6): it must be the strongest single frame of the film and read at once: check frames 766-772 as a strip. On frame 768 the picture should already be the new shot at full gold with the deck visibly turning face-up (faces by frame 770 at the latest), not a washed-out glow over card backs.
2. Separation: ivory King and Queen cards stand in front of an ivory card wall, and the Jack (ivory, red, gold) in front of both. Take the wall down while props and dancer are in front of it (card gain about 0.5-0.6 and a little more depth of field), so that the stepping-out cards and the Jack are the brightest, sharpest things in frame. Check bar 9 (the four Queens) especially.
3. The Jack's pose hits (27.6, 28.0, 28.4, 30.8, 31.6): on those frames he must read (FULL shot or closer, clean silhouette).
4. The crown that lands on his head (27.6-28.4): make sure it reads as a deliberate gag on a strip (it lands, he reacts, it is gone on a hit), or remove it.`,
  s10_pray: `1. 33.4-35.2, the fallen Kings rising like lanterns: in the film they cross the frame as blurred, overexposed streaks. Make them rise slowly and gracefully, glowing but with the card art readable, staying in frame long enough to be understood (they are the image of "X xxxx xxxx xxx xxxx").
2. Keep the cage: the edge-on wall, THE CAGE lettering, the bars slamming down in front of him, his hands on the bars, the light dying in two steps.`,
  s12_movie: `1. Bar 12 (38.4-41.6): he is small between the film strips and the credit roll is small. Come closer (he should be about half the frame height inside the letterbox), let the credits be larger and clearly behind him, readable as a credit roll (two columns, small caps).
2. 44.0-44.3: the frame is almost entirely black while the mattes shut to a slit; keep that to a few frames and make the rip at 44.4 an event on its own frame.
3. Keep the crop sequence as it is now (the dimmed room behind the crop window, the read-out, the cold twin in the window, the break-out).`,
  s14_scars: `1. 49.4-50.8, the giant J and its mirror image L: they are close to clipping (large blown-out areas, strongest on the reflections). Bring the gain down so the letterforms keep their shape and their foil character; they must read as letters first (J on the right, its mirror image reading as L on the left).
2. 46.2-47.2: FAKE LOVE as a red die-cut in the warm world: keep it, but it must be the same letterform and spacing as the cold lettering of the gap (so it reads as the same words changing world), fully inside the frame, and gone cleanly on a hit.
3. 50.6-51.2: the card blocks toppling: no dithered half-transparent ghosts; the last frame (51.167) is a clean bare gold room with the Jack on four strings.`,
  s16_break: `1. 51.2-52.7: the figure is small in a mostly black frame for a second and a half. Start closer (the upright cold twin on his four strings at least 40 % of the frame height, the warm Jack hanging below him in the floor) and keep tightening; the strings and the pin must read.
2. The two lone kicks (52.8 and 53.6): check each on a strip - the string snap, the warm world slamming back for the length of the 808 (about 11 frames), the camera step. Each must be unmistakable on its own frame.
3. 53.97-54.4, the pivot: the last frames must read as the whole world turning about the pin (not as an unreadable smear); the final frame is mid-turn, a hair before the landing that opens the next scene.`,
  s17_hook: `1. THE FOUR GAP SHOTS (55.2, 58.4, 61.6, 64.8): each needs its own composition in which the hanging twin is at least a third of the frame height and the lettering is big, complete and inside the frame. Bars 17 and 19 have been reworked; bars 18 (FROM MY) and 20 (ON SURFACE) still need theirs. In the bar-19 shot the first letter of DON'T is cut off by the left edge of the frame (work/review_final/bar_19.png, tiles 61.6-62.0): the WHOLE phrase must be inside the frame in every frame of the gap.
2. The face-up card wall competes with him in FULL and WIDE shots. Take it down there (card gain about 0.55-0.7, a little more depth of field) so that he is the brightest, sharpest thing in frame.
3. The ruler (60.0-60.8): numerals 1-7 lose contrast against ivory cards; put it against a dark or gold part of the frame or take the cards behind it down.
4. Landing kicks (55.8, 59.0, 62.2, 65.4): the deck must not flash its BACKS (eyes) before the reveal at 62.8.
5. 62.8-63.1: he is tiny and smeared in the widest shot while he rises. Solve it (let him rise before the cut, or make the wide shot about the deck turning and the eye opening with him already standing).
6. Last frames (67.0-67.2): a deliberate composition - finger to lips, head snapped away, the room going quiet; the shut giant eye not cropped by the frame edge.`,
  s21_hall: `1. THE TROUPE SHOTS (67.2-75.6): five and then nine small figures in gold mirror-arches in front of the busy ivory card wall: the frame is too busy and the dancers do not carry it. Take the card wall right down or out (card gain about 0.3-0.45, or turn the deck edge-on / to its dark backs away from the hits), add depth of field, bring the camera closer so that each figure is at least a fifth of the frame height, and make the dancers and their arches the brightest things in frame. The cold gap frames (blue figures in their arches under the lettering) already read well: aim for that clarity in the warm frames.
2. 72.4-73.6, the giant: he and the ruler must read at once as "ten feet tall" (ten units against the troupe's one).
3. THE END (76.8-79.17): protect it. Check frames 2335-2374 as strips: the touch on 78.2 (frame 2346), the reveal that the picture is a card, the flip on 78.6 (frame 2358), the title on 78.8 (frame 2364), then a dead hold: frames 2364-2374 identical apart from foil shimmer and grain. MIRROR is spelled correctly, and its reflection is the same word flipped top-to-bottom.`,
}

const SCENES = ['s00_card', 's04_room', 's08_kings', 's10_pray', 's12_movie', 's14_scars', 's16_break', 's17_hook', 's21_hall']

const fmt = (list) => (list && list.length)
  ? list.map((f, i) => `${i + 1}. [${f.severity}, ${f.category}, ${f.t0.toFixed(2)}-${f.t1.toFixed(2)} s, from ${f.reviewer}] ${f.what}\n   evidence: ${f.evidence}\n   suggested fix: ${f.fix}`).join('\n')
  : '(the reviewers reported nothing for this scene)'

phase('Fix')
const reports = await parallel(SCENES.map((id) => () =>
  agent(`${COMMON}

YOUR SCENE: ${id}

DIRECTOR'S NOTES
${NOTES[id]}

REVIEWERS' FINDINGS for this scene (independent reviewers who did not make it; verify each before acting)
${fmt(byScene[id])}

BEST MOMENTS OF THE FILM according to the reviewers (protect the ones in your scene)
${best.map((b) => `- ${b.reviewer}: ${(b.best_moments || []).join(' | ')}`).join('\n')}`,
    { label: `fix:${id}`, phase: 'Fix', schema: REPORT, effort: 'xhigh' })
    .then((r) => r || { scene_id: id, failed: true })
))
log(`fix round: ${reports.map((r) => `${r.scene_id}${r.failed ? ' FAILED' : ` ${r.self_score}/10`}`).join(' | ')}`)
return { reports }
