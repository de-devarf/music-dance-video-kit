"""Scratch patch runner used while authoring (replaced for each batch of edits)."""
from pathlib import Path

root = Path(__file__).resolve().parents[2]


def rep(path, pairs):
    p = root / path
    s = p.read_text(encoding="utf-8")
    for old, new in pairs:
        if old not in s:
            raise SystemExit(f"NOT FOUND in {path}:\n{old[:200]}")
        s = s.replace(old, new)
    p.write_text(s, encoding="utf-8")
    print("patched", path)


S = "work/page/js/show.js"
rep(S, [
    # cut times must be the same floating-point numbers as the frame times (n / 30), or a cut can land a frame late
    ("const T = (bar, count = 1) => bar * BAR + (count - 1) * COUNT;", "const T = (bar, count = 1) => Math.round((bar * BAR + (count - 1) * COUNT) * 30) / 30;"),
    # a wider wall, so no shot sees its end
    ("    this.wall = new GoldWall(72, 52);", "    this.wall = new GoldWall(112, 52);"),
    # what his mirror body reflects when he faces the glass: the hall plus the gold glow of the mirror itself
    ("    this.env = { hall: makeEnv(renderer, ENV_HALL, [0.022, 0.03, 0.05]),",
     "    const ENV_FACE = [...ENV_HALL, { w: 3.0, h: 4.4, pos: [0, 0.8, -1.2], color: WARM, i: 0.55 }, { w: 0.9, h: 2.2, pos: [0.2, 0.2, -1.15], color: [1.0, 0.8, 0.5], i: 2.4 },\n      { w: 3.0, h: 0.5, pos: [0, 2.6, -1.1], color: [1.0, 0.8, 0.5], i: 1.6 }];\n    this.env = { face: makeEnv(renderer, ENV_FACE, [0.022, 0.03, 0.05]), hall: makeEnv(renderer, ENV_HALL, [0.022, 0.03, 0.05]),"),
    ("      this.light(L.front, [1.0, 0.72, 0.34], 46, [1.9, 2.7, MIRROR_Z - 0.4], [0, 1.4, -2.2], 0.75, 0.9);\n      this.light(L.rimB, [1.0, 0.72, 0.34], 30, [-2.2, 1.6, MIRROR_Z - 0.2], [0, 1.4, -2.2], 0.75, 0.9);\n      hero.material.envMapIntensity = lerp(0.85, 0.4, u);",
     "      this.light(L.front, [1.0, 0.72, 0.34], 46, [1.9, 2.7, MIRROR_Z - 0.4], [0, 1.4, -2.2], 0.75, 0.9);\n      this.light(L.rimB, [1.0, 0.72, 0.34], 30, [-2.2, 1.6, MIRROR_Z - 0.2], [0, 1.4, -2.2], 0.75, 0.9);\n      this.setEnv(this.env.face);\n      hero.material.envMapIntensity = lerp(0.9, 0.5, u);"),
    # act 2, last shot: keep the sign in frame until it dies, then settle on him
    ("      this.setCam(mix3([0.2, 1.5, 7.2], [0.0, 1.52, 3.6], u), [0, 1.42, 0], 31);\n      P.aperture = 0.012; P.focus = lerp(7.2, 3.6, u);",
     "      const k = ss(t, 23.8, 25.3);\n      this.setCam(mix3([0.2, 1.5, 7.2], [0.0, 1.52, 3.6], u), [lerp(0.85, 0, k), lerp(1.85, 1.42, k), 0], 31);\n      P.aperture = 0.012; P.focus = lerp(7.2, 3.6, u);"),
    # "pray": the room around him glows (gold environment), so the kneeling figure reads from above
    ("      const pr = ss(t, 33.0, 33.8);\n      this.light(L.key, [1.0, 0.92, 0.8], 22, [2.2, 6.5, 4.6], [0, 1.0, 0], 0.5, 0.7);",
     "      const pr = ss(t, 33.0, 33.8);\n      this.setEnv(this.env.gold);\n      hero.material.envMapIntensity = 0.55 + 0.35 * pr;\n      this.light(L.key, [1.0, 0.92, 0.8], 22, [2.2, 6.5, 4.6], [0, 1.0, 0], 0.5, 0.7);"),
])

