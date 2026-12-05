"""Shared setup for the browser tests.

run_all.py builds two test pages next to index.html (git-ignored) and serves the repo root:
  _test_mock.html  the game with a lightweight MOCK three.js (tests/mock/): fast, no GPU needed,
                   nothing is really drawn. Used by every *_test.py.
  _test_real.html  the game with the REAL three.js r160 (from the CDN, or tests/three/ if BC_THREE=local).
                   Used by shot.py for screenshots (headless Chrome + SwiftShader).
Both pages expose game globals on window.__BC (see EXPOSE) so tests can drive the game from page.evaluate.

Environment variables:
  CHROME    path to a Chrome/Chromium binary (default: Playwright's bundled Chromium)
  BC_PORT   port for the local server (default 8765)
  BC_THREE  'cdn' (default) or 'local' (expects tests/three/build/three.module.js and tests/three/examples/jsm/)
"""
import functools, http.server, os, socket, threading

TESTS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TESTS)
OUT = os.path.join(TESTS, 'out')            # screenshots and dumps land here (git-ignored)
CHROME = os.environ.get('CHROME') or None
PORT = int(os.environ.get('BC_PORT', '8765'))
URL = os.environ.get('BC_URL', f'http://localhost:{PORT}/_test_mock.html')
REAL_URL = f'http://localhost:{PORT}/_test_real.html'
# Chrome flags for real WebGL without a GPU. SwiftShader is slow and tends to crash after a couple of
# big camera moves, so take one screenshot per browser launch (shot.py does).
SWIFTSHADER = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

CDN_THREE = '"three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"'
CDN_ADDONS = '"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"'

# Game globals copied onto window.__BC when boot() runs. They are captured by value at that moment, so a
# `let` that is later reassigned shows its old value: expose objects (G, player, LIFE...) and read fields.
# A name that is not declared in the game makes the page throw, so remove names you delete from the game.
EXPOSE = """
    RJS RJS_SHOWS rjsShowNow rjsGate rjsBooth rjsBuyTicket rjsFireworks rjsCannons rjsFlames rjsTeleport rjsBackstage rjsW nightKey PART FLOORS
    MG dancerPixels dancerClassify dancerStockings dancerTex CAM rayStatic bridgeH BRIDGE DM PARK dmTip dmRain
    dmPrivate dmSpaceship dmChampagne dmSteak dmUpdate peopleDancers peopleHeels peopleShoeGeo DANCER_LOOKS
    COVER_CLUBS LIFE G player VEHICLES NPCS INTERIORS VENUES LANDMARKS FLOORS YB TRAM_STOPS BM teleportTo
    openBigMap closeBigMap drawBigMap rideStreetcar elevatorTo playPool readExhibit bookSuite safeFootSpot
    venueAt districtAt bmAct SEATS LAMPS INTERACT DYN MISSION MISSIONS WANTED POLICE DJ PHOTO INPUT AUDIO
    CONTACTS enterVehicle exitVehicle startDJ stopDJ djAction setGear openPhone closePhone phoneShow
    startMission addWanted busted openWardrobe setOutfit closeWardrobe openGallery closeGallery openPause
    closePause sitOn standUp buyItem useATM summonCar setWaypoint capturePhoto knockPlayer respawnFromWater
    missionPass missionFail callContact teleportPlayer talkToNPC searchCan toggleCamMode cycleRadio clearWanted
    spawnPolicePursuit updateEnvMap groundInfo findPath nearestNode NODES BUILDINGS COLLIDERS applyQuality
    placeRoadblock npcHitByCar EVENTS HOME DLG MINIGAMES lifeAct lifeDow startMiniGame runMiniGame endMiniGame
    dialog requestWaymo boardWaymo arriveWaymo despawnWaymo beginTrafficStop lifeTow payMeter payBoot parkIn
    setSpot lifeSleep lifeNightRoll closeReport toggleLifeMode startFlyers startScouting startWingman lifeTalk
    lifeConsume charisma lifeZone lifeEventNow placeById spawnNPC spawnVehicle startShoot lifeWorkstation
    postSocial updateLifeHUD lifePhone WEATHER setWeather SKYX POST GFX RAIN STREAKS QUALITY LIGHTS TEX SONGS
    SONGBOOK stationLive songURL useJukebox buildBarGames freeSpot TRIVIA_BANK ASSETS assetDrop assetClassify
    applyTexSlot applyHDRISlot applyModelSlot openAssetStudio closeAssetStudio skinVehicle MAT WORLD PEOPLE
    peopleAttach peopleDetach peopleApplyAll peopleDrive animateHumanoid createHumanoid jayLook npcLook
    POSE_KEYS HG HR CASINO playCasino LANDS ROADS hrBookRoom hrShow hrPoker hrCage VMAT OUTFITS buildPlayerRig
    CFG updateInteraction THREE
"""


def make_pages():
    with open(os.path.join(ROOT, 'index.html'), encoding='utf-8') as f:
        src = f.read()
    assert CDN_THREE in src and CDN_ADDONS in src, 'import map in p1_head.html changed: update tests/harness.py'
    assert src.count('\nboot();\n') == 1, 'expected exactly one "boot();" line at the end of p7_game.js'
    hook = ('\nwindow.__BC = {get renderer(){return renderer}, get camera(){return camera}, get scene(){return scene}, '
            + ', '.join(dict.fromkeys(EXPOSE.split())) + '};\nboot();\n')
    page = src.replace('\nboot();\n', hook)
    mock = page.replace(CDN_THREE, '"three": "./tests/mock/three.module.js"').replace(CDN_ADDONS, '"three/addons/": "./tests/mock/addons/"')
    real = page
    if os.environ.get('BC_THREE') == 'local':
        real = page.replace(CDN_THREE, '"three": "./tests/three/build/three.module.js"').replace(CDN_ADDONS, '"three/addons/": "./tests/three/examples/jsm/"')
    for name, html in (('_test_mock.html', mock), ('_test_real.html', real)):
        with open(os.path.join(ROOT, name), 'w', encoding='utf-8') as f:
            f.write(html)
    os.makedirs(OUT, exist_ok=True)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    """Serve the repo root on PORT in a background thread."""
    with socket.socket() as s:
        if s.connect_ex(('127.0.0.1', PORT)) == 0:
            raise SystemExit(f'port {PORT} is already in use: stop that server or set BC_PORT to a free port')
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(_Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv
