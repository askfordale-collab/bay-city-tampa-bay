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
        print('status taxi =>', await ev("__BC.ASSETS.status['model:taxi']"))
        print('tpl', await ev("""(() => { const t = __BC.ASSETS.tpl.taxi; if (!t) return 'none';
          const n = s => [...s].map(m => m.name).join(',');
          return {len: +t.len.toFixed(1), wid: +t.wid.toFixed(1), h: +t.h.toFixed(1), tris: t.tris, paint: n(t.paint), glass: n(t.glass), head: n(t.head), tail: n(t.tail), recolor: t.recolor, ownSign: t.ownSign,
            wheels: t.wheelPaths.map(w => w.k + '@' + [w.c.x, w.c.y, w.c.z].map(v => v.toFixed(0)).join('/'))}; })()"""))
        taxis = await ev("__BC.VEHICLES.filter(v => v.type === 'taxi').length")
        print('taxis in traffic', taxis, 'skinned', await ev("__BC.VEHICLES.filter(v => v.type === 'taxi' && v.glb).length"),
              'other cars skinned', await ev("__BC.VEHICLES.filter(v => v.type !== 'taxi' && v.glb).length"))
        r = await ev("""(() => { const P = __BC.player; const v = __BC.spawnVehicle('taxi', P.pos ? P.pos.x + 6 : 6, P.pos ? P.pos.z : 0, 0);
          const sign = v.body.children.filter(c => c.material === v.taxiMat).map(c => c.visible);
          const used = v.wheels.filter(w => w.glbUsed).map(w => (w.front ? 'F' : 'R') + (w.x >= 0 ? 'L' : 'R'));
          const mats = new Set(); v.glb.inst.traverse(o => { if (o.isMesh) mats.add(o.name + ':' + (o.material === v.headMat ? 'HEAD' : o.material === v.tailMat ? 'TAIL' : o.material === __BC.VMAT.glass ? 'VGLASS' : o.material.name)); });
          window.__tx = v; return {skinned: !!v.glb, sign, used, scale: +v.glb.inst.scale.x.toFixed(4), meshes: [...mats].join(' ')}; })()""")
        print('spawned', r)
        q = "__BC.VEHICLES.filter(v => v.type === 'taxi' && v.glb).map(v => v.speed.toFixed(1) + ':' + v.wheels.filter(w=>w.glbUsed).map(w => w.spin.rotation.x.toFixed(1) + '/' + w.pivot.visible + '/' + (w.spin.children.length)).join(',')).join(' | ')"
        a0 = await ev(q); await page.wait_for_timeout(2500)
        print('traffic taxi wheels (speed: spin/visible/children) before', a0); print('  after', await ev(q))
        await ev("__BC.G.time = 22; __BC.setWeather('clear')"); await page.wait_for_timeout(2500)
        print('night head/tail/sign emissive', await ev("[__tx.headMat && __tx.headMat.emissiveIntensity, __tx.tailMat && __tx.tailMat.emissiveIntensity]"))
        print('errors', len(errs)); [print('  ', e[:300]) for e in errs[:8]]
        await b.close()
asyncio.run(main())
