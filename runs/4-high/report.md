# Report — "Mirror Mirror" music video

Deliverable: `final/music-video.mp4` — 1920×1080, 30 fps, H.264 yuv420p, AAC audio, 79.17 s
(2,375 frames), the whole of `song/passage.mp3`.

I could not hear the song and I never watched the video play. Everything about the music comes
from the data in `song/` and from measurements I made on the audio file. Everything about the
picture comes from looking at still frames and frame-by-frame strips.

## What I made and the idea behind it

A dance video with a story, all computer-drawn: 3D figures on a stage, with 2D graphics on a big
wall behind them and in front of the lens.

**The idea.** The song is a man questioning a mirror. So there are two dancers:

- **He** is black lacquer mended with gold seams — the flaws he says he has been running from are
  visible on him the whole time, and they glow.
- **His reflection** is flawless silver, with cold blue eyes.

The story is who gives way. The reflection starts as a copy, then stops copying; by the end the
two are equals, and the flaws have won: the last image is their palms meeting on a pane of glass
that cracks in gold.

**Scene by scene** (times in seconds):

| Time | Music | Picture |
|---|---|---|
| 0–12.8 | Hook, no drums | Title "MIRROR" with its mirror image, landing on the first two words. He stands at a tall mirror. "Rise and fall": the words rise and drop on the wall as his arm does. "My flaws": his gold seams flare. "Ten feet tall": the reflection grows to ten feet beside a ruler while he stays the same size. "Don't you lie": he points; the reflection drops the copy, tilts its head, folds its arms. "In my eyes": close on the reflection's eyes while the bass stops. The first two drum hits of the song crack the glass. |
| 12.8–25.6 | Quiet verse, hi-hats | "Xxxxxxx xxxx xx xxxxxx xx x xxxx xxxx xx xxxx": a gold hall; his shadow on the wall is a giant that drifts out of step with him and then dances its own mirror-image part. He counts regrets as tally marks, his hand hitting each stroke; the wall fills with them. "Xxx'x xxxx xxxx xxxx xxx xxxxxxxx": a bar code runs across the room and clapping hands rise from the bottom edge. "Silence": the hi-hats stop, the room goes dark, one cone of light. |
| 25.6–51.2 | Verse, full beat | One picture per line: five gold chess kings fall like dominoes; their crowns fly up and each one locks a digit of a six-figure number; a prayer in a shaft of light; one lit floor tile, a slip, and cage bars dropping round him; film perforations, letterbox and credits that start to roll and are yanked back; a crop box that squeezes him and slides off him; a "TRUTH" speech bubble stamped "HATE" and a flood of hollow hearts that break; his seams blazing, then four gold L blocks ("every L") dropping in to build a new mirror frame. |
| 51.2–54.4 | Break | Drums stop: the picture becomes a pinned photograph ("X xxxx xxx xx"). Three low hits: he pivots on each. |
| 54.4–67.2 | Hook, loud | The glass bursts on the downbeat. The reflection is out and dances beside him as an exact mirror image. Each phrase is written twice on the wall, straight on his side and reversed on the other. Four more dancers join in the last bar. |
| 67.2–76.8 | Hook again | Sixteen dancers, the floor split down the middle: lacquer and gold on his side, silver on the other. On "ten feet tall" it is now he who grows. The reflection comes round to face him. |
| 76.8–79.17 | Last bar | Side view: the two either side of a clear pane, warm light on one side and cold on the other. Palm to palm; gold cracks run across the glass on the last kick. The song file ends mid-line at full level, so the video ends on this image with no fade. |

**One device runs through the loud parts.** I measured that in every bar the drums and bass
stop for about 0.6 s (from 0.8 s to 1.4 s after the bar line). In the verse the picture flips for
exactly that gap: mirrored left-to-right, cold, and it is the silver reflection holding the pose.
In the hooks the gap turns the picture black-and-white instead.

