#!/usr/bin/env python3
"""Build the game: concatenate the source parts in src/ into ../index.html.

    python3 src/build.py            # build index.html at the repo root
    python3 src/build.py --check    # build, then fail if the result differs from the committed index.html

The game is one ES module. Every part below is plain JavaScript that shares one top-level scope,
so ORDER matters: a part may only use, at load time, names declared in earlier parts
(functions are hoisted, `const`/`let` are not). New parts must be added to ORDER by hand.
If Node.js is installed, the combined module is syntax-checked with `node --check`.
"""
import os, subprocess, sys, shutil, tempfile

SRC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(SRC)
OUT = os.path.join(ROOT, 'index.html')

HEAD = 'p1_head.html'           # <head>, CSS, all HUD/menu HTML, the import map, then an open <script type="module">
ORDER = [
    'p2_engine.js',             # config, utils, canvas textures, renderer, sky/day-night, water, world data, collision
    'p2s_shaders.js',           # GLSL strings for the realism renderer
    'p2r_render.js',            # post-processing chain + quality tiers
    'p2a_assets.js',            # optional real assets (glTF, PBR textures, HDRI) + the Asset Studio
    'p3_world.js',              # world builder: land, roads, districts, landmarks, bridges, beach
    'p3y_a.js', 'p3y_b.js', 'p3y_c.js', 'p3y_d.js',   # Ybor City toolkit (lot frames, rooms, bars...) and venues
    'p3z_bargames.js',          # bar-game props placed in venues
    'p3z_brandon.js',           # Selmon/causeway, Brandon strip, weekend spots, parking; calls the other p3z builders
    'p3z_dalemabry.js',         # Dale Mabry strip clubs
    'p3z_hardrock.js',          # Seminole Hard Rock casino
    'p3z_home.js',              # Jay's gated townhome community
    'p3z_stadium.js',           # Raymond James Stadium + concert mode
    'p4_actors.js',             # procedural humanoids: rig, looks, outfits, animation
    'p4p_people.js',            # realistic Rocketbox bodies driven by the procedural rig
    'p5_vehicles.js',           # cars/boats, physics, traffic AI, police
    'p6a_songs.js',             # soundtrack list + beat grids
    'p6_audio.js',              # Web Audio engine
    'p7m_map.js',               # full-screen map
    'p8_life.js',               # life-sim layer (needs, schedule, Waymo, parking, home)
    'p8_mg.js', 'p8_mg2.js', 'p8_mg3_casino.js',      # dialogue + mini-games
    'p7_game.js',               # input, player, camera, HUD, phone, missions, game loop, boot()  -- must be last
]
TAIL = '</script>\n</body>\n</html>\n'
ASSET_META = '<head>\n<meta name="bc-assets" content="assets/manifest.json">'


def read(name):
    with open(os.path.join(SRC, name), encoding='utf-8', newline='') as f:
        return f.read()


def build():
    head = read(HEAD)
    assert head.count('<head>') == 1, 'p1_head.html must contain exactly one <head>'
    on_disk = sorted(f for f in os.listdir(SRC) if f.startswith('p') and f.endswith('.js'))
    missing = sorted(set(on_disk) - set(ORDER))
    if missing:
        sys.exit(f'src/ has parts that are not in ORDER (add them in src/build.py): {missing}')
    js = ''.join(read(f) for f in ORDER)
    node = shutil.which('node')
    if node:
        with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False, encoding='utf-8') as t:
            t.write(js)
        try:
            r = subprocess.run([node, '--check', t.name], capture_output=True, text=True)
        finally:
            os.unlink(t.name)
        if r.returncode:
            sys.exit('Syntax error in the combined module:\n' + r.stderr)
    else:
        print('note: node not found, skipped the syntax check')
    return head.replace('<head>', ASSET_META, 1) + js + TAIL


def main():
    html = build()
    if '--check' in sys.argv:
        with open(OUT, encoding='utf-8', newline='') as f:
            same = f.read() == html
        print('index.html is up to date' if same else 'index.html is OUT OF DATE: run python3 src/build.py')
        sys.exit(0 if same else 1)
    with open(OUT, 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    print(f'built index.html ({len(html.encode("utf-8")):,} bytes)')


if __name__ == '__main__':
    main()
