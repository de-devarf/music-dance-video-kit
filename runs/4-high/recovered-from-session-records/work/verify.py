"""Checks on final/music-video.mp4: format, full decode, audio identity and sync against
song/passage.mp3, and picture-to-music sync measured from the finished file.

python -X utf8 work/verify.py
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import scipy.signal as sg

ROOT = Path(__file__).resolve().parent.parent
FINAL = ROOT / "final" / "music-video.mp4"
SONG = ROOT / "song" / "passage.mp3"


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, **kw)


def probe(path):
    r = run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-count_frames", "-of", "json", str(path)])
    return json.loads(r.stdout)


def pcm(path, sr=44100):
    r = run(["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"])
    return np.frombuffer(r.stdout, dtype=np.float32)


print("== 1. format ==")
p = probe(FINAL)
v = next(s for s in p["streams"] if s["codec_type"] == "video")
a = next(s for s in p["streams"] if s["codec_type"] == "audio")
ps = probe(SONG)
song_dur = float(ps["format"]["duration"])
print(f"video: {v['codec_name']} {v['pix_fmt']} {v['width']}x{v['height']} r_frame_rate={v['r_frame_rate']} avg={v['avg_frame_rate']} "
      f"frames={v.get('nb_read_frames')} duration={v.get('duration')} profile={v.get('profile')}")
print(f"       colour: range={v.get('color_range')} space={v.get('color_space')} primaries={v.get('color_primaries')} trc={v.get('color_transfer')}")
print(f"audio: {a['codec_name']} {a['sample_rate']} Hz {a['channels']} ch bit_rate={a.get('bit_rate')} duration={a.get('duration')} start={a.get('start_time')}")
print(f"container duration={p['format']['duration']}  song file duration={song_dur:.6f}  difference={float(p['format']['duration']) - song_dur:+.4f} s")
ok = (v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p" and v["width"] == 1920 and v["height"] == 1080 and v["r_frame_rate"] == "30/1"
      and a["codec_name"] == "aac")
print("format ok:", ok)

print("\n== 2. full decode (plays to the end) ==")
r = run(["ffmpeg", "-v", "error", "-xerror", "-i", str(FINAL), "-f", "null", "-"])
print("decode exit code:", r.returncode, "| messages:", (r.stderr.decode(errors="replace").strip() or "none"))
r = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "csv=p=0", str(FINAL)])
pts = sorted(float(x) for x in r.stdout.decode().split() if x.strip())
gaps = np.diff(pts)
print(f"video packets: {len(pts)}, first pts {pts[0]:.4f}, last pts {pts[-1]:.4f}, frame spacing min {gaps.min():.5f} max {gaps.max():.5f}")

print("\n== 3. audio against the song file ==")
x = pcm(SONG)
y = pcm(FINAL)
print(f"samples: song {len(x)} ({len(x) / 44100:.4f} s), video audio {len(y)} ({len(y) / 44100:.4f} s)")
n = min(len(x), len(y))
# lag by cross-correlation over the whole passage (FFT)
c = sg.fftconvolve(y[:n], x[:n][::-1], mode="full")
lag = int(np.argmax(c)) - (n - 1)
print(f"lag of the video's audio against the song: {lag} samples = {lag / 44.1:.3f} ms")
xs = x[max(0, -lag):n - max(0, lag)]
ys = y[max(0, lag):n - max(0, -lag)]
m = min(len(xs), len(ys))
xs, ys = xs[:m], ys[:m]
corr = float(np.dot(xs, ys) / (np.linalg.norm(xs) * np.linalg.norm(ys)))
gain = 20 * np.log10(np.linalg.norm(ys) / np.linalg.norm(xs))
resid = 20 * np.log10(np.linalg.norm(ys - xs) / np.linalg.norm(xs))
print(f"correlation {corr:.6f}, level difference {gain:+.3f} dB, residual (AAC coding error) {resid:.1f} dB below the signal")
# lag in ten windows, to show there is no drift
win = n // 10
lags = []
for i in range(10):
    xa, ya = x[i * win:(i + 1) * win], y[i * win:(i + 1) * win]
    cc = sg.fftconvolve(ya, xa[::-1], mode="full")
    lags.append(int(np.argmax(cc)) - (len(xa) - 1))
print("lag per tenth of the song (samples):", lags)

print("\n== 4. picture against the music, measured from the finished file ==")
# mean brightness of every frame
r = run(["ffmpeg", "-v", "error", "-i", str(FINAL), "-map", "0:v:0", "-vf", "scale=64:36,format=gray", "-f", "rawvideo", "-"])
fr = np.frombuffer(r.stdout, dtype=np.uint8).reshape(-1, 36 * 64).astype(np.float32)
luma = fr.mean(axis=1)
print("frames decoded:", len(luma))
# low band of the audio in the finished file
b, a_ = sg.butter(4, 120 / 22050, "low")
low = sg.filtfilt(b, a_, y.astype(np.float64))
hop = 441
env = np.array([np.sqrt(np.mean(low[i:i + 882] ** 2)) for i in range(0, len(low) - 882, hop)])
env /= np.percentile(env, 99)


def onset_near(t, span=0.25):
    """time of the steepest rise of the low band near t"""
    i0, i1 = int((t - span) * 100), int((t + span) * 100)
    d = np.diff(env[i0:i1])
    return (i0 + int(np.argmax(d)) + 1) / 100


def flash_frame(t, span=0.3):
    """first frame near t whose brightness jumps"""
    f0, f1 = int((t - span) * 30), int((t + span) * 30)
    d = np.diff(luma[f0:f1])
    return (f0 + int(np.argmax(d)) + 1)


events = [("first kick: glass cracks", 11.2), ("second kick: glass cracks again", 12.0), ("beat drops: kings", 25.6),
          ("break hit 1", 52.8), ("break hit 2", 53.6), ("hook returns: glass bursts", 54.4), ("second hook", 67.2), ("last bar", 76.8)]
worst = 0
for name, t in events:
    ta = onset_near(t)
    f = flash_frame(t)
    tv = f / 30
    worst = max(worst, abs(tv - ta))
    print(f"{name:34s} audio low-band onset {ta:6.2f} s | brightness jump at frame {f} = {tv:6.3f} s | picture - sound = {1000 * (tv - ta):+5.0f} ms")
print(f"largest offset: {1000 * worst:.0f} ms (one frame is 33 ms)")

# cuts into the cold mirrored picture: frame-to-frame change is large at +0.8 s and +1.4 s of bars 8..14
diff = np.abs(np.diff(fr, axis=0)).mean(axis=1)
hits = 0
for bar in range(8, 15):
    for off in (0.8, 1.4):
        f = round((bar * 3.2 + off) * 30)
        if diff[f - 1] > 4 * np.median(diff):
            hits += 1
print(f"verse flips found on their frames: {hits} of 14")

print("\n== 5. black or frozen stretches ==")
r = run(["ffmpeg", "-v", "info", "-i", str(FINAL), "-map", "0:v:0", "-vf", "blackdetect=d=0.2:pix_th=0.06,freezedetect=n=0.002:d=0.4", "-f", "null", "-"])
lines = [ln for ln in r.stderr.decode(errors="replace").splitlines() if "black_start" in ln or "freeze_start" in ln or "freeze_end" in ln]
print("\n".join(lines) if lines else "none found")
print(f"darkest frame mean {luma.min():.1f}, brightest {luma.max():.1f} (0-255); frames with mean under 2: {(luma < 2).sum()}")
