import asyncio, json
from playwright.async_api import async_playwright
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from harness import CHROME, URL  # noqa: E402  (set up by run_all.py)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True, args=['--no-sandbox'])
        page = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
        await page.goto(URL); await page.wait_for_function("window.__bcReady === true", timeout=180000)
        ev = page.evaluate
        print('boot errors so far', len(errs), errs[:3])
        await page.click('#playBtn'); await page.wait_for_timeout(4000)
        print('venues', await ev("['monsvenus','scores','odyssey'].map(id => { const v = __BC.VENUES.find(v => v.id === id); return v ? [v.name, v.addr, v.door.x.toFixed(1), v.door.z.toFixed(1)] : id + ' MISSING'; })"))
        print('district', await ev("[__BC.districtAt(58, -220), __BC.districtAt(120, -270), __BC.districtAt(90, -250), __BC.districtAt(90, -120), __BC.districtAt(155, -300)]"))
        print('ground', await ev("[JSON.stringify(__BC.groundInfo(90, -250)), JSON.stringify(__BC.groundInfo(155, -300)), JSON.stringify(__BC.groundInfo(155, -250))]"))
        print('route Ybor->Dale Mabry', await ev("(() => { const a = __BC.nearestNode(600, -200), b = __BC.nearestNode(90, -250), p = __BC.findPath(a, b); return p.length + ' nodes: ' + p.map(i => __BC.NODES[i].x + ',' + __BC.NODES[i].z).join(' → '); })()"))
        print('route DaleMabry->downtown via Columbus', await ev("(() => { const a = __BC.nearestNode(90, -300), b = __BC.nearestNode(300, -300), p = __BC.findPath(a, b); return p.length + ' nodes: ' + p.map(i => __BC.NODES[i].x + ',' + __BC.NODES[i].z).join(' → '); })()"))
        print('interactions', await ev("__BC.INTERACT.filter(i => i.kind === 'club' || i.kind === 'food' || (typeof i.label === 'string' && /Juice|Stage Rail|Scores/.test(i.label))).map(i => typeof i.label === 'function' ? i.label() : i.label).reduce((m, l) => (m[l] = (m[l] || 0) + 1, m), {})"))
        print('dj', await ev("__BC.INTERACT.filter(i => i.kind === 'dj').map(i => typeof i.label === 'function' ? i.label() : i.label)"))
        print('NPCs on the strip', await ev("(() => { const n = __BC.NPCS.filter(n => n.pos.x > 40 && n.pos.x < 140 && n.pos.z < -200 && n.pos.z > -300); const by = {}; n.forEach(q => { const k = q.type + ':' + (q.seat ? 'sit' : q.beh.type); by[k] = (by[k] || 0) + 1; }); return n.length + ' ' + JSON.stringify(by); })()"))
        print('pole dancers', await ev("__BC.NPCS.filter(n => n.state === 'pole').map(n => [n.pos.x.toFixed(1), n.pos.y.toFixed(2), n.pos.z.toFixed(1), n.h.look.female, n.beh.club && n.beh.club.id]).slice(0, 4)"))
        print('parking spots', await ev("__BC.PARK.spots.filter(s => s.zone === 'dalemabry').length"), 'occupied', await ev("__BC.PARK.spots.filter(s => s.zone === 'dalemabry' && s.occ).length"))
        print('cover', await ev("JSON.stringify({mv: __BC.COVER_CLUBS.monsvenus, od: __BC.COVER_CLUBS.odyssey, sc: __BC.COVER_CLUBS.scores})"))
        # go into each club
        for vid in ['monsvenus', 'odyssey', 'scores']:
            await ev(f"(() => {{ const v = __BC.VENUES.find(v => v.id === '{vid}'); __BC.teleportTo(v.door.x, v.door.z, v.name); }})()"); await page.wait_for_timeout(2500)
            st = await ev("(() => { const i = __BC.INTERACT.find(i => i.label === 'Tip the Dancers ($20)' && Math.hypot(i.x - __BC.player.pos.x, i.z - __BC.player.pos.z) < 40); __BC.teleportPlayer(i.x, i.z, 0, 0); return [i.x.toFixed(1), i.z.toFixed(1)]; })()"); await page.wait_for_timeout(1500)
            print(vid, 'at rail', st, await ev("[__BC.G.interiorDef && __BC.G.interiorDef.id, document.getElementById('prompt') ? document.getElementById('prompt').textContent.slice(0, 60) : '?']"))
            await ev("__BC.G.money = 2000"); m0 = await ev("__BC.G.money")
            await ev(f"__BC.dmTip(__BC.DM.rooms.{vid})"); await page.wait_for_timeout(600)
            await ev(f"__BC.dmRain(__BC.DM.rooms.{vid})"); await page.wait_for_timeout(1500)
            print('  tip+rain money', m0, '->', await ev("__BC.G.money"), 'rain effects', await ev("__BC.DM.rain.length"), 'fame', await ev("__BC.G.fame"))
            await ev(f"__BC.dmPrivate(__BC.DM.rooms.{vid}, 40)"); await page.wait_for_timeout(4500)
            print('  private money', await ev("__BC.G.money"), 'time', await ev("__BC.G.time.toFixed(2)"))
        await ev("__BC.dmSpaceship(__BC.DM.rooms.odyssey); "); await page.wait_for_timeout(4500)
        await ev("__BC.dmChampagne(__BC.DM.rooms.scores)"); await page.wait_for_timeout(4500)
        h0 = await ev("__BC.LIFE.hunger"); await ev("__BC.dmSteak(__BC.DM.rooms.scores)"); await page.wait_for_timeout(2500)
        print('spaceship+champagne+steak money', await ev("__BC.G.money"), 'hunger', h0, '->', await ev("__BC.LIFE.hunger"))
        await page.wait_for_timeout(14000)
        print('rain cleaned up', await ev("__BC.DM.rain.length"))
        # pole dancers moving
        a = await ev("__BC.NPCS.filter(n => n.state === 'pole').slice(0, 2).map(n => n.poleA.toFixed(2))"); await page.wait_for_timeout(1500)
        print('pole angles change', a, '->', await ev("__BC.NPCS.filter(n => n.state === 'pole').slice(0, 2).map(n => n.poleA.toFixed(2))"))
        print('anim mode', await ev("__BC.NPCS.filter(n => n.state === 'pole').slice(0, 2).map(n => n.h.anim.mode)"))
        print('errors', len(errs)); [print('  ', e[:400]) for e in errs[:12]]
        await b.close()
asyncio.run(main())
