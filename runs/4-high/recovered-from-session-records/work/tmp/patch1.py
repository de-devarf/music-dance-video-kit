from pathlib import Path


def patch(path, pairs):
    p = Path(path)
    s = p.read_text(encoding="utf8")
    for a, b in pairs:
        assert a in s, (path, a[:80])
        s = s.replace(a, b)
    p.write_text(s, encoding="utf8")


p = Path("video/scene_mirror.js")
s = p.read_text(encoding="utf8")
s = s.replace("11.9666667", "12.0").replace("11.18", "11.2")
p.write_text(s, encoding="utf8")
patch("video/scene_mirror.js", [
    ("const tall = 1 + 0.64 * (ss(5.1, 6.2, t) - ss(8.4, 9.6, t));",
     "const tall = 1 + 0.86 * ss(5.1, 6.2, t) - 0.22 * ss(6.3, 6.4, t) - 0.64 * ss(8.4, 9.6, t);"),
    ("else if (t < 6.4) camMix([0.9, 0.3, -0.9, 0, 2.2, MZ, 40], [0.7, 0.22, -1.3, 0, 2.5, MZ, 40], easeOut(seg(t, 5.0, 6.4)));",
     "else if (t < 6.4) camMix([2.7, 0.85, 10.5, 0.55, 2.05, MZ, 21], [2.5, 0.8, 9.3, 0.55, 2.1, MZ, 21], easeOut(seg(t, 5.0, 6.4)));"),
])
patch("video/choreo.js", [
    ("T.add(11.18, P(M_LEAN,", "T.add(11.2, P(M_LEAN,"),
    ("T.add(11.98, P(M_STAND,", "T.add(12.0, P(M_STAND,"),
])
patch("video/scene_hook.js", [
    ("show(twin, place(dancerPose(t, 0, true), lerp(0.95, 0, fr), lerp(1.0, 3.5, fr), 180 * fr), L_REAL);",
     "show(twin, place(dancerPose(t, 0, true), lerp(0.95, 1.05, fr), lerp(1.0, 3.3, fr), 204 * fr), L_REAL);"),
])
patch("work/build_final.sh", [
    ("-c:v copy -c:a aac -b:a 320k",
     "-c:v copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -c:a aac -b:a 320k"),
])
print("patched")
