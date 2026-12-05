import asyncio
from playwright.async_api import async_playwright
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from harness import CHROME, URL  # noqa: E402  (set up by run_all.py)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True, args=['--no-sandbox'])
        page = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
        await page.goto(URL); await page.wait_for_function("window.__bcReady === true", timeout=180000)
        await page.click('#playBtn'); await page.wait_for_timeout(9000); ev = page.evaluate
        print('sources', await ev("Object.keys(__BC.ASSETS.src).join(' ')"))
        print('status'); [print('  ', k, '=>', v) for k, v in (await ev("__BC.ASSETS.status")).items()]
        print('materials', await ev("['pavers','sand','wood','ybor','stucco'].map(k => k + ':' + JSON.stringify(__BC.MAT[k].userData.gfx && __BC.MAT[k].userData.gfx.tp) + ':' + (__BC.MAT[k].userData.tpU ? (1 / __BC.MAT[k].userData.tpU.tpScale.value).toFixed(1) + 'm' : '-')).join('  ')"))
        print('hdr', await ev("Object.entries(__BC.ASSETS.hdr).map(([k, h]) => k + ' sunU=' + h.sunU.toFixed(3) + ' mean=' + h.mean.toFixed(3)).join(' | ')"))
        await ev("__BC.teleportTo(150, 0, 'kennedy')"); await page.wait_for_timeout(1500)
        for t in [8.0, 12.5, 18.4, 22.0]:
            await ev(f"__BC.G.time = {t}; __BC.setWeather('clear')"); await page.wait_for_timeout(3200)
            print(t, await ev("[__BC.LIGHTS.sunDir.y.toFixed(2), __BC.ASSETS.envOn, __BC.ASSETS.envKey.split('|')[0]]"))
        print('errors', len(errs)); [print('  ', e[:300]) for e in errs[:6]]
        await b.close()
asyncio.run(main())
