"""Checks on final/music-video.mp4. Prints a report and writes work/verify.json.

  python -X utf8 work/scripts/verify.py [path]

1. Container and streams (ffprobe): codec, size, frame rate, pixel format, durations, frame count.
2. Plays to the end: the whole file is decoded (video and audio) and the frames are counted.
3. The song is the song: the AAC track is decoded and compared with song/passage.mp3 sample by sample
   (length, offset by cross-correlation, level, correlation). No listening is involved.
4. Picture against music: brightness jumps in the decoded picture are compared with the low-band (kick)
   onsets measured from the same audio, and scene cuts are checked against the bar grid.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
VIDEO = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "final" / "music-video.mp4"
SONG = ROOT / "song" / "passage.mp3"
SR = 44100
rep = {}


def probe(path, entries, stream=None):
    cmd = ["ffprobe", "-v", "error", "-of", "json", "-show_entries", entries]
    if stream:
        cmd += ["-select_streams", stream]
    return json.loads(subprocess.run(cmd + [str(path)], capture_output=True, text=True, check=True).stdout)


def pcm(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-f", "s16le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).reshape(-1, 2).astype(np.float64) / 32768


# ---------------------------------------------------------------- 1. container
v = probe(VIDEO, "stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,duration,color_space,color_range,color_transfer,color_primaries,field_order", "v:0")["streams"][0]
a = probe(VIDEO, "stream=codec_name,profile,sample_rate,channels,duration,nb_frames,bit_rate", "a:0")["streams"][0]
f = probe(VIDEO, "format=duration,size,bit_rate,format_name")["format"]
s = probe(SONG, "format=duration")["format"]
rep["video"] = v
rep["audio"] = a
rep["format"] = f
rep["song_duration"] = float(s["duration"])
print("VIDEO ", v)
print("AUDIO ", a)
print("FORMAT", f)
print(f"song file duration {float(s['duration']):.6f} s; mp4 duration {float(f['duration']):.6f} s; difference {float(f['duration']) - float(s['duration']):+.6f} s")
ok = (v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p" and v["width"] == 1920 and v["height"] == 1080
      and v["r_frame_rate"] == "30/1" and a["codec_name"] == "aac")
rep["spec_ok"] = bool(ok)
print("spec (1920x1080, 30 fps, h264 yuv420p, aac):", "OK" if ok else "MISMATCH")

# ---------------------------------------------------------------- 2. full decode
r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VIDEO), "-map", "0:v:0", "-f", "null", "-", "-map", "0:a:0", "-f", "null", "-"],
                   capture_output=True, text=True)
errs = r.stderr.strip()
cnt = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", str(VIDEO)],
                     capture_output=True, text=True, check=True).stdout.strip().split(",")[0].strip()
rep["decode_errors"] = errs
rep["decoded_frames"] = int(cnt)
print(f"full decode: {'no errors' if not errs else errs[:300]}; frames decoded {cnt} (= {int(cnt) / 30:.4f} s)")

# ---------------------------------------------------------------- 3. audio identity
ref = pcm(SONG)
out = pcm(VIDEO)
print(f"samples: song {len(ref)} ({len(ref) / SR:.6f} s), mp4 audio {len(out)} ({len(out) / SR:.6f} s), difference {len(out) - len(ref)} samples")
n = min(len(ref), len(out))
rm, om = ref[:n].mean(axis=1), out[:n].mean(axis=1)
# offset: cross-correlate a decimated copy for the coarse lag, then full rate around it
dec = 8
c = signal.correlate(om[::dec], rm[::dec], mode="full", method="fft")
lag0 = (np.argmax(c) - (len(rm[::dec]) - 1)) * dec
lags = np.arange(lag0 - 2 * dec, lag0 + 2 * dec + 1)
seg = slice(SR * 5, SR * 60)
best = max(lags, key=lambda L: float(np.dot(om[seg], np.roll(rm, L)[seg])))
corr = float(np.corrcoef(om[seg], np.roll(rm, best)[seg])[0, 1])
gain_db = 20 * np.log10(np.sqrt(np.mean(om ** 2)) / np.sqrt(np.mean(rm ** 2)))
# drift: the lag measured near the start and near the end must agree
def lag_at(t0, t1):
    sg = slice(int(SR * t0), int(SR * t1))
    cc = signal.correlate(om[sg], rm[sg], mode="full", method="fft")
    return int(np.argmax(cc) - (sg.stop - sg.start - 1))
l_start, l_end = lag_at(2, 12), lag_at(66, 78)
rep["audio_check"] = {"song_samples": len(ref), "mp4_samples": len(out), "lag_samples": int(best), "lag_ms": best / SR * 1000,
                      "lag_start": l_start, "lag_end": l_end, "correlation": corr, "level_change_db": float(gain_db)}
print(f"audio offset {best} samples ({best / SR * 1000:+.3f} ms); at the start {l_start}, at the end {l_end} samples; correlation {corr:.5f}; level change {gain_db:+.3f} dB")
# is the whole song there? the first and the last half second, sample against sample
whole = len(out) >= len(ref)
head_c = float(np.corrcoef(out[: SR // 2].mean(axis=1), ref[: SR // 2].mean(axis=1))[0, 1])
tail_c = float(np.corrcoef(out[len(ref) - SR // 2: len(ref)].mean(axis=1), ref[len(ref) - SR // 2:].mean(axis=1))[0, 1]) if whole else float("nan")
rep["audio_check"].update({"covers_whole_song": bool(whole), "first_half_second_correlation": head_c, "last_half_second_correlation": tail_c})
print(f"whole song present: {'yes' if whole else 'NO'} (mp4 audio has {len(out) - len(ref):+d} samples relative to the song); first 0.5 s correlation {head_c:.5f}, last 0.5 s correlation {tail_c:.5f}")

# ---------------------------------------------------------------- 4. picture against music
# small grey frames of the final file
W, H = 96, 54
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VIDEO), "-map", "0:v:0", "-vf", f"scale={W}:{H}", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
                     capture_output=True, check=True).stdout
fr = np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W).astype(np.float64)
nf = len(fr)
mean = fr.mean(axis=(1, 2))
diff = np.r_[0, np.abs(fr[1:] - fr[:-1]).mean(axis=(1, 2))]
print(f"picture: {nf} frames; first frame mean {mean[0]:.1f}, last frame mean {mean[-1]:.1f} (0-255); darkest frame mean {mean.min():.2f} at {mean.argmin() / 30:.2f} s")
rep["frames_small"] = nf
rep["last_frame_mean"] = float(mean[-1])

# scene cuts and other hard changes: local peaks of the frame difference, compared with the beat grid.
# One beat = 24 frames, one 8th note = 12 frames, one 16th = 6 frames (75 BPM at 30 fps).
thr = np.percentile(diff, 97.0)
cuts = [i for i in range(2, nf - 2) if diff[i] > thr and diff[i] == diff[i - 3: i + 4].max() and diff[i] > 2.2 * np.median(diff[max(0, i - 12): i + 13])]
on8 = [i for i in cuts if i % 12 == 0]
on16 = [i for i in cuts if i % 6 == 0 and i % 12 != 0]
other = [i for i in cuts if i % 6 != 0]
print(f"hard changes in the picture: {len(cuts)}; on an 8th-note line (frame multiple of 12): {len(on8)}; on a 16th-note line (multiple of 6): {len(on16)}; elsewhere: {len(other)}")
print("  at frames:", cuts)
print("  elsewhere (frame, seconds):", [(i, round(i / 30, 3)) for i in other])
rep["hard_changes"] = {"frames": cuts, "on_8th_line": len(on8), "on_16th_line": len(on16), "elsewhere": other}

# ---- the beat grid in the audio of the mp4 itself
mono = out.mean(axis=1)
low = signal.sosfiltfilt(signal.butter(4, 150, "lp", fs=SR, output="sos"), mono)
# (a) five kicks that stand alone in the song (no bass or other drums around them): where does the low band start to move?
iso = {}
for g in (11.2, 12.0, 52.8, 53.6, 54.4):
    a0, b0 = int((g - 0.08) * SR), int((g + 0.08) * SR)
    seg_ = np.abs(low[a0:b0]); pre = np.abs(low[a0:a0 + int(0.03 * SR)]).max()
    iso[g] = (a0 + int(np.argmax(seg_ > max(3 * pre, 0.02)))) / SR - g
print("isolated kicks, onset minus the 0.8 s grid line:", ", ".join(f"{g:.1f}s {d * 1000:+.1f} ms" for g, d in iso.items()))
rep["isolated_kick_onset_minus_grid_ms"] = {str(g): d * 1000 for g, d in iso.items()}
# (b) which 16th-note grid lines carry a kick: rise of the low-band level across the line
env = np.sqrt(np.convolve(low ** 2, np.ones(441) / 441, "same"))
def lvl(t0, t1):
    return float(env[int(t0 * SR): int(t1 * SR)].mean())
grid = np.arange(0.2, len(mono) / SR - 0.2, 0.2)
rise = np.array([lvl(g + 0.015, g + 0.06) - lvl(g - 0.05, g - 0.005) for g in grid])
kick_t = grid[rise > 0.30 * rise.max()]
print(f"grid lines with a kick (low-band level jumps across the line): {len(kick_t)}")

# ---- picture: brightness step from one frame to the next (cuts removed), averaged around every kick
pv = np.diff(mean, prepend=mean[0])
mask = np.ones(nf, bool)
for c in cuts:
    mask[max(0, c - 1): c + 2] = False
res = {}
for name, t0, t1 in (("verse with the full beat (25.6-51.0 s)", 25.6, 51.0), ("hooks (54.4-79.0 s)", 54.4, 79.0)):
    ks = [t for t in kick_t if t0 <= t < t1 - 0.4]
    J = np.arange(-6, 7)
    acc = np.zeros(len(J)); cnt_ = np.zeros(len(J))
    for t in ks:
        n0 = int(round(t * 30))
        for k, j in enumerate(J):
            n = n0 + j
            if 0 < n < nf and mask[n]:
                acc[k] += pv[n]; cnt_[k] += 1
    avg = acc / np.maximum(cnt_, 1)
    jbest = int(J[np.argmax(avg)])
    others = np.delete(avg, np.argmax(avg))
    z = (avg.max() - others.mean()) / (others.std() + 1e-9)
    res[name] = {"kicks": len(ks), "frame_of_largest_brightening": jbest, "ms": jbest / 30 * 1000, "sigma": float(z), "profile": [float(x) for x in avg]}
    print(f"brightness step around each kick, {name}: {len(ks)} kicks; the largest average brightening is at frame offset {jbest:+d} ({jbest / 30 * 1000:+.0f} ms), {z:.1f} sigma above the other offsets")
    print("   average step by frame offset -6..+6:", " ".join(f"{x:+.2f}" for x in avg))
rep["picture_vs_kick"] = res

(ROOT / "work" / "verify.json").write_text(json.dumps(rep, indent=1), encoding="utf-8")
print("wrote work/verify.json")
