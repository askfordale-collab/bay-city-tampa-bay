import asyncio, sys, time, json
from playwright.async_api import async_playwright
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from harness import CHROME, URL  # noqa: E402  (set up by run_all.py)

ERRORS = []

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True, args=['--autoplay-policy=no-user-gesture-required', '--no-sandbox'])
        page = await b.new_page(viewport={'width': 1280, 'height': 720})
        page.on('pageerror', lambda e: ERRORS.append('PAGEERROR: ' + str(e) + ' ' + (e.stack or '')[:600]))
        page.on('console', lambda m: ERRORS.append('CONSOLE ' + m.type + ': ' + m.text) if m.type in ('error',) else None)
        t0 = time.time()
        await page.goto(URL)
        try:
            await page.wait_for_function("window.__bcReady === true || document.getElementById('errBox').textContent.length > 0", timeout=180000)
            if not await page.evaluate('window.__bcReady === true'): raise Exception('boot error')
        except Exception as e:
            print('NOT READY', e)
            print(await page.evaluate("document.getElementById('errBox').textContent + ' | ' + document.getElementById('loadText').textContent"))
            for e in ERRORS: print(e[:1500])
            await b.close(); return
        ev = page.evaluate
        print('boot seconds', round(time.time() - t0, 1))
        print('stats', await ev("({b: __BC.BUILDINGS.length, c: __BC.COLLIDERS.length, v: __BC.VEHICLES.length, n: __BC.NPCS.length, venues: __BC.VENUES.length, floors: __BC.FLOORS.length, inter: __BC.INTERACT.length, interiors: __BC.INTERIORS.length})"))
        await page.wait_for_timeout(800)
        await page.click('#playBtn'); await page.wait_for_timeout(800)
        async def hold(key, ms):
            await page.keyboard.down(key); await page.wait_for_timeout(ms); await page.keyboard.up(key)
        async def press(key, wait=150):
            await page.keyboard.press(key); await page.wait_for_timeout(wait)
        pos = "[__BC.player.pos.x.toFixed(1), __BC.player.pos.y.toFixed(2), __BC.player.pos.z.toFixed(1), __BC.player.mode, __BC.G.interiorDef ? __BC.G.interiorDef.id : '-']"
        # teleport to every venue door, check we land outside on the sidewalk and can walk in
        venues = await ev("__BC.VENUES.map(v => ({id: v.id, x: v.door.x, z: v.door.z, yaw: v.door.yaw}))")
        bad = []
        for v in venues:
            await ev(f"__BC.teleportTo({v['x']}, {v['z']}, 'test', {v['yaw']})"); await page.wait_for_timeout(700)
            p = await ev(pos)
            d = ((float(p[0]) - v['x'])**2 + (float(p[2]) - v['z'])**2) ** 0.5
            # walk forward into the door
            await hold('w', 1300)
            p2 = await ev(pos)
            if v['id'] in ('haya','ritz','prana','tangra','spookeasy','museum'): print(f"{v['id']:12s} land {p[:3]} d={d:.1f}  after walk {p2}")
            if d > 3: bad.append(v['id'])
        print('teleport displaced:', bad)
        print('errors so far', len(ERRORS))
        # multi-level: Tangra stairs walk
        await ev("__BC.G.time = 23; for (const k of ['showbar','ritz','tangra','prana','castle','badmonkey']) __BC.LIFE.cover[k] = __BC.LIFE.nightKey")
        await ev("const L=__BC.VENUES.find(v=>v.id==='tangra'); __BC.teleportTo(L.door.x, L.door.z, 't', L.door.yaw)"); await page.wait_for_timeout(700)
        # Prana elevator
        r = await ev("""(() => { const it = __BC.INTERACT.filter(i => i.kind === 'elevator'); return it.length; })()""")
        print('prana elevator buttons', r)
        await ev("""(() => { const it = __BC.INTERACT.find(i => i.kind === 'elevator' && typeof i.label === 'string' && i.label.includes('Sky Bar')); __BC.teleportPlayer(it.x, it.z, 0, it.y - 1); it.act(); })()""")
        await page.wait_for_timeout(900); print('after elevator to sky bar', await ev(pos))
        await hold('w', 900); print('walk on roof', await ev(pos))
        # stairs physics: Ritz balcony stairs — put player at stair bottom and walk up
        st = await ev("""(() => { const f = __BC.FLOORS.filter(f => f.ax && f.x0 > 511 && f.x1 < 544 && f.ya >= 4.9); return f.map(f => [f.x0, f.x1, f.z0, f.z1, f.ax, f.a, f.b, f.ya, f.yb]); })()""")
        print('ritz stairs', st)
        if st:
            f = st[0]; cx = (f[0] + f[1]) / 2
            bottom = f[6]  # coordinate where y = yb (0)
            top = f[5]
            dirz = 1 if top > bottom else -1
            yaw = 0 if dirz > 0 else 3.14159
            await ev(f"__BC.teleportPlayer({cx}, {bottom + (-dirz)*1.2}, {yaw}, 0)"); await page.wait_for_timeout(300)
            for _ in range(5):
                await ev(f"__BC.player.yaw = {yaw}; __BC.CAM.yaw = {yaw}")
                await hold('w', 500)
                print('  climbing', await ev(pos))
        # streetcar moves
        t1 = await ev("[__BC.YB.tram.pos.x, __BC.YB.tram.ts.state]"); await page.wait_for_timeout(4000); t2 = await ev("[__BC.YB.tram.pos.x, __BC.YB.tram.ts.state, __BC.YB.tram.speed]")
        print('tram', t1, t2)
        # ride streetcar
        await ev("__BC.rideStreetcar(2)"); await page.wait_for_timeout(900); print('rode to centennial', await ev(pos))
        # secret bookcase
        await ev("const it = __BC.INTERACT.find(i => i.kind === 'secret'); __BC.teleportPlayer(it.x, it.z, 0); it.act()"); await page.wait_for_timeout(1500)
        print('bookcase mask', await ev("__BC.YB.doors[0].col.mask"), await ev("__BC.YB.doors[0].t"))
        # bar-top dance at Coyote Ugly
        await ev("const s = __BC.SEATS.find(s => s.kind === 'dance' && s.y > 1); __BC.sitOn(s)"); await page.wait_for_timeout(1200)
        print('dancing', await ev(pos), await ev("__BC.player.h.anim.mode"))
        await ev("__BC.standUp()"); await page.wait_for_timeout(300); print('stood', await ev(pos))
        # minigames
        await ev("__BC.G.money = 1000; __BC.playPool(); __BC.readExhibit('A','B'); __BC.bookSuite()"); await page.wait_for_timeout(2500)
        print('money', await ev("__BC.G.money"), 'time', await ev("__BC.G.time.toFixed(2)"))
        # big map
        await ev("if (__BC.G.ui === 'report') __BC.closeReport(); for (const k of ['showbar','ritz','tangra','prana','castle','badmonkey']) __BC.LIFE.cover[k] = __BC.LIFE.nightKey")
        await press('m', 400); print('map open', await ev("__BC.BM.open"), await ev("__BC.G.ui"))
        await page.mouse.move(640, 360); await page.wait_for_timeout(200)
        await page.mouse.wheel(0, -500); await page.wait_for_timeout(200)
        await page.click('#bmCanvas', position={'x': 400, 'y': 300}); await page.wait_for_timeout(1200)
        print('after map click teleport', await ev(pos), await ev("__BC.G.ui"))
        await press('m', 300); await ev("document.querySelector('#bmSearch').value='ritz'; document.querySelector('#bmSearch').dispatchEvent(new Event('input'))")
        await page.click('.bmItem'); await page.wait_for_timeout(1200); print('list teleport ritz', await ev(pos))
        await page.screenshot(path='y_after.png')
        # teleport while driving
        await ev("__BC.teleportPlayer(__BC.G.sonata.pos.x + 2.5, __BC.G.sonata.pos.z, 0); __BC.enterVehicle(__BC.G.sonata)"); await page.wait_for_timeout(1500)
        await ev("__BC.teleportTo(650, -200, 'car test')"); await page.wait_for_timeout(1200)
        print('car teleported', await ev("[__BC.G.sonata.pos.x.toFixed(1), __BC.G.sonata.pos.z.toFixed(1), __BC.player.mode]"))
        await hold('w', 1500); print('drove', await ev("[__BC.G.sonata.pos.x.toFixed(1), __BC.G.sonata.pos.z.toFixed(1), __BC.G.sonata.speed.toFixed(1)]"))
        # water teleport
        await ev("__BC.exitVehicle()"); await page.wait_for_timeout(1500)
        await ev("__BC.teleportTo(-300, -200, 'water')"); await page.wait_for_timeout(1200); print('water tp ->', await ev(pos))
        fps = await ev("(() => { return new Promise(r => { let n = 0; const t0 = performance.now(); function f() { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); } requestAnimationFrame(f); }); })()")
        print('fps', fps)
        print('ERRORS', len(ERRORS))
        for e in ERRORS[:20]: print(e[:1500])
        await b.close()

asyncio.run(main())
