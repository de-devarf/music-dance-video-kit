"""Checks on the finished file: format, that it decodes to the end, and that the music lines up with the song.

  python -X utf8 scripts/qc.py [final/music-video.mp4]

1. Container and streams against the brief (1920x1080, 30 fps, H.264 yuv420p, AAC, length of the song).
2. A full decode of picture and sound, counting frames, with any decoder error reported.
3. Audio sync: the file's audio and the song are both decoded to PCM and cross-correlated. The lag of the peak is
   the offset between them; the correlation there says how alike they are (AAC is lossy, so not exactly 1).
4. Picture sync: a few moments where the picture changes hard on a drum hit (lights slamming on, kings landing)
   are located in the decoded frames by their jump in brightness and compared with the hit times in the song data.
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SONG = ROOT / "song" / "passage.mp3"
VIDEO = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "final" / "music-video.mp4"
SR = 44100
ok = True


def note(good: bool, text: str) -> None:
    global ok
    ok = ok and good
    print(("PASS  " if good else "FAIL  ") + text)


def probe(path: Path) -> dict:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def pcm(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0


info = probe(VIDEO)
song = probe(SONG)
v = next(s for s in info["streams"] if s["codec_type"] == "video")
a = next(s for s in info["streams"] if s["codec_type"] == "audio")
song_dur = float(song["format"]["duration"])
print(f"file: {VIDEO}  ({VIDEO.stat().st_size / 1e6:.1f} MB)")
note(v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p", f"video codec {v['codec_name']} {v.get('profile')} {v['pix_fmt']}")
note(v["width"] == 1920 and v["height"] == 1080, f"size {v['width']}x{v['height']}")
note(v["r_frame_rate"] == "30/1" and v["avg_frame_rate"] == "30/1", f"frame rate {v['r_frame_rate']} (average {v['avg_frame_rate']})")
note(a["codec_name"] == "aac", f"audio codec {a['codec_name']} {a.get('sample_rate')} Hz {a.get('channels')} ch {int(a.get('bit_rate', 0)) // 1000} kb/s")
fdur = float(info["format"]["duration"])
note(abs(fdur - song_dur) < 0.034, f"length {fdur:.3f} s; song {song_dur:.3f} s; difference {1000 * (fdur - song_dur):+.1f} ms")
print(f"      video stream {float(v['duration']):.4f} s ({v.get('nb_frames')} frames), audio stream {float(a['duration']):.4f} s")

# Full decode.
dec = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VIDEO), "-map", "0:v:0", "-f", "null", "-", "-map", "0:a:0", "-f", "null", "-"],
                     capture_output=True, text=True)
cnt = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", str(VIDEO)],
                     capture_output=True, text=True, check=True).stdout.strip()
frames = int(cnt)
note(dec.returncode == 0 and not dec.stderr.strip(), f"decodes to the end without errors ({frames} frames read)" + ("" if not dec.stderr.strip() else ": " + dec.stderr.strip()[:300]))
note(frames == round(song_dur * 30), f"frame count {frames}; expected {round(song_dur * 30)} for {song_dur:.3f} s at 30 fps")

# Audio sync by cross-correlation (FFT), on the whole length.
x, y = pcm(SONG), pcm(VIDEO)
n = 1 << int(np.ceil(np.log2(len(x) + len(y))))
c = np.fft.irfft(np.fft.rfft(y, n) * np.conj(np.fft.rfft(x, n)), n)
lag = int(np.argmax(c))
if lag > n // 2:
    lag -= n
m = min(len(x), len(y) - max(lag, 0)) - max(-lag, 0)
xs = x[max(-lag, 0):max(-lag, 0) + m]
ys = y[max(lag, 0):max(lag, 0) + m]
r = float(np.dot(xs, ys) / np.sqrt(np.dot(xs, xs) * np.dot(ys, ys)))
gain = 20 * np.log10(np.sqrt(np.mean(ys ** 2)) / np.sqrt(np.mean(xs ** 2)))
note(abs(lag) <= 2, f"audio offset against the song: {lag} samples ({1000 * lag / SR:+.3f} ms)")
note(r > 0.99, f"audio matches the song: correlation {r:.5f}, level difference {gain:+.3f} dB")
note(abs(len(y) - len(x)) <= 1100, f"audio length {len(y)} samples vs song {len(x)} ({1000 * (len(y) - len(x)) / SR:+.2f} ms)")
# Sync at the start, middle and end separately (a drift would show as different lags).
for name, s0 in (("first 10 s", 0), ("middle 10 s", len(x) // 2 - 5 * SR), ("last 10 s", len(x) - 10 * SR)):
    xa, ya = x[s0:s0 + 10 * SR], y[s0:s0 + 10 * SR]
    k = min(len(xa), len(ya))
    cc = np.fft.irfft(np.fft.rfft(ya[:k], 2 * k) * np.conj(np.fft.rfft(xa[:k], 2 * k)), 2 * k)
    lg = int(np.argmax(cc))
    lg = lg - 2 * k if lg > k else lg
    note(abs(lg) <= 2, f"  {name}: offset {lg} samples")

# Picture sync: brightness per frame around known hits.
EVENTS = [("first kick: left of the gold hall lights", 11.18), ("second kick: right of the hall lights", 11.98),
          ("level jump: first king lands, lights come up", 25.59), ("hook returns: hall lights on the downbeat", 54.385),
          ("last big kick: the two figures merge", 78.585)]


def luma(t0: float, t1: float) -> tuple[np.ndarray, int]:
    f0 = int(round(t0 * 30))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{f0 / 30:.4f}", "-i", str(VIDEO), "-t", f"{t1 - t0:.4f}", "-vf", "scale=64:36,format=gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 36 * 64).astype(np.float64)
    return arr.mean(axis=1), f0


for name, th in EVENTS:
    lum, f0 = luma(th - 0.5, th + 0.5)
    d = np.diff(lum)
    i = int(np.argmax(d))                       # the frame where brightness jumps most
    t_frame = (f0 + i + 1) / 30                 # start time of that frame
    off = t_frame - th
    note(abs(off) <= 1 / 30 + 1e-6, f"{name}: hit {th:.3f} s, picture changes on the frame at {t_frame:.3f} s ({1000 * off:+.0f} ms, jump {d[i]:.1f} levels)")

# Flashing: whole-frame brightness swings. A rough self-check, not a certified photosensitivity test.
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VIDEO), "-vf", "scale=64:36,format=gray", "-f", "rawvideo", "-"],
                     capture_output=True, check=True).stdout
m = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 36 * 64).astype(np.float64).mean(axis=1)
THR = 20.0                                      # levels of the 0-255 frame average
pts = [0]
for i in range(1, len(m) - 1):
    if (m[i] - m[i - 1]) * (m[i + 1] - m[i]) < 0:
        if abs(m[i] - m[pts[-1]]) >= THR:
            pts.append(i)
        elif len(pts) > 1 and (m[i] - m[pts[-1]]) * (m[pts[-1]] - m[pts[-2]]) > 0:
            pts[-1] = i
tt = np.array(pts[1:]) / 30.0
worst = max(int(((tt >= x) & (tt < x + 1)).sum()) for x in np.arange(0, len(m) / 30, 0.1))
note(worst <= 6, f"brightness swings of {THR:.0f}+ levels (frame average): {len(tt)} in total, at most {worst} in any one second "
     f"(a flash is two swings, so at most {worst / 2:.1f} flashes per second)")
black = int((m < 1.0).sum())
print(f"      frames with an average level under 1: {black} (the fade-in at the start)")

print("\nALL CHECKS PASSED" if ok else "\nSOME CHECKS FAILED")
sys.exit(0 if ok else 1)
