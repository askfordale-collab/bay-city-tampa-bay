
/* =====================================================================================
   7d. SEMINOLE HARD ROCK HOTEL & CASINO TAMPA — 5223 N Orient Rd, off I-4 east of Ybor
       (on new land north of McKay Bay: the Seminole Tribe's Tampa reservation)
       Researched: 245,000 sq ft casino (one of the largest in the U.S.), 5,000+ slots, ~180 tables
       (blackjack, baccarat, craps, roulette — Tampa's wheel has 39 numbers), poker room,
       Center Bar, L Bar, Council Oak Steaks & Seafood, Cipresso, 12-story hotel tower + East Tower,
       three pools, Hard Rock Event Center, a big pond at the entrance, three parking garages.
       Signage is plain lettering only (no logos).
   ===================================================================================== */
const HR = { jackTex: null, jackC: null, marqTex: null, marqC: null, wheels: [], t: 0, msg: 0, room: null };
const HR_SAND = C('#d9c4a1'), HR_BRONZE = C('#3a2c22'), HR_WALL = C('#2b1d24');
function hrMaterials() {
  const S = o => new THREE.MeshStandardMaterial(o);
  // casino carpet: deep burgundy + navy with gold swirls, guitars and stars (tiles every 3 m)
  { const c = cnv(512, 512), x = c.getContext('2d'), r = mulberry32(5223);
    x.fillStyle = '#3a0d1e'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#14183a' : '#4a1028'; x.beginPath(); x.arc(r() * 512, r() * 512, 40 + r() * 90, 0, TAU); x.fill(); }
    x.lineWidth = 7; for (let i = 0; i < 26; i++) { x.strokeStyle = ['#d4a017', '#e0603a', '#2bb3b8', '#7a3cff'][i % 4]; x.beginPath(); const cx = r() * 512, cy = r() * 512, rr0 = 20 + r() * 50; x.arc(cx, cy, rr0, r() * TAU, r() * TAU + 2.6); x.stroke(); }
    x.font = '900 46px "Segoe UI Symbol", "Arial Unicode MS", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 14; i++) { x.fillStyle = ['#d4a017', '#f1e3c0', '#2bb3b8'][i % 3]; x.fillText(['★', '♪', '♫', '✦'][i % 4], r() * 512, r() * 512); }
    for (let i = 0; i < 6; i++) { const gx = r() * 512, gy = r() * 512; x.save(); x.translate(gx, gy); x.rotate(r() * TAU); x.fillStyle = '#d4a017'; x.beginPath(); x.ellipse(0, 10, 13, 17, 0, 0, TAU); x.fill(); x.fillRect(-2.5, -34, 5, 30); x.restore(); }
    const t = texFrom(c); MAT.hrCarpet = S({ map: t, roughness: 0.96, vertexColors: true }); }
  // slot-machine screens: 4×2 atlas of themed attract screens (emissive)
  { const c = cnv(1024, 512), x = c.getContext('2d'), themes = [['ROCK & REELS', '#ff2d6b', '🎸🥁🎤'], ['GATOR GOLD', '#3dff7a', '🐊💰🌴'], ['GASPARILLA', '#ffd166', '☠️⚓💎'], ['NEON NIGHTS', '#19d3ff', '🎵⭐7'],
      ['TRIPLE 777', '#ff3e3e', '777'], ['WILD BISON', '#ffb347', '🦬🌵⭐'], ['LUCKY DRAGON', '#ff6bd6', '🐉🏮💎'], ['DIAMOND CITY', '#c9a2ff', '💎💎💎']];
    themes.forEach(([t, col, ic], i) => { const ox = (i % 4) * 256, oy = Math.floor(i / 4) * 256; const g = x.createLinearGradient(ox, oy, ox, oy + 256); g.addColorStop(0, '#05030a'); g.addColorStop(1, col + '55'); x.fillStyle = g; x.fillRect(ox, oy, 256, 256);
      x.strokeStyle = col; x.lineWidth = 8; x.strokeRect(ox + 6, oy + 6, 244, 244); x.fillStyle = col; x.font = '900 30px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, ox + 128, oy + 52, 230);
      x.font = '70px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; x.fillStyle = '#fff'; x.fillText(ic, ox + 128, oy + 140, 236); x.font = '800 22px "Segoe UI", Arial'; x.fillStyle = '#fff'; x.fillText('PRESS SPIN', ox + 128, oy + 218); });
    const t = texFrom(c, { clamp: true }); MAT.hrSlot = S({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.6, roughness: 0.25 }); }
  // blackjack + roulette felt printing
  { const c = cnv(512, 160), x = c.getContext('2d'); x.fillStyle = '#0f5a34'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#e8c86a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '800 34px Georgia, serif'; x.fillText('BLACKJACK PAYS 3 TO 2', 256, 52); x.font = '600 22px Georgia, serif'; x.fillText('Dealer must stand on all 17s', 256, 100); x.fillText('Insurance pays 2 to 1', 256, 132);
    MAT.hrFeltBJ = S({ map: texFrom(c, { clamp: true }), roughness: 0.95 }); }
  { const c = cnv(512, 256), x = c.getContext('2d'); x.fillStyle = '#0f5a34'; x.fillRect(0, 0, 512, 256); const red = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 18px Arial'; x.strokeStyle = '#e8e0c8'; x.lineWidth = 2;
    for (let i = 0; i < 3; i++) { x.fillStyle = i === 1 ? '#111' : '#0a7a3a'; x.fillRect(4, 8 + i * 50, 48, 48); x.strokeRect(4, 8 + i * 50, 48, 48); x.fillStyle = '#fff'; x.fillText(['0', '00', '000'][i], 28, 32 + i * 50); }
    for (let col = 0; col < 12; col++) for (let row = 0; row < 3; row++) { const n = col * 3 + (3 - row); x.fillStyle = red.has(n) ? '#b3121f' : '#111'; x.fillRect(56 + col * 36, 8 + row * 50, 36, 50); x.strokeRect(56 + col * 36, 8 + row * 50, 36, 50); x.fillStyle = '#fff'; x.fillText(String(n), 74 + col * 36, 33 + row * 50); }
    for (let d = 0; d < 3; d++) { x.strokeRect(56 + d * 144, 160, 144, 40); x.fillStyle = '#e8e0c8'; x.fillText(['1st 12', '2nd 12', '3rd 12'][d], 128 + d * 144, 180); }
    ['1–18', 'EVEN', '◆', '◆', 'ODD', '19–36'].forEach((s, i) => { x.strokeRect(56 + i * 72, 202, 72, 44); x.fillStyle = i === 2 ? '#b3121f' : i === 3 ? '#111' : '#e8e0c8'; x.fillText(s, 92 + i * 72, 224); });
    MAT.hrFeltRL = S({ map: texFrom(c, { clamp: true }), roughness: 0.95 }); }
  // live screens: progressive jackpot + Event Center / pylon marquee (redrawn in hrUpdate)
  HR.jackC = cnv(512, 128); HR.jackTex = texFrom(HR.jackC, { clamp: true }); MAT.hrJack = S({ color: 0x000000, emissive: 0xffffff, emissiveMap: HR.jackTex, emissiveIntensity: 1.8, roughness: 0.3 });
  HR.marqC = cnv(1024, 256); HR.marqTex = texFrom(HR.marqC, { clamp: true }); MAT.hrMarq = S({ color: 0x000000, emissive: 0xffffff, emissiveMap: HR.marqTex, emissiveIntensity: 1.9, roughness: 0.3 });
  MAT.hrSpray = S({ color: 0xffffff, emissive: 0x8fc8ff, emissiveIntensity: 0.35, transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.1 });
  hrDrawScreens(true);
}
const HR_SHOWS = ['LIVE TONIGHT · DJ TILEO', 'COMEDY NIGHT · 8PM', 'TAMPA BAY BOXING · SAT', 'R&B LEGENDS TOUR', 'LATIN NIGHTS · FRI', 'ROCK THE BAY · 9PM'];
function hrDrawScreens(force) {
  if (!HR.jackC) return;
  { const x = HR.jackC.getContext('2d'); x.fillStyle = '#07040c'; x.fillRect(0, 0, 512, 128); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#ff3e9a'; x.font = '900 28px "Arial Black", Impact, sans-serif'; x.fillText('ROCK & REELS PROGRESSIVE', 256, 28, 490);
    x.shadowColor = '#ffd166'; x.shadowBlur = 18; x.fillStyle = '#ffd166'; x.font = '900 58px "Arial Black", Impact, sans-serif'; x.fillText('$' + (CASINO.jackpot).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 256, 84, 496); x.shadowBlur = 0; HR.jackTex.needsUpdate = true; }
  { const x = HR.marqC.getContext('2d'), m = HR_SHOWS[HR.msg % HR_SHOWS.length]; const g = x.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, '#12002a'); g.addColorStop(1, '#2a0014'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#9fe8ff'; x.font = '800 34px "Segoe UI", Arial'; x.fillText('HARD ROCK EVENT CENTER', 512, 52);
    x.shadowColor = '#ff3e9a'; x.shadowBlur = 24; x.fillStyle = '#fff'; x.font = '900 78px "Arial Black", Impact, sans-serif'; x.fillText(m, 512, 140, 990); x.shadowBlur = 0;
    x.fillStyle = '#ffd166'; x.font = '800 30px "Segoe UI", Arial'; x.fillText('JACKPOTS · LIVE MUSIC · OPEN 24/7', 512, 214); HR.marqTex.needsUpdate = true; }
}
function hrUpdate(dt) {
  if (!HR.jackC) return; HR.t += dt; CASINO.jackpot += dt * 0.43;
  const P = G.focus, near = P && P.x > 880 && P.x < 1140 && P.z < -200;
  for (const w of HR.wheels) w.rotation.y += dt * (w.userData.spin || 0.55);
  if (near && HR.t > 0.35) { HR.t = 0; if ((G.elapsed | 0) % 5 === 0 && HR.lastMsg !== (G.elapsed | 0)) { HR.lastMsg = G.elapsed | 0; HR.msg++; } hrDrawScreens(); }
}

/* ---------- small builders ---------- */
const hrYawTo = (L, du, dw) => L.dir(du, dw);
/** Generic electric guitar (memorabilia case / wall display), local +z faces viewer. */
function hrGuitar(x, y, z, yaw, col) {
  const g = []; const body = new THREE.SphereGeometry(0.22, 12, 8); body.scale(1, 1.25, 0.18); body.translate(0, 0, 0); g.push(tint(body, C(col)));
  const lower = new THREE.SphereGeometry(0.26, 12, 8); lower.scale(1, 0.95, 0.18); lower.translate(0, -0.26, 0); g.push(tint(lower, C(col)));
  const neck = box(0.06, 0.62, 0.035); neck.translate(0, 0.52, 0.01); g.push(tint(neck, C('#3a2212')));
  const head = box(0.1, 0.16, 0.035); head.translate(0, 0.9, 0.01); g.push(tint(head, C('#1a1a1a')));
  const guard = new THREE.SphereGeometry(0.13, 10, 6); guard.scale(1, 1.2, 0.05); guard.translate(0.04, -0.18, 0.045); g.push(tint(guard, C('#f4f1ea')));
  for (const geo of g) { geo.rotateY(yaw); geo.translate(x, y, z); addStatic('paint', geo); }
}
/** Slot cabinet facing local +z after rotation `yaw`; screen = atlas cell idx. */
function hrSlotCab(x, z, yaw, idx, top) {
  const P = (geo, key, col) => { geo.rotateY(yaw); geo.translate(x, 0, z); if (col) tint(geo, col); batch(key, geo); };
  const base = box(0.86, 0.5, 0.78); base.translate(0, 0.25, 0); P(base, 'paint', C('#141418'));
  const body = box(0.82, 1.25, 0.56); body.translate(0, 1.12, -0.08); P(body, 'paint', C('#1d1d24'));
  const deck = box(0.82, 0.08, 0.32); deck.rotateX(0.3); deck.translate(0, 0.86, 0.26); P(deck, 'metal', C('#888'));
  const scr = new THREE.PlaneGeometry(0.64, 0.56), cu = (idx % 4) / 4, cv = 1 - Math.floor((idx % 8) / 4) / 2 - 0.5, uv = scr.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, cu + uv.getX(i) * 0.25, cv + uv.getY(i) * 0.5);
  scr.rotateX(-0.12); scr.translate(0, 1.35, 0.205); P(scr, 'hrSlot');
  const tp = box(0.84, 0.3, 0.46); tp.translate(0, 1.92, -0.06); P(tp, nkey(top));
}
/** Double-sided slot bank along local u at row w (cabinets face -w and +w aisles). */
function hrSlotBank(L, u0, u1, w, theme, seats, topCols) {
  const n = Math.floor((u1 - u0) / 1.3);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const u = u0 + 0.65 + i * 1.3, [x, z] = L.P(u, w + s * 0.42), yaw = L.dir(0, s);
    hrSlotCab(x, z, yaw, (theme * 3 + i + (s > 0 ? 5 : 0)) % 8, topCols[(i + (s > 0 ? 1 : 0)) % topCols.length]);
    const [sx, sz] = L.P(u, w + s * 1.25);
    addStatic('metal', place(cyl(0.2, 0.2, 0.07, 12), sx, 0.72, sz), C('#5a1a2a')); addStatic('metal', place(cyl(0.035, 0.05, 0.7, 6), sx, 0.35, sz), C('#999'));
    if (seats && i % 3 === 1) { addSeat('stool', sx, sz, yaw + Math.PI, 0.36, { hr: true }); INTERACT.pop(); }
  }
  L.box(nkey(topCols[0]), u0, u0 + n * 1.3, 2.12, 2.2, w - 0.04, w + 0.04);
  L.col(u0, u0 + n * 1.3, 0, 2.3, w - 0.86, w + 0.86, 7, 'slots');
  const names = ['ROCK & REELS', 'GATOR GOLD', 'GASPARILLA GOLD', 'NEON NIGHTS', 'TRIPLE 777', 'LUCKY DRAGON'];
  { const [x, z] = L.P((u0 + u1) / 2, w); neonSign(names[theme % names.length], topCols[0], x, 3.05, z, 5.2, 1.0, L.dir(0, -1), { two: true, border: false }); }
  for (const s of [-1, 1]) { const [x, z] = L.P((u0 + u1) / 2, w + s * 1.7);
    INTERACT.push({ x, y: 1, z, r: (u1 - u0) / 2 + 0.3, kind: 'casino', label: `Play Slots — ${names[theme % names.length]} ($5–$100 spins)`, act: () => playCasino('slots', { theme }) }); }
}
/** Half-round blackjack table: dealer on the +w side, players on the curved -w side. */
function hrBlackjack(L, u, w, high, room) {
  const [x, z] = L.P(u, w), face = L.dir(0, 1);               // players face the dealer (+w)
  const top = new THREE.CylinderGeometry(1.55, 1.55, 0.1, 28, 1, false, 0, Math.PI); top.rotateY(face + Math.PI / 2); top.translate(x, 0.82, z); addStatic('paint', top, C(high ? '#16304f' : '#0f5a34'));
  const rail = new THREE.CylinderGeometry(1.72, 1.72, 0.1, 28, 1, false, 0, Math.PI); rail.rotateY(face + Math.PI / 2); rail.translate(x, 0.79, z); addStatic('paint', rail, C('#2a160c'));
  const ped = box(1.6, 0.76, 0.5); ped.rotateY(face); ped.translate(x - Math.sin(face) * 0.4, 0.38, z - Math.cos(face) * 0.4); addStatic('paint', ped, C('#1a0f08'));
  const decal = new THREE.PlaneGeometry(1.5, 0.47); decal.rotateX(-Math.PI / 2); decal.rotateY(face + Math.PI); decal.translate(x - Math.sin(face) * 0.75, 0.875, z - Math.cos(face) * 0.75); batch('hrFeltBJ', decal);
  const tray = box(0.7, 0.08, 0.22); tray.rotateY(face); tray.translate(x + Math.sin(face) * -0.12, 0.9, z + Math.cos(face) * -0.12); addStatic('metal', tray, C('#999'));
  addCircle(x - Math.sin(face) * 0.6, z - Math.cos(face) * 0.6, 1.25, -1, 1.0, 7, 'table'); addBox(...(() => { const [a, b, c, d] = L.aabb(u - 1.72, u + 1.72, w - 0.1, w + 0.15); return [a, b, c, d]; })(), -1, 1.0, 7, 'table');
  // player stools on the curved side
  for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.55, du = Math.sin(a) * 2.15, dw = -Math.cos(a) * 2.15, [sx, sz] = L.P(u + du, w + dw);
    addStatic('metal', place(cyl(0.21, 0.21, 0.08, 12), sx, 0.74, sz), C('#5a1a2a')); addStatic('metal', place(cyl(0.035, 0.05, 0.72, 6), sx, 0.36, sz), C('#999'));
    const yaw = Math.atan2(x - sx, z - sz); const s = addSeat('stool', sx, sz, yaw, 0.36, { hr: true }); INTERACT.pop(); if (k % 2 === 0 && Math.random() < 0.75) YB.npcs.push({ t: mpick(['tourist', 'local', 'commuter', 'clubgoer']), x: sx, z: sz, y: 0, b: { type: 'sitter', seat: s, club: room } }); }
  // dealer + limit sign
  { const [dx, dz] = L.P(u, w + 0.75); YB.npcs.push({ t: 'commuter', x: dx, z: dz, y: 0, b: { type: 'staff', yaw: L.dir(0, -1), club: room } }); }
  { const [px, pz] = L.P(u + 1.45, w + 0.25); addStatic('metal', place(cyl(0.02, 0.02, 1.2, 5), px, 0.6, pz), C('#222')); paintSign(high ? '$100 MIN' : '$10 MIN', '#ffd166', '#0a0a0a', px, 1.32, pz, 0.42, 0.2, L.dir(0, -1), { two: true }); }
  INTERACT.push({ x: x - Math.sin(face) * 1.6, y: 1, z: z - Math.cos(face) * 1.6, r: 2.8, kind: 'casino', label: high ? 'Play High Limit Blackjack ($100–$1,000)' : 'Play Blackjack ($10–$100)', act: () => playCasino('blackjack', { high }) });
}
/** Roulette table: layout felt toward -u, spinning wheel bowl toward +u; croupier on the +w side. */
function hrRoulette(L, u, w, room) {
  const yaw = L.dir(1, 0); L.box('paint', u - 2.0, u + 1.6, 0, 0.8, w - 0.85, w + 0.85, C('#2a160c'), 2, true, 7, 'table'); L.box('paint', u - 2.15, u + 1.75, 0.8, 0.9, w - 1.0, w + 1.0, C('#1a0f08'));
  { const [x, z] = L.P(u - 0.75, w); const g = new THREE.PlaneGeometry(2.4, 1.5); g.rotateX(-Math.PI / 2); g.rotateY(L.dir(0, -1)); g.translate(x, 0.905, z); batch('hrFeltRL', g); }
  { const [x, z] = L.P(u + 1.0, w); addStatic('paint', place(cyl(0.62, 0.55, 0.14, 24), x, 0.97, z), C('#3a1f0e'));
    const wheel = new THREE.Group(); wheel.position.set(x, 1.05, z); const parts = [[], [], []];
    for (let i = 0; i < 39; i++) { const a = i / 39 * TAU, g = new THREE.BoxGeometry(0.068, 0.03, 0.12); g.rotateY(a); g.translate(Math.sin(a) * 0.43, 0, Math.cos(a) * 0.43); parts[i % 13 === 0 ? 2 : i % 2].push(g); }
    parts.forEach((p, k) => wheel.add(new THREE.Mesh(mergeGeos(p), HR.pocketMats[k])));
    wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.1, 16), MAT.gold)); scene.add(wheel); HR.wheels.push(wheel); }
  for (let k = 0; k < 4; k++) { const [sx, sz] = L.P(u - 1.8 + k * 0.85, w - 1.55); addStatic('metal', place(cyl(0.21, 0.21, 0.08, 12), sx, 0.74, sz), C('#5a1a2a')); addStatic('metal', place(cyl(0.035, 0.05, 0.72, 6), sx, 0.36, sz), C('#999'));
    const s = addSeat('stool', sx, sz, L.dir(0, 1), 0.36, { hr: true }); INTERACT.pop(); if (k === 1 || k === 3) YB.npcs.push({ t: mpick(['tourist', 'local', 'clubgoer']), x: sx, z: sz, y: 0, b: { type: 'sitter', seat: s, club: room } }); }
  { const [dx, dz] = L.P(u + 0.2, w + 1.4); YB.npcs.push({ t: 'commuter', x: dx, z: dz, y: 0, b: { type: 'staff', yaw: L.dir(0, -1), club: room } }); }
  const [ix, iz] = L.P(u - 0.4, w - 1.7); INTERACT.push({ x: ix, y: 1, z: iz, r: 2.6, kind: 'casino', label: 'Play Roulette — 39-number wheel ($5–$500)', act: () => playCasino('roulette') });
  return yaw;
}
function hrCraps(L, u, w, room) {
  L.box('paint', u - 2.4, u + 2.4, 0, 0.85, w - 0.95, w + 0.95, C('#2a160c'), 2, true, 7, 'table'); L.box('paint', u - 2.25, u + 2.25, 0.85, 0.88, w - 0.8, w + 0.8, C('#0f5a34'));
  L.box('paint', u - 2.55, u + 2.55, 0.85, 1.05, w - 1.1, w - 0.95, C('#1a0f08')); L.box('paint', u - 2.55, u + 2.55, 0.85, 1.05, w + 0.95, w + 1.1, C('#1a0f08'));
  L.box('paint', u - 2.55, u - 2.4, 0.85, 1.05, w - 1.1, w + 1.1, C('#1a0f08')); L.box('paint', u + 2.4, u + 2.55, 0.85, 1.05, w - 1.1, w + 1.1, C('#1a0f08'));
  for (const s of [-1, 1]) { const [dx, dz] = L.P(u + s * 0.6, w + 1.5); YB.npcs.push({ t: 'commuter', x: dx, z: dz, y: 0, b: { type: 'staff', yaw: L.dir(0, -1), club: room } }); }
  for (let k = 0; k < 3; k++) { const [px, pz] = L.P(u - 1.6 + k * 1.6, w - 1.6); YB.npcs.push({ t: mpick(['tourist', 'local', 'clubgoer']), x: px, z: pz, y: 0, b: { type: 'staff', yaw: L.dir(0, 1), club: room } }); }
  { const [x, z] = L.P(u, w); neonSign('CRAPS', '#3dff7a', x, 3.4, z, 2.6, 0.7, L.dir(0, -1), { two: true, border: false }); }
}
function hrPokerTable(L, u, w, room) {
  const [x, z] = L.P(u, w);
  addStatic('paint', place(cyl(1, 1, 0.1, 28), x, 0.79, z, 0, 0, 0, 1.75, 1, 0.98), C('#2a160c')); addStatic('paint', place(cyl(1, 1, 0.1, 28), x, 0.83, z, 0, 0, 0, 1.52, 1, 0.78), C('#0e4d6b'));
  addStatic('paint', place(cyl(0.45, 0.6, 0.76, 12), x, 0.38, z), C('#1a0f08')); addCircle(x, z, 1.3, -1, 1.0, 7, 'table');
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.4, sx = x + Math.cos(a) * 2.3, sz = z + Math.sin(a) * 1.55;
    addStatic('metal', place(cyl(0.21, 0.21, 0.08, 12), sx, 0.74, sz), C('#2a2a33')); addStatic('metal', place(cyl(0.035, 0.05, 0.72, 6), sx, 0.36, sz), C('#999'));
    const s = addSeat('stool', sx, sz, Math.atan2(x - sx, z - sz), 0.36, { hr: true }); INTERACT.pop(); if (k % 2 === 0) YB.npcs.push({ t: mpick(['tourist', 'local', 'commuter']), x: sx, z: sz, y: 0, b: { type: 'sitter', seat: s, club: room } }); }
}

