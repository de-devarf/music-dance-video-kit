"""Play final/music-video.mp4 in a real player to the end and report what the player saw.

The player is headless Chrome's <video> element (muted, nothing is shown or heard). Run from the project folder:

  python -X utf8 work/scripts/playcheck.py [rate]

`rate` is the playback speed (default 1 = real time, about 80 s). Writes work/playcheck.json.
"""
import asyncio
import functools
import http.server
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

import websockets

ROOT = Path(__file__).resolve().parents[2]
CHROME = Path(os.environ.get("AVE_CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe"))
RATE = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)

PAGE = """<!doctype html><meta charset=utf-8><body style="margin:0;background:#000">
<video id=v src="/music-video.mp4" muted playsinline preload="auto" style="width:960px"></video>
<script>
const v = document.getElementById('v'); window.__r = {events: []};
for (const e of ['loadedmetadata', 'canplaythrough', 'playing', 'ended', 'error', 'stalled'])
  v.addEventListener(e, () => window.__r.events.push([e, Number(v.currentTime.toFixed(3))]));
v.addEventListener('loadedmetadata', () => { v.playbackRate = %RATE%; v.play().catch((e) => { window.__r.playError = String(e); }); });
window.__state = () => { const q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : null; return JSON.stringify({
  ended: v.ended, currentTime: v.currentTime, duration: v.duration, width: v.videoWidth, height: v.videoHeight,
  error: v.error ? (v.error.code + ' ' + v.error.message) : null,
  frames: q ? { total: q.totalVideoFrames, dropped: q.droppedVideoFrames } : null,
  played: Array.from({ length: v.played.length }, (_, i) => [v.played.start(i), v.played.end(i)]), log: window.__r }); };
</script>""".replace("%RATE%", str(RATE))


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?")[0] in ("/", "/index.html"):
            body = PAGE.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, *a):
        pass


async def main():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT / "final")))
    server.handle_error = lambda *a: None   # Chrome drops the connection when it is closed; not an error
    threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_address[1]
    tmp = ROOT / "work" / "tmp"
    tmp.mkdir(parents=True, exist_ok=True)
    profile = Path(tempfile.mkdtemp(prefix="playcheck-", dir=tmp))
    chrome = subprocess.Popen(
        [str(CHROME), "--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--mute-audio",
         "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
         "--remote-debugging-address=127.0.0.1", "--remote-debugging-port=0", f"--user-data-dir={profile}", "--window-size=1280,720",
         f"http://127.0.0.1:{port}/"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=NO_WINDOW)
    state = None
    try:
        port_file = profile / "DevToolsActivePort"
        for _ in range(300):
            if port_file.is_file() and port_file.read_text(encoding="ascii").strip():
                break
            await asyncio.sleep(0.1)
        dport = int(port_file.read_text(encoding="ascii").splitlines()[0])
        ws_url = None
        for _ in range(100):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{dport}/json/list", timeout=1) as r:
                    for p in json.load(r):
                        if p.get("type") == "page":
                            ws_url = p["webSocketDebuggerUrl"]
            except (OSError, ValueError):
                pass
            if ws_url:
                break
            await asyncio.sleep(0.1)
        async with websockets.connect(ws_url, max_size=64_000_000) as sock:
            seq = 0

            async def ev(expr):
                nonlocal seq
                seq += 1
                await sock.send(json.dumps({"id": seq, "method": "Runtime.evaluate", "params": {"expression": expr, "returnByValue": True}}))
                while True:
                    msg = json.loads(await sock.recv())
                    if msg.get("id") == seq:
                        return msg.get("result", {}).get("result", {}).get("value")

            t0 = time.time()
            limit = 79.2 / RATE + 40
            while time.time() - t0 < limit:
                raw = await ev("window.__state ? window.__state() : null")
                if raw:
                    state = json.loads(raw)
                    if state["ended"] or state["error"]:
                        break
                await asyncio.sleep(0.5)
            wall = time.time() - t0
    finally:
        subprocess.run(["taskkill", "/PID", str(chrome.pid), "/T", "/F"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False, creationflags=NO_WINDOW)
        try:
            chrome.wait(timeout=20)
        except subprocess.TimeoutExpired:
            chrome.kill()
        server.shutdown()
        for _ in range(40):
            shutil.rmtree(profile, ignore_errors=True)
            if not profile.exists():
                break
            time.sleep(0.25)
    out = {"player": "headless Chrome <video>, muted", "playback_rate": RATE, "wall_seconds": round(wall, 1), "state": state}
    (ROOT / "work" / "playcheck.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    s = state or {}
    print(f"player: headless Chrome <video> (muted), rate {RATE}x, took {wall:.1f} s")
    print(f"reached the end: {s.get('ended')}; error: {s.get('error')}; duration seen by the player {s.get('duration')} s; stopped at {s.get('currentTime')} s")
    print(f"picture {s.get('width')}x{s.get('height')}; frames presented {s.get('frames')}; played ranges {s.get('played')}")
    print("events:", s.get("log"))


asyncio.run(main())
