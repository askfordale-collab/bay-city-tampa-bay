import asyncio
from playwright.async_api import async_playwright
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from harness import CHROME, URL  # noqa: E402  (set up by run_all.py)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True, args=['--no-sandbox'])
        page = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        page.on('pageerror', lambda e: errs.append('PE ' + str(e)[:300])); page.on('console', lambda m: errs.append('C ' + m.text[:300]) if m.type == 'error' else None)
        await page.goto(URL); await page.wait_for_function("window.__bcReady === true", timeout=180000); ev = page.evaluate
        print('title', await ev("document.querySelector('.starring') && document.querySelector('.starring').textContent"))
        await page.click('#playBtn'); await page.wait_for_timeout(4000)
        print('spawn', await ev("[__BC.player.pos.x.toFixed(1), __BC.player.pos.z.toFixed(1), __BC.G.interiorDef && __BC.G.interiorDef.id]"))
        print('home interacts', await ev("__BC.INTERACT.filter(i => i.x > 1309 && i.x < 1319 && i.z > 97 && i.z < 117).map(i => (typeof i.label === 'function' ? i.label() : i.label) + ' @' + (i.y || 0).toFixed(1)).join(' | ')"))
        print('sonata', await ev("(() => { const v = __BC.G.sonata || __BC.VEHICLES.find(v => v.owner === 'jay'); return v ? [v.pos.x.toFixed(1), v.pos.z.toFixed(1), v.yaw.toFixed(2)] : 'none'; })()"))
        print('waymo path to gate', await ev("(() => { const a = __BC.nearestNode(600, -200), v0 = __BC.HOME.via[0], b = __BC.nearestNode(v0.x, v0.z), p = __BC.findPath(a, b); const n = __BC.NODES[p[p.length - 1]]; return p.length + ' nodes, ends at ' + n.x + ',' + n.z; })()"))
        print('district at gate / home', await ev("[__BC.districtAt(1230, 68), __BC.districtAt(1314, 105)]"))
        print('parking home spots', await ev("__BC.PARK.spots.filter(s => s.zone === 'home').length"))
        # walk upstairs: teleport to the stair bottom and check ramp floor
        print('upstairs check', await ev("(() => { __BC.teleportPlayer(1312.5, 108.5, 0, 3.25); return 1; })()")); await page.wait_for_timeout(1500)
        print('  ', await ev("[__BC.player.pos.y.toFixed(2), __BC.G.interiorDef && __BC.G.interiorDef.id]"))
        print('errors', len(errs)); [print('  ', e) for e in errs[:8]]
        await b.close()
asyncio.run(main())
