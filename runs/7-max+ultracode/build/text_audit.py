"""List every string that the video ever draws as text (and with which font), by stepping through all frames.

  python -X utf8 build/text_audit.py [--step 1] [--json work/text_audit.json]

The page records each distinct string passed to fillText / strokeText (core/fontguard.js). Layers are redrawn
when their content changes, so stepping through every frame in order sees every string at least once.
No screenshots are taken: this only runs the page's renderAt(t) at 480x270 with one subframe.
"""
import argparse, asyncio, json, os, subprocess, sys, tempfile, time, shutil, importlib.util
from pathlib import Path
import websockets

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("rw", ROOT / "tools/web-engine/render_web.py"); rw = importlib.util.module_from_spec(spec); spec.loader.exec_module(rw)

async def main(step, out):
    server, port = rw.start_server(ROOT / "mv")
    profile = Path(tempfile.gettempdir()) / f"ave-text-{os.getpid()}-{time.time_ns()}"; profile.mkdir(parents=True)
    chrome = subprocess.Popen([str(rw.CHROME), "--headless=new", "--no-first-run", "--disable-extensions", "--hide-scrollbars", "--mute-audio",
        "--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11", "--remote-debugging-port=0", f"--user-data-dir={profile}",
        "--window-size=480,270", "--force-device-scale-factor=1", f"http://127.0.0.1:{port}/index.html?sub=1"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        async with websockets.connect(await rw.page_socket(profile), max_size=256_000_000) as sock:
            cdp = rw.CDP(sock); await cdp.call("Runtime.enable")
            await cdp.call("Emulation.setDeviceMetricsOverride", {"width": 480, "height": 270, "deviceScaleFactor": 1, "mobile": False})
            for _ in range(1200):
                r = await cdp.evaluate("window.__ready === true ? 'yes' : (window.__error || 'no')")
                if r == "yes": break
                if r != "no": raise SystemExit("page failed: " + str(r))
                await asyncio.sleep(0.1)
            n = int(await cdp.evaluate("Math.floor(window.__info.duration * window.__info.fps)"))
            # run the loop inside the page (no screenshots, no waiting for the compositor)
            js = f"""(async () => {{ const st = window.__stage; let errs = [];
              for (let f = 0; f < {n}; f += {step}) {{ const t = f / 30; window.__t = t; try {{ if (st.beforeFrame) st.beforeFrame(t); st.renderFrame(t, window.__update); }} catch (e) {{ errs.push(f + ': ' + e.message); if (errs.length > 5) break; }} }}
              return JSON.stringify({{ errs, texts: [...window.__drawnText.entries()] }}); }})()"""
            res = json.loads(await cdp.evaluate(js))
    finally:
        subprocess.run(["taskkill", "/PID", str(chrome.pid), "/T", "/F"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        server.shutdown(); time.sleep(0.5); shutil.rmtree(profile, ignore_errors=True)
    texts = sorted(res["texts"], key=lambda kv: (kv[1]["t"] if kv[1]["t"] is not None else -1, kv[0]))
    print(f"{n} frames stepped by {step}; {len(texts)} distinct strings drawn; errors: {res['errs']}")
    for k, v in texts:
        print(f"  first at {v['t'] if v['t'] is None else round(v['t'], 2)!s:>7}  x{v['n']:<6} {v['font']:<9} {k!r}")
    if out:
        (ROOT / out).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / out).write_text(json.dumps({"frames": n, "step": step, "errors": res["errs"], "texts": texts}, indent=1), encoding="utf-8")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--step", type=int, default=1); ap.add_argument("--json", default="work/text_audit.json")
    a = ap.parse_args()
    asyncio.run(main(a.step, a.json))