C = "work/page/js/choreo.js"
rep(C, [
    # the finger wag, staged beside the body so it reads against the dark
    ("def('a1NoA', { rfoot: [-0.11, 0, 0.20], lfoot: [0.20, 0, -0.10], ryaw: -4, lyaw: 30, y: -0.05, z: 0.03, yaw: 10 }, AR(S.noNoL), AL(S.lowBack), { cyaw: 6, hyaw: -14, hroll: 5 });\ndef('a1NoB', { rfoot: [-0.11, 0, 0.20], lfoot: [0.20, 0, -0.10], ryaw: -4, lyaw: 30, y: -0.05, z: 0.03, yaw: 10 }, AR(S.noNoR), AL(S.lowBack), { cyaw: 6, hyaw: -14, hroll: -5 });",
     "def('a1NoA', { rfoot: [-0.11, 0, 0.20], lfoot: [0.20, 0, -0.10], ryaw: -4, lyaw: 30, y: -0.05, z: 0.03, yaw: 10 }, AR({ ...S.noNoL, u: [-0.66, -0.48, 0.58], f: [0.30, 0.93, 0.2] }), AL(S.lowBack), { cyaw: 6, hyaw: -14, hroll: 5 });\ndef('a1NoB', { rfoot: [-0.11, 0, 0.20], lfoot: [0.20, 0, -0.10], ryaw: -4, lyaw: 30, y: -0.05, z: 0.03, yaw: 10 }, AR({ ...S.noNoR, u: [-0.66, -0.48, 0.58], f: [-0.36, 0.91, 0.2] }), AL(S.lowBack), { cyaw: 6, hyaw: -14, hroll: -5 });"),
    # "Xxxxxxx xxxx xx xxxxxx": two-step, a glance at it, then a turn
    ("  h.bar(4, [[1, 'twoR1', { d: 0.3, e: 'smooth' }], [1.9, 'glance', { d: 0.26, e: 'smooth' }], [3, 'twoR2', { d: 0.24 }], [5, 'twoL1', { d: 0.3, e: 'smooth' }], [7, 'twoL2', { d: 0.24 }]]);",
     "  h.bar(4, [[1, 'twoR1', { d: 0.3, e: 'smooth' }], [1.9, 'glance', { d: 0.26, e: 'smooth' }], [3, 'twoR2', { d: 0.24 }], [4, 'twoL1', { d: 0.3, e: 'smooth' }], [5, 'twoL2', { d: 0.24 }],\n    [6, 'spinPrep', { d: 0.24 }], [6.8, 'spinMid', { d: 0.3, e: 'lin', arc: 0 }], [7.6, 'spinLand', { d: 0.3, e: 'lin', arc: 0 }]]);"),
    ("  sh.bar(4, [[1, 'twoR1', { d: 0.3, e: 'smooth' }], [3, 'twoR2', { d: 0.24 }], [5, 'twoL1', { d: 0.3, e: 'smooth' }], [7, 'twoL2', { d: 0.24 }]]);",
     "  sh.bar(4, [[1, 'twoR1', { d: 0.3, e: 'smooth' }], [3, 'twoR2', { d: 0.24 }], [4, 'twoL1', { d: 0.3, e: 'smooth' }], [5, 'twoL2', { d: 0.24 }],\n    [6, 'spinPrep', { d: 0.24 }], [6.8, 'spinMid', { d: 0.3, e: 'lin', arc: 0 }], [7.6, 'spinLand', { d: 0.3, e: 'lin', arc: 0 }]]);"),
    ("  h2.done(); unwindSpins(h2);\n  h.done();", "  h2.done(); unwindSpins(h2);\n  h.done(); unwindSpins(h);"),
    ("  sh.done(); tracks.shadow = sh;", "  sh.done(); unwindSpins(sh); tracks.shadow = sh;"),
])

# final_render.py: picture and sound are encoded separately and then joined without re-encoding,
# so the whole song is in the file (the one-step version dropped the last 16 ms of audio)
rep("work/scripts/final_render.py", [
    ("""    tmp_out = OUT.with_suffix(".tmp.mp4")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(wav),
         "-map", "0:v:0", "-map", "1:a:0", "-frames:v", str(FRAMES), "-r", str(FPS),
         "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1",
         "-g", "60", "-bf", "2", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         "-c:a", "aac", "-b:a", "256k", "-ar", "44100", "-ac", "2", "-movflags", "+faststart", str(tmp_out)])""",
     """    tmp_out = OUT.with_suffix(".tmp.mp4")
    vid = PARTS / "video_only.mp4"
    aud = PARTS / "audio_only.m4a"
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
         "-map", "0:v:0", "-frames:v", str(FRAMES), "-r", str(FPS), "-an",
         "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1",
         "-g", "60", "-bf", "2", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         str(vid)])
    run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", "-ar", "44100", "-ac", "2", str(aud)])
    run(["ffmpeg", "-v", "error", "-y", "-i", str(vid), "-i", str(aud), "-map", "0:v:0", "-map", "1:a:0", "-c", "copy",
         "-movflags", "+faststart", str(tmp_out)])"""),
])
