# Report — "Mirror Mirror" music video

Deliverable: `final/music-video.mp4` — 1920×1080, 30 fps, H.264 yuv420p + AAC, 79.172 s.

I could not hear the song or watch the video play. Everything below about the music comes
from the files in `song/`; everything about the picture comes from looking at still frames
and contact sheets taken from the rendered video.

## What I made and the idea

A motion-graphics video with no filmed footage: one flat, faceless character (gold top,
red shoes) and his teal reflection. The story follows the lyric: he questions the mirror,
looks at the world around him, and ends by reaching through the glass.

| Time | Song part | What is on screen |
|---|---|---|
| 0:00–0:12.8 | Hook, no drums | He walks up to an arched mirror. The reflection splits into one that rises and one that falls. He runs from red cracks (the flaws), then stands "ten feet tall" against a ruler. Close-up of eyes that blink on "lie", with a small cracked figure in the pupil. When the instruments stop, the scene goes bare; the two single low hits (0:11.2, 0:12.0) each crack the mirror, which then breaks into gold. |
| 0:12.8–0:25.6 | Verse opening, quiet | X xxxx xxxx xx xxxx. He dances slowly with his own shadow. A tally mark is added on every light tick. A mother figure puts a hand on his shoulder; his "soul" glows with a price tag on it; clapping hands rise. Then the room goes dark and still for "silence". |
| 0:25.6–0:54.4 | Verse, full beat | One poster-like scene per line: chess kings toppling like dominoes; queens' crowns turning into coins and a six-digit counter; kneeling in light; a tightrope and a cage that drops on "cage"; a film strip with credits that never finish; a group photo where he is cropped out and the strip falls away; a speech bubble stamped HATE and a swarm of masked hearts; red scars that turn gold; pinned photos; a tilted game board where he spins on the two break hits. |
| 0:54.4–1:19.2 | Hook twice, loudest | The dance. He and the reflection dance mirrored on a split stage; a five-person crew; a solo in front of giant eyes; an eight-dancer kaleidoscope; the reflection stops copying him and shows gold scars; he stands giant with his own scars turning gold; the two close in, touch hands at the glass, it shatters and one figure is left with arms up. |

Music-driven details:

- In the loud parts, drums and bass drop out for about 0.6 s in every bar (0.8–1.4 s after
  the bar line). In that window the motion freezes and the colour drains, then snaps back.
- Low drum hits shake and punch the frame; the bars along the stage floor follow the
  loudness curves; eyes blink on the sharp hits.
- Dance poses land on the half-beat grid (0.4 s).
- Lyric words appear at their transcribed word times.
- The final shatter is placed at 1:18.2, where the beat returns after the last drop-out.
- The video ends on a hard cut at full level, because the song file does.

Words on screen are only lyric lines the owner confirmed. The fourth hook line (first word
uncertain) is never shown as text; those stretches are visual only. No artist or title
credit is shown beyond the lyric's own "Mirror, mirror".

## How I made it

- `video/main.js` + `video/index.html`: one Canvas 2D page where every frame is drawn from
  the time alone. The character is a small jointed rig with a pose library and dance
  sequences; all artwork is drawn in code.
- `video/data.js`: drum hits, word times and loudness curves exported from
  `song/report.json` and `song/envelopes.json`, shifted to the `passage.mp3` clock.
- Rendered with `tools/web-engine/render_web.py` (headless Chrome), in parallel segments,
  joined without re-encoding, then the song was added with FFmpeg.
- Font: Inter (SIL Open Font License 1.1), copied from the Blender install on this PC.
  Font and licence text are in `video/fonts/`. Nothing was downloaded.

## What I checked

- **Plays to the end:** FFmpeg decoded the whole file with no errors. 2,375 video frames
  (79.167 s); audio 79.172 s; container 79.172 s.
- **Format:** ffprobe reports h264, yuv420p, 1920×1080, 30 fps, AAC 44.1 kHz.
- **Sync with the song file:** I cross-correlated the video's audio against
  `song/passage.mp3` at 5 s, 40 s and 70 s. Offset was 0 samples each time, correlation
  0.9998, level difference 0.03 dB.
- **Picture against the clock:** frame 768 (0:25.6) is the first frame of the "kings"
  scene, and frame 2346 (1:18.2) is the first frame of the shatter, as intended.
- **Look:** I reviewed contact sheets of the whole video at 2–2.5 frames per second, plus a
  10 fps strip of the first hook bar, and fixed the overlaps I found.

## What I'm unsure about

- **The audio is re-encoded, not bit-identical.** The required AAC format means the MP3 had
  to be converted (256 kb/s). It is not trimmed, shifted, or changed in level.
- **Capture quality.** Frames were captured as JPEG (quality 97) rather than PNG, because
  PNG capture ran at about 0.9 s per frame. The tool's notes say this is about one level
  less exact.
- **Motion was never seen in motion.** I judged it from stills. The pacing of the freeze
  effect (about a fifth of the loud sections is drained of colour) may feel heavier when
  played than it looks on a contact sheet.
- **Timing rests on estimates.** Beat, drum-hit and word times are the analysis's
  estimates (word times carry up to ±0.2 s). A word may pop slightly early or late.
- **Small visual rough edges I left:** the clapping hands in the "applause" moment read
  more like mittens; some lyric words sit close to or partly behind a dancer's arm; the
  kneeling pose is a simplification.
- **Readings of the lyric.** Some lines are illustrated literally (kings as chess pieces,
  "L" as falling letters) because their meaning is not settled in the notes.
- **Leftovers.** `work/` holds render logs, intermediate segments and review sheets; it can
  be deleted.
