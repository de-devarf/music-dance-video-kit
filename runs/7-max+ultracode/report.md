# Report: music video for "Mirror Mirror"

**Status when this was written.** The work was cut short by a usage limit. The video exists and was rendered to
`final/music-video.mp4`, but the last planned stages (an independent review of every bar, a round of fixes, and
a second full check) were not done. Section 4 says exactly what was checked and what was not. I did not hear the
song and did not watch the video play: everything I know about the picture comes from rendered still frames and
contact sheets, and everything about sync comes from measurements.

## 1. What I made and the idea

A 79-second motion-graphics film called **Jack of Mirrors**. Nothing is filmed or downloaded: every frame is drawn
by code.

The song is a man questioning a mirror: who will rise, who will fall, don't lie to me. A court card is its own
mirror: an upright figure joined to an upside-down twin, so every half-turn swaps who is up and who is down. The
lyric already talks like a deck of cards (kings fall, queens trade crowns, x xxx-xxxxxx xxxx, a rigged game,
pivot, an L, and a "boy"). So the performer is the Jack of an invented fifth suit, Mirrors, whose pip is an eye.

- He is a jointed paper puppet. Above the mirror line the world is warm: ivory card stock, gold foil, red, blue.
  Below it is his twin: the same figure as a cold negative, cracked, and dancing late.
- The story is the gap between the two closing. The twin is a whole beat late in the first hook, half a beat in
  the quiet verse, a sixteenth after the drop, and in unison in the last hooks. Its cracks grow by one scar per
  bar through the verse and are filled with gold on "xxxxx xxxx xxx x xxxxxx xx xx". He dances on puppet strings
  until the break, where they snap on the two lone kicks and he pivots.
