
/* =====================================================================================
   10z. BAR GAMES IN THE WORLD — props + interactions for the playable bar mini-games
        Props are auto-placed on clear floor inside each venue (scans colliders, seats, interactables)
   ===================================================================================== */
const BARGAME_LABELS = { pong: 'Beer Pong', shuffle: 'Table Shuffleboard', hockey: 'Air Hockey', skee: 'Skee-Ball', hoops: 'Pop-A-Shot', claw: 'Claw Machine', jenga: 'Giant Jenga', connect4: 'Giant Connect Four', darts: 'Darts (301 or Cricket)', trivia: 'Buzztime Bar Trivia' };
/** Find a clear axis-aligned footprint (half sizes hw × hd) on the floor of interior c. */
function freeSpot(c, hw, hd, clear = 0.9) {
  const r = c.rect, hint = (c.y0 > -1 ? c.y0 : 0) + 0.6, hs = []; let best = null, bs = 1e9;
  for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { const q = groundInfo(lerp(r.x0, r.x1, i / 6), lerp(r.z0, r.z1, j / 6), hint); if (!q.water) hs.push(q.y); }
  hs.sort((a, b) => a - b); const base = hs.length ? hs[hs.length >> 1] : hint - 0.6;
  const st = Math.max(0.5, Math.sqrt((r.x1 - r.x0) * (r.z1 - r.z0)) / 70), rng = mulberry32(Math.round(r.x0 * 7 + r.z0 * 13 + hw * 100));
  for (let x = r.x0 + hw + 1.1; x <= r.x1 - hw - 1.1; x += st) for (let z = r.z0 + hd + 1.1; z <= r.z1 - hd - 1.1; z += st) {
    if (c.crowd && x > c.crowd.x0 - 2 && x < c.crowd.x1 + 2 && z > c.crowd.z0 - 2 && z < c.crowd.z1 + 2) continue;
    const gi = groundInfo(x, z, hint); if (gi.water) continue; const gy = gi.y; if (Math.abs(gy - base) > 0.5) continue;
    let ok = true; for (const [cx, cz] of [[x - hw, z - hd], [x + hw, z - hd], [x - hw, z + hd], [x + hw, z + hd]]) { const q = groundInfo(cx, cz, hint); if (q.water || Math.abs(q.y - gy) > 0.12) { ok = false; break; } } if (!ok) continue;
    const x0 = x - hw - clear, x1 = x + hw + clear, z0 = z - hd - clear, z1 = z + hd + clear;
    for (let ix = Math.floor(x0 / CELL); ix <= Math.floor(x1 / CELL) && ok; ix++) for (let iz = Math.floor(z0 / CELL); iz <= Math.floor(z1 / CELL) && ok; iz++) { const a = COLMAP.get(ck(ix, iz)); if (!a) continue;
      for (const k of a) { if (!k.mask || k.maxY < gy + 0.05 || k.minY > gy + 1.9) continue; const hit = k.t === 0 ? k.minX < x1 && k.maxX > x0 && k.minZ < z1 && k.maxZ > z0 : Math.hypot(clamp(k.x, x0, x1) - k.x, clamp(k.z, z0, z1) - k.z) < k.r; if (hit) { ok = false; break; } } }
    if (!ok) continue;
    for (const it of INTERACT) if (Math.abs((it.y ?? 1) - gy - 1) < 3 && it.x > x0 - 0.8 && it.x < x1 + 0.8 && it.z > z0 - 0.8 && it.z < z1 + 0.8) { ok = false; break; } if (!ok) continue;
    for (const s of SEATS) if (s.x > x0 - 0.4 && s.x < x1 + 0.4 && s.z > z0 - 0.4 && s.z < z1 + 0.4) { ok = false; break; } if (!ok) continue;
    for (const v of VENUES) if (v.door && Math.hypot(v.door.x - x, v.door.z - z) < 4.5) { ok = false; break; } if (!ok) continue;
    const edge = Math.min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z), sc = edge + rng() * 0.8;
    if (sc < bs) { bs = sc; best = { x, z, y: gy }; }
  }
  return best;
}
function tableProp(x, z, y, lx, lz, h, top, leg = '#1a1a1a', tag = 'table') {
  addStatic('trim', place(box(lx, 0.07, lz), x, y + h - 0.035, z), C(top));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addStatic('metal', place(box(0.07, h - 0.07, 0.07), x + sx * (lx / 2 - 0.12), y + (h - 0.07) / 2, z + sz * (lz / 2 - 0.12)), C(leg));
  addBox(x - lx / 2, x + lx / 2, z - lz / 2, z + lz / 2, y - 0.05, y + h + 0.05, 1, tag);
}
const BARPROPS = {
  pong(p, ax) { const L = 2.44, W = 0.61, lx = ax ? L : W, lz = ax ? W : L; tableProp(p.x, p.z, p.y, lx, lz, 0.74, '#0b2a1a');
    addStatic('paint', place(box(ax ? 0.02 : W, 0.005, ax ? W : 0.02), p.x, p.y + 0.745, p.z), C('#f4f4f4'));
    for (const end of [-1, 1]) for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) { const a = end * (L / 2 - 0.14 - r * 0.085), b = (k - r / 2) * 0.1; addStatic('paint', place(cyl(0.045, 0.034, 0.12, 8), p.x + (ax ? a : b), p.y + 0.8, p.z + (ax ? b : a)), C('#c4161c')); }
    return { dx: ax ? L / 2 + 0.9 : 0, dz: ax ? 0 : L / 2 + 0.9 }; },
  shuffle(p, ax) { const L = 6.2, W = 0.62, lx = ax ? L : W, lz = ax ? W : L; tableProp(p.x, p.z, p.y, lx, lz, 0.8, '#c8945a', '#3a2212');
    for (const s of [-1, 1]) addStatic('trim', place(box(ax ? L : 0.08, 0.1, ax ? 0.08 : L), p.x + (ax ? 0 : s * W / 2), p.y + 0.85, p.z + (ax ? s * W / 2 : 0)), C('#3a2212'));
    for (let k = 0; k < 4; k++) for (const [col, off] of [['#c4161c', -0.12], ['#1f4e9a', 0.12]]) { const a = -L / 2 + 0.3 + k * 0.12; addStatic('metal', place(cyl(0.05, 0.05, 0.03, 12), p.x + (ax ? a : off), p.y + 0.82, p.z + (ax ? off : a)), C(col)); }
    return { dx: ax ? -L / 2 - 0.8 : 0, dz: ax ? 0 : -L / 2 - 0.8 }; },
  hockey(p, ax) { const lx = ax ? 2.1 : 1.15, lz = ax ? 1.15 : 2.1; tableProp(p.x, p.z, p.y, lx, lz, 0.82, '#e8f0f8', '#222');
    addStatic(nkey('#ff3e9a'), place(box(lx + 0.06, 0.06, lz + 0.06), p.x, p.y + 0.8, p.z), WHITE); addStatic('paint', place(cyl(0.05, 0.05, 0.02, 12), p.x, p.y + 0.85, p.z), C('#111'));
    for (const s of [-1, 1]) addStatic('paint', place(cyl(0.08, 0.08, 0.06, 12), p.x + (ax ? s * 0.8 : 0), p.y + 0.86, p.z + (ax ? 0 : s * 0.8)), C(s > 0 ? '#c4161c' : '#1f4e9a'));
    return { dx: ax ? 1.75 : 0, dz: ax ? 0 : 1.75 }; },
  skee(p, ax) { const L = 3.2, W = 0.8, lx = ax ? L : W, lz = ax ? W : L; addStatic('trim', place(box(lx, 0.6, lz), p.x, p.y + 0.3, p.z), C('#3a1a5a'));
    addStatic('trim', place(box(ax ? 0.5 : W, 1.6, ax ? W : 0.5), p.x + (ax ? L / 2 - 0.25 : 0), p.y + 0.8, p.z + (ax ? 0 : L / 2 - 0.25)), C('#2a1040'));
    addStatic(nkey('#ffd166'), place(box(ax ? 0.04 : W * 0.8, 0.5, ax ? W * 0.8 : 0.04), p.x + (ax ? L / 2 - 0.52 : 0), p.y + 1.25, p.z + (ax ? 0 : L / 2 - 0.52)), WHITE);
    addBox(p.x - lx / 2, p.x + lx / 2, p.z - lz / 2, p.z + lz / 2, p.y - 0.05, p.y + 1.7, 1, 'skee'); return { dx: ax ? -L / 2 - 0.7 : 0, dz: ax ? 0 : -L / 2 - 0.7 }; },
  hoops(p, ax) { const L = 2.6, W = 1.1, lx = ax ? L : W, lz = ax ? W : L; addStatic('trim', place(box(lx, 0.9, lz), p.x, p.y + 0.45, p.z), C('#141420'));
    const bx = p.x + (ax ? L / 2 - 0.1 : 0), bz = p.z + (ax ? 0 : L / 2 - 0.1); addStatic('paint', place(box(ax ? 0.06 : 1.0, 0.7, ax ? 1.0 : 0.06), bx, p.y + 2.3, bz), C('#f4f4f4'));
    addStatic('metal', place(new THREE.TorusGeometry(0.22, 0.02, 6, 16), bx - (ax ? 0.3 : 0), p.y + 2.0, bz - (ax ? 0 : 0.3), Math.PI / 2), C('#ff6a00'));
    addStatic(nkey('#ff3e9a'), place(box(ax ? 0.05 : 1.1, 0.25, ax ? 1.1 : 0.05), bx, p.y + 2.8, bz), WHITE); addBox(p.x - lx / 2, p.x + lx / 2, p.z - lz / 2, p.z + lz / 2, p.y - 0.05, p.y + 3, 1, 'hoops');
    return { dx: ax ? -L / 2 - 0.7 : 0, dz: ax ? 0 : -L / 2 - 0.7 }; },
  claw(p) { addStatic('trim', place(box(1.0, 0.9, 1.0), p.x, p.y + 0.45, p.z), C('#3a1a5a')); addStatic('trim', place(box(1.0, 0.15, 1.0), p.x, p.y + 2.05, p.z), C('#2a1040'));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addStatic('metal', place(box(0.05, 1.1, 0.05), p.x + sx * 0.48, p.y + 1.45, p.z + sz * 0.48), C('#ddd'));
    for (let i = 0; i < 9; i++) addStatic('paint', place(new THREE.SphereGeometry(0.1, 8, 6), p.x + ((i % 3) - 1) * 0.25, p.y + 1.0, p.z + (Math.floor(i / 3) - 1) * 0.25), C(['#ff7ab8', '#ffd166', '#4fd8e8', '#3dff7a', '#c8945a'][i % 5]));
    addStatic(nkey('#ff3e9a'), place(box(1.04, 0.08, 1.04), p.x, p.y + 2.16, p.z), WHITE); addBox(p.x - 0.5, p.x + 0.5, p.z - 0.5, p.z + 0.5, p.y - 0.05, p.y + 2.2, 1, 'claw'); return { dx: 0, dz: 1.0 }; },
  jenga(p) { for (let l = 0; l < 16; l++) for (let k = 0; k < 3; k++) { const ax = l % 2 === 0, o = (k - 1) * 0.16; addStatic('wood', place(box(ax ? 0.48 : 0.15, 0.09, ax ? 0.15 : 0.48), p.x + (ax ? 0 : o), p.y + 0.6 + l * 0.095, p.z + (ax ? o : 0)), C(k === 1 ? '#d8b07a' : '#c8a06a')); }
    tableProp(p.x, p.z, p.y, 0.8, 0.8, 0.55, '#6a4426'); addBox(p.x - 0.4, p.x + 0.4, p.z - 0.4, p.z + 0.4, p.y, p.y + 2.2, 1, 'jenga'); return { dx: 0, dz: 1.0 }; },
  connect4(p, ax) { const w = 1.5, fx = ax ? w : 0.12, fz = ax ? 0.12 : w; addStatic('paint', place(box(fx, 1.3, fz), p.x, p.y + 1.15, p.z), C('#1d4fd8'));
    for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) { const v = ((c * 7 + r * 13 + Math.floor(p.x)) % 11) / 11; if (v > 0.45) continue; const o = (c - 3) * 0.2, h = p.y + 0.6 + r * 0.2; const g = cyl(0.08, 0.08, 0.14, 10); g.rotateX(Math.PI / 2); if (ax) g.rotateY(0); else g.rotateY(Math.PI / 2); g.translate(p.x + (ax ? o : 0), h, p.z + (ax ? 0 : o)); addStatic('paint', g, C(v < 0.22 ? '#d81d1d' : '#f2c230')); }
    for (const s of [-1, 1]) addStatic('metal', place(box(0.08, 1.9, 0.5), p.x + (ax ? s * (w / 2 + 0.05) : 0), p.y + 0.95, p.z + (ax ? 0 : s * (w / 2 + 0.05))), C('#163a9a'));
    addBox(p.x - fx / 2 - 0.1, p.x + fx / 2 + 0.1, p.z - fz / 2 - 0.3, p.z + fz / 2 + 0.3, p.y, p.y + 2, 1, 'connect4'); return { dx: ax ? 0 : 1.0, dz: ax ? 1.0 : 0 }; },
  darts(p) { const bz = p.z - 1.2; addStatic('metal', place(box(0.1, 1.8, 0.1), p.x, p.y + 0.9, bz), C('#222')); addStatic('metal', place(box(0.6, 0.05, 0.5), p.x, p.y + 0.03, bz), C('#222')); const g = cyl(0.23, 0.23, 0.05, 20); g.rotateX(Math.PI / 2); g.translate(p.x, p.y + 1.73, bz + 0.08); addStatic('paint', g, C('#1a1a1a'));
    const r = cyl(0.12, 0.12, 0.06, 20); r.rotateX(Math.PI / 2); r.translate(p.x, p.y + 1.73, bz + 0.1); addStatic('paint', r, C('#c41e1e')); addStatic('paint', place(box(0.6, 0.01, 0.04), p.x, p.y + 0.01, bz + 2.37), C('#f4f4f4'));
    addCircle(p.x, bz, 0.3, p.y, p.y + 2, 1, 'darts'); return { dx: 0, dz: 1.3 }; },
  trivia(p) { addStatic('metal', place(box(0.08, 1.1, 0.08), p.x, p.y + 0.55, p.z), C('#222')); addStatic('trim', place(box(0.42, 0.3, 0.05), p.x, p.y + 1.2, p.z + 0.03, -0.4), C('#111')); addStatic('tvScreen', place(new THREE.PlaneGeometry(0.36, 0.24), p.x, p.y + 1.21, p.z + 0.07, -0.4), WHITE); addCircle(p.x, p.z, 0.25, p.y, p.y + 1.4, 1, 'tablet'); return { dx: 0, dz: 0.9 }; },
  jukebox(p) { addStatic('trim', place(box(0.9, 1.5, 0.6), p.x, p.y + 0.75, p.z), C('#3a1a0a')); addStatic(nkey('#ffb020'), place(box(0.7, 0.9, 0.02), p.x, p.y + 0.95, p.z + 0.31), WHITE); addStatic(nkey('#ff3e9a'), place(new THREE.TorusGeometry(0.33, 0.04, 6, 16, Math.PI), p.x, p.y + 1.5, p.z + 0.3), WHITE);
    addBox(p.x - 0.45, p.x + 0.45, p.z - 0.3, p.z + 0.3, p.y, p.y + 1.7, 3, 'jukebox'); return { dx: 0, dz: 0.95 }; },
};
const BAR_SETUPS = {
  alehouse: ['shuffle', 'darts', 'jukebox', 'connect4'], lucky: ['shuffle', 'jukebox', 'trivia'], baylanes: ['hockey', 'skee', 'skee', 'hoops', 'claw', 'hockey'],
  gametime: ['hockey', 'claw', 'hoops'], coyote: ['pong', 'trivia'], monkeyPatio: ['pong', 'jenga', 'connect4'], galley: ['jenga', 'pong'], gaspar: ['trivia', 'shuffle'],
  hollander: ['pong', 'jenga', 'connect4'], reservoir: ['trivia', 'shuffle'], belle: ['trivia', 'shuffle'], nyny: ['trivia'],
};
const BIG = { pong: [1.3, 0.4], shuffle: [3.2, 0.42], hockey: [1.1, 0.65], skee: [1.7, 0.5], hoops: [1.4, 0.65], claw: [0.55, 0.55], jenga: [0.45, 0.45], connect4: [0.85, 0.35], darts: [0.35, 1.4], trivia: [0.3, 0.3], jukebox: [0.5, 0.35] };
function buildBarGames() {
  let placed = 0;
  for (const [id, list] of Object.entries(BAR_SETUPS)) {
    const c = INTERIORS.find(q => q.id === id) || (typeof WORLD !== 'undefined' && WORLD[id] && WORLD[id].rect ? WORLD[id] : null); if (!c) continue;
    for (const kind of list) {
      const [a, b] = BIG[kind], ax = kind === 'shuffle' || kind === 'skee' || (Math.floor(c.rect.x0 + placed * 3) % 2 === 0);
      let p = freeSpot(c, ax ? a : b, ax ? b : a), alongX = ax;
      if (!p && a !== b) { p = freeSpot(c, ax ? b : a, ax ? a : b); alongX = !ax; }
      if (!p) continue;
      const off = BARPROPS[kind](p, alongX), ix = p.x + off.dx, iz = p.z + off.dz; placed++;
      if (kind === 'jukebox') { INTERACT.push({ x: ix, y: p.y + 1, z: iz, r: 1.6, kind: 'game', label: 'Jukebox — play a DJ TILEO track ($1)', act: () => useJukebox(c) }); continue; }
      const id2 = kind === 'trivia' ? 'trivia' : kind;
      INTERACT.push({ x: ix, y: p.y + 1, z: iz, r: kind === 'shuffle' || kind === 'pong' ? 2.2 : 1.6, kind: 'game', label: () => `${kind === 'darts' ? 'Throw Darts (301 / Cricket)' : 'Play ' + BARGAME_LABELS[kind]}${MG_FEES[id2] ? ` ($${MG_FEES[id2]})` : ''}${['darts', 'shuffle'].includes(kind) && lifeDow() === 4 ? ' — Thursday Night!' : ''}`, act: () => startMiniGame(id2) });
    }
  }
  // existing jukeboxes (Reservoir, Coyote Ugly…) now play the player's songs
  for (const k of COLLIDERS) if (k.tag === 'jukebox' && k.t === 0) { const cx = (k.minX + k.maxX) / 2, cz = (k.minZ + k.maxZ) / 2, c = INTERIORS.find(q => cx > q.rect.x0 - 1 && cx < q.rect.x1 + 1 && cz > q.rect.z0 - 1 && cz < q.rect.z1 + 1); if (!c) continue;
    if (INTERACT.some(it => Math.hypot(it.x - cx, it.z - cz) < 1.6 && String(typeof it.label === 'function' ? it.label() : it.label).includes('Jukebox'))) continue;
    const rx = (c.rect.x0 + c.rect.x1) / 2 - cx, rz = (c.rect.z0 + c.rect.z1) / 2 - cz, l = Math.hypot(rx, rz) || 1;
    INTERACT.push({ x: cx + rx / l * 1.1, y: (c.y0 > -1 ? c.y0 : 0) + 1, z: cz + rz / l * 1.1, r: 1.6, kind: 'game', label: 'Jukebox — play a DJ TILEO track ($1)', act: () => useJukebox(c) }); }
  // GameTime cabinets & skee-ball lanes become real games
  let ai = 0; for (const it of INTERACT) if (it.kind === 'arcade') { if (String(it.label).includes('Skee')) { it.label = 'Play Skee-Ball ($2)'; it.act = () => startMiniGame('skee'); } else { const gi = ai++; it.label = `Play ${['Bay Breakout', 'Neon Serpent', 'Gulf Coast Racer'][gi % 3]} ($1)`; it.act = () => startMiniGame('arcade', { game: gi }); } }
  // Ale House trivia stage: hosted Trivia Night on Mondays, Buzztime the rest of the week
  for (const it of INTERACT) if (it.kind === 'game' && String(typeof it.label === 'function' ? it.label() : it.label).startsWith('Play Bar Trivia')) it.label = () => (lifeEventNow() && lifeEventNow().where === 'alehouse') ? '🎤 Join TRIVIA NIGHT — 4 teams, Name That Tune, prizes ($5)' : `Play Bar Trivia (Buzztime)${lifeDow() === 1 ? '' : ' — hosted Trivia Night is Mondays 7 PM'} ($5)`;
  return placed;
}
