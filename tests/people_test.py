import asyncio, json, sys
from playwright.async_api import async_playwright
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from harness import CHROME, URL  # noqa: E402  (set up by run_all.py)
POSES = [('stand', {'mode': 'loco', 'speed': 0}), ('walk', {'mode': 'loco', 'speed': 1.4}), ('run', {'mode': 'loco', 'speed': 6.5}), ('sit', {'mode': 'sit', 'sitH': 0.45}),
         ('drive', {'mode': 'drive', 'sitH': 0.4, 'steer': 0.3}), ('dance0', {'mode': 'dance', 'style': 0, 'intensity': 1}), ('dance1', {'mode': 'dance', 'style': 1, 'intensity': 1}),
         ('dance2', {'mode': 'dance', 'style': 2, 'intensity': 1}), ('dj', {'mode': 'dj'}), ('cheer', {'mode': 'cheer', 'intensity': 1}), ('cower', {'mode': 'cower'}),
         ('lounge', {'mode': 'lounge', 'sitH': 0.4}), ('breakdance', {'mode': 'breakdance'}), ('drum', {'mode': 'drum'}), ('pose0', {'mode': 'pose', 'style': 0}), ('pose1', {'mode': 'pose', 'style': 1}),
         ('phone', {'mode': 'loco', 'speed': 0, 'upper': 'phone'}), ('camera', {'mode': 'loco', 'speed': 0, 'upper': 'camera'})]
JS_SETUP = """(([file, poses]) => { const B = __BC, t = file === 'jay' ? B.PEOPLE.jay : B.PEOPLE.cast.find(c => c.file.includes(file));
  const h = B.createHumanoid(B.npcLook('local')); B.peopleAttach(h, t); window.__ph = h; return !!h.real; })"""
JS_POSE = """((p) => { const B = __BC, h = window.__ph; Object.assign(h.anim, { upper: null, air: false, lookYaw: 0, lookPitch: 0, phase: 1.1, t: 3.3 }, p);
  for (let i = 0; i < 90; i++) B.animateHumanoid(h, 1 / 60, null);
  h.mesh.updateMatrixWorld(); const R = h.real, V = h.mesh.position.constructor; const wp = o => o.getWorldPosition(new V());
  const P = { hips: 'pelvis', armL: 'lupperarm', foreL: 'lforearm', handL: 'lhand', armR: 'rupperarm', foreR: 'rforearm', handR: 'rhand', thighL: 'lthigh', shinL: 'lcalf', footL: 'lfoot', thighR: 'rthigh', shinR: 'rcalf', footR: 'rfoot', neck: 'neck', head: 'head' };
  const pairs = [['armL', 'foreL'], ['foreL', 'handL'], ['armR', 'foreR'], ['foreR', 'handR'], ['thighL', 'shinL'], ['shinL', 'footL'], ['thighR', 'shinR'], ['shinR', 'footR'], ['hips', 'neck']];
  const rb = k => R.bones[R.t.idx[P[k]]], out = {};
  for (const [a, b] of pairs) { const d1 = wp(h.bones[b]).sub(wp(h.bones[a])).normalize(), d2 = wp(rb(b)).sub(wp(rb(a))).normalize(); out[a + '>' + b] = +(Math.acos(Math.max(-1, Math.min(1, d1.dot(d2)))) * 180 / Math.PI).toFixed(1); }
  const feet = ['footL', 'footR'].map(k => +(wp(rb(k)).y - wp(h.bones[k]).y).toFixed(3)), hands = ['handL', 'handR'].map(k => +wp(rb(k)).distanceTo(wp(h.bones[k])).toFixed(3));
  // CPU skinning of the realistic body and the procedural figure
  const skin = (mesh, bones, inv) => { const g = mesh.geometry, P = g.attributes.position.array, J = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, n = P.length / 3, out = new Float32Array(n * 3);
    const M = bones.map((b, i) => b.matrixWorld.clone().multiply(inv[i]).elements);
    for (let v = 0; v < n; v++) { let x = 0, y = 0, z = 0; const px = P[v * 3], py = P[v * 3 + 1], pz = P[v * 3 + 2];
      for (let k = 0; k < 4; k++) { const w = W[v * 4 + k]; if (!w) continue; const e = M[J[v * 4 + k]]; x += w * (e[0] * px + e[4] * py + e[8] * pz + e[12]); y += w * (e[1] * px + e[5] * py + e[9] * pz + e[13]); z += w * (e[2] * px + e[6] * py + e[10] * pz + e[14]); }
      out[v * 3] = x; out[v * 3 + 1] = y; out[v * 3 + 2] = z; } return Array.from(out, v => Math.round(v * 1000) / 1000); };
  const m0 = R.meshes[0]; const real = skin(m0, m0.skeleton.bones, m0.skeleton.boneInverses);
  return { err: out, feetDY: feet, handGap: hands, real }; })"""