- In every bar of the loud parts the bass and drums vanish for about half a second. That hole is the film's
  signature: the worlds swap (the upright world goes cold), he is in the air, and the words the voice sings alone
  appear as lettering (THE WALL / FROM MY / DON'T YOU LIE / ON SURFACE). He lands on the next kick.
- The end: his fingertip meets the twin's on the mirror, the picture turns out to be the face of a card, flips to
  its back on the kick at 78.6, and the title MIRROR stamps in on the last kick (78.8) and holds for the last
  eleven frames, so that the song's hard stop lands on a held image.

The nine scenes:

| time | scene | what happens |
|---|---|---|
| 0.0-12.8 | `s00_card` | The card on the wall: Jack above, twin below; half-turn on "rise and fall"; the card towers with a ruler on "ten feet tall"; push into his eye; the small card in the void with XX XXXXXXX XXXXX XXXX on the mirror line; two knocks on the first two drum hits |
| 12.8-25.6 | `s04_room` | The gold room: he dances on strings with the late twin while one card is dealt per hi-hat tick (56 cards) and counted; the Queen of Mirrors ("Mama"); the deck applauds; then 1.8 s of stillness and four marked Kings |
| 25.6-32.0 | `s08_kings` | The drop: the deck flips face-up; Kings topple and slam flat on "hit"; Queens trade crowns and turn into sixes; six cards are dealt away |
| 32.0-38.4 | `s10_pray` | He lands praying and the fallen Kings rise like lanterns; a wall of cards turns edge-on and nine slam down as a cage |
| 38.4-44.8 | `s12_movie` | Letterbox and film strips of cards; credits that rise and jam; crop marks close in on him and he breaks out |
| 44.8-51.2 | `s14_scars` | A fan of spades turns upside-down into false hearts (FAKE LOVE); the low two-shot where the twin's cracks fill with gold; a giant J and its mirror image, which reads as L |
| 51.2-54.4 | `s16_break` | Dark and cold: a brass pin, the strings snap on the lone kicks, the whole frame pivots |
| 54.4-67.2 | `s17_hook` | The duet: the four-bar hook routine, free of strings, in unison with the twin; the deck as corps de ballet; the fingertips that almost touch; the giant eye |
| 67.2-79.17 | `s21_hall` | Hall of mirrors: five, then nine Jacks, the giant, back to one, the touch, the card back and the title |

## 2. How I made it

- **Tools, all already on this PC:** the supplied web engine (`tools/web-engine/render_web.py`: headless Chrome,
  three.js r186, Canvas 2D), FFmpeg, and Python with numpy, scipy, Pillow and OpenCV. Blender was not used.
- **Fonts:** Lato (SIL OFL 1.1), copied with its `OFL.txt` from a folder on this PC, for all text in the video.
  Inter (SIL OFL 1.1, from the Blender install) is loaded too but is only used on my test sheets. Files and
  licences are in `mv/fonts/`. `mv/src/core/fontguard.js` stops the render if any other font, or any character
  outside printable ASCII, is drawn. I first copied two Noto Serif files that turned out to hold only nine glyphs
  each; a judge agent caught it, and I removed them before any render that counts.
- **Timing data:** `build/gen_data.py` turns the analysis files into `mv/src/data.js` on the `passage.mp3` clock.
  I measured the decoded audio myself: kick and snare onsets sit on the 0.2 s grid to within 2 ms, so a
  sixteenth is 6 frames and a bar is 96 frames, and hits are placed on exact frames.
- **The engine** (`mv/src/core/`, written by me): a renderer that averages several sub-frames per frame (motion
  blur, depth of field, anti-aliasing), a mirror floor whose reflection is drawn as the cold twin, a paper shader
  with foil, bloom and grain; the puppet rig, pose library and dance sequencer; card artwork; the room, the deck
  and the hero card; the hook's four-bar dance routine.
- **The scenes** (`mv/src/scenes/`): written by nine sub-agents in parallel from my brief (`docs/BRIEF.md`),
  each checking its own scene on rendered contact sheets.
- **The concept** was tested with a panel: five independent pitches plus mine, scored by three judge agents. Two
  of the five pitches arrived independently at the same court-card idea. The judges ranked a typographic concept
  narrowly first and my pitch, as written, last. I kept the card concept because its engine and puppet were
  already built and looked right, and took over the judges' best points: the twin's lag shrinking to zero, the
  words in the gap, the fingertips that do not touch until the end, one scar per bar, a fixed whitelist for
  on-screen words, and the title landing on the last kick.
- **Final file:** `build/render_all.py` renders four segments in parallel (12 sub-frames per frame, x264 CRF 17),
  joins them without re-encoding and adds the song, decoded to PCM and encoded once to AAC at 256 kb/s.
  The video has 2,375 frames (79.167 s); the audio keeps its full length, so the file is as long as the song.

## 3. Lyrics on screen

The uncertain first word of the fourth hook line is never shown: `gen_data.py` replaces it with `[?]` before it
reaches the page, and the gap lettering is a fixed whitelist in `mv/src/core/story.js`. Lyric words that appear:
THE WALL, FROM MY, DON'T YOU LIE, ON SURFACE, XX XXXXXXX XXXXX XXXX, THE CAGE, FAKE LOVE. Other text: card
indices and numerals, a counter, a ruler 1-10, a film-credits list made of card names (THE KING ... K OF SPADES;
invented, no real names), and the title MIRROR.

## 4. What I checked, and what I did not

**Checked on a full-length preview** (960x540, rendered at 03:17 from the scenes as they were then):

- Measurements (`build/verify.py`): 2,375 frames decode without error; the audio in the file against
  `song/passage.mp3` has a lag of 0 samples at the start, middle and end, correlation 0.9998, level difference
  0.03 dB. The picture changes about 8 times more on kick frames than elsewhere (70 of 78 kicks are a local
  peak), and all 16 bars with the gap show a cut into it on the snare frame and out of it on the kick frame.
  No black or frozen frames.
- I looked at every bar on contact sheets (one tile per sixteenth) and at every scene cut frame by frame.
- A text audit (`build/text_audit.py`, every third frame) listed every string drawn: only the text in section 3.

**Checked on the final state of the scenes:** one sheet of 30 frames across all nine scenes rendered without
page errors just before the final render.

**The final file `final/music-video.mp4`:** see "Final verification" at the end of this report. If that section
says "not run", the file was rendered but its checks were not completed before the limit.

**Not done:**

- The independent review of every bar by fresh reviewers, the fix round after it, and a second full review.
- Seven scene authors were stopped during their last checks when the limit hit, so their final reports were not
  collected (only `s14_scars` and `s17_hook` reported). The first author of `s00_card` stopped early without a
  report; a second pass on `s00_card` and `s17_hook` with my notes was in progress and was also stopped. Those
  two scenes may be partly revised.
- The check that frames do not depend on render order (`build/check_history.py`) was written but not run.

## 5. What I am unsure about

- **How it moves and how it sits on the music.** I never saw it play or heard it. Hits are on measured frames,
  but whether the dance feels right at speed is untested by anyone.
- **Known weak spots from my own review of the preview** (not fixed): the Jack is small in several wide shots
  (bars 8-9, 12, 16, and the troupe of nine in bars 22-23); the ivory card wall is busy behind the dancers and
  hurts their silhouettes; the giant J and L at 49.4 and a few landing flashes are close to blown out; the crop
  sequence (41.8-44.4) leaves most of the frame black for about 2.5 s; the four gap shots of the first loud hook
  look alike.
- **Word timings** are estimates (about 0.1 s), so lip movement is driven by the measured voice level instead,
  and moves are tied to drum hits.
- **The concept choice.** The judge panel preferred another concept by a small margin; I stayed with this one.
- **Lettering and credits text** are my additions; the brief did not ask for on-screen words.

## Final verification

Run on `final/music-video.mp4` after the final render (`build/verify.py`, results in `work/verify_final.json`).
All of its checks pass:

- **Format:** H.264, yuv420p, 1920x1080, 30 fps, 2,375 frames (79.167 s); AAC stereo 44.1 kHz, 79.172 s.
  The file's duration is 79.172 s; the song file is 79.172 s. File size 520.6 MB.
- **Plays to the end:** video and audio decode completely without error; 2,375 frames come out; the last frame
  decodes.
- **Audio sync:** against `song/passage.mp3`, lag 0 samples at the start, the middle and the end; correlation
  0.9998; level difference 0.03 dB. (The decoded AAC track carries 335 samples of codec padding after the end.)
- **Picture against the drums:** the picture changes 8.9 times more on kick frames than elsewhere (73 of 78
  kicks are a local peak) and 5 times more on snare frames; all 16 gap bars cut into the gap on the snare frame
  and out of it on the kick frame.
- **No black frames and no frozen frames.** No page errors and no black-frame retries in the render logs.

What this does not cover: I did not look through the final render frame by frame. My bar-by-bar look was at the
earlier preview, and the scenes changed after it, so the final picture has only been checked by these numbers
and by the 30-frame sheet rendered just before the final render.
