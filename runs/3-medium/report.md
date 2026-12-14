# Report — "Mirror Mirror" music video

Deliverable: `final/music-video.mp4` — 1920×1080, 30 fps, H.264 yuv420p (BT.709),
AAC stereo 44.1 kHz, 79.172 s, about 145 MB.

I cannot hear audio and I did not watch the video play. Everything below about the
music comes from the files in `song/`; everything about the picture comes from
still frames and frame strips that I rendered and looked at.

## What I made and the idea behind it

A 3D motion-graphics video (no footage, no downloaded artwork) with one drawn
character: a faceted, glossy black dancer with two slits of light for eyes.

**The idea: kintsugi.** The song is a man questioning a mirror, admitting he has
xxxx "xxxxxxx xxxx xx xxxxx" while "xxxxxxxx xxx xxxx xxxx", and later saying
"xxxxx xxxx xxx x xxxxxx xx xx". So the hero starts flawless and polished, and
his reflection is the same figure covered in glowing cracks — the mirror shows
what he hides. Over the song the cracks reach him too, and in the last hooks
they turn from ember-red to gold, like pottery repaired with gold. The
reflection ends up outside the mirror, dancing beside him.

Scene by scene (times on the song clock):

| Time | What happens |
|---|---|
| 0:00–0:12.8, hook, no drums | A dark room and an arched gold mirror. Slow, held gestures. On "rise and fall" he rises while the reflection kneels; on "xxxxxxx xxxx xx xxxxx" he runs on the spot while the reflection's cracks flare; "ten feet tall" is seen from inside the mirror; on "don't you lie" the reflection shakes its head; "in my eyes" is a close-up where cracks flicker across his face. While the voice is alone (0:10) their palms meet on the glass, and the two first drum hits (0:11.2, 0:12.0) crack it. |
| 0:12.8–0:25.6, quiet verse | "Xxxxxxx xxxx xx xxxxxx xx x xxxx xxxx xx xxxx": a gold wall, floating ingots that tick with the light drum hits, and a giant flat shadow that answers his moves one beat late. Tally marks count up on the light hits ("count my regrets"). "XXX'X XXXX XXXX XXXX" lands word by word on the wall, he holds a small light at his chest, and a crowd of clapping silhouettes rises ("applause"). On "the silence louder" the gold goes dark and the crowd freezes and sinks; only the small light is left. |
| 0:25.6–0:51.2, loud verse | One picture per line, with him dancing through all of it: giant gold chess kings toppling on the kicks; queens whose crowns fly off while a counter locks to $100,000 ("six-figure deal"); kneeling in prayer among the fallen pieces; a cage slamming down on the downbeat; a film countdown and end credits that keep rolling ("STARRING MYSELF", "DIRECTED BY PRIDE"…), with letterbox bars; an editing crop box that slides off him and crops him out; "TRUTH" replaced by a red "HATE" and a flood of hearts; then, on "every scar", his own cracks light for the first time. |
| 0:51.2–0:54.4, break | Back at the cracked mirror with his back to it. The two single low hits pulse the room, he pivots on "pivot" and punches the glass on the downbeat. |
| 0:54.4–1:07.2, hook | The mirror bursts into floating shards. He and the freed reflection dance a mirrored duet in front of a ring of light columns driven by the song's low/mid/high levels; the words RISE and FALL rise and drop behind them; two giant silhouettes stand up on "ten feet tall"; they turn to face each other on "don't you lie", ending on two heads in profile. Then the cracks turn gold and eight more dancers step out of light. |
| 1:07.2–1:19.2, hook | Ten dancers in unison in a V, a top-down shot of them in a ring, the hero lifted on a column on "ten feet tall" while the ring bows, a close-up on "eyes", and a last wide tableau with the empty mirror frame behind him. The picture ends on that tableau where the audio is cut. |

Words shown on screen: the title and artist (taken from the file name, as the
song notes say), XXX'X XXXX XXXX XXXX, $100,000, TRUTH, HATE, RISE, FALL, and
the invented film credits. I did not put the fourth hook line on screen, since
its first word is unsettled.

## How I made it

- **Engine:** the supplied web engine (`tools/web-engine/render_web.py`) with
  three.js r186. The page is in `work/page/`; every frame is computed from the
  time alone.
- **Dancer** (`rig.js`): my own rig. A pose is a short list of numbers (pelvis,
  chest, head, hand and foot targets); arms and legs are solved with two-bone
  IK and faceted body parts are placed between the joints. The cracks are a
  drawn texture used as glow.
- **Dance** (`poses.js`, `choreo.js`): about 60 hand-written poses and a
  timeline in beats (75 BPM, 0.8 s per beat). Each move arrives exactly on its
  beat with a small overshoot, plus a bounce on every beat. The reflection, the
  shadow and the crew are the same choreography mirrored, delayed or offset.
- **Timing data** (`work/prep_data.py` → `data.js`): kick, snare and light-hit
  times, word times and the 100 Hz level curves, all shifted to the passage
  clock (−25,057 µs). Kicks drive camera punches and light, word times drive
  the text and story beats.
- **Look** (`engine.js`): floor reflections by drawing the scene a second time
  upside down; the mirror is a real opening in a wall with a mirrored copy of
  the room behind it; a hand-written bloom, vignette, grain and tone-map pass.
- **Font:** Inter, copied from the Blender install on this PC (nothing
  downloaded). Font and its SIL OFL 1.1 licence are in `fonts/`.
- **Audio:** `song/passage.mp3` was added whole with FFmpeg. No filter, trim or
  gain; it had to be re-encoded to AAC (256 kb/s) because the brief asks for AAC.

## What I checked

- **Format** (ffprobe): h264, yuv420p, 1920×1080, 30/1 fps, 2375 frames; AAC
  stereo 44.1 kHz; container duration 79.172 s (song file: 79.172 s).
- **Plays to the end:** FFmpeg decoded the whole file with no errors, and the
  last frame was read back successfully.
- **Audio sync:** I decoded the video's audio and the song file and
  cross-correlated them: the offset is 0 samples at the start and at the end,
  correlation 0.9998 (`work/verify.py`).
- **Picture sync:** frame brightness jumps at 11.20 s, 12.00 s and peaks at
  54.40 s, matching the drum hits at 11.18, 11.98 and the downbeat at 54.4.
- **Look:** contact sheets of every section and frame strips of three bars
  (`work/stills/`).

## What I'm unsure about

- **How the dance feels in motion.** I only saw stills and strips. The moves
  land on the measured beats, but feet slide a little in places, and I cannot
  judge whether the groove feels right against the actual sound.
- **Brightness.** The hero is black and several shots are dark on purpose (the
  cage, the silence, the film credits); on a dim screen he may be hard to read.
- **Flashes.** There is a strong white flash at 0:54.4 and smaller ones on a few
  hits. They are single events, not strobing, but worth knowing about.
- **Audio is not bit-identical** to the MP3, because of the AAC re-encode. The
  video stream is 5 ms shorter than the audio (2375 whole frames), and the very
  first frame is black (a short fade-in).
- **Small picture flaws I left:** shards sometimes drift in front of a dancer;
  in the crew shots the front dancers overlap the back ones; the reflection's
  head-shake and some hand contacts are approximate.
- **Everything timed to words** relies on the automatic word timings, which the
  song notes say are estimates.
