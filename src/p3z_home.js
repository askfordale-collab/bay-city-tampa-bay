
/* =====================================================================================
   7c-2. JAY'S GATED TOWNHOME COMMUNITY (Brandon) — modeled on Jay's own photos:
         guard-gated entry off Parsons Ave (gatehouse on a palm-lined median, tan stucco walls with stone pillars),
         hip-roofed two-story townhome buildings around a roundabout with parking courts, the community pool with
         its cabana, and Jay's end unit: open-plan living room (gray sectional with lavender/pink pillows, white coffee
         table with the DJ controller + laptop + headphones, gray shag rug, a yellow-cab city canvas on a gray-purple
         accent wall, cube media console with the DJ software on the TV, purple LEDs, floor lamp, plant), dining table,
         kitchen with a breakfast bar and wood cabinets; upstairs bedroom, bath and photo studio.
         (The community name on the signs is fictional — no real address or name.)
   ===================================================================================== */
const STUCCO = '#d8c3a0', STONE = '#6e6156', SHINGLE = '#7b7772';
const HOME_UNIT_X0 = 1310, HOME_UNIT_Z0 = 98;          // Jay's end unit (8 m wide × 18 m deep, front to the north)

/** Four-sided hip roof over an axis-aligned rectangle (ridge along the long side; pyramid when square). */
function hipRoof(x0, x1, z0, z1, y, rise, col, over = 0.55) {
  const a = x0 - over, b = x1 + over, c = z0 - over, d = z1 + over, W = b - a, D = d - c, cx = (a + b) / 2, cz = (c + d) / 2;
  const A = [a, y, c], B = [b, y, c], Cc = [b, y, d], Dd = [a, y, d];
  const r0 = W >= D ? [a + D / 2, y + rise, cz] : [cx, y + rise, c + W / 2], r1 = W >= D ? [b - D / 2, y + rise, cz] : [cx, y + rise, d - W / 2];
  const tris = W >= D ? [[A, B, r1], [A, r1, r0], [Cc, Dd, r0], [Cc, r0, r1], [Dd, A, r0], [B, Cc, r1]] : [[B, Cc, r1], [B, r1, r0], [Dd, A, r0], [Dd, r0, r1], [A, B, r0], [Cc, Dd, r1]];
  const pos = [], uv = [];
  for (let [p, q, r] of tris) {
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (p[0] + q[0] + r[0]) / 3 - cx, mz = (p[2] + q[2] + r[2]) / 3 - cz;
    if (ny < 0 || nx * mx + nz * mz < -1e-6) [q, r] = [r, q];                       // wind every face outward/up
    for (const v of [p, q, r]) { pos.push(v[0], v[1], v[2]); uv.push(v[0] * 0.35, v[2] * 0.35 + v[1] * 0.35); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); batch('roof', tint(g, C(col)));
  const f = gb('trim'), wc = C('#f4f1ea'); f.box(a, b, y - 0.24, y + 0.02, c, c + 0.06, wc); f.box(a, b, y - 0.24, y + 0.02, d - 0.06, d, wc); f.box(a, a + 0.06, y - 0.24, y + 0.02, c, d, wc); f.box(b - 0.06, b, y - 0.24, y + 0.02, c, d, wc);
  gb('trim').box(a + 0.06, b - 0.06, y - 0.05, y, c + 0.06, d - 0.06, C('#e9e3d6'));   // soffit
}
/** A solid (non-enterable) townhome unit: stucco volume, white door + stoop, porch light, windows, floor band. */
function townUnit(L, h = 6.4, ends = '') {
  const W = L.W, D = L.D; L.box('paint', 0, W, 0, h, 0, D, C(STUCCO), 2, true);
  L.box('paint', 0.8, 1.85, 0, 2.25, -0.06, 0, C('#f4f2ee')); L.box('trim', 0.66, 1.99, 2.25, 2.4, -0.1, 0, WHITE); for (const u of [0.66, 1.85]) L.box('trim', u, u + 0.14, 0, 2.25, -0.1, 0, WHITE);
  L.flat('concrete', 0.5, 2.2, -1.5, 0, 0.07, C('#cfc8bb'), 3); { const [x, z] = L.P(2.15, -0.12); lantern(x, 2.0, z); }
  windows(L, { u0: 2.4, u1: W - 0.5, rows: [0.9], hgt: 1.4, wid: 1.8, step: W - 2.9, lit: 0.45, sill: WHITE });
  windows(L, { u0: 0.4, u1: W - 0.4, rows: [4.0], hgt: 1.35, wid: 1.2, step: (W - 0.8) / 2, lit: 0.5, sill: WHITE });
  L.box('trim', -0.02, W + 0.02, 3.05, 3.22, -0.07, D + 0.07, C('#efe7d8'));
  if (ends.includes('l')) windows(L, { u0: 4, u1: D - 4, rows: [4.0], hgt: 1.3, wid: 1.1, step: 6, lit: 0.4, sill: WHITE, w0: 0 });
  BUILDINGS.push({ ...L.rect(0, W, 0, D), h: h + 2.5, kind: 'house' });
}
/** A 4-unit building (two hip roofs) along x; `front` 'n' or 's'; `jay` = index of the enterable unit (or -1). */
function townBuilding(x0, z0, z1, front, jay = -1) {
  const h = 6.4, n = 4, uw = 8;
  for (let i = 0; i < n; i++) { if (i === jay) continue; const L = lot(x0 + i * uw, x0 + (i + 1) * uw, z0, z1, front); townUnit(L, h); }
  for (const k of [0, 1]) hipRoof(x0 + k * 16, x0 + (k + 1) * 16, z0, z1, h, 2.7, SHINGLE);
  for (let i = 1; i < n; i++) gb('trim').box(x0 + i * uw - 0.08, x0 + i * uw + 0.08, 0, h, z0 - 0.08, z1 + 0.08, C('#cdb894'));   // unit pilasters
}

/* ---------- canvases: the taxi-city canvas print and the DJ software on the TV ---------- */
function homeMaterials() {
  // yellow cab on a city street at dusk (the canvas print on the accent wall)
  { const c = cnv(640, 420), x = c.getContext('2d'), r = mulberry32(318);
    const sky = x.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, '#2a2140'); sky.addColorStop(0.55, '#c86a8a'); sky.addColorStop(1, '#f2b880'); x.fillStyle = sky; x.fillRect(0, 0, 640, 420);
    for (let i = 0; i < 26; i++) { const bx = r() * 640, bw = 30 + r() * 60, bh = 120 + r() * 230, gray = 40 + r() * 40; x.fillStyle = `rgb(${gray},${gray - 4},${gray + 10})`; x.fillRect(bx, 300 - bh, bw, bh + 140);
      for (let wy = 300 - bh + 8; wy < 290; wy += 11) for (let wx = bx + 4; wx < bx + bw - 6; wx += 9) if (r() < 0.55) { x.fillStyle = r() < 0.5 ? '#ffd98a' : '#ffefc4'; x.fillRect(wx, wy, 4, 6); } }
    for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(40,40,60,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(120 + i * 50, 40); x.lineTo(330, 250); x.stroke(); }   // bridge cables
    const road = x.createLinearGradient(0, 290, 0, 420); road.addColorStop(0, '#3a3440'); road.addColorStop(1, '#1d1a22'); x.fillStyle = road; x.beginPath(); x.moveTo(250, 290); x.lineTo(400, 290); x.lineTo(640, 420); x.lineTo(0, 420); x.closePath(); x.fill();
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,220,140,0.7)'; const t = i / 6; x.fillRect(320 - 4 + t * 10, 300 + t * t * 120, 6 + t * 10, 6 + t * 12); }
    x.fillStyle = '#f2c230'; x.beginPath(); x.roundRect(40, 300, 250, 84, 18); x.fill(); x.fillStyle = '#f7d65a'; x.beginPath(); x.roundRect(80, 262, 160, 48, 14); x.fill();   // the cab
    x.fillStyle = '#2a3a4a'; x.fillRect(96, 270, 60, 32); x.fillRect(164, 270, 62, 32); x.fillStyle = '#111'; for (const wx of [92, 238]) { x.beginPath(); x.arc(wx, 386, 24, 0, TAU); x.fill(); }
    x.fillStyle = '#fff6c8'; x.fillRect(266, 318, 22, 14); x.fillStyle = '#111'; x.font = '900 20px Arial Black, Impact'; x.fillText('TAXI', 128, 360); x.fillStyle = '#ffffff'; x.fillRect(140, 250, 40, 14);
    x.fillStyle = 'rgba(255,120,200,0.18)'; x.fillRect(0, 0, 640, 420);
    MAT.homeArt = new THREE.MeshStandardMaterial({ map: texFrom(c, { clamp: true }), roughness: 0.75 }); }
  // DJ software on the TV: two decks with waveforms, jog wheels, BPM, the library
  { const c = cnv(768, 432), x = c.getContext('2d'); x.fillStyle = '#0d1014'; x.fillRect(0, 0, 768, 432);
    const wave = (y, col, seed) => { const r = mulberry32(seed); x.fillStyle = col; for (let i = 0; i < 748; i += 2) { const a = 4 + Math.abs(Math.sin(i * 0.05 + seed)) * 18 * (0.4 + r()); x.fillRect(10 + i, y - a, 2, a * 2); } };
    wave(34, '#ff5a2e', 3); wave(78, '#2ea8ff', 9); x.fillStyle = '#ffffff'; x.fillRect(384, 8, 2, 100);
    for (const [cx, col, bpm, name] of [[150, '#ff5a2e', '128.00', 'DJ TILEO — Bay City Anthem'], [618, '#2ea8ff', '127.50', 'DJ TILEO — Ybor Nights (Edit)']]) {
      x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.arc(cx, 190, 58, 0, TAU); x.stroke(); x.strokeStyle = '#333a44'; x.lineWidth = 14; x.beginPath(); x.arc(cx, 190, 40, 0, TAU); x.stroke();
      x.fillStyle = '#ffffff'; x.font = '700 15px Segoe UI, Arial'; x.textAlign = 'center'; x.fillText(name, cx, 120); x.font = '800 26px Segoe UI, Arial'; x.fillStyle = col; x.fillText(bpm, cx + (cx < 384 ? 140 : -140), 196); x.font = '600 12px Segoe UI, Arial'; x.fillStyle = '#9aa4b0'; x.fillText('BPM', cx + (cx < 384 ? 140 : -140), 214); }
    x.fillStyle = '#1a1f26'; x.fillRect(300, 132, 168, 120); x.fillStyle = '#ff2d95'; for (let i = 0; i < 8; i++) x.fillRect(312 + (i % 4) * 38, 146 + Math.floor(i / 4) * 52, 30, 40);
    x.fillStyle = '#151a20'; x.fillRect(0, 268, 768, 164); x.textAlign = 'left'; x.font = '600 13px Segoe UI, Arial';
    ['Bay City Anthem · DJ TILEO · 128', 'Ybor Nights (Edit) · DJ TILEO · 127', 'Brandon Bounce · DJ TILEO · 100', 'Gasparilla Gold · DJ TILEO · 124', 'Causeway Sunset · DJ TILEO · 118', 'Hard Rock Night · DJ TILEO · 126', 'Dale Mabry Drive · DJ TILEO · 95'].forEach((t, i) => { x.fillStyle = i === 0 ? '#2a3442' : i % 2 ? '#171c22' : '#12161b'; x.fillRect(0, 276 + i * 22, 768, 21); x.fillStyle = i === 0 ? '#ffffff' : '#b8c2ce'; x.fillText(t, 14, 291 + i * 22); });
    MAT.homeDJ = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: texFrom(c, { clamp: true }), emissiveIntensity: 1.1, roughness: 0.3 }); }
}
function homePlane(key, x, y, z, w, h, yaw) { const g = new THREE.PlaneGeometry(w, h); g.rotateY(yaw); g.translate(x, y, z); batch(key, g); }

