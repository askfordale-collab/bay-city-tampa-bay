
/* =====================================================================================
   7f. RAYMOND JAMES STADIUM — 4201 N Dale Mabry Hwy, West Tampa (on the new land north of Westshore)
       Researched (2026): opened 1998 (designed by HOK Sport, now Populous); ~65,000–69,000 seats, expandable to
       75,000; three levels (100, 200 club, 300); a 103-ft, 43-ton steel-and-concrete replica pirate ship in
       Buccaneer Cove behind the north end zone that fires its cannons, with a two-story fishing-village facade and
       an animatronic parrot; two 9,600 sq ft end-zone video boards plus corner boards. Concerts are end-stage in the
       SOUTH end zone with a GA floor; the seats behind the stage are curtained off. Neighbours: Steinbrenner Field
       across Dale Mabry, MLK Blvd to the south, Tampa Bay Blvd to the north, Himes Ave to the east.
       Here the concert stage stays up, so there is a show every night (lineup in RJS_SHOWS, all invented acts);
       Saturday night is Jay's own headline booking. Plain lettering only: no team or sponsor logos, blank sails.
   Local frame: origin at midfield (RJS.cx, RJS.cz), lx east, lz south. Floor ±32.5 × ±61 (corner radius 10).
   Bowl "d" = distance out from the floor edge: lower bowl 0–16, concourse 16–19.5, suites + 300 level 19.5–33.5,
   rim 33.5, outside wall 34.2. The U (E, SE, S, SW, W) has both decks; the north end has a lower bowl only, then
   the Cove deck (y 8.12) with the ship. The NW / NE corners are open field gates (ticket check).
   ===================================================================================== */
const RJS = { cx: 215, cz: -556, A: 32.5, B: 61, R0: 10, club: null, tex: null, ctx: null, scrT: 0, fx: [], beams: [], lasers: [], crowd: [], cu: null, npcs: null,
  ticket: -99, fwNight: -99, wildFx: false, lastPh: 'dark', fill: 0, cheerT: 4, beat: -1, beatN: 0, flames: [], cannons: [], rim: [], seats: [], gates: [], lamp: null };
const RJS_U = ['E', 'SE', 'S', 'SW', 'W'];
const RJS_LO = { d0: 0, n: 16, dep: 1, y0: 1.4, rise: 0.48 };    // 100 level
const RJS_NO = { d0: 0, n: 14, dep: 1, y0: 1.4, rise: 0.48 };    // north end, in front of the Cove
const RJS_UP = { d0: 19.5, n: 14, dep: 1, y0: 17, rise: 0.85 };  // 300 level (above the suites)
const RJS_CONC = 9.08, RJS_RIM = 31.5, RJS_OUT = 34.2, RJS_COVE = 8.12, RJS_STAGE = 2.4;
/** Nightly lineup by weekday (0 = Sunday). Invented acts; `music` is a radio station key from p6_audio.js. */
const RJS_SHOWS = [
  { act: 'The Palmettos', sub: 'Southern rock', music: 'rock', opener: 'Bayshore Drive', om: 'rock', col: ['#ff8a3d', '#ffd166'] },
  { act: 'Neon Gulf', sub: 'Synth-pop', music: 'synth', opener: 'Night Ferry', om: 'synth', col: ['#ff3e9a', '#3ec8ff'] },
  { act: 'Orquesta Séptima', sub: 'Salsa night', music: 'salsa', opener: 'Los Cigarreros', om: 'salsa', col: ['#ffb347', '#ff3e3e'] },
  { act: 'Sunset Static', sub: 'Synthwave live', music: 'synth', opener: 'Courtney Campbell', om: 'synth', col: ['#b05cff', '#ff7ab8'] },
  { act: 'The Hillsborough Kings', sub: 'Rock & roll', music: 'rock', opener: 'Cigar City Static', om: 'rock', col: ['#ff3e3e', '#ffffff'] },
  { act: 'Bay Afro Fest', sub: 'Afrobeats & amapiano', music: 'afro', opener: '813 Late Night', om: 'rnb', col: ['#ffd166', '#3dff7a'] },
  { act: 'DJ TILEO', sub: 'Stadium Takeover', music: 'tileo', opener: 'Sunset Static', om: 'synth', col: ['#ff3e9a', '#9b3dff'], jay: true },
];
const rjsW = (lx, lz) => [RJS.cx + lx, RJS.cz + lz];

/* ---------- geometry helpers (world-space quads, rings around the rounded floor) ---------- */
/** Quad a-b-c-d; flips the winding if its normal points away from the hint, so faces always face `nh`. */
function rjsQ(key, a, b, c, d, col, uv, nh) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
  if (nh && nx * nh[0] + ny * nh[1] + nz * nh[2] < 0) gb(key).quad(a, d, c, b, [-nx, -ny, -nz], [uv[0], uv[3], uv[2], uv[1]], col);
  else gb(key).quad(a, b, c, d, [nx, ny, nz], uv, col);
}
/** Points around the floor at distance d out from its edge, through the listed parts, with outward normals. */
function rjsRing(d, parts) {
  const { A, B, R0 } = RJS, a = A - R0, b = B - R0, r = R0 + d, out = []; let part = '';
  const push = (lx, lz, nx, nz) => { const p = out[out.length - 1]; if (p && Math.abs(p.lx - lx) + Math.abs(p.lz - lz) < 1e-6) { p.part = part; return; } out.push({ lx, lz, nx, nz, part }); };
  const arc = (sx, sz, t0, t1) => { for (let i = 0; i <= 6; i++) { const t = t0 + (t1 - t0) * i / 6, nx = Math.sin(t), nz = -Math.cos(t); push(sx * a + nx * r, sz * b + nz * r, nx, nz); } };
  const line = (x0, z0, x1, z1, nx, nz, n) => { for (let i = 0; i <= n; i++) push(lerp(x0, x1, i / n), lerp(z0, z1, i / n), nx, nz); };
  for (const p of parts) { part = p;
    if (p === 'N') line(-a, -(B + d), a, -(B + d), 0, -1, 4); else if (p === 'NE') arc(1, -1, 0, Math.PI / 2);
    else if (p === 'E') line(A + d, -b, A + d, b, 1, 0, 10); else if (p === 'SE') arc(1, 1, Math.PI / 2, Math.PI);
    else if (p === 'S') line(a, B + d, -a, B + d, 0, 1, 4); else if (p === 'SW') arc(-1, 1, Math.PI, 1.5 * Math.PI);
    else if (p === 'W') line(-(A + d), b, -(A + d), -b, -1, 0, 10); else if (p === 'NW') arc(-1, -1, 1.5 * Math.PI, 2 * Math.PI);
  }
  let s = 0; out.forEach((p, i) => { if (i) s += Math.hypot(p.lx - out[i - 1].lx, p.lz - out[i - 1].lz); p.s = s; });
  return out;
}
const rjsV = (p, y) => [RJS.cx + p.lx, y, RJS.cz + p.lz];
/** Vertical strip along ring d from y0 to y1 facing in (toward the field) or out. */
function rjsWall(parts, d, y0, y1, key, col, out = false, us = 4, vs = us, filter) {
  const R = rjsRing(d, parts);
  for (let i = 0; i + 1 < R.length; i++) { const p = R[i], q = R[i + 1]; if (filter && !filter(p)) continue; const sg = out ? 1 : -1;
    rjsQ(key, rjsV(p, y0), rjsV(q, y0), rjsV(q, y1), rjsV(p, y1), col, [[p.s / us, y0 / vs], [q.s / us, y0 / vs], [q.s / us, y1 / vs], [p.s / us, y1 / vs]], [sg * (p.nx + q.nx), 0, sg * (p.nz + q.nz)]); }
}
/** Horizontal band between rings d0 and d1 at height y (facing up, or down for soffits). */
function rjsBand(parts, d0, d1, y, key, col, down = false, us = 4) {
  const P = rjsRing(d0, parts), Q = rjsRing(d1, parts);
  for (let i = 0; i + 1 < P.length; i++) rjsQ(key, rjsV(P[i], y), rjsV(P[i + 1], y), rjsV(Q[i + 1], y), rjsV(Q[i], y), col,
    [[P[i].s / us, d0 / us], [P[i + 1].s / us, d0 / us], [P[i + 1].s / us, d1 / us], [P[i].s / us, d1 / us]], [0, down ? -1 : 1, 0]);
}
/** End cap of a run of parts: vertical quad across d0..d1 from y0 to y1, facing away from the run. */
function rjsCap(parts, atEnd, d0, d1, y0, y1, key, col) {
  const P = rjsRing(d0, parts), Q = rjsRing(d1, parts), i = atEnd ? P.length - 1 : 0, j = atEnd ? i - 1 : 1;
  const tx = P[i].lx - P[j].lx, tz = P[i].lz - P[j].lz;
  rjsQ(key, rjsV(P[i], y0), rjsV(Q[i], y0), rjsV(Q[i], y1), rjsV(P[i], y1), col, [[d0 / 4, y0 / 4], [d1 / 4, y0 / 4], [d1 / 4, y1 / 4], [d0 / 4, y1 / 4]], [tx, 0, tz]);
}
/** Seating tier: risers + treads + seat-back strips, with stepped end caps. Returns row info for crowd placement. */
function rjsTier(parts, T, seatCol, caps = true) {
  const rows = [], tread = C('#b8b3aa'), riser = C('#a39e95');
  for (let r = 0; r < T.n; r++) {
    const dA = T.d0 + r * T.dep, dB = dA + T.dep, yT = T.y0 + (r + 1) * T.rise, yB = yT - T.rise;
    rjsWall(parts, dA, yB, yT, 'concrete', riser, false, 3);
    rjsBand(parts, dA, dB, yT, 'concrete', tread, false, 3);
    const S = rjsRing(dB - 0.2, parts);
    for (let i = 0; i + 1 < S.length; i++) { const p = S[i], q = S[i + 1];
      rjsQ('rjsSeat', rjsV(p, yT), rjsV(q, yT), rjsV(q, yT + 0.46), rjsV(p, yT + 0.46), seatCol, [[p.s / 0.55, 0], [q.s / 0.55, 0], [q.s / 0.55, 1], [p.s / 0.55, 1]], [-(p.nx + q.nx), 0.15, -(p.nz + q.nz)]); }
    if (caps) { rjsCap(parts, false, dA, dB, 0, yT, 'concrete', riser); rjsCap(parts, true, dA, dB, 0, yT, 'concrete', riser); }
    rows.push({ dA, dB, yT });
  }
  return rows;
}
/** Line of thin cylinder between two world points (rigging, truss diagonals). */
function rjsLine(key, x0, y0, z0, x1, y1, z1, r, col) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dy, dz); if (len < 0.01) return;
  const g = cyl(r, r, len, 5), th = Math.acos(clamp(dy / len, -1, 1)), ph = Math.atan2(-dz, dx);
  g.rotateZ(-th); g.rotateY(ph); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); addStatic(key, g, col);
}
/** Axis-aligned collision boxes covering a quarter ring (stands corners). */
function rjsArcCols(sx, sz, r0, r1, t0, t1, y1) {
  const a = RJS.A - RJS.R0, b = RJS.B - RJS.R0, n = 6;
  for (let i = 0; i < n; i++) { const ta = t0 + (t1 - t0) * i / n, tb = t0 + (t1 - t0) * (i + 1) / n, xs = [], zs = [];
    for (const t of [ta, tb]) for (const r of [r0, r1]) { xs.push(sx * a + Math.sin(t) * r); zs.push(sz * b - Math.cos(t) * r); }
    const [x0, z0] = rjsW(Math.min(...xs), Math.min(...zs)), [x1, z1] = rjsW(Math.max(...xs), Math.max(...zs)); addBox(x0, x1, z0, z1, -1, y1, 3, 'stadium'); }
}

