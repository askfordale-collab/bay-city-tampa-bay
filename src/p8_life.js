
/* =====================================================================================
   16. LIFE-SIM LAYER (from the Tampa Bay Life-Sim GDD)
       Mood · Buzz · Hunger · Freshness · Cash · Time — 7-day schedule — Business vs Pleasure
       Waymo vs driving · parking meters, boots & tows · traffic stops + field sobriety
       bouncers, cover & dress code · flyer hustle · model scouting · wingman & after-party
   ===================================================================================== */
const LIFE = { mood: 62, buzz: 0, hunger: 30, fresh: 55, hydro: 80, heat: 0, mode: 'pleasure', cover: {}, peak: 0, cash0: 1250, night: null, nightKey: -1,
  parked: null, impound: false, impoundFee: 185, stop: null, stopCool: 40, erratic: 0, waymo: null, flyers: null, scout: null, wing: null, party: [], booth: -1,
  bookings: [], toEdit: [], followers: 1180, posted: new Set(), beachPaid: -1, t: 0, hudT: 0, voiceT: 0, circleT: 0, lastPos: null, events: new Set(), wins: 0 };
const lifeDow = () => (G.day + 4) % 7;                                     // 0 Sun … 6 Sat (G.day 1 = Friday)
const nightKey = () => G.time < 6 ? G.day - 1 : G.day;                    // after-midnight still belongs to "tonight"
const nightDow = () => (nightKey() + 4) % 7;
const nightT = () => G.time < 6 ? G.time + 24 : G.time;
const EVENTS = {
  1: { name: 'Hospitality Night', what: 'Bar trivia + industry drink specials', where: 'alehouse', start: 19, end: 24, icon: '🍺' },
  2: { name: 'Bingo Night', what: 'Speed-daubing bingo at the neighborhood lounge', where: 'lucky', start: 19, end: 23.5, icon: '🍀' },
  3: { name: 'Ladies Night & Bowling', what: 'Bowling + half-price drinks — prime time to scout models', where: 'baylanes', start: 20, end: 25, icon: '🎳' },
  4: { name: 'Darts & Billiards', what: '301 or Cricket darts, 8-ball and shuffleboard side bets with the regulars', where: 'reservoir', start: 20, end: 26, icon: '🎯' },
  5: { name: 'Club Night in Ybor', what: 'Dance floors, VIP booths — hardest parking of the week', where: 'tileo', start: 22, end: 27, icon: '🪩' },
  6: { name: 'Beach Day & Party', what: 'Sun, volleyball, beach bars, daytime DJ sets', where: 'beachstage', start: 11, end: 19, icon: '🏖️' },
  0: { name: 'Sunday Funday Pool Party', what: 'Cornhole + 2v2 pool volleyball at The Hollander — hydrate!', where: 'hollander', start: 12, end: 19, icon: '🏝️' },
};
function lifeEventNow() { const e = EVENTS[nightDow()], t = nightT(); return e && t >= e.start - 0.5 && t < e.end ? e : null; }
function placeById(id) { return VENUES.find(v => v.id === id) || LANDMARKS.find(v => v.id === id); }
function lifePlaceAt(x, z) { return null; }
const BUZZ_LIMIT = 25;   // the Sweet Spot starts here — and so does 'over the limit to drive'
const BUZZ_BAND = b => b < 25 ? ['SOBER', '#7fd1ff'] : b < 65 ? ['SWEET SPOT', '#3dff7a'] : b < 85 ? ['SLOPPY', '#ffb347'] : ['WASTED', '#ff4d4d'];
const OUTFIT_KIND = () => ({ street: 'casual', vip: 'club', beach: 'resort' })[OUTFITS[player.outfit || 0].id] || 'casual';
/** Charisma: freshness, mood, buzz band, outfit match, reputation. */
function charisma(ctx = 'club') {
  const b = LIFE.buzz, k = OUTFIT_KIND();
  return clamp(30 + LIFE.fresh * 0.25 + LIFE.mood * 0.2 + (b >= 25 && b < 65 ? 14 : b >= 65 ? -14 : -4) + (k === (ctx === 'beach' ? 'resort' : ctx === 'bar' ? 'casual' : 'club') ? 12 : 0) + Math.min(15, G.fame * 0.15), 0, 100);
}
/** Aim steadiness multiplier for bar games (sober is best; streetwear helps; sloppy shakes). */
function aimWobble() { const b = LIFE.buzz; return (0.35 + (b < 25 ? 0 : b < 65 ? 0.25 : b < 85 ? 0.9 : 1.6)) * (OUTFIT_KIND() === 'casual' ? 0.8 : 1); }

/* ---------- consumables (extends the shop) ---------- */
const ITEM_FX = { drink: { buzz: 12, mood: 4, booze: 1 }, beer: { buzz: 8, mood: 3, booze: 1 }, shot: { buzz: 16, mood: 5, booze: 1 }, margarita: { buzz: 14, mood: 5, booze: 1 }, mojito: { buzz: 11, mood: 4, booze: 1 }, rumpunch: { buzz: 14, mood: 5, booze: 1 },
  wings: { food: 45, buzz: 3 }, slice: { food: 35 }, cuban: { food: 50 }, taco: { food: 40 }, gelato: { food: 15, mood: 4, hydro: 6 }, soda: { hydro: 20 }, water: { hydro: 40, buzz: -6 }, kava: { mood: 6, hydro: 12 }, cafecito: { food: 15, buzz: -4, mood: 3 },
  cigar: { mood: 6, fresh: -8 }, bread: { food: 22 }, homemeal: { food: 65, mood: 3 } };
function itemPrice(id) { const base = SHOP[id][1], fx = ITEM_FX[id] || {}, e = lifeEventNow(), here = G.interiorDef && G.interiorDef.id;
  if (fx.booze && e && nightT() < 23 && ((e.where === 'alehouse' && here === 'alehouse') || (e.where === 'baylanes' && here === 'baylanes'))) return Math.ceil(base / 2);
  return base; }
function lifeConsume(id) {
  const fx = ITEM_FX[id]; if (!fx) return;
  if (fx.buzz > 0) { const k = 0.6 + LIFE.hunger / 100 * 0.9; LIFE.buzz = clamp(LIFE.buzz + fx.buzz * k, 0, 100); LIFE.peak = Math.max(LIFE.peak, LIFE.buzz); } else if (fx.buzz) LIFE.buzz = Math.max(0, LIFE.buzz + fx.buzz);
  if (fx.food) LIFE.hunger = Math.max(0, LIFE.hunger - fx.food); if (fx.mood) lifeMood(fx.mood); if (fx.hydro) LIFE.hydro = Math.min(100, LIFE.hydro + fx.hydro); if (fx.fresh) LIFE.fresh = clamp(LIFE.fresh + fx.fresh, 0, 100);
  if (fx.booze && LIFE.hunger > 70) notifyQuick('Drinking on an empty stomach — the buzz hits hard 🍔');
  if (fx.booze && LIFE.buzz >= 25 && LIFE.buzz - fx.buzz < 25) notify('Sweet Spot 🍸', 'Confidence up: +Charisma, better dance rhythm, bolder lines. Don’t drive.', '#3dff7a');
  if (LIFE.buzz >= 65 && LIFE.buzz - (fx.buzz || 0) < 65) notify('Sloppy 🥴', 'Blurry vision and shaky aim. Eat, hydrate — and call a Waymo.', '#ffb347');
}
function lifeMood(d) { LIFE.mood = clamp(LIFE.mood + d * (d > 0 && lifeEventNow() && LIFE.mode === 'pleasure' ? 1.25 : 1), 0, 100); }

/* ---------- home routines ---------- */
function lifeAct(a) {
  if (a === 'pregame') { LIFE.buzz = clamp(LIFE.buzz + 26 * (0.6 + LIFE.hunger / 100 * 0.9), 0, 100); LIFE.peak = Math.max(LIFE.peak, LIFE.buzz); lifeMood(8); AUDIO.cheer(0.2); LIFE.night && LIFE.night.events.add('Pre-game');
    if (LIFE.buzz >= BUZZ_LIMIT) { notify('Pre-Game 🥃', 'Saved money on bar tabs — and you’re now OVER the limit to drive. Waymo tonight (Tab → Waymo).', '#ffb347'); speak('Shots, shots… okay. I’m Waymo-ing tonight.'); } else { notify('Pre-Game 🥃', 'Warming up. One more round and you’re Waymo-only for the night.', '#ffd166'); speak('Light pre-game. Pace yourself, Jay.'); } }
  else if (a === 'water') { LIFE.hydro = Math.min(100, LIFE.hydro + 40); LIFE.buzz = Math.max(0, LIFE.buzz - 6); notifyQuick('💧 Hydrated'); }
  else if (a === 'shower') fadeOut(() => { G.time += 0.25; LIFE.fresh = Math.min(100, LIFE.fresh + 45); LIFE.heat = 0; lifeMood(3); notify('Shower 🚿', 'Fresh. +Freshness (better first impressions).', '#4fd8e8'); fadeIn(); });
  else if (a === 'groom') fadeOut(() => { G.time += 0.25; LIFE.fresh = Math.min(100, LIFE.fresh + 35); LIFE.groomDay = nightKey(); notify('Grooming ✨', 'Teeth brushed, cologne on, line-up crisp. Freshness Buff active.', '#ffd166'); fadeIn(); });
  else if (a === 'sleep') lifeSleep(false);
  else if (a === 'workstation') lifeWorkstation();
  else if (a === 'impound') { if (!LIFE.impound) { notify('Impound', 'Nothing of yours here.', '#aaa'); return; } if (!pay(LIFE.impoundFee, 'the impound release')) return; LIFE.impound = false; const I = HOME.impound, c = LIFE.towed || G.sonata; LIFE.towed = null; Object.assign(c, { active: true, booted: false }); c.pos.set(I.x, groundY(I.x, I.z), I.z); c.yaw = 0; c.vel.set(0, 0); c.speed = 0; c.mode = 'parked'; c.root.position.copy(c.pos); c.root.rotation.y = 0; c.root.visible = true; G.lastCar = c; notify('Impound', `Paid. Your ${c.name} is in the lot — don’t let it happen again.`, '#ffd166'); }
  else if (a === 'paybeach') { if (LIFE.beachPaid === G.day) { notifyQuick('Already paid for today ✓'); return; } if (!pay(lifeBeachRate(), 'beach parking')) return; LIFE.beachPaid = G.day; notify('Pier 60 Parking', 'Paid for the day. Your car is safe in the lot.', '#4da3ff'); }
}
const lifeBeachRate = () => lifeDow() === 6 ? 40 : lifeDow() === 0 ? 30 : 15;
/** Sit/stand hook: dancing, sunbathing, VIP booth moments. */
function onSitDown(s) { if (s.kind === 'dance' && s.home) { AUDIO.setStation('tileo', 0); notify('Home Pre-Game 🔊', 'DJ TILEO mix on the home speakers — dance to build Mood.', '#ffd166'); } }
function lifeSit(dt, s) {
  if (!s) return; const h = dt * CFG.timeScale / 3600;
  if (s.kind === 'dance') { player.danceT = (player.danceT || 0) + dt; lifeMood(h * (s.home ? 10 : 7)); LIFE.buzz = Math.max(0, LIFE.buzz - h * 4); LIFE.fresh = Math.max(0, LIFE.fresh - h * 4);
    if (player.danceT > 3) { player.danceT = 0; if (s.y > 0.5) { G.fame += 0.6; AUDIO.cheer(0.45); for (const n of NPCS) if (n.pos.distanceTo(player.pos) < 12 && n.state !== 'sit' && n.state !== 'knocked') { n.state = 'cheerShort'; n.stateT = 0; } } } }
  if (s.kind === 'lounger' && LIGHTS.dayF > 0.5) { lifeMood(h * 6); LIFE.heat = Math.min(100, LIFE.heat + h * 10); }
  if (s.kind === 'couch' && LIFE.booth === nightKey() && s.yb && player.danceT !== -1) { LIFE.vipT = (LIFE.vipT || 0) + dt; if (LIFE.vipT > 25) { LIFE.vipT = 0; vipMoment(); } }
}

