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
        print('venue', await ev("(() => { const v = __BC.VENUES.find(v => v.id === 'hardrock'); return v && [v.name, v.door.x.toFixed(1), v.door.z.toFixed(1)]; })()"))
        print('district', await ev("[__BC.districtAt(985, -380), __BC.districtAt(1020, -300), __BC.districtAt(1000, 0)]"))
        print('land/ground', await ev("[__BC.LANDS.length, JSON.stringify(__BC.groundInfo(985, -380)), JSON.stringify(__BC.groundInfo(1000, -100))]"))
        print('route Ybor->casino', await ev("(() => { const a = __BC.nearestNode(600, -200), b = __BC.nearestNode(1060, -340), p = __BC.findPath(a, b); return p.length + ' nodes, ends ' + JSON.stringify([__BC.NODES[p[p.length-1]].x, __BC.NODES[p[p.length-1]].z]); })()"))
        print('route casino->Brandon', await ev("(() => { const a = __BC.nearestNode(1060, -340), b = __BC.nearestNode(1350, 0), p = __BC.findPath(a, b); return p.length + ' nodes: ' + p.map(i => __BC.NODES[i].x + ',' + __BC.NODES[i].z).join(' → '); })()"))
        print('casino interactions', await ev("__BC.INTERACT.filter(i => i.kind === 'casino').length"), 'hotel', await ev("__BC.INTERACT.filter(i => /Tower Room/.test(i.label)).length"))
        print('NPCs in casino area', await ev("(() => { const n = __BC.NPCS.filter(n => n.pos.x > 920 && n.pos.x < 1100 && n.pos.z < -350); const by = {}; n.forEach(q => { const k = q.type + (q.seat ? ':sit' : q.beh.type === 'staff' ? ':staff' : ':' + q.beh.type); by[k] = (by[k] || 0) + 1; }); return n.length + ' ' + JSON.stringify(by); })()"))
        print('wheels', await ev("__BC.HR.wheels.length"), 'jackpot', await ev("__BC.CASINO.jackpot.toFixed(2)"))
        # walk in: teleport to the door then inside
        await ev("__BC.teleportTo(__BC.VENUES.find(v => v.id === 'hardrock').door.x, __BC.VENUES.find(v => v.id === 'hardrock').door.z, 'Hard Rock')"); await page.wait_for_timeout(2500)
        print('at door', await ev("[__BC.player.pos.x.toFixed(1), __BC.player.pos.z.toFixed(1), __BC.player.mode, __BC.G.interior && __BC.G.interiorDef && __BC.G.interiorDef.id]"))
        # stand at the first blackjack table interaction
        it = await ev("(() => { const i = __BC.INTERACT.find(i => /Play Blackjack \\(\\$10/.test(i.label)); __BC.teleportPlayer(i.x, i.z, 0, 0); return [i.x.toFixed(1), i.z.toFixed(1)]; })()"); await page.wait_for_timeout(1500)
        print('at BJ table', it, await ev("[__BC.G.interiorDef && __BC.G.interiorDef.id, document.getElementById('prompt') ? document.getElementById('prompt').textContent : '?']"))
        await ev("__BC.G.money = 1000")
        # ---- blackjack: 40 hands, simple strategy
        await ev("(() => { __BC.playCasino('blackjack'); })()"); await page.wait_for_timeout(600)
        print('mg open', await ev("!!__BC.MG.active && __BC.MG.active.title"))
        for hand in range(14):
            await page.keyboard.press('Space'); await page.wait_for_timeout(1500)
            for _ in range(6):
                st = await ev("(() => { const g = __BC.MG.active; return g ? 1 : 0; })()")
                await page.keyboard.press('KeyH' if hand % 3 == 0 else 'KeyS'); await page.wait_for_timeout(350)
            await page.wait_for_timeout(2600)
        print('after blackjack money', await ev("__BC.G.money"), 'hands', await ev("__BC.CASINO.hands"), 'dayNet', await ev("__BC.CASINO.dayNet"))
        await page.keyboard.press('Escape'); await page.wait_for_timeout(800); print('mg closed', await ev("!__BC.MG.active"))
        # ---- roulette: bet red + 17 + 1st dozen, spin 5 times
        await ev("(() => { __BC.playCasino('roulette'); })()"); await page.wait_for_timeout(500)
        for sp in range(5):
            await ev("(() => { const g = __BC.MG.active; g.pointer('down', 300 + 42 + 2*68 + 30, 64 + 3*44 + 42 + 15); g.pointer('down', 300 + 42 + 5*34 + 15, 64 + 1*44 + 20); g.pointer('down', 300 + 42 + 60, 64 + 3*44 + 20); })()")
            m0 = await ev("__BC.G.money"); await page.keyboard.press('Space'); await page.wait_for_timeout(6200)
            print(' spin', sp, 'money', m0, '->', await ev("__BC.G.money"))
        await page.keyboard.press('Escape'); await page.wait_for_timeout(800)
        # ---- slots: 25 auto spins
        await ev("(() => { __BC.playCasino('slots', { theme: 1 }); })()"); await page.wait_for_timeout(500); m0 = await ev("__BC.G.money")
        for sp in range(20): await page.keyboard.press('Space'); await page.wait_for_timeout(2300)
        print('slots 25 spins at $10: money', m0, '->', await ev("__BC.G.money"), 'spins', await ev("__BC.CASINO.spins"), 'jackpot', await ev("__BC.CASINO.jackpot.toFixed(2)"))
        await page.keyboard.press('Escape'); await page.wait_for_timeout(1000)
        await ev("__BC.G.money = 1000; __BC.hrCage(); __BC.hrPoker(); __BC.hrShow(); __BC.hrBookRoom('EAST TOWER', 249)"); await page.wait_for_timeout(4000)
        print('after extras money', await ev("__BC.G.money"), 'time', await ev("__BC.G.time.toFixed(2)"))
        print('errors', len(errs)); [print('  ', e[:400]) for e in errs[:12]]
        await b.close()
asyncio.run(main())