/* ---------- Jay's end unit ---------- */
function buildJayUnit() {
  const L = lot(HOME_UNIT_X0, HOME_UNIT_X0 + 8, HOME_UNIT_Z0, HOME_UNIT_Z0 + 18, 'n'), W = L.W, D = L.D, f2 = 3.2, h = 6.4, T = 0.35, TILE = C('#d9c7a6');
  L.P = (u, w) => [L.x0 + u, L.z0 + w]; L.dir = (du, dw) => L.out + Math.atan2(-du, -dw);   // mirrored frame: +u runs east, so walking in the TV is on the right and the sofa/window wall (the end wall) on the left, as in the photo
  shell(L, { h, T, key: 'paint', col: C(STUCCO), inCol: C('#efe9df'), floorKey: 'concrete', floorCol: TILE, ops: [{ u0: 0.75, u1: 1.85, type: 'door', top: 2.3, frame: '#ffffff' }, { u0: 3.0, u1: 6.6, type: 'glass', top: 2.2, sill: 0.9 }], parapet: false, cornice: false, roofRects: [[-0.1, W + 0.1, -0.1, D + 0.1]], ceil: '#f6f3ee' });
  L.box('paint', W, W + 0.05, 0, h, 0, D, C(STUCCO));                                          // end-unit exterior skin (east)
  L.box('trim', -0.02, W + 0.07, 3.05, 3.22, -0.07, D + 0.07, C('#efe7d8'));
  windows(L, { u0: 0.4, u1: W - 0.4, rows: [4.0], hgt: 1.35, wid: 1.2, step: (W - 0.8) / 2, lit: 0.9, sill: WHITE });
  { const [x, z] = L.P(2.15, -0.12); lantern(x, 2.0, z); paintSign('2', '#3a2a1a', '#f4f2ee', x + 0.0, 2.55, z, 0.28, 0.32, L.out, {}); }
  L.flat('concrete', 0.5, 2.2, -1.5, 0, 0.16, C('#cfc8bb'), 3);
  // east-side windows (living room + bedroom), outside panes
  for (const [w0, w1, y0, y1] of [[5.0, 6.3, 0.9, 2.4], [2.0, 3.3, 4.0, 5.3], [12.5, 13.8, 4.0, 5.3]]) { L.box('winLit', W + 0.05, W + 0.08, y0, y1, w0, w1, WHITE); L.box('trim', W + 0.05, W + 0.14, y0 - 0.14, y0, w0 - 0.1, w1 + 0.1, WHITE); }
  // floor tile joints
  { const g = gb('trim'), jc = C('#a8977a'); for (let u = 0.95; u < W - 0.4; u += 0.5) { const [a, b, c, d] = L.aabb(u - 0.004, u + 0.004, T, D - T); g.box(a, b, 0.035, 0.038, c, d, jc); }
    for (let w = 0.95; w < D - 0.4; w += 0.5) { const [a, b, c, d] = L.aabb(T, W - T, w - 0.004, w + 0.004); g.box(a, b, 0.035, 0.038, c, d, jc); } }
  // ===== living room =====
  L.box('paint', W - T - 0.02, W - T, 0, f2, T, 8.3, C('#56536a'));                         // gray-purple accent wall
  { const [x, z] = L.P(W - T - 0.05, 2.7); L.box('paint', W - T - 0.06, W - T - 0.02, 1.38, 2.92, 1.4, 4.0, C('#1a1a1a')); homePlane('homeArt', x - 0.01, 2.15, z, 2.5, 1.45, L.dir(-1, 0)); }
  { const g = gb('paint'), bc = C('#f8f8f6'); for (let y = 0.95; y < 2.38; y += 0.06) { const [a, b, c, d] = L.aabb(W - T - 0.07, W - T - 0.02, 5.0, 6.3); g.box(a, b, y, y + 0.035, c, d, bc); }
    L.box('winLit', W - T - 0.01, W - T, 0.9, 2.4, 5.0, 6.3, WHITE); }
  L.box('paint', 1.6, 6.6, 0.0, 0.03, 0.9, 6.7, C('#8f8a95'));                                  // gray shag rug
  couch(L, 1.0, 6.05, 6.95, 0, '-u', '#4b4b54'); couch(L, 3.7, 6.35, 5.75, 0, '-w', '#4b4b54');     // L-shaped sectional
  for (const [u0, u1, w0, w1, y0, y1, col] of [[7.0, 7.35, 1.2, 1.9, 0.45, 1.0, '#f2f0ff'], [6.95, 7.3, 2.1, 2.7, 0.45, 0.95, '#e6c8ff'], [6.95, 7.3, 3.0, 3.55, 0.45, 0.92, '#ffc0e0'], [4.0, 4.6, 5.95, 6.3, 0.45, 0.95, '#e6c8ff'], [5.0, 5.6, 5.95, 6.3, 0.45, 0.95, '#b23a4a'], [5.8, 6.3, 5.95, 6.3, 0.45, 0.92, '#8a5ab8']]) L.box('paint', u0, u1, y0, y1, w0, w1, C(col));
  L.box('paint', 4.6, 6.2, 0.45, 0.6, 5.3, 5.95, C('#b23a4a'));                                  // red throw
  // white coffee table with the DJ controller, laptop and headphones
  { const top = 0.44; L.box('paint', 3.4, 4.2, top - 0.04, top, 1.8, 4.0, C('#d2d3d6')); for (const [u, w] of [[3.45, 1.85], [4.15, 1.85], [3.45, 3.95], [4.15, 3.95]]) L.box('paint', u - 0.04, u + 0.04, 0, top - 0.04, w - 0.04, w + 0.04, C('#f6f6f6'));
    L.col(3.4, 4.2, 0, top, 1.8, 4.0, 1, 'table');
    L.box('paint', 3.5, 4.1, top, top + 0.05, 2.15, 2.95, C('#16161a')); for (const w of [2.33, 2.77]) { const [x, z] = L.P(3.8, w); addStatic('metal', place(cyl(0.085, 0.085, 0.02, 20), x, top + 0.06, z), C('#c9ccd4')); }
    L.box(nkey('#ff2d95'), 3.55, 3.62, top + 0.05, top + 0.06, 2.45, 2.65); L.box(nkey('#19d3ff'), 3.98, 4.05, top + 0.05, top + 0.06, 2.45, 2.65);
    L.box('metal', 3.55, 4.05, top, top + 0.02, 3.05, 3.4, C('#c9ccd4')); { const [x, z] = L.P(3.6, 3.22); const g = new THREE.PlaneGeometry(0.34, 0.24); g.rotateY(L.dir(1, 0)); g.rotateZ(0); g.translate(x - 0.02, top + 0.14, z); batch('homeDJ', g); L.box('metal', 3.56, 3.58, top, top + 0.26, 3.05, 3.4, C('#c9ccd4')); }
    { const [x, z] = L.P(3.75, 1.98); addStatic('paint', place(new THREE.TorusGeometry(0.09, 0.018, 6, 16, Math.PI), x, top + 0.02, z, Math.PI / 2, 0, 0), C('#111')); }
    L.box('paint', 6.0, 6.45, 0, 0.52, 0.55, 0.95, C('#f4f4f4')); L.box('paint', 6.0, 6.45, 0.2, 0.42, 0.54, 0.56, C('#222'));   // the controller's box on the floor
    const [sx, sz] = L.P(2.45, 2.9); HOME.danceSeat = addSeat('dance', sx, sz, L.dir(1, 0), 0, { label: 'Practice a Mix on the Controller & Dance 🎧', home: true }); }
  // cube media console + TV with the DJ software + purple LEDs; tall black cube shelf
  { L.box('paint', T, T + 0.4, 0, 0.78, 2.4, 5.4, C('#8c8682'), 2, true, 1); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const w0 = 2.5 + i * 0.73, y0 = 0.05 + j * 0.37; L.box('paint', T + 0.4, T + 0.41, y0, y0 + 0.32, w0, w0 + 0.65, C(i + j === 2 ? '#4a3a2a' : '#9b9590')); }
    L.box('paint', T, T + 0.06, 1.0, 1.95, 2.55, 5.25, C('#0a0a0c')); { const [x, z] = L.P(T + 0.07, 3.9); homePlane('homeDJ', x, 1.475, z, 2.6, 0.88, L.dir(1, 0)); }
    L.box(nkey('#6a2dbf'), T + 0.01, T + 0.03, 0.97, 0.99, 2.5, 5.3); L.box(nkey('#6a2dbf'), T + 0.01, T + 0.03, 1.96, 1.98, 2.5, 5.3);
    L.box('paint', T, T + 0.42, 0, 1.65, 5.6, 6.4, C('#141416'), 2, true, 1); L.box(nkey('#7a3ad0'), T + 0.38, T + 0.42, 0.05, 1.6, 5.62, 5.64);
    { const [x, z] = L.P(T + 0.2, 6.0); addStatic('paint', place(cyl(0.07, 0.06, 0.22, 10), x, 1.76, z), C('#d8d8e0')); addStatic('paint', place(new THREE.SphereGeometry(0.16, 10, 8), x, 1.98, z), C('#f2c230')); }
    for (let i = 0; i < 6; i++) { const [x, z] = L.P(T + 0.43, 2.6 + i * 0.5); batch('bulb', place(new THREE.SphereGeometry(0.018, 6, 4), x, 0.86 + (i % 2) * 0.03, z)); } }
  { const [x, z] = L.P(7.1, 6.95); addStatic('metal', place(cyl(0.015, 0.015, 1.7, 6), x, 0.85, z), C('#141414')); addStatic('paint', place(new THREE.ConeGeometry(0.22, 0.26, 14, 1, true), x, 1.75, z), C('#f4f2ec')); batch('bulb', place(new THREE.SphereGeometry(0.05, 8, 6), x, 1.68, z)); addCircle(x, z, 0.2, -1, 1.9, 1); }
  { const [x, z] = L.P(6.2, 6.85); planter(x, z, 0, 0.8); }
  { const [x, z] = L.P(4.6, 8.7); addStatic('metal', place(new THREE.SphereGeometry(0.26, 14, 10), x, 2.25, z, 0, 0, 0, 1, 1, 0.35), C('#d8d8f0')); addStatic('metal', place(cyl(0.004, 0.004, 1.45, 4), x, 1.3, z), C('#ffffff')); }   // balloon
  // two white doors on the hallway wall (closet + powder room)
  for (const [w0, w1] of [[8.9, 9.8], [10.3, 11.2]]) { L.box('paint', T, T + 0.04, 0, 2.1, w0, w1, C('#f6f6f4')); L.box('trim', T, T + 0.07, 2.1, 2.2, w0 - 0.08, w1 + 0.08, WHITE); const [x, z] = L.P(T + 0.07, w1 - 0.12); batch('bulb', place(new THREE.SphereGeometry(0.03, 6, 4), x, 1.0, z)); }
  // ===== dining =====
  { L.box('paint', 3.3, 5.3, 0.74, 0.79, 8.6, 9.8, C('#5a4030')); for (const [u, w] of [[3.4, 8.7], [5.2, 8.7], [3.4, 9.7], [5.2, 9.7]]) L.box('paint', u - 0.04, u + 0.04, 0, 0.74, w - 0.04, w + 0.04, C('#8d8d92')); L.col(3.3, 5.3, 0, 0.8, 8.6, 9.8, 1, 'table');
    for (const [u, w, f] of [[3.8, 8.05, 1], [4.8, 8.05, 1], [3.8, 10.35, -1], [4.8, 10.35, -1]]) { L.box('paint', u - 0.22, u + 0.22, 0.44, 0.49, w - 0.22, w + 0.22, C('#8d8d92')); L.box('paint', u - 0.22, u + 0.22, 0.49, 1.15, w - f * 0.22 - 0.03, w - f * 0.22 + 0.03, C('#8d8d92'));
      const [x, z] = L.P(u, w); addSeat('cafe', x, z, L.dir(0, f), 0.45, { label: 'Sit at the Dining Table' }); } }
  // ===== kitchen: breakfast bar, wood cabinets, stove + microwave, black fridge, sink =====
  bar(L, { along: 'u', s0: 2.9, s1: W - T - 0.05, c: 12.1, side: -1, item: 'homemeal', body: '#6a4a2c', top: '#3b3632', label: 'Cook & Eat Dinner (free)', staff: false, bottles: false, back: false });
  { const cab = C('#8a5a32'), ctop = C('#3b3632'); L.box('paint', W - T - 0.62, W - T, 0, 0.88, 12.9, 16.3, cab, 2, true, 1); L.box('paint', W - T - 0.66, W - T, 0.88, 0.92, 12.9, 16.3, ctop); L.box('paint', W - T - 0.36, W - T, 1.45, 2.3, 12.9, 14.1, cab); L.box('paint', W - T - 0.36, W - T, 1.45, 2.3, 15.0, 16.3, cab); L.box('paint', W - T - 0.36, W - T, 1.85, 2.3, 14.1, 15.0, cab);
    L.box('paint', 5.55, W - T - 0.8, 0, 0.88, D - T - 0.62, D - T, cab, 2, true, 1); L.box('paint', 5.55, W - T - 0.8, 0.88, 0.92, D - T - 0.66, D - T, ctop);
    L.box('metal', W - T - 0.62, W - T - 0.02, 0.92, 0.95, 14.2, 14.9, C('#1a1a1a')); L.box('metal', W - T - 0.38, W - T, 1.45, 1.8, 14.2, 14.9, C('#1d1d20'));
    L.box('metal', W - T - 0.5, W - T - 0.1, 0.9, 0.93, 13.1, 13.7, C('#b8bec6')); const [wx, wz] = L.P(W - T - 0.6, 13.4); INTERACT.push({ x: wx, y: 1, z: wz, r: 1.3, kind: 'home', label: 'Drink a Glass of Water', act: () => lifeAct('water') });
    L.box('metal', W - T - 0.78, W - T, 0, 1.85, 16.4, D - T, C('#141416'), 2, true, 1); const [fx, fz] = L.P(W - T - 1.1, 16.9); INTERACT.push({ x: fx, y: 1, z: fz, r: 1.4, kind: 'home', label: 'Pre-Game Shots (+Buzz, +Mood)', act: () => lifeAct('pregame') });
    for (let k = 0; k < 4; k++) { const [x, z] = L.P(3.2 + k * 0.25, 12.1); addStatic('paint', place(new THREE.SphereGeometry(0.05, 6, 4), x, 1.12, z), C(['#f2c230', '#ff6a3a', '#7ac943', '#f2c230'][k])); } }
  // back wall: sliding door behind burgundy curtains
  L.box('storeGlass', 1.6, 5.2, 0.05, 2.3, D - T - 0.02, D - T, WHITE); for (const [u0, u1] of [[1.4, 2.6], [4.2, 5.4]]) for (let u = u0; u < u1 - 0.01; u += 0.2) L.box('paint', u, u + 0.2, 0.05, 2.45, D - T - 0.16 + ((u - u0) / 0.2 % 2 < 1 ? 0 : 0.04), D - T - 0.08, C('#6a0f1e'));
  L.box('metal', 1.3, 5.5, 2.45, 2.5, D - T - 0.14, D - T - 0.1, C('#2a2a2a'));
  // recessed ceiling lights
  for (const [u, w] of [[4, 2.5], [4, 6.5], [4, 9.5], [4.5, 13.5], [4.5, 16]]) { const [x, z] = L.P(u, w); batch('bulb', place(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), x, f2 - 0.36, z)); }
  // stairs up from the kitchen (rising toward the front) + upstairs floor
  stairs(L, T, 1.45, D - T - 0.75, 12.0, 0, f2, 'w', 'wood', C('#7a5a3a')); rail(L, 1.45, 1.5, 12.0, D - T - 0.75, f2, 'iron', 1.0);
  for (const r of rectHoles([T, W - T, T, D - T], [[T, 1.45, 12.0, D - T - 0.75]])) slab(L, r[0], r[1], r[2], r[3], f2, 'wood', C('#a07a50'), 0.3);
  rail(L, T, 1.45, D - T - 0.78, D - T - 0.73, f2, 'iron', 1.0);
  for (const r of rectHoles([T, W - T, T, D - T], [[T, 1.45, 12.0, D - T - 0.75]])) L.box('paint', r[0], r[1], f2 - 0.32, f2 - 0.3, r[2], r[3], C('#aea89f'));   // painted ceiling under the upstairs floor
  const R1 = room(L, { id: 'home', name: 'Jay’s Townhome', y0: -0.5, y1: f2 - 0.2, ceil: f2 - 0.35, light: ['#ffeccc', '#e2d2ff'], lights: [[0.5, 0.31], [0.55, 0.56], [0.5, 0.86]], lh: 2.8 }); R1.lightK = 0.42;   // lh counts from y0 (-0.5): bulbs ~0.6 m under the ceiling, none over the coffee table
  // ===== upstairs: bedroom (front), bath, studio (back) =====
  const y2 = f2, wall = (u0, u1, w0, w1, y0 = y2, y1 = h - 0.35) => L.box('paint', u0, u1, y0, y1, w0, w1, C('#efe9df'), 2, true);
  wall(T, 0.6, 8.2, 8.34); wall(1.6, W - T, 8.2, 8.34); wall(0.6, 1.6, 8.2, 8.34, y2 + 2.2);           // bedroom wall + doorway
  wall(2.6, 2.74, 8.34, 10.4); wall(2.6, 2.74, 11.4, 12.0); wall(2.6, 2.74, 10.4, 11.4, y2 + 2.2); wall(2.6, W - T, 12.0, 12.14);   // bathroom
  { L.box('paint', 3.6, W - T - 0.05, y2, y2 + 0.5, 1.2, 3.4, C('#e8e4ee'), 2, true, 1); L.box('paint', 3.6, W - T - 0.05, y2 + 0.5, y2 + 0.68, 1.2, 3.4, C('#7a5ab0')); L.box('paint', W - T - 0.12, W - T - 0.02, y2, y2 + 1.3, 1.0, 3.6, C('#3a3442'));
    for (const w of [0.65, 3.95]) L.box('paint', W - T - 0.5, W - T - 0.05, y2, y2 + 0.55, w - 0.25, w + 0.25, C('#3a3442')); L.box(nkey('#9a4dff'), W - T - 0.1, W - T - 0.08, y2 + 1.28, y2 + 1.31, 1.0, 3.6);
    const [x, z] = L.P(5.4, 2.3); INTERACT.push({ x, y: y2 + 1, z, r: 1.8, kind: 'home', label: 'Sleep — End the Night 🌙', act: () => lifeAct('sleep') }); }
  { L.box('wood', 3.2, 6.6, y2, y2 + 2.3, 7.55, 8.2, C('#6a4a30'), 2, true, 1); const [x, z] = L.P(4.9, 6.9); INTERACT.push({ x, y: y2 + 1, z, r: 1.6, kind: 'home', label: 'Wardrobe — Pick Tonight’s Fit', act: () => openWardrobe() }); }
  L.box('paint', 1.0, 3.2, y2, y2 + 0.02, 3.0, 6.2, C('#8f8a95'));
  { L.box('storeGlass', 5.6, 5.65, y2, y2 + 2.2, 8.34, 10.0, WHITE); L.box('metal', 5.65, W - T, y2, y2 + 0.08, 8.34, 10.0, C('#cfd8dc')); const [x, z] = L.P(6.6, 9.2); INTERACT.push({ x, y: y2 + 1, z, r: 1.5, kind: 'home', label: 'Take a Shower 🚿', act: () => lifeAct('shower') });
    L.box('paint', 3.0, 4.8, y2, y2 + 0.85, 11.45, 12.0, C('#f4f4f4'), 2, true, 1); L.box('metal', 3.1, 4.7, y2 + 1.15, y2 + 2.15, 11.98, 12.0, C('#cfe8ff')); const [gx, gz] = L.P(3.9, 11.0); INTERACT.push({ x: gx, y: y2 + 1, z: gz, r: 1.4, kind: 'home', label: 'Groom: Brush · Cologne · Line-Up ✨', act: () => lifeAct('groom') }); }
  { L.box('wood', 2.6, W - T, y2, y2 + 0.76, D - T - 0.7, D - T, C('#2a2a2e'), 2, true, 1); const [x, z] = L.P(5.4, D - T - 0.05); tv(x, y2 + 1.35, z, 1.5, 0.85, L.dir(0, -1)); const [x2, z2] = L.P(3.6, D - T - 0.05); tv(x2, y2 + 1.3, z2, 0.9, 0.6, L.dir(0, -1));
    L.box(nkey('#9a4dff'), 2.6, W - T, y2 + 0.76, y2 + 0.78, D - T - 0.72, D - T - 0.7); const [ix, iz] = L.P(4.8, 15.6); INTERACT.push({ x: ix, y: y2 + 1, z: iz, r: 1.6, kind: 'home', label: 'Workstation: Edit Shoots · Bookings 💻', act: () => lifeAct('workstation') }); }
  const R2 = room(L, { id: 'home2', name: 'Jay’s Townhome — Upstairs', y0: f2 - 0.2, y1: h, ceil: h - 0.4, light: ['#ffeccc', '#e2d2ff'], lights: [[0.5, 0.25], [0.5, 0.75]], lh: 2.35 }); R2.lightK = 0.55;   // lh counts from y0 (upstairs floor)
  BUILDINGS.push({ ...L.rect(0, W, 0, D), h: h + 2.5, kind: 'house' });
  const [hx, hz] = L.P(2.2, 7.2); HOME.spawn = { x: hx, z: hz, yaw: L.dir(0, -1) }; const [dx, dz] = L.P(1.3, -2.2); HOME.door = { x: dx, z: dz, yaw: L.dir(0, 1) };
  venue({ id: 'home', name: 'Jay’s Townhome (Home)', addr: 'Lakeview Village · Brandon (gated)', cat: 'home', icon: '🏠', color: '#ffd166', rect: L.rect(0, W, 0, D), h: 9, door: HOME.door, blurb: 'Pre-game hub: practice on the controller, shower, groom, wardrobe, pre-game, workstation, sleep.' });
}

