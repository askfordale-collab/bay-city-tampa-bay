
/* =========================== 1600 BLOCK — CENTRO YBOR =========================== */
function buildCentroYbor() {
  // Centro Cantina (2 floors, open-air upstairs overlooking La Séptima)
  const L = lot(611.5, 638, -233.5, -211.5, 's'), W = L.W, D = L.D, h = 9.6, f2 = 4.8, col = C('#e9a24e');
  facadeWall(L, f2, 'concrete', col, [{ u0: 2, u1: 9, type: 'glass', top: 3.6 }, { u0: 10, u1: 13, type: 'door', top: 3.6 }, { u0: 14, u1: 24.5, type: 'glass', top: 3.6 }], 0.45);
  for (const [a, b] of [[0, 1.2], [8.6, 10], [16.5, 17.9], [25.3, W]]) L.box('concrete', a, b, f2, h, 0, 0.45, col, 4, true);
  L.box('concrete', 0, W, 8.3, h, 0, 0.45, col, 4); for (const [a, b] of [[1.2, 8.6], [10, 16.5], [17.9, 25.3]]) rail(L, a, b, 0.08, 0.3, f2, 'iron');
  shell(L, { facade: false, h, key: 'concrete', col, inCol: C('#f3e1c4'), floorKey: 'wood', floorCol: C('#8a5a36'), trim: C('#2a8a8a') });
  for (const r of rectHoles([0.45, W - 0.45, 0.45, D - 0.45], [[24.3, 26.05, 8, 17]])) slab(L, r[0], r[1], r[2], r[3], f2, 'wood', C('#8a5a36'));
  stairs(L, 24.3, 26.05, 8, 17, f2, 0, 'w', 'wood', C('#6a4024')); rail(L, 24.25, 24.3, 8, 17, f2, 'iron'); rail(L, 24.3, 26.05, 17, 17.05, f2, 'iron');
  bar(L, { along: 'u', s0: 4, s1: 20, c: 19, side: -1, item: 'margarita', body: '#2a8a8a', top: '#e9c46a', label: 'Order a Frozen Margarita (virgin) ($9)' });
  bar(L, { along: 'u', s0: 6, s1: 18, c: 19, side: -1, y: f2, item: 'margarita', body: '#b8322a', top: '#e9c46a', label: 'Order a Frozen Margarita (virgin) ($9)' });
  for (const [u, w] of [[4, 8], [9, 8], [15, 8], [20, 8], [4, 13], [20, 12.5]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#3a2416', '#e9c46a'); }
  for (const [u, w] of [[4, 3], [9, 3], [14, 3], [20, 3], [6, 9], [13, 9]]) { const [x, z] = L.P(u, w); cafeTable(x, z, f2, 2, '#1a1a1a', '#2a8a8a'); umbrella(x, z, f2, ['#e63946', '#2a9d8f', '#f4a261'][(u | 0) % 3]); }
  { const p = (u, w) => { const [x, z] = L.P(u, w); return [x, f2 + 3.2, z]; }; stringLights([p(1, 1), p(25, 1)], 0.35); stringLights([p(1, 6), p(25, 6)], 0.35); }
  { const [x, z] = L.P(W / 2, -0.25); neonSign('CENTRO CANTINA', '#ff7a1a', x, 9.0, z, 11, 1.3, L.out, { sub: 'TACOS · MARGARITAS · LIVE MUSIC', subColor: '#2ee6d6', back: false }); }
  for (let u = 1; u < W - 1; u += 0.7) { const [x, z] = L.P(u, -0.6); addStatic('paint', place(box(0.5, 0.42, 0.01), x, f2 - 0.6 - Math.sin(u * 0.45) * 0.15, z, 0, L.out), C(['#e63946', '#ffd166', '#2a9d8f', '#f72585', '#4cc9f0'][(u * 1.43 | 0) % 5])); }
  room(L, { id: 'cantina', name: 'Centro Cantina', y0: -0.5, y1: f2 - 0.2, ceil: f2 - 0.35, music: 'salsa', light: ['#ffb347', '#2ee6d6'], lh: 3.2 });
  room(L, { id: 'cantina2', name: 'Centro Cantina — Upstairs', y0: f2 - 0.2, y1: h, ceil: h - 0.4, music: 'salsa', light: ['#ff7a1a', '#ffd166'], lh: 3.2 });
  venue({ id: 'cantina', name: 'Centro Cantina', addr: '1600 E 8th Ave · Centro Ybor', cat: 'bar', icon: '🌮', color: '#ff7a1a', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 11.5), blurb: 'Tex-Mex cantina in Centro Ybor — the upstairs overlooks La Séptima.' });
  // Brass Tap + Centro cinema
  storefront(662, 688.5, -233.5, -211.5, 's', { sign: ['THE BRASS TAP', '#ffb020'], h: 9.6, balcony: false });
  building(611.5, 638, -258.5, -236, 12, 'stucco', C('#f3e6cf'));
  neonSign('CENTRO YBOR CINEMA', '#ff3e9a', 638.12, 8.6, -247.2, 11, 2.6, Math.PI / 2, { sub: 'NOW SHOWING · BAY CITY NIGHTS', subColor: '#ffd166', back: false });
  for (let z = -253; z < -241; z += 0.5) batch('bulb', place(new THREE.SphereGeometry(0.06, 6, 4), 638.2, 7.2, z));
  // GameTime (corner of 17th St & 8th Ave): arcade, mini bowling, skee-ball, sports bar
  const GL = lot(662, 688.5, -258.5, -236, 'n'), GW = GL.W, GD = GL.D;
  shell(GL, { h: 9, key: 'concrete', col: C('#20222a'), inCol: C('#141620'), floorKey: 'concrete', floorCol: C('#1a1c2a'), ops: [{ u0: 2, u1: 10, type: 'glass', top: 3.6, frame: '#3dff7a' }, { u0: 11, u1: 14, type: 'door', top: 3.6 }, { u0: 15, u1: 24.5, type: 'glass', top: 3.6, frame: '#3dff7a' }], sideOps: { r: [{ w0: 8, w1: 11, top: 3.2 }] }, trim: C('#3dff7a') });
  { const [x, z] = GL.P(GW / 2, -0.25); neonSign('GAMETIME', '#3dff7a', x, 6.2, z, 12, 3, GL.out, { sub: 'ARCADE · SPORTS BAR · MINI BOWLING', subColor: '#ff3e9a' }); }
  { const [x, z] = GL.P(GW + 0.2, 15); neonSign('GAMETIME', '#ffd166', x, 6.2, z, 8, 2, GL.dir(1, 0), { back: false }); }
  let ai = 0; for (let u = 6; u <= 20; u += 2.2) { arcadeCab(GL, u, 9.6, 0, 0, ai++); arcadeCab(GL, u, 11.4, 0, Math.PI, ai++); }
  for (const u of [1.6, 3.8]) { GL.box('wood', u - 0.9, u + 0.9, 0, 0.12, 3.5, 20.5, C('#c8945a'), 2); GL.box('metal', u - 1.05, u - 0.9, 0, 0.3, 3.5, 20.5, C('#888')); GL.box('metal', u + 0.9, u + 1.05, 0, 0.3, 3.5, 20.5, C('#888')); GL.col(u - 1.05, u + 1.05, -1, 0.5, 5, 20.5, 1, 'lane');
    for (let k = 0; k < 6; k++) { const [x, z] = GL.P(u - 0.3 + (k % 3) * 0.3, 20 - Math.floor(k / 3) * 0.3); addStatic('paint', place(cyl(0.04, 0.06, 0.32, 8), x, 0.28, z), C('#f4f4f4')); }
    const [ix, iz] = GL.P(u, 4.4); INTERACT.push({ x: ix, y: 1, z: iz, r: 1.4, kind: 'bowling', label: 'Roll Mini Bowling ($3)', act: () => playBowling() }); }
  for (let k = 0; k < 3; k++) { const u = 7.5 + k * 2.2; GL.box('trim', u - 0.8, u + 0.8, 0, 0.9, 18.5, 21.6, C('#7a2bff'), 2, true, 1); GL.box(nkey('#ff3e9a'), u - 0.5, u + 0.5, 0.92, 0.96, 20.6, 21.4, WHITE); const [ix, iz] = GL.P(u, 17.6); INTERACT.push({ x: ix, y: 1, z: iz, r: 1.2, kind: 'arcade', label: 'Play Skee-Ball ($2)', act: () => playArcade('Skee-Ball') }); }
  bar(GL, { along: 'u', s0: 15, s1: 25.5, c: 19.6, side: -1, item: 'drink', body: '#141620', glow: '#3dff7a', back: false });
  for (let u = 15.5; u < 25; u += 3.2) { const [x, z] = GL.P(u, GD - 0.5); tv(x, 3.3, z, 2.6, 1.5, GL.dir(0, -1)); }
  room(GL, { id: 'gametime', name: 'GameTime', ceil: 8.6, music: 'chip', light: ['#3dff7a', '#ff3e9a'], lh: 4 });
  venue({ id: 'gametime', name: 'GameTime Tampa', addr: '1600 E 8th Ave · 17th St corner', cat: 'arcade', icon: '🕹️', color: '#3dff7a', rect: GL.rect(0, GW, 0, GD), h: 9, door: doorPt(GL, 12.5), blurb: '120+ arcade games, simulators, mini bowling and a sports bar.' });
  // the paseo: pavers, arches, fountain, palms, string lights
  gb('pavers').flat(638, 662, -258.5, -211.5, 0.03, WHITE, 6);
  for (const zc of [-212.25, -257.75]) { for (const xa of [638, 659.8]) { gb('brick').box(xa, xa + 2.2, 0, 7.4, zc - 0.75, zc + 0.75, RED_BRICK, 2); addBox(xa, xa + 2.2, zc - 0.75, zc + 0.75, -1, 7.4, 7, 'pillar'); }
    gb('metal').box(638, 662, 6.3, 7.2, zc - 0.3, zc + 0.3, C('#16381f')); paintSign('CENTRO YBOR', '#ffd166', '#16381f', 650, 6.75, zc, 9, 0.85, 0, { serif: true, two: true }); }
  const fx = 650, fz = -236; addStatic('concrete', place(cyl(3, 3.1, 0.6, 28), fx, 0.3, fz), C('#d8cdb8')); addCircle(fx, fz, 3.1, -1, 0.8, 3, 'fountain');
  YB.fountains.push([fx, 0.55, fz, 2.75], [fx, 1.75, fz, 0.9]); addStatic('concrete', place(cyl(0.35, 0.5, 1.5, 12), fx, 1.1, fz), C('#d8cdb8')); addStatic('concrete', place(cyl(1.0, 0.6, 0.3, 16), fx, 1.7, fz), C('#d8cdb8'));
  for (const [x, z] of [[641.5, -222], [658.5, -222], [641.5, -250], [658.5, -250]]) addPalm(x, z, 0.9);
  for (const [x, z, y] of [[641.2, -230, Math.PI / 2], [658.8, -230, -Math.PI / 2], [641.2, -242, Math.PI / 2], [658.8, -242, -Math.PI / 2]]) addSeat('bench', x, z, y);
  for (let z = -216; z > -256; z -= 6) stringLights([[638.4, 6, z], [661.6, 6, z - 3]], 0.5);
  for (const [x, z] of [[640.6, -217], [659.4, -217], [640.6, -254], [659.4, -254]]) addLamp('ybor', x, z, 0);
  venue({ id: 'centro', name: 'Centro Ybor', addr: '1600 E 7th Ave', cat: 'landmark', icon: '⛲', color: '#ffd166', rect: { x0: 611.5, x1: 688.5, z0: -258.5, z1: -211.5 }, h: 12, door: { x: 650, z: -206.5, yaw: Math.PI }, blurb: 'Open-air entertainment complex — paseo, fountain, cinema, GameTime & Centro Cantina.' });
}
/* =========================== 1600 BLOCK — SOUTH SIDE =========================== */
function buildTangra() {
  // 1611 E 7th Ave — E.H. Steinberg Building (1909); three levels + rooftop deck
  const L = lot(611.5, 627.5, -188.5, -150.5, 'n'), W = L.W, D = L.D, h = 9.6, f2 = 4.8;
  shell(L, { h, key: 'brick', col: C('#b8644a'), inCol: C('#24182a'), floorKey: 'concrete', floorCol: C('#18121c'), ops: [{ u0: 1, u1: 5.5, type: 'glass', top: 3.6, frame: '#ff3ec8', kick: '#120a14' }, { u0: 6.2, u1: 9.2, type: 'door', top: 3.6, frame: '#3ef0ff' }, { u0: 9.9, u1: 15, type: 'glass', top: 3.6, frame: '#ff3ec8', kick: '#120a14' }], roofDeck: true, roofHoles: [[0.45, 2.2, 26, 35]], trim: C('#f2dcb2') });
  windows(L, { rows: [5.6], hgt: 2.4, wid: 1.6, step: 3.2, lit: 0.85, sill: C('#f2dcb2') });
  { const [x, z] = L.P(W / 2, -0.25); neonSign('TANGRA', '#ff3ec8', x, 4.25, z, 7.5, 1.3, L.out, { sub: 'NIGHTCLUB · ROOFTOP', subColor: '#3ef0ff' }); }
  { const [x, z] = L.P(2.6, -1.1); neonSign('TANGRA', '#3ef0ff', x, 7, z, 1.1, 4.4, L.out + Math.PI / 2, { tall: true, two: true }); }
  // L1 — club floor
  const r1 = djRig(L, { u: 9, w: 34, ch: f2 - 0.4, name: 'TANGRA', color: '#ff3ec8', light: ['#ff3ec8', '#3ef0ff'], crowdSpan: 13, crowdW: 4.5 });
  djClub(L, 'tangra', r1, L.rect(0, W, 0, D), { y0: -0.5, y1: f2 - 0.3, ceil: f2 - 0.35, short: 'Tangra', nCrowd: 5 });
  bar(L, { along: 'w', s0: 4, s1: 16, c: 2.9, side: 1, item: 'drink', body: '#1a0f1e', glow: '#ff3ec8' });
  // L2 — eccentric lounge ("King's tables")
  for (const r of rectHoles([0.45, W - 0.45, 0.45, D - 0.45], [[13.8, 15.55, 6, 15]])) slab(L, r[0], r[1], r[2], r[3], f2, 'concrete', C('#2a1a30'));
  stairs(L, 13.8, 15.55, 6, 15, f2, 0, 'w', 'concrete', C('#3a2a40')); rail(L, 13.75, 13.8, 6, 15, f2, 'glass'); rail(L, 13.8, 15.55, 15, 15.05, f2, 'glass');
  bar(L, { along: 'u', s0: 4, s1: 12, c: 3.2, side: 1, y: f2, item: 'drink', body: '#2a0f3a', glow: '#3ef0ff' });
  couch(L, 18, 25, W - 1.2, f2, '-u', '#7a1f8a'); couch(L, 26, 33, W - 1.2, f2, '-u', '#1f6a8a'); couch(L, 4, 12, D - 1.4, f2, '-w', '#ff3ec8'); couch(L, 18, 25, 1.4, f2, '+u', '#3ef0ff');
  for (const [u, w] of [[5, 21], [11, 28]]) { const [x, z] = L.P(u, w); addStatic('metal', place(new THREE.SphereGeometry(0.55, 14, 10), x, f2 + 3.4, z), C('#e8e8f0')); }
  for (let u = 2; u < W - 1; u += 4) L.box(nkey(u % 8 < 4 ? '#ff3ec8' : '#3ef0ff'), u, u + 0.12, h - 0.42, h - 0.38, 1, D - 1, WHITE);
  room(L, { id: 'tangra2', name: 'Tangra — Level 2', y0: f2 - 0.3, y1: h - 0.3, ceil: h - 0.4, music: 'tileo', light: ['#ff3ec8', '#3ef0ff'], lh: 3.2 });
  // rooftop deck: bar, DJ, umbrellas, string lights
  stairs(L, 0.45, 2.2, 26, 35, h, f2, 'w', 'concrete', C('#3a2a40')); rail(L, 2.2, 2.25, 26, 35, h, 'glass'); rail(L, 0.45, 2.2, 35, 35.05, h, 'glass');
  const r2 = djRig(L, { u: 9, w: 34.5, y: h, ch: 4, name: 'TANGRA ROOFTOP', color: '#3ef0ff', light: ['#3ef0ff', '#ffd166'], crowdSpan: 9, crowdW: 4 });
  for (const s of [-1, 1]) for (const tw of [30.9, 25.5]) { const [x, z] = L.P(9 + s * 6, tw); addStatic('metal', place(cyl(0.06, 0.06, 3.3, 6), x, h + 1.65, z), C('#9a9a9a')); }
  djClub(L, 'tangraRoof', r2, L.rect(0, W, 0, D), { y0: h - 0.3, y1: 60, outdoor: true, short: 'the Tangra Rooftop', nCrowd: 4 });
  bar(L, { along: 'u', s0: 3, s1: 13, c: 5.5, side: 1, y: h, item: 'drink', body: '#1a0f1e', glow: '#3ef0ff', back: true });
  for (const [u, w] of [[4, 11], [12, 11], [8, 15]]) { const [x, z] = L.P(u, w); cafeTable(x, z, h, 2, '#1a1a1a', '#f2f2f2'); umbrella(x, z, h, mpick(['#ff3ec8', '#3ef0ff', '#ffd166'])); }
  { const p = (u, w) => { const [x, z] = L.P(u, w); return [x, h + 3.4, z]; }; stringLights([p(0.6, 1), p(15.4, 12), p(0.6, 22), p(15.4, 33)], 0.5); }
  venue({ id: 'tangra', name: 'Tangra Nightclub', addr: '1611 E 7th Ave', cat: 'club', icon: '🪩', color: '#ff3ec8', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 7.7), blurb: 'E.H. Steinberg Building — 3 levels with a rooftop deck & second DJ booth.' });
  // Tequila's (1613) next door
  const T = storefront(627.5, 637.5, -188.5, -164.5, 'n', { sign: ["TEQUILA'S", '#ff7a1a'], tint: '#ffc27a', h: 8.2, balcony: false, awning: false });
  for (let u = 0.6; u < T.W - 0.4; u += 0.6) { const [x, z] = T.P(u, -0.5); addStatic('paint', place(box(0.45, 0.4, 0.01), x, 4.2 - Math.sin(u * 0.6) * 0.12, z, 0, T.out), C(['#e63946', '#ffd166', '#2a9d8f', '#f72585'][(u * 1.7 | 0) % 4])); }
}
function buildPrana() {
  // 1619 E 7th Ave — five levels: Lounge, Mezzanine, Sanctuary (VVIP), Night Club, rooftop Sky Bar
  const L = lot(637.5, 660.5, -188.5, -152.5, 'n'), W = L.W, D = L.D, Y = [0, 4.6, 9.2, 13.8], h = 18.4;
  shell(L, { h, key: 'concrete', col: C('#3b3542'), inCol: C('#1e1a24'), floorKey: 'concrete', floorCol: C('#141118'), ops: [{ u0: 1.5, u1: 8, type: 'glass', top: 3.6, frame: '#b04dff', kick: '#0e0b12' }, { u0: 9.5, u1: 13.5, type: 'door', top: 3.8, frame: '#c9a25a' }, { u0: 15, u1: 21.5, type: 'glass', top: 3.6, frame: '#b04dff', kick: '#0e0b12' }], roofDeck: true, trim: C('#c9a25a'), parapet: 1.2 });
  windows(L, { u0: 1.5, u1: W - 1.5, rows: [5.6, 10.2, 14.8], hgt: 2.4, wid: 2.2, step: 4, lit: 0.9, sill: C('#c9a25a') });
  for (const u of [0.55, W - 0.75]) L.box(nkey('#b04dff'), u, u + 0.2, 0.4, h + 1, -0.12, -0.02, WHITE);
  { const [x, z] = L.P(W / 2, -0.25); neonSign('CLUB PRANA', '#b04dff', x, 4.3, z, 10, 1.3, L.out, { sub: 'LOUNGE · SANCTUARY · NIGHT CLUB · SKY BAR', subColor: '#ffd166' }); }
  { const [x, z] = L.P(W - 2.5, -1.2); neonSign('PRANA', '#ffd166', x, 10.5, z, 1.4, 6, L.out + Math.PI / 2, { tall: true, two: true }); }
  for (let k = 1; k < 4; k++) { const holes = k === 1 ? [[20.8, 22.55, 6, 15]] : []; for (const r of rectHoles([0.45, W - 0.45, 0.45, D - 0.45], holes)) slab(L, r[0], r[1], r[2], r[3], Y[k], 'concrete', C(['#141118', '#1e1424', '#2a0a10', '#100c16'][k])); }
  stairs(L, 20.8, 22.55, 6, 15, Y[1], 0, 'w', 'concrete', C('#2a2430')); rail(L, 20.75, 20.8, 6, 15, Y[1], 'glass'); rail(L, 20.8, 22.55, 15, 15.05, Y[1], 'glass');
  // elevator core (all floors + roof head-house) with call buttons on every level
  L.box('concrete', 19.6, W - 0.45, 0, h + 3, 31.5, D - 0.45, C('#2a2430'), 4, true);
  const names = ['The Lounge', 'The Mezzanine', 'The Sanctuary', 'The Night Club', 'Sky Bar (Rooftop)'], lv = [...Y, h];
  lv.forEach((y, i) => { L.box('metal', 20.1, 22.1, y, y + 2.4, 31.42, 31.5, GOLDC); L.box(nkey('#ffd166'), 20.9, 21.3, y + 2.55, y + 2.75, 31.4, 31.5, WHITE);
    if (i < lv.length - 1) { const [x, z] = L.P(20.4, 30.5); INTERACT.push({ x, y: y + 1, z, r: 1.0, kind: 'elevator', label: `Elevator ▲ ${names[i + 1]}`, act: () => elevatorTo(L, lv[i + 1], 21.1, 30, names[i + 1]) }); }
    if (i > 0) { const [x, z] = L.P(21.9, 30.5); INTERACT.push({ x, y: y + 1, z, r: 1.0, kind: 'elevator', label: `Elevator ▼ ${names[i - 1]}`, act: () => elevatorTo(L, lv[i - 1], 21.1, 30, names[i - 1]) }); } });
  // L1 Lounge
  bar(L, { along: 'w', s0: 4, s1: 18, c: 2.9, side: 1, item: 'drink', body: '#1a1020', glow: '#b04dff' });
  couch(L, 8, 13, 22, 0, '-w', '#4a1a6a'); couch(L, 8, 13, 26, 0, '+w', '#4a1a6a'); { const [x, z] = L.P(11, 14); chandelier(x, 3.5, z, 0.8); }
  room(L, { id: 'prana1', name: 'Club Prana — The Lounge', y0: -0.5, y1: Y[1] - 0.3, ceil: Y[1] - 0.35, music: 'lounge', light: ['#b04dff', '#ffd166'] });
  // L2 Mezzanine
  bar(L, { along: 'u', s0: 4, s1: 16, c: 3.2, side: 1, y: Y[1], item: 'drink', body: '#1a1020', glow: '#3ef0ff' });
  couch(L, 18, 28, 1.4, Y[1], '+u', '#1f3a6a'); couch(L, 4, 14, D - 1.4, Y[1], '-w', '#1f3a6a');
  room(L, { id: 'prana2', name: 'Club Prana — The Mezzanine', y0: Y[1] - 0.3, y1: Y[2] - 0.3, ceil: Y[2] - 0.35, music: 'hiphop', light: ['#3ef0ff', '#b04dff'] });
  // L3 Sanctuary (VVIP)
  couch(L, 5, 15, D - 1.4, Y[2], '-w', '#7a0a14'); couch(L, 6, 20, W - 1.4, Y[2], '-u', '#7a0a14');
  for (const [u, w] of [[8, 12], [8, 22], [15, 17]]) { const [x, z] = L.P(u, w); chandelier(x, Y[2] + 3.4, z, 0.7); addStatic('metal', place(cyl(0.6, 0.6, 0.5, 16), x, Y[2] + 0.25, z), GOLDC); addCircle(x, z, 0.62, Y[2] - 0.1, Y[2] + 0.6, 1, 'table'); }
  { const [x, z] = L.P(15, 17); INTERACT.push({ x, y: Y[2] + 1, z, r: 2.2, kind: 'vip', label: 'Order VVIP Bottle Service ($300)', act: () => bottleService() }); }
  bar(L, { along: 'w', s0: 4, s1: 12, c: 2.9, side: 1, y: Y[2], item: 'drink', body: '#2a0a10', top: '#d4a017', glow: '#ffd166' });
  room(L, { id: 'prana3', name: 'Club Prana — The Sanctuary (VVIP)', y0: Y[2] - 0.3, y1: Y[3] - 0.3, ceil: Y[3] - 0.35, music: 'hiphop', light: ['#ffd166', '#ff2a3a'] });
  // L4 Night Club
  const rig = djRig(L, { u: 11, w: 27, y: Y[3], ch: 4.2, name: 'PRANA', color: '#b04dff', light: ['#b04dff', '#ffd166'], crowdSpan: 14, crowdW: 6 });
  djClub(L, 'prana', rig, L.rect(0, W, 0, D), { y0: Y[3] - 0.3, y1: h - 0.3, ceil: h - 0.35, short: 'Club Prana', nCrowd: 6 });
  bar(L, { along: 'w', s0: 4, s1: 20, c: 2.9, side: 1, y: Y[3], item: 'drink', body: '#140c1a', glow: '#b04dff' });
  // Sky Bar — two bars, palms, umbrellas, view
  bar(L, { along: 'u', s0: 3, s1: 12, c: 4.5, side: 1, y: h, item: 'drink', body: '#1a1020', top: '#f2f2f2', glow: '#ffd166' });
  bar(L, { along: 'w', s0: 14, s1: 27, c: W - 2.9, side: -1, y: h, item: 'drink', body: '#1a1020', top: '#f2f2f2', glow: '#b04dff' });
  couch(L, 16, 24, 1.4, h, '+u', '#f2f2f2'); couch(L, 3, 9, 28, h, '-w', '#f2f2f2');
  for (const [u, w] of [[1.2, 1.2], [W - 1.6, 1.2], [1.2, 30], [12, 30]]) { const [x, z] = L.P(u, w); planter(x, z, h, 1.2); }
  for (const [u, w] of [[8, 11], [14, 11], [9, 17]]) { const [x, z] = L.P(u, w); cafeTable(x, z, h, 3, '#f2f2f2', '#1a1a1a'); umbrella(x, z, h, '#f2f2f2'); }
  { const p = (u, w) => { const [x, z] = L.P(u, w); return [x, h + 3.2, z]; }; stringLights([p(0.6, 0.6), p(W - 0.6, 10), p(0.6, 20), p(W - 0.6, 30)], 0.5); }
  room(L, { id: 'pranaSky', name: 'Club Prana — Sky Bar', y0: h - 0.3, y1: 80, outdoor: true, music: 'rnb', light: ['#ffd166', '#b04dff'], lh: 3 });
  venue({ id: 'prana', name: 'Club Prana', addr: '1619 E 7th Ave', cat: 'club', icon: '🌌', color: '#b04dff', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 11.5), blurb: 'Five floors: Lounge, Mezzanine, Sanctuary VVIP, Night Club & rooftop Sky Bar.' });
}
function buildSouthernBelle() {
  // 1625 E 7th Ave — upscale Southern billiards: pool tables, 2 bars, 16 TVs + a massive LED wall, live music
  const L = lot(660.5, 688.5, -188.5, -148.5, 'n'), W = L.W, D = L.D, h = 7.5;
  shell(L, { h, key: 'brick', col: C('#f1ede4'), inCol: C('#5a3a2a'), floorKey: 'wood', floorCol: C('#6a4428'), ops: [{ u0: 2, u1: 10.5, type: 'glass', top: 3.4, frame: '#141414' }, { u0: 12, u1: 16, type: 'door', top: 3.6, frame: '#141414' }, { u0: 17.5, u1: 26, type: 'glass', top: 3.4, frame: '#141414' }], trim: C('#1a1a1a') });
  awning(L, 1, 27, 3.65, 1.6, '#141414'); for (const u of [11.4, 16.6]) { const [x, z] = L.P(u, -0.35); lantern(x, 2.8, z); }
  { const [x, z] = L.P(W / 2, -0.25); paintSign('SOUTHERN BELLE', '#d9b45a', '#141414', x, 5.6, z, 13, 1.7, L.out, { serif: true, weight: 700, sub: 'BILLIARDS · BAR · LIVE MUSIC', subColor: '#ffffff', back: '#141414' }); }
  { const [x, z] = L.P(6, 0.15); neonSign('BILLIARDS', '#ff6ad5', x, 2.4, z, 3, 0.75, L.out, { back: false }); }
  bar(L, { along: 'w', s0: 3, s1: 13, c: 2.9, side: 1, item: 'drink', body: '#2a1a10', top: '#d9b45a' });
  bar(L, { along: 'u', s0: 18, s1: 26, c: 36.5, side: -1, item: 'drink', body: '#2a1a10', top: '#d9b45a' });
  for (const u of [10, 19]) for (const w of [15, 21, 27, 33]) poolTable(L, u, w, 0, false, u === 10 ? '#1f4e9a' : '#7a1a2a');
  { const [x, z] = L.P(11, D - 0.5); tv(x, 4.1, z, 9.5, 3.6, L.dir(0, -1)); }
  for (let w = 8; w < 36; w += 4) for (const s of [0, 1]) { const [x, z] = L.P(s ? W - 0.5 : 0.5, w); tv(x, 3.6, z, 1.6, 0.95, L.dir(s ? -1 : 1, 0)); }
  L.box('wood', 0.45, 6.5, 0, 0.45, 31, D - 0.45, C('#3a2414'), 2); floorRect(L, 0.45, 6.5, 31, D - 0.45, 0.45, 'wood');
  for (const u of [2, 5]) L.box('trim', u - 0.4, u + 0.4, 0.45, 1.4, 37.5, 38.4, C('#141414'), 2, true, 1);
  { const [x, z] = L.P(3.5, 35); addStatic('metal', place(cyl(0.015, 0.015, 1.5, 4), x, 1.2, z), C('#aaa')); addStatic('metal', place(new THREE.SphereGeometry(0.05, 6, 4), x, 1.95, z), C('#333')); }
  room(L, { id: 'belle', name: 'Southern Belle Billiards', ceil: h - 0.4, music: 'rock', light: ['#ffd9a8', '#ff6ad5'], lh: 3.4 });
  venue({ id: 'belle', name: 'Southern Belle Billiards', addr: '1625 E 7th Ave', cat: 'bar', icon: '🎱', color: '#d9b45a', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 14), blurb: 'Upscale Southern billiards — 8 tables, two bars, 16 TVs + a massive LED wall.' });
}
/* =========================== 1700 BLOCK =========================== */
function buildBadMonkey() {
  // 1717 E 7th Ave — military theme: six 105mm howitzer shells out front, "aircraft-carrier bridge" VIP, back patio
  const L = lot(716, 748, -188.5, -144.5, 'n'), W = L.W, D = L.D, h = 9.4, fb = 4.7;
  shell(L, { h, key: 'brick', col: C('#5b6142'), inCol: C('#3f4430'), floorKey: 'concrete', floorCol: C('#2a2c24'), ops: [{ u0: 2, u1: 10, type: 'glass', top: 3.4, frame: '#2a2c1c' }, { u0: 13, u1: 17, type: 'door', top: 3.6, frame: '#2a2c1c' }, { u0: 20, u1: 30, type: 'glass', top: 3.4, frame: '#2a2c1c' }], roofRects: [[-0.15, W + 0.15, -0.15, 34.2]], parapet: 1, trim: C('#3a3d2a') });
  L.box('brick', 0.45, 12, 0, h - 0.4, 33.8, 34.2, C('#3f4430'), 2, true); L.box('brick', 20, W - 0.45, 0, h - 0.4, 33.8, 34.2, C('#3f4430'), 2, true); L.box('brick', 12, 20, 3.2, h - 0.4, 33.8, 34.2, C('#3f4430'), 2);
  { const [x, z] = L.P(W / 2, -0.25); neonSign('BAD MONKEY', '#ff3b3b', x, 5.4, z, 11, 2.2, L.out, { sub: 'BAR · CLUB · YBOR CITY', subColor: '#7cff6b' }); }
  { const [x, z] = L.P(15, -0.2); paintSign('OFFICERS CLUB', '#f2e6c4', '#4b5233', x, 3.95, z, 4.6, 0.55, L.out, { stencil: true, weight: 700 }); }
  for (const u of [3.5, 6.5, 9.5, 21.5, 24.5, 27.5]) { const [x, z] = L.P(u, -1.3); howitzerShell(x, z); }
  for (const [a, b] of [[10.4, 12.6], [17.4, 19.6]]) for (let k = 0; k < 4; k++) L.box('paint', a + (k % 2) * 0.2, b - (k % 2) * 0.2, k * 0.25, k * 0.25 + 0.25, -0.9, -0.1, C('#b8a47a'), 2, k === 0, 3, 'sandbag');
  for (let i = 0; i < 26; i++) { const u = 10.5 + rand() * 9, w = -2.6 + rand() * 2.4; L.box('paint', u, u + 0.6 + rand() * 0.6, 3.75, 3.82, w, w + 0.5 + rand() * 0.5, C(pick(['#3f4a2a', '#5a5a32', '#2a3320', '#6b5a3a']))); }
  for (const s of [10.5, 19.5]) L.box('metal', s - 0.05, s + 0.05, 0, 3.8, -2.6, -2.5, C('#3a3a2a'));
  // L1: bar, DJ, crowd, military decor
  bar(L, { along: 'w', s0: 5, s1: 20, c: W - 2.9, side: -1, item: 'drink', body: '#2a2c1c', glow: '#7cff6b' });
  const rig = djRig(L, { u: 16, w: 22.5, ch: h - 0.9, name: 'BAD MONKEY', color: '#ff3b3b', light: ['#ff3b3b', '#7cff6b'], crowdSpan: 12, crowdW: 6, music: 'hiphop' });
  djClub(L, 'badmonkey', rig, L.rect(0, W, 0, 34), { y0: -0.5, y1: fb - 0.1, ceil: h - 0.5, short: 'Bad Monkey', nCrowd: 6 });
  for (const [u, w] of [[3, 4], [3.6, 4.9], [2.8, 5.7], [W - 7, 31], [W - 6.4, 31.8]]) L.box('paint', u, u + 0.9, 0, 0.55 + (w % 1) * 0.3, w, w + 0.6, C('#4b5233'), 2, true, 1, 'crate');
  for (let i = 0; i < 18; i++) { const u = 3 + rand() * (W - 6), w = 3 + rand() * 20; L.box('paint', u, u + 1 + rand(), h - 1.2, h - 1.15, w, w + 1 + rand(), C(pick(['#3f4a2a', '#5a5a32', '#2a3320']))); }
  for (let w = 6; w < 20; w += 1.6) { const [x, z] = L.P(0.6, w); addStatic('paint', place(new THREE.SphereGeometry(0.22, 10, 6, 0, TAU, 0, Math.PI / 2), x, 2.6, z), C('#4b5233')); }
  // the "carrier bridge" VIP mezzanine
  slab(L, 0.45, W - 0.45, 26, 33.8, fb, 'concrete', C('#6b737a')); rail(L, 2.2, W - 0.45, 25.9, 26, fb, 'steel'); stairs(L, 0.45, 2.2, 17, 26, 0, fb, 'w', 'concrete', C('#5a6168'));
  L.box('metal', 2.2, W - 0.45, fb - 1.1, fb - 0.32, 25.85, 26, C('#5a6168')); { const [x, z] = L.P(W / 2, 25.8); paintSign('CV-13', '#ffffff', '#5a6168', x, fb - 0.7, z, 3.2, 0.7, L.dir(0, -1), { stencil: true }); }
  couch(L, 4, 12, 33.2, fb, '-w', '#2a3a4a'); couch(L, 14, 22, 33.2, fb, '-w', '#2a3a4a'); bar(L, { along: 'u', s0: 23, s1: 30, c: 29.6, side: -1, y: fb, item: 'drink', body: '#3a4248', back: false });
  room(L, { id: 'monkeyBridge', name: 'Bad Monkey — Carrier Bridge VIP', u0: 0, u1: W, w0: 26, w1: 34, y0: fb - 0.1, y1: h, ceil: h - 0.4, music: 'hiphop', light: ['#7cff6b', '#ff3b3b'] });
  // back patio (open air)
  L.flat('concrete', 0.45, W - 0.45, 34.2, D - 0.45, 0.05, C('#9a9a8a'), 4);
  bar(L, { along: 'u', s0: 6, s1: 18, c: 40.5, side: -1, item: 'drink', body: '#4b5233', back: true });
  for (const [u, w] of [[22, 37], [27, 37], [22, 41], [27, 41]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 4, '#4b5233', '#6b5a3a'); umbrella(x, z, 0, '#4b5233'); }
  { const p = (u, w) => { const [x, z] = L.P(u, w); return [x, 4.2, z]; }; stringLights([p(1, 35), p(31, 43), p(1, 43), p(31, 35)], 0.5); }
  room(L, { id: 'monkeyPatio', name: 'Bad Monkey — Back Patio', u0: 0, u1: W, w0: 34.2, w1: D, outdoor: true, music: 'hiphop', light: ['#ffd9a8', '#7cff6b'] });
  venue({ id: 'badmonkey', name: 'Bad Monkey Ybor', addr: '1717 E 7th Ave', cat: 'club', icon: '🐒', color: '#7cff6b', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 15, 4), blurb: 'Military-themed club — six 105mm howitzer shells out front, carrier-bridge VIP, patio.' });
}
function buildCoyoteUgly() {
  // 1722 E 7th Ave — saloon: two bars, pool tables, the famous bar-top dancing
  const L = lot(714, 748, -249.5, -211.5, 's'), W = L.W, D = L.D, h = 8.5;
  shell(L, { h, key: 'wood', col: C('#7a5232'), inCol: C('#5a3a22'), floorKey: 'wood', floorCol: C('#7a5432'), ops: [{ u0: 3, u1: 12, type: 'glass', top: 3.3, frame: '#3a2412' }, { u0: 14, u1: 18, type: 'door', top: 3.6, frame: '#3a2412' }, { u0: 20, u1: 31, type: 'glass', top: 3.3, frame: '#3a2412' }], trim: C('#3a2412') });
  for (const [a, b] of [[0, 1], [12.8, 13.4], [18.6, 19.2], [33, 34]]) L.box('brick', a, b, 0, h + 1.1, -0.2, 0.05, DARK_BRICK, 2);
  L.box('wood', 14.05, 14.15, 0.8, 2.1, 0.45, 1.9, C('#5a3a22')); L.box('wood', 17.85, 17.95, 0.8, 2.1, 0.45, 1.9, C('#5a3a22'));
  { const [x, z] = L.P(W / 2, -0.25); neonSign('COYOTE UGLY', '#ff7a1a', x, 5.9, z, 11, 2.6, L.out, { sub: 'SALOON · YBOR CITY', subColor: '#ffd166' }); }
  { const [x, z] = L.P(16, -0.25); paintSign('SALOON', '#ffd166', '#2a1a10', x, 3.95, z, 4, 0.55, L.out, { serif: true }); }
  bar(L, { along: 'u', s0: 4, s1: 30, c: 33, side: -1, item: 'drink', body: '#3a2412', top: '#8a6a3a', label: 'Order a Drink from the Coyotes ($8)' });
  bar(L, { along: 'w', s0: 6, s1: 20, c: 2.9, side: 1, item: 'drink', body: '#3a2412', top: '#8a6a3a' });
  const front = L.P(W / 2, 6), pseudo = { standX: front[0], standZ: front[1] };
  for (const u of [12, 22]) { const [x, z] = L.P(u, 33); addSeat('dance', x, z, L.dir(0, -1), 1.15, { yb: false, label: 'Dance on the Bar Top 🔥' }); }
  for (const u of [8, 17, 26]) { const [x, z] = L.P(u, 33); YB.npcs.push({ t: 'dancer', x, z, y: 1.15, b: { type: 'dance', club: pseudo, yaw: L.dir(0, -1) } }); }
  poolTable(L, 8, 15, 0, true); poolTable(L, 26, 15, 0, true);
  { const flag = cellDraw((x, w, hh) => { for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#f4f4f4' : '#b22234'; x.fillRect(0, i * hh / 13, w, hh / 13 + 1); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, w * 0.4, hh * 7 / 13); x.fillStyle = '#fff'; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) x.fillRect(8 + c * w * 0.065, 6 + r * hh * 0.1, 4, 4); });
    const [x, z] = L.P(W / 2, D - 0.5); signQuad(flag, 'paint', x, 4.6, z, 6, 1.5, L.dir(0, -1)); }
  for (let i = 0; i < 24; i++) { const [x, z] = L.P(0.5, 6 + (i % 8) * 2.3); addStatic('paint', place(box(0.02, 0.15, 0.3), x, 2.6 + Math.floor(i / 8) * 0.3, z, 0, L.out), C(pick(['#f2f2f2', '#ffd166', '#4da3ff', '#ff6b6b']))); }
  L.box(nkey('#ffb020'), W - 1.4, W - 0.6, 0, 1.6, 8, 9.2, WHITE); L.col(W - 1.5, W - 0.5, -1, 1.7, 8, 9.2, 3, 'jukebox');
  const r = room(L, { id: 'coyote', name: 'Coyote Ugly Saloon', ceil: h - 0.4, music: 'rock', light: ['#ff7a1a', '#ffd166'], lh: 3.8 });
  const bc = L.P(W / 2, 33); r.standX = bc[0]; r.standZ = bc[1]; r.crowd = { ...L.rect(9, 25, 22, 29), y: 0 }; r.nCrowd = 4;
  venue({ id: 'coyote', name: 'Coyote Ugly Saloon', addr: '1722 E 7th Ave', cat: 'bar', icon: '🤠', color: '#ff7a1a', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 16), blurb: 'Rowdy saloon — two bars, pool tables, and yes, you can dance on the bar.' });
}
function buildClubTileo() {
  // fictional — DJ TILEO's own club on La Séptima (Hood Stardom Entertainment)
  const L = lot(750, 788.5, -247.5, -211.5, 's'), W = L.W, D = L.D, h = 9;
  shell(L, { h, key: 'trim', col: C('#0f0f14'), inCol: C('#121216'), floorKey: 'concrete', floorCol: C('#0d0d12'), ops: [{ u0: 3, u1: 14, type: 'glass', top: 3.4, frame: '#d4a017', kick: '#0a0a0a' }, { u0: 17.25, u1: 21.25, type: 'door', top: 3.8, frame: '#d4a017' }, { u0: 24.5, u1: 35.5, type: 'glass', top: 3.4, frame: '#d4a017', kick: '#0a0a0a' }], trim: GOLDC, parapet: 1 });
  for (let u = 1.2; u < W - 1; u += 2.4) if (u < 16.5 || u > 22) L.box('gold', u - 0.08, u + 0.08, 3.9, h + 0.9, -0.3, 0, WHITE);
  { const [x, z] = L.P(W / 2, -0.32); neonSign('CLUB TILEO', '#ffc531', x, 5.9, z, 12, 3, L.out, { sub: 'DJ TILEO RESIDENCY · HOOD STARDOM ENT.', subColor: '#ffffff' }); }
  { const [x, z] = L.P(16.3, -1.3); neonSign('TILEO', '#ffc531', x, 6.4, z, 1.3, 5.2, L.out + Math.PI / 2, { tall: true, two: true }); }
  L.flat('paint', 16.6, 21.9, -4.4, 0, 0.05, C('#8a0f14'), 2);
  for (const u of [16.2, 22.3]) { const pts = [-1, -2.5, -4].map(w => { const [x, z] = L.P(u, w); addStatic('metal', place(cyl(0.05, 0.08, 1.0, 8), x, 0.5, z), GOLDC); addStatic('metal', place(new THREE.SphereGeometry(0.07, 8, 6), x, 1.03, z), GOLDC); addCircle(x, z, 0.12, -1, 1.1, 1); return [x, 0.92, z]; });
    for (let i = 0; i < 2; i++) { const a = pts[i], b = pts[i + 1], m = [(a[0] + b[0]) / 2, 0.72, (a[2] + b[2]) / 2]; segment('paint', a, m, 0.03, C('#8a0f14')); segment('paint', m, b, 0.03, C('#8a0f14')); } }
  const rig = djRig(L, { u: W / 2, w: 31, ch: h - 0.6, name: 'CLUB TILEO', color: '#ffc531', light: ['#ffb020', '#9b3dff'], crowdSpan: 17, crowdW: 7 });
  djClub(L, 'tileo', rig, L.rect(0, W, 0, D), { ceil: h - 0.4, short: 'Club TILEO', nCrowd: 8 });
  bar(L, { along: 'w', s0: 4, s1: 22, c: 2.9, side: 1, item: 'drink', body: '#0c0c10', top: '#d4a017', glow: '#ffc531' });
  L.box('trim', W - 6.5, W - 0.45, 0, 0.5, 6, 26, C('#16161c'), 2); floorRect(L, W - 6.5, W - 0.45, 6, 26, 0.5, 'wood');
  rail(L, W - 6.55, W - 6.5, 6, 14.5, 0.5, 'gold'); rail(L, W - 6.55, W - 6.5, 17.5, 26, 0.5, 'gold');
  couch(L, 7, 13, W - 1.4, 0.5, '-u', '#5a0a14'); couch(L, 18.5, 25, W - 1.4, 0.5, '-u', '#5a0a14');
  for (const [u, w] of [[12, 14], [26, 22], [19, 10]]) { const [x, z] = L.P(u, w); addStatic('gold', place(new THREE.SphereGeometry(0.5, 14, 10), x, h - 1.3, z), WHITE); }
  venue({ id: 'tileo', name: 'Club TILEO', addr: '1700 block · E 7th Ave', cat: 'club', icon: '🎛️', color: '#ffc531', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 19.25, 5), blurb: 'DJ TILEO’s own residency club (fictional) — red carpet, gold VIP deck.' });
}
/* =========================== 1800 BLOCK =========================== */
function buildGaspars() {
  // 1805 E 7th Ave — pirate bar honoring José Gaspar: 3 bars, Galley Patio, Sand Bar
  const L = lot(811.5, 846, -188.5, -148.5, 'n'), W = L.W, D = L.D, h = 8;
  shell(L, { h, key: 'brick', col: C('#6a4a36'), inCol: C('#4a3426'), floorKey: 'wood', floorCol: C('#5a3a22'), ops: [{ u0: 2, u1: 9, type: 'glass', top: 3.3, frame: '#2a1a10' }, { u0: 11.5, u1: 15.5, type: 'door', top: 3.7, frame: '#2a1a10' }, { u0: 18, u1: 25, type: 'glass', top: 3.3, frame: '#2a1a10' }, { u0: 27, u1: 30, type: 'door', top: 3.4, frame: '#2a1a10' }],
    backOps: [{ u0: 8, u1: 12, top: 3 }], sideOps: { l: [{ w0: 6, w1: 9, top: 3 }] }, trim: C('#c9a25a') });
  L.box('wood', 0, W, 4.0, h + 1.1, -0.2, 0, C('#4a3322'), 2); for (const u of [0.2, 10.4, 16.6, 26.2, W - 0.8]) L.box('wood', u, u + 0.6, 0, 4, -0.24, 0, C('#3a2618'), 2);
  // ship's bow over the main door, bowsprit, figurehead
  for (let j = 0; j < 7; j++) { const hw = 2.3 * (1 - j / 7.5); L.box('wood', 13.5 - hw, 13.5 + hw, 3.8, 5.7, -(j + 1) * 0.42, -j * 0.42, C(j % 2 ? '#3a2416' : '#4a3020'), 2); }
  L.box('metal', 11.2, 15.8, 5.7, 5.8, -2.9, 0, C('#c9a25a'));
  { const [ax, az] = L.P(13.5, -2.9), [bx, bz] = L.P(13.5, -5.6); segment('wood', [ax, 5.3, az], [bx, 6.8, bz], 0.09, C('#3a2416')); const [fx, fz] = L.P(13.5, -3.1); addStatic('paint', place(new THREE.SphereGeometry(0.28, 10, 8), fx, 4.9, fz), C('#c9a25a')); addStatic('paint', place(new THREE.ConeGeometry(0.3, 0.9, 10), fx, 4.3, fz, Math.PI), C('#7a1414')); }
  { const [x, z] = L.P(13.5, -2.95); paintSign('GASPAR', '#e8c27a', '#3a2416', x, 4.6, z, 1.6, 0.45, L.out, {}); }
  const sk = skullFlag(); for (const u of [3, W - 3]) { const [ax, az] = L.P(u, 0), [bx, bz] = L.P(u, -2.2); segment('metal', [ax, 6.2, az], [bx, 8.2, bz], 0.05, C('#222')); const [fx, fz] = L.P(u + 0.9, -1.7); signQuad(sk, 'paint', fx, 7.4, fz, 1.8, 1.2, L.out + Math.PI / 2, true); }
  { const [x, z] = L.P(W / 2 + 6, -0.25); paintSign("GASPAR'S GROTTO", '#e8c27a', '#5a1414', x, 6.6, z, 11, 1.9, L.out, { serif: true, border: '#e8c27a', sub: 'PIRATE BAR · 3 BARS · GALLEY PATIO · SAND BAR', subColor: '#ffffff' }); }
  for (const u of [10.8, 16.2]) { const [x, z] = L.P(u, -0.4); lantern(x, 3.2, z); }
  { const [x, z] = L.P(5, -1.6); cannon(x, z, L.out); } { const [x, z] = L.P(22, -1.6); cannon(x, z, L.out); }
  for (const [u, w] of [[9.6, -0.8], [17, -0.8], [26, -0.8]]) { const [x, z] = L.P(u, w); barrel(x, z); }
  // interior: two bars inside, stage, pirate decor
  bar(L, { along: 'w', s0: 5, s1: 24, c: W - 2.9, side: -1, item: 'wings', body: '#3a2416', top: '#8a6a3a', label: 'Order Wings & a Drink ($11)' });
  bar(L, { along: 'u', s0: 14, s1: 26, c: 35.5, side: -1, item: 'drink', body: '#3a2416', top: '#8a6a3a' });
  L.box('wood', 0.45, 7, 0, 0.45, 17, 26, C('#3a2416'), 2); floorRect(L, 0.45, 7, 17, 26, 0.45, 'wood');
  for (const u of [2, 5.5]) L.box('trim', u - 0.4, u + 0.4, 0.45, 1.4, 24.5, 25.4, C('#141414'), 2, true, 1);
  { const [x, z] = L.P(0.52, 13); const g = new THREE.TorusGeometry(0.75, 0.06, 6, 20); g.rotateY(Math.PI / 2); g.rotateY(L.out); g.translate(x, 2.6, z); addStatic('wood', g, C('#6a4426')); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, s = box(0.04, 1.9, 0.04); s.rotateX(a); s.rotateY(L.out); s.translate(x, 2.6, z); addStatic('wood', s, C('#6a4426')); } }
  { const [x, z] = L.P(4, 30); addStatic('wood', place(box(1.2, 0.6, 0.7), x, 0.3, z, 0, L.out), C('#6a4426')); for (let k = 0; k < 9; k++) addStatic('gold', place(new THREE.SphereGeometry(0.1, 8, 6), x + (k % 3 - 1) * 0.25, 0.65, z + (Math.floor(k / 3) - 1) * 0.15), WHITE); addCircle(x, z, 0.7, -1, 0.7, 1); INTERACT.push({ x, y: 0.6, z, r: 1.6, kind: 'treasure', label: "Open Gaspar's Treasure Chest", act: () => treasureChest() }); }
  for (let i = 0; i < 14; i++) { const u = 3 + rand() * (W - 6), w = 4 + rand() * 30; L.box('trim', u, u + 1.6, h - 1.1, h - 1.07, w, w + 1.6, C('#2a2018')); }
  for (const [u, w] of [[10, 8], [16, 8], [22, 8], [10, 14], [16, 14], [12, 28], [18, 28]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#3a2416', '#6a4426'); }
  { const fl = skullFlag(), [x, z] = L.P(W / 2, D - 0.5); signQuad(fl, 'paint', x, 4.6, z, 3, 2, L.dir(0, -1)); }
  room(L, { id: 'gaspar', name: "Gaspar's Grotto", ceil: h - 0.4, music: 'rock', light: ['#ffb060', '#ff6a3d'], lh: 3.4 });
  // Galley Patio (pet-friendly, open air) east of the bar
  const P = lot(846, 858, -188.5, -148.5, 'n');
  P.flat('pavers', 0, P.W, 0, P.D, 0.04, WHITE, 6);
  rail(P, 0, 4, 0, 0.06, 0, 'iron', 1.3); rail(P, 7.5, P.W, 0, 0.06, 0, 'iron', 1.3); rail(P, -0.06, 0, 0, P.D, 0, 'iron', 1.3);
  for (const [u, w] of [[3, 8], [8, 8], [3, 15], [8, 15], [5.5, 24], [5.5, 32]]) { const [x, z] = P.P(u, w); cafeTable(x, z, 0, 2, '#1a1a1a', '#3a2416'); umbrella(x, z, 0, '#5a1414'); }
  { const p = (u, w) => { const [x, z] = P.P(u, w); return [x, 4.2, z]; }; stringLights([p(0.5, 1), p(11.5, 12), p(0.5, 24), p(11.5, 38)], 0.5); }
  { const [x, z] = P.P(5.75, -0.3); paintSign('GALLEY PATIO', '#e8c27a', '#3a2416', x, 2.2, z, 3.5, 0.6, P.out, { serif: true }); }
  room(P, { id: 'galley', name: "Gaspar's Galley Patio", outdoor: true, music: 'rock', light: ['#ffd9a8', '#ffb060'] });
  // Sand Bar out back: sand, tiki bar, palms, DJ stage, tiki torches
  const S = lot(811.5, 858, -148.5, -124, 'n');
  S.flat('sand', 0, S.W, 0, S.D, 0.04, WHITE, 6); SURFS.push({ ...S.rect(0, S.W, 0, S.D), s: 'sand' });
  for (const [a, b, c, d] of [[S.W - 0.4, S.W, 0, S.D], [0, S.W, S.D - 0.4, S.D], [0, 0.4, 0, S.D]]) S.box('brick', a, b, 0, 2.6, c, d, C('#6a4a36'), 2, true);
  bar(S, { along: 'u', s0: 26, s1: 38, c: 21.5, side: -1, item: 'drink', body: '#6a4426', top: '#c9a25a', label: 'Order a Rum Punch (virgin) ($8)' });
  { const g = new THREE.ConeGeometry(8.5, 2.2, 6); const [x, z] = S.P(32, 22.2); g.translate(x, 4.4, z); addStatic('paint', g, C('#c8a46a')); for (const [u, w] of [[26, 20.6], [38, 20.6], [26, 23.6], [38, 23.6]]) { const [px, pz] = S.P(u, w); addStatic('wood', place(cyl(0.12, 0.14, 3.4, 8), px, 1.7, pz), C('#6a4426')); addCircle(px, pz, 0.16, -1, 3.4, 3); } }
  const rig = djRig(S, { u: 9, w: 20.5, ch: 4.2, name: 'SAND BAR', color: '#ffd166', light: ['#ffd166', '#ff6a3d'], crowdSpan: 11, crowdW: 5, noDance: true, music: 'hiphop' });
  for (const s of [-1, 1]) for (const tw of [17, 12]) { const [x, z] = S.P(9 + s * 6, tw); addStatic('metal', place(cyl(0.06, 0.06, 3.4, 6), x, 1.7, z), C('#9a9a9a')); }
  djClub(S, 'sandbar', rig, S.rect(0, S.W, 0, S.D), { outdoor: true, short: "Gaspar's Sand Bar", nCrowd: 5 });
  for (const [u, w] of [[2, 2], [20, 2], [44, 3], [44, 14], [2, 22], [20, 13]]) { const [x, z] = S.P(u, w); addPalm(x, z, 0.85); }
  for (const [u, w] of [[16, 4], [24, 8], [40, 6], [4, 16]]) { const [x, z] = S.P(u, w); segment('wood', [x, 0, z], [x, 2.1, z], 0.05, C('#6a4426')); batch(nkey('#ff8a2a'), place(new THREE.ConeGeometry(0.12, 0.35, 6), x, 2.3, z)); addCircle(x, z, 0.1, -1, 2.2, 3); }
  for (const [u, w] of [[30, 6], [36, 10], [30, 12]]) { const [x, z] = S.P(u, w); cafeTable(x, z, 0, 3, '#6a4426', '#c8a46a'); }
  venue({ id: 'gaspar', name: "Gaspar's Grotto", addr: '1805 E 7th Ave', cat: 'bar', icon: '🏴‍☠️', color: '#e8c27a', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 13.5, 6.5), blurb: 'Pirate bar & restaurant — 3 bars in one venue, Galley Patio and the Sand Bar.' });
}
function buildHerencia() {
  // 1817 E 7th Ave — Cuban cigar bar: hand-rolled cigars, mojitos, salsa
  const L = lot(860, 876, -188.5, -162.5, 'n'), W = L.W, D = L.D, h = 8;
  shell(L, { h, key: 'concrete', col: C('#f2d47a'), inCol: C('#7a4a2a'), floorKey: 'wood', floorCol: C('#6a3a22'), ops: [{ u0: 1.5, u1: 6.5, type: 'glass', top: 3.3, frame: '#1d3a6b' }, { u0: 7.5, u1: 10, type: 'door', top: 3.6, frame: '#1d3a6b' }, { u0: 11, u1: 14.5, type: 'glass', top: 3.3, frame: '#1d3a6b' }], trim: C('#ffffff') });
  windows(L, { rows: [5], hgt: 2.2, wid: 1.2, step: 3.2, lit: 0.6, sill: C('#ffffff'), shutters: C('#2a6ab8') }); balcony(L, 1, W - 1, 4.6, 1.2);
  { const [x, z] = L.P(W / 2, -0.25); paintSign('LA HERENCIA DE YBOR', '#1d3a6b', '#fff4dc', x, 3.95, z, 9.5, 1.2, L.out, { serif: true, sub: 'CIGARS · MOJITOS · SALSA', subColor: '#b8322a' }); }
  { const [x, z] = L.P(4, 0.15); neonSign('CIGARS', '#ffb347', x, 2.4, z, 2.4, 0.6, L.out, { back: false }); }
  for (let w = 3; w < 14; w += 0.9) for (let yy = 0.4; yy < 2.6; yy += 0.45) L.box('paint', W - 1.0, W - 0.5, yy, yy + 0.25, w, w + 0.75, C(pick(['#6a3a1a', '#8a4a20', '#b8322a', '#d4a017', '#3a2010'])));
  L.box('storeGlass', W - 1.12, W - 1.08, 0.3, 2.8, 3, 14, WHITE); L.col(W - 1.15, W - 0.45, -1, 2.8, 3, 14, 3, 'humidor');
  { const [x, z] = L.P(W - 2, 8.5); INTERACT.push({ x, y: 1, z, r: 2, kind: 'shop', label: 'Buy a Hand-Rolled Cigar ($12)', act: () => buyItem('cigar') }); }
  { const [x, z] = L.P(3.2, 3.4); addStatic('wood', place(box(1.6, 0.08, 0.9), x, 0.78, z, 0, L.out), C('#5a3a20')); addStatic('wood', place(box(1.4, 0.75, 0.7), x, 0.37, z, 0, L.out), C('#3a2414')); for (let k = 0; k < 5; k++) addStatic('paint', place(box(0.3, 0.01, 0.12), x - 0.5 + k * 0.25, 0.83, z, 0, L.out + k), C('#7a5a2a')); addCircle(x, z, 0.8, -1, 0.85, 1); const [sx, sz] = L.P(3.2, 4.4); const seat = addSeat('cafe', sx, sz, L.dir(0, -1), 0.42, { label: 'Sit at the Rolling Table' }); YB.npcs.push({ t: 'local', x: sx, z: sz, y: 0, b: { type: 'sitter', seat } }); }
  bar(L, { along: 'u', s0: 3, s1: 12, c: 22.5, side: -1, item: 'mojito', body: '#3a2414', top: '#c9a25a', label: 'Order a Mojito (virgin) ($8)' });
  L.flat('wood', 4, 12, 10, 18, 0.05, C('#3a1a10'), 2);
  { const [x, z] = L.P(8, 14); addSeat('dance', x, z, L.dir(0, -1), 0, { label: 'Dance Salsa 💃' }); }
  const r = room(L, { id: 'herencia', name: 'La Herencia de Ybor', ceil: h - 0.4, music: 'salsa', light: ['#ffb347', '#ff6a3d'], lh: 3.4 });
  const fc = L.P(8, 8); r.standX = fc[0]; r.standZ = fc[1]; r.crowd = { ...L.rect(5, 11, 11, 17), y: 0 }; r.nCrowd = 3;
  venue({ id: 'herencia', name: 'La Herencia de Ybor', addr: '1817 E 7th Ave', cat: 'bar', icon: '🚬', color: '#ffb347', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 8.75), blurb: 'Cigar bar — watch them roll by hand, sip a mojito, dance salsa.' });
}
/* =========================== NORTH OF 9TH: THE CASTLE =========================== */
function buildCastle() {
  // 2004 N 16th St — 1930 Labor Temple ("Cristóbal Colón castle"); goth / industrial club since the 1990s
  const L = lot(611.5, 647, -395, -351.5, 's'), W = L.W, D = L.D, h = 9;
  shell(L, { h, key: 'concrete', col: C('#4a4752'), inCol: C('#1c1a20'), floorKey: 'concrete', floorCol: C('#121014'), ops: [{ u0: 15.5, u1: 20, type: 'door', top: 3.6, frame: '#141414' }], trim: C('#5a5662'), crenel: true, parapet: 1 });
  for (let k = 0; k < 4; k++) { const hw = 2.25 * Math.sqrt(1 - ((k + 1) / 4.5) ** 2) ; L.box('concrete', 15.5, 17.75 - hw, 3.6 + k * 0.32, 3.92 + k * 0.32, -0.05, 0.5, C('#3a3842'), 4); L.box('concrete', 17.75 + hw, 20, 3.6 + k * 0.32, 3.92 + k * 0.32, -0.05, 0.5, C('#3a3842'), 4); }
  for (let u = 3; u < W - 2; u += 4.2) if (u < 14 || u > 21.5) { L.box(nkey('#ff2a2a'), u - 0.35, u + 0.35, 4.4, 7.2, -0.05, 0.02, WHITE); L.box('trim', u - 0.5, u + 0.5, 7.2, 7.5, -0.12, 0.02, C('#2a2830')); L.box(nkey('#ff2a2a'), u - 0.2, u + 0.2, 7.2, 7.45, -0.05, 0.02, WHITE); }
  const [tx, tz] = L.P(0.6, 0.6); addStatic('concrete', place(cyl(3, 3.2, 13, 24), tx, 6.5, tz), C('#46434e')); addCircle(tx, tz, 3.1, -1, 13, 7, 'turret');
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; addStatic('concrete', place(box(1, 0.9, 0.5), tx + Math.cos(a) * 2.9, 13.4, tz + Math.sin(a) * 2.9, 0, -a), C('#46434e')); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; batch(nkey('#ff2a2a'), place(box(0.35, 1.6, 0.05), tx + Math.cos(a) * 3.02, 9, tz + Math.sin(a) * 3.02, 0, Math.PI / 2 - a)); }
  { const [x, z] = L.P(W / 2 + 0.3, -0.25); paintSign('THE CASTLE', '#c8102e', '#0b0b0d', x, 6.1, z, 10, 1.9, L.out, { serif: true, italic: true, border: '#5a1a8a', sub: 'GOTH · INDUSTRIAL · NEW WAVE', subColor: '#b04dff', back: '#0b0b0d' }); }
  for (const u of [2, 8, 27, 33]) L.box(nkey(u % 3 ? '#7a2bff' : '#ff2a2a'), u - 0.3, u + 0.3, 0, 0.18, -0.7, -0.3, WHITE);
  const rig = djRig(L, { u: W / 2, w: 38, ch: h - 0.6, name: 'THE CASTLE', color: '#c8102e', light: ['#c8102e', '#7a2bff'], crowdSpan: 16, crowdW: 7, music: 'dark' });
  djClub(L, 'castle', rig, L.rect(0, W, 0, D), { ceil: h - 0.4, short: 'The Castle', nCrowd: 6 });
  bar(L, { along: 'w', s0: 5, s1: 20, c: W - 2.9, side: -1, item: 'drink', body: '#0c0a0e', top: '#5a1a8a', glow: '#c8102e' });
  for (let w = 4; w < D - 2; w += 0.55) L.box('paint', 0.5, 0.9, 0.5, h - 0.6, w, w + 0.45, C(w % 1.1 > 0.55 ? '#3a0610' : '#4a0a14'));
  for (const [u, w] of [[6, 8], [6, 20], [20, 8]]) { const [x, z] = L.P(u, w); addStatic('metal', place(cyl(0.05, 0.08, 1.6, 6), x, 0.8, z), GOLDC); for (let k = -1; k <= 1; k++) { addStatic('metal', place(cyl(0.035, 0.035, 0.3, 6), x + k * 0.25, 1.7, z), C('#eee')); batch('bulb', place(new THREE.ConeGeometry(0.04, 0.1, 6), x + k * 0.25, 1.9, z)); } addCircle(x, z, 0.2, -1, 2, 1); }
  for (const w of [10, 22]) { const [x, z] = L.P(W / 2, w); chandelier(x, h - 1.6, z, 1.1); }
  venue({ id: 'castle', name: 'The Castle', addr: '2004 N 16th St', cat: 'club', icon: '🏰', color: '#c8102e', rect: L.rect(0, W, 0, D), h: 13, door: doorPt(L, 17.75), blurb: '1930 Labor Temple turned goth/industrial club — crenellations, turret, red light.' });
}
/* =========================== YBOR CITY MUSEUM STATE PARK =========================== */
function gable(L, W, D, top, rise, col, over = 0.4) {
  const len = Math.hypot(W / 2 + over, rise), th = Math.atan2(rise, W / 2 + over);
  for (const s of [-1, 1]) { const g = box(len, 0.1, D + over * 1.5); g.rotateZ(-s * th); g.translate(s * (W / 2 + over) / 2, top + rise / 2, 0); L.put('roof', g, W / 2, 0, D / 2, 0, C(col)); }
  for (const w of [0, D]) { const [ax, az] = L.P(0, w), [bx, bz] = L.P(W, w), [cx, cz] = L.P(W / 2, w); const nrm = w === 0 ? [Math.sin(L.out), 0, Math.cos(L.out)] : [-Math.sin(L.out), 0, -Math.cos(L.out)];
    const A = [ax, top, az], B = [bx, top, bz], Cc = [cx, top + rise, cz]; if (w === 0) gb('wood').quad(A, B, Cc, Cc, nrm, [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], C('#efe4c8')); else gb('wood').quad(B, A, Cc, Cc, nrm, [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], C('#efe4c8')); }
}
function buildMuseum() {
  // 1818 E 9th Ave — museum in the 1923 Ferlita Bakery (La Joven Francesca, 1896), Mediterranean garden, 1895 cigar-worker casitas
  const L = lot(812, 844, -328.5, -306, 'n'), W = L.W, D = L.D, h = 9;
  shell(L, { h, key: 'brick', col: C('#e8c98c'), inCol: C('#d9b98a'), floorKey: 'concrete', floorCol: C('#cbbfa8'), ops: [{ u0: 3, u1: 10, type: 'glass', top: 3.4, frame: '#3a2a1a' }, { u0: 14, u1: 18, type: 'door', top: 3.6, frame: '#3a2a1a' }, { u0: 22, u1: 29, type: 'glass', top: 3.4, frame: '#3a2a1a' }], backOps: [{ u0: 25, u1: 28, top: 3 }], trim: C('#fff4dc') });
  windows(L, { rows: [5.2], hgt: 2, wid: 1.3, step: 3.2, lit: 0.4, sill: C('#fff4dc') });
  { const [x, z] = L.P(W / 2, -0.15); paintSign('FERLITA BAKERY', '#fff4dc', '#8a2a1a', x, 7.6, z, 12, 1.5, L.out, { serif: true, sub: 'LA JOVEN FRANCESCA · EST. 1896', subColor: '#ffe3a0' }); }
  { const [x, z] = L.P(16, -0.2); paintSign('YBOR CITY MUSEUM', '#ffffff', '#3a5a2a', x, 4.0, z, 5.5, 0.7, L.out, { serif: true }); }
  paintSign('YBOR CITY MUSEUM STATE PARK', '#ffffff', '#5a3a22', 832, 1.6, -331, 4.4, 1.2, Math.PI, { sub: 'FLORIDA STATE PARKS · 1818 E 9TH AVE', subColor: '#ffe3a0', back: '#5a3a22' });
  for (const s of [-1, 1]) { addStatic('wood', place(box(0.14, 2.3, 0.14), 832 + s * 2.05, 1.15, -330.9), C('#4a2e18')); addCircle(832 + s * 2.05, -330.9, 0.12, -1, 2.3, 3); }
  // the historic brick bread oven, display cases, exhibits, store
  L.box('brick', 10, 22, 0, 2.9, 17.5, D - 0.45, C('#b86a4a'), 2, true); L.box('trim', 14, 18, 0.6, 1.9, 17.45, 17.5, C('#120c08')); for (let k = 0; k < 3; k++) L.box('brick', 14 + k * 0.6, 18 - k * 0.6, 1.9 + k * 0.15, 2.05 + k * 0.15, 17.4, 17.5, C('#b86a4a'), 2);
  L.box('brick', 15, 17, 2.9, h + 2.5, 19.5, 21.5, C('#b86a4a'), 2);
  for (const [u, w] of [[3, 6], [3, 11], [29, 6], [29, 11]]) { L.box('wood', u - 1.2, u + 1.2, 0, 0.85, w - 0.5, w + 0.5, C('#5a3a20'), 2, true, 1); const [a, b, c, d] = L.aabb(u - 1.15, u + 1.15, w - 0.45, w + 0.45); batch('storeGlass', place(box(b - a, 0.6, d - c), (a + b) / 2, 1.15, (c + d) / 2)); for (let k = 0; k < 4; k++) { const [x, z] = L.P(u - 0.8 + k * 0.5, w); addStatic('paint', place(box(0.3, 0.06, 0.2), x, 0.9, z), C(pick(['#8a4a20', '#d4a017', '#b8322a']))); } }
  const ex = [[5, 22, 'Vicente Martinez Ybor (1818–1896)', 'In 1886 cigar manufacturer Vicente Martinez Ybor moved his factory from Key West to scrubland east of Tampa. Within years Ybor City was the "Cigar Capital of the World."'],
    [20, 17.4, 'The Ferlita Bakery', 'Sicilian-born Francisco Ferlita began baking Cuban bread here in 1896 at La Joven Francesca. A 1922 fire left only the brick oven; the bakery was rebuilt in 1923 and ran until 1973.'],
    [27, 22, 'Cigar Workers & El Lector', 'Rollers worked long tables while a lector read newspapers and novels aloud. Spanish, Cuban, Italian, German and Jewish immigrants built Ybor’s social clubs.']];
  for (const [u, w, t, txt] of ex) { const [x, z] = L.P(u, w - 0.06); paintSign(t.toUpperCase(), '#3a2416', '#efe2c4', x, w < 20 ? 2.3 : 3.4, z, w < 20 ? 3 : 4.4, w < 20 ? 0.75 : 0.9, L.dir(0, -1), { serif: true, sub: 'PRESS E TO READ', subColor: '#7a3a2a' }); const [ix, iz] = L.P(u, w - 1.8); INTERACT.push({ x: ix, y: 1, z: iz, r: 1.9, kind: 'exhibit', label: `Read: ${t}`, act: () => readExhibit(t, txt) }); }
  { const [x, z] = L.P(W - 0.5, 14); tv(x, 2.6, z, 2.4, 1.4, L.dir(-1, 0)); }
  L.box('wood', 22, 28, 0, 1.0, 14.5, 15.3, C('#5a3a20'), 2, true, 3, 'counter'); { const [x, z] = L.P(25, 13.8); INTERACT.push({ x, y: 1, z, r: 1.8, kind: 'shop', label: 'Museum Store: Cuban Bread ($3)', act: () => buyItem('bread') }); const [sx, sz] = L.P(25, 16.2); YB.npcs.push({ t: 'local', x: sx, z: sz, y: 0, b: { type: 'staff', yaw: L.dir(0, -1) } }); }
  room(L, { id: 'museum', name: 'Ybor City Museum (Ferlita Bakery)', ceil: h - 0.4, light: ['#fff1d6', '#ffe0b0'], lh: 4 });
  venue({ id: 'museum', name: 'Ybor City Museum State Park', addr: '1818 E 9th Ave', cat: 'museum', icon: '🏛️', color: '#e8c98c', rect: { x0: 811.5, x1: 888.5, z0: -328.5, z1: -290 }, h, door: doorPt(L, 16, 3), blurb: 'Museum in the 1923 Ferlita Bakery with its brick oven, a Mediterranean garden and 1895 casitas.' });
  // the casitas (shotgun houses, 1895)
  [[848, '#f3e9c8'], [861, '#e2eed4'], [874, '#f6dcc4']].forEach(([x0, colr], i) => {
    const C2 = lot(x0, x0 + 7, -326, -315, 'n');
    C2.box('wood', 0, 7, 0, 3.9, 0, 11, C(colr), 2, true); C2.box('wood', -0.1, 7.1, 0, 0.45, -2.2, 0, C('#8a7a62'), 2); floorRect(C2, -0.1, 7.1, -2.2, 0, 0.45, 'wood');
    gable(C2, 7, 11, 3.9, 1.8, '#7a8088'); C2.box('roof', -0.3, 7.3, 3.0, 3.12, -2.4, 0, C('#7a8088'), 4);
    for (const u of [0.1, 2.4, 4.6, 6.9]) { const [px, pz] = C2.P(u, -2.05); addStatic('wood', place(box(0.14, 2.6, 0.14), px, 1.75, pz), C('#f4f0e6')); addCircle(px, pz, 0.1, -1, 3, 3); }
    C2.box('trim', 1.1, 2.3, 0.45, 2.6, -0.04, 0, C('#3a2a1a')); windows(C2, { u0: 3, u1: 6.6, rows: [1.3], hgt: 1.6, wid: 1.0, step: 3.6, lit: 0.3, sill: C('#f4f0e6'), shutters: C('#2f6a3a') });
    const [sx, sz] = C2.P(5.2, -1.2); addStatic('wood', place(box(0.55, 0.06, 0.55), sx, 0.88, sz), C('#6a4426')); addStatic('wood', place(box(0.55, 0.5, 0.06), sx, 1.15, sz + 0.25), C('#6a4426')); addSeat('cafe', sx, sz, Math.PI, 0.87, { label: 'Sit in the Rocking Chair' });
    const [ix, iz] = C2.P(3.5, -1.1); if (i === 1) INTERACT.push({ x: ix, y: 1, z: iz, r: 2, kind: 'exhibit', label: 'Read: The Casitas (1895)', act: () => readExhibit('The Casitas (1895)', 'These "shotgun" cottages housed cigar-worker families — rented from the factory owners. They are among the earliest structures in Ybor City and were moved here in 1976 to save them.') });
    BUILDINGS.push({ ...C2.rect(0, 7, 0, 11), h: 5.7, kind: 'venue' });
  });
  // Mediterranean garden: grass, brick paths, tiered fountain, pergola, benches, palms, bust of Ybor
  grassPatch(846, 888, -314.5, -291.5); grassPatch(812.5, 845.5, -305.5, -291.5);
  gb('pavers').flat(812.5, 888, -304, -301.6, 0.05, WHITE, 6); gb('pavers').flat(864.8, 867.2, -314.5, -291.5, 0.05, WHITE, 6);
  const fx = 866, fz = -303; addStatic('concrete', place(cyl(2.3, 2.4, 0.55, 26), fx, 0.27, fz), C('#e6dccb')); addCircle(fx, fz, 2.45, -1, 0.7, 3, 'fountain'); YB.fountains.push([fx, 0.5, fz, 2.1], [fx, 1.6, fz, 0.75]); addStatic('concrete', place(cyl(0.25, 0.35, 1.4, 12), fx, 0.95, fz), C('#e6dccb')); addStatic('concrete', place(cyl(0.85, 0.5, 0.25, 16), fx, 1.55, fz), C('#e6dccb'));
  for (let x = 820; x <= 840; x += 5) for (const z of [-299.5, -293.5]) { addStatic('wood', place(box(0.2, 3, 0.2), x, 1.5, z), C('#f4f0e6')); addCircle(x, z, 0.14, -1, 3, 3); }
  for (const z of [-299.5, -293.5]) gb('wood').box(819.6, 840.4, 3, 3.25, z - 0.12, z + 0.12, C('#f4f0e6'), 2); for (let x = 820; x <= 840; x += 1) gb('wood').box(x - 0.06, x + 0.06, 3.25, 3.4, -300, -293, C('#f4f0e6'), 2);
  for (let i = 0; i < 40; i++) { const vx = 819.6 + rand() * 19.4, vz = -300 + rand() * 6.4; gb('paint').box(vx, vx + 0.5 + rand() * 0.9, 3.3, 3.55, vz, vz + 0.5 + rand() * 0.5, C(pick(['#3f7a35', '#2f6a2a', '#5a8a3a', '#c83a6a']))); }
  for (const [x, z, y] of [[825, -296.5, Math.PI / 2], [835, -296.5, -Math.PI / 2], [858, -309, 0], [874, -309, 0]]) addSeat('bench', x, z, y);
  for (const [x, z] of [[848, -296], [884, -296], [884, -312], [815, -296], [843, -296], [872, -296]]) addPalm(x, z, 0.85);
  addStatic('concrete', place(box(0.9, 1.5, 0.9), 852, 0.75, -296.5), C('#f2f0ea')); addStatic('metal', place(box(0.9, 0.45, 0.45), 852, 1.75, -296.5), C('#5a4a2a')); addStatic('metal', place(new THREE.SphereGeometry(0.26, 12, 10), 852, 2.2, -296.5), C('#5a4a2a')); addCircle(852, -296.5, 0.6, -1, 2.5, 3, 'statue');
  INTERACT.push({ x: 852, y: 1, z: -295, r: 1.8, kind: 'exhibit', label: 'Read: Bust of Vicente Martinez Ybor', act: () => readExhibit('Don Vicente Martinez Ybor', 'Spanish-born cigar maker who founded Ybor City in 1886 — building factories and worker housing in what became Tampa’s Latin quarter, now a National Historic Landmark District.') });
  const PK = lot(811.5, 888.5, -328.5, -290, 'n');
  rail(PK, 0, 21, PK.D - 0.06, PK.D, 0, 'iron', 1.3); rail(PK, 27, PK.W, PK.D - 0.06, PK.D, 0, 'iron', 1.3); rail(PK, PK.W - 0.06, PK.W, 22, PK.D, 0, 'iron', 1.3); rail(PK, 0, 0.06, 22, PK.D, 0, 'iron', 1.3);
  room(PK, { id: 'museumGarden', name: 'Ybor City Museum Garden', u0: 0, u1: PK.W, w0: 14, w1: PK.D, outdoor: true, light: ['#ffe9c0', '#ffffff'] });
}
