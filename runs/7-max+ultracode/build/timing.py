"""Print how long the page takes per frame at given times:  python -X utf8 build/timing.py 13.0,15.2 "only=s04_room&sub=12" """
import asyncio, json, sys, importlib.util, argparse
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("rw", ROOT / "tools/web-engine/render_web.py"); rw = importlib.util.module_from_spec(spec); spec.loader.exec_module(rw)
import subprocess, tempfile, os, time, websockets

async def main(times, query):
    page = ROOT / "mv"
    server, port = rw.start_server(page)
    profile = Path(tempfile.gettempdir()) / f"ave-timing-{os.getpid()}-{time.time_ns()}"; profile.mkdir(parents=True)
    chrome = subprocess.Popen([str(rw.CHROME), "--headless=new", "--no-first-run", "--disable-extensions", "--hide-scrollbars", "--mute-audio",
        "--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11", "--remote-debugging-port=0", f"--user-data-dir={profile}",
        "--window-size=1920,1080", "--force-device-scale-factor=1", f"http://127.0.0.1:{port}/index.html?{query}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        async with websockets.connect(await rw.page_socket(profile), max_size=256_000_000) as sock:
            cdp = rw.CDP(sock); await cdp.call("Runtime.enable")
            await cdp.call("Emulation.setDeviceMetricsOverride", {"width": 1920, "height": 1080, "deviceScaleFactor": 1, "mobile": False})
            for _ in range(600):
                r = await cdp.evaluate("window.__ready === true ? 'yes' : (window.__error || 'no')")
                if r == "yes": break
                if r != "no": raise SystemExit("page failed: " + str(r))
                await asyncio.sleep(0.1)
            for t in times:
                await cdp.evaluate(f"window.renderAt({t})")
                t0 = time.time(); await cdp.evaluate(f"window.renderAt({t + 1/30})"); dt = time.time() - t0
                print(t, await cdp.evaluate("JSON.stringify(window.__info.last)"), f"renderAt wall {dt*1000:.0f} ms")
    finally:
        subprocess.run(["taskkill", "/PID", str(chrome.pid), "/T", "/F"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        server.shutdown()
        import shutil; time.sleep(0.5); shutil.rmtree(profile, ignore_errors=True)

if __name__ == "__main__":
    asyncio.run(main([float(x) for x in sys.argv[1].split(",")], sys.argv[2] if len(sys.argv) > 2 else "sub=12"))