**The dance.** About 140 key poses, hand-written for this song (the hook phrase is danced twice). In the hooks each move follows a
word: arms squared into a frame ("mirror"), palms on a pane ("on the wall"), up on the toes
("rise"), dropped to the floor ("fall"), running on the spot ("running"), brushing the shoulder
("my flaws"), a flat hand above the head ("ten feet tall"), a point and crossed arms ("don't you
lie"), hands framing the eyes. The verse has its own moves per line. Poses arrive on the
measured drum positions: 0.0, 0.4, 0.8, 1.4, 2.0, 2.4 and 2.8 s into each bar.

**Words on screen.** Hook phrases in the second half, and a few verse words (KINGS, ONE MISTAKE,
TRUTH, HATE, PRAY, L). All are from `song/lyrics-passage.md`. The fourth hook line is never
shown, because its first word is the one the owner was not sure of.

## How I made it

- **Engine:** the web engine in `tools/` (headless Chrome + three.js r186). The page is `video/`;
  every frame is a function of time only.
- **Dancers:** built from simple shapes in code. A pose is a set of targets (pelvis, chest, head,
  hands, feet); the limbs are solved from those. The reflection uses the same poses mirrored.
- **Rendering:** each frame is drawn up to four times (floor reflection, the world inside the
  mirror, and the main view), then glow, colour and grain are added. Every frame is the average
  of 8 moments inside it, which gives motion blur. All cuts sit on exact frame boundaries.
- **Timing data:** `work/build_data.py` reads the drum hits and word times from
  `song/report.json` and measures band levels from the audio itself; it writes `video/data.js`.
- **Final file:** `work/build_final.sh` joins three rendered segments without re-encoding,
  decodes the mp3 to plain samples, and encodes them once to AAC at 320 kb/s.
- **Fonts**, both already on this PC, nothing downloaded: Bebas Neue and Inter, both SIL Open
  Font License 1.1. The files, the licence text and where each came from are in `video/fonts/`.
- No footage, images or artwork from outside: every shape and texture is generated in code.

Folders: `video/` (the page: scenes, dancers, choreography), `work/` (scripts, rendered segments,
review sheets), `final/` (the video).

## What I checked

All of these were run on the finished file by `work/verify.py`; the output is in
`work/verify_output.txt`.

- **Format:** h264, yuv420p, 1920×1080, 30/1 fps, 2,375 frames; AAC stereo 44.1 kHz; BT.709 tags.
- **Length:** container 79.172 s; the song file is 79.172 s (0.5 ms difference). The picture
  stream is 79.167 s, because 79.172 s is not a whole number of frames; the last frame covers
  the remaining 5 ms.
- **Plays to the end:** a full decode of both streams finished with no errors; frame spacing is
  constant from the first frame to the last.
- **Audio is the song, unedited and in place:** the video's audio lines up with the song file
  at 0 samples offset, over the whole length and in each tenth of it (no drift). Correlation
  0.99989, level difference −0.02 dB. It is not bit-identical: the delivery format asks for
  AAC, so the mp3 was re-encoded once (coding error about 37 dB below the signal).
- **Picture in sync with the music:** at eight strong moments I compared the frame where the
  picture jumps in brightness with the bass onset measured from the same file's audio. All eight
  are within 10 ms (one frame is 33 ms). All seven verse flips start and end on their intended frames.
- **No black or frozen stretches** were detected. One frame is near black: the very first.
- **Looked at by eye:** contact sheets of the whole video at 2 and 4 frames per second taken
  from the finished file, plus every frame of several passages (the cuts at 12.8 and 54.4, a
  flip, a dance phrase, the ending).
- **Movement:** a script stepped through all frames looking for body parts that jump. An early
  version had elbows flipping; I fixed that, and what remains are fast intended moves.

## What I'm unsure about

- **How it feels with the sound.** Sync is measured, not heard. Whether the dance feels like
  this beat, and whether the moves suit the voice, I cannot judge.
- **Motion quality.** I only saw stills and strips. The body is posed from key positions, so
  some transitions may look stiff or mechanical in motion; hands can pass close to the body.
- **The flips may be too much.** Seven mirrored, cold cut-ins of 0.6 s each, one per bar for
  22 seconds, is a strong choice. There are also bright flashes on the big hits (12.0, 12.8, 25.6, 54.4, 67.2 s);
  I toned them down but did not test them against any flashing-image guideline.
- **Readings of unclear lines.** "Xxx x xxx xx x xxxx" is shown as two punches; "six-figure
  deal" as $100,000; "xxxx xxx xx xxxxx" as a cage plus a rigid arms-crossed pose. These are my
  interpretations of lines the notes call unclear.
- **Text I invented** (not lyrics): the film credits ("STARRING MYSELF", "DIRECTED BY THE
  MIRROR" and so on), "10 FT", the time code, "REEL 1 · TAKE 99", the bar-code digits.
- **The credit line** "ANNO DOMINI BEATS" under the title comes only from the file name
  mentioned in `song/README.md`.
- **Mirrored words** on the reflection's half of the wall are unreadable on purpose; in a few
  camera angles the readable half is partly hidden by a dancer or the frame.
- **The ending is abrupt** because the audio is. I ended on a held image rather than a fade.
- **Bebas Neue's licence:** the font's own metadata states OFL 1.1, and I paired it with the
  standard OFL text found in Blender's licence folder; the font did not come with its own
  licence file on this PC.
- **File size** is 158 MB (about 16 Mb/s). It was encoded for quality, not for a size limit.
