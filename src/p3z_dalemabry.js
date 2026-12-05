
/* =====================================================================================
   7e. N DALE MABRY HWY — Tampa's strip-club mile (West Tampa, just north of Kennedy Blvd)
       Researched (2026): three famous clubs face each other on the 2000–2300 blocks of N Dale Mabry —
       · Mons Venus, 2040 N Dale Mabry (west side) — the "world famous" club Joe Redner opened in the
         early '80s; full-nude rules mean no alcohol, so it runs a juice bar. Open until the small hours.
       · 2001 Odyssey, 2309 N Dale Mabry (east side, across the street) — a squat purple-and-white building
         with a 1960s Futuro house ("the spaceship") on the roof since 1971; the saucer is the VIP room
         (~$200 for 15 minutes). Space theme inside, juice bar.
       · Scores Tampa, 2310 N Dale Mabry (west side) — gentlemen's club + prime steakhouse, full bar, DJ.
       Signage is plain lettering (no logos). Dancers wear bikinis / lingerie sets; private dances and the
       VIP rooms happen off-screen (fade to black).
   ===================================================================================== */
const DM = { blocks: [], beamMats: [], ufoMats: [], rain: [], t: 0, rooms: {}, billGeo: null, _o: null };
const DM_NAMES = ['Diamond', 'Nova', 'Jade', 'Raven', 'Star', 'Mercedes', 'Kiki', 'Luna', 'Paris', 'Cinnamon', 'Sky', 'Remy', 'Bella', 'Chanel', 'Essence', 'Lexi'];
/** Called from the Westshore block loop: just remembers the two strip blocks (built later, after the sign atlas exists). */
function buildDaleMabry(i, x0, x1, z0, z1) { DM.blocks[i] = [x0, x1, z0, z1]; }

function dmMaterials() {
  const S = o => new THREE.MeshStandardMaterial(o);
  // 2001 Odyssey star-field ceiling: deep purple nebula + stars (emissive)
  { const c = cnv(512, 512), x = c.getContext('2d'), r = mulberry32(2309);
    x.fillStyle = '#05021a'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7; i++) { const cx = r() * 512, cy = r() * 512, rad = 60 + r() * 140, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, ['rgba(140,60,255,0.35)', 'rgba(255,60,200,0.25)', 'rgba(60,160,255,0.25)'][i % 3]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }
    for (let i = 0; i < 520; i++) { const b = r(); x.fillStyle = b < 0.08 ? '#9fe8ff' : b < 0.16 ? '#ffd6f5' : '#ffffff'; const s = b < 0.04 ? 3 : b < 0.3 ? 2 : 1; x.fillRect(r() * 512, r() * 512, s, s); }
    MAT.dmStars = S({ color: 0x000000, emissive: 0xffffff, emissiveMap: texFrom(c), emissiveIntensity: 1.3, roughness: 0.9 }); }
  MAT.dmMirror = S({ color: 0xb8c0d0, metalness: 1, roughness: 0.06 });
  MAT.dmStage = S({ color: 0x0c0c10, metalness: 0.5, roughness: 0.12 });
  MAT.dmChrome = S({ color: 0xf2f2f6, metalness: 1, roughness: 0.1 });
  MAT.dmUfo = S({ color: 0xeef0f4, metalness: 0.3, roughness: 0.32 });
  MAT.dmUfoWin = S({ color: 0x0a0a14, emissive: 0x7a3cff, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.1 });
  MAT.dmVelvet = S({ color: 0x6e0b1e, roughness: 0.95, vertexColors: true });
  // stage light beams: additive cones, one material per club so each can pulse with the music
  for (const col of ['#ff2d95', '#7a3cff', '#d4a017']) { const m = new THREE.MeshBasicMaterial({ color: C(col), transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); DM.beamMats.push(m); MAT['dmBeam' + DM.beamMats.length] = m; }
  // the Futuro's rim lights: three chase groups
  for (const col of ['#ff3e3e', '#3dff7a', '#19d3ff']) { const m = S({ color: 0x000000, emissive: C(col), emissiveIntensity: 2 }); DM.ufoMats.push(m); MAT['dmUfoL' + DM.ufoMats.length] = m; }
  // a dollar bill (both sides)
  { const c = cnv(128, 56), x = c.getContext('2d'); x.fillStyle = '#cfdcc0'; x.fillRect(0, 0, 128, 56); x.strokeStyle = '#3c6a3a'; x.lineWidth = 4; x.strokeRect(3, 3, 122, 50);
    x.fillStyle = '#3c6a3a'; x.beginPath(); x.ellipse(64, 28, 15, 18, 0, 0, TAU); x.fill(); x.fillStyle = '#cfdcc0'; x.font = '900 22px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 64, 29);
    x.fillStyle = '#3c6a3a'; x.font = '800 14px Georgia, serif'; x.fillText('100', 20, 15); x.fillText('100', 108, 43);
    MAT.dmBill = S({ map: texFrom(c, { clamp: true }), side: THREE.DoubleSide, roughness: 0.85 }); }
  DM.billGeo = new THREE.PlaneGeometry(0.16, 0.07); DM.billGeo.rotateX(-Math.PI / 2);
  DM._o = new THREE.Object3D();
}

