"""Build work/page/songdata.json: the timing data the video page reads.

Sources
- song/report.json   drum hits, lyric words/lines (analysis clock: subtract 25,057 us)
- song/envelopes.json layer strengths (voice, bass, drums, other)
- work/audio/passage.wav  decoded from song/passage.mp3; band envelopes are measured here

Everything is written on the passage clock (0 = first decoded sample of passage.mp3).
"""
import json
import wave
from pathlib import Path

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
OFF = 25057  # us, analysis clock -> passage clock
HIT_BIAS = 0.017  # s: the report's drum onsets sit ~17 ms before the measured attack (checked on isolated kicks)
ENV_LEAD = 0.023  # s: envelopes.json values lead the decoded audio by ~23 ms (checked by cross-correlation)

w = wave.open(str(ROOT / "work/audio/passage.wav"), "rb")
sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
x = np.frombuffer(w.readframes(n), dtype=np.int16).reshape(-1, ch).astype(np.float64) / 32768
mono = x.mean(axis=1)
dur = n / sr

RATE = 200  # Hz for measured envelopes
hop = sr / RATE


def band_env(sig, win_s=0.020):
    win = int(win_s * sr)
    p = np.sqrt(np.convolve(sig ** 2, np.ones(win) / win, "same"))
    idx = (np.arange(int(dur * RATE) + 1) * hop).astype(int).clip(0, n - 1)
    return p[idx]


def bp(lo, hi):
    if lo is None:
        sos = signal.butter(4, hi, "lp", fs=sr, output="sos")
    elif hi is None:
        sos = signal.butter(4, lo, "hp", fs=sr, output="sos")
    else:
        sos = signal.butter(4, [lo, hi], "bp", fs=sr, output="sos")
    return signal.sosfiltfilt(sos, mono)


def norm(a):
    return np.clip(a / np.percentile(a, 99), 0, 1.5)


env = {
    "rms": norm(band_env(mono, 0.030)),
    "low": norm(band_env(bp(None, 150))),
    "mid": norm(band_env(bp(150, 2500))),
    "high": norm(band_env(bp(2500, None), 0.010)),
}

e = json.load(open(ROOT / "song/envelopes.json", encoding="utf-8"))
te = np.arange(e["count"]) * e["step_us"] / 1e6 + ENV_LEAD
tq = np.arange(int(dur * RATE) + 1) / RATE
for src, name in (("layer_vocals", "vox"), ("layer_bass", "bass"), ("layer_drums", "drums"), ("layer_other", "other")):
    env[name] = np.interp(tq, te, np.array(e["series"][src]))

r = json.load(open(ROOT / "song/report.json", encoding="utf-8"))
obs = r["observations"]
cls = {"kick": 0, "snare_or_clap": 1, "hihat_or_cymbal": 2}
hits = []
for o in obs:
    if o["name"] != "drum_hit":
        continue
    t = (o["time_us"] - OFF) / 1e6 + HIT_BIAS
    if t > dur:
        continue
    snapped = round(t / 0.1) * 0.1  # the song sits on an exact 75 BPM grid; 0.1 s = a 32nd note = 3 frames
    hits.append([round(snapped, 3), cls[o["value"]["class"]], o["value"]["strength"], round(t - snapped, 4)])
resid = np.array([h[3] for h in hits])
print(f"hits {len(hits)}; residual to 0.1 s grid: mean {resid.mean()*1000:.1f} ms, max abs {np.abs(resid).max()*1000:.1f} ms")
hits = [h[:3] for h in hits]

words, lines = [], []
for o in obs:
    if o["name"] == "lyric_word":
        t0 = (o["start_us"] - OFF) / 1e6
        if t0 < dur:
            words.append([round(t0, 3), round((o["end_us"] - OFF) / 1e6, 3), o["value"]["text"]])
    if o["name"] == "lyric_line":
        t0 = (o["start_us"] - OFF) / 1e6
        if t0 < dur:
            lines.append([round(t0, 3), round((o["end_us"] - OFF) / 1e6, 3), o["value"]["text"]])

out = {
    "dur": dur,
    "bpm": 75.0,
    "beat": 0.8,
    "rate": RATE,
    "env": {k: [int(round(v * 1000)) for v in a] for k, a in env.items()},
    "hits": hits,
    "words": words,
    "lines": lines,
}
dst = ROOT / "work/page/songdata.json"
dst.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
print("wrote", dst, dst.stat().st_size, "bytes; dur", dur, "env samples", len(tq))
k = [h for h in hits if h[1] == 0]
print("kicks", len(k), "snares", len([h for h in hits if h[1] == 1]), "hats", len([h for h in hits if h[1] == 2]))
print("first kicks", k[:6])
