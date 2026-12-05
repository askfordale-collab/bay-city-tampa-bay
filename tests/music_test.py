import asyncio
from playwright.async_api import async_playwright
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from harness import CHROME, URL  # noqa: E402  (set up by run_all.py)
ERR = []
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        pg.on('pageerror', lambda e: ERR.append('PAGEERROR ' + str(e) + ' ' + (e.stack or '')[:600]))
        pg.on('console', lambda m: ERR.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
        await pg.goto(URL, timeout=180000)
        await pg.wait_for_function("window.__bcReady === true || document.getElementById('errBox').textContent.length > 0", timeout=180000)
        await pg.click('#playBtn'); await pg.wait_for_timeout(1500)
        ev = pg.evaluate
        NP = "(() => { const s = __BC.AUDIO.sdecks; return s.map(d => [d.song && d.song.id, d.station, +d.el.currentTime.toFixed(2), d.el.paused, d.live]).concat([[__BC.AUDIO.decks[0].track, +__BC.AUDIO.bpm.toFixed(1), +__BC.AUDIO.beatPhase.toFixed(2), +__BC.AUDIO.musicVol.gain.value.toFixed(2), __BC.AUDIO.ctx.state]]); })()"
        print('init', await ev("[__BC.AUDIO.sdecks.length, __BC.AUDIO.songFail, __BC.SONGS.length]"))
        # club: Club TILEO interior
        await ev("const c = __BC.INTERIORS.find(c => c.id === 'tileo'); __BC.teleportPlayer(c.standX, c.standZ + 3, 0); 1"); await pg.wait_for_timeout(3500)
        print('club tileo', await ev(NP))
        await pg.wait_for_timeout(1500); print('  +1.5s', await ev(NP))
        # beat sanity: sample beat phase over 2s and count wraps → bpm estimate
        wraps = await ev("""(() => new Promise(r => { let last = __BC.AUDIO.beatPhase, n = 0, t0 = performance.now(); (function f() { const p = __BC.AUDIO.beatPhase; if (p < last - 0.5) n++; last = p; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else r(n); })(); }))()""")
        print('beats in 4s', wraps, '(expect ~8.5 at 128 BPM)')
        # skip + cue
        await ev("__BC.AUDIO.songSkip(); 1"); await pg.wait_for_timeout(2000); print('after skip', await ev(NP))
        await ev("__BC.AUDIO.songCue('leo', 'tileo'); 1"); await pg.wait_for_timeout(2000); print('cue leo', await ev(NP))
        # hip-hop club (Bad Monkey) → station switch mid-song
        await ev("const v = __BC.placeById('badmonkey'); __BC.teleportTo(v.door.x, v.door.z, 'bm', v.door.yaw); 1"); await pg.wait_for_timeout(800)
        await pg.keyboard.down('w'); await pg.wait_for_timeout(1600); await pg.keyboard.up('w'); await pg.wait_for_timeout(2500)
        print('bad monkey', await ev("__BC.G.interiorDef && __BC.G.interiorDef.id"), await ev(NP))
        # car radio
        await ev("const v = __BC.G.sonata; __BC.teleportPlayer(v.pos.x + 2.5, v.pos.z, 0); __BC.enterVehicle(v); 1"); await pg.wait_for_timeout(2500)
        print('car radio', await ev("[__BC.player.mode, __BC.G.sonata.radio, __BC.G.sonata.radioOn]"), await ev(NP))
        await ev("__BC.cycleRadio(__BC.G.sonata); 1"); await pg.wait_for_timeout(2500); print('radio → next', await ev("__BC.G.sonata.radio"), await ev(NP))
        await ev("__BC.G.sonata.speed = 0; __BC.G.sonata.vel.set(0,0); __BC.exitVehicle(); 1"); await pg.wait_for_timeout(1500)
        # earbuds on foot far from music
        await ev("__BC.teleportTo(-300, 120, 'quiet'); __BC.AUDIO.earbuds = 'tileo'; 1"); await pg.wait_for_timeout(3000); print('earbuds', await ev(NP))
        await ev("__BC.AUDIO.earbuds = null; 1"); await pg.wait_for_timeout(3500); print('earbuds off', await ev(NP))
        # DJ mode with beat-matched decks
        await ev("const c = __BC.INTERIORS.find(c => c.id === 'tileo'); __BC.teleportPlayer(c.standX, c.standZ + 2, 0); 1"); await pg.wait_for_timeout(1500)
        await ev("__BC.startDJ(__BC.INTERIORS.find(c => c.id === 'tileo')); 1"); await pg.wait_for_timeout(3500)
        print('DJ start', await ev(NP), await ev("[document.getElementById('djTrackA').textContent, document.getElementById('djTrackB').textContent, __BC.DJ.genre]"))
        await pg.keyboard.press('1'); await pg.wait_for_timeout(3000)
        print('DJ cue hiphop', await ev(NP), await ev("[document.getElementById('djTrackB').textContent, __BC.AUDIO.sdecks.map(d => +d.el.playbackRate.toFixed(3))]"))
        ph = await ev("(() => { const a = __BC.AUDIO.songBeat(__BC.AUDIO.sdecks[0]), b = __BC.AUDIO.songBeat(__BC.AUDIO.sdecks[1]); return a && b ? [+a.phase.toFixed(3), +b.phase.toFixed(3), +a.bpm.toFixed(1), +b.bpm.toFixed(1)] : null; })()")
        print('deck phases/bpm', ph)
        await pg.wait_for_timeout(4000)
        print('deck phases/bpm +4s', await ev("(() => { const a = __BC.AUDIO.songBeat(__BC.AUDIO.sdecks[0]), b = __BC.AUDIO.songBeat(__BC.AUDIO.sdecks[1]); return a && b ? [+a.phase.toFixed(3), +b.phase.toFixed(3), +a.bpm.toFixed(1), +b.bpm.toFixed(1)] : null; })()"))
        await ev("__BC.DJ.xf = 1; 1"); await pg.wait_for_timeout(800); print('xf→B genre', await ev("__BC.DJ.genre"))
        for k in ['Space', 'KeyQ', 'Space']: await pg.keyboard.press(k); await pg.wait_for_timeout(300)
        await ev("__BC.stopDJ(); 1"); await pg.wait_for_timeout(2500); print('after DJ', await ev(NP))
        # dance mini-game picks up the song tempo
        await ev("window.__r = __BC.runMiniGame('dance'); 1"); await pg.wait_for_timeout(600); print('dance bpm', await ev("+__BC.AUDIO.bpm.toFixed(1)")); await pg.keyboard.press('Escape')
        await ev("__BC.openPhone(); __BC.phoneShow('radio'); 1"); await pg.wait_for_timeout(400); await pg.screenshot(path='m_phone_radio.png'); await ev("__BC.closePhone(); 1")
        print('ERRORS', len(ERR))
        for e in ERR[:12]: print(e[:700])
        await b.close()
asyncio.run(main())
