# Report: "Mirror Mirror" music video

**File:** `final/music-video.mp4`: 1920×1080, 30 fps, 2,375 frames, H.264 (yuv420p) with AAC audio, 79.172 s, 197 MB.

I could not hear the song and I did not watch the video play. Everything I say about the picture comes from still frames and contact sheets, and everything about timing comes from measurements. Both are listed under "What I checked".

## What I made, and the idea

A 3D motion-graphics video, drawn entirely from code. There is no filmed footage and no downloaded artwork, model or motion data.

**The idea.** The song is a man questioning a mirror about his flaws. So the lead is a man made of broken mirror, mended with gold, the way kintsugi mends pottery. His reflection is the lie: solid, flawless gold, and literally ten feet tall. Through the song the gold seams in his body open up, and by the hook he dances with his cracks blazing and throws light around the room like a mirror ball. The camera lens doubles as the mirror glass: he points at us, punches the glass, and ends with his palm on it.

**How it follows the song**

| Time | Song | Picture |
|---|---|---|
| 0:00–0:12.8 | Hook, no drums | A mirror lights up in a dark hall. His reflection is gold and grows to the "10 FT" mark of a ruler on "ten feet tall". From inside the mirror he points at us and wags a finger ("don't you lie"), then his eyes light up ("in my eyes"). On the two lone kicks (0:11.2, 0:12.0) his palms hit the glass and we pass through it. |
| 0:12.8–0:25.6 | Verse opening, light hits only | A room of gold bars. He two-steps and turns with his giant shadow. When he starts counting regrets (tally marks land on the hi-hat hits), the shadow stops copying him and shows off. It takes bows under an APPLAUSE sign that lights on the word. When the hits stop at 0:23.8 the sign and the lamps die. |
| 0:25.6–0:51.2 | Verse, full beat | One scene per line, cut on the bar: chess kings fall like dominoes and land on drum hits; queens' crowns pop off and burst into coins; he kneels among them ("pray"); the board falls away and cage bars slam down on the kicks; a letterbox closes and film credits start, jam on "never" and run backwards on "roll"; a crop tool hunts him and takes his head on "lose control"; a flood of hollow hearts ("fake love"); then the gold seams blaze and spread across the floor ("every scar"). |
| 0:51.2–0:54.4 | Break, three kicks | He walks to the lens and punches the glass on the first kick, pivots a full turn ("I'd still pivot"), punches on the second, and on the third the pane bursts. |
| 0:54.4–1:19.2 | Hook twice, loudest | The dance. Each bar gets a new camera. Words stand in the hall (RISE, FALL, TEN FEET TALL, DON'T YOU LIE, EYES). In the second hook six gold reflections dance with him, mirrored, each row a split second behind the one in front, then the picture folds into an eight-way kaleidoscope. He comes to the glass alone and puts his palm on it on the last kick (1:18.8); gold cracks spread and the file ends. |

**The hook routine** (four bars, eight counts each) acts out the words: hand-mirror right and left, palms on an invisible wall, up on the toes for "rise", a drop into a squat for "fall", the running man for "xxxxxxx xxxx xx xxxxx", a flat hand above the head for "ten feet tall", a point at the lens and a finger wag for "don't you lie", fingers to the eyes, a spin, and a finger to the lips for "no one discuss".

**Text on screen.** Title: MIRROR and its mirror image. Lyric words: RISE, FALL, TEN FEET, TALL, DON'T YOU LIE, EYES, APPLAUSE, all from lines you confirmed. My own: "6 FT", "10 FT", "STARRING MYSELF", "CO-STARRING MY SHADOW", and a "CROP" size label. Nothing from the fourth hook line is shown as text, and its uncertain first word is not illustrated.

## How I made it

- **Timing.** I decoded `passage.mp3` to PCM and measured it: 3,491,505 samples (79.172449 s), with kicks on an exact grid at 75 BPM. One beat is exactly 24 frames, so every hit can land on a frame. The supplied drum-hit times sit about 17 ms before the measured attacks and the envelope curves lead by about 23 ms; `work/scripts/build_songdata.py` corrects both.
- **Picture.** A web page (`work/page/`, about 3,750 lines of JavaScript on three.js r186 from `tools/`) draws any frame from its time alone. The supplied `tools/web-engine/render_web.py` captured it in headless Chrome 154 on the graphics card; I did not change the tool. Each frame is the average of 16 renders across a 1/60 s shutter, which gives motion blur, smooth edges and lens blur in the close-ups.
- **Dancer.** A figure of 1,092 facets on 30 bones, built in code. The dance is 106 poses written by hand as numbers, keyed on the song's 8th-note grid. Legs use inverse kinematics so the feet stay planted, a groove layer drops the body on each kick and snare, and forearms and head trail by a frame.
- **Sets and props.** Mirror, gold wall, chessboard floor, kings, queens, coins, cage, hearts, shards, light beams and the cracking glass pane are all built in code. Lights, floor ripples and flashes are driven by the drum-hit list.
- **Fonts.** Bebas Neue and Inter, both SIL Open Font License 1.1, both already on this PC. The files and their licence files are in `work/page/fonts/`. Bebas Neue came without a separate licence file, so its file pairs the licence statement embedded in the font with the standard OFL text.
- **Encode.** Ten chunks of up to 8 seconds rendered two at a time (about 16 minutes), joined, and encoded once with x264 (CRF 16, BT.709). The song was decoded and encoded once to AAC at 256 kb/s, with no trim, gain change, fade or stretch, and joined to the picture without re-encoding.

`work/README.md` lists every file and the commands to rebuild.

## What I checked

| Check | Result |
|---|---|
| Format (ffprobe) | H.264 High, 1920×1080, yuv420p, 30/1 fps, 2,375 frames; AAC-LC 44.1 kHz stereo. Colour tags BT.709. |
| Plays to the end, decoder | FFmpeg decoded the whole file: 2,375 frames, no errors. |
| Plays to the end, player | Headless Chrome's video player (muted) played it at normal speed in 80.0 s, reached the end at 79.172 s with no error, 2,375 frames shown, none dropped. |
| Length | File 79.171995 s, song 79.172449 s (0.45 ms apart). The picture ends 5.8 ms before the audio; a player holds the last frame. |
| The audio is the song | Decoded audio compared with the decoded MP3 sample by sample: offset 0 samples at the start, at the end and overall; correlation 0.99977; level change −0.03 dB; all 3,491,505 samples present. |
| Beat grid in the audio | Five kicks that stand alone start within about 3 ms of the 0.8 s grid lines. |
| Picture against the beat | Averaged around every kick, the picture's largest brightening is on the frame of the kick, for both the verse (41 kicks) and the hooks (42 kicks). |
| Cuts | 49 hard changes found: 35 on 8th-note lines, 10 on 16th-note lines, 4 elsewhere. Those 4 are flashes fading a few frames after a cut. |
| Looking at it | From the delivered file: 317 frames (4 per second) as contact sheets and 5 frames at full size, including the last one. During the work: rehearsal strips at 5–10 frames per second of all the choreography. A motion audit of all 2,375 frames flagged only intended things: the punches on the glass, the lunges and the running man's sliding foot. Samples are in `work/review/`. |
| Folders | `song/` and `tools/` are unchanged. |

The checks caught three faults, all fixed in the delivered file: the first full render lost the last 16 ms of audio, two cuts landed one frame late, and two colour tags were missing. The numbers are in `work/verify.txt` and `work/playcheck.json`.

## What I am unsure about

- **How it feels in motion.** I judged the dance from stills. Whether it grooves, and whether quick gestures such as counting on fingers read at full speed, I cannot say.
- **Word timing.** Beat sync is measured. Gestures that follow single words rely on the automatic word times, which the data gives as accurate to about 0.2 s.
- **My reading of some lines.** "X xxx xx x xxxx" became a punch, "xxx xxxx xxx xx xxxxx" a cage over a red pit, and "xxxxxx xxxx xx xxx" has no image of its own. These are interpretations.
- **The ending.** The song file stops mid-line, so the video ends on a held image with no fade. I think it reads as deliberate, but I have not seen it play.
- **Artist name.** Only the title is on screen. The artist is known from a file name only, so I left it off.
- **Flashing light.** The hooks pulse on every drum hit and there are full-screen flashes at 0:12.8, 0:25.6, 0:54.4 and 1:07.2. I did not test this against photosensitivity guidelines.
- **Dark scenes.** 0:24–0:25.6 is almost black by design. I cannot judge how it looks on your screen.
- **Audio copy.** AAC is a re-encode of the MP3, as the format requires, so it is not bit-identical.
