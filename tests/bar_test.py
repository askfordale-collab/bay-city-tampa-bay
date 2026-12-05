import asyncio, sys, json
from playwright.async_api import async_playwright
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from harness import CHROME, URL  # noqa: E402  (set up by run_all.py)

ERRORS = []
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True, args=['--autoplay-policy=no-user-gesture-required', '--no-sandbox'])
        page = await b.new_page(viewport={'width': 1280, 'height': 720})
        page.on('pageerror', lambda e: ERRORS.append('PAGEERROR: ' + str(e) + ' ' + (e.stack or '')[:900]))
        page.on('console', lambda m: ERRORS.append('CONSOLE ' + m.type + ': ' + m.text) if m.type in ('error',) else None)
        await page.goto(URL)
        await page.wait_for_function("window.__bcReady === true || document.getElementById('errBox').textContent.length > 0", timeout=180000)
        ev = page.evaluate
        await page.click('#playBtn'); await page.wait_for_timeout(900)
        async def press(key, wait=120):
            await page.keyboard.press(key); await page.wait_for_timeout(wait)
        async def hold(key, ms, after=0):
            await page.keyboard.down(key); await page.wait_for_timeout(ms); await page.keyboard.up(key); await page.wait_for_timeout(after)
        def chk(name): print(f'  [{name}] errors={len(ERRORS)}'); [print('   ', e[:400]) for e in ERRORS[-3:]] if ERRORS else None
        await ev("__BC.G.money = 5000")

        # ---------- placement report ----------
        rep = await ev("""(() => { const out = {}; const lab = it => typeof it.label === 'function' ? it.label() : String(it.label || '');
          for (const it of __BC.INTERACT) { const l = lab(it); if (!/Beer Pong|Shuffleboard|Air Hockey|Skee|Pop-A-Shot|Claw|Jenga|Connect Four|Darts|Jukebox|Trivia|Breakout|Serpent|Racer/.test(l)) continue;
            const c = __BC.INTERIORS.find(q => q.rect && it.x >= q.rect.x0 - 1 && it.x <= q.rect.x1 + 1 && it.z >= q.rect.z0 - 1 && it.z <= q.rect.z1 + 1);
            let blocked = 0; for (const k of __BC.COLLIDERS) { if (!(k.mask & 1) || k.maxY < it.y - 0.9 || k.minY > it.y + 0.8) continue; const hit = k.t === 0 ? it.x > k.minX - 0.3 && it.x < k.maxX + 0.3 && it.z > k.minZ - 0.3 && it.z < k.maxZ + 0.3 : Math.hypot(it.x - k.x, it.z - k.z) < k.r + 0.3; if (hit) { blocked = k.tag || 'untagged'; break; } }
            const key = (c ? c.id : '??') + ' :: ' + l.split(' (')[0].slice(0, 44); out[key] = (out[key] || '') + (blocked ? ' BLOCKED(' + blocked + ')' : ' ok') + ` @${it.x.toFixed(0)},${it.z.toFixed(0)}`; }
          return out; })()""")
        for k in sorted(rep): print('  ', k, rep[k])
        chk('placement')

        # ---------- every new game: open, bot-play a few seconds, screenshot, quit ----------
        async def bot(g):
            if g in ('pong', 'skee', 'shuffle'):
                for i in range(4): await hold('Space', 650 if g != 'shuffle' else 900, 1600)
            elif g == 'hoops':
                for i in range(8): await hold('Space', 420, 250)
            elif g == 'hockey':
                for i in range(30): await page.mouse.move(640 + (i % 5 - 2) * 60, 470 + (i % 3) * 40); await page.wait_for_timeout(80)
            elif g == 'claw':
                await hold('ArrowLeft', 500); await hold('ArrowDown', 400); await press('Space', 2600)
            elif g == 'jenga':
                await press('Space', 200); await hold('Space', 1500, 400); await page.wait_for_timeout(1800)
            elif g == 'connect4':
                for k in ['Digit4', 'Digit4', 'Digit3', 'Digit5']: await press(k, 1300)
            elif g == 'cricket':
                for i in range(3): await press('Space', 350)
                await page.wait_for_timeout(3500)
            elif g.startswith('ar_'):
                await press('Space', 200)
                for i in range(12): await press(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'][i % 4], 220)
        games = ['pong', 'shuffle', 'hockey', 'skee', 'hoops', 'claw', 'jenga', 'connect4', 'cricket', 'ar_breakout', 'ar_snake', 'ar_racer']
        for g in games:
            await ev(f"window.__mg = 'pending'; __BC.runMiniGame('{g}').then(r => window.__mg = r); 1"); await page.wait_for_timeout(350)
            ok = await ev("__BC.G.ui === 'mg' && !!__BC.MG.active")
            await bot(g)
            st = await ev("""(() => { const g = __BC.MG.active; if (!g) return 'closed'; return JSON.stringify({ over: g.over && g.over.title, msg: g.msg, score: g.score, me: g.me, them: g.them, turn: g.turn, phase: g.phase, ball: g.ball, n: g.n, top: g.top, pts: g.pts, lives: g.lives, s: g.s && g.s.length, crashes: g.crashes, cupsThem: g.them && g.them.filter && g.them.filter(c => c.in).length }); })()""")
            await page.screenshot(path=f'b_{g}.png')
            await press('Escape', 300)
            print(f'  {g:12s} opened={ok} closed={await ev("!__BC.MG.active")} state={st} err={len(ERRORS)}')
        chk('games')

        # ---------- quick (Buzztime) trivia to completion ----------
        await ev("window.__mg = 'pending'; __BC.runMiniGame('trivia').then(r => window.__mg = r); 1"); await page.wait_for_timeout(300)
        await page.screenshot(path='b_trivia_quick.png')
        for i in range(8): await press('1', 1900)
        await page.wait_for_timeout(400); await press('Space', 400)
        print('quick trivia result', await ev("JSON.stringify(window.__mg)")); chk('quick trivia')

        # ---------- Trivia Night (hosted, 4 teams) ----------
        await ev("window.__mg = 'pending'; __BC.runMiniGame('trivia', {night: true}).then(r => window.__mg = r); 1"); await page.wait_for_timeout(400)
        await page.screenshot(path='b_tn_intro.png'); await press('Space', 300)
        await page.screenshot(path='b_tn_cat.png'); await press('Digit2', 300)
        await page.screenshot(path='b_tn_q.png')
        for i in range(5): await press(str(1 + i % 4), 1900)
        print('  after R1', await ev("[__BC.MG.active.phase, __BC.MG.active.round]")); await page.screenshot(path='b_tn_board.png')
        await press('Space', 300); await press('Digit1', 300)
        for i in range(5): await press('1', 1900)
        print('  after R2', await ev("[__BC.MG.active.phase, __BC.MG.active.round]"))
        await press('Space', 1200)
        print('  tune round', await ev("[__BC.MG.active.phase, __BC.MG.active.qs.length, !!__BC.MG.active.qs[0].song, !!__BC.AUDIO._preview, __BC.AUDIO._preview && !__BC.AUDIO._preview.paused, (__BC.AUDIO.duckUntil||0) > performance.now()]"))
        await page.wait_for_timeout(1500)
        print('  clip playing', await ev("[__BC.AUDIO._preview && !__BC.AUDIO._preview.paused, __BC.AUDIO._preview && __BC.AUDIO._preview.currentTime.toFixed(1), (__BC.AUDIO.duckUntil||0) > performance.now()]"))
        await page.screenshot(path='b_tn_tune.png')
        for i in range(4): await press('1', 2100)
        print('  after tune', await ev("[__BC.MG.active.phase, __BC.MG.active.round, __BC.AUDIO._preview && __BC.AUDIO._preview.paused]"))
        await press('Space', 300); await press('ArrowRight', 100); await press('ArrowRight', 100)
        await page.screenshot(path='b_tn_wager.png'); await press('Space', 300)
        await page.screenshot(path='b_tn_final.png'); await press('1', 2200)
        await page.screenshot(path='b_tn_result.png')
        print('  trivia night over', await ev("__BC.MG.active && __BC.MG.active.over && [__BC.MG.active.over.title, __BC.MG.active.over.sub]"))
        await press('Space', 400); print('  result', await ev("JSON.stringify(window.__mg)")); chk('trivia night')

        # ---------- launcher: bets, darts mode, fees, tickets ----------
        m0 = await ev("__BC.G.money")
        await ev("__BC.startMiniGame('pong'); 1"); await page.wait_for_timeout(400)
        print('pong bet dlg', await ev("[__BC.G.ui, document.getElementById('dlgWho').textContent, document.getElementById('dlgText').textContent]")); await press('4', 500)
        print('pong open', await ev("[__BC.G.ui, __BC.MG.active && __BC.MG.active.title]"), 'fee', m0 - await ev("__BC.G.money")); await press('Escape', 300)
        await ev("__BC.startMiniGame('darts'); 1"); await page.wait_for_timeout(400)
        print('darts mode dlg', await ev("document.getElementById('dlgText').textContent")); await press('2', 500); await press('4', 500)
        print('cricket open', await ev("[__BC.G.ui, __BC.MG.active && __BC.MG.active.title]")); await press('Escape', 300)
        t0 = await ev("__BC.G.tickets || 0")
        await ev("__BC.startMiniGame('skee'); 1"); await page.wait_for_timeout(400)
        await ev("const g = __BC.MG.active; g.ball = 8; g.score = 270"); await hold('Space', 600, 1800)
        print('skee over', await ev("__BC.MG.active && __BC.MG.active.over && __BC.MG.active.over.title")); await press('Space', 400)
        print('tickets', t0, '->', await ev("__BC.G.tickets"), 'ui', await ev("__BC.G.ui")); chk('launcher')

        # ---------- rewired GameTime cabinets ----------
        cab = await ev("(() => { const it = __BC.INTERACT.find(i => i.kind === 'arcade' && /Breakout|Serpent|Racer/.test(String(i.label))); if (!it) return null; it.act(); return it.label; })()")
        await page.wait_for_timeout(400); print('cabinet', cab, await ev("__BC.MG.active && __BC.MG.active.title")); await press('Escape', 300)
        skee = await ev("__BC.INTERACT.filter(i => i.kind === 'arcade' && /Skee/.test(String(i.label))).length"); print('skee lanes at GameTime', skee); chk('cabinets')

        # ---------- jukebox ----------
        await ev("const v = __BC.placeById('reservoir'); __BC.teleportTo(v.door.x, v.door.z, 'r', v.door.yaw)"); await page.wait_for_timeout(1200)
        await ev("__BC.useJukebox(__BC.INTERIORS.find(c => c.id === 'reservoir')); 1"); await page.wait_for_timeout(400)
        print('jukebox dlg', await ev("[__BC.G.ui, document.getElementById('dlgText').textContent.slice(0, 80), document.querySelectorAll('#dlgChoices button, #dlgChoices div').length]"))
        await page.screenshot(path='b_jukebox.png')
        await press('3', 1500)
        print('jukebox playing', await ev("[__BC.INTERIORS.find(c => c.id === 'reservoir').music, __BC.AUDIO.decks[0].track, JSON.stringify(__BC.AUDIO.nowPlaying && __BC.AUDIO.nowPlaying())]"))
        chk('jukebox')
        print('ERRORS', len(ERRORS))
        for e in ERRORS[:12]: print(e[:600])
        await b.close()

asyncio.run(main())