/* ---------- materials: seat backs, turf, stage floor, sails, screens (one live canvas), rim lights, lettering ---------- */
function rjsMaterials() {
  const S = o => new THREE.MeshStandardMaterial(o);
  { const c = cnv(64, 32), x = c.getContext('2d'); x.fillStyle = '#141414'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#ffffff';
    x.beginPath(); x.roundRect ? x.roundRect(5, 3, 54, 28, 6) : x.rect(5, 3, 54, 28); x.fill(); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(5, 22, 54, 9);
    MAT.rjsSeat = S({ map: texFrom(c), vertexColors: true, roughness: 0.55, metalness: 0.05 }); }
  { const W = 512, H = 1152, c = cnv(W, H), x = c.getContext('2d'), yd = H / 120;   // 120 yards incl. end zones, 53.3 yd wide
    for (let i = 0; i < 24; i++) { x.fillStyle = i % 2 ? '#3f7d32' : '#468a37'; x.fillRect(0, (10 + i * 5) * yd - 50 * yd / 10, W, 5 * yd); }
    for (const [z0, col] of [[0, '#6b1d22'], [110, '#6b1d22']]) { x.fillStyle = col; x.fillRect(0, z0 * yd, W, 10 * yd); x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 6;
      for (let k = -12; k < 24; k++) { x.beginPath(); x.moveTo(k * 40, z0 * yd); x.lineTo(k * 40 + 10 * yd, (z0 + 10) * yd); x.stroke(); } }
    x.strokeStyle = '#ffffff'; x.lineWidth = 5; x.strokeRect(3, 3, W - 6, H - 6); x.fillStyle = '#ffffff';
    for (let yv = 10; yv <= 110; yv += 5) { x.fillRect(0, yv * yd - 2, W, yv % 10 ? 3 : 5); }
    for (let yv = 11; yv < 110; yv++) { if (yv % 5 === 0) continue; for (const hx of [8, 200, 312, 504]) x.fillRect(hx - 6, yv * yd - 1.5, 12, 3); }
    x.font = '900 44px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 1; k < 10; k++) { const n = String(k <= 5 ? k * 10 : (10 - k) * 10), yy = (10 + k * 10) * yd;
      for (const [xx, rot] of [[60, Math.PI / 2], [W - 60, -Math.PI / 2]]) { x.save(); x.translate(xx, yy); x.rotate(rot); x.fillText(n, 0, 0); x.restore(); } }
    MAT.rjsTurf = S({ map: texFrom(c, { clamp: true }), roughness: 0.95 }); }
  { const c = cnv(128, 128), x = c.getContext('2d'); x.fillStyle = '#6c7177'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#555a60'; x.lineWidth = 2; x.strokeRect(1, 1, 126, 126);
    x.fillStyle = 'rgba(255,255,255,0.04)'; for (let i = 0; i < 16; i++) x.fillRect((i % 4) * 32 + 4, Math.floor(i / 4) * 32 + 4, 24, 24);
    MAT.rjsFloor = S({ map: texFrom(c), vertexColors: true, roughness: 0.7 }); }
  MAT.rjsSail = S({ color: 0xefe6cf, roughness: 0.9, side: THREE.DoubleSide, vertexColors: true });
  MAT.rjsLamp = S({ color: 0x222222, emissive: 0xf4f7ff, emissiveIntensity: 0.4, roughness: 0.4 });
  { const c = cnv(2048, 256), x = c.getContext('2d'); x.clearRect(0, 0, 2048, 256); x.fillStyle = '#ffffff'; x.font = '900 150px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = 150; while (x.measureText('RAYMOND JAMES STADIUM').width > 1960 && fs > 40) { fs -= 4; x.font = `900 ${fs}px "Arial Black", Impact, sans-serif`; } x.fillText('RAYMOND JAMES STADIUM', 1024, 132);
    const t = texFrom(c, { clamp: true }); MAT.rjsLetters = S({ map: t, transparent: true, alphaTest: 0.45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.5 }); }
  // the live screen canvas: 1024×512 picture on top + a 1024×128 ribbon strip underneath (v < 0.2)
  const c = cnv(1024, 640); RJS.ctx = c.getContext('2d'); RJS.tex = texFrom(c); RJS.tex.wrapT = THREE.ClampToEdgeWrapping; RJS.tex.anisotropy = 4;
  MAT.rjsScreen = new THREE.MeshBasicMaterial({ map: RJS.tex, color: new THREE.Color(0.95, 0.95, 0.95) });
  RJS.beamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  RJS.laserMat = new THREE.MeshBasicMaterial({ color: 0x3dff7a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  rjsDraw();
}

/* ---------- the bowl ---------- */
function rjsBowl() {
  const { A, B, R0 } = RJS, red = C('#9b2731'), pewter = C('#6f747c'), conc = C('#cfc7b8'), dark = C('#262c35'), accent = C('#8a9098');
  // floor: turf (field), grass surround, concert flooring over most of it
  { const [x0, z0] = rjsW(-A, -B), [x1, z1] = rjsW(A, B); gb('grass').flat(x0, x1, z0, z1, 0.018, C('#cfe0c4'), 5); }
  { const [x0, z0] = rjsW(-24.4, -54.85), [x1, z1] = rjsW(24.4, 54.85); gb('rjsTurf').quad([x0, 0.026, z0], [x0, 0.026, z1], [x1, 0.026, z1], [x1, 0.026, z0], [0, 1, 0], [[0, 1], [0, 0], [1, 0], [1, 1]], WHITE); }
  { const [x0, z0] = rjsW(-29, -50), [x1, z1] = rjsW(29, 38.5); gb('rjsFloor').flat(x0, x1, z0, z1, 0.04, WHITE, 1.2); SURFS.push({ x0, x1, z0, z1, s: 'wood' }); }
  // field wall (padded) around the stands, open at the NE / NW gate corners
  for (const parts of [RJS_U, ['N']]) rjsWall(parts, 0, 0, 1.4, 'trim', dark, false, 3);
  // lower bowl (U), north end rows, the concourse walk, suites glass, 300 level, rim and the outside wall
  const lower = rjsTier(RJS_U, RJS_LO, red), north = rjsTier(['N'], RJS_NO, red);
  rjsBand(RJS_U, 16, 19.5, RJS_CONC, 'concrete', C('#9a958d'), false, 3); rjsWall(RJS_U, 16.05, RJS_CONC, RJS_CONC + 0.95, 'trim', C('#3a3f47'), false, 3);
  rjsWall(RJS_U, 19.5, RJS_CONC, 15.6, 'glass', C('#9fb3c4'), false, 6, 3.2);
  rjsBand(RJS_U, 16, 19.5, 15.6, 'concrete', C('#7c7870'), true, 3);
  { const R = rjsRing(19.42, RJS_U); for (let i = 0; i + 1 < R.length; i++) { const p = R[i], q = R[i + 1];   // LED ribbon board on the 300-level fascia
      rjsQ('rjsScreen', rjsV(p, 15.6), rjsV(q, 15.6), rjsV(q, 17), rjsV(p, 17), WHITE, [[p.s / 42, 0.01], [q.s / 42, 0.01], [q.s / 42, 0.19], [p.s / 42, 0.19]], [-(p.nx + q.nx), 0, -(p.nz + q.nz)]); } }
  const upper = rjsTier(RJS_U, RJS_UP, red);
  rjsWall(RJS_U, 33.5, RJS_UP.y0 + RJS_UP.n * RJS_UP.rise, RJS_RIM, 'concrete', conc, false, 4);
  rjsBand(RJS_U, 33.5, RJS_OUT, RJS_RIM, 'concrete', accent, false, 4);
  for (const atEnd of [false, true]) { rjsCap(RJS_U, atEnd, 16, 19.5, 0, RJS_CONC, 'concrete', conc); rjsCap(RJS_U, atEnd, 19.5, 33.5, 0, 17, 'concrete', conc); rjsCap(RJS_U, atEnd, 33.5, RJS_OUT, 0, RJS_RIM, 'concrete', conc); }
  // the seats behind the stage are curtained off for concerts
  { const R0c = rjsRing(0.4, ['S']), R1c = rjsRing(15.6, ['S']); for (let i = 0; i + 1 < R0c.length; i++) { const p = R0c[i], q = R0c[i + 1], p1 = R1c[i], q1 = R1c[i + 1];
      rjsQ('trim', rjsV(p, 1.9), rjsV(q, 1.9), rjsV(q1, RJS_CONC + 0.6), rjsV(p1, RJS_CONC + 0.6), C('#0b0b0e'), null, [0, 1, -1]); } }
  // outside wall: concrete, accent bands, dark concourse openings at street level, club glass on the long sides, piers
  rjsWall(RJS_U, RJS_OUT, 0, RJS_RIM, 'concrete', conc, true, 4);
  for (const [y0, y1] of [[8.6, 9.7], [15.3, 16.5], [30.4, 31.9]]) { rjsWall(RJS_U, RJS_OUT + 0.35, y0, y1, 'concrete', accent, true, 4); rjsBand(RJS_U, RJS_OUT, RJS_OUT + 0.35, y1, 'concrete', accent, false); rjsBand(RJS_U, RJS_OUT, RJS_OUT + 0.35, y0, 'concrete', accent, true); }
  rjsWall(RJS_U, RJS_OUT + 0.08, 10.2, 14.8, 'glass', C('#8fa6b8'), true, 6, 4.6, p => p.part === 'E' || p.part === 'W');
  { const R = rjsRing(RJS_OUT, RJS_U); let next = 6;
    for (let i = 0; i + 1 < R.length; i++) { const p = R[i], q = R[i + 1], seg = q.s - p.s;
      while (next < q.s) { const t = (next - p.s) / seg, lx = lerp(p.lx, q.lx, t), lz = lerp(p.lz, q.lz, t), yaw = Math.atan2(p.nx, p.nz), [x, z] = rjsW(lx + p.nx * 0.5, lz + p.nz * 0.5);
        addStatic('concrete', place(box(1.4, RJS_RIM + 1.6, 1.0), x, (RJS_RIM + 1.6) / 2, z, 0, yaw), C('#bdb5a6'));
        const [ox, oz] = rjsW(lx + p.nx * 0.06 + (q.lx - p.lx) / seg * 5, lz + p.nz * 0.06 + (q.lz - p.lz) / seg * 5); addStatic('trim', place(box(7.2, 5.2, 0.12), ox, 2.6, oz, 0, yaw), C('#1c1f24'));
        next += 10; } } }
  // rim light banks over the long sides and the south end
  { const R = rjsRing(33.85, RJS_U); let next = 4; const L = [];
    for (let i = 0; i + 1 < R.length; i++) { const p = R[i], q = R[i + 1], seg = q.s - p.s;
      while (next < q.s) { const t = (next - p.s) / seg, [x, z] = rjsW(lerp(p.lx, q.lx, t), lerp(p.lz, q.lz, t)), yaw = Math.atan2(-p.nx, -p.nz);
        const hg = box(4.6, 1.9, 0.5); hg.rotateX(0.45); hg.rotateY(yaw); hg.translate(x, RJS_RIM + 1.5, z); addStatic('trim', hg, C('#2a2d33'));
        const g = box(4.2, 1.5, 0.05); g.rotateX(0.45); g.rotateY(yaw); g.translate(x - p.nx * 0.27, RJS_RIM + 1.45, z - p.nz * 0.27); batch('rjsLamp', g); L.push({ x, z });
        next += 9; } } RJS.rim = L; }
  // lettering on the west (Dale Mabry), south (MLK) and east (parking) faces
  for (const [lx, lz, yaw, w] of [[-A - RJS_OUT - 0.45, 0, -Math.PI / 2, 52], [A + RJS_OUT + 0.45, 0, Math.PI / 2, 52], [0, B + RJS_OUT + 0.45, 0, 44]]) {
    const [x, z] = rjsW(lx, lz), h = w / 8, rx = Math.cos(yaw), rz = -Math.sin(yaw), y = 22.6;
    gb('rjsLetters').quad([x - rx * w / 2, y - h / 2, z - rz * w / 2], [x + rx * w / 2, y - h / 2, z + rz * w / 2], [x + rx * w / 2, y + h / 2, z + rz * w / 2], [x - rx * w / 2, y + h / 2, z - rz * w / 2], [Math.sin(yaw), 0, Math.cos(yaw)], [[0, 0], [1, 0], [1, 1], [0, 1]], WHITE); }
  // collision: the U (sides, south end, curved corners), the north rows
  { const a = A - R0, b = B - R0, Y = RJS_RIM + 2;
    for (const sx of [-1, 1]) { const [x0, z0] = rjsW(sx > 0 ? A : -A - RJS_OUT, -b), [x1, z1] = rjsW(sx > 0 ? A + RJS_OUT : -A, b); addBox(x0, x1, z0, z1, -1, Y, 3, 'stadium'); }
    { const [x0, z0] = rjsW(-a, B), [x1, z1] = rjsW(a, B + RJS_OUT); addBox(x0, x1, z0, z1, -1, Y, 3, 'stadium'); }
    rjsArcCols(1, 1, R0 + 0.6, R0 + RJS_OUT, Math.PI / 2, Math.PI, Y); rjsArcCols(-1, 1, R0 + 0.6, R0 + RJS_OUT, Math.PI, 1.5 * Math.PI, Y);
    const [nx0, nz0] = rjsW(-a, -B - 14), [nx1, nz1] = rjsW(a, -B); addBox(nx0, nx1, nz0, nz1, -1, RJS_COVE + 0.05, 3, 'stadium'); }
  return { lower, north, upper };
}

/* ---------- Buccaneer Cove: the deck behind the north rows, fishing-village facade, ramp, the north board ---------- */
function rjsCove() {
  const yd = RJS_COVE, [x0, z0] = rjsW(-34, -110), [x1, z1] = rjsW(34, -75), stone = C('#b9b09f');
  gb('concrete').box(x0, x1, 0, yd, z0, z1, stone, 3, 3, 1 | 2 | 16 | 32); gb('pavers').flat(x0, x1, z0, z1, yd, C('#d8c9ad'), 4);
  FLOORS.push({ x0, x1, z0, z1, y: yd, s: 'concrete' }); addBox(x0, x1, z0, z1, -1, yd - 0.02, 3, 'stadium');
  // railings on the deck edges (gap on the east side for the ramp)
  const rail = (ax, az, bx, bz) => { const g0 = Math.min(ax, bx), g1 = Math.max(ax, bx), h0 = Math.min(az, bz), h1 = Math.max(az, bz);
    gb('metal').box(g0 - 0.04, g1 + 0.04, yd + 1.0, yd + 1.08, h0 - 0.04, h1 + 0.04, C('#3a3d42')); addBox(g0 - 0.12, g1 + 0.12, h0 - 0.12, h1 + 0.12, yd - 0.1, yd + 1.2, 1, 'rail'); };
  { const [ax, az] = rjsW(-34, -75.2), [bx] = rjsW(34, -75.2); rail(ax, az, bx, az); }
  { const [ax, az] = rjsW(-33.8, -75), [, bz] = rjsW(-33.8, -104); rail(ax, az, ax, bz); }
  { const [ax, az] = rjsW(33.8, -75), [, bz] = rjsW(33.8, -96.5); rail(ax, az, ax, bz); }
  // ramp from the east plaza up to the deck
  { const [ra, rz0] = rjsW(58, -103), [rb, rz1] = rjsW(34, -97); FLOORS.push({ x0: rb, x1: ra, z0: rz0, z1: rz1, ax: 'x', a: ra, b: rb, ya: 0, yb: yd, s: 'concrete' });
    rjsQ('concrete', [ra, 0.02, rz0], [ra, 0.02, rz1], [rb, yd, rz1], [rb, yd, rz0], C('#b8ae9c'), [[0, 0], [1.5, 0], [1.5, 6], [0, 6]], [0, 1, 0]);
    for (const zz of [rz0, rz1]) { rjsQ('concrete', [ra, 0, zz], [rb, 0, zz], [rb, yd, zz], [ra, 0.02, zz], stone, null, [0, 0, zz === rz0 ? -1 : 1]); gb('metal').box(rb, ra, 0, 0.1, zz - 0.04, zz + 0.04, C('#3a3d42'));
      for (let k = 0; k <= 6; k++) { const xx = lerp(rb, ra, k / 6), yy = lerp(yd, 0, k / 6); gb('metal').box(xx - 0.04, xx + 0.04, yy, yy + 1.05, zz - 0.04, zz + 0.04, C('#3a3d42')); }
      rjsLine('metal', rb, yd + 1.05, zz, ra, 1.05, zz, 0.04, C('#3a3d42')); addBox(rb, ra, zz - 0.12, zz + 0.12, -1, yd + 1.2, 1, 'rail'); }
    paintSign('BUCCANEER COVE ↑', '#f4e6c8', '#4a3524', ra + 0.2, 2.2, (rz0 + rz1) / 2, 3.2, 0.8, Math.PI / 2, { serif: true, back: '#1c1f24' }); }
  // two-story fishing-village facade along the back of the deck (concessions)
  const fronts = [['GALLEY', '#7a5b3e'], ['CAPTAIN’S GRILL', '#5f6f66'], ['TRADING POST', '#8a4a3a'], ['BAIT & TACKLE', '#6d6a5e'], ['CANTINA', '#4f5d6e']];
  fronts.forEach(([name, col], i) => { const lx0 = -34 + i * 13.6, lx1 = lx0 + 13.2, h = 7.6 + (i % 2) * 1.6, [ax, az] = rjsW(lx0, -110), [bx, bz] = rjsW(lx1, -104);
    gb('wood').box(ax, bx, yd, yd + h, az, bz, C(col), 2.5, 2.5); gb('wood').box(ax - 0.2, bx + 0.2, yd + h, yd + h + 0.35, az, bz + 0.3, C('#3b2c22'));
    for (const fl of [0, 1]) for (let k = 0; k < 3; k++) { const wx = lerp(ax + 1.5, bx - 1.5, (k + 0.5) / 3); if (fl === 0 && k === 1) { gb('trim').box(wx - 1.2, wx + 1.2, yd, yd + 2.6, bz, bz + 0.06, C('#1d1712')); continue; }
      gb('trim').box(wx - 0.8, wx + 0.8, yd + 1.2 + fl * 3.4, yd + 2.6 + fl * 3.4, bz, bz + 0.06, C('#2a3036')); gb('paint').box(wx - 0.95, wx + 0.95, yd + 1.05 + fl * 3.4, yd + 1.15 + fl * 3.4, bz, bz + 0.12, C('#e8e0cc')); }
    gb('paint').box(ax + 0.4, bx - 0.4, yd + 3.05, yd + 3.25, bz, bz + 1.4, C(['#a8322c', '#2c5e8a', '#c99a2e', '#3f7d4e', '#7a3c8a'][i]));
    paintSign(name, '#f4e6c8', '#2b2119', (ax + bx) / 2, yd + 4.1, bz + 0.08, 4.8, 1.0, 0, { serif: true });
    addBox(ax, bx, az, bz, yd - 0.1, yd + h, 3, 'wall'); });
  // the north video board above the village, on two big legs
  { const [bx0, bz] = rjsW(-29, -109.6), [bx1] = rjsW(29, -109.6), y0 = 21, y1 = 36;
    gb('trim').box(bx0 - 0.8, bx1 + 0.8, y0 - 0.8, y1 + 0.8, bz - 1.6, bz - 0.05, C('#15171b'));
    rjsQ('rjsScreen', [bx0, y0, bz], [bx1, y0, bz], [bx1, y1, bz], [bx0, y1, bz], WHITE, [[0, 0.2], [1, 0.2], [1, 1], [0, 1]], [0, 0, 1]);
    for (const lx of [-20, 20]) { const [x, z] = rjsW(lx, -112); gb('concrete').box(x - 1, x + 1, 0, y0, z - 1, z + 1, C('#9a958d')); addBox(x - 1, x + 1, z - 1, z + 1, -1, y0, 3, 'wall'); } }
}

/* ---------- the pirate ship (103 ft): lofted hull, stern castle, three masts with blank sails, cannons, a parrot ---------- */
function rjsShip() {
  const yk = RJS_COVE - 1.6, [sx, sz] = rjsW(0, -90), L = 26, Bm = 7.6, D = 5.2, N = 14, M = 6;
  const hb = t => Bm / 2 * (t < 0.4 ? 0.8 + 0.2 * Math.sin(Math.PI / 2 * t / 0.4) : Math.pow(Math.cos(Math.PI / 2 * (t - 0.4) / 0.6), 0.6));
  const gun = t => yk + D + 1.3 * Math.pow(1 - t, 3) + 0.9 * Math.pow(t, 4), keel = t => yk + (t > 0.78 ? (t - 0.78) / 0.22 * 3.2 : 0), X = t => sx - L / 2 + L * t;
  const pt = (t, f, side) => { const y = keel(t) + (gun(t) - keel(t)) * f, z = hb(t) * Math.pow(Math.sin(f * Math.PI / 2), 0.55) * side; return [X(t), y, sz + z]; };
  const band = f => f < 0.62 ? C('#33251b') : f < 0.78 ? C('#5a3c25') : f < 0.88 ? C('#c99a2e') : C('#4a3021');
  for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N;
    for (let j = 0; j < M; j++) { const f0 = j / M, f1 = (j + 1) / M, col = band((f0 + f1) / 2);
      for (const side of [1, -1]) rjsQ('wood', pt(t0, f0, side), pt(t1, f0, side), pt(t1, f1, side), pt(t0, f1, side), col, [[t0 * 6, f0 * 2], [t1 * 6, f0 * 2], [t1 * 6, f1 * 2], [t0 * 6, f1 * 2]], [0, -0.3, side]); }
    // deck + inner bulwarks
    const dy0 = gun(t0) - 0.95, dy1 = gun(t1) - 0.95, w0 = hb(t0) * 0.96, w1 = hb(t1) * 0.96;
    rjsQ('wood', [X(t0), dy0, sz - w0], [X(t1), dy1, sz - w1], [X(t1), dy1, sz + w1], [X(t0), dy0, sz + w0], C('#8a6a48'), null, [0, 1, 0]);
    for (const side of [1, -1]) { rjsQ('wood', [X(t0), dy0, sz + side * w0], [X(t1), dy1, sz + side * w1], [X(t1), gun(t1), sz + side * w1], [X(t0), gun(t0), sz + side * w0], C('#6b4c32'), null, [0, 0, -side]);
      rjsQ('wood', [X(t0), gun(t0), sz + side * w0], [X(t1), gun(t1), sz + side * w1], [X(t1), gun(t1), sz + side * hb(t1)], [X(t0), gun(t0), sz + side * hb(t0)], C('#2c1f16'), null, [0, 1, 0]); }
  }
  for (let j = 0; j < M; j++) rjsQ('wood', pt(0, j / M, 1), pt(0, (j + 1) / M, 1), pt(0, (j + 1) / M, -1), pt(0, j / M, -1), band((j + 0.5) / M), null, [-1, 0, 0]);   // transom
  const xs = X(0), top = gun(0);
  gb('wood').box(xs - 0.2, xs + 5.6, top - 0.95, top + 2.6, sz - hb(0.1) * 0.95, sz + hb(0.1) * 0.95, C('#4a3021'), 2, 2);   // stern castle
  gb('wood').box(xs - 0.35, xs + 5.8, top + 2.6, top + 2.85, sz - hb(0.1), sz + hb(0.1), C('#2c1f16'));
  for (let k = 0; k < 4; k++) { const zz = sz - 2.1 + k * 1.4; gb('paint').box(xs - 0.42, xs - 0.2, top + 0.4, top + 1.7, zz - 0.45, zz + 0.45, C('#c99a2e')); gb('trim').box(xs - 0.46, xs - 0.3, top + 0.55, top + 1.55, zz - 0.32, zz + 0.32, C('#ffcf6a')); }
  RJS.shipLamp = { x: xs - 0.5, y: top + 2.2, z: sz };
  // bowsprit + masts + yards + sails + rigging
  const bowX = X(1), bowY = gun(1); rjsLine('wood', bowX - 1.5, bowY - 0.3, sz, bowX + 6.5, bowY + 2.6, sz, 0.22, C('#3b2a1d'));
  const masts = [[0.72, 19], [0.47, 23], [0.2, 16]], brace = 0.42, cord = C('#2a2118');
  for (const [t, h] of masts) { const mx = X(t), base = gun(t) - 0.95; rjsLine('wood', mx, base, sz, mx, base + h, sz, 0.32, C('#5a4130'));
    gb('wood').box(mx - 1.1, mx + 1.1, base + h * 0.62, base + h * 0.62 + 0.25, sz - 1.1, sz + 1.1, C('#3b2a1d'));   // fighting top
    const yards = [[0.32, 0.92], [0.58, 0.78], [0.82, 0.58]];
    for (let k = 0; k < yards.length; k++) { const [fy, wf] = yards[k], y = base + h * fy, hw = Bm * 0.7 * wf, dz = Math.cos(brace) * hw, dx = Math.sin(brace) * hw;
      rjsLine('wood', mx - dx, y, sz - dz, mx + dx, y, sz + dz, 0.14, C('#3b2a1d'));
      if (k < 2) { const [, y2] = yards[k + 1], yb = base + h * y2 - 0.35, hw2 = Bm * 0.7 * yards[k + 1][1] * 0.98, dz2 = Math.cos(brace) * hw2, dx2 = Math.sin(brace) * hw2, bulge = 0.9;
        // two panels (top half, bottom half) so the sail bellies forward a little
        const A0 = [mx + dx, y - 0.25, sz + dz], A1 = [mx - dx, y - 0.25, sz - dz], B0 = [mx + dx2, yb, sz + dz2], B1 = [mx - dx2, yb, sz - dz2];
        const mid = (p, q) => [(p[0] + q[0]) / 2 + bulge * Math.cos(brace), (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 - bulge * Math.sin(brace)];
        const M0 = mid(A0, B0), M1 = mid(A1, B1);
        rjsQ('rjsSail', A0, A1, M1, M0, WHITE, null, [Math.cos(brace), 0, -Math.sin(brace)]); rjsQ('rjsSail', M0, M1, B1, B0, WHITE, null, [Math.cos(brace), 0, -Math.sin(brace)]); } }
    for (const side of [1, -1]) for (const off of [-1.4, 0, 1.4]) rjsLine('trim', mx + off, gun(t) - 0.2, sz + side * hb(t) * 0.98, mx, base + h * 0.62, sz + side * 0.9, 0.035, cord);
    rjsLine('trim', mx, base + h, sz, mx + (t > 0.6 ? 6.5 : 4.5), t > 0.6 ? bowY + 2.6 : base + h * 0.55, sz, 0.03, cord);
    // a plain red pennant at the masthead
    rjsQ('rjsSail', [mx, base + h - 0.2, sz], [mx - 3.2, base + h - 0.55, sz], [mx - 3.2, base + h - 0.6, sz], [mx, base + h - 1.1, sz], C('#c4161c'), null, [0, 0, 1]); }
  // cannons on the field side (+z), gunports
  for (let k = 0; k < 7; k++) { const t = 0.2 + k * 0.09, cx = X(t), cy = keel(t) + (gun(t) - keel(t)) * 0.7, cz = sz + hb(t) * Math.pow(Math.sin(0.7 * Math.PI / 2), 0.55);
    gb('trim').box(cx - 0.45, cx + 0.45, cy - 0.4, cy + 0.4, cz - 0.05, cz + 0.08, C('#120d09'));
    const g = cyl(0.2, 0.26, 1.7, 10); g.rotateX(Math.PI / 2); g.translate(cx, cy, cz + 0.55); addStatic('metal', g, C('#1b1b1e')); RJS.cannons.push({ x: cx, y: cy, z: cz + 1.4 }); }
  // the parrot on the stern rail
  { const px = xs + 1.2, py = top + 2.85, pz = sz + 1.6; addStatic('paint', place(box(0.3, 0.55, 0.26), px, py + 0.32, pz), C('#2fa84f')); addStatic('paint', place(box(0.24, 0.24, 0.24), px + 0.06, py + 0.7, pz), C('#e0322b'));
    addStatic('paint', place(box(0.12, 0.08, 0.1), px + 0.22, py + 0.66, pz), C('#ffcc33')); addStatic('paint', place(box(0.1, 0.55, 0.22), px - 0.18, py + 0.05, pz), C('#2a6fd1')); }
  addBox(sx - L / 2 - 0.5, sx + L / 2 + 6.5, sz - Bm / 2, sz + Bm / 2, RJS_COVE - 0.1, RJS_COVE + 6, 3, 'ship');
}

/* ---------- the stage (south end zone), sound, video, lights, the FOH mix position, barricades ---------- */
function rjsStage() {
  const ys = RJS_STAGE, [x0, z0] = rjsW(-21, 40), [x1, z1] = rjsW(21, 56), blk = C('#121317'), truss = C('#2b2d31');
  gb('trim').box(x0, x1, 0, ys, z0, z1, blk); gb('rjsFloor').flat(x0, x1, z0, z1, ys + 0.01, C('#3a3a40'), 1.2);
  FLOORS.push({ x0, x1, z0, z1, y: ys, s: 'wood' }); addBox(x0, x1, z0, z1, -1, ys - 0.02, 3, 'stage');
  { const g = box(42, 0.12, 0.06); g.translate(RJS.cx, ys - 0.2, z0 - 0.04); batch('led', g); }
  // backstage stairs either side of the LED wall
  for (const sg of [-1, 1]) { const [ax, az] = rjsW(sg * 17, 56), [bx, bz] = rjsW(sg * 20, 60.6), xa = Math.min(ax, bx), xb = Math.max(ax, bx);
    FLOORS.push({ x0: xa, x1: xb, z0: az, z1: bz, ax: 'z', a: az, b: bz, ya: ys, yb: 0, s: 'metal' });
    for (let k = 0; k < 8; k++) { const zz = lerp(az, bz, k / 8), yy = lerp(ys, 0, (k + 1) / 8); gb('metal').box(xa, xb, 0, yy, zz, zz + (bz - az) / 8, C('#3a3d42')); } }
  // LED wall (the main screen), side IMAG screens, line arrays
  { const [a, b] = rjsW(-16, 55.2), [c] = rjsW(16, 55.2); gb('trim').box(a - 0.6, c + 0.6, ys, ys + 15.6, b, b + 1.2, blk); addBox(a - 0.6, c + 0.6, b, b + 1.2, ys - 0.1, ys + 16, 3, 'stage');
    rjsQ('rjsScreen', [a, ys + 0.6, b - 0.02], [c, ys + 0.6, b - 0.02], [c, ys + 15.2, b - 0.02], [a, ys + 15.2, b - 0.02], WHITE, [[1, 0.2], [0, 0.2], [0, 1], [1, 1]], [0, 0, -1]); }   // faces north: u runs east → west so it reads correctly
  for (const sg of [-1, 1]) { const [x, z] = rjsW(sg * 27.5, 41.5);
    gb('trim').box(x - 4, x + 4, 5.4, 20.2, z, z + 0.6, blk); rjsQ('rjsScreen', [x - 3.7, 5.7, z - 0.02], [x + 3.7, 5.7, z - 0.02], [x + 3.7, 19.9, z - 0.02], [x - 3.7, 19.9, z - 0.02], WHITE, [[0.62, 0.2], [0.38, 0.2], [0.38, 1], [0.62, 1]], [0, 0, -1]);
    { const [x2, z2] = rjsW(sg * 27.5, 52); gb('trim').box(x2 - 3, x2 + 3, 0, 11, z2 - 2, z2 + 2, blk); }
    const [ax, az] = rjsW(sg * 23.6, 41.8); for (let k = 0; k < 10; k++) { const y = 19 - k * 1.05, tilt = k * 0.035; addStatic('trim', place(box(1.3, 0.95, 1.1), ax, y, az, -tilt, 0), C('#0d0d10')); } rjsLine('metal', ax, 19.6, az, ax, 24, az, 0.05, truss); }
  // roof: four truss towers, a grid, and a dark canopy; a front lighting truss
  for (const [lx, lz] of [[-22.5, 40.5], [22.5, 40.5], [-22.5, 56.5], [22.5, 56.5]]) { const [x, z] = rjsW(lx, lz); gb('metal').box(x - 0.45, x + 0.45, 0, 24, z - 0.45, z + 0.45, truss); addBox(x - 0.5, x + 0.5, z - 0.5, z + 0.5, -1, 24, 3, 'truss'); }
  { const [a, b] = rjsW(-23, 40), [c, d] = rjsW(23, 57); for (let k = 0; k <= 4; k++) { const zz = lerp(b, d, k / 4); gb('metal').box(a, c, 22.6, 23.4, zz - 0.4, zz + 0.4, truss); }
    gb('metal').box(a, a + 0.8, 22.6, 23.4, b, d, truss); gb('metal').box(c - 0.8, c, 22.6, 23.4, b, d, truss);
    rjsQ('trim', [a - 1, 24.4, b - 1.5], [c + 1, 24.4, b - 1.5], [c + 1, 25.4, d + 1], [a - 1, 25.4, d + 1], C('#1b1d22'), null, [0, 1, 0]);
    rjsQ('trim', [a - 1, 24.3, b - 1.5], [c + 1, 24.3, b - 1.5], [c + 1, 25.3, d + 1], [a - 1, 25.3, d + 1], C('#0c0d10'), null, [0, -1, 0]);
    gb('metal').box(a + 1, c - 1, 20.6, 21.2, b + 1.6, b + 2.2, truss); }
  // moving-head beams (additive cones on pivots) + lasers across the bowl
  for (let k = 0; k < 12; k++) { const [x, z] = rjsW(-19 + k * (38 / 11), 41.9), piv = new THREE.Group(); piv.position.set(x, 20.6, z);
    const g = new THREE.ConeGeometry(2.4, 24, 14, 1, true); g.translate(0, -12, 0); const m = new THREE.Mesh(g, RJS.beamMat); piv.add(m); piv.visible = false; scene.add(piv); m.frustumCulled = false; RJS.beams.push(piv); }
  for (let k = 0; k < 10; k++) { const [x, z] = rjsW(-12 + k * (24 / 9), 40.2), grp = new THREE.Group(); grp.position.set(x, ys + 0.6, z);
    const g = new THREE.CylinderGeometry(0.03, 0.03, 140, 4, 1, true); g.translate(0, 70, 0); const m = new THREE.Mesh(g, RJS.laserMat); m.frustumCulled = false; grp.add(m); grp.visible = false; scene.add(grp); RJS.lasers.push(grp); }
  for (let k = 0; k < 8; k++) { const [x, z] = rjsW(-19.5 + k * (39 / 7), 40.4); RJS.flames.push({ x, z }); addStatic('metal', place(cyl(0.22, 0.3, 0.5, 8), x, ys + 0.25, z), C('#2a2a2e')); }
  // DJ booth at the front of the deck
  { const [bx, bz] = rjsW(0, 45.6); gb('trim').box(bx - 2.4, bx + 2.4, ys, ys + 1.15, bz - 0.5, bz + 0.5, C('#15151b')); addBox(bx - 2.4, bx + 2.4, bz - 0.5, bz + 0.5, ys - 0.1, ys + 1.2, 3, 'booth');
    for (const k of [-1, 1]) addStatic('trim', place(cyl(0.34, 0.34, 0.06, 20), bx + k * 1.3, ys + 1.18, bz), C('#222'));
    neonSign('DJ TILEO', '#ff3e9a', bx, ys + 0.62, bz - 0.53, 3.6, 0.8, Math.PI, { border: false, back: false }); }
  // barricade line (front of stage) + fences to the stands, so the stage sides and backstage stay crew-only
  { const [a, bz] = rjsW(-32.5, 38.5), [c] = rjsW(32.5, 38.5);
    for (let k = 0; k < 52; k++) { const xx = lerp(a, c, (k + 0.5) / 52); gb('metal').box(xx - 0.55, xx + 0.55, 0, 1.15, bz - 0.06, bz + 0.06, C('#8e939a')); gb('metal').box(xx - 0.5, xx + 0.5, 0, 0.06, bz - 0.5, bz + 0.5, C('#6c7076')); }
    addBox(a, c, bz - 0.25, bz + 0.25, -1, 1.25, 1, 'barricade'); }
  // front-of-house mix tower + two delay towers on the floor
  { const [fx, fz] = rjsW(0, -12); gb('metal').box(fx - 5, fx + 5, 0, 0.9, fz - 3.5, fz + 3.5, C('#2b2d31')); gb('trim').box(fx - 5.3, fx + 5.3, 4.2, 4.5, fz - 3.8, fz + 3.8, C('#111214'));
    for (const [dx, dz] of [[-5, -3.5], [5, -3.5], [-5, 3.5], [5, 3.5]]) gb('metal').box(fx + dx - 0.12, fx + dx + 0.12, 0.9, 4.2, fz + dz - 0.12, fz + dz + 0.12, truss);
    gb('trim').box(fx - 3.4, fx + 3.4, 0.9, 1.9, fz - 0.6, fz + 0.6, C('#1d1f24')); rjsQ('led', [fx - 3.3, 1.92, fz - 0.6], [fx + 3.3, 1.92, fz - 0.6], [fx + 3.3, 1.92, fz + 0.4], [fx - 3.3, 1.92, fz + 0.4], WHITE, null, [0, 1, 0]);
    addBox(fx - 5.2, fx + 5.2, fz - 3.7, fz + 3.7, -1, 4.6, 3, 'foh'); }
  for (const sg of [-1, 1]) { const [x, z] = rjsW(sg * 18, -18); gb('metal').box(x - 0.5, x + 0.5, 0, 13, z - 0.5, z + 0.5, truss); addCircle(x, z, 0.8, -1, 13, 3, 'truss');
    for (let k = 0; k < 4; k++) addStatic('trim', place(box(1.2, 0.9, 1.0), x, 12.2 - k * 0.95, z - 0.6, 0.06 * k, Math.PI), C('#0d0d10')); }
}

/* ---------- outside: plazas, the east lot, box office, gates, palms ---------- */
function rjsGrounds() {
  const pav = C('#d9d2c4');
  { const [x0, z0] = rjsW(-118, -123), [x1, z1] = rjsW(80, 112); gb('pavers').flat(x0, x1, z0, z1, 0.012, pav, 4); }   // under the floor surfaces (they sit higher)
  // east lot (event parking)
  { const X0 = 300, X1 = 396, Z0 = -672, Z1 = -452; gb('asphalt').flat(X0, X1, Z0, Z1, 0.045, C('#8c8c8c'), 12);
    for (let i = 0; i < 4; i++) { const xc = X0 + 12 + i * 24;
      for (let z = Z0 + 8; z < Z1 - 8; z += 2.8) { gb('marking').flat(xc - 5.5, xc - 0.1, z - 0.06, z + 0.06, 0.06, WHITE); gb('marking').flat(xc + 0.1, xc + 5.5, z - 0.06, z + 0.06, 0.06, WHITE); }
      for (let z = Z0 + 9.4, n = 0; z < Z1 - 9.4 && n < 70; z += 5.6, n++) { addSpot(xc - 2.8, z, Math.PI / 2, 'stadium', 'free', 0); addSpot(xc + 2.8, z, -Math.PI / 2, 'stadium', 'free', 0); }
      gb('concrete').box(xc - 0.25, xc + 0.25, 0, 0.15, Z0 + 6, Z1 - 6, C('#c9c6bf')); }
    for (let z = Z0 + 30; z < Z1; z += 60) for (const xx of [X0 + 24, X0 + 72]) addLamp('cobra', xx, z, Math.PI / 2);
    paintSign('STADIUM PARKING · EVENT LOT', '#ffffff', '#1d4f8f', X1 - 4, 4.2, Z1 + 2, 6, 1.5, 0, { back: '#1c1f24' }); }
  // palms + lamps on the plazas, a few grass beds
  const R = mulberry32(4201);
  for (let k = 0; k < 14; k++) { const [x, z] = rjsW(-RJS.A - 46, -100 + k * 15); addPalm(x, z, 1.1 + R() * 0.25); }
  for (let k = 0; k < 9; k++) { const [x, z] = rjsW(-90 + k * 22.5, 104); addPalm(x, z, 1.05 + R() * 0.2); }
  for (const [lx, lz] of [[-80, -60], [-80, 20], [-80, 80], [60, -40], [60, 40], [0, 106], [-60, 106], [60, 106]]) { const [x, z] = rjsW(lx, lz); addLamp('post', x, z, 0); }
  for (const [lx0, lx1, lz0, lz1] of [[-117, -108, -95, -40], [-117, -108, 30, 95]]) { const [x0, z0] = rjsW(lx0, lz0), [x1, z1] = rjsW(lx1, lz1); grassPatch(x0, x1, z0, z1); }
  // box office kiosk on the west plaza
  { const [x, z] = rjsW(-100, -24); gb('concrete').box(x - 3, x + 3, 0, 3.4, z - 4, z + 4, C('#cfc7b8')); gb('trim').box(x - 3.3, x + 3.3, 3.4, 3.8, z - 4.3, z + 4.3, C('#8a9098'));
    for (const dz of [-2, 0, 2]) gb('glass').box(x - 3.06, x - 2.98, 1.2, 2.5, z + dz - 0.75, z + dz + 0.75, C('#9fb3c4'));
    paintSign('BOX OFFICE', '#ffffff', '#9b2731', x - 3.1, 3.0, z, 4.6, 0.8, -Math.PI / 2, {}); addBox(x - 3, x + 3, z - 4, z + 4, -1, 3.8, 3, 'wall');
    INTERACT.push({ x: x - 4.2, y: 1, z, r: 2.6, kind: 'rjs', label: () => rjsBoxLabel(), act: () => rjsBoxOffice() }); }
  // field gates in the NW / NE corners: fence line with turnstiles; scan a ticket to go in
  for (const sg of [-1, 1]) { const [gx, za] = rjsW(sg * 34, -75), [, zb] = rjsW(sg * 34, -51);
    for (let k = 0; k <= 12; k++) { const zz = lerp(za, zb, k / 12); gb('metal').box(gx - 0.08, gx + 0.08, 0, 2.4, zz - 0.08, zz + 0.08, C('#3a3d42')); }
    gb('metal').box(gx - 0.05, gx + 0.05, 0.3, 2.2, za, zb, C('#5d6168')); gb('metal').box(gx - 0.1, gx + 0.1, 2.3, 2.45, za, zb, C('#3a3d42'));
    for (let k = 0; k < 4; k++) { const zz = lerp(za + 6, zb - 6, k / 3); addStatic('trim', place(box(1.1, 1.05, 0.7), gx + sg * 0.7, 0.52, zz), C('#9b2731')); }
    addBox(gx - 0.3, gx + 0.3, za, zb, -1, 3, 3, 'gate');
    paintSign(sg < 0 ? 'GATE A · FIELD' : 'GATE B · FIELD', '#ffffff', '#9b2731', gx + sg * 0.2, 3.3, (za + zb) / 2, 4.6, 1.0, sg < 0 ? -Math.PI / 2 : Math.PI / 2, { back: '#1c1f24' });
    const ox = gx + sg * 2.2, ix = gx - sg * 2.2, zm = (za + zb) / 2;
    RJS.gates.push({ out: { x: ox + sg * 1.2, z: zm, yaw: sg < 0 ? Math.PI / 2 : -Math.PI / 2 }, in: { x: ix - sg * 1.5, z: zm, yaw: sg < 0 ? Math.PI / 2 : -Math.PI / 2 } });
    INTERACT.push({ x: ox, y: 1, z: zm, r: 3, kind: 'rjs', label: () => rjsGateLabel(), act: () => rjsGate(sg < 0 ? 0 : 1) });
    INTERACT.push({ x: ix, y: 1, z: zm, r: 3, kind: 'rjs', label: 'Exit the Stadium', act: () => rjsTeleport(RJS.gates[sg < 0 ? 0 : 1].out) }); }
  // artist / crew exit behind the stage
  { const [x, z] = rjsW(0, 59.2); INTERACT.push({ x, y: 1, z, r: 2.6, kind: 'rjs', label: 'Leave Through the Artist Exit', act: () => rjsTeleport(RJS.gates[0].out) });
    const [dx, dz] = rjsW(0, 60.95); gb('trim').box(dx - 2, dx + 2, 0, 3, dz - 0.05, dz + 0.02, C('#1c1f24')); paintSign('ARTISTS & CREW', '#ffffff', '#1c1f24', dx, 3.4, dz - 0.07, 3.6, 0.8, Math.PI, {}); }
}

/* ---------- crowds: instanced fans in the stands + on the floor (they bounce on the beat), real dancers in the pit ---------- */
function rjsCrowd(rows) {
  const R = mulberry32(1998), P = [];
  const fromRows = (parts, list, skip) => { for (const r of list) { const ring = rjsRing((r.dA + r.dB) / 2 + 0.05, parts);
    for (let i = 0; i + 1 < ring.length; i++) { const p = ring[i], q = ring[i + 1], seg = q.s - p.s; if (skip && skip(p)) continue;
      for (let s = R() * 1.5; s < seg; s += 1.5) { if (R() > 0.62) continue; const t = s / seg, lx = lerp(p.lx, q.lx, t), lz = lerp(p.lz, q.lz, t);
        P.push({ lx, lz, y: r.yT, yaw: Math.atan2(-lx, 45 - lz) + (R() - 0.5) * 0.5 }); } } } };
  const behindStage = p => p.part === 'S';
  fromRows(RJS_U, rows.lower, behindStage); fromRows(RJS_U, rows.upper, behindStage); fromRows(['N'], rows.north);
  for (let lz = -48; lz < 36.5; lz += 1.45) for (let lx = -28.5; lx < 28.6; lx += 1.45) { const x = lx + (R() - 0.5) * 0.9, z = lz + (R() - 0.5) * 0.9;
    if (Math.abs(x) < 6.2 && z > -16.5 && z < -7.5) continue; if (Math.hypot(Math.abs(x) - 18, z + 18) < 1.8) continue; if (Math.abs(x) < 9.5 && z > 26.5) continue; if (R() > 0.86) continue;
    P.push({ lx: x, lz: z, y: 0.04, yaw: Math.atan2(-x * 0.3, 45 - z) + (R() - 0.5) * 0.7 }); }
  const shuffle = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };   // shuffled, so a partial count fills evenly
  const floor = shuffle(P.filter(p => p.y < 0.5)), stands = shuffle(P.filter(p => p.y >= 0.5));
  const U = RJS.cu = { uBeat: { value: 0 }, uAmp: { value: 0 } };
  const mk = () => { const m = new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true });
    m.onBeforeCompile = sh => { sh.uniforms.uBeat = U.uBeat; sh.uniforms.uAmp = U.uAmp;
      sh.vertexShader = 'uniform float uBeat;\nuniform float uAmp;\nattribute float aPh;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y += uAmp * (0.55 + 0.45 * aPh) * pow(max(0.0, sin((uBeat + aPh * 0.18) * 6.2831853)), 2.0);'); };
    m.customProgramCacheKey = () => 'rjsCrowd'; return m; };
  // body parts with vertex colors (white = take the instance colour, grey = a darker shade of it)
  const part = (w, h, dd, x, y, z, k, rz = 0) => { const g = box(w, h, dd); if (rz) g.rotateZ(rz); g.translate(x, y, z); const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(k); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const simpleBody = mergeGeos([part(0.46, 1.42, 0.3, 0, 0.71, 0, 1)]), simpleHead = mergeGeos([part(0.22, 0.25, 0.24, 0, 1.56, 0, 1)]);
  const clothes = mergeGeos([part(0.16, 0.84, 0.18, -0.1, 0.42, 0, 0.32), part(0.16, 0.84, 0.18, 0.1, 0.42, 0, 0.32), part(0.42, 0.62, 0.24, 0, 1.14, 0, 1)]);
  const skinUp = mergeGeos([part(0.2, 0.24, 0.22, 0, 1.6, 0, 1), part(0.1, 0.62, 0.12, -0.3, 1.78, 0, 1, -0.28), part(0.1, 0.62, 0.12, 0.3, 1.78, 0, 1, 0.28)]);
  const skinDown = mergeGeos([part(0.2, 0.24, 0.22, 0, 1.6, 0, 1), part(0.1, 0.6, 0.12, -0.27, 1.13, 0, 1), part(0.1, 0.6, 0.12, 0.27, 1.13, 0, 1)]);
  const shirts = ['#e8e8e8', '#151515', '#9b2731', '#2c5e8a', '#c99a2e', '#ff3e9a', '#3f7d4e', '#7a3c8a', '#ff8a3d', '#4fd8e8', '#ffffff', '#202a44'].map(c => C(c));
  const skins = ['#f1c9a5', '#d9a47a', '#b57c52', '#8a5a3b', '#5e3b26', '#3f281b'].map(c => C(c)), d = new THREE.Object3D();
  const inst = (geo, list, pal, salt) => { const g = geo.clone(), m = new THREE.InstancedMesh(g, mk(), Math.max(1, list.length)), ph = new Float32Array(Math.max(1, list.length));
    list.forEach((p, i) => { const [x, z] = rjsW(p.lx, p.lz); d.position.set(x, p.y, z); d.rotation.set(0, p.yaw, 0); d.scale.setScalar(p.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, pal[(p.id * 31 + salt) % pal.length]); ph[i] = p.ph; });
    g.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1)); m.count = 0; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  [...floor, ...stands].forEach((p, i) => { p.id = i; p.ph = R(); p.s = 0.9 + R() * 0.2; });
  const fUp = floor.filter((_, i) => i % 3 === 0), fDown = floor.filter((_, i) => i % 3 !== 0);
  RJS.crowd = [{ m: inst(simpleBody, stands, shirts, 0), of: 'stands', k: n => n }, { m: inst(simpleHead, stands, skins, 3), of: 'stands', k: n => n },
    { m: inst(clothes, floor, shirts, 0), of: 'floor', k: n => n }, { m: inst(skinUp, fUp, skins, 3), of: 'floor', k: n => Math.ceil(n / 3) }, { m: inst(skinDown, fDown, skins, 3), of: 'floor', k: n => n - Math.ceil(n / 3) }];
  RJS.crowdN = { stands: stands.length, floor: floor.length };
}

