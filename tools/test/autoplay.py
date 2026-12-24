"""Plays all eight stages with the autopilot, without drawing, and reports each stage.

    pip install playwright && playwright install chromium
    python tools/test/autoplay.py
"""
import functools
import http.server
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
RUN = """() => {
  gm.manual = true; SIM.on = true; gm.auto = true; gm.demo = false; gm.diff = 1; gm.score = 0;
  startStage(0, true);
  const T = 1 / 60, out = [];
  let stage = 0, t = 0, hits = 0, last = 5;
  for (let i = 0; i < 60 * 60 * 30; i++) {
    updView(T); simFrame(T); gm.slow = 1; t += T;
    if (P.sh < last) hits++;
    if (P.sh < 3) P.sh = 5;
    last = P.sh;
    if (gm.stage !== stage || gm.state !== 'play') { out.push({ stage: stage + 1, seconds: t | 0, hits }); stage = gm.stage; t = hits = 0; }
    if (gm.state !== 'play') break;
    if (t > 300 || isNaN(P.f)) { out.push('stuck in ' + gm.phase); break; }
  }
  return [gm.state, out];
}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 400, "height": 780})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.wait_for_function("typeof gm !== 'undefined' && gm.ready", timeout=240_000)
    state, stages = page.evaluate(RUN)
    for s in stages:
        print(s)
    browser.close()
print("finished" if state == "end" and not errors else f"FAILED: {state} {errors}")
sys.exit(0 if state == "end" and not errors else 1)
