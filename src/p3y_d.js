
/* =========================== infill, street furniture, gateway =========================== */
function buildYborInfill() {
  // La Séptima — north side (fronts face south onto 7th Ave)
  storefront(411.5, 423, -235.5, -211.5, 's', { sign: ['YBOR CIGARS', '#ffb347'], h: 10 });
  storefront(535, 544, -231.5, -211.5, 's', { sign: ['TATTOO', '#ff3b3b'], h: 9 });
  storefront(811.5, 834, -235.5, -211.5, 's', { sign: ["CARMINE'S", '#ff3b3b'], h: 10, tint: '#ffe3d6' });
  storefront(852, 866, -233.5, -211.5, 's', { sign: ['BARRIO TACOS', '#ffd166'], h: 9 });
  frontage(834, 852, -211.5, 's', [], 18, 22); frontage(866, 888.5, -211.5, 's', [], 18, 24);
  // La Séptima — south side (fronts face north)
  frontage(411.5, 440, -188.5, 'n', [], 18, 24); storefront(476, 488.5, -188.5, -166.5, 'n', { sign: ['CUBAN SANDWICH', '#ffb347'] });
  storefront(543, 555, -188.5, -166.5, 'n', { sign: ['THE HONEY POT', '#ff6ad5'], tint: '#2a2a30', h: 9, balcony: false });
  storefront(555, 567, -188.5, -168.5, 'n', {}); storefront(567, 578, -188.5, -166.5, 'n', { sign: ['STERLING CIGAR', '#ffd166'], tint: '#e8dcc8' }); storefront(578, 588.5, -188.5, -168.5, 'n', {});
  frontage(748, 788.5, -188.5, 'n', [], 16, 24); storefront(876, 888.5, -188.5, -166.5, 'n', {});
  // rears on E 6th Ave (fronts face south)
  for (const [a, b] of [[411.5, 488.5], [511.5, 588.5], [611.5, 688.5], [711.5, 788.5], [860, 888.5]]) frontage(a, b, -111.5, 's', [], 14, 20);
  for (let x = 813; x < 857; x += 5.5) addPalm(x, -114, 0.8);
  gb('brick').box(811.5, 858, 0, 1.2, -113.4, -113, C('#6a4a36'), 2); addBox(811.5, 858, -113.4, -113, -1, 1.2, 7, 'wall');
  // south side of E 8th Ave (fronts face north) + north side (fronts face south)
  frontage(511.5, 588.5, -258.5, 'n', [], 9, 10); frontage(711.5, 788.5, -258.5, 'n', [], 7, 8); frontage(811.5, 888.5, -258.5, 'n', [], 16, 20);
  for (let x = 424; x < 488; x += 7) { gb('paint').box(x, x + 1.9, 0, 1.3, -256.8, -255, C(pick(['#2f5a3a', '#3a3a6a']))); addBox(x, x + 1.9, -256.8, -255, -1, 1.3, 7, 'dumpster'); }
  frontage(532, 588.5, -290, 's', [], 14, 18); frontage(711.5, 788.5, -290, 's', [], 14, 18);
  building(611.5, 636, -328.5, -292, 10, 'brick', C('#e0c8b8')); rooftopDetails(611.5, 636, -328.5, -292, 10);
  // Centro Ybor parking garage
  { const x0 = 640, x1 = 688.5, z0 = -328.5, z1 = -292;
    for (let k = 0; k < 4; k++) { const y = k * 3.2; gb('concrete').box(x0, x1, y + 2.2, y + 3.2, z0, z1, C('#cfc9bd'), 4); gb('trim').box(x0 + 0.4, x1 - 0.4, y, y + 2.2, z0 + 0.4, z1 - 0.4, C('#1c1c20'), 2); }
    for (let x = x0; x <= x1; x += 8) for (const z of [z0, z1 - 0.6]) gb('concrete').box(x, x + 0.6, 0, 12.8, z, z + 0.6, C('#cfc9bd'), 4);
    addBox(x0, x1, z0, z1, -1, 12.8, 7, 'building'); BUILDINGS.push({ x0, x1, z0, z1, h: 12.8, kind: 'venue' });
    paintSign('CENTRO YBOR PARKING', '#ffffff', '#16381f', 664, 9.9, -291.85, 9, 1, 0, { sub: 'PUBLIC PARKING · ENTER ON 8TH AVE', subColor: '#ffd166' }); }
  // 9th Ave rows
  frontage(511.5, 588.5, -328.5, 'n', [], 10, 11); frontage(711.5, 788.5, -328.5, 'n', [], 10, 11);
  frontage(511.5, 588.5, -351.5, 's', [], 22, 30); frontage(649, 688.5, -351.5, 's', [], 22, 30); frontage(811.5, 888.5, -351.5, 's', [], 22, 30);
  // the old cigar factory north of 9th — 3-story red brick with a clock tower
  { const L = lot(715, 785, -405, -351.5, 's'), h = 15; const [a, b, c, d] = L.aabb(0, L.W, 0, L.D); building(a, b, c, d, h, 'brick', C('#d77a5e'));
    windows(L, { u0: 1, u1: L.W - 1, rows: [1.4, 6, 10.6], hgt: 2.8, wid: 1.6, step: 3.4, lit: 0.35, sill: C('#f2dcb2') }); cornice(L, h + 0.45, C('#f2dcb2'));
    const tL = lot(746, 754, -360, -352, 's'); tL.box('brick', 0, 8, h, h + 9, 0, 8, C('#d77a5e'), 2); tL.box('trim', -0.3, 8.3, h + 9, h + 9.4, -0.3, 8.3, C('#f2dcb2'));
    const cone = new THREE.ConeGeometry(6, 4, 4); cone.rotateY(Math.PI / 4); cone.translate(750, h + 11.4, -356); addStatic('roof', cone, C('#6a4a3a'));
    const clock = cellDraw((x, w, hh) => { x.fillStyle = '#efe6d0'; x.fillRect(0, 0, w, hh); const cx = w / 2, cy = hh / 2, r = hh * 0.44; x.fillStyle = '#fbf6ea'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.strokeStyle = '#1a1a1a'; x.lineWidth = 4; x.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); x.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94); x.stroke(); } x.lineWidth = 5; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, cy - r * 0.62); x.moveTo(cx, cy); x.lineTo(cx + r * 0.42, cy + r * 0.18); x.stroke(); });
    signQuad({ ...clock, u0: (clock.x + 194) / 2048, u1: (clock.x + 318) / 2048 }, 'paint', 750, h + 5, -351.95, 3.4, 3.4, 0);
    paintSign('CIGAR FACTORY · 1886', '#fff4dc', '#8a2a1a', 750, h - 1.4, -351.4, 14, 1.4, 0, { serif: true, sub: 'YBOR CITY · CIGAR CAPITAL OF THE WORLD', subColor: '#ffe3a0' });
    venue({ id: 'factory', name: 'Old Cigar Factory', addr: 'E 9th Ave · 1700 block', cat: 'landmark', icon: '🏭', color: '#d77a5e', rect: { x0: a, x1: b, z0: c, z1: d }, h: h + 13, door: { x: 750, z: -346.5, yaw: Math.PI }, blurb: 'Red-brick factory with a clock tower — a nod to Ybor’s 1886 cigar-making roots.' }); }
}
function buildYborStreet() {
  // YBOR CITY gateway arch over 7th Ave at N 14th St
  for (const s of [-1, 1]) { gb('brick').box(385, 389, 0, 9, -200 + s * 9.6 - 1.2, -200 + s * 9.6 + 1.2, RED_BRICK, 2); addBox(385, 389, -200 + s * 9.6 - 1.2, -200 + s * 9.6 + 1.2, -1, 9, 7, 'pillar'); gb('trim').box(384.8, 389.2, 9, 9.4, -200 + s * 9.6 - 1.4, -200 + s * 9.6 + 1.4, BLOND); }
  gb('metal').box(386, 388, 7.4, 8.4, -209, -191, C('#18181c'));
  for (const [x, yaw] of [[385.9, -Math.PI / 2], [388.1, Math.PI / 2]]) neonSign('YBOR CITY', '#ffb020', x, 8.2, -200, 14, 3.5, yaw, { sub: 'EST. 1886 · NATIONAL HISTORIC LANDMARK DISTRICT', subColor: '#ff3e9a', back: false });
  // palms + benches + trash cans along La Séptima (skipping doorways)
  const doors = VENUES.filter(v => v.door && Math.abs(v.door.z + 200) < 12).map(v => v.door.x);
  for (let x = 414; x < 888; x += 23) { if (YX.some(sx => Math.abs(x - sx) < 13)) continue; for (const z of [-209.7, -190.3]) { if (doors.some(dx => Math.abs(dx - x) < 3.5)) continue; addPalm(x, z, 0.9); } }
  for (let x = 420; x < 888; x += 37) { if (YX.some(sx => Math.abs(x - sx) < 14)) continue; (YB.cans ||= []).push({ x: x + 1.5, z: -209.9 }, { x: x - 1.5, z: -190.1 }); }
  for (const [x, z] of [[458, -209.9], [560, -209.9], [760, -190.4], [860, -209.9]]) addSeat('bench', x, z, z < -200 ? 0 : Math.PI);
  // historic district markers
  for (const [x, z, yaw] of [[491.2, -209.6, 0], [708.8, -190.4, Math.PI]]) { paintSign('YBOR CITY', '#ffffff', '#5a3a22', x, 1.9, z, 1.9, 0.9, yaw, { serif: true, sub: 'NATIONAL HISTORIC LANDMARK', subColor: '#ffe3a0', back: '#5a3a22' }); addStatic('metal', place(cyl(0.05, 0.05, 1.5, 6), x, 0.75, z - Math.cos(yaw) * 0.1), C('#333')); addCircle(x, z, 0.15, -1, 2.4, 3); }
}
/* =========================== TECO Line Streetcar =========================== */
const TRAM_STOPS = [{ x: 425, name: 'Streetcar Society' }, { x: 645, name: 'Centro Ybor' }, { x: 874, name: 'Centennial Park' }];
function buildStreetcar() {
  const z = YS.track;
  gb('concrete').flat(382, 904, z - 1.9, z + 1.9, 0.035, C('#9c9a94'), 4);
  for (const s of [-1, 1]) gb('metal').box(382, 904, 0.035, 0.08, z + s * 0.72 - 0.04, z + s * 0.72 + 0.04, C('#7c7f86'));
  for (const xe of [383, 903]) { gb('paint').box(xe - 0.3, xe + 0.3, 0, 1.0, z - 1.2, z + 1.2, C('#c4161c')); addBox(xe - 0.3, xe + 0.3, z - 1.2, z + 1.2, -1, 1, 7, 'bumper'); }
  // catenary poles + contact wire
  for (let x = 384; x <= 902; x += 30) { addStatic('metal', place(cyl(0.11, 0.14, 6.6, 8), x, 3.3, -285.6), C('#3a3e44')); gb('metal').box(x - 0.05, x + 0.05, 6.05, 6.15, -285.6, z, C('#3a3e44')); addCircle(x, -285.6, 0.16, -1, 6.6, 3, 'pole'); }
  segment('trim', [384, 5.85, z], [902, 5.85, z], 0.012, C('#111'), 4);
  // stations: raised platforms, canopies, signs, ride interactions
  TRAM_STOPS.forEach((st, i) => {
    const x0 = st.x - 15, x1 = st.x + 15, z0 = -287.4, z1 = z - 2.1;
    gb('concrete').box(x0, x1, 0, 0.3, z0, z1, C('#d6d2c8'), 4); FLOORS.push({ x0, x1, z0, z1, y: 0.3, s: 'concrete' }); gb('marking').flat(x0, x1, z1 - 0.35, z1 - 0.05, 0.31, C('#f2c230'));
    for (const px of [st.x - 9, st.x, st.x + 9]) { addStatic('metal', place(cyl(0.08, 0.08, 3.1, 8), px, 1.85, -286.6), C('#1f4a2a')); addCircle(px, -286.6, 0.12, -1, 3.4, 3, 'pole'); }
    gb('metal').box(st.x - 11, st.x + 11, 3.4, 3.55, -287.6, -284.4, C('#1f4a2a')); gb('metal').box(st.x - 11, st.x + 11, 3.25, 3.4, -284.5, -284.4, C('#c9a25a'));
    paintSign(st.name.toUpperCase(), '#ffffff', '#1f4a2a', st.x, 2.85, -286.4, 6, 0.75, 0, { sub: 'TECO LINE STREETCAR · FREE', subColor: '#ffd166', two: true });
    addSeat('bench', st.x - 5, -286.8, 0, 0.3); addSeat('bench', st.x + 5, -286.8, 0, 0.3);
    if (i < TRAM_STOPS.length - 1) INTERACT.push({ x: st.x + 6, y: 1.3, z: -285, r: 2.6, kind: 'tram', label: `Ride the Streetcar ▸ ${TRAM_STOPS[i + 1].name}`, act: () => rideStreetcar(i + 1) });
    if (i > 0) INTERACT.push({ x: st.x - 6, y: 1.3, z: -285, r: 2.6, kind: 'tram', label: `Ride the Streetcar ◂ ${TRAM_STOPS[i - 1].name}`, act: () => rideStreetcar(i - 1) });
  });
  venue({ id: 'teco', name: 'TECO Line · Centro Ybor Station', addr: 'E 8th Ave', cat: 'landmark', icon: '🚋', color: '#1f9a4a', rect: { x0: 630, x1: 660, z0: -287.4, z1: -279.4 }, h: 4, door: { x: 645, z: -286, yaw: 0 }, blurb: 'Heritage streetcar stop — replica Birney cars run 8th Avenue.' });
  // the streetcar itself (Gomaco replica Birney, ~14 m) — a kinematic vehicle others must yield to
  const grp = new THREE.Group(), maroon = C('#7a1a1a'), creamC = C('#efe2bc'), parts = [];
  parts.push(tint(place(box(2.6, 1.25, 14), 0, 1.05, 0), maroon), tint(place(box(2.62, 0.18, 14.02), 0, 1.72, 0), C('#d4a017')), tint(place(box(2.55, 1.15, 13.6), 0, 2.36, 0), creamC), tint(place(box(2.66, 0.2, 14.2), 0, 3.0, 0), C('#3a3a3a')), tint(place(box(1.4, 0.45, 12), 0, 3.3, 0), C('#4a4a4a')), tint(place(box(2.5, 0.12, 13.4), 0, 0.42, 0), C('#222')));
  for (const zz of [-4.6, 4.6]) { parts.push(tint(place(box(2.0, 0.55, 2.4), 0, 0.35, zz), C('#1a1a1a'))); for (const s of [-1, 1]) for (const dz of [-0.7, 0.7]) parts.push(tint(place(cyl(0.38, 0.38, 0.2, 14), s * 0.95, 0.38, zz + dz, 0, 0, Math.PI / 2), C('#2a2a2a'))); }
  const body = new THREE.Mesh(mergeGeos(parts), MAT.paint); body.castShadow = true; grp.add(body);
  const win = new THREE.Mesh(mergeGeos([place(box(2.58, 0.75, 12.4), 0, 2.4, 0), place(box(2.1, 0.75, 13.68), 0, 2.4, 0)]), MAT.winLit); grp.add(win);
  const lamps = new THREE.Mesh(mergeGeos([place(new THREE.SphereGeometry(0.16, 10, 8), 0, 1.4, 7.02), place(new THREE.SphereGeometry(0.16, 10, 8), 0, 1.4, -7.02)]), MAT.bulb); grp.add(lamps);
  const dest = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.32), neonMat(neonTex('YBOR CITY 428', '#ffb020', { w: 512, h: 112, border: false }), 1.8)); dest.position.set(0, 2.95, 7.11); grp.add(dest); const d2 = dest.clone(); d2.position.z = -7.11; d2.rotation.y = Math.PI; grp.add(d2);
  for (const s of [-1, 1]) { const pole = new THREE.Mesh(place(cyl(0.03, 0.03, 4.2, 5), 0, 0, 0), MAT.trim); pole.position.set(0, 3.5 + 1.15, s * 2.5); pole.rotation.x = s * 1.05; grp.add(pole); }
  scene.add(grp);
  const v = { tram: true, type: 'tram', name: 'TECO Line Streetcar', active: true, isBoat: false, police: false, siren: false, mode: 'tram', spec: { len: 14, wid: 2.6, mass: 1e7, nCirc: 6, wb: 9, R: 0.38 }, pos: new THREE.Vector3(645, 0, z), yaw: Math.PI / 2, vel: new THREE.Vector2(), speed: 0, angVel: 0, root: grp, wheels: [],
    ts: { x: 645, dir: 1, state: 'stop', t: 8, target: 645, idx: 1, bellT: 0 } };
  VEHICLES.push(v); YB.tram = v; placeTram(v);
}
function placeTram(v) { v.pos.set(v.ts.x, 0, YS.track); v.yaw = v.ts.dir > 0 ? Math.PI / 2 : -Math.PI / 2; v.root.position.copy(v.pos); v.root.rotation.y = v.yaw; v.vel.set(v.ts.dir * v.speed, 0); }
function updateStreetcar(v, dt) {
  const T = v.ts, P = player.car ? player.car.pos : player.pos;
  if (T.state === 'stop') {
    v.speed = 0; T.t -= dt;
    if (T.t <= 0) { const n = T.idx + T.dir; if (n < 0 || n >= TRAM_STOPS.length) T.dir *= -1; T.idx += T.dir; T.target = TRAM_STOPS[T.idx].x; T.state = 'run'; if (P.distanceTo(v.pos) < 90) AUDIO.bell(v.pos); }
  } else {
    const dist = (T.target - T.x) * T.dir; let vmax = Math.max(dist > 0.2 ? 0.6 : 0, Math.min(8.5, Math.sqrt(2 * 1.0 * Math.max(0, dist))));
    const ahead = (ox, oz, r) => { if (Math.abs(oz - YS.track) > 1.3 + r) return; const d = (ox - T.x) * T.dir; if (d > 6.5 && d < 30) vmax = Math.min(vmax, Math.max(0, (d - 9.5) * 0.7)); };
    for (const o of VEHICLES) if (o !== v && o.active && !o.isBoat && Math.abs(o.pos.z - YS.track) < 6) ahead(o.pos.x, o.pos.z, o.spec.wid * 0.5);
    if (player.mode === 'foot' || player.mode === 'sit') ahead(player.pos.x, player.pos.z, 0.4);
    for (const n of NPCS) if (Math.abs(n.pos.z - YS.track) < 3 && Math.abs(n.pos.x - T.x) < 30) ahead(n.pos.x, n.pos.z, 0.3);
    if (vmax < 0.5 && dist > 2) { T.bellT -= dt; if (T.bellT <= 0) { T.bellT = 3; if (P.distanceTo(v.pos) < 70) AUDIO.bell(v.pos); } }
    v.speed = vmax > v.speed ? Math.min(vmax, v.speed + 1.1 * dt) : Math.max(vmax, v.speed - 2.6 * dt);
    T.x += v.speed * T.dir * dt;
    if (dist < 0.25) { T.x = T.target; v.speed = 0; T.state = 'stop'; T.t = 12; }
  }
  placeTram(v);
}
/** Ride the streetcar to another stop (quick fade, like a cut-scene). */
function rideStreetcar(i) {
  const st = TRAM_STOPS[i]; if (!st) return;
  fadeOut(() => { teleportPlayer(st.x - 3, -285.5, Math.PI, 0.3); const v = YB.tram; if (v) { v.ts.x = st.x; v.ts.idx = i; v.ts.target = st.x; v.ts.state = 'stop'; v.ts.t = 9; v.speed = 0; placeTram(v); } AUDIO.bell(player.pos); notify('TECO Line Streetcar', `Arrived at ${st.name}. Free ride — thanks for riding! 🚋`, '#1f9a4a'); fadeIn(); });
}
/* =========================== Ybor's free-roaming chickens =========================== */
function buildChickens() {
  YB.chickens = [];
  const areas = [[641, 659, -255, -215], [847, 887, -314, -292], [415, 885, -210.6, -208], [415, 885, -192, -189.4], [813, 856, -146, -126]];
  const body = (rooster) => { const g = new THREE.Group(), feather = rooster ? '#8a2a12' : mpick(['#a86a3a', '#f2ece0', '#5a3a22']);
    const m = (geo, col) => { const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: C(col), roughness: 0.85 })); me.castShadow = true; g.add(me); return me; };
    const b = m(new THREE.SphereGeometry(0.18, 10, 8), feather); b.scale.set(0.85, 0.9, 1.25); b.position.y = 0.32;
    const hd = m(new THREE.SphereGeometry(0.085, 8, 6), feather); hd.position.set(0, 0.5, 0.2);
    const cm = m(box(0.03, 0.07, 0.1), '#d0161c'); cm.position.set(0, 0.6, 0.2); const bk = m(new THREE.ConeGeometry(0.03, 0.08, 6), '#e8a020'); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.5, 0.3);
    const tl = m(new THREE.ConeGeometry(0.12, 0.3, 6), rooster ? '#1f4a3a' : feather); tl.position.set(0, 0.45, -0.22); tl.rotation.x = -0.7;
    for (const s of [-1, 1]) { const l = m(cyl(0.012, 0.012, 0.2, 4), '#e8a020'); l.position.set(s * 0.06, 0.1, 0); }
    g.userData = { head: hd, comb: cm, beak: bk }; return g; };
  for (let i = 0; i < 12; i++) { const ar = areas[i % areas.length], g = body(i % 3 === 0); const x = rr(ar[0], ar[1]), z = rr(ar[2], ar[3]); g.position.set(x, 0, z); scene.add(g);
    YB.chickens.push({ g, x, z, yaw: rand() * TAU, area: ar, tx: x, tz: z, t: rand() * 3, state: 'idle', speed: 0, crowT: rr(5, 40), rooster: i % 3 === 0 }); }
}
function updateYbor(dt) {
  const P = G.focus;
  // secret doors (SpookEasy bookcase)
  for (const d of YB.doors) { const tgt = d.open ? 1 : 0; if (d.t !== tgt) { d.t = clamp(d.t + (tgt > d.t ? dt : -dt) * 1.2, 0, 1); const k = smooth(0, 1, d.t) * 2.3; d.grp.position.set(d.bx + d.ax * k, 0, d.bz + d.az * k); d.col.mask = d.t > 0.55 ? 0 : 7; } }
  if (YB.tvTex) YB.tvTex.offset.x = (G.elapsed * 0.02) % 1;
  if (!YB.chickens || P.x < 300) return;
  for (const c of YB.chickens) {
    const dx = c.x - player.pos.x, dz = c.z - player.pos.z, d2 = dx * dx + dz * dz; if (d2 > 140 * 140) continue;
    c.t -= dt; c.crowT -= dt;
    if (d2 < 6.5 && (Math.hypot(player.vel.x, player.vel.z) > 1.5 || player.car)) { c.state = 'flee'; c.t = 1.2; const a = Math.atan2(dx, dz) + rr(-0.5, 0.5); c.tx = c.x + Math.sin(a) * 4; c.tz = c.z + Math.cos(a) * 4; if (Math.random() < 0.02) AUDIO.click(0.06, 1800); }
    if (c.state !== 'flee' && c.t <= 0) { if (c.state === 'walk' || Math.random() < 0.4) { c.state = 'peck'; c.t = rr(1, 3); } else { c.state = 'walk'; c.t = rr(2, 5); c.tx = rr(c.area[0], c.area[1]); c.tz = rr(c.area[2], c.area[3]); } }
    if (c.state === 'flee' && c.t <= 0) c.state = 'idle';
    let sp = 0; if (c.state === 'walk' || c.state === 'flee') { const ex = c.tx - c.x, ez = c.tz - c.z, el = Math.hypot(ex, ez); if (el < 0.3) { c.state = 'peck'; c.t = rr(1, 2.5); } else { c.yaw = dampAngle(c.yaw, Math.atan2(ex, ez), 8, dt); sp = c.state === 'flee' ? 3.4 : 0.55; } }
    if (sp) { let nx = c.x + Math.sin(c.yaw) * sp * dt, nz = c.z + Math.cos(c.yaw) * sp * dt; const r = collideCircle(nx, nz, 0.2, 0.05, 0.6, M_FOOT); if (r.hit) { c.state = 'idle'; c.t = 0.5; } c.x = r.x; c.z = r.z; }
    const g = c.g, ud = g.userData, ph = G.elapsed * (sp > 1 ? 18 : 9) + c.x;
    g.position.set(c.x, groundY(c.x, c.z) + (c.state === 'flee' ? Math.abs(Math.sin(ph)) * 0.25 : 0), c.z); g.rotation.y = c.yaw;
    const peck = c.state === 'peck' ? Math.max(0, Math.sin(G.elapsed * 7 + c.z)) : 0, bob = sp ? Math.sin(ph) * 0.04 : 0;
    ud.head.position.set(0, 0.5 - peck * 0.32, 0.2 + bob + peck * 0.12); ud.comb.position.set(0, 0.6 - peck * 0.32, 0.2 + bob + peck * 0.12); ud.beak.position.set(0, 0.5 - peck * 0.32, 0.3 + bob + peck * 0.12);
    if (c.rooster && c.crowT <= 0) { c.crowT = rr(25, 70); if (d2 < 70 * 70) AUDIO.crow(_v1.set(c.x, 0.5, c.z)); }
  }
}
/* =========================== teleport destinations =========================== */
const LANDMARKS = [
  { id: 'hq', name: 'DJ TILEO HQ · Visuals by Ja-Rell', addr: 'Downtown Tampa · home base', icon: '⭐', color: '#ffd166', door: { x: 466, z: 14, yaw: 0 } },
  { id: 'downtown', name: 'Downtown Park & Fountain', addr: 'Central Business District', icon: '⛲', color: '#4fd8e8', door: { x: 250, z: -32, yaw: Math.PI } },
  { id: 'riverwalk', name: 'Tampa Riverwalk', addr: 'Hillsborough River', icon: '🌴', color: '#4fd8e8', door: { x: 180, z: -40, yaw: 0 } },
  { id: 'beercan', name: 'Rivergate “Beer Can” Tower', addr: 'Downtown Tampa', icon: '🏙️', color: '#4fd8e8', door: { x: 350, z: 124, yaw: Math.PI } },
  { id: 'channel', name: 'Channel District', addr: 'Whiting St', icon: '🏢', color: '#4fd8e8', door: { x: 650, z: 107, yaw: 0 } },
  { id: 'marina', name: 'Bayfront Marina (Speedboats)', addr: 'Hillsborough Bay', icon: '🚤', color: '#4fd8e8', door: { x: 300, z: 392, yaw: 0 } },
  { id: 'westshore', name: 'Westshore', addr: 'Westshore Blvd', icon: '🏬', color: '#4fd8e8', door: { x: 90, z: -120, yaw: 0 } },
  { id: 'bridge', name: 'Howard Frankland Bridge', addr: 'Old Tampa Bay', icon: '🌉', color: '#4fd8e8', door: { x: -150, z: 3.6, yaw: -Math.PI / 2 } },
  { id: 'overlook', name: 'Courtney Campbell Overlook', addr: 'Golden-hour photo spot', icon: '📸', color: '#ff9f43', door: { x: -580, z: 40, yaw: -Math.PI / 2 } },
  { id: 'hollander', name: 'The Hollander Dayclub', addr: 'St. Petersburg', icon: '🏝️', color: '#ff7ab8', door: { x: -786, z: 40, yaw: 0 } },
  { id: 'clearwater', name: 'Clearwater Beach', addr: 'Gulf of Mexico', icon: '🏖️', color: '#ffd166', door: { x: -858, z: -220, yaw: -Math.PI / 2 } },
  { id: 'pier', name: 'Clearwater Pier', addr: 'Gulf of Mexico', icon: '🎣', color: '#ffd166', door: { x: -940, z: -100, yaw: -Math.PI / 2 } },
  { id: 'stpete', name: 'St. Pete Beach', addr: 'Gulf of Mexico', icon: '🌅', color: '#ffd166', door: { x: -858, z: 220, yaw: -Math.PI / 2 } },
];
function venueAt(x, z) { for (const v of VENUES) if (v.rect && v.cat !== 'park' && inRect(x, z, v.rect)) return v; return null; }
function nearestLand(x, z) { for (let r = 3; r < 600; r += 3) for (let a = 0; a < TAU; a += TAU / 24) { const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (!groundInfo(qx, qz).water) return { x: qx, z: qz }; } return { x: SPOTS.spawn.x, z: SPOTS.spawn.z }; }
function nearestWater(x, z) { for (let r = 0; r < 600; r += 4) for (let a = 0; a < TAU; a += TAU / 24) { const qx = x + Math.cos(a) * r, qz = z + Math.sin(a) * r; if (groundInfo(qx, qz).water && groundInfo(qx + 6, qz).water && groundInfo(qx - 6, qz).water && groundInfo(qx, qz + 6).water && groundInfo(qx, qz - 6).water) return { x: qx, z: qz }; if (r === 0) break; } return { x: 300, z: 430 }; }
function safeFootSpot(x, z) {
  let p = groundInfo(x, z).water ? nearestLand(x, z) : { x, z };
  const free = (qx, qz) => !collideCircle(qx, qz, 0.45, 0.3, 1.8, M_FOOT).hit && !groundInfo(qx, qz).water;
  for (let k = 0; k < 10 && !free(p.x, p.z); k++) { const r = collideCircle(p.x, p.z, 0.45, 0.3, 1.8, M_FOOT); p = { x: r.x, z: r.z }; }
  if (!free(p.x, p.z)) { outer: for (let rad = 1; rad < 60; rad += 1) for (let a = 0; a < TAU; a += TAU / 20) { const qx = p.x + Math.cos(a) * rad, qz = p.z + Math.sin(a) * rad; if (free(qx, qz)) { p = { x: qx, z: qz }; break outer; } } }
  return { x: p.x, z: p.z, y: groundY(p.x, p.z) };
}
/** Teleport Jay (and his current ride) anywhere on the map. */
function teleportTo(x, z, label = 'Map location', yaw) {
  if (!G.started || G.cinematic) return false;
  if (['knocked', 'respawn', 'enter', 'exit'].includes(player.mode)) { notify('Teleport', 'Hold up — can’t teleport right now.', '#ff5a5a'); return false; }
  if (DJ.active) stopDJ(); if (player.mode === 'sit') standUp(); if (PHOTO.active) setGear(0, true); if (G.ui === 'phone') closePhone(); if (BM.open) closeBigMap(true);
  const veh = player.mode === 'car' ? player.car : null; G.teleporting = true;
  fadeOut(() => {
    if (veh && veh.isBoat) { const w = nearestWater(x, z); veh.pos.set(w.x, waveHeight(w.x, w.z, G.elapsed), w.z); veh.yaw = yaw ?? veh.yaw; veh.vel.set(0, 0); veh.speed = 0; veh.root.position.copy(veh.pos); veh.root.rotation.y = veh.yaw; }
    else if (veh) {
      const n = NODES[nearestNode(x, z)]; let best = n.adj[0], bd = -2; for (const m of n.adj) { const N = NODES[m], l = Math.hypot(N.x - n.x, N.z - n.z) || 1, dd = ((N.x - n.x) * (x - n.x) + (N.z - n.z) * (z - n.z)) / l; if (dd > bd) { bd = dd; best = m; } }
      const N = NODES[best], l = Math.hypot(N.x - n.x, N.z - n.z) || 1, dx = (N.x - n.x) / l, dz = (N.z - n.z) / l, t = Math.min(14, l / 2), vy = Math.atan2(dx, dz);
      veh.pos.set(n.x + dx * t - dz * 3.5, 0, n.z + dz * t + dx * 3.5); veh.pos.y = groundY(veh.pos.x, veh.pos.z); veh.yaw = vy; veh.vel.set(0, 0); veh.speed = 0; veh.angVel = 0; veh.inWater = false; veh.sinkT = 0; veh.root.position.copy(veh.pos); veh.root.rotation.y = vy; CAM.yaw = vy;
    } else { const p = safeFootSpot(x, z); teleportPlayer(p.x, p.z, yaw ?? player.yaw, p.y); player.mode = 'foot'; player.lastSafe.copy(player.pos); }
    G.focus.copy(veh ? veh.pos : player.pos); CAM.snap = true; G.teleporting = false;
    notify('Teleported', label, '#4fd8e8'); AUDIO.whoosh(0.9); fadeIn();
  });
  return true;
}
/* =========================== venue mini-games & services =========================== */
function pay(n, what) { if (G.money < n) { notify('Declined', `You need ${fmtMoney(n)} for ${what}.`, '#ff5a5a'); return false; } G.money -= n; AUDIO.cash(); return true; }
function playPool() { if (!pay(5, 'a rack')) return; AUDIO.click(0.12, 900); setTimeout(() => AUDIO.click(0.1, 1300), 300);
  setTimeout(() => { if (Math.random() < 0.5 + Math.min(0.25, G.fame / 400)) { const w = 12 + (Math.random() * 25 | 0); G.money += w; G.fame += 0.5; notify('🎱 Pool', `Ran the table and called the 8-ball — side bet +${fmtMoney(w)}`, '#45e07a'); AUDIO.cheer(0.4); speak(mpick(['Corner pocket. Respect.', 'TILEO with the bank shot!'])); }
    else notify('🎱 Pool', mpick(['Scratched on the 8. Rematch?', 'Hustled by a regular — they ran the table.', 'So close — rattled the pocket.']), '#ffb347'); }, 900); }
