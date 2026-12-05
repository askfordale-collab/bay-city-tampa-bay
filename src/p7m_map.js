
/* =====================================================================================
   14b. FULL-SCREEN MAP — teleport anywhere, set GPS, browse every researched place
   ===================================================================================== */
const UIX = {};   // extra full-screen UI states: { keys(P), esc() }
const BM = { open: false, zoom: 1, cx: 0, cz: 0, mode: 'tp', ptrs: new Map(), drag: null, hover: null, pinch: null, t: 0, W: 1, H: 1 };
const MAP_LABELS = [['YBOR CITY', 650, -265, 0.45], ['SEMINOLE HARD ROCK', 1008, -392, 0.35], ['DOWNTOWN TAMPA', 300, -150, 0.3], ['CHANNEL DISTRICT', 700, 150, 0.3], ['WESTSHORE', 66, -110, 0.3], ['DALE MABRY', 92, -262, 0.35], ['OLD TAMPA BAY', -260, -160, 0.2], ['CLEARWATER', -760, -300, 0.3], ['ST. PETERSBURG', -720, 250, 0.3], ['GULF OF MEXICO', -1000, 250, 0.2], ['HILLSBOROUGH BAY', 520, 425, 0.2], ['MCKAY BAY', 1010, -150, 0.25], ['BRANDON', 1330, -230, 0.3]];
function bmPlaces() {
  const out = [];
  for (const v of VENUES) out.push({ ...v, group: v.door && v.door.x > 915 && v.door.z < -231 && v.door.x < 1100 ? 'Seminole Hard Rock' : v.door && v.door.x < 140 && v.door.x > 40 && v.door.z < -199 && v.door.z > -301 ? 'Dale Mabry' : v.door && v.door.x > 1080 ? 'Brandon' : 'Ybor City' });
  for (const v of LANDMARKS) out.push({ ...v, group: 'Tampa Bay' });
  if (typeof LIFE_PLACES !== 'undefined') for (const v of LIFE_PLACES) out.push({ ...v, group: 'Brandon' });
  return out;
}
function openBigMap() {
  if (!G.started || G.paused || DJ.active || (G.ui && G.ui !== 'photo')) return;
  if (PHOTO.active) setGear(0, true);
  BM.open = true; G.ui = 'map'; unlockPointer(); $('bigMap').classList.remove('hidden');
  bmResize(); const P = player.car ? player.car.pos : player.pos; BM.cx = P.x; BM.cz = P.z; BM.zoom = Math.max(bmMinZoom(), Math.min(BM.W, BM.H) / 700);
  bmList(); drawBigMap(); AUDIO.tap();
}
function closeBigMap(silent) { if (!BM.open) return; BM.open = false; $('bigMap').classList.add('hidden'); $('bmTip').style.display = 'none'; if (G.ui === 'map') G.ui = null; if (!silent) lockPointer(); }
function bmResize() { const c = $('bmCanvas'), r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); BM.W = Math.max(50, r.width); BM.H = Math.max(50, r.height); c.width = BM.W * dpr; c.height = BM.H * dpr; BM.dpr = dpr; }
function bmMinZoom() { const WB = WORLD_BOUNDS; return Math.min(BM.W / (WB.x1 - WB.x0), BM.H / (WB.z1 - WB.z0)) * 0.98; }
const bmToScreen = (x, z) => [(x - BM.cx) * BM.zoom + BM.W / 2, (z - BM.cz) * BM.zoom + BM.H / 2];
const bmToWorld = (sx, sy) => [(sx - BM.W / 2) / BM.zoom + BM.cx, (sy - BM.H / 2) / BM.zoom + BM.cz];
function bmClampView() { const WB = WORLD_BOUNDS; BM.zoom = clamp(BM.zoom, bmMinZoom(), 9); const hw = BM.W / 2 / BM.zoom, hh = BM.H / 2 / BM.zoom;
  BM.cx = (WB.x1 - WB.x0) < hw * 2 ? (WB.x0 + WB.x1) / 2 : clamp(BM.cx, WB.x0 + hw, WB.x1 - hw); BM.cz = (WB.z1 - WB.z0) < hh * 2 ? (WB.z0 + WB.z1) / 2 : clamp(BM.cz, WB.z0 + hh, WB.z1 - hh); }
