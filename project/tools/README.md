# Tools

Ready-made tools you may use. Using any of them is optional.

| Folder | What it does |
|---|---|
| `web-engine/` | Renders a web page (Canvas 2D, SVG with anime.js, or three.js) into video frames and encodes them. See its README. |
| `blender/` | Runs Blender with a scene script and encodes the frames. See its README. |

## What the machine needs

- Python 3.10 or later with numpy, scipy, Pillow, OpenCV (`opencv-python`) and websockets.
- FFmpeg and ffprobe on PATH.
- Google Chrome. The web engine looks in the Windows default location; set `KIT_CHROME` to the chrome executable
  if yours is elsewhere.
- Optional: Node.js; Blender 5.x (set `KIT_BLENDER` to its executable if it is not in the Windows default location).
- Optional: an NVIDIA graphics card with NVENC. Without one, pass `--cpu` to the renderers.

Before a run, write in this file what the machine actually has, so the run knows what it can use.