/* ---------- interior kit ---------- */
/** Stool + seat; `npc` seats are NPC-only (no interaction prompt). */
function dmStool(x, z, yaw, label, npc) {
  addStatic('metal', place(cyl(0.21, 0.21, 0.07, 12), x, 0.76, z), C('#2a1020')); addStatic('metal', place(cyl(0.035, 0.05, 0.74, 6), x, 0.37, z), C('#aaa'));
  const s = addSeat('stool', x, z, yaw, 0.36, { label: label || 'Sit at the Stage Rail' }); if (npc) INTERACT.pop(); return s;
}
/** Stage light: fixture on the ceiling + an additive cone of light onto the stage. */
function dmBeam(x, z, yTop, yBot, r, mat) {
  addStatic('metal', place(cyl(0.16, 0.12, 0.3, 10), x, yTop - 0.15, z), C('#1a1a1e'));
  const h = yTop - 0.3 - yBot, g = new THREE.ConeGeometry(r, h, 18, 1, true); g.translate(x, yBot + h / 2, z); batch(mat, g);
}
/**
 * Raised stage with chrome poles, LED edge, a tip rail with stools on the audience (w0) side, light cones and
 * pole dancers. rect u0..u1 × w0..w1; poles [[u,w],...]. Registers room.stage (used by the cash effects).
 */
function dmStage(L, o) {
  const { u0, u1, w0, w1, y = 0.85, poles = [], led = '#ff2d95', room, ceil = 5, beam = 'dmBeam1', rail = true, npcEvery = 2, round = null } = o;
  if (round) {   // round satellite stage: [u, w, radius]
    const [uc, wc, rad] = round, [x, z] = L.P(uc, wc);
    addStatic('trim', place(cyl(rad, rad, y - 0.06, 28), x, (y - 0.06) / 2, z), C('#121216')); batch('dmStage', place(cyl(rad, rad, 0.06, 28), x, y - 0.03, z));
    batch(nkey(led), place(new THREE.TorusGeometry(rad + 0.01, 0.025, 6, 40), x, y - 0.1, z, Math.PI / 2)); addCircle(x, z, rad, -1, y, 7, 'stage');
    batch('dmChrome', place(cyl(0.025, 0.025, ceil - y, 12), x, y + (ceil - y) / 2, z)); batch('dmChrome', place(cyl(0.12, 0.12, 0.03, 16), x, y + 0.015, z));
    dmBeam(x, z, ceil, y, rad * 0.9, beam);
    YB.npcs.push({ t: 'showgirl', x, z, y, b: { type: 'pole', cx: x, cz: z, r: 0.42, y, club: room } });
    if (room) room.stages = (room.stages || []).concat([{ x, z, y, r: rad * 0.8 }]);
    return;
  }
  L.box('trim', u0, u1, 0, y - 0.06, w0, w1, C('#121216'), 2, true, 7, 'stage');
  L.box('dmStage', u0, u1, y - 0.06, y, w0, w1);
  L.box(nkey(led), u0 - 0.02, u1 + 0.02, y - 0.13, y - 0.07, w0 - 0.02, w1 + 0.02);
  for (const [pu, pw] of poles) { const [x, z] = L.P(pu, pw);
    batch('dmChrome', place(cyl(0.025, 0.025, ceil - y, 12), x, y + (ceil - y) / 2, z)); batch('dmChrome', place(cyl(0.12, 0.12, 0.03, 16), x, y + 0.015, z)); batch('dmChrome', place(cyl(0.08, 0.08, 0.05, 12), x, ceil - 0.03, z));
    dmBeam(x, z, ceil, y, 1.05, beam);
    YB.npcs.push({ t: 'showgirl', x, z, y, b: { type: 'pole', cx: x, cz: z, r: 0.42, y, club: room } }); }
  // a dancer working the front of the stage between the poles
  if (poles.length >= 2) { const pu = (poles[0][0] + poles[1][0]) / 2, [x, z] = L.P(pu, w0 + 0.9), [fx, fz] = L.P(pu, w0 - 4);
    YB.npcs.push({ t: 'showgirl', x, z, y, b: { type: 'dance', club: { standX: fx, standZ: fz }, yaw: L.dir(0, -1) } }); }
  if (rail) {
    L.box('trim', u0, u1, 0, 0.98, w0 - 0.42, w0, C('#1a1016'), 2, true, 7, 'rail'); L.box('metal', u0 - 0.04, u1 + 0.04, 0.98, 1.03, w0 - 0.5, w0 + 0.02, GOLDC);
    let k = 0; for (let u = u0 + 0.7; u < u1 - 0.4; u += 1.2, k++) { const [x, z] = L.P(u, w0 - 1.05), s = dmStool(x, z, L.dir(0, 1), 'Sit at the Stage Rail', k % 2 === 1);
      if (k % npcEvery === 0 && room) YB.npcs.push({ t: mpick(['local', 'clubgoer', 'commuter', 'tourist']), x, z, y: 0, b: { type: 'sitter', seat: s, club: room } }); }
  }
  if (room) { const [x, z] = L.P((u0 + u1) / 2, (w0 + w1) / 2); room.stage = { x, z, y, r: Math.min(u1 - u0, w1 - w0) * 0.42 };
    room.stages = (room.stages || []).concat([room.stage]);
    const [tx, tz] = L.P((u0 + u1) / 2 - (u1 - u0) * 0.25, w0 - 1.6), [rx, rz] = L.P((u0 + u1) / 2 + (u1 - u0) * 0.25, w0 - 1.6);
    INTERACT.push({ x: tx, y: 1, z: tz, r: 1.9, kind: 'club', label: 'Tip the Dancers ($20)', act: () => dmTip(room) });
    INTERACT.push({ x: rx, y: 1, z: rz, r: 1.9, kind: 'club', label: 'Make It Rain on the Stage ($200)', act: () => dmRain(room) }); }
}
/** Curtained VIP booths along a wall (local u run at depth w, opening toward -w). */
function dmVipBooths(L, u0, u1, w, n, room, price, label) {
  const step = (u1 - u0) / n;
  for (let i = 0; i <= n; i++) L.box('trim', u0 + i * step - 0.08, u0 + i * step + 0.08, 0, 2.7, w, w + 2.2, C('#140a10'), 2, true);
  for (let i = 0; i < n; i++) { const a = u0 + i * step + 0.1, b = a + step - 0.2;
    for (let u = a; u < b - 0.01; u += 0.3) L.box('dmVelvet', u, Math.min(b, u + 0.3), 0.05, 2.6, w - 0.06 + ((u - a) / 0.3 % 2 < 1 ? 0 : 0.05), w + 0.02 + ((u - a) / 0.3 % 2 < 1 ? 0 : 0.05), C(i % 2 ? '#7a0c22' : '#5e0a1a'));
    L.box(nkey('#ff2d95'), a, b, 2.62, 2.68, w - 0.1, w + 0.05); }
  L.col(u0, u1, 0, 2.7, w - 0.1, w + 2.2, 7, 'wall');
  L.box('trim', u0, u1, 2.7, 2.8, w - 0.15, w + 2.2, C('#140a10'));
  const [x, z] = L.P((u0 + u1) / 2, w - 0.05); neonSign('VIP', '#ff2d95', x, 3.25, z, 1.6, 0.55, L.dir(0, -1), { border: false, back: false });
  const [ix, iz] = L.P((u0 + u1) / 2, w - 1.4); INTERACT.push({ x: ix, y: 1, z: iz, r: Math.max(2.2, (u1 - u0) / 2), kind: 'club', label: `${label} ($${price})`, act: () => dmPrivate(room, price) });
}
/** Small DJ booth (decor + a resident DJ NPC). */
function dmDJ(L, u, w, face, name, col, room) {
  L.box('trim', u - 1.3, u + 1.3, 0, 1.1, w - 0.45, w + 0.45, C('#121216'), 2, true, 7, 'booth'); L.box(nkey(col), u - 1.32, u + 1.32, 0.9, 0.95, w - 0.47, w + 0.47);
  for (const k of [-1, 1]) { const [x, z] = L.P(u + k * 0.6, w); addStatic('trim', place(cyl(0.2, 0.2, 0.05, 18), x, 1.13, z), C('#222')); }
  const [nx, nz] = L.P(u, w - 0.47 * face); neonSign(name, col, nx, 0.55, nz, 1.9, 0.35, L.dir(0, -face), { border: false, back: false });
  const [sx, sz] = L.P(u, w + 0.95 * face); YB.npcs.push({ t: 'clubgoer', x: sx, z: sz, y: 0, b: { type: 'staff', yaw: L.dir(0, -face), club: room } });
}
/** Roadside pylon sign: two posts + a two-sided neon cabinet facing north/south traffic. */
function dmPylon(x, z, h, lines) {
  for (const dx of [-0.9, 0.9]) addStatic('metal', place(box(0.32, h, 0.32), x + dx, h / 2, z), C('#2a2a30'));
  addBox(x - 1.1, x + 1.1, z - 0.3, z + 0.3, -1, h, 7, 'sign');
  const top = h + lines.length * 0.9 + 0.5; gb('trim').box(x - 2.3, x + 2.3, h, top, z - 0.28, z + 0.28, C('#141218'));
  lines.forEach(([t, col, w, hh], i) => { const y = top - 0.55 - i * 0.95; for (const yaw of [0, Math.PI]) neonSign(t, col, x, y, z + (yaw ? -0.3 : 0.3), w || 4.2, hh || 0.8, yaw, { border: false, back: false }); });
}
/** Front parking: asphalt + stalls (free spaces with parked cars) along the facade, cars nose-in. */
function dmParking(L, u0, u1, wNear, wFar) {
  L.flat('asphalt', u0, u1, wFar, wNear, 0.05, WHITE, 12); const mk = gb('marking'), lc = C('#f4f4f0'), car = L.dir(0, 1);
  for (let u = u0 + 1.4; u < u1 - 1.3; u += 2.8) { const [x, z] = L.P(u + 1.4, (wNear + wFar) / 2 + 1); if (u + 2.8 < u1 - 0.5) addSpot(x, z, car, 'dalemabry', 'free', 0);
    const [a, b, c, d] = L.aabb(u - 0.06, u + 0.06, wFar + 1.2, wNear - 0.3); mk.flat(a, b, c, d, 0.065, lc); }
}