function drawBigMap() {
  if (!BM.open || !MAPC) return; bmClampView();
  const c = $('bmCanvas'), x = c.getContext('2d'), z = BM.zoom, WB = WORLD_BOUNDS; x.setTransform(BM.dpr, 0, 0, BM.dpr, 0, 0);
  x.fillStyle = '#0b2a3f'; x.fillRect(0, 0, BM.W, BM.H);
  x.save(); x.translate(BM.W / 2 - BM.cx * z, BM.H / 2 - BM.cz * z); x.scale(z, z); x.imageSmoothingEnabled = z < 2.5; x.drawImage(MAPC, WB.x0, WB.z0);
  // streetcar line + venue footprints
  x.strokeStyle = 'rgba(31,154,74,0.9)'; x.lineWidth = Math.max(1.2, 2.5 / z); x.setLineDash([6 / z, 4 / z]); x.beginPath(); x.moveTo(382, YS.track); x.lineTo(904, YS.track); x.stroke(); x.setLineDash([]);
  if (z > 0.7) for (const v of VENUES) if (v.rect && v.cat !== 'landmark') { x.fillStyle = v.color + '55'; x.fillRect(v.rect.x0, v.rect.z0, v.rect.x1 - v.rect.x0, v.rect.z1 - v.rect.z0); }
  if (G.route && G.route.length > 1) { x.strokeStyle = '#c86bff'; x.lineWidth = Math.max(2, 4 / z); x.beginPath(); G.route.forEach((p, i) => i ? x.lineTo(p.x, p.z) : x.moveTo(p.x, p.z)); x.stroke(); }
  x.restore();
  // district labels
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [t, wx, wz, mz] of MAP_LABELS) { if (z < mz * 0.5 || z > 3.2) continue; const [sx, sy] = bmToScreen(wx, wz); x.font = `800 ${clamp(11 + z * 6, 11, 20)}px "Segoe UI", Arial`; x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillText(t, sx, sy); }
  // places
  BM.list = [];
  for (const p of bmPlaces()) { if (!p.door) continue; const [sx, sy] = bmToScreen(p.door.x, p.door.z); if (sx < -20 || sy < -20 || sx > BM.W + 20 || sy > BM.H + 20) continue;
    const big = p.group !== 'Ybor City' || z > 1.1 || p.cat === 'club'; if (!big && z < 0.55) continue;
    BM.list.push({ p, sx, sy }); const hov = BM.hover && BM.hover.p === p;
    x.beginPath(); x.arc(sx, sy, hov ? 13 : 10, 0, TAU); x.fillStyle = 'rgba(10,10,20,0.85)'; x.fill(); x.lineWidth = 2; x.strokeStyle = p.color || '#fff'; x.stroke();
    x.font = '13px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; x.fillText(p.icon || '•', sx, sy + 1);
    if (z > 1.6 || hov || (p.group !== 'Ybor City' && z > 0.45)) { x.font = `700 ${hov ? 13 : 11}px "Segoe UI", Arial`; const w = x.measureText(p.name).width + 10; x.fillStyle = 'rgba(10,10,20,0.75)'; x.fillRect(sx - w / 2, sy + 13, w, 16); x.fillStyle = '#fff'; x.fillText(p.name, sx, sy + 21); } }
  // waypoint, tram, Sonata, player
  if (G.waypoint) { const [sx, sy] = bmToScreen(G.waypoint.x, G.waypoint.z); x.fillStyle = '#c86bff'; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - 8, sy - 16); x.lineTo(sx + 8, sy - 16); x.fill(); }
  if (YB.tram) { const [sx, sy] = bmToScreen(YB.tram.pos.x, YB.tram.pos.z); x.fillStyle = '#1f9a4a'; x.fillRect(sx - 7 * Math.max(0.6, z * 0.6), sy - 3, 14 * Math.max(0.6, z * 0.6), 6); }
  if (G.sonata && G.sonata.active && player.car !== G.sonata) { const [sx, sy] = bmToScreen(G.sonata.pos.x, G.sonata.pos.z); x.fillStyle = '#3d8bff'; x.beginPath(); x.arc(sx, sy, 6, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 9px Arial'; x.fillText('S', sx, sy + 0.5); }
  { const P = player.car ? player.car.pos : player.pos, yaw = player.car ? player.car.yaw : player.yaw, [sx, sy] = bmToScreen(P.x, P.z); x.save(); x.translate(sx, sy); x.rotate(-yaw + Math.PI); x.fillStyle = '#ffd166'; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -11); x.lineTo(8, 8); x.lineTo(0, 4); x.lineTo(-8, 8); x.closePath(); x.stroke(); x.fill(); x.restore(); }
  // scale bar
  const m = [50, 100, 250, 500, 1000].find(v => v * z > 70) || 1000; x.fillStyle = '#fff'; x.fillRect(16, BM.H - 22, m * z, 3); x.font = '11px Arial'; x.textAlign = 'left'; x.fillText(`${m} m`, 16, BM.H - 32);
}
function bmPick(sx, sy) { let best = null, bd = 16 * 16; for (const it of BM.list || []) { const d = (it.sx - sx) ** 2 + (it.sy - sy) ** 2; if (d < bd) { bd = d; best = it; } } return best; }
function bmTip(sx, sy) {
  const tip = $('bmTip'), h = bmPick(sx, sy); BM.hover = h; const [wx, wz] = bmToWorld(sx, sy);
  let html; if (h) html = `<b>${h.p.icon || ''} ${h.p.name}</b><br><span>${h.p.addr || ''}</span>${h.p.blurb ? `<br><i>${h.p.blurb}</i>` : ''}<br><em>${BM.mode === 'tp' ? 'Click to teleport' : 'Click to set GPS'}</em>`;
  else { const gi = groundInfo(wx, wz), [d1, d2] = districtAt(wx, wz); html = gi.water && !gi.bridge ? `<b>Open water</b><br><em>${BM.mode === 'tp' ? (player.car && player.car.isBoat ? 'Click to sail here' : 'Click → nearest shore') : 'Click to set GPS'}</em>` : `<b>${d1}</b><br><span>${roadAt(wx, wz) ? roadAt(wx, wz).name : d2}</span><br><em>${BM.mode === 'tp' ? 'Click to teleport here' : 'Click to set GPS'}</em>`; }
  tip.innerHTML = html; tip.style.display = 'block'; const r = $('bmCanvas').getBoundingClientRect(); tip.style.left = Math.min(r.left + sx + 16, innerWidth - 260) + 'px'; tip.style.top = Math.min(r.top + sy + 12, innerHeight - 110) + 'px';
}
function bmAct(sx, sy, gps) {
  const h = bmPick(sx, sy), [wx, wz] = bmToWorld(sx, sy);
  if (gps || BM.mode === 'gps') { if (h) setWaypoint(h.p.door.x, h.p.door.z, h.p.name); else setWaypoint(wx, wz, districtAt(wx, wz)[0]); notify('GPS', `Waypoint set${h ? ': ' + h.p.name : ''}`, '#c86bff'); AUDIO.tap(); drawBigMap(); return; }
  if (h) teleportTo(h.p.door.x, h.p.door.z, `${h.p.name}${h.p.addr ? ' · ' + h.p.addr : ''}`, h.p.door.yaw); else teleportTo(wx, wz, districtAt(wx, wz).join(' · '));
}
function bmList() {
  const q = ($('bmSearch').value || '').toLowerCase(), groups = {};
  for (const p of bmPlaces()) { if (q && !(p.name + ' ' + (p.addr || '') + ' ' + (p.blurb || '')).toLowerCase().includes(q)) continue; (groups[p.group] ||= []).push(p); }
  let html = ''; const order = ['Ybor City', 'Dale Mabry', 'Seminole Hard Rock', 'Brandon', 'Tampa Bay']; for (const g of [...order, ...Object.keys(groups).filter(k => !order.includes(k))]) { const L = groups[g]; if (!L) continue; if (g === 'Ybor City') L.sort((a, b) => (a.addr || '').localeCompare(b.addr || '', undefined, { numeric: true }));
    html += `<h4>${g}</h4>` + L.map(p => `<div class="bmItem" data-id="${p.id}" data-g="${g}"><span class="ic">${p.icon || '•'}</span><span class="tx"><b>${p.name}</b><small>${p.addr || ''}</small></span><button class="gps" title="Set GPS">📍</button></div>`).join(''); }
  $('bmList').innerHTML = html || '<p class="none">No matches.</p>';
}
function initBigMap() {
  const c = $('bmCanvas');
  $('bmClose').onclick = () => closeBigMap(); $('bmModeBtn').onclick = () => { BM.mode = BM.mode === 'tp' ? 'gps' : 'tp'; $('bmModeBtn').textContent = BM.mode === 'tp' ? 'Click: Teleport' : 'Click: Set GPS'; AUDIO.tap(); };
  $('bmYbor').onclick = () => { BM.cx = 650; BM.cz = -265; BM.zoom = Math.min(BM.W / 560, BM.H / 300); drawBigMap(); };
  $('bmBrandon').onclick = () => { BM.cx = 1300; BM.cz = -20; BM.zoom = Math.min(BM.W / 520, BM.H / 520); drawBigMap(); };
  $('bmAll').onclick = () => { BM.zoom = 0; drawBigMap(); };
  $('bmSearch').oninput = bmList;
  $('bmList').onclick = e => { const it = e.target.closest('.bmItem'); if (!it) return; const p = bmPlaces().find(q => q.id === it.dataset.id && q.group === it.dataset.g); if (!p) return;
    if (e.target.classList.contains('gps')) { setWaypoint(p.door.x, p.door.z, p.name); notify('GPS', `Waypoint set: ${p.name}`, '#c86bff'); AUDIO.tap(); drawBigMap(); } else teleportTo(p.door.x, p.door.z, `${p.name}${p.addr ? ' · ' + p.addr : ''}`, p.door.yaw); };
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('wheel', e => { e.preventDefault(); const r = c.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, [wx, wz] = bmToWorld(sx, sy); BM.zoom *= Math.exp(-e.deltaY * 0.0016); bmClampView(); BM.cx = wx - (sx - BM.W / 2) / BM.zoom; BM.cz = wz - (sy - BM.H / 2) / BM.zoom; drawBigMap(); bmTip(sx, sy); }, { passive: false });
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); const r = c.getBoundingClientRect(); BM.ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top, x0: e.clientX - r.left, y0: e.clientY - r.top, moved: false, btn: e.button, shift: e.shiftKey });
    if (BM.ptrs.size === 2) { const [a, b] = [...BM.ptrs.values()]; BM.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: BM.zoom }; } });
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, p = BM.ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') bmTip(sx, sy); return; }
    if (BM.ptrs.size === 2 && BM.pinch) { p.x = sx; p.y = sy; const [a, b] = [...BM.ptrs.values()]; BM.zoom = BM.pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(10, BM.pinch.d); for (const q of BM.ptrs.values()) q.moved = true; drawBigMap(); return; }
    const dx = sx - p.x, dy = sy - p.y; p.x = sx; p.y = sy; if (Math.hypot(sx - p.x0, sy - p.y0) > 6) p.moved = true; if (p.moved) { BM.cx -= dx / BM.zoom; BM.cz -= dy / BM.zoom; drawBigMap(); $('bmTip').style.display = 'none'; } });
  const up = e => { const p = BM.ptrs.get(e.pointerId); BM.ptrs.delete(e.pointerId); if (BM.ptrs.size < 2) BM.pinch = null; if (!p || p.moved || e.type === 'pointercancel') return;
    if (e.pointerType !== 'mouse') { bmTip(p.x, p.y); if (!BM.hoverTap || Math.hypot(BM.hoverTap.x - p.x, BM.hoverTap.y - p.y) > 24) { BM.hoverTap = { x: p.x, y: p.y }; return; } BM.hoverTap = null; }
    bmAct(p.x, p.y, p.btn === 2 || p.shift); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  addEventListener('resize', () => { if (BM.open) { bmResize(); drawBigMap(); } });
}
function updateBigMap(dt) { if (!BM.open) return; BM.t += dt; if (BM.t > 0.25) { BM.t = 0; drawBigMap(); } }