function playDarts() { if (!pay(3, 'darts')) return; const s = [20, 60, 25, 50, 3, 18, 1, 40][Math.random() * 8 | 0] + [20, 60, 25, 50, 3, 18, 1, 40][Math.random() * 8 | 0] + [20, 60, 25, 50, 3, 18, 1, 40][Math.random() * 8 | 0];
  for (let i = 0; i < 3; i++) setTimeout(() => AUDIO.click(0.12, 500 + i * 80), 300 + i * 350); setTimeout(() => { notify('🎯 Darts', `Three darts: ${s} points${s >= 120 ? ' — ON FIRE! +$10 from the bar' : ''}`, s >= 120 ? '#45e07a' : '#ffd166'); if (s >= 120) { G.money += 10; AUDIO.cheer(0.4); } }, 1400); }
function playArcade(name = 'Arcade') { if (!pay(2, 'tokens')) return; AUDIO.click(0.1, 1500); const score = (Math.random() * 99000 | 0) + 1000, tk = Math.ceil(score / 9000);
  setTimeout(() => { notify(`🕹️ ${name}`, `Score ${score.toLocaleString()} · ${tk} tickets${score > 85000 ? ' · NEW HIGH SCORE — DJ TILEO!' : ''}`, '#3dff7a'); G.tickets = (G.tickets || 0) + tk; if (score > 85000) { G.fame += 1; AUDIO.cheer(0.5); } }, 1200); }