async def main():
    who = sys.argv[1] if len(sys.argv) > 1 else 'jay'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True, args=['--no-sandbox'])
        page = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('console', lambda m: errs.append('console: ' + m.text) if m.type in ('error', 'warning') and 'people' in m.text else None)
        await page.goto(URL); await page.wait_for_function("window.__bcReady === true", timeout=180000)
        await page.click('#playBtn'); ev = page.evaluate
        await page.wait_for_function("__BC.PEOPLE.ready === true", timeout=180000)
        print('status:', await ev("__BC.ASSETS.status.people"), '| jay real:', await ev("!!(__BC.player.h && __BC.player.h.real)"))
        print('NPCs with real bodies:', await ev("__BC.NPCS.filter(n => n.h.real).length + '/' + __BC.NPCS.length"))
        print('by type:', await ev("Object.entries(__BC.NPCS.reduce((a, n) => { const k = (n.bouncer ? 'bouncer' : n.type); (a[k] ||= {}); const f = n.h.real ? n.h.real.t.file.split('/').pop().replace('.glb','') : 'proc'; a[k][f] = (a[k][f] || 0) + 1; return a; }, {})).map(([k, v]) => k + ': ' + Object.entries(v).map(([f, c]) => f + (c > 1 ? '×' + c : '')).join(' ')).join('\\n  ')"))
        print('jay gear:', await ev("__BC.player.h.real.acc.length"), 'props on real hand:', await ev("__BC.player.props.phone.parent === __BC.player.h.real.bones[__BC.player.h.real.t.handR]"))
        ok = await ev(JS_SETUP, [who, None]); print('test rig attached', ok)
        dump = {}
        worst = 0
        for name, pose in POSES:
            r = await ev(JS_POSE, pose); dump[name] = r['real']; e = r['err']; worst = max(worst, max(e.values()))
            print(f"{name:10s} max limb angle err {max(e.values()):5.1f}°  feet dy {r['feetDY']}  hand gap {r['handGap']}   {e}")
        print('WORST limb angle error', worst)
        json.dump(dump, open(f'people_poses_{who}.json', 'w'))
        # toggle off/on
        await ev("__BC.CFG.people = false; __BC.peopleApplyAll()"); off = await ev("[__BC.NPCS.filter(n => n.h.real).length, !!__BC.player.h.real, __BC.player.h.mesh.material.length]")
        await ev("__BC.CFG.people = true; __BC.peopleApplyAll()"); on = await ev("[__BC.NPCS.filter(n => n.h.real).length, !!__BC.player.h.real]")
        print('toggle off ->', off, ' on ->', on)
        for i in range(3): await ev(f"__BC.setOutfit({i})"); print('outfit', i, 'gear', await ev("__BC.player.h.real && __BC.player.h.real.acc.length"))
        await page.wait_for_timeout(3000)
        print('errors', len(errs)); [print('  ', e[:300]) for e in errs[:8]]
        await b.close()
if __name__ == "__main__": asyncio.run(main())
