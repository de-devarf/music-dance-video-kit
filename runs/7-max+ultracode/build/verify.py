"""Checks on the finished file. Nothing here listens or watches: it measures.

  python -X utf8 build/verify.py [final/music-video.mp4] [--json work/verify.json]

1. Container / streams (ffprobe): H.264, yuv420p, 1920x1080, 30 fps, frame count, AAC, durations.
2. Plays to the end: full decode of video and audio with ffmpeg, error count, decoded frame count, last frame.
3. Audio sync: the file's audio decoded to PCM is cross-correlated with song/passage.mp3 decoded to PCM
   (lag in samples, correlation at lag 0, length difference, level difference).
4. Picture sync: per-frame visual change measured from the video is compared with the drum hits of the analysis
   (how much more the picture changes on hit frames than on other frames; and the per-bar gap brightness swap).
5. Blank / frozen frame scan.
"""
import argparse, json, subprocess, sys, wave, re
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
FPS = 30


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def pcm(path, tmp):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-vn", "-ac", "2", "-ar", "44100", "-c:a", "pcm_s16le", str(tmp)], check=True)
    with wave.open(str(tmp), "rb") as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float64) / 32768
    return x


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file", nargs="?", default="final/music-video.mp4")
    ap.add_argument("--json", default="work/verify.json")
    a = ap.parse_args()
    f = ROOT / a.file if not Path(a.file).is_absolute() else Path(a.file)
    R = {"file": str(f), "size_bytes": f.stat().st_size}
    ok = True

    # 1 ---- streams
    pr = json.loads(run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-count_frames", "-of", "json", str(f)]).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    au = next(s for s in pr["streams"] if s["codec_type"] == "audio")
    R["video"] = {k: v.get(k) for k in ["codec_name", "profile", "pix_fmt", "width", "height", "r_frame_rate", "avg_frame_rate", "nb_frames", "nb_read_frames", "duration", "start_time", "color_range", "color_space", "bit_rate"]}
    R["audio"] = {k: au.get(k) for k in ["codec_name", "profile", "sample_rate", "channels", "duration", "start_time", "nb_frames", "bit_rate"]}
    R["format"] = {k: pr["format"].get(k) for k in ["format_name", "duration", "start_time", "bit_rate"]}
    song = json.loads(run(["ffprobe", "-v", "error", "-show_format", "-of", "json", str(ROOT / "song/passage.mp3")]).stdout)["format"]
    R["song_duration"] = float(song["duration"])
    checks = {
        "h264": v["codec_name"] == "h264", "yuv420p": v["pix_fmt"] == "yuv420p", "1920x1080": (v["width"], v["height"]) == (1920, 1080),
        "30fps": v["r_frame_rate"] == "30/1" and v["avg_frame_rate"] == "30/1", "aac": au["codec_name"] == "aac",
        "frames_2375": int(v["nb_read_frames"]) == int(R["song_duration"] * FPS),
        "format_duration_matches_song_within_10ms": abs(float(pr["format"]["duration"]) - R["song_duration"]) < 0.010,
        "audio_duration_matches_song_within_2ms": abs(float(au["duration"]) - R["song_duration"]) < 0.002,
        "video_starts_at_0": abs(float(v.get("start_time", 0))) < 1e-6, "audio_starts_at_0": abs(float(au.get("start_time", 0))) < 1e-6,
    }
    R["stream_checks"] = checks

    # 2 ---- full decode
    d = run(["ffmpeg", "-v", "error", "-xerror", "-i", str(f), "-map", "0:v:0", "-map", "0:a:0", "-f", "null", "-"])
    R["decode_errors"] = d.stderr.strip()[:2000]
    checks["decodes_without_error"] = d.returncode == 0 and not d.stderr.strip()
    tmp = ROOT / "work/verify_tmp"; tmp.mkdir(parents=True, exist_ok=True)
    last = tmp / "last_frame.png"
    n = int(v["nb_read_frames"])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(f), "-vf", f"select=eq(n\\,{n - 1})", "-vframes", "1", str(last)], check=True)
    checks["last_frame_decodes"] = last.exists() and last.stat().st_size > 1000

    # 3 ---- audio sync
    a_out = pcm(f, tmp / "out.wav"); a_ref = pcm(ROOT / "song/passage.mp3", tmp / "ref.wav")
    R["audio_samples"] = {"file": len(a_out), "song": len(a_ref), "difference": len(a_out) - len(a_ref)}
    m = min(len(a_out), len(a_ref))
    xo, xr = a_out[:m].mean(axis=1), a_ref[:m].mean(axis=1)
    # lag by FFT cross-correlation on three 10 s windows (start, middle, end)
    lags = []
    for start in (0, m // 2 - 220500, m - 441000):
        seg_o, seg_r = xo[start:start + 441000], xr[start:start + 441000]
        nfft = 1 << 20
        c = np.fft.irfft(np.fft.rfft(seg_o, nfft) * np.conj(np.fft.rfft(seg_r, nfft)), nfft)
        k = int(np.argmax(c)); k = k - nfft if k > nfft // 2 else k
        lags.append(k)
    corr0 = float(np.corrcoef(xo, xr)[0, 1])
    rms_o, rms_r = float(np.sqrt((xo ** 2).mean())), float(np.sqrt((xr ** 2).mean()))
    R["audio_sync"] = {"lag_samples_start_mid_end": lags, "lag_ms": [round(k / 44.1, 3) for k in lags], "correlation_at_zero_lag": round(corr0, 5),
                       "level_difference_db": round(20 * np.log10(rms_o / rms_r), 3), "tail_rms_last_50ms_file_vs_song": [float(np.sqrt((xo[-2205:] ** 2).mean())), float(np.sqrt((xr[-2205:] ** 2).mean()))]}
    checks["audio_lag_zero"] = all(abs(k) <= 2 for k in lags)
    checks["audio_same_content"] = corr0 > 0.99
    # AAC is coded in frames of 1024 samples, so the decoded track runs past the song by up to one frame of padding;
    # the container's edit list declares the true length (checked above). The padding must be (near) silent.
    extra = a_out[len(a_ref):].mean(axis=1) if len(a_out) > len(a_ref) else np.zeros(1)
    R["audio_sync"]["decoded_padding_samples"] = int(max(0, len(a_out) - len(a_ref)))
    R["audio_sync"]["decoded_padding_peak"] = float(np.abs(extra).max())
    checks["audio_decoded_length_within_one_aac_frame"] = 0 <= len(a_out) - len(a_ref) <= 1024
    checks["audio_not_shorter_than_song"] = len(a_out) >= len(a_ref)
    checks["audio_same_level_within_0.2dB"] = abs(R["audio_sync"]["level_difference_db"]) < 0.2

    # 4 ---- picture: per-frame change and brightness at 160x90 grey
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-vf", "scale=160:90:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    fr = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 90, 160).astype(np.float32)
    R["decoded_frames"] = int(len(fr))
    checks["decoded_frame_count_2375"] = len(fr) == int(R["song_duration"] * FPS)
    lum = fr.mean(axis=(1, 2))
    diff = np.concatenate([[0], np.abs(fr[1:] - fr[:-1]).mean(axis=(1, 2))])
    src = (ROOT / "mv/src/data.js").read_text(encoding="utf-8")
    hits = {name: [t for t, _ in json.loads(re.search(rf"export const {name} = (\[.*?\]);", src).group(1))] for name in ("KICKS", "SNARES")}
    def hit_stat(times, lo=25.6):
        fs = sorted({int(round(t * FPS)) for t in times if t >= lo and round(t * FPS) < len(diff)})
        on = np.array([max(diff[k], diff[min(k + 1, len(diff) - 1)]) for k in fs])
        mask = np.ones(len(diff), bool)
        for k in fs:
            mask[max(0, k - 1):k + 3] = False
        mask[: int(lo * FPS)] = False
        off = diff[mask]
        local_peak = sum(1 for k in fs if max(diff[k], diff[min(k + 1, len(diff) - 1)]) >= np.median(diff[max(0, k - 8):k + 9]) * 1.5)
        return {"hits": len(fs), "median_change_on_hit_frames": round(float(np.median(on)), 2), "median_change_elsewhere": round(float(np.median(off)), 2),
                "ratio": round(float(np.median(on) / max(1e-6, np.median(off))), 2), "hits_with_local_peak": local_peak}
    R["picture_sync"] = {"kicks": hit_stat(hits["KICKS"]), "snares": hit_stat(hits["SNARES"])}
    # the gap: brightness in the gap window vs the half second before it, per bar
    gaps = []
    for b in list(range(8, 16)) + list(range(17, 25)):
        t0 = b * 3.2
        g0, g1 = int(round((t0 + 0.8) * FPS)), int(round((t0 + 1.4) * FPS))
        if g1 + 1 >= len(diff):
            continue
        gaps.append({"bar": b, "change_into_gap": round(float(diff[g0]), 2), "change_out_of_gap": round(float(diff[g1]), 2),
                     "lum_before": round(float(lum[g0 - 12:g0].mean()), 1), "lum_in_gap": round(float(lum[g0 + 2:g1 - 1].mean()), 1), "lum_after": round(float(lum[g1 + 1:g1 + 10].mean()), 1)})
    R["gap_bars"] = gaps
    R["gap_summary"] = {"bars_with_cut_into_gap": sum(1 for g in gaps if g["change_into_gap"] > 6), "bars_with_cut_out_of_gap": sum(1 for g in gaps if g["change_out_of_gap"] > 6), "bars": len(gaps)}

    # 5 ---- blank / frozen
    dark = [int(i) for i in np.nonzero(lum < 2.0)[0]]
    still = [int(i) for i in np.nonzero(diff[1:] < 0.02)[0] + 1]
    R["frames_darker_than_2_of_255"] = dark[:50]; R["count_dark"] = len(dark)
    R["frames_identical_to_previous"] = still[:80]; R["count_identical"] = len(still)
    R["luminance"] = {"min": float(lum.min()), "max": float(lum.max()), "mean": float(lum.mean()), "first": float(lum[0]), "last": float(lum[-1])}

    checks = {k: bool(val) for k, val in checks.items()}
    R["checks"] = checks; R["stream_checks"] = None
    R["all_checks_pass"] = all(checks.values())
    out = ROOT / a.json; out.parent.mkdir(parents=True, exist_ok=True)
    np_default = lambda o: o.item() if hasattr(o, "item") else str(o)
    out.write_text(json.dumps(R, indent=1, default=np_default), encoding="utf-8")
    print(json.dumps({k: R[k] for k in ["video", "audio", "format", "song_duration", "audio_samples", "audio_sync", "decoded_frames", "picture_sync", "gap_summary", "count_dark", "count_identical", "luminance", "checks", "all_checks_pass"]}, indent=1, default=np_default))
    sys.exit(0 if R["all_checks_pass"] else 1)


if __name__ == "__main__":
    main()
