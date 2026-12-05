#!/usr/bin/env python3
"""Screenshot the REAL game (real three.js, full renderer) from a chosen spot. Needs no GPU (SwiftShader).

    python3 tests/shot.py X Z YAW PITCH out.png [--hour 20.5] [--y 3.2] [--third] [--size 1200x800] [--quality medium] [--js CODE] [--wait 5]

X/Z are world metres, YAW radians (0 faces +Z = south, 1.57 faces +X = east), PITCH radians (negative looks down), --y puts the player on an
upper floor, --third uses the chase camera instead of first person, --js runs code in the page first (B = __BC, e.g.
'B.G.day = 2' for a Saturday), --wait is seconds to let the scene settle. The image is saved under tests/out/.
Examples:
    python3 tests/shot.py 1311 99 0.3 -0.16 home_living.png          # Jay's living room at 8:30 PM
    python3 tests/shot.py 1196 72.5 1.57 0 gate.png --hour 12 --third   # walking up to the gate at noon
Startup takes a few minutes in software rendering. Take one screenshot per run: SwiftShader tends to crash
after a couple of large camera changes in one session.
"""
import argparse, asyncio, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import harness  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402


async def run(a):
    w, h = (int(v) for v in a.size.split('x'))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=harness.CHROME, headless=True, args=harness.SWIFTSHADER)
        page = await b.new_page(viewport={'width': w, 'height': h})
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await page.add_init_script(f"localStorage.setItem('baycity_settings', JSON.stringify({{ quality: '{a.quality}' }}))")
        await page.goto(harness.REAL_URL)
        await page.wait_for_function('window.__bcReady === true', timeout=600000)
        await page.click('#playBtn')
        await page.wait_for_function('__BC.PEOPLE.ready === true', timeout=600000)
        y = 'undefined' if a.y is None else a.y
        mode = 'third' if a.third else 'first'
        if a.js: await page.evaluate(f"(() => {{ const B = __BC; {a.js}; }})()")
        await page.evaluate(f"""(() => {{ const B = __BC; B.G.time = {a.hour}; B.teleportPlayer({a.x}, {a.z}, {a.yaw}, {y});
            B.CAM.mode = '{mode}'; B.CAM.yaw = {a.yaw}; B.CAM.pitch = {a.pitch}; B.CAM.lastMouse = B.G.elapsed;
            document.querySelectorAll('#hud, .hud, #minimap, #lifeHud, #touchUI, #prompt').forEach(e => e && (e.style.visibility = 'hidden')); }})()""")
        await page.wait_for_timeout(int(a.wait * 1000))
        out = os.path.join(harness.OUT, a.out)
        await page.screenshot(path=out)
        print('saved', out, '| page errors:', errs[:3] or 'none')
        await b.close()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for k in ('x', 'z', 'yaw', 'pitch'):
        ap.add_argument(k, type=float)
    ap.add_argument('out')
    ap.add_argument('--hour', type=float, default=20.5)
    ap.add_argument('--y', type=float)
    ap.add_argument('--third', action='store_true')
    ap.add_argument('--size', default='900x640')
    ap.add_argument('--quality', default='medium', choices=['low', 'medium', 'high', 'ultra'])
    ap.add_argument('--js', default='')
    ap.add_argument('--wait', type=float, default=5)
    a = ap.parse_args()
    harness.make_pages()
    harness.serve()
    asyncio.run(run(a))


if __name__ == '__main__':
    main()