/* ---------- the community ---------- */
function buildCommunity() {
  homeMaterials();
  const X0 = 1211.5, X1 = 1338.5, Z0 = 11.5, Z1 = 138.5, GZ0 = 59.5, GZ1 = 76.5, asph = gb('asphalt'), mk = gb('marking');
  // perimeter: tan stucco wall with stone pillars, open at the gate
  const wallSeg = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 7)), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    if (alongX) { gb('paint').box(Math.min(ax, bx), Math.max(ax, bx), 0, 1.9, az - 0.18, az + 0.18, C(STUCCO)); addBox(Math.min(ax, bx), Math.max(ax, bx), az - 0.25, az + 0.25, -1, 2.2, 7, 'wall'); }
    else { gb('paint').box(ax - 0.18, ax + 0.18, 0, 1.9, Math.min(az, bz), Math.max(az, bz), C(STUCCO)); addBox(ax - 0.25, ax + 0.25, Math.min(az, bz), Math.max(az, bz), -1, 2.2, 7, 'wall'); }
    gb('trim').box(alongX ? Math.min(ax, bx) : ax - 0.24, alongX ? Math.max(ax, bx) : ax + 0.24, 1.9, 1.98, alongX ? az - 0.24 : Math.min(az, bz), alongX ? az + 0.24 : Math.max(az, bz), C('#e8dcc4'));
    for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; gb('concrete').box(x - 0.38, x + 0.38, 0, 2.25, z - 0.38, z + 0.38, C(STONE), 2); gb('trim').box(x - 0.46, x + 0.46, 2.25, 2.38, z - 0.46, z + 0.46, C('#d9cdb6')); } };
  wallSeg(X0, Z0, X1, Z0); wallSeg(X1, Z0, X1, Z1); wallSeg(X1, Z1, X0, Z1); wallSeg(X0, Z1, X0, GZ1 + 4); wallSeg(X0, GZ0 - 4, X0, Z0);
  // entrance monuments (stone + stucco) with the community sign, hedges and palms
  for (const [z0, z1] of [[GZ0 - 4.5, GZ0 - 0.6], [GZ1 + 0.6, GZ1 + 4.5]]) { gb('concrete').box(X0 - 0.6, X0 + 0.6, 0, 0.75, z0, z1, C(STONE), 2); gb('paint').box(X0 - 0.5, X0 + 0.5, 0.75, 2.3, z0 + 0.1, z1 - 0.1, C(STUCCO)); gb('concrete').box(X0 - 0.62, X0 + 0.62, 2.3, 2.45, z0 - 0.05, z1 + 0.05, C('#d9cdb6'), 2);
    for (const z of [z0, z1]) gb('concrete').box(X0 - 0.55, X0 + 0.55, 0, 2.7, z - 0.4, z + 0.4, C(STONE), 2); addBox(X0 - 0.7, X0 + 0.7, z0 - 0.4, z1 + 0.4, -1, 2.8, 7, 'wall'); }
  paintSign('LAKEVIEW VILLAGE', '#5a4a3a', '#efe4cc', X0 - 0.55, 1.65, GZ1 + 2.55, 2.9, 0.5, -Math.PI / 2, { serif: true, sub: 'A GATED COMMUNITY', subColor: '#6e6156', back: '#efe4cc' });
  for (const z of [GZ0 - 7, GZ1 + 7]) { addPalm(X0 - 2.2, z, 1.0); addPalm(X0 + 3, z + (z < 68 ? -3 : 3), 0.95); }
  for (const [z0, z1] of [[Z0 + 2, GZ0 - 5], [GZ1 + 5, Z1 - 2]]) gb('paint').box(X0 + 0.4, X0 + 1.4, 0, 0.9, z0, z1, C('#3f6a2a'));
  // entry drive: two lanes around a palm median with the gatehouse
  asph.flat(1206.5, 1262, GZ0, GZ1, 0.03, WHITE, 12);
  const MZ0 = 65, MZ1 = 71, MX0 = 1215, MX1 = 1256;
  gb('concrete').box(MX0, MX1, 0, 0.16, MZ0, MZ1, C('#d6d0c4'), 3); grassPatch(MX0 + 0.25, MX1 - 0.25, MZ0 + 0.25, MZ1 - 0.25); addBox(MX0, MX1, MZ0, MZ1, -1, 1.2, 2, 'median');
  for (const x of [1218, 1223, 1250, 1254]) addPalm(x, 68, 1.0); for (const x of [1220.5, 1226, 1247.5, 1252]) addStatic('paint', place(new THREE.SphereGeometry(0.9, 8, 6), x, 0.6, 68, 0, 0, 0, 1.3, 0.7, 1.0), C('#3f6a2a'));
  for (let x = 1209; x < 1260; x += 3.2) for (const z of [GZ0 + 0.2, GZ1 - 0.2]) mk.flat(x, x + 1.8, z - 0.06, z + 0.06, 0.045, C('#f4f4f0'));
  mk.flat(1258, 1258.5, MZ1 + 0.3, GZ1 - 0.3, 0.045, C('#f4f4f0'));
  { // gatehouse: stucco booth with white trim, windows to both lanes, a hip roof over columns
    const x0 = 1235, x1 = 1241, z0 = 65.6, z1 = 70.4, hgt = 3.0;
    gb('paint').box(x0, x1, 0, hgt, z0, z1, C('#e9dcc2'), 2); addBox(x0, x1, z0, z1, -1, hgt, 7, 'gatehouse'); gb('trim').box(x0 - 0.05, x1 + 0.05, 0, 0.5, z0 - 0.05, z1 + 0.05, C('#cdbd9f'));
    for (const z of [z0 - 0.02, z1 + 0.02]) { gb('winLit').box(x0 + 0.8, x1 - 0.8, 1.0, 2.3, z - 0.02, z + 0.02, WHITE); gb('trim').box(x0 + 0.65, x1 - 0.65, 0.9, 1.0, z - 0.08, z + 0.08, WHITE); }
    gb('paint').box(x1 - 0.02, x1 + 0.02, 0, 2.3, 67.4, 68.6, C('#f4f2ee'));
    for (const [cx, cz] of [[x0 - 1.2, 63.9], [x1 + 1.2, 63.9], [x0 - 1.2, 72.1], [x1 + 1.2, 72.1]]) { addStatic('paint', place(cyl(0.16, 0.18, hgt, 10), cx, hgt / 2, cz), C('#f4f2ee')); addCircle(cx, cz, 0.22, -1, hgt, 7, 'column'); }
    hipRoof(x0 - 1.2, x1 + 1.2, 63.9, 72.1, hgt, 1.7, '#8a7f74', 0.45); lantern(x0 - 0.1, 2.3, 68);
    // boom gates (raised) + call box
    for (const z of [GZ0 + 0.6, GZ1 - 0.6]) { addStatic('metal', place(box(0.32, 1.1, 0.32), 1244.5, 0.55, z), C('#e9e9e9')); addCircle(1244.5, z, 0.25, -1, 1.2, 7); const arm = new THREE.BoxGeometry(0.09, 0.09, 4.6); arm.translate(0, 0, (z < 68 ? 1 : -1) * 2.3); arm.rotateX((z < 68 ? -1 : 1) * 1.25); arm.translate(1244.5, 1.15, z); batch('paint', tint(arm, C('#d8262e')));
      for (let k = 0; k < 4; k++) { const st = new THREE.BoxGeometry(0.1, 0.1, 0.5); st.translate(0, 0, (z < 68 ? 1 : -1) * (0.6 + k * 1.1)); st.rotateX((z < 68 ? -1 : 1) * 1.25); st.translate(1244.5, 1.15, z); batch('paint', tint(st, C('#ffffff'))); } }
    addStatic('metal', place(box(0.3, 1.3, 0.25), 1229, 0.81, MZ1 - 0.45), C('#2a2a2a'));
    paintSign('RESIDENTS →', '#ffffff', '#1f4a3a', 1224, 2.0, GZ1 + 0.9, 1.6, 0.4, -Math.PI / 2, { back: '#1f4a3a' }); paintSign('VISITORS STOP AT GATE', '#ffffff', '#8a1a1a', 1224, 1.55, GZ1 + 0.9, 1.6, 0.32, -Math.PI / 2, { back: '#8a1a1a' });
    addStatic('metal', place(cyl(0.04, 0.04, 1.6, 6), 1224, 0.8, GZ1 + 0.95), C('#888')); addCircle(1224, GZ1 + 0.95, 0.1, -1, 2.2, 3);
  }
  for (const [x, z, ry] of [[1214, GZ0 - 1.5, Math.PI / 2], [1214, GZ1 + 1.5, Math.PI / 2], [1258, GZ0 - 1.2, -Math.PI / 2]]) addLamp('post', x, z, ry, 0, 1.25);
  // roundabout with a palm island, parking courts north and south
  const RX = 1268, RZ = 66; { const g = new THREE.CircleGeometry(11.5, 40); g.rotateX(-Math.PI / 2); g.translate(RX, 0.045, RZ); batch('asphalt', tint(g, WHITE));
    addStatic('concrete', place(cyl(5.2, 5.2, 0.16, 32), RX, 0.08, RZ), C('#d6d0c4')); const gi = new THREE.CircleGeometry(4.95, 28); gi.rotateX(-Math.PI / 2); gi.translate(RX, 0.17, RZ); batch('grass', tint(gi, WHITE)); addCircle(RX, RZ, 5.2, -1, 1.2, 2, 'island');
    for (let i = 0; i < 3; i++) addPalm(RX + Math.cos(i * 2.1) * 2.4, RZ + Math.sin(i * 2.1) * 2.4, 1.05); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; addStatic('paint', place(new THREE.SphereGeometry(0.55, 7, 5), RX + Math.cos(a) * 4.2, 0.5, RZ + Math.sin(a) * 4.2, 0, 0, 0, 1, 0.65, 1), C(i % 2 ? '#4f7a32' : '#c8508a')); } }
  asph.flat(1214, 1336, 41, 54.6, 0.03, WHITE, 12); asph.flat(1262, 1274, 54.6, 57, 0.03, WHITE, 12);                 // north court (+ link)
  asph.flat(1262, 1274, 75, 82, 0.03, WHITE, 12); asph.flat(1240, 1324, 82, 96, 0.03, WHITE, 12);                     // south court (+ link)
  gb('concrete').box(1240, 1324, 0, 0.14, 96, 98, C('#d6d2c8'), 3); gb('concrete').box(1214, 1336, 0, 0.14, 36, 41, C('#d6d2c8'), 3);   // sidewalks
  for (let x = 1262.4; x < 1323; x += 2.8) mk.flat(x - 0.06, x + 0.06, 88.4, 95.6, 0.045, C('#f4f4f0'));
  for (let x = 1215; x < 1336; x += 2.8) if (x < 1258 || x > 1278) mk.flat(x - 0.06, x + 0.06, 41.4, 48.6, 0.045, C('#f4f4f0'));
  for (let k = 0; k < 6; k++) mk.flat(1264 + k * 1.6, 1264.8 + k * 1.6, 96.1, 97.9, 0.16, C('#f4f4f0'));             // crosswalk to the pool/sidewalk
  // parked residents' cars (free spaces) — leaving Jay's stall open
  HOME.car = { x: 1314.2, z: 92.2, yaw: Math.PI };
  for (let x = 1263.8; x < 1322; x += 2.8) if (Math.abs(x - HOME.car.x) > 1) addSpot(x, 92.2, 0, 'home', 'free', 0);
  for (let x = 1216.4; x < 1335; x += 2.8) if (x < 1257 || x > 1279) addSpot(x, 45, Math.PI, 'home', 'free', 0);
  // the buildings
  townBuilding(1222, 18, 36, 's'); townBuilding(1286, 18, 36, 's'); townBuilding(1286, 98, 116, 'n', 3); buildJayUnit();
  // community pool: notched pool, coping, sun deck, loungers + umbrellas, cabana, fence
  { const D0x = 1240, D1x = 1281, D0z = 99, D1z = 131;
    gb('concrete').box(D0x, D1x, 0, 0.1, D0z, D1z, C('#e7dcc6'), 4);
    const P0x = 1248, P1x = 1268, P0z = 110, P1z = 120, n = 1.6, water = [[P0x + n, P1x - n, P0z, P1z], [P0x, P0x + n, P0z + n, P1z - n], [P1x - n, P1x, P0z + n, P1z - n]];
    for (const [a, b, c, d] of water) { const g = new THREE.PlaneGeometry(b - a, d - c); g.rotateX(-Math.PI / 2); g.translate((a + b) / 2, 0.11, (c + d) / 2); scene.add(new THREE.Mesh(g, MAT.poolWater)); addBox(a, b, c, d, -1, 0.6, 1, 'pool'); }
    const cop = (a, b, c, d) => gb('concrete').box(a, b, 0.1, 0.2, c, d, C('#f4efe4'), 3), cw = 0.4;
    cop(P0x + n - cw, P1x - n + cw, P0z - cw, P0z); cop(P0x + n - cw, P1x - n + cw, P1z, P1z + cw); cop(P0x - cw, P0x, P0z + n - cw, P1z - n + cw); cop(P1x, P1x + cw, P0z + n - cw, P1z - n + cw);
    cop(P0x - cw, P0x + n, P0z + n - cw, P0z + n); cop(P0x - cw, P0x + n, P1z - n, P1z - n + cw); cop(P1x - n, P1x + cw, P0z + n - cw, P0z + n); cop(P1x - n, P1x + cw, P1z - n, P1z - n + cw);
    cop(P0x + n - cw, P0x + n, P0z - cw, P0z + n); cop(P0x + n - cw, P0x + n, P1z - n, P1z + cw); cop(P1x - n, P1x - n + cw, P0z - cw, P0z + n); cop(P1x - n, P1x - n + cw, P1z - n, P1z + cw);
    for (let i = 0; i < 7; i++) { const x = 1249 + i * 2.8; for (const [z, yaw] of [[104.5, Math.PI], [125.5, 0]]) { batch('trim', place(loungerGeometry(), x, 0.1, z, 0, yaw)); addSeat('lounger', x, z, yaw, 0.5, { label: 'Lie on a Pool Lounger' }); } }
    for (const x of [1251.8, 1262.8]) for (const z of [103.5, 126.5]) umbrella(x, z, 0.1, '#2a7aa8');
    paintSign('POOL · DAWN TO DUSK · NO LIFEGUARD ON DUTY', '#1f3a5a', '#f4f0e6', 1258, 1.3, 99.3, 4.6, 0.4, Math.PI, { back: '#f4f0e6' });
    // cabana / pool house
    { const x0 = 1271, x1 = 1279, z0 = 103, z1 = 111; gb('paint').box(x0, x1, 0, 3.0, z0, z1, C(STUCCO), 2); addBox(x0, x1, z0, z1, -1, 3, 7, 'cabana'); hipRoof(x0, x1, z0, z1, 3.0, 2.2, SHINGLE, 0.6);
      gb('paint').box(x0 - 0.04, x0, 0, 2.2, 106.4, 107.6, C('#f4f2ee')); gb('winLit').box(x0 - 0.04, x0, 1.1, 2.0, 104, 105.4, WHITE); gb('winLit').box(x0 - 0.04, x0, 1.1, 2.0, 108.6, 110, WHITE); }
    // aluminum pool fence with a gate opening toward the parking court
    for (const [ax, az, bx, bz, gaps] of [[D0x, D0z, D1x, D0z, [[1263, 1269]]], [D1x, D0z, D1x, D1z, []], [D1x, D1z, D0x, D1z, []], [D0x, D1z, D0x, D0z, []]]) railing(ax, az, bx, bz, gaps.map(([a, b]) => [a - D0x, b - D0x]), { color: '#1b1b1b' });
    for (const [x, z] of [[1243, 102], [1243, 128], [1277, 128], [1278.5, 114]]) addPalm(x, z, 0.95);
  }
  // lawns, hedges, palms
  for (const [a, b, c, d] of [[1212, 1338, 12, 17.4], [1254, 1284.5, 17.4, 36], [1319.6, 1338, 12, 36], [1212, 1220.4, 12, 36], [1212, 1261.5, 54.8, GZ0 - 0.2], [1274.5, 1338, 54.8, 82], [1212, 1239.6, GZ1 + 0.2, 138], [1239.6, 1262, GZ1 + 0.2, 82], [1324.2, 1338, 82, 138], [1240, 1324, 131, 138], [1281, 1285.6, 98, 131], [1285.6, 1324.2, 116.6, 131], [1318.1, 1324.2, 98, 116.6]]) grassPatch(a, b, c, d);
  for (const [x, z] of [[1258, 28], [1270, 22], [1282, 30], [1325, 22], [1332, 30], [1216, 22], [1280, 60], [1300, 58], [1325, 60], [1336, 76], [1330, 90], [1330, 110], [1330, 128], [1300, 126], [1290, 124], [1220, 92], [1226, 110], [1222, 128], [1232, 84], [1252, 79]]) addPalm(x, z, 0.9);
  // mail kiosk + dog station by the north court
  { gb('paint').box(1262, 1266, 0, 1.6, 37, 39.6, C('#b9a888'), 2); hipRoof(1262, 1266, 37, 39.6, 2.3, 0.9, SHINGLE, 0.35); for (const [cx, cz] of [[1262, 37], [1266, 37], [1262, 39.6], [1266, 39.6]]) addStatic('paint', place(cyl(0.08, 0.08, 2.3, 6), cx, 1.15, cz), C('#f4f2ee'));
    addBox(1262, 1266, 37, 39.6, -1, 2.3, 7, 'kiosk'); paintSign('MAIL', '#ffffff', '#1f3a5a', 1264, 1.95, 39.65, 1.0, 0.3, 0, { back: '#1f3a5a' }); }
  // Waymo pickup outside the gate on Parsons, and the in-gate route a ride takes to Jay's door
  paintSign('WAYMO PICKUP', '#ffffff', '#1f6fe0', 1209.6, 1.9, GZ1 + 6.2, 1.8, 0.6, -Math.PI / 2, { back: '#1f6fe0' }); addStatic('metal', place(cyl(0.04, 0.04, 1.6, 6), 1209.7, 0.8, GZ1 + 6.2), C('#888')); addCircle(1209.7, GZ1 + 6.2, 0.1, -1, 2.2, 3);
  HOME.via = [{ x: 1204, z: 74, exact: true }, { x: 1212, z: 73.8, exact: true }, { x: 1240, z: 73.8, exact: true }, { x: 1256, z: 73.6, exact: true }, { x: 1262.5, z: 77.5, exact: true }, { x: 1268, z: 84.5, exact: true }, { x: 1290, z: 85, exact: true }, { x: 1308, z: 85, exact: true }];
}