/* ---------- build ---------- */
function buildStadium() {
  const keep = rand; rand = mulberry32(4201);   // own RNG: the rest of the city stays exactly as it was
  try {
    rjsMaterials();
    const rows = rjsBowl(); rjsCove(); rjsShip(); rjsStage(); rjsGrounds(); rjsCrowd(rows);
    // the stadium as one big open-air venue: music, pooled lights over the bowl, the DJ position on the stage
    const [bx, bz] = rjsW(0, 47.2), [rx0, rz0] = rjsW(-RJS.A - RJS_OUT, -RJS.B - 50), [rx1, rz1] = rjsW(RJS.A + RJS_OUT, RJS.B + RJS_OUT), [cx, cz] = rjsW(0, 6), [px0, pz0] = rjsW(-9.5, 27), [px1, pz1] = rjsW(9.5, 36.5);
    const club = RJS.club = { id: 'rjs', name: 'Raymond James Stadium', rect: { x0: rx0, x1: rx1, z0: rz0, z1: rz1 }, y0: -1, y1: 70, outdoor: true, music: null, light: ['#ff3e9a', '#9b3dff'],
      lightPos: [new THREE.Vector3(...[bx, 26, rjsW(0, 32)[1]]), new THREE.Vector3(cx, 34, cz), new THREE.Vector3(...[cx, 30, rjsW(0, -40)[1]])], lightK: 0.001, lightD: 140, lightNear: 160,
      cx: bx, boothZ: bz, h: 24, baseY: RJS_STAGE, standX: bx, standZ: bz, standY: RJS_STAGE, standYaw: Math.PI, djBehind: true, heads: [], lasers: [], crowd: { x0: px0, x1: px1, z0: pz0, z1: pz1, y: 0.04 }, nCrowd: 10,
      onDJ: (k, on) => rjsOnDJ(k, on), onStop: () => rjsOnStop() };
    INTERIORS.push(club);
    INTERACT.push({ x: bx, y: RJS_STAGE + 0.9, z: bz, r: 2.8, kind: 'dj', club, label: () => rjsBoothLabel(), act: () => rjsBooth() });
    // pit dance spots + seats up in the stands (you're walked up there; standing up brings you back down to the floor)
    for (const [lx, lz] of [[-4, 30], [4, 30], [-1.6, 33.5], [2.2, 33]]) { const [x, z] = rjsW(lx, lz); addSeat('dance', x, z, 0, 0.04, { label: 'Dance in the GA Pit 🎶' }); }
    const standSeat = (lx, lz, y, label, wx, wz) => { const [x, z] = rjsW(lx, lz), [ex, ez] = rjsW(wx, wz), yaw = Math.atan2(-lx, 45 - lz);
      const s = addSeat('chair', x, z, yaw, y, { label }); INTERACT.pop(); s.exit = { x: ex, z: ez, y: 0 }; INTERACT.push({ x: ex, y: 1, z: ez, r: 2.2, kind: 'seat', seat: s, label, act: () => sitOn(s) }); RJS.seats.push(s); };
    standSeat(-40.5, -6, RJS_LO.y0 + 8 * RJS_LO.rise + 0.02, 'Take a Seat · Section 112 (lower west)', -30.8, -6);
    standSeat(40.5, -6, RJS_LO.y0 + 8 * RJS_LO.rise + 0.02, 'Take a Seat · Section 138 (lower east)', 30.8, -6);
    standSeat(-58.5, 2, RJS_UP.y0 + 7 * RJS_UP.rise + 0.02, 'Head Up to Section 316 (upper deck view)', -30.8, 2);
    venue({ id: 'rjs', name: 'Raymond James Stadium', addr: '4201 N Dale Mabry Hwy · West Tampa', cat: 'music', icon: '🏟️', color: '#ff4a3d', rect: club.rect, h: RJS_RIM,
      door: { x: rjsW(-RJS.A - 52, -63)[0], z: rjsW(-RJS.A - 52, -63)[1], yaw: Math.PI / 2 },
      blurb: 'Tampa Bay’s NFL stadium and its biggest concert venue: ~65,000 seats (75,000 with temporary seating), a 103-ft pirate ship in Buccaneer Cove that fires its cannons, and two 9,600 sq ft video boards. Concert every night (stage in the south end zone); Saturday is DJ TILEO’s Stadium Takeover.' });
  } finally { rand = keep; }
}

