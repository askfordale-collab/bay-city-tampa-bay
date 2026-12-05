
/* ---------- shared Ybor materials + procedural screens ---------- */
function yborMaterials() {
  const S = o => new THREE.MeshStandardMaterial(o);
  MAT.winLit = S({ color: 0x2a2018, emissive: 0xffc98a, emissiveIntensity: 0, roughness: 0.25, metalness: 0.3 });
  MAT.winDark = S({ color: 0x0e151c, roughness: 0.08, metalness: 0.85, envMapIntensity: 1.1 });
  // 4×4 atlas of pixel-art arcade screens
  const ac = cnv(256, 256), ax = ac.getContext('2d'), r = mulberry32(77);
  for (let t = 0; t < 16; t++) { const ox = (t % 4) * 64, oy = Math.floor(t / 4) * 64, hue = Math.floor(r() * 360);
    ax.fillStyle = `hsl(${hue},60%,8%)`; ax.fillRect(ox, oy, 64, 64);
    for (let i = 0; i < 26; i++) { ax.fillStyle = `hsl(${(hue + r() * 180) | 0},95%,${50 + r() * 25 | 0}%)`; const s = 2 + (r() * 5 | 0); ax.fillRect(ox + (r() * 60 | 0), oy + (r() * 60 | 0), s, s); }
    ax.fillStyle = '#fff'; ax.font = 'bold 9px monospace'; ax.fillText(['1UP', 'HI', 'GO!', 'WIN', 'K.O.', 'LV9', 'P2', 'BONUS'][t % 8], ox + 4, oy + 11); ax.strokeStyle = `hsl(${hue},90%,60%)`; ax.strokeRect(ox + 1, oy + 1, 62, 62); }
  const at = new THREE.CanvasTexture(ac); at.colorSpace = THREE.SRGBColorSpace; at.magFilter = THREE.NearestFilter;
  MAT.arcade = S({ color: 0x000000, emissive: 0xffffff, emissiveMap: at, emissiveIntensity: 1.5, roughness: 0.2 });
  // sports-bar TV feed (field + scrolling ticker, animated by offset)
  const tc = cnv(256, 128), tx = tc.getContext('2d'); tx.fillStyle = '#1f7a35'; tx.fillRect(0, 0, 256, 128); for (let i = 0; i < 8; i++) { tx.fillStyle = i % 2 ? '#238a3c' : '#1b6e30'; tx.fillRect(i * 32, 0, 32, 110); }
  tx.strokeStyle = '#fff'; tx.lineWidth = 2; tx.strokeRect(6, 6, 244, 98); tx.beginPath(); tx.moveTo(128, 6); tx.lineTo(128, 104); tx.stroke(); tx.beginPath(); tx.arc(128, 55, 16, 0, TAU); tx.stroke();
  tx.fillStyle = '#0b1a3a'; tx.fillRect(0, 108, 256, 20); tx.fillStyle = '#ffd166'; tx.font = 'bold 12px Arial'; tx.fillText('TB 21 · MIA 17   BAY CITY SPORTS', 6, 122);
  for (let i = 0; i < 9; i++) { tx.fillStyle = i < 5 ? '#ff3b3b' : '#f2f2f2'; tx.beginPath(); tx.arc(40 + i * 22, 40 + Math.sin(i) * 25, 3, 0, TAU); tx.fill(); }
  const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace; tt.wrapS = THREE.RepeatWrapping;
  MAT.tvScreen = S({ color: 0x000000, emissive: 0xffffff, emissiveMap: tt, emissiveIntensity: 1.25, roughness: 0.2 }); YB.tvTex = tt;
  // atmospheric-theatre star ceiling (The Ritz)
  const sc = cnv(512, 512), sx = sc.getContext('2d'), g = sx.createRadialGradient(256, 256, 30, 256, 256, 360); g.addColorStop(0, '#16205a'); g.addColorStop(1, '#05081c'); sx.fillStyle = g; sx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) { const b = r(); sx.fillStyle = `rgba(255,${235 + b * 20 | 0},${200 + b * 55 | 0},${0.4 + b * 0.6})`; sx.fillRect(r() * 512, r() * 512, b > 0.93 ? 3 : 1.6, b > 0.93 ? 3 : 1.6); }
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  MAT.stars = S({ color: 0x05081c, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.9, roughness: 1 });
  MAT.water2 = S({ color: 0x3f9fc4, roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.85 });
}
/* small set pieces */
function howitzerShell(x, z) { addStatic('metal', place(cyl(0.13, 0.13, 0.78, 14), x, 0.39, z), C('#b8892f')); addStatic('metal', place(new THREE.ConeGeometry(0.13, 0.42, 14), x, 0.99, z), C('#4b5233')); addStatic('metal', place(cyl(0.15, 0.15, 0.06, 14), x, 0.03, z), C('#8a6a2a')); addCircle(x, z, 0.16, -1, 1.2, 3, 'shell'); }
function cannon(x, z, yaw) { const g = cyl(0.18, 0.24, 1.9, 12); g.rotateX(Math.PI / 2 - 0.12); g.rotateY(yaw); g.translate(x, 0.72, z); addStatic('metal', g, C('#202022')); const c = box(0.9, 0.35, 1.3); c.rotateY(yaw); c.translate(x, 0.3, z); addStatic('trim', c, C('#5a3a20')); for (const s of [-1, 1]) { const w = cyl(0.3, 0.3, 0.1, 12); w.rotateZ(Math.PI / 2); w.translate(s * 0.5, 0, 0); w.rotateY(yaw); w.translate(x, 0.3, z); addStatic('trim', w, C('#3a2412')); } addCircle(x, z, 0.75, -1, 1.2, 3, 'cannon'); }
function lantern(x, y, z) { addStatic('metal', place(box(0.26, 0.38, 0.26), x, y, z), C('#141414')); batch('bulb', place(new THREE.SphereGeometry(0.09, 8, 6), x, y, z)); addStatic('metal', place(new THREE.ConeGeometry(0.2, 0.16, 4), x, y + 0.27, z, 0, Math.PI / 4), C('#141414')); }
function skullFlag() { return cellDraw((x, w, h) => { x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2efe6'; const cx = w / 2, cy = h * 0.44; x.beginPath(); x.arc(cx, cy, h * 0.24, 0, TAU); x.fill(); x.fillRect(cx - h * 0.13, cy + h * 0.12, h * 0.26, h * 0.16); x.fillStyle = '#0b0b0d'; for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * h * 0.09, cy - h * 0.01, h * 0.065, 0, TAU); x.fill(); } x.fillRect(cx - 4, cy + h * 0.08, 8, 10);
  x.strokeStyle = '#f2efe6'; x.lineWidth = h * 0.07; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - h * 0.42, cy + h * 0.2); x.lineTo(cx + h * 0.42, cy + h * 0.48); x.moveTo(cx + h * 0.42, cy + h * 0.2); x.lineTo(cx - h * 0.42, cy + h * 0.48); x.stroke(); }); }
