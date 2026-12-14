"""Builds mv/src/data.js from the analysis files in song/.

All times are converted to the passage.mp3 clock (analysis clock minus 25,057 us) and cut to
the passage (0 .. DUR). Run from the project folder:  python -X utf8 build/gen_data.py
"""
import json, re, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OFF = 25057
BEAT, BAR, S16 = 0.8, 3.2, 0.2

with wave.open(str(ROOT / "work/audio/passage.wav"), "rb") as w:   # decoded passage.mp3 (ffmpeg, pcm_s16le)
    DUR = w.getnframes() / w.getframerate()

rep = json.load(open(ROOT / "song/report.json", encoding="utf-8"))
env = json.load(open(ROOT / "song/envelopes.json", encoding="utf-8"))
obs = rep["observations"]
sec = lambda us: (us - OFF) / 1e6

def snap(t, grid=0.1, tol=0.045):
    g = round(t / grid) * grid
    return round(g, 3) if abs(g - t) <= tol else round(t, 3)

hits = {"kick": [], "snare_or_clap": [], "hihat_or_cymbal": []}
resid = []
for o in obs:
    if o["name"] != "drum_hit":
        continue
    t = sec(o["time_us"])
    if t > DUR:
        continue
    s = snap(t)
    resid.append(s - t)
    hits[o["value"]["class"]].append([s, round(o["value"]["strength"], 3)])
print("drum hits:", {k: len(v) for k, v in hits.items()}, "mean snap shift ms:", round(1e3 * sum(resid) / len(resid), 1))

# Lyric lines: the owner-confirmed text from song/lyrics-passage.md, timed by the report's line/word times.
conf = []
for line in open(ROOT / "song/lyrics-passage.md", encoding="utf-8"):
    m = re.match(r"- (\d+):(\d+\.\d)\s+(.*)$", line.strip())
    if m:
        txt = m.group(3)
        unsure = "(first word uncertain)" in txt
        txt = re.sub(r"\s*\(.*?\)", "", txt).strip()
        conf.append({"t": int(m.group(1)) * 60 + float(m.group(2)), "text": txt, "firstWordUncertain": unsure})

rlines = sorted([o for o in obs if o["name"] == "lyric_line" and sec(o["start_us"]) < DUR], key=lambda o: o["start_us"])
rwords = sorted([o for o in obs if o["name"] == "lyric_word" and sec(o["start_us"]) < DUR], key=lambda o: o["start_us"])
assert len(rlines) == len(conf) == 26, (len(rlines), len(conf))
lines = []
for i, (L, c) in enumerate(zip(rlines, conf)):
    assert abs(sec(L["start_us"]) - c["t"]) < 0.06, (i, sec(L["start_us"]), c["t"])
    ws = [w for w in rwords if L["start_us"] <= w["start_us"] < L["end_us"]]
    ctext = c["text"].split()
    words = []
    for j, w in enumerate(ws):
        # confirmed spelling where the word counts match (they do for every line fully inside the passage)
        txt = ctext[j] if len(ctext) >= len(ws) and j < len(ctext) else w["value"]["text"].strip()
        words.append({"w": txt, "t0": round(sec(w["start_us"]), 3), "t1": round(min(DUR, sec(w["end_us"])), 3)})
    text = c["text"]
    if c["firstWordUncertain"]:
        # nobody is sure of this word: it must never reach the screen, so it does not even enter the page data
        words[0]["w"] = "[?]"
        text = "[?] " + text.split(" ", 1)[1]
    lines.append({"i": i, "t0": round(sec(L["start_us"]), 3), "t1": round(min(DUR, sec(L["end_us"])), 3),
                  "text": text, "firstWordUncertain": c["firstWordUncertain"], "words": words})

n = int(DUR * 100) + 2
S = env["series"]
series = {
    "loud": [round(v, 1) for v in S["loudness_dbfs"][:n]],
    "low": [round(v, 3) for v in S["low"][:n]],
    "mid": [round(v, 3) for v in S["mid"][:n]],
    "high": [round(v, 3) for v in S["high"][:n]],
    "onset": [round(v, 3) for v in S["onset_strength"][:n]],
    "vox": [round(v, 3) for v in S["layer_vocals"][:n]],
    "drums": [round(v, 3) for v in S["layer_drums"][:n]],
    "bass": [round(v, 3) for v in S["layer_bass"][:n]],
    "other": [round(v, 3) for v in S["layer_other"][:n]],
}

bass = [[round(sec(o["start_us"]), 3), round(sec(o["end_us"]), 3), o["value"]["midi"], round(o["value"]["amplitude"], 3)]
        for o in obs if o["name"] == "note" and o["value"]["layer"] == "bass" and sec(o["start_us"]) < DUR]
melody = [[round(sec(o["start_us"]), 3), round(sec(o["end_us"]), 3), o["value"]["midi"]]
          for o in obs if o["name"] == "melody_note" and sec(o["start_us"]) < DUR]

sections = [
    {"id": "hook1", "t0": 0.0, "t1": 12.8, "bars": [0, 4], "note": "hook, no drums; bass out ~10.0-11.2; lone kicks 11.2, 12.0"},
    {"id": "verseA", "t0": 12.8, "t1": 25.6, "bars": [4, 8], "note": "quiet: hats on 16ths, snare on beats 2 and 4, no kick; hits stop 23.8"},
    {"id": "verseB", "t0": 25.6, "t1": 51.2, "bars": [8, 16], "note": "drop: kick + 808; per-bar gap bar+0.8..1.4"},
    {"id": "break", "t0": 51.2, "t1": 54.4, "bars": [16, 17], "note": "drums and bass out; lone kicks 52.8, 53.6, (54.4)"},
    {"id": "hook2", "t0": 54.4, "t1": 67.2, "bars": [17, 21], "note": "loudest; full beat"},
    {"id": "hook3", "t0": 67.2, "t1": round(DUR, 6), "bars": [21, 25], "note": "hook again; audio ends abruptly at DUR mid-line"},
]

out = ROOT / "mv/src/data.js"
out.parent.mkdir(parents=True, exist_ok=True)
J = lambda v: json.dumps(v, separators=(",", ":"), ensure_ascii=False)
with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write("// GENERATED by build/gen_data.py from song/report.json, song/envelopes.json and song/lyrics-passage.md.\n")
    f.write("// All times are seconds on the passage.mp3 clock. Drum hits are snapped to the 0.1 s grid they sit on.\n")
    f.write(f"export const DUR = {DUR!r};\nexport const FPS = 30;\nexport const NFRAMES = {int(DUR * 30)};\n")
    f.write(f"export const BPM = 75, BEAT = {BEAT}, BAR = {BAR}, S16 = {S16};\n")
    f.write(f"export const KICKS = {J(hits['kick'])};\nexport const SNARES = {J(hits['snare_or_clap'])};\nexport const HATS = {J(hits['hihat_or_cymbal'])};\n")
    f.write(f"export const LINES = {J(lines)};\n")
    f.write(f"export const SECTIONS = {J(sections)};\n")
    f.write(f"export const BASS_NOTES = {J(bass)};\nexport const MELODY_NOTES = {J(melody)};\n")
    f.write("export const ENV_RATE = 100;\n")
    f.write(f"export const ENV = {J(series)};\n")
print("wrote", out, out.stat().st_size, "bytes; DUR", DUR, "frames", int(DUR * 30), "lines", len(lines), "words", sum(len(l['words']) for l in lines))
for l in lines:
    if len(l["words"]) != len(l["text"].split()):
        print("  word-count mismatch line", l["i"], len(l["words"]), len(l["text"].split()), l["text"])