/* ---------- shows ---------- */
function rjsShowNow() {
  const t = G.time < 6 ? G.time + 24 : G.time, S = RJS_SHOWS[nightDow()];
  const ph = t < 17 ? 'dark' : t < 18.5 ? 'pre' : t < 19.5 ? 'doors' : t < 20.5 ? 'opener' : t < 20.75 ? 'change' : t < 23 ? 'headliner' : t < 23.25 ? 'finale' : t < 24 ? 'out' : 'dark';
  return { S, ph, t };
}
const rjsLive = ph => ph === 'opener' || ph === 'change' || ph === 'headliner' || ph === 'finale';
const rjsOpen = ph => ph !== 'dark' && ph !== 'pre';
const rjsJayOn = () => DJ.active && DJ.club === RJS.club;
function rjsTeleport(p) { fadeOut(() => { teleportPlayer(p.x, p.z, p.yaw); CAM.snap = true; fadeIn(); }); }
function rjsHasTicket() { return RJS.ticket === nightKey(); }
function rjsBoxLabel() { const { S, ph } = rjsShowNow(); return ph === 'out' ? '🎟 Box Office (closed for tonight)' : rjsHasTicket() ? `🎟 You’re in: ${S.act} tonight · Gates A/B` : `🎟 Box Office · ${S.act} tonight ($95 floor)`; }
function rjsGateLabel() { const { ph } = rjsShowNow(); return rjsOpen(ph) ? (rjsHasTicket() ? 'Scan Ticket & Enter the Field' : 'Enter the Stadium (ticket check)') : 'Stadium Tour · Walk the Field'; }
function rjsBuyTicket() { const { S } = rjsShowNow(); if (rjsHasTicket()) return true; if (!pay(95, 'a floor ticket')) return false; RJS.ticket = nightKey(); notify('🎟 Ticket', `Floor GA for ${S.act} tonight. Scan it at Gate A or B (the field gates on the north corners).`, '#ff4a3d'); return true; }
function rjsBoxOffice() {
  const { S, ph } = rjsShowNow(), week = RJS_SHOWS.map((s, i) => `${DOW_NAMES[i]}  ${s.act} (${s.sub})`).join('\n');
  if (ph === 'out') { notify('Box Office', 'Closed — the show just ended. Doors 6:30 PM tomorrow.', '#ff4a3d'); return; }
  dialog({ who: 'Raymond James Stadium · Box Office', arche: 'none', text: `Tonight: ${S.act} — ${S.sub}${S.jay ? ' (that’s you, Jay!)' : ''}. Opening: ${S.opener}.\nDoors 6:30 PM · show 7:30 PM · headliner 8:45 PM · fireworks at 11.\n\nThis week:\n${week}`,
    choices: [rjsHasTicket() ? 'Already got my ticket' : 'Floor GA ticket ($95)', 'Close'] }).then(i => { if (i === 0) rjsBuyTicket(); });
}
function rjsGate(gi) {
  const { S, ph } = rjsShowNow(), G8 = RJS.gates[gi];
  if (!rjsOpen(ph)) { dialog({ who: 'Raymond James Stadium · Gate ' + (gi ? 'B' : 'A'), arche: 'none', text: `No show right now — doors open at 6:30 PM for ${S.act}. Want the tour?`, choices: ['Stadium tour — walk the field', 'Backstage tour — see the stage', 'Not now'] })
    .then(i => { if (i === 0) rjsTeleport(G8.in); else if (i === 1) rjsTeleport(rjsBackstage()); }); return; }
  const tix = rjsHasTicket();
  dialog({ who: 'Gate ' + (gi ? 'B' : 'A') + ' · Security', arche: 'none', text: tix ? `Enjoy ${S.act}! Floor’s straight ahead.` : `Tickets only past this point — ${S.act} tonight. Floor GA is $95.`,
    choices: [tix ? 'Scan ticket & go in' : 'Buy floor GA ($95) & go in', 'Artist check-in — DJ TILEO 🎧 (backstage)', 'Not now'] }).then(i => {
    if (i === 0 && rjsBuyTicket()) rjsTeleport(G8.in);
    if (i === 1) { notify('Security', S.jay ? 'You’re headlining tonight, TILEO — right this way.' : '“DJ TILEO? You’re on the list.” Backstage pass on.', '#ff4a3d'); rjsTeleport(rjsBackstage()); } });
}
function rjsBackstage() { const [x, z] = rjsW(-8, 58.6); return { x, z, yaw: Math.PI }; }
function rjsBoothLabel() { const { S, ph } = rjsShowNow(); if (!rjsLive(ph) && ph !== 'doors') return 'Soundcheck on the Stadium Rig 🎧'; return S.jay ? 'HEADLINE Raymond James Stadium 🎧 (Stadium Takeover)' : 'Jump on the Decks · Surprise Guest Set 🎧'; }
function rjsBooth() { const { ph } = rjsShowNow(); RJS.club.practice = !(rjsLive(ph) || ph === 'doors'); RJS.club.name = RJS.club.practice ? 'Raymond James Stadium (soundcheck)' : 'Raymond James Stadium'; RJS.wildFx = false; startDJ(RJS.club); }
function rjsOnStop() {
  if (RJS.club.practice || DJ.gig || !DJ.t0) return; const secs = G.elapsed - DJ.t0, avg = DJ.hypeN ? DJ.hypeSum / DJ.hypeN : DJ.hype; if (secs < 40) return;
  const fee = Math.round(avg * 9); G.money += fee; G.fame += Math.max(1, Math.round(avg / 12)); AUDIO.cash(); notify('Guest Set 🏟️', `65,000 people just heard DJ TILEO. Guest fee + merch: ${fmtMoney(fee)}.`, '#ffd166');
}

