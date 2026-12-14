# Report: "Mirror Mirror" music video

**Delivered:** `final/music-video.mp4`: 1920×1080, 30 fps, H.264 (High, yuv420p, BT.709), AAC stereo,
79.172 s, 107 MB. SHA-256 `79be6df2047b3e63c874ab98242256937402a6e0d4496a3e895ac24b3c34b676`.

I could not hear the song and I have not watched the video play. Everything below about the music comes
from the analysis files in `song/`; everything about the picture comes from still frames and frame strips
that I rendered and looked at.

## What I made and the idea behind it

A 3D motion-graphics video with one character: a white porcelain ball-jointed dancer with gold joints,
gold hands, a cap and a chain. Nothing is filmed and no artwork is imported; every shape is built in code.

The idea is one rule: **the reflection tells the truth.** The mirror stands in the middle of the frame, so
the picture is split in two. On the left is the man, flawless and proud. On the right is his reflection,
the same body but cracked, with pieces missing. In the first hook the reflection refuses to copy him. In
the verse he sees what pride and approval do to others, and his own cracks appear and fill with gold
(kintsugi). In the last hooks the two finally move as one, the mirrors multiply into a dance crew made of
his reflections, and on the last big kick he steps into the glass and the two halves become one figure.

| Time | Words | Picture |
|---|---|---|
| 0:00 | Xxxxxx, xxxxxx xx xxx xxxx | Over his shoulder into a gilt mirror: the reflection is cracked. |
| 0:01.5 | xxx xxx' xxxx xxx xxxx | Side view, glass edge-on. He rises off the floor; the reflection drops to one knee. |
| 0:03.3 | xxxxxxx xxxx xx xxxxx | He sprints away from the glass and gets nowhere; the reflection stands up and watches. |
| 0:05 | xxxxxxxx xxx xxxx xxxx | He swells to a giant; the reflection keeps his real size and looks up. |
| 0:06.5 | don't you lie | He jabs a finger at the glass. |
| 0:08.2 | X xxx xxx xx xx xx xxxx | One face, two halves: smooth with a gold eye, cracked with a cold eye. |
| 0:10 | (voice alone, then two kicks) | Title, the word and its mirror image. Each kick lights one half of a gold hall. |
| 0:12.8 | Xxxxxxx xxxx xx xxxxxx | He dances; his giant shadow on the gold wall dances a beat ahead of him and mirrored. |
| 0:15.2 | xxxxx xx xx xxxxxxx | Tally marks cut into the wall, three strokes on every hi-hat tick. |
| 0:18.4 | Mama said, boy | His shadow shrinks to a boy; a mother's shadow bends to him; a small light at his chest. |
| 0:21.6 | silence louder than a million | A chrome crowd applauds, then freezes; the hall goes dark and thousands of eyes stare. |
| 0:24.9 | kings fall quick | Giant porcelain chess kings topple, each landing on a kick; one falls at the camera as he runs. |
| 0:28.8 | queens trade crowns | Crowns lift off three queens and burst into coins; a counter runs to $250,000. |
| 0:32 | X xxxx xxxx xxx xxxx | Crane from above the fallen kings down to him kneeling. |
| 0:35.2 | cage … grave | Gold bars drop round him, a domed top slams on; the floor opens behind him with a headstone. |
| 0:38.4 | xxxxxx xxxx x xxxxx | Letterboxed film look; credits roll, jam and slide back. Every credit reads HIMSELF. |
| 0:41.6 | xxxx xxx xxx xxx xxxxx | A crop box closes on the picture twice and cuts him out of it. |
| 0:44 | xxxx xxxxx, xxxx xxxx xx xxxx | His word leaves as a gold ring and turns red at the crowd; they point, then send up hollow hearts. |
| 0:47.2 | xxxxx xxxx xxx x xxxxxx | Close on his body: cracks jump on the kicks, then fill with gold. |
| 0:50 | I ain't perfect | He and the reflection put a palm to the glass; the reflection's cracks turn gold too. |
| 0:52.3 | I'd still pivot | Three kicks: he turns from the glass to face us. |
| 0:54.4 | Hook | Duet across the glass, 11 shots: wide, over the shoulder into the mirror, feet, low angle, close. |
| 1:07.2 | Hook again | Six more reflections join; tracking shot, corridor of mirrors, crane up over a ring of eight. |
| 1:16.8 | last line | The extra reflections go out pair by pair; palms meet; on the last big kick the two merge. Title. |

The fourth hook line, whose first word is uncertain, is never shown or illustrated. The only words on
screen are the title, the credit labels with "HIMSELF", and the dollar counter.

## How I made it

- **Engine:** one web page (`src/`) drawn with three.js r186 from `tools/web-engine/lib`, rendered frame
  by frame with `tools/web-engine/render_web.py`. Every frame is computed from its time alone.