/* ---------- the resort ---------- */
function buildHardRock() {
  hrMaterials();
  HR.pocketMats = [new THREE.MeshStandardMaterial({ color: 0xb3121f, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0x0a7a3a, roughness: 0.4 })];
  const L = lot(926, 1050, -428, -356, 's'), W = 124, D = 72, IN = 48, T = 0.5;
  // ---- casino shell: sand stucco, bronze, gold fins; entrance under a porte-cochère facing I-4
  shell(L, { h: 8.2, T, key: 'trim', col: HR_SAND, inCol: HR_WALL, floorKey: 'hrCarpet', ceil: '#140f13', parapet: 0.9, cornice: false,
    ops: [{ u0: 54, u1: 70, type: 'door', top: 4.6, frame: '#c9a227' }], sideOps: { r: [{ w0: 30, w1: 35, top: 3.4 }] } });
  L.box('trim', -0.3, W + 0.3, 8.2, 13.2, -0.7, 2.2, HR_SAND, 3); L.box('roof', -0.3, W + 0.3, 13.2, 13.5, -0.7, 2.2, C('#6d6f74'), 8);
  L.box('metal', -0.35, W + 0.35, 11.7, 11.95, -0.78, -0.7, GOLDC); L.box('metal', -0.35, W + 0.35, 8.3, 8.5, -0.78, -0.7, GOLDC);
  for (let u = 3; u < W - 1; u += 6) if (u < 52 || u > 72) L.box('metal', u - 0.16, u + 0.16, 0.4, 13.1, -0.82, -0.7, C('#b08d57'));
  L.box('glass', 54, 70, 4.9, 12.9, -0.72, -0.62, C('#9fc3e6'), 6);
  for (const [u0, u1] of [[54, 57], [67, 70]]) { const [a, b, c, d] = L.aabb(u0, u1, 0.1, 0.3); batch('storeGlass', place(box(b - a, 4.4, d - c), (a + b) / 2, 2.2, (c + d) / 2)); L.col(u0, u1, 0, 4.5, 0.05, 0.35, 7, 'glass'); }
  { const [x, z] = L.P(62, -0.95); neonSign('SEMINOLE HARD ROCK', '#ffd76a', x, 10.3, z, 28, 3.0, L.out, { border: false, back: false }); }
  { const [x, z] = L.P(62, -0.95); neonSign('HOTEL & CASINO', '#ffffff', x, 7.15, z, 11, 1.35, L.out, { border: false, back: false }); }
  // porte-cochère + valet drive
  L.flat('asphalt', 44, 80, -9, -0.2, 0.05, WHITE, 12);
  L.box('trim', 47, 77, 5.35, 6.1, -9.1, 0, C('#2b2522'), 2); L.box('metal', 47, 77, 5.35, 6.15, -9.2, -9.1, GOLDC); L.box(nkey('#ffe9c2'), 48, 76, 5.33, 5.35, -8.6, -0.4);
  for (const u of [48.5, 62, 75.5]) L.box('metal', u - 0.3, u + 0.3, 0, 5.35, -8.85, -8.25, HR_BRONZE, 2, true);
  { const [x, z] = L.P(57, -4.5); paintSign('VALET · HOTEL ARRIVALS', '#ffd166', '#1b1612', x, 2.2, z, 3.4, 0.5, L.out, { back: '#1b1612' }); addStatic('paint', place(box(0.9, 1.1, 0.6), x, 0.55, z + 0.6), C('#2a1a10')); }
  // the entrance pond (reflecting pool + fountain jets) and landscaping
  { const [a, b, c, d] = L.aabb(4, 44, -8.4, -1.6); const pg = new THREE.PlaneGeometry(b - a, d - c); pg.rotateX(-Math.PI / 2); pg.translate((a + b) / 2, 0.05, (c + d) / 2); scene.add(new THREE.Mesh(pg, MAT.poolWater));
    for (const [u0, u1, w0, w1] of [[3.4, 44.6, -9, -8.4], [3.4, 44.6, -1.6, -1.0], [3.4, 4, -8.4, -1.6], [44, 44.6, -8.4, -1.6]]) L.box('concrete', u0, u1, -0.4, 0.45, w0, w1, C('#cbbfa8'), 2, true, 1, 'rail');
    addBox(a, b, c, d, -1, 0.6, 1, 'pond');
    for (const u of [12, 24, 36]) { const [x, z] = L.P(u, -5); const s = new THREE.ConeGeometry(0.45, 3.4, 10, 1, true); s.rotateX(Math.PI); s.translate(x, 1.5, z); batch('hrSpray', s); const s2 = new THREE.CylinderGeometry(0.06, 0.12, 3.4, 6, 1, true); s2.translate(x, 1.5, z); batch('hrSpray', s2); }
    for (let u = 6; u < 44; u += 3.3) { const [x, z] = L.P(u, -1.3 - (u % 2 ? 0.2 : 0)); addStatic('concrete', place(new THREE.DodecahedronGeometry(0.35 + (u % 3) * 0.08, 0), x, 0.25, z), C('#9a9284')); } }
  for (let u = 82; u < 122; u += 7) { const [x, z] = L.P(u, -4.6); addPalm(x, z, 1.15); }
  grassPatch(...L.aabb(80, 123, -8.6, -1.5));
  // ---- hotel towers (12-story Hotel Tower, newer East Tower) rising behind the casino
  building(934, 968, -427.5, -406, 44, 'stucco', C('#ecdfc7')); gb('metal').box(933.8, 968.2, 42.4, 44, -427.7, -405.8, GOLDC, 2, 2, 1 | 2 | 16 | 32);
  neonSign('HARD ROCK', '#ffd76a', 951, 39.6, -405.7, 17, 3.2, 0, { border: false, back: false }); AVIATION.push({ x: 951, y: 45, z: -416.5 });
  building(1006, 1046, -428, -404.5, 58, 'glass', C('#b8cfee')); gb('metal').box(1005.8, 1046.2, 56.2, 58, -428.2, -404.3, GOLDC, 2, 2, 1 | 2 | 16 | 32);
  neonSign('HARD ROCK', '#ffd76a', 1026, 53.4, -404.2, 21, 3.8, 0, { border: false, back: false }); neonSign('HARD ROCK', '#ffd76a', 1005.6, 53.4, -416.2, 16, 3.2, -Math.PI / 2, { border: false, back: false });
  AVIATION.push({ x: 1026, y: 59, z: -416 });
  // ---- interior (casino floor w 0..48, ceiling 7.8)
  const room = HR.room = room_(L, { id: 'hardrock', name: 'Seminole Hard Rock Casino', u0: T, u1: W - T, w0: T, w1: IN, y1: 8, ceil: 7.6, music: 'lounge', light: ['#ffd9a8', '#ff9fd0'], lights: [[0.15, 0.4], [0.5, 0.5], [0.72, 0.4], [0.9, 0.55]], lh: 6.2 });
  L.box('trim', T, W - T, 0, 8.2, IN, IN + 0.45, HR_WALL, 2, true);                         // partition to back-of-house + tower bases
  for (const [a, b] of [[0.6, W - 0.6]]) { L.box(nkey('#7a3cff'), a, b, 7.55, 7.62, T + 0.05, T + 0.12); L.box(nkey('#7a3cff'), a, b, 7.55, 7.62, IN - 0.12, IN - 0.05); }
  L.box(nkey('#d4a017'), T + 0.05, T + 0.12, 7.55, 7.62, T, IN); L.box(nkey('#d4a017'), W - T - 0.12, W - T - 0.05, 7.55, 7.62, T, IN);
  // entry plaza: marble inlay, memorabilia cases, crystal chandelier
  L.flat('paint', 50, 74, T, 15, 0.045, C('#e9e1d0'), 4); for (const w of [T + 0.1, 15]) L.flat('metal', 50, 74, w, w + 0.15, 0.05, GOLDC, 2); for (const u of [50, 73.85]) L.flat('metal', u, u + 0.15, T, 15, 0.05, GOLDC, 2);
  for (const [u, col] of [[51.2, '#c4161c'], [72.8, '#1d4fd8']]) { L.box('paint', u - 0.7, u + 0.7, 0, 0.9, 5.5, 8.5, C('#1a0f08'), 2, true); const [a, b, c, d] = L.aabb(u - 0.65, u + 0.65, 5.55, 8.45); batch('storeGlass', place(box(b - a, 2.2, d - c), (a + b) / 2, 2.0, (c + d) / 2));
    const [x, z] = L.P(u, 7); hrGuitar(x, 1.75, z, L.dir(u < 62 ? 1 : -1, 0), col); }
  { const [x, z] = L.P(62, 8); chandelier(x, 6.6, z, 1.7, ['#ffd166', '#ffffff', '#ff9a3c', '#9fd8ff']); }
  { const [x, z] = L.P(62, 0.9); paintSign('WELCOME TO SEMINOLE HARD ROCK · 21+ TO GAMBLE', '#ffd166', '#120d10', x, 5.2, z, 9, 0.6, L.dir(0, 1), { back: '#120d10' }); }
  // Center Bar island + progressive jackpot column
  bar(L, { along: 'u', s0: 54, s1: 70, c: 17, side: -1, item: 'drink', body: '#2a1a10', top: '#d4a017', glow: '#ff3e9a', label: 'Order at the Center Bar' });
  bar(L, { along: 'u', s0: 54, s1: 70, c: 27, side: 1, item: 'drink', body: '#2a1a10', top: '#d4a017', glow: '#ff3e9a', label: 'Order at the Center Bar' });
  bar(L, { along: 'w', s0: 18, s1: 26, c: 53.5, side: -1, item: 'drink', body: '#2a1a10', top: '#d4a017', glow: '#19d3ff', back: false, label: 'Order at the Center Bar' });
  bar(L, { along: 'w', s0: 18, s1: 26, c: 70.5, side: 1, item: 'drink', body: '#2a1a10', top: '#d4a017', glow: '#19d3ff', back: false, label: 'Order at the Center Bar', staff: false });
  L.box('trim', 61.3, 62.7, 0, 7.8, 21.3, 22.7, C('#1a0f08'), 2, true);
  for (let i = 0; i < 4; i++) { const yaw = L.out + i * Math.PI / 2, [cx, cz] = L.P(62, 22); const g = new THREE.PlaneGeometry(2.6, 0.65); g.translate(0, 0, 0.72); g.rotateY(yaw); g.translate(cx, 4.4, cz); batch('hrJack', g); }
  { const [sx, sz] = L.P(62, 21.25); neonSign('CENTER BAR', '#ff3e9a', sx, 2.6, sz, 1.3, 0.32, L.out, { border: false, back: false }); const [x, z] = L.P(62, 22); const ring = new THREE.TorusGeometry(6.2, 0.06, 6, 48); ring.rotateX(Math.PI / 2); ring.translate(x, 7.3, z); batch(nkey('#ff3e9a'), ring); }
  // slots: west wing banks
  const topSets = [['#ff2d6b', '#ffd166'], ['#3dff7a', '#19d3ff'], ['#ffd166', '#ff7a1a'], ['#19d3ff', '#7a3cff'], ['#ff3e3e', '#ffd166']];
  let th = 0; for (const w of [9, 17, 25, 33, 41]) for (const [u0, u1] of [[5, 21], [27, 45]]) { hrSlotBank(L, u0, u1, w, th % 6, true, topSets[th % 5]); th++; }
  for (const w of [13, 29, 37]) for (const u of [13, 36]) { const [x, z] = L.P(u, w); chandelier(x, 6.7, z, 0.7); }
  // table pit
  for (const w of [9, 19]) for (const u of [80, 88, 96]) hrBlackjack(L, u, w, false, room);
  hrRoulette(L, 82, 29.5, room); hrRoulette(L, 94, 29.5, room); hrCraps(L, 86, 40, room);
  { const [x, z] = L.P(88, 14); neonSign('TABLE GAMES', '#ffd166', x, 4.4, z, 5, 1.0, L.out, { two: true, border: false }); }
  // high limit room (west end of the north wall)
  hrBlackjack(L, 113.5, 33.2, true, room); { const [x, z] = L.P(113.5, 30.2); neonSign('HIGH LIMIT', '#c9a2ff', x, 3.2, z, 4, 0.8, L.dir(0, 1), { two: true, border: false }); }
  // hotel elevators, cashier cage, restaurants
  for (const [u0, u1, nm, price] of [[17, 31, 'HOTEL TOWER', 199], [89, 103, 'EAST TOWER', 249]]) {
    for (let k = 0; k < 4; k++) { const u = u0 + 1.5 + k * 3.2; L.box('metal', u - 0.85, u + 0.85, 0, 2.6, IN - 0.08, IN, C('#8a8f96')); L.box('metal', u - 0.95, u + 0.95, 2.6, 2.75, IN - 0.1, IN, GOLDC); }
    const [x, z] = L.P((u0 + u1) / 2, IN - 0.2); neonSign(nm + ' · ELEVATORS', '#ffd76a', x, 3.4, z, 6, 0.7, L.dir(0, -1), { border: false, back: false });
    const [ix, iz] = L.P((u0 + u1) / 2, IN - 1.6); INTERACT.push({ x: ix, y: 1, z: iz, r: 3.2, kind: 'hotel', label: `Book a ${nm === 'EAST TOWER' ? 'East Tower' : 'Hotel Tower'} Room & Rest ($${price})`, act: () => hrBookRoom(nm, price) });
  }
  L.box('trim', 55, 69, 0, 1.1, IN - 1.6, IN - 0.9, HR_BRONZE, 2, true); L.box('metal', 54.9, 69.1, 1.1, 1.16, IN - 1.7, IN - 0.8, GOLDC);
  for (let u = 55.3; u < 69; u += 0.7) L.box('metal', u - 0.025, u + 0.025, 1.16, 2.7, IN - 1.25, IN - 1.2, GOLDC); L.box('metal', 55, 69, 2.7, 2.8, IN - 1.3, IN - 1.15, GOLDC);
  { const [x, z] = L.P(62, IN - 0.2); paintSign('CASINO CAGE', '#ffd166', '#1b1612', x, 3.4, z, 5, 0.7, L.dir(0, -1), { back: '#1b1612', serif: true }); const [ix, iz] = L.P(62, IN - 2.6); INTERACT.push({ x: ix, y: 1, z: iz, r: 2.6, kind: 'casino', label: 'Casino Cage — Check Your Winnings', act: () => hrCage() }); const [cx, cz] = L.P(62, IN - 0.45); YB.npcs.push({ t: 'commuter', x: cx, z: cz, y: 0, b: { type: 'staff', yaw: L.dir(0, -1), club: room } }); }
  { const [x, z] = L.P(T + 0.05, 24); L.box('trim', T, T + 0.15, 0, 3.4, 20, 28, C('#2a160c')); paintSign('COUNCIL OAK', '#e8c27a', '#1b1612', x + 0.1, 4.1, z, 6, 0.8, L.dir(1, 0), { serif: true, sub: 'STEAKS & SEAFOOD', subColor: '#f2e6cc', back: '#1b1612' }); }
  { const [x, z] = L.P(41, IN - 0.2); L.box('trim', 37, 45, 0, 3.2, IN - 0.15, IN - 0.05, C('#5a3a20')); paintSign('CIPRESSO', '#f6ecd8', '#3a2c22', x, 3.8, z, 5, 0.7, L.dir(0, -1), { serif: true, sub: 'ITALIAN KITCHEN', subColor: '#e8c27a', back: '#3a2c22' }); }
  // L Bar lounge (north-east corner) + poker room
  bar(L, { along: 'u', s0: 108, s1: 121.5, c: 44.6, side: -1, item: 'drink', body: '#1a1418', top: '#c9a2ff', glow: '#c9a2ff', label: 'Order at L Bar' });
  { const [x, z] = L.P(114.7, IN - 0.2); neonSign('L BAR', '#c9a2ff', x, 4.2, z, 3, 0.8, L.dir(0, -1), { border: false, back: false }); }
  couch(L, 108, 113, 38.2, 0, '+w', '#3a1f4a'); couch(L, 115, 120, 38.2, 0, '+w', '#3a1f4a');
  rail(L, 104, 104.08, 6, 16.4, 0, 'glass', 2.4); rail(L, 104, 104.08, 18.8, 30, 0, 'glass', 2.4); rail(L, 104, 123.5, 30, 30.08, 0, 'glass', 2.4); rail(L, 104, 123.5, 5.92, 6, 0, 'glass', 2.4);
  { const [x, z] = L.P(104, 17.6); neonSign('POKER ROOM', '#19d3ff', x, 3.1, z, 4.2, 0.8, L.dir(-1, 0), { two: true, border: false }); }
  hrPokerTable(L, 110, 11.5, room); hrPokerTable(L, 117.5, 11.5, room); hrPokerTable(L, 113.5, 23.5, room);
  { const [ix, iz] = L.P(108, 17.6); INTERACT.push({ x: ix, y: 1, z: iz, r: 2.4, kind: 'casino', label: 'Sit In for Texas Hold’em ($50 buy-in)', act: () => hrPoker() }); }
  // rock decor on the walls: guitar displays
  for (const w of [10, 34]) { const [x, z] = L.P(W - T - 0.1, w); hrGuitar(x, 2.5, z, L.dir(-1, 0), mpick(['#ffd166', '#ff2d6b', '#19d3ff'])); }
  for (const u of [8, 116]) { const [x, z] = L.P(u, T + 0.12); hrGuitar(x, 2.6, z, L.dir(0, 1), mpick(['#c4161c', '#111111', '#f4f1ea'])); }
  // people: security at the door, walkers and a cocktail server on loops through the aisles
  for (const u of [56.5, 67.5]) { const [x, z] = L.P(u, 2.4); YB.npcs.push({ t: 'bouncer', x, z, y: 0, b: { type: 'staff', yaw: L.out, club: room } }); }
  const loop = pts => pts.map(([u, w]) => L.P(u, w));
  const loops = [loop([[3, 5], [47.5, 5], [47.5, 45.5], [3, 45.5]]), loop([[49, 14.5], [75, 14.5], [75, 29], [49, 29]]), loop([[49, 30], [75, 30], [75, 45.5], [49, 45.5]]), loop([[76, 4], [102, 4], [102, 45.5], [76, 45.5]])];
  loops.forEach((pts, i) => { for (let k = 0; k < 3; k++) { const p = pts[(k + i) % pts.length]; YB.npcs.push({ t: mpick(['tourist', 'local', 'clubgoer', 'commuter']), x: p[0], z: p[1], y: 0, b: { type: 'loop', pts, club: room } }); } });
  // ---- pool deck east of the casino (three pools, cabanas, palms)
  const PL = lot(1054, 1098, -428, -358, 's');
  const HRP = [[5, 25, 8, 24], [29, 39, 6, 34], [6, 12, 30, 36]];
  for (const [a, b, c, d] of rectHoles([0, 44, 0, 70], HRP.map(([u0, u1, w0, w1]) => [u0 - 0.6, u1 + 0.6, w0 - 0.6, w1 + 0.6]))) PL.flat('wood', a, b, c, d, 0.04, C('#d9c7b0'), 3);
  room_(PL, { id: 'hrPool', name: 'Seminole Hard Rock · Pool', outdoor: true, music: 'tileo', light: ['#ffd9a8', '#a8e8ff'] });
  for (const [u0, u1, w0, w1] of HRP) {
    const [a, b, c, d] = PL.aabb(u0, u1, w0, w1); const pg = new THREE.PlaneGeometry(b - a, d - c); pg.rotateX(-Math.PI / 2); pg.translate((a + b) / 2, 0.06, (c + d) / 2); scene.add(new THREE.Mesh(pg, MAT.poolWater));
    for (const [p0, p1, q0, q1] of [[u0 - 0.6, u1 + 0.6, w0 - 0.6, w0], [u0 - 0.6, u1 + 0.6, w1, w1 + 0.6], [u0 - 0.6, u0, w0, w1], [u1, u1 + 0.6, w0, w1]]) PL.box('concrete', p0, p1, -0.6, 0.1, q0, q1, C('#f2efe8'), 2);
    gb('trim').box(a, b, -0.6, -0.55, c, d, C('#3fb7c9')); addBox(a, b, c, d, -1, 0.6, 1, 'pool');
    for (let u = u0 + 1; u < u1 - 0.5; u += 2.3) { const [x, z] = PL.P(u, w0 - 3); const s = addSeat('lounger', x, z, PL.dir(0, 1), 0.35); if (Math.random() < 0.35) YB.npcs.push({ t: 'beach', x, z, y: 0, b: { type: 'sitter', seat: s } }); }
  }
  for (const w of [44, 52, 60]) { const [x, z] = PL.P(36, w), g = gb('trim'); g.box(x - 2.4, x + 2.4, 3.1, 3.3, z - 2.4, z + 2.4, C('#f7f3ea')); for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) g.box(x + sx - 0.08, x + sx + 0.08, 0, 3.1, z + sz - 0.08, z + sz + 0.08, C('#e0d6c2')); addSeat('couch', x, z, PL.out, 0.42, { label: 'Lounge in a Cabana' }); }
  for (const [u, w] of [[2, 2], [42, 2], [2, 40], [2, 60], [20, 40], [20, 66], [42, 66], [28, 50]]) { const [x, z] = PL.P(u, w); addPalm(x, z, 1.1); }
  rail(PL, 0, 44, -0.1, 0, 0, 'glass', 1.2); rail(PL, 44, 44.1, 0, 70, 0, 'glass', 1.2); rail(PL, 0, 44, 70, 70.1, 0, 'glass', 1.2);
  { const [x, z] = PL.P(22, -0.2); paintSign('POOL · CABANAS · HOTEL GUESTS', '#ffffff', '#0f6f86', x, 2.0, z, 6, 0.6, PL.out, { back: '#0f6f86' }); }
  // ---- roadside pylon sign at I-4 (two-sided, faces traffic both ways)
  { const x = 1051.5, z = -350.5; for (const dz of [-1.1, 1.1]) addStatic('metal', place(box(0.6, 18, 0.6), x, 9, z + dz), HR_BRONZE); addBox(x - 0.4, x + 0.4, z - 1.5, z + 1.5, -1, 18, 7, 'sign');
    gb('trim').box(x - 0.5, x + 0.5, 9, 18.6, z - 2.9, z + 2.9, C('#1b1612'));
    for (const s of [-1, 1]) { const yaw = s > 0 ? Math.PI / 2 : -Math.PI / 2; neonSign('SEMINOLE', '#ffd76a', x + s * 0.52, 17.2, z, 5.2, 1.4, yaw, { border: false, back: false }); neonSign('HARD ROCK', '#ffffff', x + s * 0.52, 15.5, z, 5.4, 1.6, yaw, { border: false, back: false });
      neonSign('HOTEL & CASINO', '#ffd76a', x + s * 0.52, 14.1, z, 5.2, 0.8, yaw, { border: false, back: false });
      const g = new THREE.PlaneGeometry(5.4, 3.4); g.rotateY(yaw); g.translate(x + s * 0.53, 11.2, z); batch('hrMarq', g); } }
  // ---- south of I-4: self-parking garage + Hard Rock Event Center
  { const x0 = 922, x1 = 986, z0 = -328, z1 = -264, g = gb('concrete'), col = C('#c4beb2');
    for (let l = 1; l <= 4; l++) { const y = l * 3.1; g.box(x0, x1, y - 0.35, y, z0, z1, col, 4); g.box(x0, x1, y, y + 1.0, z0, z0 + 0.25, col, 3); g.box(x0, x1, y, y + 1.0, z1 - 0.25, z1, col, 3); g.box(x0, x0 + 0.25, y, y + 1.0, z0, z1, col, 3); g.box(x1 - 0.25, x1, y, y + 1.0, z0, z1, col, 3); }
    for (let x = x0 + 0.5; x <= x1; x += 15.75) for (let z = z0 + 0.5; z <= z1; z += 15.75) g.box(x - 0.35, x + 0.35, 0, 12.4, z - 0.35, z + 0.35, col, 3);
    g.box(x0, x1, 0, 0.03, z0, z1, C('#8d8a84'), 4); addBox(x0, x1, z0, z1, -1, 13.5, 7, 'building'); BUILDINGS.push({ x0, x1, z0, z1, h: 13.4, kind: 'venue' });
    paintSign('SELF PARKING', '#ffffff', '#1d3b6b', 954, 4.8, z0 - 0.15, 8, 1.1, Math.PI, { back: '#1d3b6b' }); neonSign('P', '#19d3ff', 940, 9.2, z0 - 0.3, 1.6, 1.6, Math.PI, { border: true }); }
  { const EL = lot(994, 1050, -328, -264, 'n'), EW = 56, ED = 64;
    EL.box('trim', 0, EW, 0, 18, 0.6, ED, C('#1e1a22'), 3, true); EL.box('roof', -0.2, EW + 0.2, 18, 18.4, 0.4, ED + 0.2, C('#6d6f74'), 8);
    EL.box('glass', 14, 42, 0.3, 4.6, 0.4, 0.6, C('#9fc3e6'), 6); EL.box('trim', 10, 46, 5.2, 5.8, -5, 0.6, C('#2b2522')); EL.box(nkey('#ff3e9a'), 11, 45, 5.18, 5.2, -4.6, 0.4);
    for (const u of [11, 28, 45]) EL.box('metal', u - 0.25, u + 0.25, 0, 5.2, -4.8, -4.3, HR_BRONZE, 2, true);
    { const [x, z] = EL.P(28, -0.05); const g = new THREE.PlaneGeometry(30, 7.5); g.rotateY(EL.out); g.translate(x, 11.2, z); batch('hrMarq', g); neonSign('HARD ROCK EVENT CENTER', '#9fe8ff', x, 16.3, z, 26, 2.0, EL.out, { border: false, back: false }); }
    BUILDINGS.push({ ...EL.rect(0, EW, 0, ED), h: 18, kind: 'club' });
    const [ix, iz] = EL.P(28, -2.5); INTERACT.push({ x: ix, y: 1, z: iz, r: 4, kind: 'show', label: 'Catch a Show at the Event Center ($75)', act: () => hrShow() });
    venue({ id: 'hrevent', name: 'Hard Rock Event Center', addr: 'Seminole Hard Rock Tampa · concerts & comedy', cat: 'music', icon: '🎤', color: '#ff3e9a', rect: EL.rect(0, EW, 0, ED), h: 18, door: doorPt(EL, 28, 3.2), blurb: 'The resort’s concert hall: touring acts, comedy and fight nights.' }); }
  // landscaping east of Orient Rd + I-4 frontage palms
  grassPatch(1070, 1098, -330, -260); for (const [x, z] of [[1076, -320], [1090, -300], [1078, -280], [1092, -268], [930, -334.5], [990, -334.5], [1046, -334.5]]) addPalm(x, z, 1.1);
  venue({ id: 'hardrock', name: 'Seminole Hard Rock Hotel & Casino', addr: '5223 N Orient Rd · off I-4, east of Ybor', cat: 'casino', icon: '🎰', color: '#d4a017', rect: L.rect(0, W, -9, D), h: 13, door: doorPt(L, 62, 4.5),
    blurb: 'One of the largest casinos in the U.S.: 245,000 sq ft of slots and table games, a poker room, the Center Bar, L Bar, two hotel towers and pools.' });
}
/** room() with a y1 override (room() hard-codes y1 999). */
function room_(L, o) { const r = room(L, o); if (o.y1 !== undefined) r.y1 = o.y1; return r; }