/* ---------- effects: flames, CO2, cannons, fireworks ---------- */
function rjsAt(dt, fn) { RJS.fx.push({ t: G.elapsed + dt, fn }); }
function rjsFlames(n = 8) { RJS.flames.slice(0, n).forEach((f, i) => rjsAt(i * 0.05, () => { for (let k = 0; k < 26; k++) emitParticle('spark', f.x + (Math.random() - 0.5) * 0.4, RJS_STAGE + 0.5, f.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 1.4, 11 + Math.random() * 7, (Math.random() - 0.5) * 1.4, 0.5 + Math.random() * 0.3, 0.9, 1, 0.45 + Math.random() * 0.25, 0.1, 1); }));
  AUDIO.thud(1.2, _v1.set(RJS.flames[0].x, 3, RJS.flames[0].z)); }
function rjsCO2() { for (const f of RJS.flames) for (let k = 0; k < 10; k++) emitParticle('smoke', f.x, RJS_STAGE + 0.6, f.z, (Math.random() - 0.5) * 2, 9 + Math.random() * 5, -1 - Math.random() * 2, 1.4, 1.2, 0.95, 0.97, 1, 0.45); }
function rjsCannons(n = 3) { for (let k = 0; k < n; k++) rjsAt(k * 0.55, () => { const c = RJS.cannons[k % RJS.cannons.length];
  for (let i = 0; i < 6; i++) emitParticle('spark', c.x, c.y, c.z, (Math.random() - 0.5) * 3, Math.random() * 2, 6 + Math.random() * 6, 0.25, 0.7, 1, 0.8, 0.4, 1);
  for (let i = 0; i < 14; i++) emitParticle('smoke', c.x, c.y, c.z + 0.4, (Math.random() - 0.5) * 2, 0.5 + Math.random(), 3 + Math.random() * 4, 2.6, 1.6, 0.85, 0.85, 0.85, 0.55);
  AUDIO.thud(2.2, _v1.set(c.x, c.y, c.z)); AUDIO.crash(0.5, _v1); shake(0.12); }); }
