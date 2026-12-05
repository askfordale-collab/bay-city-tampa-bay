import asyncio
from playwright.async_api import async_playwright
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from harness import CHROME, URL  # noqa: E402  (set up by run_all.py)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        page = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:400]))
        page.on('console', lambda m: errs.append('console: ' + m.text[:300]) if m.type == 'error' else None)
        await page.goto(URL); await page.wait_for_function("window.__bcReady === true", timeout=180000); ev = page.evaluate
        await page.click('#playBtn'); await page.wait_for_function("__BC.PEOPLE.ready === true", timeout=180000)
        await page.wait_for_timeout(500)
        print('venue', await ev("(() => { const v = __BC.VENUES.find(v => v.id === 'rjs'); return [v.name, v.addr, Math.round(v.door.x), Math.round(v.door.z)]; })()"))
        print('district at midfield / Dale Mabry ext', await ev("[__BC.districtAt(215, -556), __BC.districtAt(90, -600)]"))
        # road graph reaches the stadium from Jay's home and from Ybor
        print('paths', await ev("(() => { const d = __BC.VENUES.find(v => v.id === 'rjs').door, t = __BC.nearestNode(d.x, d.z); return [__BC.findPath(__BC.nearestNode(1312, 105), t).length, __BC.findPath(__BC.nearestNode(600, -200), t).length, __BC.NODES[t].x + ',' + __BC.NODES[t].z]; })()"))
        print('stadium parking', await ev("__BC.PARK.spots.filter(s => s.zone === 'stadium').length"), 'booking', await ev("JSON.stringify(__BC.LIFE.bookings.find(b => b.club === 'rjs'))"))
        print('ground: floor / stage / cove deck / ramp mid / stage stairs mid', await ev("(() => { const W = __BC.rjsW, g = (lx, lz, h) => { const [x, z] = W(lx, lz); return +__BC.groundInfo(x, z, h).y.toFixed(2); }; return [g(0, 0, 0), g(0, 48, 2.4), g(0, -80, 8.1), g(46, -100, 4), g(18.5, 58.3, 1.2)]; })()"))
        # walk into the west stands from the field: the wall must stop us
        await ev("(() => { const [x, z] = __BC.rjsW(-28, 0); __BC.teleportPlayer(x, z, -Math.PI / 2); __BC.CAM.yaw = -Math.PI / 2; })()")
        await page.keyboard.down('w'); await page.wait_for_timeout(2500); await page.keyboard.up('w')
        print('walked west from lx -28 → lx', await ev("(__BC.player.pos.x - __BC.RJS.cx).toFixed(2)"), 'y', await ev("__BC.player.pos.y.toFixed(2)"))
        # a weekday (Thursday) at 9:30 PM: headliner on
        await ev("(() => { __BC.G.day = 7; __BC.LIFE.nightKey = 7; __BC.G.time = 21.5; __BC.G.money = 1000; })()")
        st = await ev("(() => { const s = __BC.rjsShowNow(); return [s.S.act, s.ph]; })()"); print('show', st)
        d = await ev("__BC.VENUES.find(v => v.id === 'rjs').door")
        await ev(f"__BC.teleportPlayer({d['x']}, {d['z']}, {d['yaw']})"); await page.wait_for_timeout(3500)
        print('fill / crowd count / music / beams / lasers', await ev("[+__BC.RJS.fill.toFixed(2), __BC.RJS.crowd[0].m.count, __BC.RJS.club.music, __BC.RJS.beams[0].visible, __BC.RJS.lasers[0].visible, JSON.stringify(__BC.RJS.crowdN)]"))
        print('box office label', await ev("(() => { const i = __BC.INTERACT.find(i => i.kind === 'rjs' && typeof i.label === 'function' && i.label().includes('Box Office')); return i && i.label(); })()"))
        print('ticket', await ev("[__BC.rjsBuyTicket(), __BC.G.money, __BC.RJS.ticket === __BC.nightKey()]"))
        # through Gate A with the ticket
        await ev("__BC.rjsGate(0)"); await page.wait_for_timeout(300)
        print('gate dialog', await ev("[document.getElementById('dlgWho').textContent, [...document.querySelectorAll('.dlgC')].map(b => b.textContent)]"))
        await ev("__BC.DLG.cur.finish(0)"); await page.wait_for_timeout(1400)
        pos = await ev("[__BC.player.pos.x.toFixed(1), __BC.player.pos.z.toFixed(1), __BC.districtAt(__BC.player.pos.x, __BC.player.pos.z)[0]]"); print('inside gate A', pos)
        # take a seat in the stands, stand up again → back on the floor
        print('seat', await ev("(() => { const s = __BC.RJS.seats[0]; __BC.sitOn(s); const a = [__BC.player.mode, +__BC.player.pos.y.toFixed(2)]; __BC.standUp(); return a.concat([__BC.player.mode, +(__BC.player.pos.x - __BC.RJS.cx).toFixed(1), +__BC.player.pos.y.toFixed(2)]); })()"))
        # pit dance spot
        print('pit dance', await ev("(() => { const s = __BC.SEATS.find(s => s.label && s.label.includes('GA Pit')); __BC.sitOn(s); const m = __BC.player.h.anim.mode; __BC.standUp(); return m; })()"))
        # backstage → booth → guest set → drop (pyro) → stop
        await ev("(() => { const b = __BC.rjsBackstage(); __BC.teleportPlayer(b.x, b.z, b.yaw); })()"); await page.wait_for_timeout(400)
        print('booth label', await ev("__BC.INTERACT.find(i => i.club === __BC.RJS.club).label()"))
        live0 = await ev("__BC.PART.life.filter(l => l > 0).length")
        await ev("__BC.rjsBooth()"); await page.wait_for_timeout(600)
        print('dj', await ev("[__BC.DJ.active, __BC.DJ.club.id, __BC.player.mode, +__BC.player.pos.y.toFixed(2), __BC.RJS.club.practice]"))
        await ev("__BC.djAction('drop')"); await page.wait_for_timeout(400)
        print('particles before/after drop', live0, await ev("__BC.PART.life.filter(l => l > 0).length"))
        await ev("__BC.DJ.t0 = __BC.G.elapsed - 60; __BC.DJ.hypeSum = 80 * 60; __BC.DJ.hypeN = 60;")
        m0 = await ev("__BC.G.money"); await ev("__BC.stopDJ()"); await page.wait_for_timeout(300)
        print('after set: mode / y on deck / paid', await ev("[__BC.player.mode, +__BC.player.pos.y.toFixed(2)]"), await ev("__BC.G.money") - m0)
        # finale fireworks + cannons
        await ev("__BC.G.time = 23.02"); await page.wait_for_timeout(2500)
        print('finale: phase / fx queued / particles', await ev("[__BC.rjsShowNow().ph, __BC.RJS.fx.length, __BC.PART.life.filter(l => l > 0).length, __BC.RJS.fwNight === __BC.nightKey()]"))
        # Saturday: Jay's headline booking, paid through the normal gig system
        await ev("__BC.G.day = 2; __BC.LIFE.nightKey = 2; __BC.G.time = 21.2"); await page.wait_for_timeout(1200)
        print('saturday', await ev("[__BC.rjsShowNow().S.act, __BC.INTERACT.find(i => i.club === __BC.RJS.club).label(), !!__BC.LIFE.activeBooking && __BC.LIFE.activeBooking.club]"))
        await ev("(() => { const b = __BC.rjsBackstage(); __BC.teleportPlayer(b.x, b.z, b.yaw); __BC.rjsBooth(); })()"); await page.wait_for_timeout(500)
        await ev("__BC.DJ.t0 = __BC.G.elapsed - 90; __BC.DJ.hypeSum = 70 * 90; __BC.DJ.hypeN = 90;"); m0 = await ev("__BC.G.money")
        print('headline gig', await ev("[!!__BC.DJ.gig, __BC.DJ.gig && __BC.DJ.gig.pay]")); await ev("__BC.stopDJ()"); await page.wait_for_timeout(300)
        print('headline paid', await ev("__BC.G.money") - m0)
        # daytime: empty stadium, tour through the gate
        await ev("__BC.G.time = 13"); await page.wait_for_timeout(3000)
        print('day: phase / fill / crowd visible / music', await ev("[__BC.rjsShowNow().ph, +__BC.RJS.fill.toFixed(2), __BC.RJS.crowd[0].m.visible, __BC.RJS.club.music]"))
        print('errors', len(errs))
        for e in errs[:10]: print('  ', e)
        await b.close()

asyncio.run(main())