/** Generic Ybor storefront building (non-enterable): facade texture, balcony, awning, small sign. */
const SHOP_SIGNS = [['CIGARS', '#ffb347'], ['TATTOO', '#ff3b3b'], ['CAFÉ CUBANO', '#4dd2ff'], ['VINTAGE', '#ff7ab8'], ['BOUTIQUE', '#c9a0ff'], ['DEVIL CRAB', '#7cff6b'], ['SMOKE SHOP', '#ffd166'], ['BARBER', '#19d3c5'], ['GELATO', '#ff9fd0'], ['TAPAS', '#ffb020'], ['HOOKAH', '#b04dff'], ['SNEAKERS', '#4da3ff'], ['CUBAN SANDWICH', '#ffb347'], ['ART GALLERY', '#ffffff'], ['VINYL RECORDS', '#ff3e9a'], ['GUAYABERAS', '#7cff6b']];
let _shopI = 0;
function storefront(x0, x1, z0, z1, front, o = {}) {
  const L = lot(x0, x1, z0, z1, front), h = o.h || rr(8, 13), tints = ['#ffffff', '#ffe3d6', '#f6e7c8', '#ffd9d9', '#e8e0ff', '#fff1c9', '#e3f2ff'];
  const [a, b, c, d] = L.aabb(0, L.W, 0, L.D); building(a, b, c, d, h, o.kind || 'ybor', C(o.tint || pick(tints)));
  if (h > 8.5 && o.balcony !== false && rand() < 0.75) balcony(L, 0.5, L.W - 0.5, 4.3, 1.5);
  if (o.awning !== false && rand() < 0.6) awning(L, 0.8, L.W - 0.8, 3.4, 1.4, pick(['#7a1f24', '#1f5a3a', '#14305a', '#3a1f5a', '#5a3a1f']));
  const sg = o.sign || SHOP_SIGNS[_shopI++ % SHOP_SIGNS.length]; if (sg) { const [x, z] = L.P(L.W / 2, -0.25); neonSign(sg[0], sg[1], x, 2.95, z, Math.min(4.6, L.W - 1.2), 1.0, L.out, { border: true, back: false }); }
  return L;
}
/** Fill a frontage with storefronts, skipping occupied intervals. */
function frontage(xa, xb, zf, front, taken = [], dmin = 16, dmax = 24) {
  let x = xa; const occ = [...taken].sort((p, q) => p[0] - q[0]);
  while (x < xb - 5) {
    const o = occ.find(([a, b]) => x >= a - 0.01 && x < b); if (o) { x = o[1]; continue; }
    const nxt = occ.find(([a]) => a > x); const lim = nxt ? Math.min(nxt[0], xb) : xb; let w = Math.min(rr(9, 15), lim - x); if (lim - (x + w) < 6) w = lim - x; if (w < 4) { x = lim; continue; }
    const d = rr(dmin, dmax); front === 's' ? storefront(x, x + w, zf - d, zf, 's') : storefront(x, x + w, zf, zf + d, 'n'); x += w;
  }
}