function rjsFirework(delay, lx, lz) { const [x, z] = rjsW(lx, lz), col = [[1, 0.25, 0.6], [1, 0.85, 0.3], [0.3, 0.9, 1], [0.7, 0.4, 1], [0.4, 1, 0.5], [1, 1, 1]][Math.floor(Math.random() * 6)], hy = 62 + Math.random() * 26;
  rjsAt(delay, () => { for (let i = 0; i < 8; i++) emitParticle('spark', x, RJS_RIM + 2 + i * 1.5, z, 0, 30, 0, 0.18 + i * 0.02, 0.35, 1, 0.8, 0.5, 0.8); AUDIO.whoosh(0.5); });
  rjsAt(delay + 1.15, () => { for (let i = 0; i < 110; i++) { const u = Math.random() * 2 - 1, a = Math.random() * TAU, r = Math.sqrt(1 - u * u), sp = 16 + Math.random() * 6;
    emitParticle('spark', x, hy, z, r * Math.cos(a) * sp, u * sp + 4, r * Math.sin(a) * sp, 1.4 + Math.random() * 0.9, 1.1, col[0], col[1], col[2], 1); } AUDIO.thud(2.6, _v1.set(x, hy, z)); AUDIO.crash(0.35, _v1); }); }
function rjsFireworks(n = 14, span = 16) { for (let k = 0; k < n; k++) { const side = k % 3, lx = side === 0 ? -50 : side === 1 ? 50 : (Math.random() - 0.5) * 60, lz = side === 2 ? 85 : (Math.random() - 0.5) * 120; rjsFirework(k * span / n + Math.random() * 0.4, lx, lz); } }
function rjsOnDJ(kind) { if (RJS.club.practice && kind !== 'drop') return;
  if (kind === 'drop') { rjsFlames(); rjsCO2(); if (Math.random() < 0.35) rjsCannons(2); }
  else if (kind === 'horn') RJS.laserBurst = 2.5; else if (kind === 'strobe') RJS.strobe = 1.2; else if (kind === 'mic') AUDIO.cheer(1); }