/* ---------- the strip ---------- */
function buildDaleMabryClubs() {
  if (!DM.blocks[0] || !DM.blocks[1]) return; dmMaterials();
  const [wx0, wx1, wz0, wz1] = DM.blocks[0], [ex0, ex1, ez0, ez1] = DM.blocks[1];
  // ===== Mons Venus — 2040 N Dale Mabry (west side, south end) =====
  { const L = lot(wx1 - 30, wx1 - 10, wz1 - 30, wz1 - 4, 'e'), W = L.W, D = L.D, h = 5.6, T = 0.45, PINK = C('#f1c6d8');
    shell(L, { h, T, key: 'trim', col: PINK, inCol: C('#2a0f1e'), floorKey: 'trim', floorCol: C('#1a0d14'), ceil: '#0e070b', parapet: 0.7, cornice: false, kind: 'club',
      ops: [{ u0: 11, u1: 13.4, type: 'door', top: 3.0, frame: '#d4a017' }] });
    L.box('trim', -0.2, W + 0.2, h - 1.3, h - 1.0, -0.3, 0.05, C('#141016')); L.box(nkey('#ff2d95'), -0.2, W + 0.2, h - 1.04, h - 0.98, -0.32, -0.28);
    L.box('trim', 10, 14.4, 3.0, 3.25, -1.8, 0, C('#141016')); L.box(nkey('#ffd6f5'), 10.1, 14.3, 2.98, 3.0, -1.7, -0.1);
    { const [x, z] = L.P(W / 2, -0.33); neonSign('MONS VENUS', '#ff2d95', x, 4.15, z, 9.5, 1.5, L.out, { border: false, back: false }); }
    { const [x, z] = L.P(5.5, -0.33); neonSign('WORLD FAMOUS', '#ffd6f5', x, 2.4, z, 4.6, 0.6, L.out, { border: false, back: false }); }
    { const [x, z] = L.P(19.5, -0.33); paintSign('21+ · ID REQUIRED', '#ffffff', '#141016', x, 2.4, z, 3.4, 0.45, L.out, { back: '#141016' }); }
    const room = DM.rooms.monsvenus = room_(L, { id: 'monsvenus', name: 'Mons Venus', u0: T, u1: W - T, w0: T, w1: D - T, y1: h, ceil: h - 0.4, music: 'rnb', light: ['#ff2d95', '#a63cff'], lights: [[0.5, 0.65], [0.2, 0.35], [0.8, 0.35]], lh: 3.6 });
    dmStage(L, { u0: 8, u1: 18, w0: 11, w1: 16, poles: [[10.5, 13.5], [15.5, 13.5]], led: '#ff2d95', room, ceil: h - 0.4, beam: 'dmBeam1' });
    L.box('dmMirror', 6.5, 18.2, 0.9, 4.6, D - T - 0.08, D - T);
    bar(L, { along: 'w', s0: 5, s1: 12, c: 2.9, side: 1, item: 'soda', body: '#1a0d14', top: '#ff2d95', glow: '#ff2d95', bottles: false, label: `Juice Bar — Sodas & Energy Drinks ($${SHOP.soda[1]})`, staffType: 'clubgoer' });
    { const [x, z] = L.P(2.9, 8.5); neonSign('JUICE BAR', '#3dff7a', x - 0.0, 3.6, z, 2.6, 0.55, L.dir(1, 0), { two: true, border: false }); }
    dmVipBooths(L, 18.5, W - T - 0.2, D - T - 2.3, 3, room, 40, 'Private Dance in a VIP Booth');
    dmDJ(L, 22.5, 3.5, -1, 'DJ', '#a63cff', room);
    couch(L, 1.5, 7.5, 1.3, 0, '+w', '#4a0f2a'); couch(L, 15.5, 20.5, 1.3, 0, '+w', '#4a0f2a');
    for (const [u, w] of [[9.5, 6.6], [16.5, 6.6]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#1a1016', '#2a1a22', true); }
    { const [x, z] = L.P(12.2, 1.6); YB.npcs.push({ t: 'bouncer', x, z, y: 0, b: { type: 'staff', yaw: L.out, club: room } }); }
    { const pts = [[5, 4.4], [21, 4.4], [21, 8.8], [5, 8.8]].map(([u, w]) => L.P(u, w)); YB.npcs.push({ t: 'showgirl', x: pts[0][0], z: pts[0][1], y: 0, b: { type: 'loop', pts, club: room } }); }
    dmParking(L, 0.5, W - 0.5, -0.8, -(wx1 - L.x1) + 0.2);
    dmPylon(wx1 - 1.2, L.z0 + 3, 6.5, [['MONS VENUS', '#ff2d95', 4.2, 0.85], ['WORLD FAMOUS', '#ffd6f5', 3.6, 0.6]]);
    venue({ id: 'monsvenus', name: 'Mons Venus', addr: '2040 N Dale Mabry Hwy', cat: 'club', icon: '💃', color: '#ff2d95', rect: L.rect(0, W, -10, D), h, door: doorPt(L, 12.2, 3.2),
      blurb: 'The “world famous” Dale Mabry club, open since the early ’80s. Juice bar only — no alcohol — and it stays open until the small hours.' });
  }
  // ===== Scores Tampa — 2310 N Dale Mabry (west side, north end) =====
  { const L = lot(wx1 - 32, wx1 - 10, wz0 + 3, wz0 + 58, 'e'), W = L.W, D = L.D, h = 7, T = 0.45, BLACK = C('#16141a');
    shell(L, { h, T, key: 'trim', col: BLACK, inCol: C('#1a1418'), floorKey: 'trim', floorCol: C('#221a12'), ceil: '#0c0a0c', parapet: 0.8, cornice: false, kind: 'club',
      ops: [{ u0: 26, u1: 29.5, type: 'door', top: 3.4, frame: '#d4a017' }] });
    for (const u of [0.5, 9, 18, 37, 46, 54.5]) L.box('metal', u - 0.12, u + 0.12, 0, h + 0.8, -0.12, 0.05, GOLDC);
    L.box('trim', 24.5, 31, 3.6, 3.9, -2.6, 0, C('#0e0c10')); L.box(nkey('#ffd76a'), 24.6, 30.9, 3.58, 3.6, -2.5, -0.1);
    for (const u of [24.8, 30.7]) L.box('metal', u - 0.08, u + 0.08, 0, 3.6, -2.5, -2.34, GOLDC, 2, true);
    { const [x, z] = L.P(27.75, -0.15); neonSign('SCORES', '#ffd76a', x, 5.5, z, 9, 1.9, L.out, { border: false, back: false }); }
    { const [x, z] = L.P(27.75, -0.15); neonSign("GENTLEMEN'S CLUB · PRIME STEAKHOUSE", '#ffffff', x, 4.25, z, 10, 0.6, L.out, { border: false, back: false }); }
    const rig = djRig(L, { u: 47.5, w: 19, s: -1, ch: h - 0.6, name: 'SCORES', color: '#ffd76a', light: ['#ffd76a', '#ff2d95'], crowdSpan: 4, crowdW: 3, music: 'hiphop', noDance: true, gap: 2 });
    const room = DM.rooms.scores = djClub(L, 'scores', rig, L.rect(T, W - T, T, D - T), { nCrowd: 0, ceil: h - 0.4, y1: h, short: 'Scores' });
    room.name = 'Scores Tampa'; room.light = ['#ffd9a8', '#ff2d95'];
    dmStage(L, { u0: 20, u1: 36, w0: 14, w1: 19.5, poles: [[23, 16.75], [28, 16.75], [33, 16.75]], led: '#ffd76a', room, ceil: h - 0.4, beam: 'dmBeam3' });
    dmStage(L, { round: [16.5, 8.5, 1.5], led: '#ff2d95', room, ceil: h - 0.4, beam: 'dmBeam1' });
    dmStage(L, { round: [39.5, 8.5, 1.5], led: '#ff2d95', room, ceil: h - 0.4, beam: 'dmBeam1' });
    L.box('dmMirror', 19.5, 36.5, 1.0, 5.6, D - T - 0.08, D - T);
    bar(L, { along: 'u', s0: 42, s1: 53, c: 4.3, side: 1, item: 'drink', body: '#141016', top: '#d4a017', glow: '#ffd76a', label: 'Order at the Bar' });
    // Prime Steakhouse: white-tablecloth dining room behind a low wall on the south side
    L.box('trim', 12.2, 12.5, 0, 1.2, T, 11, C('#2a1a12'), 2, true); L.box('trim', 12.2, 12.5, 0, 1.2, 14, D - T, C('#2a1a12'), 2, true); L.box('metal', 12.15, 12.55, 1.2, 1.25, T, D - T, GOLDC);
    for (const [u, w] of [[3.5, 4], [8.5, 4], [3.5, 10], [8.5, 10], [3.5, 16], [8.5, 16]]) { const [x, z] = L.P(u, w);
      addStatic('paint', place(cyl(0.62, 0.62, 0.05, 20), x, 0.76, z), C('#f6f3ec')); addStatic('paint', place(cyl(0.64, 0.6, 0.3, 20, 1, true), x, 0.6, z), C('#f6f3ec'));
      addStatic('metal', place(cyl(0.05, 0.08, 0.72, 8), x, 0.36, z), C('#2a1a12')); batch('bulb', place(new THREE.SphereGeometry(0.035, 6, 4), x, 0.84, z)); addCircle(x, z, 0.66, -1, 0.8, 1, 'table');
      for (const a of [0, Math.PI]) { const cx = x + Math.sin(a + L.out) * 0.95, cz = z + Math.cos(a + L.out) * 0.95; addStatic('paint', place(box(0.48, 0.08, 0.46), cx, 0.46, cz, 0, a + L.out), C('#3a1f14')); addStatic('paint', place(box(0.48, 0.6, 0.07), cx + Math.sin(a + L.out) * 0.22, 0.76, cz + Math.cos(a + L.out) * 0.22, 0, a + L.out), C('#3a1f14'));
        const s = addSeat('cafe', cx, cz, a + L.out + Math.PI, 0.42, { label: 'Sit at a Steakhouse Table' }); if ((u + w) % 2 < 1 && a === 0) YB.npcs.push({ t: mpick(['commuter', 'local']), x: cx, z: cz, y: 0, b: { type: 'sitter', seat: s, club: room } }); } }
    { const [x, z] = L.P(T + 0.05, 10); paintSign('PRIME STEAKHOUSE', '#e8c27a', '#1b1612', x + 0.06, 3.3, z, 6, 0.75, L.dir(1, 0), { serif: true, sub: 'STEAKS · SEAFOOD · LATE NIGHT', subColor: '#f2e6cc', back: '#1b1612' });
      const [ix, iz] = L.P(6, 7); INTERACT.push({ x: ix, y: 1, z: iz, r: 3.2, kind: 'food', label: 'Steak Dinner at the Prime Steakhouse ($65)', act: () => dmSteak(room) }); }
    { const [sx, sz] = L.P(6, 13); YB.npcs.push({ t: 'commuter', x: sx, z: sz, y: 0, b: { type: 'staff', yaw: L.dir(0, -1), club: room } }); }
    // Champagne Room (curtained, back wall left of the stage) + VIP booths (back right)
    { L.box('trim', 12.5, 20, 0, h - 0.4, D - T - 2.6, D - T - 2.45, C('#140a10'), 2, true); L.box('dmVelvet', 15, 17.6, 0.05, 2.9, D - T - 2.7, D - T - 2.6, C('#4a0a28'));
      L.box('metal', 14.8, 17.8, 2.9, 3.05, D - T - 2.75, D - T - 2.55, GOLDC); const [x, z] = L.P(16.3, D - T - 2.75); neonSign('CHAMPAGNE ROOM', '#ffd76a', x, 3.6, z, 4.2, 0.55, L.dir(0, -1), { border: false, back: false });
      const [ix, iz] = L.P(16.3, D - T - 4.2); INTERACT.push({ x: ix, y: 1, z: iz, r: 2.2, kind: 'club', label: 'Champagne Room — Bottle + Private Dances ($300)', act: () => dmChampagne(room) }); }
    dmVipBooths(L, 36.8, 41.4, D - T - 2.3, 2, room, 60, 'Private Dance in a VIP Booth');
    couch(L, 14, 23.5, 1.3, 0, '+w', '#2a1a10'); couch(L, 32, 41, 1.3, 0, '+w', '#2a1a10');
    for (const [u, w] of [[22.5, 8.5], [27.75, 9.5], [33, 8.5]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#141016', '#2a2418', true); }
    for (const [u, w] of [[22, 6], [33.5, 6], [8, 13], [45, 12]]) { const [x, z] = L.P(u, w); chandelier(x, h - 1.4, z, 0.6); }
    for (const u of [26.4, 29.1]) { const [x, z] = L.P(u, 1.6); YB.npcs.push({ t: 'bouncer', x, z, y: 0, b: { type: 'staff', yaw: L.out, club: room } }); }
    { const pts = [[13.6, 5], [41.6, 5], [41.6, 11.6], [13.6, 11.6]].map(([u, w]) => L.P(u, w)); for (const k of [0, 2]) YB.npcs.push({ t: 'showgirl', x: pts[k][0], z: pts[k][1], y: 0, b: { type: 'loop', pts, club: room } }); }
    dmParking(L, 0.5, W - 0.5, -0.8, -(wx1 - L.x1) + 0.2);
    dmPylon(wx1 - 1.2, L.z1 - 3, 7.2, [['SCORES', '#ffd76a', 4.2, 1.0], ['GENTLEMEN’S CLUB', '#ffffff', 3.8, 0.55], ['PRIME STEAKHOUSE', '#e8c27a', 3.8, 0.55]]);
    venue({ id: 'scores', name: 'Scores Tampa', addr: '2310 N Dale Mabry Hwy', cat: 'club', icon: '🥩', color: '#ffd76a', rect: L.rect(0, W, -10, D), h, door: doorPt(L, 27.75, 3.6),
      blurb: 'Gentlemen’s club and prime steakhouse: a full bar, a DJ booth, three stages, VIP booths and a Champagne Room.' });
  }
  // ===== 2001 Odyssey — 2309 N Dale Mabry (east side, across from Scores) =====
  { const L = lot(ex0 + 10, ex0 + 31, ez0 + 2.5, ez0 + 32.5, 'w'), W = L.W, D = L.D, h = 6, T = 0.45, PURPLE = C('#5a1aa0');
    shell(L, { h, T, key: 'trim', col: C('#f4f2f7'), inCol: C('#120a22'), floorKey: 'trim', floorCol: C('#140c22'), ceil: '#06030f', parapet: 0.6, cornice: false, kind: 'club',
      ops: [{ u0: 13.2, u1: 16.4, type: 'door', top: 3.0, frame: '#7a3cff' }] });
    for (const y0 of [0, 4.4]) L.box('trim', -0.18, W + 0.18, y0, y0 + 0.9, -0.2, 0.05, PURPLE);
    for (const [u0, u1] of [[-0.18, 0.4], [W - 0.4, W + 0.18]]) L.box('trim', u0, u1, 0, h + 0.6, -0.2, D + 0.2, PURPLE);
    L.box('trim', 12.5, 17.1, 3.1, 3.35, -2, 0, PURPLE); L.box(nkey('#c9a2ff'), 12.6, 17, 3.08, 3.1, -1.9, -0.1);
    { const [x, z] = L.P(W / 2, -0.25); neonSign('2001 ODYSSEY', '#c9a2ff', x, 3.85, z, 10, 1.25, L.out, { border: false, back: false }); }
    { const [x, z] = L.P(5, -0.25); neonSign('VIP SPACESHIP', '#3dff7a', x, 2.3, z, 4.4, 0.6, L.out, { border: false, back: false }); }
    // the Futuro "spaceship" on the roof: flattened ellipsoid hull, oval windows, rim lights on a steel ring
    { const [cx, cz] = L.P(W / 2, D * 0.55), base = h + 0.6, hull = new THREE.SphereGeometry(4, 40, 18); hull.scale(1, 0.42, 1); hull.translate(cx, base + 1.95, cz); batch('dmUfo', hull);
      const ring = new THREE.TorusGeometry(4.02, 0.11, 8, 56); ring.rotateX(Math.PI / 2); ring.translate(cx, base + 1.95, cz); batch('metal', tint(ring, C('#c9ccd4')));
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, w = new THREE.SphereGeometry(0.42, 14, 8); w.scale(1.25, 0.62, 0.25); w.rotateY(a + Math.PI / 2); w.translate(cx + Math.cos(a) * 3.55, base + 2.45, cz + Math.sin(a) * 3.55); batch('dmUfoWin', w); }
      for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; batch('dmUfoL' + (1 + i % 3), place(new THREE.SphereGeometry(0.11, 8, 6), cx + Math.cos(a) * 4.12, base + 1.95, cz + Math.sin(a) * 4.12)); }
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; segment('metal', [cx + Math.cos(a) * 2.6, h, cz + Math.sin(a) * 2.6], [cx + Math.cos(a) * 2.9, base + 1.5, cz + Math.sin(a) * 2.9], 0.09, C('#9aa0aa'), 8); }
      addStatic('metal', place(new THREE.TorusGeometry(2.75, 0.07, 6, 40), cx, base + 1.0, cz, Math.PI / 2), C('#9aa0aa'));
      batch('dmUfoL2', place(new THREE.SphereGeometry(0.22, 10, 8), cx, base + 3.65, cz)); AVIATION.push({ x: cx, y: base + 3.9, z: cz }); }
    const room = DM.rooms.odyssey = room_(L, { id: 'odyssey', name: '2001 Odyssey', u0: T, u1: W - T, w0: T, w1: D - T, y1: h, ceil: h - 0.4, music: 'dark', light: ['#7a3cff', '#19d3ff'], lights: [[0.5, 0.65], [0.2, 0.3], [0.8, 0.3]], lh: 3.8 });
    L.box('dmStars', T, W - T, h - 0.44, h - 0.42, T, D - T);
    for (const w of [T + 0.06, D - T - 0.08]) L.box(nkey('#7a3cff'), T, W - T, h - 0.5, h - 0.46, w, w + 0.02);
    dmStage(L, { u0: 9, u1: 21, w0: 12, w1: 17, poles: [[11.5, 14.5], [18.5, 14.5]], led: '#19d3ff', room, ceil: h - 0.44, beam: 'dmBeam2' });
    L.box('dmMirror', 8.5, 21.5, 0.9, 4.8, D - T - 0.08, D - T);
    bar(L, { along: 'w', s0: 4, s1: 11, c: 2.9, side: 1, item: 'soda', body: '#120a22', top: '#7a3cff', glow: '#19d3ff', bottles: false, label: `Juice Bar — Sodas & Energy Drinks ($${SHOP.soda[1]})`, staffType: 'clubgoer' });
    // carpeted staircase up to the spaceship (the saucer is the VIP room)
    { for (let i = 0; i < 9; i++) L.box('dmVelvet', 24.2, 27.8, 0, 0.3 + i * 0.3, 11 + i * 0.75, 11.75 + i * 0.75, C('#2a0a4a'));
      L.col(24.2, 27.8, 0, 3, 11, 17.8, 7, 'stairs');
      for (const u of [24.1, 27.9]) { const [x0, z0] = L.P(u, 11.1), [x1, z1] = L.P(u, 17.7); segment('metal', [x0, 1.25, z0], [x1, 3.6, z1], 0.03, C('#c9ccd4'), 8); segment('metal', [x0, 0, z0], [x0, 1.25, z0], 0.025, C('#c9ccd4'), 8); }
      L.box(nkey('#3dff7a'), 24.2, 27.8, h - 0.45, h - 0.43, 16.2, 18.6); const [x, z] = L.P(26, 10.9); neonSign('SPACESHIP ↑', '#3dff7a', x, 2.7, z, 2.8, 0.5, L.dir(0, -1), { border: false, back: false });
      const [ix, iz] = L.P(26, 9.6); INTERACT.push({ x: ix, y: 1, z: iz, r: 2.2, kind: 'club', label: 'Spaceship VIP Room — 15 Minutes ($200)', act: () => dmSpaceship(room) });
      const [bx, bz] = L.P(23.2, 10.6); YB.npcs.push({ t: 'bouncer', x: bx, z: bz, y: 0, b: { type: 'staff', yaw: L.dir(0, -1), club: room } }); }
    dmDJ(L, 4.5, 17.5, 1, 'DJ', '#19d3ff', room);
    couch(L, 18.5, 25, 1.3, 0, '+w', '#2a0a4a'); couch(L, 4.5, 11.5, 1.3, 0, '+w', '#2a0a4a');
    for (const [u, w] of [[7, 7.5], [24.5, 6.5], [15, 6.8]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#120a22', '#1d1236', true); }
    { const [x, z] = L.P(14.8, 1.6); YB.npcs.push({ t: 'bouncer', x, z, y: 0, b: { type: 'staff', yaw: L.out, club: room } }); }
    { const pts = [[5.2, 4.6], [22, 4.6], [22, 9.4], [5.2, 9.4]].map(([u, w]) => L.P(u, w)); YB.npcs.push({ t: 'showgirl', x: pts[1][0], z: pts[1][1], y: 0, b: { type: 'loop', pts, club: room } }); }
    dmParking(L, 0.5, W - 0.5, -0.8, -(L.x0 - ex0) + 0.2);
    dmPylon(ex0 + 1.2, L.z1 - 2.5, 6.5, [['2001 ODYSSEY', '#c9a2ff', 4.2, 0.85], ['VIP SPACESHIP', '#3dff7a', 3.6, 0.6]]);
    venue({ id: 'odyssey', name: '2001 Odyssey', addr: '2309 N Dale Mabry Hwy', cat: 'club', icon: '🛸', color: '#7a3cff', rect: L.rect(0, W, -10, D), h: h + 4.5, door: doorPt(L, 14.8, 3.2),
      blurb: 'Space-themed club with a real 1960s Futuro house on the roof since 1971 — the “spaceship” is the VIP room. Juice bar only.' });
  }
  // ===== east block south of Odyssey: riverside pocket park (as the rest of the west bank) =====
  { const x0 = ex0, x1 = ex1, z0 = ez0 + 36, z1 = ez1; grassPatch(x0, x1, z0, z1);
    for (let z = z0 + 6; z < z1 - 3; z += 11) { addPalm(x1 - 4, z); addPalm(x0 + 5, z + 5.5); }
    for (let z = z0 + 9; z < z1 - 6; z += 18) { addSeat('bench', x1 - 2.5, z, Math.PI / 2); addLamp('post', x1 - 2, z + 6, 0); } }
  // west block leftovers: lawn between the two clubs (+ palms), a shared driveway, strips behind/south of Mons Venus
  grassPatch(wx0, wx1 - 10, wz1 - 37.8, wz1 - 30.2); for (const x of [50, 57, 64]) addPalm(x, wz1 - 34);
  gb('asphalt').flat(wx1 - 10, wx1 - 0.2, wz1 - 38, wz1 - 30, 0.05, WHITE, 12);
  grassPatch(wx0, wx1 - 30, wz1 - 30, wz1 - 0.2); grassPatch(wx1 - 30, wx1 - 10, wz1 - 4, wz1 - 0.2);
}

/* ---------- live bits: light cones pulse with the beat, the saucer's rim lights chase, cash flutters down ---------- */
function dmUpdate(dt) {
  if (!DM.billGeo) return; DM.t += dt; const P = G.focus, near = P && P.x > 20 && P.x < 160 && P.z < -180 && P.z > -320;
  if (near) { const beat = AUDIO.beatPhase || 0, k = Math.pow(1 - beat, 2);
    DM.beamMats.forEach((m, i) => { m.opacity = 0.08 + 0.1 * k + 0.03 * Math.sin(DM.t * 1.3 + i * 2); });
    const ch = Math.floor(DM.t * 5) % 3; DM.ufoMats.forEach((m, i) => { m.emissiveIntensity = i === ch ? 4.2 : 0.5; }); }
  for (let r = DM.rain.length - 1; r >= 0; r--) {
    const R = DM.rain[r]; R.t += dt; const o = DM._o, fade = R.t > 12 ? Math.max(0, 1 - (R.t - 12) / 2) : 1;
    R.P.forEach((p, i) => {
      if (R.t > p.delay && !p.rest) { p.y -= dt * 1.15; p.ph += dt * p.spin; p.x += Math.cos(p.ph) * dt * 0.35; p.z += Math.sin(p.ph * 0.7) * dt * 0.35; if (p.y <= R.floor + 0.012) { p.y = R.floor + 0.012; p.rest = true; } }
      o.position.set(p.x, R.t > p.delay ? p.y : -50, p.z); o.rotation.set(p.rest ? 0 : Math.sin(p.ph) * 0.9, p.ph * 0.6, p.rest ? 0 : Math.cos(p.ph) * 0.5); o.scale.setScalar(fade); o.updateMatrix(); R.m.setMatrixAt(i, o.matrix);
    });
    R.m.instanceMatrix.needsUpdate = true;
    if (R.t > 14) { scene.remove(R.m); if (R.m.dispose) R.m.dispose(); DM.rain.splice(r, 1); }
  }
}
function dmCash(room, n, big) {
  if (!room) return; const st = big ? room.stage : (room.stages || [room.stage]).reduce((b, s) => !b || Math.hypot(s.x - player.pos.x, s.z - player.pos.z) < Math.hypot(b.x - player.pos.x, b.z - player.pos.z) ? s : b, null); if (!st) return;
  const m = new THREE.InstancedMesh(DM.billGeo, MAT.dmBill, n); m.frustumCulled = false; scene.add(m);
  const P = []; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, rr0 = Math.sqrt(Math.random()) * st.r; P.push({ x: st.x + Math.cos(a) * rr0, z: st.z + Math.sin(a) * rr0, y: st.y + (big ? rrM(2.2, 3.6) : rrM(1.2, 1.9)), ph: Math.random() * TAU, spin: rrM(2, 6), rest: false, delay: big ? Math.random() * 3 : Math.random() * 0.4 }); }
  DM.rain.push({ m, P, t: 0, floor: st.y });
}
/** Nearest dancer in the room reacts: a pole spin + a thank-you. */
function dmDancerThanks(room, line) {
  let best = null, bd = 1e9; for (const n of NPCS) { if (n.type !== 'showgirl' || n.beh.club !== room) continue; const d = (n.pos.x - player.pos.x) ** 2 + (n.pos.z - player.pos.z) ** 2; if (d < bd) { bd = d; best = n; } }
  if (!best) return null; if (best.state === 'pole') best.poleSpin = 1.8; speakNPC(best, line); return best;
}
function dmTip(room) {
  if (!pay(20, 'the tip')) return; dmCash(room, 10, false); lifeMood(3); dmDancerThanks(room, mpick(['Thank you, TILEO! 💸', 'Aww, thanks baby!', 'Big tipper in the building!', 'You’re sweet, DJ!']));
}
function dmRain(room) {
  if (!pay(200, 'making it rain')) return; dmCash(room, 110, true); lifeMood(10); G.fame += 1; AUDIO.cheer(0.55);
  for (const n of NPCS) if (n.type === 'showgirl' && n.beh.club === room && n.state === 'pole') n.poleSpin = 2.4;
  dmDancerThanks(room, mpick(['DJ TILEO MADE IT RAIN!! 💸💸', 'Okayyy, big spender!', 'It’s raining hundreds!']));
  notify(room.name, 'Made it rain on the main stage — the whole club saw DJ TILEO do it. +1 fame', '#3dff7a');
}
function dmPrivate(room, price) {
  if (!pay(price, 'a private dance')) return; const name = mpick(DM_NAMES);
  fadeOut(() => { G.time = (G.time + 0.3) % 24; lifeMood(8); updateEnvMap(true); notify(room.name, `Three songs in a curtained VIP booth with ${name}. She says your last mix lives on her playlist.`, '#ff6bd6'); fadeIn(); });
}
function dmSpaceship(room) {
  if (!pay(200, 'the spaceship')) return; const name = mpick(DM_NAMES);
  fadeOut(() => { G.time = (G.time + 0.25) % 24; lifeMood(14); G.fame += 1; updateEnvMap(true); notify('2001 Odyssey · The Spaceship', `Fifteen minutes up in the saucer with ${name} — a real 1960s Futuro house, bolted to the roof since 1971. Only-in-Tampa. +1 fame`, '#3dff7a'); fadeIn(); AUDIO.cheer(0.3); });
}
function dmChampagne(room) {
  if (!pay(300, 'the Champagne Room')) return; const name = mpick(DM_NAMES);
  fadeOut(() => { G.time = (G.time + 0.6) % 24; lifeConsume('drink'); lifeMood(15); G.fame += 1; updateEnvMap(true); notify('Scores · Champagne Room', `A bottle on ice and an hour in the Champagne Room with ${name}. Pure VIP. +1 fame`, '#ffd76a'); fadeIn(); AUDIO.cheer(0.3); });
}
function dmSteak(room) {
  if (!pay(65, 'dinner')) return;
  fadeOut(() => { G.time = (G.time + 0.9) % 24; LIFE.hunger = Math.max(0, LIFE.hunger - 75); player.health = Math.min(100, player.health + 40); player.stamina = Math.min(100, player.stamina + 30); lifeMood(6); updateEnvMap(true);
    notify('Scores · Prime Steakhouse', 'Bone-in ribeye, lobster mac and a late-night crowd. Hunger gone, energy up.', '#e8c27a'); fadeIn(); });
}