/* =========================== 1400 BLOCK =========================== */
function buildHotelHaya() {
  // 1412 E 7th Ave — Aparium boutique hotel by Alfonso Architects; fuses the historic Las Novedades corner building
  const L = lot(423, 488.5, -251.5, -211.5, 's'), W = L.W, h = 16.4, T = 0.45, gf = 5;
  const ops = [{ u0: 2, u1: 15, type: 'glass', top: 4.3, sill: 0.4, frame: '#2b2118' }, { u0: 16, u1: 19, type: 'door', top: 4.1, frame: '#2b2118' }, { u0: 20, u1: 29, type: 'glass', top: 4.3, sill: 0.4, frame: '#2b2118' },
    { u0: 30, u1: 34, type: 'door', top: 4.1, frame: '#2b2118' }, { u0: 35, u1: 44, type: 'glass', top: 4.3, sill: 0.4, frame: '#2b2118' }, { u0: 49, u1: 54, type: 'glass', top: 4.3, sill: 0.4, frame: '#2b2118' }, { u0: 55, u1: 58, type: 'door', top: 4.1 }, { u0: 59, u1: 64, type: 'glass', top: 4.3, sill: 0.4 }];
  // ground floor + front wing (rooms above are solid)
  facadeWall(L, gf, 'brick', DARK_BRICK, ops, T);
  L.box('brick', 0, T, 0, gf, T, 24, DARK_BRICK, 2, true); L.box('brick', W - T, W, 0, gf, T, 24, BLOND, 2, true);
  L.box('brick', T, 25, 0, gf, 24 - T, 24, CREAM, 2, true); L.box('brick', 29, W - T, 0, gf, 24 - T, 24, CREAM, 2, true);   // courtyard doors at u 25–29
  L.flat('wood', T, W - T, T, 24 - T, 0.035, C('#c89a6a'), 1.2); L.box('trim', T, W - T, gf - 0.4, gf - 0.35, T, 24 - T, C('#efe6d6'), 2);
  // upper floors: brick piers + cream stucco, balconies per bay (historic corner building in blond with arched windows)
  L.box('concrete', 0, 46, gf - 0.35, h, 0, 24, CREAM, 4, true); L.box('brick', 46, W, gf - 0.35, h - 2, 0, 24, BLOND, 2, true); L.box('roof', -0.2, W + 0.2, h, h + 0.4, -0.2, 24.2, C('#6d6f74'), 8);
  L.box('roof', 46, W + 0.2, h - 2, h - 1.6, -0.2, 24.2, C('#9a4a2e'), 8);   // tile-red eave on the corner building
  for (let u = 0.2; u < 46; u += 4.4) L.box('brick', u, u + 0.9, gf, h, -0.12, 0.05, DARK_BRICK, 2);
  windows(L, { u0: 0.8, u1: 45.5, rows: [6, 9.8, 13.6], hgt: 2.6, wid: 2.4, step: 4.4, lit: 0.55, sill: C('#3a3026') });
  for (const y of [5.9, 9.7, 13.5]) for (let u = 1.6; u < 44; u += 8.8) balcony(L, u, u + 3.4, y, 1.1);
  windows(L, { u0: 46.5, u1: W - 0.5, rows: [6.2, 10], hgt: 2.4, wid: 1.4, step: 3.2, arch: true, lit: 0.5, sill: C('#fff6e0') });
  balcony(L, 48, W - 1.5, 5.9, 1.3); cornice(L, h - 1.6, C('#fff6e0'));
  // east wing around the courtyard + courtyard walls
  L.box('concrete', 50, W, 0, h - 3, 24, 40, CREAM, 4, true); L.box('roof', 49.8, W + 0.2, h - 3, h - 2.6, 24, 40.2, C('#6d6f74'), 8);
  L.box('brick', 0, T, 0, 4, 24, 40, DARK_BRICK, 2, true); L.box('brick', 0, 50, 0, 4, 40 - T, 40, DARK_BRICK, 2, true);
  BUILDINGS.push({ ...L.rect(0, W, 0, 24), h, kind: 'venue' }, { ...L.rect(50, W, 24, 40), h: h - 3, kind: 'venue' });
  // signage: bronze letters + blade + restaurant / café
  { const [x, z] = L.P(32, -0.3); paintSign('HOTEL HAYA', '#e8c27a', '#1b1612', x, 4.65, z, 9, 1.1, L.out, { serif: true, weight: 700, back: '#1b1612' }); }
  { const [x, z] = L.P(45.2, -1.3); neonSign('HAYA', '#ffd9a0', x, 9, z, 1.3, 5.2, L.out + Math.PI / 2, { tall: true, two: true }); }
  { const [x, z] = L.P(8.5, -0.3); paintSign('FLOR FINA', '#f6ecd8', '#2c3a2a', x, 4.6, z, 6, 0.75, L.out, { serif: true, sub: 'BISTRO · BAR', subColor: '#e8c27a' }); }
  { const [x, z] = L.P(56.5, -0.3); paintSign('CAFÉ QUIQUIRIQUI', '#ffffff', '#b8322a', x, 4.6, z, 7, 0.75, L.out, { sub: 'CAFECITO · PASTELITOS', subColor: '#ffe3a0' }); }
  awning(L, 2, 15, 4.35, 1.6, '#2c3a2a'); awning(L, 49, 64, 4.35, 1.6, '#b8322a');
  // lobby: blown-glass chandelier, front desk, lounge; Flor Fina tables; café counter
  { const [x, z] = L.P(32, 11); chandelier(x, 3.9, z, 1.1, ['#ff9a3c', '#ffd34d', '#3cc8ff', '#ff4f7a', '#8cff6a']); }
  L.box('trim', 36, 44, 0, 1.1, 18, 19.2, C('#4a2c1a'), 2, true, 3, 'desk'); L.box('metal', 35.9, 44.1, 1.1, 1.16, 17.9, 19.3, C('#c9a25a'));
  L.box('paint', 36, 44, 1.3, 3.8, 23.3, 23.5, C('#1d2a3a')); { const [x, z] = L.P(40, 23.2); paintSign('HOTEL HAYA', '#e8c27a', '#1d2a3a', x, 2.6, z, 6, 0.9, L.out, { serif: true, weight: 700 }); }
  { const [x, z] = L.P(40, 17); INTERACT.push({ x, y: 1, z, r: 2.6, kind: 'hotel', label: 'Book a Suite & Rest ($180)', act: () => bookSuite() }); const [sx, sz] = L.P(40, 20.5); YB.npcs.push({ t: 'local', x: sx, z: sz, y: 0, b: { type: 'staff', yaw: L.out } }); }
  // wrought-iron staircase (decor) climbing the lobby's back wall
  for (let i = 0; i < 12; i++) L.box('wood', 18 + i * 0.66, 18.66 + i * 0.66, 0, 0.38 * (i + 1), 21.8, 23.55, C('#6b4a35'));
  L.col(18, 26, -1, 4.6, 21.8, 23.55, 7, 'stair'); { const [ax, az] = L.P(18, 21.75), [bx, bz] = L.P(26, 21.75); segment('metal', [ax, 1.0, az], [bx, 5.5, bz], 0.04, IRON); for (let i = 0; i < 12; i += 2) { const [px, pz] = L.P(18.3 + i * 0.66, 21.75); segment('metal', [px, 0.38 * (i + 1), pz], [px, 0.38 * (i + 1) + 1.0, pz], 0.02, IRON, 4); } }
  couch(L, 26, 30, 6, 0, '-w', '#2d4a6a'); couch(L, 36, 40, 6, 0, '-w', '#2d4a6a'); couch(L, 26, 30, 2.3, 0, '+w', '#8a3a2a');
  for (const [u, w] of [[8, 5], [13, 5], [8, 10.5], [13, 10.5], [8, 16], [13, 16]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#2a1a10', '#d8c8a8'); }
  bar(L, { along: 'w', s0: 4, s1: 20, c: 2.9, side: 1, item: 'drink', body: '#2c3a2a', top: '#d8c8a8', staffType: 'local' });
  bar(L, { along: 'u', s0: 50, s1: 63, c: 17.5, side: -1, item: 'cafecito', body: '#b8322a', top: '#f2e6cc', bottles: false, label: 'Order a Cafecito + Pastelito ($4)' });
  for (const [u, w] of [[52, 6], [57, 6], [62, 6]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#1a1a1a', '#f2f2f2'); }
  for (let u = 6; u < 64; u += 9) { const [x, z] = L.P(u, 20); pendant(x, 3.8, z, '#c9a25a'); }
  // courtyard pool (blocked off), loungers, palms, string lights
  L.flat('concrete', T, 50, 24, 40 - T, 0.04, C('#efe4cf'), 3); const [pa, pb, pc, pd] = L.aabb(12, 34, 28, 36);
  gb('concrete').box(pa - 0.4, pb + 0.4, 0, 0.18, pc - 0.4, pd + 0.4, C('#e7dccb'), 2); const pw = new THREE.PlaneGeometry(pb - pa, pd - pc); pw.rotateX(-Math.PI / 2); pw.translate((pa + pb) / 2, 0.2, (pc + pd) / 2); YB.pool = pw; addBox(pa, pb, pc, pd, -1, 0.6, 1, 'pool');
  for (let u = 14; u < 34; u += 3.2) { const [x, z] = L.P(u, 38); addSeat('lounger', x, z, L.dir(0, -1), 0.35); }
  for (const [u, w] of [[4, 27], [4, 37], [44, 27], [44, 37], [24, 26]]) { const [x, z] = L.P(u, w); addPalm(x, z, 0.8); }
  { const p = (u, w) => { const [x, z] = L.P(u, w); return [x, 4.2, z]; }; stringLights([p(1, 25), p(49, 39)], 0.6); stringLights([p(1, 39), p(49, 25)], 0.6); stringLights([p(1, 32), p(49, 32)], 0.5); }
  const lobby = room(L, { id: 'haya', name: 'Hotel Haya', u0: 0, u1: W, w0: 0, w1: 24, ceil: gf - 0.4, music: 'lounge', light: ['#ffe2b8', '#ffd09a'], lights: [[0.45, 0.4], [0.85, 0.6]], lh: 3.6 });
  room(L, { id: 'hayaCourt', name: 'Hotel Haya Courtyard', u0: 0, u1: 50, w0: 24, w1: 40, outdoor: true, music: 'lounge', light: ['#ffd9a8', '#a8e8ff'], lights: [[0.3, 0.5], [0.7, 0.5]] });
  venue({ id: 'haya', name: 'Hotel Haya', addr: '1412 E 7th Ave', cat: 'hotel', icon: '🏨', color: '#e8c27a', rect: L.rect(0, W, 0, 40), h, door: doorPt(L, 32), blurb: 'Boutique hotel by Alfonso Architects; blown-glass chandelier, wrought-iron stair, Flor Fina & Café Quiquiriqui.' });
  return lobby;
}
function buildShowbar() {
  const L = lot(440, 476, -188.5, -156, 'n'), W = L.W, D = L.D, h = 8;
  shell(L, { h, key: 'brick', col: C('#cfc6ff'), inCol: C('#3a3048'), floorKey: 'concrete', floorCol: C('#2a2630'), ops: [{ u0: 3, u1: 15, type: 'glass', top: 3.4, frame: '#ff2d95' }, { u0: 16.2, u1: 19.8, type: 'door', top: 3.6 }, { u0: 21, u1: 33, type: 'glass', top: 3.4, frame: '#ff2d95' }], trim: C('#ff9fd0') });
  { const [x, z] = L.P(W / 2, -0.25); neonSign('SHOWBAR', '#ff2d95', x, 5.8, z, 9, 2.25, L.out, { sub: 'LIVE DJs NIGHTLY', subColor: '#19d3c5' }); }
  { const [x, z] = L.P(W / 2 + 4, -1.3); neonSign('SHOWBAR', '#19d3c5', x, 5.2, z, 1.2, 4.8, L.out + Math.PI / 2, { tall: true, two: true }); }
  awning(L, 15.6, 20.4, 3.7, 2.2, '#5a1440');
  const rig = djRig(L, { u: W / 2, w: D - 4, ch: h - 0.6, name: 'SHOWBAR', color: '#ff2d95', light: ['#ff2d95', '#19d3c5'], crowdSpan: 14, crowdW: 6 });
  const club = djClub(L, 'showbar', rig, L.rect(0, W, 0, D), { ceil: h - 0.4, short: 'Showbar', nCrowd: 6 });
  bar(L, { along: 'w', s0: 4, s1: 18, c: 2.9, side: 1, item: 'drink', glow: '#ff2d95' });
  couch(L, 5, 11, W - 1.2, 0, '-u', '#6a1446'); couch(L, 13, 19, W - 1.2, 0, '-u', '#6a1446');
  venue({ id: 'showbar', name: 'Showbar', addr: '1400 block · E 7th Ave', cat: 'club', icon: '🎧', color: '#ff2d95', rect: L.rect(0, W, 0, D), h, door: doorPt(L, W / 2), blurb: 'Pink-neon DJ club — headline your VIP set here.' });
  return club;
}
function buildHCC() {
  // HCC employee surface lot between 8th & 9th, west of 15th St
  const x0 = 411.5, x1 = 488.5, z0 = -328.5, z1 = -290;
  gb('asphalt').flat(x0, x1, z0, z1, 0.025, WHITE, 12);
  for (let x = x0 + 3; x < x1 - 2; x += 2.8) { gb('marking').flat(x - 0.06, x + 0.06, z0 + 2, z0 + 7.5, 0.04, C('#f4f4f0')); gb('marking').flat(x - 0.06, x + 0.06, z1 - 7.5, z1 - 2, 0.04, C('#f4f4f0')); gb('marking').flat(x - 0.06, x + 0.06, -315, -303.5, 0.04, C('#f4f4f0')); }
  gb('concrete').box(x0 + 2, x1 - 2, 0, 0.18, -309.6, -309.2, C('#d8d4cc'), 2);
  for (const [a, b] of [[x0, 440], [452, x1]]) { gb('concrete').box(a, b, 0, 0.55, z1 - 0.35, z1, C('#c9c2b6'), 2); addBox(a, b, z1 - 0.35, z1, -1, 0.6, 7, 'wall'); }
  gb('concrete').box(x0, x1, 0, 0.55, z0, z0 + 0.35, C('#c9c2b6'), 2); addBox(x0, x1, z0, z0 + 0.35, -1, 0.6, 7, 'wall');
  addLamp('cobra', 430, -309.4, Math.PI / 2); addLamp('cobra', 470, -309.4, -Math.PI / 2);
  paintSign('HCC EMPLOYEE PARKING', '#ffffff', '#1f4e9a', 430, 2.1, -289.6, 4.2, 1.05, 0, { sub: 'HILLSBOROUGH COMMUNITY COLLEGE · PERMIT REQUIRED', subColor: '#ffd166', back: '#1f4e9a' });
  for (const s of [-1, 1]) { addStatic('metal', place(cyl(0.05, 0.05, 2.6, 6), 430 + s * 1.9, 1.3, -289.45), C('#777')); addCircle(430 + s * 1.9, -289.45, 0.08, -1, 2.6, 3); }
  YB.parked = [[416, -324, Math.PI], [421.6, -324, Math.PI], [438.4, -324, Math.PI], [455.2, -324, Math.PI], [469, -294, 0], [477.4, -294, 0], [424.4, -294, 0], [449.6, -312, Math.PI]];
  venue({ id: 'hcc', name: 'HCC Employee Parking', addr: 'N 14th St & E 8th Ave', cat: 'landmark', icon: '🅿️', color: '#4da3ff', rect: { x0, x1, z0, z1 }, h: 1, door: { x: 446, z: -286, yaw: Math.PI }, blurb: 'Surface lot for Hillsborough Community College’s Ybor City campus.' });
  // HCC Ybor campus north of 9th
  building(415, 455, -402, -356, 14, 'brick', C('#cf8a6e')); building(455, 486, -398, -360, 11, 'glass', C('#cfe3ff')); rooftopDetails(415, 455, -402, -356, 14);
  paintSign('HILLSBOROUGH COMMUNITY COLLEGE', '#ffffff', '#123a6b', 435, 11.2, -355.85, 14, 1.6, 0, { sub: 'YBOR CITY CAMPUS', subColor: '#ffd166' });
  for (let x = 420; x < 484; x += 9) addPalm(x, -353.5, 0.85);
}

/* =========================== 1500 BLOCK =========================== */
function buildRitz() {
  // 1503 E 7th Ave — 1917 Rivoli Theatre (M. Leo Elliott); atmospheric "Spanish courtyard" auditorium, reopened 2008 as The Ritz Ybor
  const L = lot(511.5, 543, -188.5, -138.5, 'n'), W = L.W, D = L.D, h = 14, T = 0.5;
  shell(L, { h, T, key: 'brick', col: C('#c8664b'), inCol: C('#9e5a44'), floorKey: 'concrete', floorCol: C('#3a2e2a'), ops: [{ u0: 10.5, u1: 13.5, type: 'door', top: 3.6, frame: '#2a1a12' }, { u0: 14.25, u1: 17.25, type: 'door', top: 3.6, frame: '#2a1a12' }, { u0: 18, u1: 21, type: 'door', top: 3.6, frame: '#2a1a12' }, { u0: 2.5, u1: 8.5, type: 'glass', top: 3.4, sill: 0.8 }, { u0: 23, u1: 29, type: 'glass', top: 3.4, sill: 0.8 }], trim: C('#f2dcb2'), parapet: 1.4 });
  windows(L, { u0: 4, u1: W - 4, rows: [6.8], hgt: 3.6, wid: 2.2, step: 7.8, arch: true, lit: 0.8, sill: C('#f2dcb2') });
  for (const u of [1.2, W - 2.2]) L.box('brick', u, u + 1, 0, h + 1.4, -0.25, 0.05, C('#b05a40'), 2);
  // marquee canopy with chase bulbs + neon faces
  L.box('trim', 8.5, 23, 3.9, 5.5, -3.4, 0, C('#16141a'), 2); L.box('metal', 8.4, 23.1, 3.85, 3.95, -3.5, 0, GOLDC);
  for (let u = 8.7; u < 23; u += 0.45) for (const yy of [3.95, 5.45]) { const [x, z] = L.P(u, -3.45); batch('bulb', place(new THREE.SphereGeometry(0.06, 6, 4), x, yy, z)); }
  { const [x, z] = L.P(15.75, -3.42); neonSign('THE RITZ YBOR', '#ffc531', x, 4.7, z, 14, 1.45, L.out, { sub: 'LIVE MUSIC · EVENTS · EST. 1917', subColor: '#ff6a3d', back: false }); }
  for (const s of [-1, 1]) { const [x, z] = L.P(s < 0 ? 8.47 : 23.03, -1.7); neonSign('RITZ', '#ff3e3e', x, 4.7, z, 3.2, 1.3, L.out + s * Math.PI / 2, { back: false }); }
  { const [x, z] = L.P(15.75, -1.0); neonSign('RITZ', '#ff3e3e', x, 9.6, z, 2, 7, L.out + Math.PI / 2, { tall: true, two: true }); L.box('metal', 15.6, 15.9, 5.5, 13.2, -1.1, 0, C('#222')); }
  // lobby partition with two openings
  L.box('brick', T, 4, 0, h - 0.4, 8, 8.5, C('#9e5a44'), 2, true); L.box('brick', 12, 19.5, 0, h - 0.4, 8, 8.5, C('#9e5a44'), 2, true); L.box('brick', 27.5, W - T, 0, h - 0.4, 8, 8.5, C('#9e5a44'), 2, true);
  L.box('brick', 4, 12, 3.6, h - 0.4, 8, 8.5, C('#9e5a44'), 2); L.box('brick', 19.5, 27.5, 3.6, h - 0.4, 8, 8.5, C('#9e5a44'), 2);
  for (const u of [8, 23.5]) { const [x, z] = L.P(u, 4); chandelier(x, 3.2, z, 0.8); }
  bar(L, { along: 'u', s0: 2.5, s1: 9.5, c: 5.6, side: -1, item: 'drink', body: '#2a1a12', back: false });
  // auditorium: stage + proscenium, balcony, atmospheric walls, star ceiling
  L.box('wood', 6, W - 6, 0, 1.2, 40, D - T, C('#5a3a24'), 2); floorRect(L, 6, W - 6, 40, D - T, 1.2, 'wood'); L.col(6, W - 6, -1, 1.15, 40, D - T, 1, 'stage');
  stairs(L, W - 6, W - 3.6, 40.7, 43.7, 1.2, 0, 'u', 'wood', C('#5a3a24'));
  L.box('trim', 4.5, 6, 1.2, 10.5, 39.5, 40.5, C('#7a1a1a'), 2, true, 1); L.box('trim', W - 6, W - 4.5, 1.2, 10.5, 39.5, 40.5, C('#7a1a1a'), 2, true, 1); L.box('trim', 4.5, W - 4.5, 9.2, 10.5, 39.5, 40.5, C('#7a1a1a'), 2);
  L.box('metal', 4.5, W - 4.5, 10.5, 10.7, 39.4, 40.6, GOLDC);
  for (const s of [-1, 1]) L.box('paint', s < 0 ? 6 : W - 8, s < 0 ? 8 : W - 6, 1.2, 9.1, 40.6, 41.4, C('#8a1010'));
  const rig = djRig(L, { u: W / 2, w: 45, y: 1.2, ch: h - 1.8, name: 'THE RITZ', color: '#ffc531', light: ['#ff3e3e', '#ffc531'], crowdSpan: 16, crowdW: 7, gap: 5.4, floorY: 0 });
  const club = djClub(L, 'ritz', rig, L.rect(0, W, 8.5, D), { y0: -0.5, ceil: h - 0.5, short: 'The Ritz', nCrowd: 8 });
  slab(L, T, W - T, 8.5, 15.5, 5, 'wood', C('#5a3a24')); rail(L, 2.4, W - T, 15.4, 15.5, 5, 'iron'); stairs(L, T, 2.4, 15.5, 24.5, 5, 0, 'w', 'wood', C('#5a3a24'));
  bar(L, { along: 'u', s0: 6, s1: 20, c: 11, side: 1, y: 5, item: 'drink', body: '#2a1a12', back: true, staff: true });
  room(L, { id: 'ritzBalcony', name: 'The Ritz — Balcony', u0: 0, u1: W, w0: 8.5, w1: 15.5, y0: 4.6, y1: h, ceil: h - 0.5, music: 'tileo', light: ['#ffc531', '#ff3e3e'] });
  for (const s of [0, 1]) for (let w = 18; w < 38; w += 5) { const u0 = s ? W - T - 0.6 : T, u1 = s ? W - T : T + 0.6; L.box('trim', u0, u1, 6.5, 10.5, w, w + 3, C('#c9a27a')); L.box('trim', u0 - 0.1, u1 + 0.1, 6.4, 6.6, w - 0.2, w + 3.2, C('#2a1a12')); for (let k = 0; k < 3; k++) L.box('trim', u0, u1, 10.5 + k * 0.25, 10.75 + k * 0.25, w + 0.4 + k * 0.4, w + 2.6 - k * 0.4, C('#c9a27a')); }
  { const [a, b, c, d] = L.aabb(T, W - T, 8.5, D - T); const sg = new THREE.PlaneGeometry(b - a, d - c); sg.rotateX(Math.PI / 2); sg.translate((a + b) / 2, h - 0.4, (c + d) / 2); batch('stars', sg); }
  venue({ id: 'ritz', name: 'The Ritz Ybor', addr: '1503 E 7th Ave', cat: 'club', icon: '🎭', color: '#ffc531', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 15.75, 5), blurb: '1917 Rivoli Theatre — Spanish-courtyard atmospheric hall, balcony, stage & marquee.' });
  room(L, { id: 'ritzLobby', name: 'The Ritz — Lobby', u0: 0, u1: W, w0: 0, w1: 8.5, ceil: h - 0.5, music: 'tileo', light: ['#ffd9a8', '#ffc531'] });
  return club;
}
function buildNYNY() {
  // 1512 E 7th Ave — walk-up slice window on the sidewalk
  const L = lot(513, 523, -229.5, -211.5, 's'), W = L.W, D = L.D, h = 9;
  shell(L, { h, key: 'brick', col: C('#c96a50'), inCol: C('#e8e2d6'), floorKey: 'concrete', floorCol: C('#d8d2c4'), ops: [{ u0: 0.8, u1: 2.6, type: 'door', top: 3.2 }, { u0: 3.4, u1: 9.2, type: 'glass', top: 3.2, sill: 1.05, kick: '#7a1a1a' }] });
  L.box('trim', 3.4, 9.2, 1.0, 1.08, -0.5, 0.2, C('#9a9a9a')); windows(L, { rows: [5], hgt: 2.2, wid: 1.6, step: 3.2, lit: 0.6 });
  { const [x, z] = L.P(W / 2, -0.25); paintSign('NEW YORK NEW YORK PIZZA', '#ffffff', '#b31b1b', x, 3.85, z, 9.4, 0.95, L.out, { sub: 'PIZZA BY THE SLICE', subColor: '#ffe9a0' }); }
  { const [x, z] = L.P(6.3, 0.15); neonSign('SLICES', '#ff3b3b', x, 2.6, z, 2.4, 0.6, L.out, { back: false }); }
  awning(L, 3.2, 9.4, 3.2, 1.0, '#1f6a3a');
  L.box('trim', 1, W - 1, 0, 1.05, 4.2, 5, C('#7a1a1a'), 2, true, 3, 'counter'); L.box('metal', 0.9, W - 0.9, 1.05, 1.1, 4.1, 5.1, C('#c8c8c8'));
  for (const u of [2.5, 6.5]) { L.box('brick', u - 1.5, u + 1.5, 0, 2.2, D - 3.3, D - 0.45, C('#a85a3a'), 2, true); L.box(nkey('#ff7a1a'), u - 0.8, u + 0.8, 0.9, 1.5, D - 3.33, D - 3.3, WHITE); }
  { const [x, z] = L.P(W / 2, 5.3); YB.npcs.push({ t: 'local', ...(() => { const [sx, sz] = L.P(W / 2, 6.2); return { x: sx, z: sz }; })(), y: 0, b: { type: 'staff', yaw: L.out } }); INTERACT.push({ x, y: 1, z, r: 2.2, kind: 'food', label: 'Order a NY Slice ($4)', act: () => buyItem('slice') }); }
  { const [x, z] = L.P(6.3, -0.9); INTERACT.push({ x, y: 1, z, r: 1.8, kind: 'food', label: 'Grab a Slice at the Window ($4)', act: () => buyItem('slice') }); }
  { const [x, z] = L.P(W / 2, D - 0.5); paintSign('MENU · CHEESE $4 · PEPPERONI $4.50 · GARLIC KNOTS', '#1a1a1a', '#f4e9c8', x, 2.9, z, 7, 0.7, L.out, {}); }
  room(L, { id: 'nyny', name: 'New York New York Pizza', ceil: h - 0.4, music: 'hiphop', light: ['#fff1d6', '#ffd9a8'], lh: 3 });
  venue({ id: 'nyny', name: 'New York New York Pizza', addr: '1512 E 7th Ave', cat: 'food', icon: '🍕', color: '#ff5a3d', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 6.3, 2.6), blurb: 'Late-night walk-up slice window on La Séptima.' });
}
function buildReservoir() {
  // 1518 E 7th Ave — dark dive bar: pool, darts, jukebox
  const L = lot(523, 535, -237.5, -211.5, 's'), W = L.W, D = L.D, h = 8;
  shell(L, { h, key: 'brick', col: C('#3a3a40'), inCol: C('#4a3a34'), floorKey: 'wood', floorCol: C('#5a3a28'), ops: [{ u0: 1.2, u1: 2.9, type: 'door', top: 3.1 }, { u0: 4, u1: 10.6, type: 'glass', top: 2.9, sill: 1.0, kick: '#1a1a1a' }], trim: C('#2a2a2e') });
  { const [x, z] = L.P(W / 2, -0.25); neonSign('RESERVOIR', '#3ec8ff', x, 4.2, z, 7, 1.75, L.out, { sub: 'BAR · POOL · DARTS', subColor: '#ff3e7a' }); }
  { const [x, z] = L.P(7.3, 0.12); neonSign('COLD BEER', '#ff3b3b', x, 2.2, z, 2.4, 0.6, L.out, { back: false }); }
  windows(L, { rows: [5], hgt: 1.6, wid: 1.4, step: 3.6, lit: 0.3 });
  bar(L, { along: 'w', s0: 3, s1: 16, c: 9.1, side: -1, item: 'drink', body: '#1a1210', glow: '#3ec8ff' });
  poolTable(L, 4, 20, 0, false); { const [x, z] = L.P(0.5, 11); const g = cyl(0.23, 0.23, 0.05, 20); g.rotateZ(Math.PI / 2); g.rotateY(L.out); g.translate(x, 1.7, z); addStatic('paint', g, C('#e8e0c8')); INTERACT.push({ x: x + Math.sin(L.dir(1, 0)) * 2, y: 1, z: z + Math.cos(L.dir(1, 0)) * 2, r: 1.8, kind: 'darts', label: 'Throw Darts ($3)', act: () => playDarts() }); }
  L.box(nkey('#ffb020'), 0.6, 1.4, 0, 1.6, 23, 24.2, WHITE); L.col(0.5, 1.5, -1, 1.7, 23, 24.2, 3, 'jukebox');
  { const [x, z] = L.P(0.48, 6); neonSign('OPEN', '#ff3e7a', x, 2.5, z, 1.4, 0.5, L.dir(1, 0), { back: false }); }
  room(L, { id: 'reservoir', name: 'Reservoir Bar', ceil: h - 0.4, music: 'rock', light: ['#3ec8ff', '#ff3e7a'], lh: 3 });
  venue({ id: 'reservoir', name: 'Reservoir Bar', addr: '1518 E 7th Ave', cat: 'bar', icon: '🎱', color: '#3ec8ff', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 2), blurb: 'No-frills dive bar — pool table, darts and a jukebox.' });
}
function buildCentroEspanol() {
  // 1526–1536 E 7th Ave — 1912 red-brick Centro Español social club, now part of Centro Ybor (Carne steakhouse)
  const L = lot(544, 588.5, -247.5, -211.5, 's'), W = L.W, D = L.D, h = 12.5;
  const ops = [{ u0: 2, u1: 6.5, type: 'glass', top: 4 }, { u0: 8, u1: 12.5, type: 'glass', top: 4 }, { u0: 14, u1: 18, type: 'glass', top: 4 }, { u0: 20, u1: 24.5, type: 'door', top: 4.2, frame: '#3a2416' }, { u0: 26.5, u1: 30.5, type: 'glass', top: 4 }, { u0: 32, u1: 36.5, type: 'glass', top: 4 }, { u0: 38, u1: 42.5, type: 'glass', top: 4 }];
  shell(L, { h, key: 'brick', col: C('#c55a40'), inCol: C('#b8684e'), floorKey: 'wood', floorCol: C('#7a5236'), ops, trim: C('#f2dcb2'), parapet: 1.3 });
  for (const o of ops) { const uc = (o.u0 + o.u1) / 2, hw = (o.u1 - o.u0) / 2; for (let k = 0; k < 4; k++) { const ww = hw * Math.sqrt(1 - ((k + 1) / 4.4) ** 2); L.box('brick', o.u0, uc - ww, (o.top || 4) - 0.9 + k * 0.22, (o.top || 4) + 0.2, -0.04, 0.45, C('#c55a40'), 2); L.box('brick', uc + ww, o.u1, (o.top || 4) - 0.9 + k * 0.22, (o.top || 4) + 0.2, -0.04, 0.45, C('#c55a40'), 2); } L.box('trim', o.u0 - 0.2, o.u1 + 0.2, (o.top || 4) + 0.2, (o.top || 4) + 0.45, -0.12, 0.05, C('#f2dcb2')); }
  windows(L, { u0: 1, u1: W - 1, rows: [6.8], hgt: 2.8, wid: 1.8, step: 4.05, arch: true, lit: 0.6, sill: C('#f2dcb2') });
  balcony(L, 17.5, 27, 6.4, 1.6); L.box('brick', 18, 26.5, h, h + 3.1, -0.1, 0.5, C('#c55a40'), 2); L.box('trim', 17.6, 26.9, h + 3.1, h + 3.4, -0.25, 0.6, C('#f2dcb2'));
  { const [x, z] = L.P(22.25, -0.14); paintSign('CENTRO ESPAÑOL', '#fff4dc', '#9e3a26', x, h + 1.7, z, 8, 1.4, L.out, { serif: true, sub: '1912', subColor: '#ffe3a0' }); }
  for (const u of [0.2, 15.4, 28.4, W - 1]) L.box('brick', u, u + 0.8, 0, h + 1.3, -0.2, 0.05, C('#b04a32'), 2);
  { const [x, z] = L.P(W - 4, -0.3); neonSign('CARNE', '#ff6a3d', x, 4.9, z, 4.2, 1.05, L.out, { sub: 'CHOPHOUSE', subColor: '#ffffff' }); }
  { const [x, z] = L.P(W + 0.15, 6); paintSign('CENTRO YBOR', '#ffd166', '#16381f', x, 6, z, 5, 1.25, L.dir(1, 0), { serif: true }); }
  for (const [u, w] of [[6, 8], [12, 8], [6, 15], [12, 15], [6, 22], [12, 22], [30, 8], [36, 8], [30, 15], [36, 15], [36, 22]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#2a1a10', '#efe6d6'); }
  bar(L, { along: 'u', s0: 14, s1: 32, c: 31.2, side: -1, item: 'drink', body: '#3a2416' });
  for (const u of [9, 22, 35]) { const [x, z] = L.P(u, 12); chandelier(x, 5.5, z, 0.9); }
  { const [x, z] = L.P(18.2, 0.52); paintSign('EL CENTRO ESPAÑOL DE TAMPA', '#3a2416', '#efe2c4', x, 2.6, z, 3.4, 0.9, L.dir(0, 1), { serif: true, sub: 'SOCIAL CLUB · FOUNDED 1891 · BUILT 1912', subColor: '#7a3a2a', back: '#3a2416' });
    const [ix, iz] = L.P(18.2, 1.8); INTERACT.push({ x: ix, y: 1, z: iz, r: 1.8, kind: 'exhibit', label: 'Read the Historic Plaque', act: () => readExhibit('El Centro Español (1912)', 'Spanish immigrants founded El Centro Español in 1891. This red-brick clubhouse opened in 1912 with a theater, cantina and dance hall — today it anchors Centro Ybor on 7th Avenue.') }); }
  room(L, { id: 'carne', name: 'Carne · Centro Español', ceil: h - 0.4, music: 'lounge', light: ['#ffd9a8', '#ff9a5a'], lh: 4.5 });
  venue({ id: 'centroesp', name: 'El Centro Español · Carne', addr: '1536 E 7th Ave', cat: 'food', icon: '🥩', color: '#ff6a3d', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 22.25), blurb: '1912 red-brick Spanish social club — now a chophouse inside Centro Ybor.' });
}
function buildSpookEasy() {
  // 1909 N 15th St — "haunted" Victorian kava bar; the lounge hides behind a sliding bookcase
  const L = lot(511.5, 531, -316, -298, 'w'), W = L.W, D = L.D, h = 8;
  shell(L, { h, key: 'brick', col: C('#4a2c5a'), inCol: C('#2a1a24'), floorKey: 'wood', floorCol: C('#3a2418'), ops: [{ u0: 2, u1: 6.5, type: 'glass', top: 3.2, frame: '#c9b07a', kick: '#1a1020' }, { u0: 7.6, u1: 10.2, type: 'door', top: 3.4, frame: '#c9b07a' }, { u0: 11.3, u1: 16, type: 'glass', top: 3.2, frame: '#c9b07a', kick: '#1a1020' }], trim: C('#c9b07a') });
  windows(L, { rows: [4.8], hgt: 2.2, wid: 1.1, step: 3, arch: true, lit: 0.7, sill: C('#c9b07a'), shutters: C('#1a1020') });
  { const [x, z] = L.P(W / 2, -0.25); neonSign('SPOOKEASY', '#7dff6a', x, 3.95, z, 6.5, 1.15, L.out, { sub: 'LOUNGE · KAVA · TEA · COFFEE', subColor: '#c9a0ff', back: false }); }
  for (const u of [7.2, 10.6]) { const [x, z] = L.P(u, -0.5); lantern(x, 2.9, z); }
  // café front room
  bar(L, { along: 'w', s0: 2, s1: 8.4, c: 2.9, side: 1, item: 'kava', body: '#2a1418', top: '#8a6a3a', label: 'Order Kava or Botanical Tea ($6)', glow: '#7dff6a' });
  for (const [u, w] of [[15, 3.5], [14.5, 7.2]]) { const [x, z] = L.P(u, w); cafeTable(x, z, 0, 2, '#1a1010', '#2a2a2a'); }
  // divider wall with the secret bookcase door
  L.box('brick', 0.45, 8, 0, h - 0.4, 9.6, 10.1, C('#2a1a24'), 2, true); L.box('brick', 10.4, W - 0.45, 0, h - 0.4, 9.6, 10.1, C('#2a1a24'), 2, true); L.box('brick', 8, 10.4, 3.2, h - 0.4, 9.6, 10.1, C('#2a1a24'), 2);
  for (const [a, b] of [[1, 7.6], [10.8, 16.9]]) { L.box('trim', a, b, 0, 3, 9.35, 9.6, C('#3a2014')); for (let yy = 0.4; yy < 3; yy += 0.62) for (let u = a + 0.1; u < b - 0.1; u += 0.13) L.box('paint', u, u + 0.09, yy, yy + 0.36 + rand() * 0.12, 9.28, 9.48, C(pick(['#7a1a1a', '#1a3a5a', '#3a5a1a', '#5a3a1a', '#2a2a2a', '#c9a25a']))); }
  const [bx, bz] = L.P(9.2, 9.85), bk = new THREE.Group(); bk.position.set(bx, 0, bz); bk.rotation.y = L.out; scene.add(bk);
  const bkBody = new THREE.Mesh(box(2.35, 3.15, 0.38), new THREE.MeshStandardMaterial({ color: 0x3a2014, roughness: 0.8 })); bkBody.position.y = 1.58; bkBody.castShadow = true; bk.add(bkBody);
  for (let yy = 0.35; yy < 3; yy += 0.62) for (let i = 0; i < 15; i++) { const b = new THREE.Mesh(box(0.1, 0.38 + (i * 37 % 10) / 70, 0.26), new THREE.MeshStandardMaterial({ color: C(['#7a1a1a', '#1a3a5a', '#3a5a1a', '#5a3a1a', '#c9a25a'][i % 5]), roughness: 0.7 })); b.position.set(-1.05 + i * 0.15, yy + 0.2, 0.08); bk.add(b); }
  const [ca, cb, cc, cd] = L.aabb(8, 10.4, 9.55, 10.15), bcol = addBox(ca, cb, cc, cd, -1, 3.3, 7, 'bookcase');
  const door = { grp: bk, col: bcol, open: false, t: 0, ax: Math.cos(L.out), az: -Math.sin(L.out), bx, bz };
  YB.doors.push(door);
  const act = () => { door.open = !door.open; AUDIO.whoosh(0.5); if (door.open) { notify('SpookEasy Lounge', 'You pull the odd red book… the bookcase grinds aside. 👻', '#7dff6a'); speak('Whoa — a secret lounge back here?'); } };
  for (const ww of [8.6, 11.2]) { const [x, z] = L.P(9.2, ww); INTERACT.push({ x, y: 1.2, z, r: 1.7, kind: 'secret', label: () => door.open ? 'Slide the Bookcase Shut' : 'Pull the Odd Red Book… 📕', act }); }
  // hidden gothic lounge: red velvet curtains, black leather, candles, portraits, chandelier
  for (let u = 0.6; u < W - 0.6; u += 0.5) L.box('paint', u, u + 0.42, 0, h - 0.5, D - 0.95 + ((u * 7) % 2 > 1 ? 0.08 : 0), D - 0.55, C('#5a0a12'));
  for (let w = 10.5; w < D - 1; w += 0.5) for (const s of [0, 1]) { const u0 = s ? W - 0.95 : 0.55; L.box('paint', u0, u0 + 0.4, 0, h - 0.5, w, w + 0.42, C('#4a0810')); }
  couch(L, 2, 7, D - 2.2, 0, '-w', '#0c0c0e'); couch(L, 11, 16, D - 2.2, 0, '-w', '#0c0c0e'); couch(L, 11.5, 15.5, 1.6, 0, '+u', '#0c0c0e');
  for (const [u, w] of [[4.5, 14], [13.5, 14], [9, 15.2]]) { const [x, z] = L.P(u, w); addStatic('metal', place(cyl(0.45, 0.45, 0.04, 16), x, 0.5, z), C('#1a1a1a')); batch('storeGlass', place(cyl(0.5, 0.5, 0.03, 16), x, 0.53, z)); batch('bulb', place(cyl(0.04, 0.04, 0.12, 6), x, 0.62, z)); addCircle(x, z, 0.5, -0.1, 0.6, 1, 'table'); }
  for (const u of [3, 9, 15]) { L.box('metal', u - 0.75, u + 0.75, 3.2, 4.4, D - 0.98, D - 0.92, GOLDC); L.box('paint', u - 0.62, u + 0.62, 3.32, 4.28, D - 1.0, D - 0.97, C(pick(['#1a1418', '#241a14', '#14181a']))); }
  { const [x, z] = L.P(9, 15); chandelier(x, 5.6, z, 0.8); }
  room(L, { id: 'spookCafe', name: 'SpookEasy Lounge — Café', u0: 0, u1: W, w0: 0, w1: 10, ceil: h - 0.4, music: 'dark', light: ['#7dff6a', '#c9a0ff'], lh: 3 });
  room(L, { id: 'spookLounge', name: 'SpookEasy — The Hidden Lounge', u0: 0, u1: W, w0: 10, w1: D, ceil: h - 0.4, music: 'dark', light: ['#ff2a2a', '#ff9a3c'], lh: 3 });
  venue({ id: 'spookeasy', name: 'SpookEasy Lounge', addr: '1909 N 15th St', cat: 'bar', icon: '👻', color: '#7dff6a', rect: L.rect(0, W, 0, D), h, door: doorPt(L, 8.9), blurb: '“Haunted” Victorian kava bar — find the bookcase to reach the hidden lounge.' });
}