- **Song data:** `scripts/bake_data.py` turns `song/report.json` and `song/envelopes.json` into
  `src/js/data.js` on the `passage.mp3` clock (25,057 µs subtracted). The picture uses the 0.8 s beat
  grid, each kick, snare and hi-hat time, the word times, and the bass level.
- **Dancer:** rigid parts on a skeleton (`rig.js`). Legs are solved from foot positions so feet stay on
  the floor. 70 hand-written poses (`poses.js`) are keyed to beats (`dance.js`), with a bounce on
  every beat and slight lag between body parts. The reflection is the same figure in a mirrored copy of
  the world, so it can copy him exactly or do something else.
- **Look:** cracks and gold seams are a shader on the porcelain. The floor has a true reflection. Each
  frame averages 32 renders spread across the shutter time, which gives motion blur, soft focus and
  smooth edges. Bloom, lens streaks, grain and grade are my own post pass (`post.js`).
- **Music-driven light:** in the hooks the lights follow the bass level, so they drop out in the
  half-second gap the bass and drums leave in every bar, and the gold seams glow instead.
- **Review:** I had a second AI reviewer look at contact sheets cold. I acted on most of it: far more
  camera angles in the hooks, a cap and gold hands for a clearer silhouette, a less regular crack pattern,
  chrome instead of black for the crowd, plain orbs instead of crosses on the kings, a closed cage, a
  crane move on the prayer, a king falling toward the lens.
- **Output:** `scripts/render_full.py` renders three chunks in parallel (x264, CRF 19), joins them without
  re-encoding, and adds the song decoded to PCM and encoded once to AAC at 256 kb/s.
- **Font:** Bebas Neue, copied from this PC's fonts, with its licence at `src/fonts/OFL-BebasNeue.txt`.

## What I checked

`scripts/qc.py` on the delivered file; full output in `review/qc-output.txt`. All checks pass.

- **Format:** H.264 High yuv420p, 1920×1080, 30/1 fps, AAC 44.1 kHz stereo.
- **Length:** container 79.172 s against the song's 79.172 s. Picture is 2,375 frames (79.167 s), 5 ms
  shorter than the audio.
- **Plays to the end:** a full decode of picture and sound reads all 2,375 frames with no errors.
- **Audio in sync with the song file:** cross-correlating the file's audio against `passage.mp3` gives an
  offset of 0 samples over the whole length and in the first, middle and last 10 s separately.
  Correlation 0.99976, level difference −0.03 dB.
- **Picture on the beat:** at five hard hits the frame where brightness jumps is within one frame of the
  hit time in the analysis: +20, −13, +10, +15 and +15 ms.
- **Flashing:** at most 4 large brightness swings (2 flashes) in any one second.
- **By eye:** contact sheets of the delivered file every 0.5 s (`review/sheet-*.png`), both frames at
  every cut, the frames at the two chunk joins, and 10 fps strips of the dance.

## What I'm unsure about

- **Whether it feels in time.** Sync is to the analysis, whose own hit times carry a stated error of
  25–70 ms. Nobody has heard picture and sound together.
- **How the dance looks in motion.** I judged it from stills and strips. The poses are hand-written, not
  motion capture, so it may read as stiff or pose-to-pose, especially in the hooks.
- **Things I added that are not in the lyric.** "HIMSELF" as every credit, the $250,000 figure, the
  headstone, and the cap and chain are my choices. The title comes from the file name only.
- **Lines I read loosely.** "Xxx x xxx xx x xxxx", "xxxx xxx xx xxxxx" and "xxxxxx xxxx xx xxx" are not
  clear sentences. I showed kings falling, a cage and a grave, and hearts; the ape is not illustrated.
- **The crowd.** "They" are faceless chrome copies of his body. I chose chrome so they only reflect, but
  how that reads is a matter of taste.
- **Known rough spots.** The verse is still a run of lyric tableaux more than a continuous story. The
  gold-leaf wall can look like pixel tiles in close shots. Very fast hand moves show slightly stepped
  blur. A 40-degree view of the reflection ring (1:13–1:15) is busy before it resolves from above.
- **Flash safety.** My flash count is a rough self-check, not a certified photosensitivity test.
- **Font licence file.** The font was already installed without its own licence file. I wrote one from
  the copyright and licence statement stored inside the font, plus the standard OFL 1.1 text that ships
  with Blender on this PC.
- **File size.** 107 MB (about 10.8 Mb/s). Grain and dust make it costly to compress.

## Files

- `final/music-video.mp4`: the video.
- `report.md`: this report.
- `review/`: three contact sheets of the delivered file and the QC output.
- `src/`: the page that draws the video (`js/act1.js`, `act2.js`, `act3.js` hold the shots).
- `scripts/`: data bake, full render, QC, and the still/strip helpers I used for review.

To render again from the project folder: `python -X utf8 scripts/render_full.py` (about 17 minutes), then
`python -X utf8 scripts/qc.py`. Intermediate renders were deleted; `work/` and `build/` are recreated on
demand.