/* ---------- the live screens (main picture + ribbon), redrawn ~10×/s while you're near ---------- */
function rjsDraw(st) {
  const x = RJS.ctx; if (!x) return; const S = st ? st.S : RJS_SHOWS[0], ph = st ? st.ph : 'dark', jay = rjsJayOn(), b = AUDIO.beatPhase || 0, t = G.elapsed, [c0, c1] = S.col;
  const live = jay || rjsLive(ph), g = x.createLinearGradient(0, 0, 1024, 512); g.addColorStop(0, live ? c0 : '#0d1a2e'); g.addColorStop(1, live ? c1 : '#2a0d1e');
  x.globalAlpha = 1; x.fillStyle = '#05060a'; x.fillRect(0, 0, 1024, 640); x.globalAlpha = live ? 0.55 + 0.35 * Math.pow(1 - b, 3) : 0.9; x.fillStyle = g; x.fillRect(0, 0, 1024, 512); x.globalAlpha = 1;
  x.textAlign = 'center'; x.textBaseline = 'middle'; const F = (s, w = 900) => `${w} ${s}px "Arial Black", Impact, sans-serif`;
  const big = (txt, y, s) => { let fs = s; x.font = F(fs); while (x.measureText(txt).width > 960 && fs > 20) { fs -= 4; x.font = F(fs); } x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 12; x.fillText(txt, 512, y); x.shadowBlur = 0; };
  const small = (txt, y, s = 34) => { x.font = `700 ${s}px "Segoe UI", Arial, sans-serif`; x.fillStyle = 'rgba(255,255,255,0.92)'; x.fillText(txt, 512, y); };
  if (live) { for (let i = 0; i < 48; i++) { const h = (0.25 + 0.75 * Math.abs(Math.sin(t * (1.3 + (i % 7) * 0.4) + i * 0.7))) * (0.5 + 0.5 * Math.pow(1 - b, 2)) * (jay ? 0.4 + DJ.hype / 140 : 1) * 200;
      x.fillStyle = i % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)'; x.fillRect(i * 21.3 + 2, 500 - h, 17, h); } }
  if (jay) { big('DJ TILEO', 190, 170); small(RJS.club.practice ? 'SOUNDCHECK · RAYMOND JAMES STADIUM' : `CROWD HYPE ${Math.round(DJ.hype)}%  ·  TAMPA BAY MAKE SOME NOISE`, 320, 40); }
  else if (ph === 'opener') { big(S.opener, 200, 140); small(`OPENING FOR ${S.act.toUpperCase()}`, 320); }
  else if (ph === 'headliner') { big(S.jay ? 'DJ TILEO' : S.act, 200, 160); small(S.jay ? 'STADIUM TAKEOVER · WAITING ON THE HEADLINER…' : S.sub.toUpperCase(), 320, 40); }
  else if (ph === 'change') { small('UP NEXT', 130, 44); big(S.act, 240, 150); small('8:45 PM', 350, 40); }
  else if (ph === 'finale') { big('THANK YOU TAMPA BAY!', 230, 120); }
  else if (ph === 'out') { big('GOOD NIGHT!', 200, 140); small('GET HOME SAFE · RIDE A WAYMO · DON’T DRIVE BUZZED', 330, 34); }
  else if (ph === 'doors' || ph === 'pre') { small('WELCOME TO', 120, 40); big('RAYMOND JAMES STADIUM', 210, 96); small(`TONIGHT: ${S.act.toUpperCase()} · SHOW 7:30 PM`, 320, 40); }
  else { big('RAYMOND JAMES STADIUM', 200, 96); small(`TONIGHT: ${S.act.toUpperCase()} · DOORS 6:30 PM`, 310, 38); small('TAMPA, FLORIDA', 380, 30); }
  // ribbon (bottom 128 px): scrolling text
  x.fillStyle = '#07080c'; x.fillRect(0, 512, 1024, 128); x.font = F(64); x.fillStyle = live ? c0 : '#ffcf6a'; x.textAlign = 'left';
  const rib = `${jay ? 'DJ TILEO LIVE' : S.act.toUpperCase()} ★ RAYMOND JAMES STADIUM ★ TAMPA BAY ★ 813 ★ `, w = x.measureText(rib).width, off = -((t * 90) % w);
  for (let k = 0; k < 4; k++) x.fillText(rib, off + k * w, 578);
  if (RJS.tex) RJS.tex.needsUpdate = true;
}

/* ---------- per frame ---------- */
function rjsUpdate(dt) {
  if (!RJS.club) return; const P = G.focus, dx = P.x - RJS.cx, dz = P.z - RJS.cz, d = Math.hypot(dx, dz), near = d < 650, st = rjsShowNow(), { S, ph } = st, jay = rjsJayOn(), night = LIGHTS.nightF;
  for (let i = RJS.fx.length - 1; i >= 0; i--) if (G.elapsed >= RJS.fx[i].t) { const f = RJS.fx[i]; RJS.fx.splice(i, 1); f.fn(); }
  // crowd size, music, lights
  const tt = st.t, live = rjsLive(ph), playing = jay ? !RJS.club.practice : live;
  let fill = ph === 'pre' ? lerp(0.03, 0.2, (tt - 17) / 1.5) : ph === 'doors' ? lerp(0.2, 0.75, tt - 18.5) : ph === 'opener' ? lerp(0.75, 0.92, tt - 19.5) : live ? 0.97 : ph === 'out' ? lerp(0.95, 0, (tt - 23.25) / 0.75) : 0;
  if (jay) fill = RJS.club.practice ? 0 : 1; RJS.fill = damp(RJS.fill, fill, 1.5, dt); if (fill === 0 && RJS.fill < 0.02) RJS.fill = 0;
  const q = QUALITY.level === 'low' ? 0.45 : QUALITY.level === 'medium' ? 0.8 : 1;
  for (const c of RJS.crowd) { const n = c.k(Math.floor(RJS.crowdN[c.of] * RJS.fill * q)); c.m.visible = near && n > 0; c.m.count = n; }
  if (!RJS.npcs && NPCS.length) RJS.npcs = NPCS.filter(c => c.beh && c.beh.club === RJS.club);
  if (RJS.npcs) for (const c of RJS.npcs) c.offstage = RJS.fill < 0.35;
  RJS.club.music = jay ? null : ph === 'opener' ? S.om : ph === 'headliner' || ph === 'finale' ? S.music : ph === 'doors' || ph === 'change' ? 'tileo' : null;
  RJS.club.light = [S.col[0], jay ? '#9b3dff' : S.col[1]];
  RJS.club.lightK = playing ? 38 : rjsOpen(ph) && night > 0.3 ? 24 : 0.001;
  const beats = AUDIO.ctx && AUDIO.playing ? (AUDIO.ctx.currentTime - AUDIO.startT) / (60 / (AUDIO.bpm || 120)) : G.elapsed * 2;
  if (RJS.cu) { RJS.cu.uBeat.value = beats; RJS.cu.uAmp.value = damp(RJS.cu.uAmp.value, playing ? (jay ? 0.08 + DJ.hype / 260 : ph === 'headliner' || ph === 'finale' ? 0.32 : 0.16) : 0.0, 3, dt); }
  // moving heads + lasers + rim lights
  const show = playing && near, beamOn = show && night > 0.15, laserOn = beamOn && (jay || ph === 'headliner' || ph === 'finale');
  RJS.beamMat.opacity = beamOn ? 0.03 + 0.07 * night * (0.6 + 0.4 * Math.pow(1 - (AUDIO.beatPhase || 0), 2)) : 0; RJS.beamMat.color.set(Math.floor(beats / 4) % 2 ? S.col[0] : S.col[1]);
  RJS.beams.forEach((b, i) => { b.visible = beamOn; if (beamOn) { b.rotation.x = 0.35 + Math.sin(G.elapsed * 0.7 + i * 0.6) * 0.45; b.rotation.z = Math.sin(G.elapsed * 0.5 + i) * 0.55; } });
  RJS.laserBurst = Math.max(0, (RJS.laserBurst || 0) - dt); RJS.strobe = Math.max(0, (RJS.strobe || 0) - dt);
  RJS.laserMat.color.set(Math.floor(beats / 8) % 2 ? '#3dff7a' : S.col[0]); RJS.laserMat.opacity = laserOn ? (RJS.laserBurst > 0 ? 0.85 : 0.45) : 0;
  RJS.lasers.forEach((l, i) => { l.visible = laserOn; if (laserOn) { const fan = (i - 4.5) / 4.5; l.rotation.x = -1.25 - Math.sin(G.elapsed * 0.9 + i * 0.4) * 0.12; l.rotation.z = fan * (0.9 + Math.sin(G.elapsed * 0.6) * 0.35) + (RJS.laserBurst > 0 ? Math.sin(G.elapsed * 9 + i) * 0.4 : 0); } });
  if (MAT.rjsLamp) MAT.rjsLamp.emissiveIntensity = RJS.strobe > 0 ? (Math.sin(G.elapsed * 60) > 0 ? 14 : 0) : night * (playing ? 1.2 : rjsOpen(ph) ? 7 : 1.5);
  if (MAT.rjsLetters) MAT.rjsLetters.emissiveIntensity = night * 1.6;
  // big moments
  if (ph !== RJS.lastPh) { const prev = RJS.lastPh; RJS.lastPh = ph;
    if (d < 400 && prev !== 'dark') { if (ph === 'opener') notify('🏟️ Raymond James Stadium', `${S.opener} is on — opening for ${S.act}.`, '#ff4a3d');
      if (ph === 'headliner' && !S.jay) { notify('🏟️ Raymond James Stadium', `${S.act} takes the stage!`, '#ff4a3d'); rjsFlames(); rjsCO2(); rjsCannons(3); AUDIO.cheer(1.2); }
      if (ph === 'headliner' && S.jay && !jay) notify('🏟️ Stadium Takeover', 'You headline tonight — 65,000 fans are waiting. Go backstage (Gate A or B → artist check-in) and hit the decks.', '#ffd166'); } }
  if (ph === 'finale' && RJS.fwNight !== nightKey() && d < 900) { RJS.fwNight = nightKey(); rjsFireworks(16, 18); rjsCannons(7); for (const f of RJS.flames) confetti(f.x, 12, f.z - 14, 50); }
  if (jay && DJ.wild && !RJS.wildFx && !RJS.club.practice) { RJS.wildFx = true; rjsFireworks(8, 7); rjsCannons(7); }
  if (playing && ph === 'headliner' && !jay && near) { const bi = Math.floor(beats); if (bi !== RJS.beat) { RJS.beat = bi; if (bi % 32 === 0) { rjsFlames(4 + (bi / 32 % 2) * 4); if (bi % 64 === 0) rjsCO2(); } if (bi % 96 === 48) rjsCannons(1); } }
  // cheering
  if (playing && d < 260) { RJS.cheerT -= dt; if (RJS.cheerT <= 0) { RJS.cheerT = 5 + Math.random() * 6; AUDIO.cheer(clamp(0.9 - d / 300, 0.15, 0.9)); } }
  // screens
  RJS.scrT -= dt; if (near && RJS.scrT <= 0) { RJS.scrT = 0.1; rjsDraw(st); }
}