/* ---------- per-frame life update ---------- */
function updateLife(dt) {
  if (G.cinematic) return;
  const h = dt * CFG.timeScale / 3600, P = player.car ? player.car.pos : player.pos;
  if (LIFE.nightKey !== nightKey()) { if (LIFE.nightKey < 0 || !LIFE.night || G.time < 6) LIFE.nightKey = nightKey(); else if (!G.ui && player.mode === 'foot' && !LIFE.stop) { lifeNightRoll('Stayed out till sunrise 🌅'); LIFE.nightKey = nightKey(); } }
  if (!LIFE.night) LIFE.night = { mood: [], cash0: G.money, events: new Set(), wins: 0, fame0: G.fame, day: nightKey() };
  // meters
  const dancing = player.mode === 'sit' && player.seat && player.seat.kind === 'dance';
  LIFE.hunger = Math.min(100, LIFE.hunger + h * 4.5); LIFE.buzz = Math.max(0, LIFE.buzz - h * 7 * (dancing ? 1.6 : 1) * (LIFE.hunger < 40 ? 1.3 : 1));
  LIFE.fresh = Math.max(0, LIFE.fresh - h * (dancing ? 6 : 2.5)); LIFE.hydro = Math.max(0, LIFE.hydro - h * (sunExposed() ? 10 : 3));
  LIFE.mood = clamp(LIFE.mood + (50 - LIFE.mood) * 0.03 * h - (LIFE.hunger > 80 ? 5 * h : 0) - (G.money < 20 ? 4 * h : 0) - (LIFE.heat > 80 ? 8 * h : 0), 0, 100);
  if (sunExposed()) LIFE.heat = Math.min(100, LIFE.heat + h * (3 + LIFE.buzz / 25) * (LIFE.hydro < 30 ? 2 : 1) * (OUTFIT_KIND() === 'resort' ? 0.7 : 1)); else LIFE.heat = Math.max(0, LIFE.heat - h * 12);
  if (LIFE.heat >= 100 && !LIFE.crashing) { LIFE.crashing = true; notify('Overheated 🥵', 'Too much sun, not enough water. You crashed early.', '#ff5a5a'); lifeSleep(true, 'Crashed early from the heat'); }
  if (LIFE.buzz >= 98 && !LIFE.blackout) { LIFE.blackout = true; lifeBlackout(); }
  LIFE.peak = Math.max(LIFE.peak, LIFE.buzz); if ((LIFE.t += dt) > 30) { LIFE.t = 0; LIFE.night.mood.push(LIFE.mood); }
  const e = lifeEventNow(); if (e) { const pl = placeById(e.where); if (pl && pl.door && Math.hypot(P.x - pl.door.x, P.z - pl.door.z) < 45 && !LIFE.night.events.has(e.name)) { LIFE.night.events.add(e.name); lifeMood(6); notify(`${e.icon} ${e.name}`, `You made it! ${e.what}.`, '#ffd166'); } }
  // wasted stumble on foot
  if (player.mode === 'foot' && LIFE.buzz >= 85 && Math.random() < dt * 0.5) { player.vel.x += (Math.random() - 0.5) * 4; player.vel.z += (Math.random() - 0.5) * 4; }
  lifeBouncers(dt); lifeParking(dt); lifeDriving(dt); updateWaymo(dt); lifeMissions(dt); lifeVoices(dt); if (MG.active) MG.tick(dt);
  if ((LIFE.hudT -= dt) <= 0) { LIFE.hudT = 0.25; updateLifeHUD(); }
}
function sunExposed() { const P = player.pos; return LIGHTS.dayF > 0.55 && !G.interior && player.mode !== 'car' && (P.x < -740 || (P.x < -760 && P.z > 10 && P.z < 140)); }
function lifeInputNoise() { const b = LIFE.buzz; if (b < BUZZ_LIMIT || !(player.mode === 'car' && player.car && !player.car.autopilot)) return; INPUT.move.x = clamp(INPUT.move.x + Math.sin(G.elapsed * 1.7) * Math.sin(G.elapsed * 0.63) * (b - 25) / 110, -1, 1); }
function lifePostCamera(dt) {
  const b = LIFE.buzz, k = b < 50 ? 0 : (b - 50) / 50; if (k > 0 && !DJ.active) { camera.rotation.z += Math.sin(G.elapsed * 0.8) * 0.06 * k; camera.rotation.y += Math.sin(G.elapsed * 0.43) * 0.03 * k; camera.rotation.x += Math.sin(G.elapsed * 0.61) * 0.02 * k; }
  const blur = b < 65 ? 0 : (b - 65) / 35 * 1.8 + (MG.active && MG.blur ? MG.blur : 0); if (Math.abs((LIFE.blurNow || 0) - blur) > 0.05) { LIFE.blurNow = blur; renderer.domElement.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px) saturate(${1 + k * 0.3})` : ''; }
}
function lifeBlackout() {
  fadeOut(() => { const lost = Math.round(G.money * rr(0.2, 0.4)); G.money -= lost; LIFE.mood = Math.max(0, LIFE.mood - 30); LIFE.night.events.add('Blackout'); bigMessage('BLACKED OUT', `Woke up at home with ${fmtMoney(lost)} missing…`, '#ff5a5a');
    lifeNightRoll('Blacked out 😵'); lifeWake(); fadeIn(); setTimeout(() => { LIFE.blackout = false; }, 4000); });
}
/* ---------- bouncers, cover, dress code, lines, VIP ---------- */
const COVER_CLUBS = { showbar: 15, ritz: 20, tangra: 15, prana: 20, prana1: 20, castle: 10, badmonkey: 10, tileo: 0, monsvenus: 10, odyssey: 10, scores: 20 };
function lifeBouncers(dt) {
  const c = G.interiorDef; if (!c || player.mode !== 'foot' || LIFE.gateBusy) return;
  const night = nightT() >= 21 && nightT() < 27, id = c.id; if (!night || !(id in COVER_CLUBS)) return;
  if (MISSION.active && MISSION.active.id === 'vip') return;
  const v = VENUES.find(q => q.id === (id === 'prana1' ? 'prana' : id)); if (!v) return;
  if (LIFE.buzz >= 85) { lifeEject(v, 'Bouncer', 'Nah, you’re done for tonight. Go home, TILEO.'); return; }
  if (LIFE.cover[v.id] === nightKey()) return;
  if (v.id === 'tileo') { LIFE.cover.tileo = nightKey(); notifyQuick('👑 Owner’s pass — welcome home, DJ TILEO'); return; }
  LIFE.gateBusy = true; teleportPlayer(v.door.x, v.door.z, v.door.yaw); CAM.snap = true;
  const fri = nightDow() === 5 || nightDow() === 6, fee = COVER_CLUBS[v.id] + (fri ? 5 : 0), vip = G.fame >= 40 || LIFE.booth === nightKey(), late = fri && nightT() > 23.5 && !vip;
  if (OUTFIT_KIND() === 'resort') { dialog({ who: 'Bouncer · ' + v.name, arche: 'bouncer', text: 'Slides and swim trunks? Dress code, my guy. Not tonight.', choices: ['“My bad — I’ll go change.”', `Slip him $40 (${Math.round(30 + charisma() / 3)}% chance)`] }).then(i => {
      if (i === 1 && pay(40, 'the bribe')) { if (Math.random() * 100 < 30 + charisma() / 3) { LIFE.cover[v.id] = nightKey(); dialogLine('Bouncer', 'bouncer', '…Go ahead. Quick.'); } else { lifeMood(-6); dialogLine('Bouncer', 'bouncer', 'Keep your money. Dress code is dress code.'); } } else lifeMood(-3); LIFE.gateBusy = false; }); return; }
  dialog({ who: 'Bouncer · ' + v.name, arche: 'bouncer', text: vip ? `DJ TILEO! VIP list — come on through.` : `ID and ${fmtMoney(fee)} cover.${late ? ' Line’s about 20 minutes, too.' : ''}`, choices: vip ? ['Walk in like you own it'] : [`Pay ${fmtMoney(fee)} cover${late ? ' & wait in line' : ''}`, 'Walk away'] }).then(i => {
    LIFE.gateBusy = false;
    if (vip) { LIFE.cover[v.id] = nightKey(); lifeMood(5); return; }
    if (i !== 0 || !pay(fee, 'the cover')) return; LIFE.cover[v.id] = nightKey();
    if (late) fadeOut(() => { G.time += rr(0.25, 0.45); lifeMood(-6); notify('The Line 😩', 'Twenty-five minutes on the sidewalk. Mood −6.', '#ffb347'); fadeIn(); }); });
}
function lifeEject(v, who, line) { LIFE.gateBusy = true; fadeOut(() => { teleportPlayer(v.door.x, v.door.z, v.door.yaw); lifeMood(-10); dialogLine(who, 'bouncer', line); fadeIn(); LIFE.gateBusy = false; }); }
function vipMoment() {
  const opts = [['Your table wants another bottle', 'Order a bottle ($60)', 60, 6, 1], ['A promoter wants a pic with you', 'Smile for the photo', 0, 4, 1], ['Someone asks for a shout-out', 'Hype them up on the mic', 0, 5, 1], ['Friends of friends crowd the booth', 'Make room — the more the merrier', 0, 3, 0]];
  const [t, c, cost, m, f] = pick(opts); dialog({ who: 'VIP Booth', arche: 'clubgoer', text: t, choices: [c, 'Not right now'], timer: 6 }).then(i => { if (i === 0 && (!cost || pay(cost, 'the bottle'))) { lifeMood(m); G.fame += f; if (cost) lifeConsume('drink'); AUDIO.cheer(0.4); } });
}
/* ---------- parking: occupancy, the parallel-park check, meters, boots & tows ---------- */
function spotOccupancy(s) { const d = nightDow(), t = nightT();
  if (s.zone === 'ybor') return (d === 5 || d === 6) && t > 19 ? 0.88 : t > 18 && t < 27 ? 0.55 : 0.3;
  if (s.zone === 'beach') return d === 6 && t > 10 && t < 19 ? 0.93 : d === 0 && t > 11 && t < 19 ? 0.75 : 0.3;
  if (s.zone === 'hcc') return t > 7 && t < 21 && d > 0 && d < 6 ? 0.8 : 0.15;
  if (s.zone === 'stadium') return t > 17.5 && t < 24.2 ? 0.85 : 0.06;   // event lot: packed on show nights
  return 0.35; }
function setSpot(s, occ) { if (s.occ === occ) return; s.occ = occ; s.col.mask = occ ? 3 : 0; const d = new THREE.Object3D(); d.position.set(s.x, 0, s.z); d.rotation.y = s.yaw; d.scale.setScalar(occ ? 1 : 0.0001); d.updateMatrix(); PARK.inst.setMatrixAt(s.i, d.matrix); PARK.wheels.setMatrixAt(s.i, d.matrix); PARK.dirty = true; }
function lifeParking(dt) {
  if (!PARK.inst) return; const P = player.car ? player.car.pos : player.pos;
  // re-roll occupancy every game half-hour for spots out of view
  const slot = Math.floor(G.time * 2) + G.day * 48; if (slot !== PARK.slot) { const first = PARK.slot === undefined; PARK.slot = slot; for (const s of PARK.spots) { if (s.by) continue; if (!first && Math.hypot(s.x - P.x, s.z - P.z) < 70) continue; setSpot(s, Math.random() < spotOccupancy(s)); } }
  if (PARK.dirty) { PARK.inst.instanceMatrix.needsUpdate = true; PARK.wheels.instanceMatrix.needsUpdate = true; PARK.dirty = false; }
  // glowing free spots near the player's car (Ybor / beach)
  const v = player.mode === 'car' ? player.car : null; let gi = 0;
  if (v && !v.isBoat && !v.autopilot) { for (const s of PARK.spots) { if (gi >= PARK.glow.length) break; if (s.occ || s.zone === 'brandon') continue; const d = Math.hypot(s.x - v.pos.x, s.z - v.pos.z); if (d > 30) continue; const g = PARK.glow[gi++]; g.position.set(s.x, 0.09, s.z); g.rotation.set(-Math.PI / 2, 0, -s.yaw); g.material.color.set(s.type === 'permit' ? 0xff4d4d : 0x3dff7a); g.visible = true; } }
  for (; gi < PARK.glow.length; gi++) PARK.glow[gi].visible = false;
  // circling for a spot drains Mood (Ybor Fri / beach Sat)
  if (v && (lifeZone(v.pos) === 'ybor' && (nightDow() === 5 || nightDow() === 6) || lifeZone(v.pos) === 'beach' && nightDow() === 6) && Math.abs(v.speed) < 9) { LIFE.circleT += dt; if (LIFE.circleT > 20) { LIFE.circleT = 0; lifeMood(-2); notifyQuick('Still circling for parking… 😤 Mood −2'); } } else LIFE.circleT = Math.max(0, LIFE.circleT - dt);
  // parallel-park detection: car still, inside a free spot, aligned
  if (v && v.owner === 'jay' && !LIFE.parked && Math.abs(v.speed) < 0.4) { for (const s of PARK.spots) { if (s.occ && s.by !== v) continue; const dx = v.pos.x - s.x, dz = v.pos.z - s.z; if (dx * dx + dz * dz > 9) continue;
      const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), lon = dx * fx + dz * fz, lat = dx * fz - dz * fx, ang = Math.abs(angDiff(v.yaw, s.yaw)), a2 = Math.min(ang, Math.PI - ang);
      if (Math.abs(lat) < 0.75 && Math.abs(lon) < 1.6 && a2 < 0.25) { LIFE.parkHold = (LIFE.parkHold || 0) + dt; if (LIFE.parkHold > 0.8) parkIn(v, s, lat, lon, a2); } break; } } else LIFE.parkHold = 0;
  // a car left on the street where you can't park → tow clock
  const lc = G.lastCar; if (!v && lc && lc.owner === 'jay' && !lc.isBoat && lc.active && !LIFE.parked && !LIFE.impound) { const z = lifeZone(lc.pos), onRoad = !!roadAt(lc.pos.x, lc.pos.z); if ((z === 'ybor' || z === 'beach') && onRoad && Math.abs(lc.speed) < 0.3) { LIFE.illegalT = (LIFE.illegalT || 0) + dt * CFG.timeScale / 60; if (LIFE.illegalT > 1 && !LIFE.illegalWarned) { LIFE.illegalWarned = true; notify('No Parking ⚠️', `You left the ${lc.name} in a tow-away lane. Park in a marked space (glowing green) or a lot.`, '#ffb347'); } if (LIFE.illegalT > 45) lifeTow('Towed from a tow-away lane', lc); } else LIFE.illegalT = 0; } else { LIFE.illegalT = 0; LIFE.illegalWarned = false; }
  // enforcement on a parked car
  const pk = LIFE.parked; if (pk) { if (pk.car.pos.distanceTo(_v1.set(pk.spot.x, pk.car.pos.y, pk.spot.z)) > 2.5) { pk.spot.by = null; setSpot(pk.spot, false); LIFE.parked = null; return; }
    const now = G.day * 24 + G.time, s = pk.spot;
    if (s.type === 'meter' && now > s.paidUntil + 0.15 && !pk.car.booted && player.car !== pk.car) { pk.car.booted = true; pk.bootAt = now; notify('Booted 🟡', 'Your meter expired — the Sonata got a boot. Pay $85 in the Park Tampa app.', '#ff5a5a'); }
    if (pk.car.booted && now > (pk.bootAt || now) + 1.2) lifeTow('Towed after the boot sat unpaid');
    if (s.type === 'permit' && now > pk.t + 0.3 && player.car !== pk.car) lifeTow('Towed from the HCC employee lot (permit only)'); }
}
function lifeZone(p) { return p.x > 395 && p.x < 910 && p.z < -95 && p.z > -350 ? (p.x < 495 && p.z < -288 ? 'hcc' : 'ybor') : p.x < -740 && p.z < 0 ? 'beach' : p.x > 1100 ? 'brandon' : 'other'; }
function parkIn(v, s, lat, lon, ang) {
  LIFE.parkHold = 0; const prec = Math.round(clamp(100 - Math.abs(lat) * 45 - Math.abs(lon) * 18 - ang * 120 - (LIFE.parkBumps || 0) * 15, 5, 100));
  LIFE.parked = { car: v, spot: s, t: G.day * 24 + G.time }; s.by = v; s.occ = true; LIFE.parkBumps = 0;
  if (s.type === 'meter') { s.paidUntil = G.day * 24 + G.time + 0.1; notify('Parked ✓ ' + prec + '%', `${prec > 85 ? 'Textbook parallel park.' : prec > 60 ? 'Decent. Little crooked.' : 'Ehh… it counts.'} Pay the meter in the Park Tampa app (📱 Tab) — $2/hr.`, '#3dff7a'); lifeMood(prec > 85 ? 4 : 1); }
  else if (s.type === 'permit') notify('Parked… in a PERMIT lot', 'HCC employees only. Tow trucks love this lot.', '#ff5a5a');
  else if (s.type === 'lot' && s.zone === 'beach') notify('Parked ✓', `Beach lot — pay the ${fmtMoney(lifeBeachRate())} flat fee at the kiosk.`, '#4da3ff');
  else notifyQuick('Parked ✓ (free)');
}
function lifeTow(reason, car) { car = car || (LIFE.parked ? LIFE.parked.car : G.lastCar && G.lastCar.owner === 'jay' && !G.lastCar.isBoat ? G.lastCar : G.sonata); if (!car || LIFE.impound) return; if (LIFE.parked) { LIFE.parked.spot.by = null; setSpot(LIFE.parked.spot, false); LIFE.parked = null; } car.booted = false; car.active = false; car.root.visible = false; LIFE.impound = true; LIFE.towed = car; LIFE.impoundFee = 185; LIFE.illegalT = 0; notify('TOWED 🚚', `${reason}. Your ${car.name} is at Bay City Impound (Channel District) — ${fmtMoney(185)} to release.`, '#ff5a5a'); lifeMood(-12); setWaypoint(HOME.impound.office.x, HOME.impound.office.z, 'Bay City Impound'); }
function payMeter(hours) { const pk = LIFE.parked; if (!pk || pk.spot.type !== 'meter') return; const cost = hours * pk.spot.rate; if (!pay(cost, 'the meter')) return; const now = G.day * 24 + G.time; pk.spot.paidUntil = Math.max(pk.spot.paidUntil, now) + hours; notify('Park Tampa', `Meter paid until ${fmtTime(pk.spot.paidUntil % 24)}.`, '#3dff7a'); }
function payBoot() { const c = LIFE.parked ? LIFE.parked.car : G.sonata; if (!c.booted) return; if (!pay(85, 'the boot removal')) return; c.booted = false; if (LIFE.parked) LIFE.parked.spot.paidUntil = G.day * 24 + G.time + 1; notify('Park Tampa', 'Boot removed (and an hour added). Drive safe.', '#3dff7a'); }

/* ---------- driving: erratic score → traffic stop → sobriety tests ---------- */
function lifeDriving(dt) {
  LIFE.stopCool -= dt; const v = player.mode === 'car' ? player.car : null;
  if (LIFE.stop) { updateTrafficStop(dt); return; }
  if (!v || v.isBoat || v.police || v.autopilot || WANTED.level > 0) { LIFE.erratic = Math.max(0, LIFE.erratic - dt * 2); return; }
  const sp = Math.abs(v.speed), limit = roadAt(v.pos.x, v.pos.z) && Math.abs(v.pos.z) < 12 && (v.pos.x < 140 || v.pos.x > 900) ? 31 : 20;
  if (sp > limit + 3) LIFE.erratic += dt * (sp - limit) * 0.25; if (Math.abs(v.angVel || 0) > 1.1 && sp > 10) LIFE.erratic += dt * 4; if (sp > 8 && !roadAt(v.pos.x, v.pos.z) && v.pos.x > 170) LIFE.erratic += dt * 3;
  if (LIFE.buzz >= BUZZ_LIMIT) LIFE.erratic += dt * (LIFE.buzz - 20) / 60 * (sp > 4 ? 1 : 0);
  LIFE.erratic = Math.max(0, LIFE.erratic - dt * 0.6);
  if (LIFE.erratic > 10 && LIFE.stopCool <= 0) { const cop = VEHICLES.find(c => c.police && c.active && c.mode === 'traffic' && c.pos.distanceTo(v.pos) < 90) || null; if (cop || (LIFE.buzz >= BUZZ_LIMIT && Math.random() < dt * 0.06)) beginTrafficStop(v, cop); }
}
function beginTrafficStop(v, cop) {
  LIFE.stopCool = 90; LIFE.erratic = 0;
  if (!cop) { cop = typeof freePoliceCar === 'function' ? freePoliceCar() : null; if (!cop) return; const b = -12; cop.pos.set(v.pos.x + Math.sin(v.yaw) * b, v.pos.y, v.pos.z + Math.cos(v.yaw) * b); cop.yaw = v.yaw; cop.active = true; cop.root.visible = true; }
  cop.mode = 'stopper'; cop.siren = true; cop.speed = Math.abs(v.speed); LIFE.stop = { cop, t: 14, phase: 'pull', car: v };
  AUDIO.alert && AUDIO.alert(); notify('🚨 Traffic Stop', 'Lights behind you. Pull over and stop within 14 seconds — or it becomes a chase.', '#2a5bff');
}
function updateTrafficStop(dt) {
  const S = LIFE.stop, v = S.car, cop = S.cop;
  if (S.phase === 'pull') {
    S.t -= dt; const bx = v.pos.x - Math.sin(v.yaw) * 10, bz = v.pos.z - Math.cos(v.yaw) * 10, dx = bx - cop.pos.x, dz = bz - cop.pos.z, d = Math.hypot(dx, dz);
    cop.yaw = dampAngle(cop.yaw, Math.atan2(dx, dz), 3, dt); cop.speed = clamp(d * 1.2, 0, 34); cop.pos.x += Math.sin(cop.yaw) * cop.speed * dt; cop.pos.z += Math.cos(cop.yaw) * cop.speed * dt; cop.pos.y = groundY(cop.pos.x, cop.pos.z); cop.root.position.copy(cop.pos); cop.root.rotation.y = cop.yaw;
    $('lifeObj').innerHTML = `🚨 <b>Pull over!</b> Stop the car · ${Math.ceil(S.t)}s`;
    if (player.mode !== 'car' || Math.abs(v.speed) < 0.6) { S.phase = 'talk'; $('lifeObj').innerHTML = ''; v.speed = 0; v.vel.set(0, 0); runStopDialog(); }
    else if (S.t <= 0) { LIFE.stop = null; $('lifeObj').innerHTML = ''; cop.mode = 'pursuit'; cop.siren = true; cop.vel.set(Math.sin(cop.yaw) * cop.speed, Math.cos(cop.yaw) * cop.speed); if (!POLICE.chasers.includes(cop)) POLICE.chasers.push(cop); addWanted(2, 'Evading a traffic stop'); }
  } else if (player.car === v) { v.vel.set(0, 0); v.speed = 0; }
}
async function runStopDialog() {
  const S = LIFE.stop, over = LIFE.buzz >= BUZZ_LIMIT; let calm = 0;
  let i = await dialog({ who: 'Officer Ramirez · Tampa PD', arche: 'police', text: 'Evening. License and registration. Do you know why I stopped you?', choices: ['“Sorry, officer — I’ll slow down.”', '“Nah. Why?”', '“Do you know who I am? DJ TILEO!”'], timer: 7 });
  calm += [2, -1, -2][i] ?? -1;
  i = await dialog({ who: 'Officer Ramirez · Tampa PD', arche: 'police', text: 'Have you had anything to drink tonight?', choices: ['“Honestly? A couple. I can Waymo.”', '“Just one, earlier.”', '“Nothing at all, sir.”'], timer: 7 });
  const lie = over && i === 2; calm += [1, 0, lie ? -2 : 1][i] ?? -1;
  let fail = false;
  if (over || calm < 0 || lie) { await dialog({ who: 'Officer Ramirez · Tampa PD', arche: 'police', text: 'Step out of the vehicle. We’re doing a couple of field sobriety tests.', choices: ['Step out slowly'], timer: 0 });
    const a = await runMiniGame('walkturn'), b = await runMiniGame('gaze'); fail = !(a && a.pass) || !(b && b.pass) || (over && LIFE.buzz >= 45 && Math.random() < 0.5); }
  const cop = S.cop; cop.siren = false; if (cop.ai) { const n = nearestNode(cop.pos.x, cop.pos.z); cop.ai.from = n; cop.ai.to = mpick(NODES[n].adj); cop.mode = 'traffic'; cop.ghostT = 3; } else { cop.mode = 'returning'; cop.retT = 0; }
  LIFE.stop = null; $('lifeObj').innerHTML = '';
  if (fail) { LIFE.night.events.add('DUI arrest'); fadeOut(() => { const fine = Math.min(G.money, 500); G.money -= fine; LIFE.mood = Math.max(0, LIFE.mood - 40); lifeTow('Impounded after a DUI arrest', S.car); LIFE.impoundFee = 300; bigMessage('ARRESTED — DUI', `Fined ${fmtMoney(fine)} · car impounded · night over`, '#ff5a5a'); lifeNightRoll('Arrested for DUI 🚔'); lifeWake(); fadeIn(); }); }
  else if (calm >= 2 && !over) { dialogLine('Officer Ramirez', 'police', 'Warning this time. Ease off the gas.'); lifeMood(-2); }
  else { const t = 150; G.money = Math.max(0, G.money - t); dialogLine('Officer Ramirez', 'police', `Here’s a citation — ${fmtMoney(t)}. Drive safe.`); lifeMood(-8); }
}
/* ---------- Waymo (autonomous ride-share) ---------- */
function waymoQuote(dest, xl) { const P = player.pos, km = Math.hypot(dest.x - P.x, dest.z - P.z) / 1000 * 4.5, surge = (nightDow() === 5 || nightDow() === 6) && nightT() >= 21 && nightT() < 27 ? 1.8 : 1, fare = Math.round((6 + km * 3.2) * surge * (xl ? 1.6 : 1)); return { fare, surge, eta: Math.round(2 + Math.random() * 5) }; }
function requestWaymo(dest, xl = false) {
  if (LIFE.waymo) { notify('Waymo', 'A ride is already on the way.', '#4da3ff'); return; } if (player.mode !== 'foot') { notify('Waymo', 'Hop out first — request from the curb.', '#4da3ff'); return; }
  const q = waymoQuote(dest.door, xl); if (G.money < q.fare) { notify('Waymo', `Fare is ${fmtMoney(q.fare)} — not enough cash.`, '#ff5a5a'); return; }
  const n = NODES[nearestNode(player.pos.x, player.pos.z)], m = NODES[n.adj[0]], dx = m.x - n.x, dz = m.z - n.z, l = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz);
  const v = spawnVehicle('suv', n.x + dx / l * 8 - dz / l * 3.5, n.z + dz / l * 8 + dx / l * 3.5, yaw, { color: '#f4f4f4', name: xl ? 'Waymo XL' : 'Waymo' });
  const dome = new THREE.Mesh(mergeGeos([place(cyl(0.32, 0.36, 0.42, 14), 0, 0, 0), place(cyl(0.12, 0.12, 0.2, 10), 0, 0.31, 0)]), WAYMO_MAT()); dome.position.set(0, v.D.roof + 0.18, -0.2); v.body.add(dome);
  for (const s of [-1, 1]) { const sm = new THREE.Mesh(box(0.14, 0.14, 0.24), WAYMO_MAT()); sm.position.set(s * (v.spec.wid / 2 + 0.05), 1.05, v.spec.len * 0.3); v.body.add(sm); }
  for (let k = INTERACT.length - 1; k >= 0; k--) if (INTERACT[k].vehicle === v) INTERACT.splice(k, 1);
  v.autopilot = true; v.mode = 'waymo'; v.waymo = { dest, fare: q.fare, xl, phase: 'wait', path: null, i: 0, t: 0 }; LIFE.waymo = v;
  notify(xl ? 'Waymo XL 🚙' : 'Waymo 🚙', `Your ride is here (fare ${fmtMoney(q.fare)}${q.surge > 1 ? ' · weekend surge ×1.8' : ''}). Walk up and press E.`, '#4da3ff');
  INTERACT.push(v.waymo.inter = { x: v.pos.x, y: 1, z: v.pos.z, r: 3.4, kind: 'waymo', label: `Ride the ${xl ? 'Waymo XL' : 'Waymo'} → ${dest.name}`, act: () => boardWaymo(v) });
  setWaypoint(v.pos.x, v.pos.z, 'Your Waymo');
}
function boardWaymo(v) {
  const W = v.waymo; if (!pay(W.fare, 'the Waymo')) return; const ix = INTERACT.indexOf(W.inter); if (ix >= 0) INTERACT.splice(ix, 1);
  player.mode = 'car'; player.car = v; v.driver = 'waymo'; const m = player.h.mesh; v.body.add(m); m.position.set(-v.D.driverX, v.D.seatY - 0.08, v.D.seatZ); m.rotation.set(0, 0, 0); player.h.anim.mode = 'sit'; player.h.anim.sitH = 0; W.phase = 'ride'; clearWaypoint(); setGear(0, true); CAM.yaw = v.yaw;
  const D0 = (W.dest.via && W.dest.via[0]) || W.dest.door, a = nearestNode(v.pos.x, v.pos.z), b = nearestNode(D0.x, D0.z); W.path = findPath(a, b).map(id => NODES[id]).concat(W.dest.via || []); W.i = 0;
  for (const n of LIFE.party) { n.h.mesh.visible = false; n.riding = true; }
  notify('Waymo', `Riding to ${W.dest.name}. Sit back — press SPACE to skip the ride.`, '#4da3ff'); LIFE.night.events.add(W.xl ? 'Waymo XL' : 'Waymo');
}
function updateWaymo(dt) {
  const v = LIFE.waymo; if (!v) return; const W = v.waymo; W.t += dt;
  if (W.phase === 'wait') { if (W.t > 240) { despawnWaymo(); notify('Waymo', 'Your ride timed out.', '#aaa'); } return; }
  if (W.phase === 'leave') { const dp = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z); v.speed = dp < 7 || W.t < 1.5 ? 0 : Math.min(6.5, v.speed + 2.5 * dt); v.vel.set(0, 0); v.pos.x += Math.sin(v.yaw) * v.speed * dt; v.pos.z += Math.cos(v.yaw) * v.speed * dt; v.pos.y = groundY(v.pos.x, v.pos.z); v.root.position.copy(v.pos); if (W.t > 14 || dp > 70) despawnWaymo(); return; }
  if (INPUT.pressed('Space') && player.car === v) { arriveWaymo(true); return; }
  const tgt = W.i < W.path.length ? W.path[W.i] : W.dest.door, isLast = W.i >= W.path.length;
  let tx = tgt.x, tz = tgt.z; if (!isLast && !tgt.exact) { const nxt = W.path[W.i + 1] || W.dest.door, ddx = nxt.x - tgt.x, ddz = nxt.z - tgt.z, l = Math.hypot(ddx, ddz) || 1; tx += -ddz / l * 3.5; tz += ddx / l * 3.5; }
  const dx = tx - v.pos.x, dz = tz - v.pos.z, d = Math.hypot(dx, dz); if (d < (isLast ? 4 : 6)) { if (isLast) { arriveWaymo(false); return; } W.i++; }
  let vmax = isLast && d < 30 ? Math.max(3, d * 0.5) : 16; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
  for (const o of VEHICLES) { if (o === v || !o.active || o.isBoat) continue; const ox = o.pos.x - v.pos.x, oz = o.pos.z - v.pos.z, f = ox * fx + oz * fz; if (f < 0 || f > 26) continue; if (Math.abs(ox * fz - oz * fx) < 2.4) vmax = Math.min(vmax, Math.max(0, (f - 7) * 0.8)); }
  const want = Math.atan2(dx, dz), turn = Math.abs(angDiff(v.yaw, want)); vmax *= turn > 0.6 ? 0.45 : 1;
  v.speed = vmax > v.speed ? Math.min(vmax, v.speed + 4 * dt) : Math.max(vmax, v.speed - 9 * dt); v.yaw = dampAngle(v.yaw, want, 2.6, dt);
  v.pos.x += Math.sin(v.yaw) * v.speed * dt; v.pos.z += Math.cos(v.yaw) * v.speed * dt; v.pos.y = groundY(v.pos.x, v.pos.z); v.vel.set(Math.sin(v.yaw) * v.speed, Math.cos(v.yaw) * v.speed);
  v.root.position.copy(v.pos); v.root.rotation.y = v.yaw; $('lifeObj').innerHTML = `🚙 Waymo → <b>${W.dest.name}</b> · ${Math.round(Math.hypot(W.dest.door.x - v.pos.x, W.dest.door.z - v.pos.z))} m · SPACE to skip`;
}
function arriveWaymo(skip) {
  const v = LIFE.waymo, W = v.waymo, D = W.dest.door;
  const finish = () => { const p = safeFootSpot(D.x, D.z); if (skip) { const dist = Math.hypot(D.x - v.pos.x, D.z - v.pos.z), path = W.path, k = path.length - 1, A = path[k] || D, B = path[k - 1] || A, yaw = Math.atan2(A.x - B.x, A.z - B.z) || v.yaw; G.time += dist / 14 * CFG.timeScale / 3600; v.yaw = yaw; v.pos.set(A.x + Math.cos(yaw) * 3.5, 0, A.z - Math.sin(yaw) * 3.5); v.pos.y = groundY(v.pos.x, v.pos.z); v.speed = 0; v.root.position.copy(v.pos); v.root.rotation.y = yaw; }
    player.car = null; v.driver = null; scene.add(player.h.mesh); player.mode = 'foot'; player.h.anim.mode = 'loco'; teleportPlayer(p.x, p.z, D.yaw ?? player.yaw, p.y); CAM.snap = true; W.phase = 'leave'; W.t = 0; $('lifeObj').innerHTML = ''; G.lastCar = G.sonata;
    for (const n of LIFE.party) { n.riding = false; n.h.mesh.visible = true; n.pos.set(p.x + rr(-2, 2), p.y, p.z + rr(-2, 2)); }
    notify('Waymo', `You’ve arrived at ${W.dest.name}. Rate your ride ⭐⭐⭐⭐⭐`, '#4da3ff'); lifeMood(2); if (typeof onArrive === 'function') onArrive(W.dest); };
  if (skip) fadeOut(() => { finish(); fadeIn(); }); else finish();
}
let _waymoMat = null; const WAYMO_MAT = () => _waymoMat ||= new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.35, metalness: 0.3 });
function despawnWaymo() { const v = LIFE.waymo; if (!v) return; if (v.waymo.inter) { const ix = INTERACT.indexOf(v.waymo.inter); if (ix >= 0) INTERACT.splice(ix, 1); } v.active = false; v.root.visible = false; LIFE.waymo = null; }

/* ---------- side missions: flyers · scouting · wingman & after-party ---------- */
const GENRES = [['hiphop', 'Hip-Hop'], ['rnb', 'R&B'], ['afro', 'Afrobeats'], ['tileo', 'EDM / House']];
const CUES = { hiphop: ['Fresh Jordans and a vintage Bucs jersey', 'Gold rope chain, nodding to a trap beat', 'Fitted cap, rapping along to their phone'], rnb: ['Silk shirt, humming a slow jam', 'Date-night fit, talking about a love song', 'Smooth cologne, Usher on their lockscreen'],
  afro: ['Ankara-print shirt, two-stepping', 'Talking about Burna Boy tickets', 'Vibing to amapiano log drums'], tileo: ['Glow bracelets and festival wristbands', 'Talking about last year’s Ultra', 'Wearing in-ear plugs — dances to anything with a drop'] };
function npcGenre(n) { return n.genre ||= pick(GENRES)[0]; }
function startFlyers() { LIFE.flyers = { left: 12, got: 0, quota: 8, until: nightKey() * 24 + 22.5, pitched: new Set() }; notify('Flyer Hustle 📣', 'Pitch tonight’s DJ TILEO set at Club TILEO. Read each person’s vibe and match the genre. Quota: 8 before 10:30 PM.', '#ffd166'); setWaypoint(650, -205, 'Hand out flyers on 7th Ave'); }
function startScouting() { LIFE.scout = { booked: 0, tried: new Set() }; notify('Model Scouting 📸', 'Find photogenic people (✨) at pool parties, beaches and lounges. Build rapport, then pitch a paid shoot.', '#ff7ab8'); }
function startWingman() { LIFE.wing = { stage: 'go', t: 0 }; const c = placeById('coyote'); setWaypoint(c.door.x, c.door.z, 'Meet Marcus at Coyote Ugly'); notify('Wingman — Marcus 🤝', 'Meet Marcus at Coyote Ugly. Help him win over a group — then get everyone back to Brandon for the after-party.', '#4fd8e8'); }
function lifeTalk(n) {
  const F = LIFE.flyers, S = LIFE.scout;
  if (F && F.left > 0 && !F.pitched.has(n) && n.type !== 'model') { F.pitched.add(n); const g = npcGenre(n), cue = pick(CUES[g]);
    dialog({ who: n.name, arche: 'clubgoer', text: `(${cue}.) "What’s this flyer about?"`, choices: GENRES.map(q => `Pitch the ${q[1]} set`), timer: 8 }).then(i => { F.left--; if (i >= 0 && GENRES[i][0] === g) { F.got++; speakNPC(n, mpick(['I’m THERE.', 'Say less — I’ll be at TILEO!', 'Bet. Bringing my crew.'])); lifeVoice('Bet! I’ll be there.', 'clubgoer'); n.state = 'cheerShort'; n.stateT = 0; lifeMood(2); } else speakNPC(n, mpick(['Nah, not my scene.', 'Hmm… pass.', 'That’s not really my sound.']));
      if (F.got >= F.quota && !F.done) { F.done = true; LIFE.flyerNight = nightKey(); G.fame += 3; notify('Quota Hit! 🔥', 'Club TILEO will be PACKED tonight — bigger crowd + bonus payout on your set.', '#3dff7a'); } else if (F.left <= 0 && !F.done) notify('Out of flyers', `${F.got}/${F.quota} recruited. Not quite a packed house.`, '#ffb347'); }); return true; }
  if (S && (n.photogenic ?? (n.photogenic = ['model', 'beach', 'clubgoer', 'dancer'].includes(n.type) && Math.random() < 0.45)) && !S.tried.has(n)) { scoutDialog(n); return true; }
  if (Math.random() < 0.6) { const line = contextLine(n); if (line) { speakNPC(n, line); lifeVoice(line, n.type === 'clubgoer' || n.type === 'dancer' ? 'clubgoer' : 'local'); n.met = true; return true; } }
  return false;
}
async function scoutDialog(n) {
  const S = LIFE.scout; S.tried.add(n); n.state = 'talk'; n.stateT = 0;
  if (LIFE.mood < 30 || LIFE.fresh < 30 || LIFE.buzz >= 65) { speakNPC(n, LIFE.buzz >= 65 ? 'You’re kinda… a lot right now.' : LIFE.fresh < 30 ? 'Um… maybe shower first?' : 'You seem off tonight. Pass.'); lifeMood(-3); return; }
  let rap = charisma(n.type === 'beach' ? 'beach' : 'club') * 0.5;
  for (let r = 0; r < 3; r++) { const i = await dialog({ who: `${n.name} ✨`, arche: 'model', text: r === 0 ? '“Hey… do I know you?”' : rap > 55 ? '“Okay, you’re interesting. Go on.”' : '“Mm-hm…”', meter: rap, choices: ['Compliment their style', `Buy them a drink ($12)`, `Show your portfolio${G.photos.length < 2 ? ' (need 2+ photos)' : ''}`, 'Pitch a paid photoshoot'], timer: 9 });
    if (i === 0) rap += 8 + Math.random() * 10 * (charisma() / 60); else if (i === 1 && pay(12, 'a drink')) rap += 18; else if (i === 2) rap += G.photos.length >= 2 ? 28 : -6; else if (i === 3) break; else rap -= 5; }
  if (rap >= 60) { const days = [3, 4, 6, 0]; const d = pick(days), loc = pick([['Clearwater Beach', -860, -200, 'Swimwear'], ['DJ TILEO HQ studio', 466, 30, 'Glamour'], ['Courtney Campbell overlook', -580, 40, 'Golden-hour editorial']]);
    const b = { kind: 'shoot', who: n.name, dow: d, time: 17.5, place: loc[0], x: loc[1], z: loc[2], style: loc[3], pay: 300 + Math.round(rap * 3) }; LIFE.bookings.push(b); S.booked++; G.fame += 1;
    speakNPC(n, 'I’m in! DM me the details.'); lifeVoice('I’m in! Send me the details.', 'model'); notify('Shoot Booked 📅', `${b.style} shoot with ${n.name} · ${DOW_NAMES[d]} 5:30 PM @ ${b.place} · ${fmtMoney(b.pay)}`, '#ff7ab8'); }
  else { speakNPC(n, 'I’ll think about it…'); lifeMood(-2); }
}
function contextLine(n) {
  const v = G.lastCar, k = OUTFIT_KIND(), b = LIFE.buzz, opts = [];
  if (n.met) opts.push('Good to see you again, Jay!', 'Back again, TILEO?');
  if (G.fame >= 15) opts.push('Wait — aren’t you DJ TILEO?!', 'Yo, I saw your set last week!');
  if (k === 'club') opts.push('Okay, that blazer is CLEAN.', 'Dressed like VIP tonight.'); if (k === 'resort') opts.push('Beach day energy, love it.');
  if (v && v.pos.distanceTo(player.pos) < 25) opts.push(v.spec.convertible ? 'That drop-top is hard!' : v.type === 'sonata' ? 'Clean Sonata, bro.' : 'Nice ride.');
  if (b >= 65) opts.push('Bro… you good? You’re swaying.', 'Drink some water, TILEO 😂'); else if (b >= 25) opts.push('You’re in a good mood tonight!');
  if (LIFE.fresh < 25) opts.push('…somebody skipped the shower.');
  return opts.length ? pick(opts) : null;
}
function lifeMissions(dt) {
  const F = LIFE.flyers; if (F && !F.done && G.day * 24 + G.time > F.until + (G.time < 6 ? 24 : 0)) { notify('Flyer Hustle', `Peak hours hit — ${F.got}/${F.quota} recruited.`, '#ffb347'); F.done = true; }
  const W = LIFE.wing; if (W) {
    if (W.stage === 'go') { const c = placeById('coyote'); if (G.interiorDef && G.interiorDef.id === 'coyote') { W.stage = 'game'; clearWaypoint(); runMiniGame('wingman').then(r => { if (r && r.pass) { W.stage = 'extract'; spawnParty(); extractionChoice(); } else { notify('Wingman', 'They lost interest. Marcus owes you one anyway.', '#ffb347'); LIFE.wing = null; } }); } }
    if (W.stage === 'drive' || W.stage === 'ride') { const d = Math.hypot(player.pos.x - HOME.door.x, player.pos.z - HOME.door.z); const car = player.car;
      for (const n of LIFE.party) if (!n.riding) { if (car && car.owner === 'jay' && n.pos.distanceTo(car.pos) < 6) { n.riding = true; n.h.mesh.visible = false; } }
      if (W.stage === 'drive' && car && LIFE.party.every(n => n.riding)) $('lifeObj').innerHTML = '🚗 Drive the crew home to <b>Brandon</b> — stay under the limit';
      if (d < 30 && (player.mode === 'foot' || player.mode === 'car') && LIFE.party.every(n => n.riding || n.pos.distanceTo(player.pos) < 20)) afterParty(); }
  }
  const BK = LIFE.bookings.find(b => !b.done && b.dow === nightDow() && Math.abs(nightT() - b.time) < 1.5); LIFE.activeBooking = BK || null;
  if (BK && BK.kind === 'shoot' && !BK.model && Math.hypot(player.pos.x - BK.x, player.pos.z - BK.z) < 60) { BK.model = spawnNPC('model', BK.x + 3, BK.z, { type: 'pose', yaw: -Math.PI / 2 }); INTERACT.push(BK.inter = { x: BK.x + 3, y: 1, z: BK.z, r: 3, kind: 'shoot', label: `Start the ${BK.style} Shoot with ${BK.who}`, act: () => startShoot(BK) }); }
}
function spawnParty() { LIFE.party = []; for (let i = 0; i < 3; i++) { const n = spawnNPC(mpick(['clubgoer', 'dancer', 'model']), player.pos.x + rr(-2, 2), player.pos.z + rr(-2, 2), { type: 'follow' }); n.follow = i; LIFE.party.push(n); } }
function extractionChoice() {
  dialog({ who: 'Marcus · Wingman', arche: 'wingman', text: 'They’re down for the after-party at your place! How we getting to Brandon?', choices: [`Order a Waymo XL (${fmtMoney(waymoQuote(HOME.door, true).fare)})`, `Drive the crew yourself${LIFE.buzz >= BUZZ_LIMIT ? ' (you’re over the limit!)' : ''}`] }).then(i => {
    if (i === 0) { LIFE.wing.stage = 'ride'; requestWaymo({ name: 'Home (Brandon)', door: HOME.door, via: HOME.via }, true); }
    else { LIFE.wing.stage = 'drive'; if (G.sonata.active) setWaypoint(G.sonata.pos.x, G.sonata.pos.z, 'Your Sonata'); notify('Convoy', 'Get to your car — the crew follows you. Then drive to Brandon.', '#4fd8e8'); } });
}
function afterParty() { const W = LIFE.wing; LIFE.wing = null; LIFE.night.events.add('After-party'); lifeMood(30); G.fame += 4; AUDIO.cheer(0.8); notify('AFTER-PARTY 🎉', 'The crew made it to Brandon. DJ TILEO mix on the home speakers — what a night. Mood +30', '#ffd166');
  for (const n of LIFE.party) { n.riding = false; n.h.mesh.visible = true; n.pos.set(HOME.spawn.x + rr(-2, 2), 0, HOME.spawn.z + rr(-2, 2)); n.beh = { type: 'dance', club: { standX: HOME.spawn.x, standZ: HOME.spawn.z } }; n.state = 'dance'; } LIFE.party = []; }
/* ---------- business mode: DJ gigs + photo shoots + socials ---------- */
const GIG_PREFS = { rjs: ['tileo', 'hiphop'], tileo: ['tileo', 'afro'], badmonkey: ['hiphop'], prana: ['hiphop', 'rnb'], tangra: ['tileo'], tangraRoof: ['afro', 'rnb'], showbar: ['tileo', 'hiphop'], beachstage: ['afro', 'tileo'], hollander: ['tileo', 'afro'], ritz: ['tileo', 'hiphop'], castle: ['tileo'], sandbar: ['hiphop', 'afro'] };
function seedBookings() { LIFE.bookings.push({ kind: 'gig', club: 'rjs', dow: 6, time: 21, place: 'Raymond James Stadium (headliner)', pay: 2500 }, { kind: 'gig', club: 'tileo', dow: 5, time: 23.5, place: 'Club TILEO', pay: 450 }, { kind: 'gig', club: 'beachstage', dow: 6, time: 15, place: 'Pier 60 Sunset Stage', pay: 350 }, { kind: 'gig', club: 'hollander', dow: 0, time: 14, place: 'The Hollander', pay: 400 },
  { kind: 'shoot', who: 'Aaliyah', dow: 4, time: 17.5, place: 'Clearwater Beach', x: -860, z: -200, style: 'Swimwear', pay: 350 }, { kind: 'shoot', who: 'Brianna', dow: 2, time: 18, place: 'DJ TILEO HQ studio', x: 466, z: 30, style: 'Glamour', pay: 300 }); }
function lifeGigStart(club) { LIFE.cover[club.id === 'prana1' ? 'prana' : club.id] = nightKey(); const BK = LIFE.activeBooking; DJ.gig = BK && BK.kind === 'gig' && BK.club === club.id ? BK : null; DJ.prefs = GIG_PREFS[club.id] || ['tileo']; DJ.genreHits = 0; DJ.t0 = G.elapsed; DJ.hypeSum = 0; DJ.hypeN = 0;
  if (DJ.gig) notify('PAID GIG 💼', `${DJ.gig.place} · ${fmtMoney(DJ.gig.pay)} base + tips. Read the crowd: switch genres with 1–4 and watch the hype.`, '#ffd166'); else notifyQuick('Genres: 1 Hip-Hop · 2 R&B · 3 Afrobeats · 4 EDM — match the crowd'); }
function djGenreKey(P) { for (let i = 0; i < 4; i++) if (P('Digit' + (i + 1))) { const g = GENRES[i][0], love = DJ.prefs && DJ.prefs.includes(g);
    const r = AUDIO.sdecks.length && !AUDIO.songFail ? AUDIO.djCue(g) : null;
    if (r) notify(`🎚 Deck ${r.deck ? 'B' : 'A'} ← ${GENRES[i][1]}`, `${r.song.title} — beat-matched. Crossfade (A/D) to bring it in${love ? ' · the crowd LOVES this' : ''}`, '#ffd166');
    else { DJ.genre = g; AUDIO.setStation(g, 0); notifyQuick(`🎚 ${GENRES[i][1]}${love ? ' — the crowd LOVES this' : ''}`); }
    if (love) DJ.hype = Math.min(100, DJ.hype + 8); } }
function djGenreMult() { return DJ.prefs ? (DJ.prefs.includes(DJ.genre || 'tileo') ? 1.45 : 0.65) * (LIFE.flyerNight === nightKey() && DJ.club && DJ.club.id === 'tileo' ? 1.2 : 1) : 1; }
function lifeGigEnd() { if (!DJ.t0) return; const secs = G.elapsed - DJ.t0, avg = DJ.hypeN ? DJ.hypeSum / DJ.hypeN : DJ.hype; DJ.t0 = 0;
  if (DJ.gig && secs > 45) { const tips = Math.round(avg * 3.5 * (LIFE.flyerNight === nightKey() ? 1.5 : 1)); G.money += DJ.gig.pay + tips; G.fame += Math.round(avg / 15); DJ.gig.done = true; LIFE.night.events.add('DJ gig: ' + DJ.gig.place); notify('Gig Paid 💸', `${fmtMoney(DJ.gig.pay)} + ${fmtMoney(tips)} tips (avg hype ${Math.round(avg)}%).`, '#3dff7a'); AUDIO.cash(); }
  else if (secs > 30) lifeMood(Math.round(avg / 10)); DJ.gig = null; }
function startShoot(BK) { const ix = INTERACT.indexOf(BK.inter); if (ix >= 0) INTERACT.splice(ix, 1);
  runMiniGame('lighting', { style: BK.style }).then(r => { BK.light = r ? r.score : 50; BK.keepers = 0; LIFE.shoot = BK; setGear(1); notify('Shoot Live 📸', `Direct ${BK.who} (keys 5–8 change poses) and take 3 keepers: model centered and filling the frame.`, '#ff7ab8'); }); }
function lifePhoto() { const BK = LIFE.shoot; if (!BK || !BK.model) return; const p = BK.model.h.mesh.position.clone().setY(BK.model.pos.y + 1.1).project(camera), size = 1.8 / Math.max(1, camera.position.distanceTo(BK.model.h.mesh.position)) * (60 / PHOTO.fov);
  const sc = Math.round(clamp(100 - Math.hypot(p.x, p.y) * 90 - Math.abs(size - 0.55) * 80, 0, 100) * (0.7 + BK.light / 330)); if (p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) { notifyQuick('Missed the model 😅'); return; }
  if (sc >= 55) { BK.keepers++; notifyQuick(`Keeper! ${sc}% (${BK.keepers}/3)`); } else notifyQuick(`Soft shot — ${sc}%. Get closer, center ${BK.who}.`);
  if (BK.keepers >= 3) { BK.done = true; BK.quality = sc; LIFE.toEdit.push(BK); LIFE.shoot = null; setGear(0); notify('That’s a Wrap 🎬', `Edit the set at your home workstation to get paid (${fmtMoney(BK.pay)}+).`, '#ff7ab8'); } }
function lifeWorkstation() {
  const e = LIFE.toEdit[0];
  dialog({ who: 'Workstation · Visuals by Ja-Rell', arche: 'none', text: `${e ? `📁 ${e.style} shoot with ${e.who} is ready to edit.` : 'No raw shoots waiting.'}\nBookings: ${LIFE.bookings.filter(b => !b.done).map(b => `${b.kind === 'gig' ? '🎧' : '📸'} ${DOW_NAMES[b.dow]} ${fmtTime(b.time)} ${b.place}`).join(' · ') || 'none'} · Followers ${LIFE.followers.toLocaleString()}`,
    choices: [e ? 'Edit & deliver the shoot' : '—', 'Post your best photo to @undrayped', 'Close'] }).then(i => {
    if (i === 0 && e) runMiniGame('edit').then(r => { LIFE.toEdit.shift(); const payout = Math.round(e.pay * (0.6 + (r ? r.score : 50) / 100 * 0.8)); G.money += payout; G.fame += 2; AUDIO.cash(); notify('Shoot Delivered 💼', `${e.who} loved the edits — paid ${fmtMoney(payout)}.`, '#3dff7a'); });
    if (i === 1) postSocial(); });
}
function postSocial() { const ph = G.photos[0]; if (!ph) { notify('@undrayped', 'Take some photos with the Nikon first.', '#ff7ab8'); return; } if (LIFE.posted.has(ph.url.length + ph.time)) { notifyQuick('Already posted that one'); return; } LIFE.posted.add(ph.url.length + ph.time);
  const gain = Math.round(rr(40, 160) * (1 + G.fame / 50)); LIFE.followers += gain; G.fame += 0.5; lifeMood(3); notify('@undrayped 📲', `Posted “${ph.place}” — +${gain} followers (${LIFE.followers.toLocaleString()}).`, '#ff7ab8'); }

/* ---------- voices: archetype TTS + ambient contextual reactions ---------- */
const VOICES = { bouncer: [0.6, 0.92], bartender: [1.15, 1.05], clubgoer: [1.25, 1.12], police: [0.8, 0.95], wingman: [1.0, 1.12], model: [1.35, 1.0], local: [1.0, 1.0], none: null };
function lifeVoice(text, arche = 'local') { const v = VOICES[arche]; if (!v || !CFG.volume) return; try { if (!('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(text.replace(/[“”"]/g, '')); u.pitch = v[0]; u.rate = v[1]; u.volume = CFG.volume * 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* no TTS */ } }
function lifeVoices(dt) { if ((LIFE.voiceT -= dt) > 0 || G.ui || player.mode !== 'foot') return; LIFE.voiceT = rr(9, 16);
  let best = null, bd = 6; for (const n of NPCS) { if (!n.h.mesh.visible || n.state === 'sit' || n.state === 'knocked' || n.beh.type === 'staff') continue; const d = n.pos.distanceTo(player.pos); if (d < bd) { bd = d; best = n; } }
  if (best && Math.random() < 0.5) { const l = contextLine(best); if (l) { speakNPC(best, l); if (Math.random() < 0.4) lifeVoice(l, best.type === 'clubgoer' || best.type === 'dancer' ? 'clubgoer' : 'local'); } } }

/* ---------- sleep / wake / night report ---------- */
function lifeSleep(forced, why) {
  if (!forced && G.time >= 10 && G.time < 18) { fadeOut(() => { G.time = 18; LIFE.fresh = Math.max(LIFE.fresh, 35); LIFE.buzz = Math.max(0, LIFE.buzz - 20); notify('Power Nap 😴', 'Up at 6 PM — tonight: ' + (EVENTS[lifeDow()].name) + '.', '#4fd8e8'); fadeIn(); }); return; }
  fadeOut(() => { lifeNightRoll(why); lifeWake(); fadeIn(); });
}
function lifeLeaveCar() { const v = player.car; if (!v) { if (player.mode === 'enter' || player.mode === 'exit') { scene.add(player.h.mesh); player.mode = 'foot'; } return; } if (LIFE.waymo === v) despawnWaymo(); else { v.driver = null; v.mode = 'parked'; v.speed = 0; v.vel.set(0, 0); } AUDIO.stopEngine(); player.car = null; scene.add(player.h.mesh); player.mode = 'foot'; player.h.anim.mode = 'loco'; G.lastCar = v; }
function lifeWake() {
  const late = G.time >= 6; if (late) G.day++; G.time = 9.5; lifeLeaveCar(); if (player.mode === 'sit') standUp(); if (DJ.active) stopDJ(); teleportPlayer(HOME.spawn.x, HOME.spawn.z, HOME.spawn.yaw, 0.02);
  LIFE.buzz = 0; LIFE.peak = 0; LIFE.hunger = 55; LIFE.fresh = 30; LIFE.heat = 0; LIFE.hydro = 70; LIFE.mood = clamp(LIFE.mood + 15, 20, 85); LIFE.crashing = false; LIFE.cover = {}; LIFE.party = []; if (LIFE.wing) LIFE.wing = null;
  CAM.snap = true; updateEnvMap(true);
  notify(`${DOW_NAMES[lifeDow()]} · ${EVENTS[lifeDow()].icon} ${EVENTS[lifeDow()].name}`, `${EVENTS[lifeDow()].what}. Shower, groom, pick a fit — then drive or Waymo.`, '#ffd166');
}
function lifeNightRoll(why) {
  const N = LIFE.night; if (!N) return; const avg = N.mood.length ? N.mood.reduce((a, b) => a + b, 0) / N.mood.length : LIFE.mood, cash = G.money - N.cash0, fame = G.fame - N.fame0;
  const score = Math.round(avg * 0.6 + Math.min(30, N.events.size * 6) + Math.min(10, fame) - (N.events.has('DUI arrest') ? 40 : 0) - (N.events.has('Blackout') ? 20 : 0)), grade = score >= 80 ? 'S' : score >= 65 ? 'A' : score >= 50 ? 'B' : score >= 35 ? 'C' : 'D';
  $('reportBody').innerHTML = `<div class="rpGrade g${grade}">${grade}</div><div class="rpGrid"><span>Night</span><b>${DOW_NAMES[(N.day + 4) % 7]} · ${EVENTS[(N.day + 4) % 7].name}</b><span>Average Mood</span><b>${Math.round(avg)}%</b><span>Cash</span><b style="color:${cash >= 0 ? '#3dff7a' : '#ff5a5a'}">${cash >= 0 ? '+' : ''}${fmtMoney(cash)}</b><span>Peak Buzz</span><b>${Math.round(LIFE.peak)}% · ${BUZZ_BAND(LIFE.peak)[0]}</b><span>Clout</span><b>+${Math.round(fame)} fame · ${LIFE.followers.toLocaleString()} followers</b><span>Highlights</span><b>${[...N.events].join(' · ') || '—'}</b>${why ? `<span>Ended</span><b>${why}</b>` : ''}</div>`;
  $('report').classList.remove('hidden'); G.ui = 'report'; unlockPointer(); LIFE.night = null; LIFE.peak = LIFE.buzz;
}
/* ---------- HUD ---------- */
function updateLifeHUD() {
  const bar = (id, v, col) => { const el = $(id); el.style.width = clamp(v, 0, 100) + '%'; if (col) el.style.background = col; };
  bar('lmMood', LIFE.mood, LIFE.mood > 60 ? '#3dff7a' : LIFE.mood > 30 ? '#ffd166' : '#ff5a5a'); const [bn, bc] = BUZZ_BAND(LIFE.buzz); bar('lmBuzz', LIFE.buzz, bc); $('lmBuzzT').textContent = bn;
  bar('lmHunger', LIFE.hunger, LIFE.hunger > 75 ? '#ff5a5a' : '#ffb347'); bar('lmFresh', LIFE.fresh, '#4fd8e8'); $('lmHeatRow').style.display = LIFE.heat > 15 ? '' : 'none'; bar('lmHeat', LIFE.heat, '#ff6a3d');
  const e = lifeEventNow() || EVENTS[nightDow()]; $('lmMode').textContent = LIFE.mode === 'business' ? '💼 BUSINESS' : '🎉 PLEASURE'; $('lmMode').className = LIFE.mode;
  const BK = LIFE.bookings.filter(b => !b.done).sort((a, b) => ((a.dow - nightDow() + 7) % 7) * 24 + a.time - (((b.dow - nightDow() + 7) % 7) * 24 + b.time))[0];
  $('lmEvent').innerHTML = LIFE.mode === 'business' ? (BK ? `${BK.kind === 'gig' ? '🎧' : '📸'} Next: ${DOW_NAMES[BK.dow]} ${fmtTime(BK.time)} · ${BK.place}` : '💼 No bookings — scout models, hand out flyers') + (LIFE.toEdit.length ? ` · ${LIFE.toEdit.length} shoot to edit` : '')
    : `${e.icon} ${lifeEventNow() ? 'NOW' : DOW_NAMES[nightDow()]}: ${e.name} · ${fmtTime(e.start)}`;
  if (!LIFE.stop && !LIFE.waymo) { const F = LIFE.flyers; $('lifeObj').innerHTML = F && !F.done ? `📣 Flyers: <b>${F.got}/${F.quota}</b> recruited · ${F.left} left · talk to people (E)` : LIFE.shoot ? `📸 ${LIFE.shoot.who}: ${LIFE.shoot.keepers}/3 keepers` : LIFE.parked && LIFE.parked.spot.type === 'meter' ? `🅿️ Meter ${G.day * 24 + G.time < LIFE.parked.spot.paidUntil ? 'paid until ' + fmtTime(LIFE.parked.spot.paidUntil % 24) : '<b style="color:#ff5a5a">EXPIRED</b> — pay in the app'}${LIFE.parked.car.booted ? ' · 🟡 BOOTED' : ''}` : LIFE.impound ? '🚚 Car impounded — Bay City Impound' : ''; }
}
function toggleLifeMode() { LIFE.mode = LIFE.mode === 'business' ? 'pleasure' : 'business'; AUDIO.tap(); notify(LIFE.mode === 'business' ? 'Business Mode 💼' : 'Pleasure Mode 🎉', LIFE.mode === 'business' ? 'Gigs, shoots, flyers & scouting: build cash and clout (unlocks VIP).' : 'Hit tonight’s event, keep Mood high, manage your Buzz.', '#ffd166'); updateLifeHUD(); }
function initLife() {
  seedBookings(); LIFE.cash0 = G.money;
  UIX.report = { keys: P => { if (P('Enter') || P('Space') || P('KeyE')) closeReport(); }, esc: () => closeReport() };
  $('reportClose').onclick = closeReport; $('lmMode').onclick = toggleLifeMode;
  for (const id of Object.keys(COVER_CLUBS)) { const v = VENUES.find(q => q.id === id); if (!v) continue; const s = rr(1.6, 2.2), x = v.door.x + Math.cos(v.door.yaw) * s, z = v.door.z - Math.sin(v.door.yaw) * s, fx = v.door.x + Math.sin(v.door.yaw) * 2, fz = v.door.z + Math.cos(v.door.yaw) * 2; const n = spawnNPC('local', (x + fx) / 2, (z + fz) / 2, { type: 'staff', yaw: v.door.yaw + Math.PI }); n.name = 'Bouncer'; n.bouncer = true; }
  CONTACTS.push({ name: 'Promo Team (Flyers)', av: '📣', col: '#ffd166', lines: ['TILEO! We printed a stack of flyers for your set.', 'Hit 7th Ave before 10:30 — read the crowd and pitch the right genre.'], action: startFlyers },
    { name: 'Studio (Model Scouting)', av: '📸', col: '#ff7ab8', lines: ['The agency needs fresh faces for next week.', 'Find photogenic people, build rapport, book paid shoots. Be fresh and sober.'], action: startScouting },
    { name: 'Marcus (Wingman)', av: '🤝', col: '#4fd8e8', lines: ['Bro, I need a wingman tonight. Coyote Ugly, Ybor.', 'Help me out and the after-party is at your place!'], action: startWingman });
}
function closeReport() { $('report').classList.add('hidden'); if (G.ui === 'report') G.ui = null; lockPointer(); }
/* ---------- phone apps: Tonight · Waymo · Park Tampa · @undrayped ---------- */
function npcTalkLabel(n) {
  if (LIFE.flyers && LIFE.flyers.left > 0 && !LIFE.flyers.pitched.has(n) && n.type !== 'model') return 'Hand a Flyer to ' + n.name;
  if (LIFE.scout && !LIFE.scout.tried.has(n) && (n.photogenic ?? (n.photogenic = ['model', 'beach', 'clubgoer', 'dancer'].includes(n.type) && Math.random() < 0.45))) return '✨ Scout ' + n.name;
  return 'Talk to ' + n.name;
}
const WAYMO_DESTS = ['tileo', 'showbar', 'coyote', 'prana', 'ritz', 'centro', 'reservoir', 'belle', 'alehouse', 'lucky', 'baylanes', 'beachstage', 'hollander', 'clearwater', 'stpete', 'rjs', 'hq', 'impound'];
function lifePhone(screen, b, title) {
  const row = (life, ico, col, main, sub, extra = '') => `<div class="pRow" data-life="${life}" ${extra}><div class="av" style="background:${col}">${ico}</div><div>${main}<small>${sub}</small></div></div>`;
  if (screen === 'tonight') {
    const dn = nightDow(), live = lifeEventNow();
    b.innerHTML = title('Tonight · This Week') + row('mode', LIFE.mode === 'business' ? '💼' : '🎉', LIFE.mode === 'business' ? '#4da3ff' : '#ff3e9a', `${LIFE.mode === 'business' ? 'Business' : 'Pleasure'} mode`, 'Tap (or press B) to switch')
      + [0, 1, 2, 3, 4, 5, 6].map(k => { const d = (dn + k) % 7, e = EVENTS[d], pl = placeById(e.where); return row('ev', e.icon, k ? '#333' : '#ff3e9a', `${k ? DOW_NAMES[d] : live ? 'NOW' : 'TONIGHT'} · ${e.name}`, `${pl ? pl.name : ''} · ${fmtTime(e.start)}–${fmtTime(e.end % 24)} · ${e.what}`, `data-id="${e.where}"`); }).join('')
      + ((nightDow() === 5 || nightDow() === 6) ? row('booth', '🍾', '#d4a017', LIFE.booth === nightKey() ? 'VIP booth reserved tonight ✓' : 'Reserve a VIP booth · $150', LIFE.booth === nightKey() ? 'Skip the line at any Ybor club · sit on a club couch for bottle service' : 'Skip lines & cover tonight · bottle service · +Fame') : '')
      + `<div style="margin:10px 0 2px;font-weight:800">Bookings</div>` + (LIFE.bookings.filter(q => !q.done).map(q => row('bk', q.kind === 'gig' ? '🎧' : '📸', '#4da3ff', `${DOW_NAMES[q.dow]} ${fmtTime(q.time)} · ${q.place}`, `${q.kind === 'gig' ? 'Paid DJ set' : q.style + ' shoot with ' + q.who} · ${fmtMoney(q.pay)} · tap for GPS`, `data-i="${LIFE.bookings.indexOf(q)}"`)).join('') || '<small>No bookings — scout models & hand out flyers.</small>')
      + `<div style="margin:10px 0 2px;font-weight:800">Side hustles</div>` + row('flyers', '📣', '#ffd166', 'Flyer Hustle', 'Read the crowd, match the genre, pack the club') + row('scout', '✨', '#ff7ab8', 'Model Scouting', 'Build rapport → book paid shoots') + row('wing', '🤝', '#4fd8e8', 'Wingman for Marcus', 'Coyote Ugly → after-party in Brandon');
    return true;
  }
  if (screen === 'waymo') {
    const W = LIFE.waymo, xl = !!LIFE.xl, surge = (nightDow() === 5 || nightDow() === 6) && nightT() >= 21 && nightT() < 27;
    const ev = lifeEventNow() || EVENTS[nightDow()], evp = placeById(ev.where);
    LIFE.wdests = [{ name: 'Home (Brandon)', door: HOME.door, via: HOME.via, icon: '🏠' }, ...(evp ? [evp] : []), ...WAYMO_DESTS.map(placeById).filter(p => p && p !== evp)];
    b.innerHTML = title('Waymo') + (W ? row('cancel', '✖', '#c4161c', W.waymo.phase === 'ride' ? 'Ride in progress' : 'Your Waymo is waiting', `→ ${W.waymo.dest.name} · ${W.waymo.phase === 'ride' ? 'SPACE skips the ride' : 'walk up & press E · tap to cancel'}`) : '')
      + `<div style="font-size:12px;opacity:.8;margin:4px 0 8px">Autonomous ride-share — the safe way home. ${surge ? '<b style="color:#ffb347">Weekend surge ×1.8</b>' : 'Standard pricing'}</div>`
      + row('xl', xl ? '🚐' : '🚙', '#4da3ff', xl ? 'Waymo XL (up to 6)' : 'Waymo (up to 4)', 'Tap to switch vehicle size · XL ×1.6')
      + LIFE.wdests.map((p, i) => { const q = waymoQuote(p.door, xl); return row('ride', p.icon || '📍', '#1a1a2a', p.name, `${fmtMoney(q.fare)} · ${q.eta} min away`, `data-i="${i}"`); }).join('');
    return true;
  }
  if (screen === 'park') {
    const pk = LIFE.parked, now = G.day * 24 + G.time;
    let h = title('Park Tampa');
    if (LIFE.impound) h += row('impound', '🚚', '#c4161c', 'Your Sonata was TOWED', `Bay City Impound · ${fmtMoney(LIFE.impoundFee)} release · tap for GPS`);
    else if (pk && pk.car.booted) h += row('boot', '🟡', '#ff5a5a', 'BOOTED — pay $85 to release', 'Tap to pay now (adds 1 hour)');
    if (pk && pk.spot.type === 'meter') { const left = pk.spot.paidUntil - now; h += row('none', '🅿️', left > 0 ? '#1f9a4a' : '#c4161c', left > 0 ? `Meter paid until ${fmtTime(pk.spot.paidUntil % 24)}` : 'Meter EXPIRED', `Ybor curb space · $${pk.spot.rate}/hr · boot after expiry, tow ~1 hr later`) + [1, 2, 3].map(n => row('meter', '+' + n, '#1f9a4a', `Add ${n} hour${n > 1 ? 's' : ''}`, fmtMoney(n * pk.spot.rate), `data-h="${n}"`)).join(''); }
    else if (pk) h += row('none', '🅿️', '#1f9a4a', `Parked · ${pk.spot.type === 'permit' ? 'PERMIT ONLY ⚠️' : pk.spot.zone === 'beach' ? 'Pier 60 lot' : 'free space'}`, pk.spot.zone === 'beach' ? (LIFE.beachPaid === G.day ? 'Paid for today ✓' : `Unpaid — ${fmtMoney(lifeBeachRate())} flat`) : 'No meter here');
    else if (!LIFE.impound) h += row('none', '🚗', '#333', 'Not parked in a marked space', 'Ybor: line up in a curb space & stop to park. Beach: Pier 60 lot.');
    if (lifeZone(player.pos) === 'beach' || (pk && pk.spot.zone === 'beach')) h += row('beach', '🏖️', '#4da3ff', `Pay Pier 60 lot · ${fmtMoney(lifeBeachRate())}`, LIFE.beachPaid === G.day ? 'Paid for today ✓' : 'Flat daily rate (Sat $40 · Sun $30)');
    h += `<div style="font-size:12px;opacity:.75;margin-top:10px">Tip: on Friday nights Ybor curb spaces fill up fast — glowing green spaces are open.</div>`;
    b.innerHTML = h; return true;
  }
  if (screen === 'socials') {
    const ph = G.photos[0];
    b.innerHTML = title('@undrayped') + `<div style="text-align:center;margin:6px 0 10px"><div style="font-size:30px;font-weight:800">${LIFE.followers.toLocaleString()}</div><small>followers · fame ${Math.floor(G.fame)}</small></div>`
      + (ph ? `<img src="${ph.url}" style="width:100%;border-radius:12px;margin-bottom:6px">` : '<small>No photos yet — press 2 for the Nikon.</small>')
      + row('post', '📲', '#c13584', 'Post latest photo', ph ? `${ph.place} · ${ph.time}` : 'Take a photo first')
      + row('none', '💼', '#4da3ff', `${LIFE.toEdit.length} shoot${LIFE.toEdit.length === 1 ? '' : 's'} waiting to edit`, 'Edit & deliver at your home workstation');
    return true;
  }
  return false;
}
function lifePhoneClick(d) {
  const a = d.life;
  if (a === 'mode') { toggleLifeMode(); phoneShow('tonight', true); }
  else if (a === 'ev') { const p = placeById(d.id); if (p) { setWaypoint(p.door.x, p.door.z, p.name); notify('GPS', `Route set to ${p.name}.`); } }
  else if (a === 'bk') { const q = LIFE.bookings[+d.i], p = q.kind === 'gig' ? placeById(q.club) : { name: q.place, door: { x: q.x, z: q.z } }; if (p) { setWaypoint(p.door.x, p.door.z, p.name); notify('GPS', `Route set to ${p.name}.`); } }
  else if (a === 'booth') { if (LIFE.booth !== nightKey() && pay(150, 'the VIP booth')) { LIFE.booth = nightKey(); G.fame += 2; lifeMood(6); LIFE.night && LIFE.night.events.add('VIP booth'); notify('VIP Booth 🍾', 'Reserved for tonight — skip the line at any Ybor club, then grab a club couch for bottle service.', '#d4a017'); } phoneShow('tonight', true); }
  else if (a === 'xl') { LIFE.xl = !LIFE.xl; phoneShow('waymo', true); }
  else if (a === 'ride') { const p = LIFE.wdests[+d.i]; closePhone(); requestWaymo(p, !!LIFE.xl); }
  else if (a === 'cancel') { if (LIFE.waymo && LIFE.waymo.waymo.phase === 'wait') { despawnWaymo(); clearWaypoint(); notify('Waymo', 'Ride cancelled.', '#4da3ff'); } phoneShow('waymo', true); }
  else if (a === 'meter') { payMeter(+d.h); phoneShow('park', true); }
  else if (a === 'boot') { payBoot(); phoneShow('park', true); }
  else if (a === 'impound') { setWaypoint(HOME.impound.office.x, HOME.impound.office.z, 'Bay City Impound'); closePhone(); }
  else if (a === 'beach') { lifeAct('paybeach'); phoneShow('park', true); }
  else if (a === 'post') { postSocial(); phoneShow('socials', true); }
  else if (a === 'flyers') { closePhone(); startFlyers(); } else if (a === 'scout') { closePhone(); startScouting(); } else if (a === 'wing') { closePhone(); startWingman(); }
}
