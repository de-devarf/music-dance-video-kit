# The seven runs (Music Effort Ladder)

One song, seven music videos. Each one was made by Claude Code with Opus 5.5, at the effort level shown below, from
the same request in this kit (see "The request" in the main `README.md`). The agent couldn't hear the song: it worked
from the measurements in `project/song/`.

This folder holds what each run wrote: its source code, in its own folder layout, and its own `report.md`.

## Watch the seven videos

These players are 720p copies, made small enough for GitHub (its limit for a video is 10 MB). The full 1080p videos
are not in this repo (1.3 GB together); they play on devarf.dev, linked in the table below.
Song: "Mirror Mirror" by Anno Domini Beats (YouTube Audio Library).

### 1 · Low

https://github.com/user-attachments/assets/7105537c-5b7a-4ce5-af12-8ecadcb75b7f

### 2 · Low, plus a director's guide

https://github.com/user-attachments/assets/f5aa99cf-60a1-47a3-9adf-753608980064

### 3 · Medium

https://github.com/user-attachments/assets/710f6ee0-f0f6-44ed-a566-7ccc78697e6b

### 4 · High

https://github.com/user-attachments/assets/ccfadd77-7b68-493b-b982-506d4652215a

### 5 · xhigh

https://github.com/user-attachments/assets/b98c8268-6edb-488e-8911-9d574fd8e5a7

### 6 · Max

https://github.com/user-attachments/assets/67790e1d-e481-4d80-bc7f-c623a695b7ca

### 7 · Max + Ultracode

https://github.com/user-attachments/assets/0b777632-6ffe-4a4d-87f0-417ccbc88baa

## The runs

| Folder | Effort | What it made | Full video |
|---|---|---|---|
| `1-low` | Low | 2D. A character and his mirror twin, lyric lines on screen, a dance-number hook | [devarf.dev/v/mv-low](https://devarf.dev/v/mv-low/) |
| `2-low-guided` | Low, plus a director's guide | 2D, no words on screen. One character, his reflection and his shadow, carried through one story | [devarf.dev/v/mv-low-guided](https://devarf.dev/v/mv-low-guided/) |
| `3-medium` | Medium | 3D. A jointed figure and glowing cracks | [devarf.dev/v/mv-medium](https://devarf.dev/v/mv-medium/) |
| `4-high` | High | 3D, with 2D graphics on a backdrop. A metallic figure | [devarf.dev/v/mv-high](https://devarf.dev/v/mv-high/) |
| `5-xhigh` | xhigh | 3D. A white porcelain ball-jointed dancer | [devarf.dev/v/mv-xhigh](https://devarf.dev/v/mv-xhigh/) |
| `6-max` | Max | 3D. A faceted metallic figure | [devarf.dev/v/mv-max](https://devarf.dev/v/mv-max/) |
| `7-max+ultracode` | Max + Ultracode | A 2D playing-card Jack on a 3D stage of cards, built with teams of helper agents | [devarf.dev/v/mv-max-ultracode](https://devarf.dev/v/mv-max-ultracode/) |

`2-low-guided` also holds the guide it was given: `CLAUDE.md` and `kit/` (a music-video director's guide, taste
notes and house rules).

The reports and code refer to `song/` and `tools/`. Those are `project/song/` and `project/tools/` in this repo. To
run a run's code again, copy its folder into a kit `project` folder (next to `song/` and `tools/`) after you have made
`song/passage.mp3` with `song/make_passage.py`.

## What was changed for this public repo

- **Lyric words are masked.** The runs had the song's lyrics; this kit leaves them out (see the main `README.md`).
  Every letter of a lyric word is replaced with `x` (or `X`), keeping length, case and punctuation, so code that lays
  out or times the words still runs. This covers the word lists in the data files, the lyric words that run 1 puts on
  screen, lyric lines in code, and any quote of four or more lyric words in a row in comments and reports. Shorter
  quotes, of three words or fewer, and single words drawn on screen (such as "RISE" and "FALL") are left as they are.
- **Note pitches are blanked.** `2-low-guided/work/data/song.json` (`bass`) and `7-max+ultracode/mv/src/data.js`
  (`BASS_NOTES`, `MELODY_NOTES`) had the bass and melody as note pitches. The pitch is now `null`; times and loudness
  are kept. No scene used these lists.
- **The full-quality videos are not included.** The players above are 720p copies of about 9 MB each; the full 1080p
  videos play on devarf.dev (links in the table above).
- `3-medium/work/page/fonts/` got a copy of the Inter licence, which was only in `3-medium/fonts/`.

Nothing else was changed.

## Scripts rebuilt from the session records

Some runs wrote helper scripts that were not kept with the rest of their files: check scripts, contact-sheet makers,
and one-off scripts that patched other files. They were rebuilt from each run's Claude Code session record by
replaying every file write and edit in order, and they sit in `recovered-from-session-records/` inside the run's
folder (`scratch/` holds the ones the run kept in a temporary folder).

| Run | Rebuilt | What they are |
|---|---|---|
| `4-high` | 9 | The whole `work/` toolset: `build_data.py` (song data), `build_final.sh` (joins segments, adds the song), `verify.py` (final checks), `montage.py`, `overview.sh`, `sheet.sh`, `stills.sh`, `strip.sh` (review sheets), `tmp/patch1.py` |
| `5-xhigh` | 4 | `work/patch1.py` to `patch4.py`: one-off patches to the scene code |
| `6-max` | 3 | `work/scripts/_patch.py`, `patch_choreo.py` and `work/page/js/choreo_tail.js.txt` (a block of poses pasted into `choreo.js`) |
| `7-max+ultracode` | 25 | `work/`: six one-off patch scripts and `probe/caps/index.html`; `scratch/`: frame crops, diffs, contact sheets, probes and patch scripts |

The changes the one-off patch scripts made are already in the code; they are here so the record is complete. One of
them, `7-max+ultracode/recovered-from-session-records/work/patch4.py`, stopped on a failed check when it ran.

## What is still missing

- **Runs 1 and 2 have no session records kept**, so files they may have written outside their own folder can't be checked.
  Everything in their folders is here.
- **Output and check files**, not code: `5-xhigh` mentions `review/qc-output.txt`, `6-max` mentions
  `work/playcheck.json` and `verify.txt`, and `7-max+ultracode` mentions `verify_final.json`. They were outputs of the
  runs' checks and were not kept. (`7-max+ultracode` also mentions `OFL.txt`; the font licences are in `mv/fonts/`
  under other names.)
- **`song/lyrics-passage.md`**, which `4-high` mentions: the lyric sheet, left out on purpose.
- Rendered frames, segments and other intermediate files.

## Licence

The run code and reports are covered by this repo's `LICENSE` (MIT), like the rest of the kit. The fonts keep their
own SIL Open Font License; each licence file sits beside its font. The song "Mirror Mirror" by Anno Domini Beats
(YouTube Audio Library) is heard in the videos; its rights stay with its owner, and it is not included.
