
/* =====================================================================================
   7c. BRANDON + LIFE-SIM SET PIECES (GDD): Selmon Expressway over McKay Bay, the Brandon
       townhome hub, weekday venues, beach-day / pool-party games, street parking & meters
   ===================================================================================== */
const HOME = {};                 // townhome anchors (spawn, wardrobe, bed …)
const PARK = { spots: [], inst: null, glow: [] };
const GAMES_AT = [];             // world spots that launch mini-games {x,z,y,game,label,dow}
function buildCauseway() {
  const X0 = CAUSEWAY.x0, X1 = CAUSEWAY.x1, W = CAUSEWAY.hw, y = CAUSEWAY.y, conc = C('#b9b6ae'), dark = C('#8e8b85');
  gb('asphalt').flat(X0 - 0.5, X1 + 0.5, -W, W, y, WHITE, 12); gb('concrete').box(X0, X1, -1.4, y - 0.01, -W - 0.2, W + 0.2, dark, 4, 4, 63 - 4);
  for (const s of [-1, 1]) { gb('concrete').box(X0, X1, y, y + 1.0, s * W - 0.25, s * W + 0.25, conc, 4); addBox(X0, X1, s * W - 0.4, s * W + 0.4, -0.6, y + 1.4, 3, 'rail'); gb('led').box(X0, X1, -0.55, -0.4, s * (W + 0.21) - 0.01, s * (W + 0.21) + 0.01, WHITE); }
  const mk = gb('marking'); mk.flat(X0 + 2, X1 - 2, -0.28, -0.16, y + 0.015, C('#f2c230')); mk.flat(X0 + 2, X1 - 2, 0.16, 0.28, y + 0.015, C('#f2c230'));
  for (let x = X0 + 2; x < X1 - 2; x += 9) for (const s of [-1, 1]) mk.flat(x, x + 3, s * 3.5 - 0.07, s * 3.5 + 0.07, y + 0.015, C('#f4f4f0'));
  for (let x = X0 + 20; x < X1 - 10; x += 32) { for (const s of [-1, 1]) { addStatic('concrete', place(cyl(0.9, 1.0, 6, 12), x, -3.5, s * 5.5), conc); addCircle(x, s * 5.5, 1.0, -6, 0, M_BOAT, 'pier'); } }
  addBox(X0, X1, -W - 0.3, W + 0.3, -6, y + 1.5, M_BOAT, 'deck');
  for (let x = X0 + 14, i = 0; x < X1 - 8; x += 40, i++) { const s = i % 2 ? 1 : -1; addLamp('cobra', x, s * (W - 0.3), s > 0 ? Math.PI / 2 : -Math.PI / 2, y + 0.95, 1.2); }
  billboard([['WELCOME TO', '700 70px Segoe UI, Arial', '#ffffff', 150], ['BRANDON', '900 150px Arial Black, Impact', '#ffd166', 290], ['HILLSBOROUGH COUNTY · I-4 / SR 60', '700 40px Segoe UI, Arial', '#7ff5ff', 395]], '#0c2a1a', '#1f6a3a', 1108, -20, 6, Math.PI / 2, 14, 7);
  railing(1100.4, -300, 1100.4, 300, [[300 - 10.5, 300 + 10.5]]); railing(1100, -299.6, 1520, -299.6); railing(1100, 299.6, 1520, 299.6); railing(1519.6, -300, 1519.6, 300);
}
/* ---------- the Brandon townhome: see p3z_home.js (gated community from Jay's photos) ---------- */
/* ---------- the weekday venues ---------- */
function buildBrandonStrip() {
  // MONDAY — Brandon Ale House: hospitality / industry night + bar trivia
  { const L = lot(1213, 1258, -50, -11.5, 's'), W = L.W, D = L.D;
    shell(L, { h: 7, key: 'brick', col: C('#9a5a3a'), inCol: C('#6a4a32'), floorKey: 'wood', floorCol: C('#7a5432'), ops: [{ u0: 3, u1: 18, type: 'glass', top: 3.3 }, { u0: 19.5, u1: 23, type: 'door', top: 3.5 }, { u0: 24.5, u1: 42, type: 'glass', top: 3.3 }], trim: C('#2a2a2a') });
    awning(L, 2, 43, 3.6, 1.6, '#1f3a2a'); { const [x, z] = L.P(W / 2, -0.25); paintSign('BRANDON ALE HOUSE', '#ffd166', '#1f3a2a', x, 5.4, z, 14, 1.6, L.out, { serif: true, sub: 'INDUSTRY NIGHT MONDAYS · BAR TRIVIA 9PM', subColor: '#ffffff' }); }
    bar(L, { along: 'u', s0: 8, s1: 36, c: 33.5, side: -1, item: 'beer', body: '#3a2416', top: '#c9a25a' });
    for (const [u, w] of [[6, 8], [12, 8], [30, 8], [36, 8], [6, 16], [12, 16], [30, 16], [36, 16], [21, 24]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 4, '#2a1a10', '#6a4426'); }
    L.box('wood', 15, 27, 0, 0.45, 9, 14, C('#3a2416'), 2); floorRect(L, 15, 27, 9, 14, 0.45, 'wood'); { const [x, z] = L.P(21, 9.2); tv(x, 2.6, z, 4, 2.2, L.dir(0, -1)); const [ix, iz] = L.P(21, 15.5); INTERACT.push({ x: ix, y: 1, z: iz, r: 2.6, kind: 'game', label: () => `Play Bar Trivia${lifeDow() === 1 ? ' — Hospitality Night!' : ''} ($5)`, act: () => startMiniGame('trivia') }); }
    room(L, { id: 'alehouse', name: 'Brandon Ale House', ceil: 6.6, music: 'rock', light: ['#ffd9a8', '#ffb060'] });
    venue({ id: 'alehouse', name: 'Brandon Ale House', addr: 'Brandon Blvd · Mon: Trivia', cat: 'bar', icon: '🍺', color: '#ffd166', rect: L.rect(0, W, 0, D), h: 8, door: doorPt(L, 21.25), blurb: 'Monday Hospitality Night — industry specials and bar trivia.', dow: 1 }); }
  // TUESDAY — Lucky's Lounge: speed-daubing bingo
  { const L = lot(1262, 1298, -46, -11.5, 's'), W = L.W, D = L.D;
    shell(L, { h: 6.5, key: 'concrete', col: C('#2f6a3a'), inCol: C('#3a2a30'), floorKey: 'concrete', floorCol: C('#3a3038'), ops: [{ u0: 3, u1: 14, type: 'glass', top: 3.1 }, { u0: 16, u1: 19, type: 'door', top: 3.3 }, { u0: 21, u1: 33, type: 'glass', top: 3.1 }], trim: C('#ffd166') });
    { const [x, z] = L.P(W / 2, -0.25); neonSign("LUCKY'S LOUNGE", '#3dff7a', x, 4.8, z, 11, 1.6, L.out, { sub: 'BINGO TUESDAYS · COCKTAILS', subColor: '#ffd166' }); }
    for (let u = 5; u < 32; u += 6) for (const w of [10, 16]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 4, '#1a1a1a', '#e8e0c8'); }
    L.box('wood', 12, 24, 0, 0.4, D - 6, D - 0.45, C('#3a2416'), 2); floorRect(L, 12, 24, D - 6, D - 0.45, 0.4, 'wood');
    { const [x, z] = L.P(18, D - 3); addStatic('metal', place(new THREE.SphereGeometry(0.7, 10, 8), x, 1.6, z), C('#d4a017')); tv(...L.P(18, D - 0.5).flatMap((v, i) => i ? [v] : [v, 3.3]), 4, 1.6, L.dir(0, -1)); const [ix, iz] = L.P(18, 21); INTERACT.push({ x: ix, y: 1, z: iz, r: 3, kind: 'game', label: () => `Play Speed Bingo${lifeDow() === 2 ? ' — Bingo Night!' : ''} ($5 card)`, act: () => startMiniGame('bingo') }); }
    bar(L, { along: 'w', s0: 4, s1: 18, c: 2.9, side: 1, item: 'drink', body: '#1a1a1a', glow: '#3dff7a' });
    room(L, { id: 'lucky', name: "Lucky's Lounge", ceil: 6.1, music: 'lounge', light: ['#3dff7a', '#ffd166'] });
    venue({ id: 'lucky', name: "Lucky's Lounge", addr: 'Brandon Blvd · Tue: Bingo', cat: 'bar', icon: '🍀', color: '#3dff7a', rect: L.rect(0, W, 0, D), h: 7, door: doorPt(L, 17.5), blurb: 'Neighborhood lounge — Tuesday speed-daubing bingo.', dow: 2 }); }
  // WEDNESDAY — Bay Lanes: ladies night + bowling
  { const L = lot(1365, 1445, -90, -11.5, 's'), W = L.W, D = L.D;
    shell(L, { h: 9, key: 'concrete', col: C('#1f2a4a'), inCol: C('#141a2a'), floorKey: 'concrete', floorCol: C('#1a1e2a'), ops: [{ u0: 20, u1: 36, type: 'glass', top: 3.5, frame: '#ff3e9a' }, { u0: 38, u1: 42, type: 'door', top: 3.6 }, { u0: 44, u1: 60, type: 'glass', top: 3.5, frame: '#ff3e9a' }], trim: C('#ff3e9a') });
    { const [x, z] = L.P(W / 2, -0.3); neonSign('BAY LANES', '#ff3e9a', x, 6.3, z, 16, 3.2, L.out, { sub: 'BOWL · LOUNGE · LADIES NIGHT WEDNESDAY', subColor: '#4fd8e8' }); }
    bar(L, { along: 'u', s0: 6, s1: 26, c: 10, side: 1, item: 'drink', body: '#141a2a', glow: '#4fd8e8' });
    couch(L, 52, 62, 8, 0, '+w', '#ff3e9a'); couch(L, 64, 74, 8, 0, '+w', '#4fd8e8');
    for (let k = 0; k < 8; k++) { const u = 12 + k * 7.5; L.box('wood', u - 1.05, u + 1.05, 0, 0.1, 30, 76, C('#d8a86a'), 2); L.box('metal', u - 1.35, u - 1.05, 0, 0.06, 30, 76, C('#555')); L.box('metal', u + 1.05, u + 1.35, 0, 0.06, 30, 76, C('#555'));
      L.col(u - 1.35, u + 1.35, -1, 0.6, 32, 76, 1, 'lane'); for (let p = 0; p < 10; p++) { const row = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3][p], idx = p - [0, 1, 3, 6][row]; const [x, z] = L.P(u + (idx - row / 2) * 0.3, 74 + row * 0.26); addStatic('paint', place(cyl(0.05, 0.07, 0.38, 8), x, 0.29, z), C('#f8f8f8')); }
      const [tx, tz] = L.P(u, 26.5); tv(tx, 3.4, tz, 2.6, 1.2, L.dir(0, 1)); const [ix, iz] = L.P(u, 29); INTERACT.push({ x: ix, y: 1, z: iz, r: 1.6, kind: 'game', label: () => `Bowl a Game${lifeDow() === 3 ? ' — Ladies Night!' : ''} ($6)`, act: () => startMiniGame('bowling') }); }
    L.box(nkey('#ff3e9a'), 8, 72, 8.3, 8.4, 30, 76, WHITE);
    const r = room(L, { id: 'baylanes', name: 'Bay Lanes Bowl & Lounge', ceil: 8.6, music: 'hiphop', light: ['#ff3e9a', '#4fd8e8'] }); r.crowd = { ...L.rect(30, 50, 12, 22), y: 0 }; r.nCrowd = 4; const lc = L.P(40, 6); r.standX = lc[0]; r.standZ = lc[1];
    venue({ id: 'baylanes', name: 'Bay Lanes Bowl & Lounge', addr: 'Brandon Blvd · Wed: Ladies Night', cat: 'arcade', icon: '🎳', color: '#ff3e9a', rect: L.rect(0, W, 0, D), h: 10, door: doorPt(L, 40), blurb: 'Upscale bowling lounge — Wednesday ladies night specials.', dow: 3 }); }
  building(1450, 1488.5, -70, -11.5, 9, 'stucco', C('#f4efe2')); neonSign('BAY MARKET', '#ff6b6b', 1469, 7.2, -11.3, 10, 1.6, 0, { sub: 'GROCERY · DELI · 24 HRS', subColor: '#ffffff' });
  { const [x0, x1, z0, z1] = [1212, 1336, -136, -56]; gb('asphalt').flat(x0, x1, z0, z1, 0.025, WHITE, 12); for (let x = x0 + 3; x < x1 - 2; x += 2.8) for (const [a, b] of [[z0 + 2, z0 + 7.5], [-75, -64], [z1 - 7.5, z1 - 2]]) gb('marking').flat(x - 0.06, x + 0.06, a, b, 0.04, C('#f4f4f0')); }
  for (const [a, b, c, d] of lotsOf(1362, 1488, 12, 138, 3, 2, 10)) building(a, b, c, d, rr(7, 11), 'stucco', pick(STUCCO_TINTS));
  neonSign('BRANDON TOWN CENTER', '#ffd166', 1425, 6.5, 11.9, 12, 1.8, Math.PI, { sub: 'SHOPS · DINING · CINEMA', subColor: '#ffffff' });
  // suburbs: houses with gable roofs, lawns, palms
  for (const [xa, xb, za, zb] of [[1200, 1350, -250, -150], [1350, 1500, -250, -150], [1200, 1350, -150, -100], [1350, 1500, -150, -90], [1200, 1350, 150, 250], [1350, 1500, 150, 250], [1200, 1350, 138, 150]]) {
    const [x0, x1, z0, z1] = blockInner(xa, xb, za, zb); if (x1 - x0 < 10 || z1 - z0 < 10) continue; grassPatch(x0, x1, z0, z1);
    for (let x = x0 + 4; x < x1 - 12; x += 16) for (const zz of [z0 + 4, z1 - 14]) { if (zz + 10 > z1 || zz < z0) continue; const T = lot(x, x + 10, zz, zz + 10, 'n'); T.box('wood', 0, 10, 0, 4, 0, 10, C(pick(['#f2e8d5', '#e2ecf0', '#f5dccc', '#e8f0dc', '#ffffff'])), 2, true); gable(T, 10, 10, 4, 2, pick(['#6a4a3a', '#4a4f58', '#7a3a2a'])); windows(T, { u0: 1, u1: 9, rows: [1.2], hgt: 1.4, wid: 1.3, step: 4, lit: 0.5, sill: C('#ffffff') }); addPalm(x + 12.5, zz + 5, 0.75); BUILDINGS.push({ ...T.rect(0, 10, 0, 10), h: 6, kind: 'house' }); }
  }
  for (const [x, z] of [[1210, -8], [1340, -8], [1360, 8], [1490, 8], [1215, 8], [1345, 8]]) addPalm(x, z + Math.sign(z) * 3, 1);
}
/* ---------- weekend: beach day (Sat) + Sunday Funday pool party ---------- */
function buildWeekendSpots() {
  // Clearwater Pier 60 Sunset Stage (Saturday daytime DJ sets)
  const S = lot(-872, -846, -345, -319, 'e'), y = 0.45; S.box('wood', 0, S.W, -1.2, y, 0, S.D, C('#a8875e'), 2); floorRect(S, 0, S.W, 0, S.D, y, 'wood');
  const rig = djRig(S, { u: S.W / 2, w: 4, y, s: 1, ch: 5, name: 'PIER 60 STAGE', color: '#ffd166', light: ['#ffd166', '#ff7ab8'], crowdSpan: 12, crowdW: 7, music: 'afro' });
  for (const s of [-1, 1]) for (const tw of [7.5, 15]) { const [x, z] = S.P(S.W / 2 + s * 6, tw); addStatic('metal', place(cyl(0.07, 0.07, 5, 6), x, y + 2.5, z), C('#9a9a9a')); }
  djClub(S, 'beachstage', rig, S.rect(0, S.W, 0, S.D), { outdoor: true, short: 'the Pier 60 Sunset Stage', nCrowd: 6 });
  { const [x, z] = S.P(S.W / 2, -0.5); paintSign('PIER 60 SUNSET STAGE', '#ffffff', '#ff7a3d', x, 2.8, z, 7, 1.1, S.out, { sub: 'SATURDAY BEACH PARTY · DJ TILEO', subColor: '#ffe3a0', back: '#ff7a3d' }); }
  venue({ id: 'beachstage', name: 'Pier 60 Sunset Stage', addr: 'Clearwater Beach · Sat: Beach Day', cat: 'club', icon: '🏖️', color: '#ff7a3d', rect: S.rect(0, S.W, 0, S.D), h: 6, door: { x: -842, z: -332, yaw: -Math.PI / 2 }, blurb: 'Saturday beach-day party with daytime DJ sets.', dow: 6 });
  // beach volleyball (St. Pete Beach net already there) + Clearwater court
  for (const [z, name] of [[290, 'St. Pete Beach'], [-240, 'Clearwater']]) { const x = -880;
    if (z < 0) { const g = gb('metal'), yy = sandH(x); g.box(x - 0.1, x + 0.1, yy, yy + 2.5, z - 4.6, z - 4.4, C('#ddd')); g.box(x - 0.1, x + 0.1, yy, yy + 2.5, z + 4.4, z + 4.6, C('#ddd')); g.box(x - 0.03, x + 0.03, yy + 1.5, yy + 2.45, z - 4.5, z + 4.5, C('#f4f4f4')); }
    INTERACT.push({ x: x + 4, y: sandH(x + 4) + 1, z, r: 3.2, kind: 'game', label: () => `Play Beach Volleyball${lifeDow() === 6 ? ' — Beach Day!' : ''}`, act: () => startMiniGame('volleyball') }); }
  // The Hollander: cornhole + 2v2 pool volleyball (Sunday Funday)
  for (const x of [-797, -788.8]) { addStatic('wood', place(box(1.2, 0.12, 0.6), x, 0.28, 32, 0, 0, x < -790 ? 0.12 : -0.12), C('#f2f2f2')); addStatic('paint', place(cyl(0.15, 0.15, 0.02, 14), x + (x < -790 ? 0.3 : -0.3), 0.36, 32), C('#111')); }
  INTERACT.push({ x: -793, y: 1, z: 32, r: 3, kind: 'game', label: () => `Play Cornhole${lifeDow() === 0 ? ' — Sunday Funday!' : ''}`, act: () => startMiniGame('cornhole') });
  gb('metal').box(-796, -777, -1.2, 1.3, 74.98, 75.02, C('#f4f4f4')); for (const x of [-796.3, -776.7]) gb('metal').box(x - 0.06, x + 0.06, -1.25, 1.4, 74.94, 75.06, C('#ccc'));
  INTERACT.push({ x: -774.5, y: 1, z: 72, r: 2.6, kind: 'game', label: () => `2v2 Pool Volleyball${lifeDow() === 0 ? ' — Sunday Funday!' : ''}`, act: () => startMiniGame('poolvolley') });
}
/* ---------- Thursday darts & billiards + Friday dance floors: hook real mini-games into Ybor venues ---------- */
function hookYborGames() {
  for (const it of INTERACT) {
    if (it.kind === 'pool') { it.label = () => `8-Ball vs. a Regular (side bet)${lifeDow() === 4 ? ' — Darts & Billiards Night!' : ''}`; it.act = () => startMiniGame('eightball'); }
    if (it.kind === 'darts') { it.label = () => `Darts vs. a Regular — 301 or Cricket (side bet)${lifeDow() === 4 ? ' — Thursday Night!' : ''}`; it.act = () => startMiniGame('darts'); }
    if (it.kind === 'bowling') it.act = () => startMiniGame('bowling');
  }
  // darts at Southern Belle too
  const b = VENUES.find(v => v.id === 'belle'); if (b) INTERACT.push({ x: (b.rect.x0 + b.rect.x1) / 2 + 6, y: 1, z: b.rect.z0 + 9, r: 2, kind: 'darts', label: () => `Darts vs. a Regular — 301 or Cricket${lifeDow() === 4 ? ' — Thursday Night!' : ''}`, act: () => startMiniGame('darts') });
  // a "Hit the Dance Floor" rhythm spot in every club with a crowd
  for (const c of INTERIORS) if (c.crowd && c.id !== 'hollander') { const x = (c.crowd.x0 + c.crowd.x1) / 2, z = (c.crowd.z0 + c.crowd.z1) / 2; INTERACT.push({ x, y: (c.crowd.y || 0) + 1, z, r: 3.2, kind: 'game', club: c, label: () => `Hit the Dance Floor 💃${lifeDow() === 5 ? ' — Club Night!' : ''}`, act: () => startMiniGame('dance', { club: c }) }); }
}
/* ---------- impound lot (tows end up here) ---------- */
function buildImpound(x0, x1, z0, z1) {
  gb('asphalt').flat(x0, x1, z0, z1, 0.025, WHITE, 12); const L = lot(x0, x1, z0, z1, 's');
  rail(L, 0, 30, 0, 0.06, 0, 'steel', 2.2); rail(L, 40, L.W, 0, 0.06, 0, 'steel', 2.2); rail(L, 0, 0.06, 0, L.D, 0, 'steel', 2.2); rail(L, L.W - 0.06, L.W, 0, L.D, 0, 'steel', 2.2); rail(L, 0, L.W, L.D - 0.06, L.D, 0, 'steel', 2.2);
  building(x0 + 2, x0 + 14, z1 - 14, z1 - 4, 4, 'stucco', C('#d8d4cc'), 0, true); paintSign('BAY CITY IMPOUND', '#ffffff', '#c4161c', x0 + 8, 3.4, z1 - 3.9, 6, 0.9, 0, { sub: 'TOWED VEHICLES · PAY & RELEASE', subColor: '#ffe3a0' });
  HOME.impound = { x: x0 + 30, z: (z0 + z1) / 2, yaw: 0, office: { x: x0 + 8, z: z1 - 2.5 } };
  INTERACT.push({ x: x0 + 8, y: 1, z: z1 - 2.2, r: 2.4, kind: 'impound', label: () => LIFE.impound ? `Pay Impound Fee (${fmtMoney(LIFE.impoundFee || 185)}) & Get Your Car` : 'Impound Office (nothing to pay)', act: () => lifeAct('impound') });
  venue({ id: 'impound', name: 'Bay City Impound', addr: 'Channel District', cat: 'landmark', icon: '🚧', color: '#c4161c', rect: { x0, x1, z0, z1 }, h: 4, door: { x: x0 + 35, z: z1 + 2.5, yaw: Math.PI }, blurb: 'Where towed cars go. Bring cash.' });
}
/* ---------- street parking: metered curb spaces with instanced parked cars + meters ---------- */
function addSpot(x, z, yaw, zone, type, rate) { const s = { i: PARK.spots.length, x, z, yaw, zone, type, rate, occ: false, by: null, paidUntil: -1 }; const fx = Math.sin(yaw), fz = Math.cos(yaw), hl = 3.0, hw = 1.0;
  const ax = Math.abs(fx) > 0.5; s.col = addBox(x - (ax ? hl : hw), x + (ax ? hl : hw), z - (ax ? hw : hl), z + (ax ? hw : hl), -1, 1.5, 0, 'parkedcar'); PARK.spots.push(s); return s; }