/* ---------- resort activities ---------- */
function hrBookRoom(tower, price) {
  if (!pay(price, 'a room')) return;
  fadeOut(() => { const morning = G.time > 4 && G.time < 16; G.time = morning ? 20.5 : 9.5; if (!morning) G.day++; player.health = 100; player.stamina = 100; updateEnvMap(true);
    notify('Seminole Hard Rock', `Slept in a ${tower === 'EAST TOWER' ? 'East Tower' : 'Hotel Tower'} room. Woke at ${fmtTime(G.time)} — fully recharged.`, '#d4a017'); fadeIn(); });
}
function hrCage() {
  casinoDay(); const up = CASINO.net >= 0, d = CASINO.dayNet;
  notify('Casino Cage', `Today: ${d >= 0 ? '+' : '−'}${fmtMoney(Math.abs(d))} · All-time: ${up ? '+' : '−'}${fmtMoney(Math.abs(CASINO.net))} · Biggest hit ${fmtMoney(CASINO.biggest)} · Rock & Reels progressive $${Math.floor(CASINO.jackpot).toLocaleString()}`, '#d4a017'); AUDIO.tap();
}
function hrShow() {
  if (!pay(75, 'a ticket')) return; const show = HR_SHOWS[HR.msg % HR_SHOWS.length];
  fadeOut(() => { G.time = (G.time + 2.5) % 24; lifeMood(12); G.fame += 1; updateEnvMap(true); notify('Hard Rock Event Center', `Caught “${show.split(' · ')[0]}” — the room was electric. +1 fame`, '#ff3e9a'); fadeIn(); AUDIO.cheer(0.6); });
}
function hrPoker() {
  if (!pay(50, 'the poker buy-in')) return; casinoDay(); CASINO.net -= 50; CASINO.dayNet -= 50; AUDIO.click(0.1, 700);
  setTimeout(() => { const r = Math.random(), cash = r < 0.42 ? 0 : r < 0.75 ? 20 + (Math.random() * 40 | 0) : r < 0.95 ? 70 + (Math.random() * 90 | 0) : 200 + (Math.random() * 250 | 0);
    if (cash) { G.money += cash; CASINO.net += cash; CASINO.dayNet += cash; AUDIO.cash(); }
    const net = cash - 50; notify('Poker Room', net > 0 ? `Raked a pot with ${mpick(['pocket kings', 'a rivered flush', 'trip sevens', 'a bluff on the river'])} — up ${fmtMoney(net)}.` : net === -50 ? `Busted out: ${mpick(['aces cracked by a flush', 'top pair, bad kicker', 'a cold deck'])}.` : `Cashed out ${fmtMoney(cash)} (${fmtMoney(-net)} down).`, net > 0 ? '#3dff7a' : '#ffb347');
    lifeMood(net > 0 ? 6 : -2); }, 1600);
}