function playBowling() { if (!pay(3, 'a frame')) return; AUDIO.whoosh(0.4); const pins = Math.random() < 0.3 ? 10 : 4 + (Math.random() * 6 | 0);
  setTimeout(() => { AUDIO.crash(0.25, player.pos); notify('🎳 Mini Bowling', pins === 10 ? 'STRIKE! 🎉' : `${pins} pins down.`, pins === 10 ? '#45e07a' : '#ffd166'); if (pins === 10) { G.fame += 0.5; AUDIO.cheer(0.4); } }, 1100); }
function readExhibit(title, text) { notify(title, text, '#e8c98c'); AUDIO.tap(); G.history = G.history || new Set(); if (!G.history.has(title)) { G.history.add(title); G.fame += 0.3; } }
function bookSuite() { if (!pay(180, 'a suite')) return; fadeOut(() => { const morning = G.time > 4 && G.time < 16; G.time = morning ? 20.5 : 9; if (!morning) G.day++; player.health = 100; player.stamina = 100; updateEnvMap(true); notify('Hotel Haya', `Rested in a balcony suite over 7th Ave. Woke at ${fmtTime(G.time)} — fully recharged.`, '#e8c27a'); fadeIn(); }); }
function bottleService() { if (!pay(300, 'VVIP bottle service')) return; G.fame += 5; confetti(player.pos.x, player.pos.y + 2.5, player.pos.z, 60); AUDIO.cheer(0.8); notify('The Sanctuary', 'Sparklers out! VVIP bottle service for DJ TILEO’s table. +5 fame', '#ffd166'); }
function treasureChest() { if (G.chestDay === G.day) { notify("Gaspar's Treasure", 'Ye already plundered it today, matey. ☠️', '#e8c27a'); return; } G.chestDay = G.day; const g = 25 + (Math.random() * 50 | 0); G.money += g; AUDIO.cash(); notify("Gaspar's Treasure", `Arrr! You found ${fmtMoney(g)} in doubloons.`, '#e8c27a'); speak('Gasparilla would be proud.'); }
function elevatorTo(L, y, u, w, name) { const [x, z] = L.P(u, w); AUDIO.click(0.08, 1200); fadeOut(() => { teleportPlayer(x, z, L.out, y); AUDIO.click(0.1, 1600); notifyQuick(`🛗 ${name}`); fadeIn(); }); }

/* =========================== orchestrator =========================== */
function buildYbor() {
  yborMaterials();
  buildHotelHaya(); buildShowbar(); buildHCC();
  buildRitz(); buildNYNY(); buildReservoir(); buildCentroEspanol(); buildSpookEasy();
  buildCentroYbor(); buildTangra(); buildPrana(); buildSouthernBelle();
  buildBadMonkey(); buildCoyoteUgly(); buildClubTileo();
  buildGaspars(); buildHerencia(); buildCastle(); buildMuseum();
  buildYborInfill(); buildYborStreet(); buildStreetcar(); buildChickens();
  for (const [x, y, z, r] of YB.fountains) { const g = new THREE.CircleGeometry(r, 26); g.rotateX(-Math.PI / 2); g.translate(x, y, z); batch('water2', g); }
  if (YB.pool) { const m = new THREE.Mesh(YB.pool, MAT.poolWater); scene.add(m); }
  for (const p of ATLAS.pages) p.tex.needsUpdate = true;
}