function buildParking() {
  const mk = gb('marking'), lc = C('#f4f4f0');
  const curb = (ew, c0, a, b, side, zone, rate) => { // spots along the curb lane at offset 5.6 on `side`
    for (let p = a + 13; p <= b - 13; p += 6.6) { if (ew && Math.abs(c0 - YS.z8) < 1 && side < 0) continue; if (!ew && Math.abs(p - YS.track) < 7) continue;
      const x = ew ? p : c0 + side * 5.6, z = ew ? c0 + side * 5.6 : p, yaw = ew ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : (side > 0 ? 0 : Math.PI);
      addSpot(x, z, yaw, zone, 'meter', rate); if (ew) mk.flat(p - 3.3 - 0.06, p - 3.3 + 0.06, c0 + side * 4.6, c0 + side * 6.8, 0.075, lc); else mk.flat(c0 + side * 4.6, c0 + side * 6.8, p - 3.3 - 0.06, p - 3.3 + 0.06, 0.045, lc);
      const mx = ew ? p - 3.3 : c0 + side * 8.0, mz = ew ? c0 + side * 8.0 : p - 3.3; addStatic('metal', place(cyl(0.035, 0.035, 1.1, 6), mx, 0.55, mz), C('#333')); addStatic('metal', place(box(0.18, 0.3, 0.14), mx, 1.2, mz), C('#3a3e44')); addStatic(nkey('#3dff7a'), place(box(0.1, 0.06, 0.15), mx, 1.28, mz), WHITE); } };
  for (const x of [500, 600, 700, 800]) for (const [a, b] of [[-270, -200], [-200, -100]]) for (const sd of [-1, 1]) curb(false, x, a, b, sd, 'ybor', 2);
  for (let x = 400; x < 900; x += 100) { curb(true, YS.z8, x, x + 100, 1, 'ybor', 2); curb(true, YS.z9, x, x + 100, 1, 'ybor', 2); curb(true, YS.z6, x, x + 100, -1, 'ybor', 2); }
  // HCC employee lot (permit only!) + Clearwater beach lot (flat fee) + Brandon (free)
  for (let x = 414.5 + 1.4; x < 487; x += 2.8) for (const [z, yaw] of [[-324, Math.PI], [-294, 0], [-312, Math.PI]]) { if (YB.parked && YB.parked.some(p => Math.abs(p[0] - x) < 1 && Math.abs(p[1] - z) < 1)) continue; addSpot(x, z, yaw, 'hcc', 'permit', 0); }
  for (let x = 1215.4; x < 1334; x += 2.8) for (const [z, yaw] of [[-131.5, Math.PI], [-60.5, 0]]) addSpot(x, z, yaw, 'brandon', 'free', 0);
  PARK.byZone = z => PARK.spots.filter(s => s.zone === z);
  // instanced low-poly parked cars (one per spot; scaled to 0 when the spot is empty)
  const body = mergeGeos([place(box(1.8, 0.7, 4.4), 0, 0.62, 0), place(box(1.6, 0.55, 2.3), 0, 1.24, -0.2), tint(place(box(1.62, 0.42, 2.0), 0, 1.25, -0.2), C('#222'))]);
  const m = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.4 }), PARK.spots.length); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); PARK.inst = m;
  const wh = new THREE.InstancedMesh(mergeGeos([-1, 1].flatMap(sx => [-1.35, 1.35].map(sz => place(cyl(0.34, 0.34, 0.24, 10), sx * 0.86, 0.34, sz, 0, 0, Math.PI / 2)))), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 }), PARK.spots.length); wh.frustumCulled = false; scene.add(wh); PARK.wheels = wh;
  const cols = ['#d8d8d8', '#1a1a1a', '#8a1a1a', '#2a4a7a', '#f2f2f2', '#5a5f68', '#c9a25a', '#1f5a3a'];
  PARK.spots.forEach((s, i) => { s.color = C(cols[i % cols.length]); m.setColorAt(i, s.color); });
  // glowing "free spot" markers (pooled)
  for (let i = 0; i < 6; i++) { const g = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 5.8), new THREE.MeshBasicMaterial({ color: 0x3dff7a, transparent: true, opacity: 0.35, depthWrite: false })); g.rotation.x = -Math.PI / 2; g.visible = false; scene.add(g); PARK.glow.push(g); }
}
function buildBeachLot(x0, x1, z0, z1) {
  gb('asphalt').flat(x0, x1, z0, z1, 0.025, WHITE, 12);
  for (let z = z0 + 3; z < z1 - 2; z += 2.8) for (const [a, b] of [[x0 + 2, x0 + 7.5], [x0 + 18, x0 + 29], [x1 - 7.5, x1 - 2]]) gb('marking').flat(a, b, z - 0.06, z + 0.06, 0.04, C('#f4f4f0'));
  for (let z = z0 + 4.4; z < z1 - 3; z += 2.8) for (const [x, yaw] of [[x0 + 4.75, Math.PI / 2], [x0 + 20.75, -Math.PI / 2], [x0 + 26.25, Math.PI / 2], [x1 - 4.75, -Math.PI / 2]]) addSpot(x, z, yaw, 'beach', 'lot', 0);
  for (let z = z0 + 10; z < z1; z += 30) addLamp('cobra', x0 + 23.5, z, 0);
  const px = x1 - 12, pz = z1 - 3; addStatic('metal', place(box(0.6, 1.6, 0.5), px, 0.8, pz), C('#1f4e9a')); addStatic(nkey('#3dff7a'), place(box(0.4, 0.25, 0.02), px, 1.25, pz + 0.26), WHITE); addBox(px - 0.3, px + 0.3, pz - 0.25, pz + 0.25, -1, 1.6, 3);
  paintSign('PIER 60 PUBLIC PARKING', '#ffffff', '#1f4e9a', px, 2.4, pz + 0.3, 3.4, 0.8, 0, { back: '#1f4e9a' });
  INTERACT.push({ x: px, y: 1, z: pz + 1.4, r: 2.2, kind: 'park', label: () => `Pay Beach Parking (${fmtMoney(lifeBeachRate())} flat)`, act: () => lifeAct('paybeach') });
  venue({ id: 'beachlot', name: 'Pier 60 Public Parking', addr: 'Clearwater Beach · flat rate', cat: 'landmark', icon: '🅿️', color: '#4da3ff', rect: { x0, x1, z0, z1 }, h: 1, door: { x: px, z: pz + 3, yaw: Math.PI }, blurb: 'Scarce on Saturdays — $30–$50 flat. Circling drains your Mood.' });
}
function buildLifeWorld() {
  buildCauseway(); buildCommunity(); buildBrandonStrip(); buildWeekendSpots(); hookYborGames(); buildDaleMabryClubs(); buildStadium(); buildParking(); buildHardRock(); const nb = buildBarGames(); if (typeof DEBUG_BARGAMES !== 'undefined') console.log('bar games placed', nb);
  SPOTS.spawn = { x: HOME.spawn.x, z: HOME.spawn.z, yaw: HOME.spawn.yaw }; SPOTS.sonata = { x: HOME.car.x, z: HOME.car.z, yaw: HOME.car.yaw };
}
