
/* =====================================================================================
   17. DIALOGUE + MINI-GAMES (GDD): trivia · bingo · bowling · 301 darts · 8-ball · dance
       rhythm · beach & pool volleyball · cornhole · field sobriety (walk-and-turn, gaze)
       wingman dual-meter · shoot lighting · photo edit
   ===================================================================================== */
const DLG = { open: false, queue: Promise.resolve(), cur: null };
/** Timed multiple-choice dialogue. Resolves the chosen index (or -1 on timeout). */
function dialog(o) {
  const run = () => new Promise(res => {
    DLG.open = true; DLG.prevUi = G.ui === 'dlg' ? null : G.ui; G.ui = 'dlg'; unlockPointer();
    const el = $('dlg'); el.classList.remove('hidden'); $('dlgWho').textContent = o.who || ''; $('dlgText').textContent = o.text || '';
    $('dlgMeter').style.display = o.meter !== undefined ? '' : 'none'; if (o.meter !== undefined) $('dlgMeter').firstElementChild.style.width = clamp(o.meter, 0, 100) + '%';
    const ch = $('dlgChoices'); ch.innerHTML = (o.choices || []).map((c, i) => `<button class="dlgC" data-i="${i}"><b>${i + 1}</b> ${c}</button>`).join('');
    const timer = o.timer || 0, t0 = performance.now(); let done = false;
    const finish = i => { if (done) return; done = true; DLG.open = false; el.classList.add('hidden'); clearInterval(iv); if (G.ui === 'dlg') G.ui = DLG.prevUi || null; if (!G.ui) lockPointer(); DLG.cur = null; res(i); };
    DLG.cur = { finish, n: (o.choices || []).length };
    ch.onclick = e => { const b = e.target.closest('.dlgC'); if (b) { AUDIO.tap(); finish(+b.dataset.i); } };
    const iv = setInterval(() => { if (!timer) { $('dlgTimer').style.display = 'none'; return; } $('dlgTimer').style.display = ''; const k = 1 - (performance.now() - t0) / 1000 / timer; $('dlgTimer').firstElementChild.style.width = Math.max(0, k * 100) + '%'; if (k <= 0) finish(-1); }, 50);
    if (o.arche) lifeVoice(o.text, o.arche);
  });
  const p = DLG.queue.then(run); DLG.queue = p.catch(() => { }); return p;
}
function dialogLine(who, arche, text) { notify(who, text, '#4fd8e8'); lifeVoice(text, arche); }
UIX.dlg = { keys: P => { if (!DLG.cur) return; for (let i = 0; i < DLG.cur.n; i++) if (P('Digit' + (i + 1)) || P('Numpad' + (i + 1))) { AUDIO.tap(); DLG.cur.finish(i); return; } }, esc: () => { if (DLG.cur) DLG.cur.finish(-1); } };

/* ---------- mini-game host ---------- */
const MG = { active: null, blur: 0, res: null, W: 800, H: 500 };
const MG_FEES = { trivia: 5, bingo: 5, bowling: 6, skee: 2, hoops: 2, claw: 2, arcade: 1, hockey: 2, pong: 5 };
const BET_GAMES = ['darts', 'cricket', 'eightball', 'shuffle', 'pong', 'connect4', 'hockey', 'jenga'];
function runMiniGame(id, opts = {}) {
  return new Promise(res => {
    const f = MINIGAMES[id]; if (!f || MG.active) { res(null); return; }
    MG.prevUi = G.ui; G.ui = 'mg'; unlockPointer(); MG.blur = 0; MG.t = 0; MG.res = res; MG.held = {}; MG.ptr = null;
    const g = f(opts); MG.active = g; $('mg').classList.remove('hidden'); $('mgTitle').textContent = g.title; $('mgHelp').innerHTML = g.help || ''; $('mgClose').style.visibility = g.noQuit ? 'hidden' : ''; $('mgBtns').innerHTML = (g.buttons || []).map(b => `<button class="mgB" data-k="${b[0]}">${b[1]}</button>`).join('');
    mgResize(); if (player.mode === 'foot' && g.dance) { player.h.anim.mode = 'dance'; player.h.anim.style = 1; }
  });
}
function endMiniGame(result) { const g = MG.active; if (!g) return; MG.active = null; if (g.cleanup) try { g.cleanup(); } catch (e) { /* ignore */ } $('mg').classList.add('hidden'); MG.blur = 0; if (G.ui === 'mg') G.ui = MG.prevUi && MG.prevUi !== 'mg' ? MG.prevUi : null; if (!G.ui) lockPointer(); if (player.mode === 'foot') player.h.anim.mode = 'loco'; const r = MG.res; MG.res = null; if (r) r(result); }
function mgResize() { const c = $('mgCanvas'), r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.max(100, r.width) * dpr; c.height = Math.max(60, r.height) * dpr; MG.sx = c.width / MG.W; MG.sy = c.height / MG.H; MG.k = Math.min(MG.sx, MG.sy); MG.ox = (c.width - MG.W * MG.k) / 2; MG.oy = (c.height - MG.H * MG.k) / 2; }
MG.tick = dt => { const g = MG.active; if (!g) return; MG.t += dt; g.update && g.update(dt); const c = $('mgCanvas'), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#07070d'; x.fillRect(0, 0, c.width, c.height); x.setTransform(MG.k, 0, 0, MG.k, MG.ox, MG.oy); x.save(); g.draw(x); x.restore(); };
UIX.mg = { keys: P => { const g = MG.active; if (!g || !g.key) return; for (const k of ['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'KeyH', 'KeyP', 'KeyC', 'KeyR']) if (P(k)) g.key(k); }, esc: () => { const g = MG.active; if (g && g.noQuit) return; endMiniGame(g && g.quitResult !== undefined ? g.quitResult : null); } };
function mgPtr(e, type) { const c = $('mgCanvas'), r = c.getBoundingClientRect(), dpr = c.width / r.width, x = ((e.clientX - r.left) * dpr - MG.ox) / MG.k, y = ((e.clientY - r.top) * dpr - MG.oy) / MG.k; MG.ptr = { x, y, down: type === 'down' ? true : type === 'up' ? false : MG.ptr && MG.ptr.down }; const g = MG.active; if (g && g.pointer) g.pointer(type, x, y); }
const held = k => !!(INPUT.keys[k] || MG.held[k]);
// drawing helpers
function T(x, s, px, py, size = 20, col = '#fff', align = 'center', w = 800) { x.fillStyle = col; x.font = `700 ${size}px "Segoe UI", Arial, sans-serif`; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, px, py, w); }
function wrapT(x, s, px, py, w, size, col) { x.font = `700 ${size}px "Segoe UI", Arial`; const words = s.split(' '); let line = '', y = py; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > w && line) { T(x, line, px, y, size, col); line = wd; y += size * 1.3; } else line = t; } T(x, line, px, y, size, col); }
function RR(x, px, py, w, h, r, fill, stroke) { x.beginPath(); x.roundRect ? x.roundRect(px, py, w, h, r) : x.rect(px, py, w, h); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } }
const jit = s => (Math.sin(MG.t * 7.3) + Math.sin(MG.t * 3.1 + 1)) * s;
function scramble(s) { if (LIFE.buzz < 65 || Math.floor(MG.t * 2) % 3) return s; const a = [...s]; for (let k = 0; k < 2; k++) { const i = Math.floor(Math.random() * (a.length - 1)); [a[i], a[i + 1]] = [a[i + 1], a[i]]; } return a.join(''); }
/** Launch a game from the world with fees, bets and rewards. */
async function startMiniGame(id, opts = {}) {
  if (G.ui && G.ui !== 'photo') return; if (player.mode !== 'foot') return;
  if (id === 'darts') { const m = await dialog({ who: 'Big Mike · Regular', arche: 'local', text: 'What are we playing?', choices: ['301 — race to zero', 'Cricket — close 15 through 20 and the bull'] }); if (m < 0) return; if (m === 1) id = 'cricket'; }
  if (id === 'trivia') opts.night = !!(lifeEventNow() && lifeEventNow().where === 'alehouse' && G.interiorDef && G.interiorDef.id === 'alehouse');
  let bet = 0; if (BET_GAMES.includes(id)) { const who = id === 'darts' || id === 'cricket' ? 'Big Mike · Regular' : id === 'eightball' ? 'Tina “Two-Rail” · Regular' : `${rivalName(id)} · Challenger`; const i = await dialog({ who, arche: 'local', text: `${lifeDow() === 4 && (id === 'darts' || id === 'cricket' || id === 'eightball') ? 'Thursday crowd’s here. ' : ''}Side bet?`, choices: ['$10', '$25', '$50', 'Just for fun'] }); if (i < 0) return; bet = [10, 25, 50, 0][i]; if (bet && !pay(bet, 'the side bet')) return; }
  if (MG_FEES[id] && !pay(MG_FEES[id], 'the game')) { if (bet) G.money += bet; return; }
  const r = await runMiniGame(id, opts); if (!r) { if (bet) G.money += bet; return; }
  if (id === 'trivia' && opts.night) LIFE.night && LIFE.night.events.add('Trivia Night');
  const ev = lifeEventNow(), bonus = ev && placeById(ev.where) && Math.hypot(player.pos.x - placeById(ev.where).door.x, player.pos.z - placeById(ev.where).door.z) < 80 ? 1.5 : 1;
  if (r.tickets) { G.tickets = (G.tickets || 0) + r.tickets; notifyQuick(`🎟 +${r.tickets} tickets (${G.tickets})`); }
  if (r.plush) { G.plush = (G.plush || []).concat(r.plush); }
  if (r.win) { LIFE.night && LIFE.night.wins++; if (bet) { G.money += bet * 2; notify('Side Bet Won 💵', `+${fmtMoney(bet)} from the regular.`, '#3dff7a'); } if (r.prize) { G.money += r.prize; AUDIO.cash(); } lifeMood((r.mood || 10) * bonus); G.fame += r.fame || 0.5; AUDIO.cheer(0.5); LIFE.night && LIFE.night.events.add(`Won ${MINI_NAMES[id]}`); }
  else { lifeMood((r.mood ?? -3) * (r.mood > 0 ? bonus : 1)); if (bet) notify('Side Bet Lost', `-${fmtMoney(bet)}. Run it back?`, '#ffb347'); }
  if (id === 'bowling' && lifeDow() === 3 && r.win && LIFE.scout) notify('Ladies Night ✨', 'Your strike got attention — someone photogenic is watching. Go say hi (E).', '#ff7ab8');
}
const MINI_NAMES = { pong: 'Beer Pong', shuffle: 'Shuffleboard', hockey: 'Air Hockey', skee: 'Skee-Ball', hoops: 'Pop-A-Shot', claw: 'the Claw Machine', jenga: 'Giant Jenga', connect4: 'Connect Four', cricket: 'Cricket Darts', arcade: 'the Arcade', trivia: 'Bar Trivia', bingo: 'Bingo', bowling: 'Bowling', darts: 'Darts', eightball: '8-Ball', dance: 'Dance-Off', volleyball: 'Beach Volleyball', poolvolley: 'Pool Volleyball', cornhole: 'Cornhole' };
function mgResult(win, title, sub, data = {}) { const g = MG.active; if (!g || g.over) return; g.over = { win, title, sub, t: 0, data }; }
function drawOver(x) { const o = MG.active.over; if (!o) return false; o.t += 1 / 60; x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(0, 0, 800, 500); T(x, o.title, 400, 210, 46, o.win ? '#3dff7a' : '#ff6b6b'); T(x, o.sub, 400, 268, 20, '#fff'); T(x, 'Press SPACE / tap to continue', 400, 330, 15, '#aaa'); return true; }
function overKey(g) { if (g.over && g.over.t > 0.6) { endMiniGame({ win: g.over.win, ...g.over.data }); return true; } return !!g.over; }

/* ---------- 1. BAR TRIVIA ---------- */
const TRIVIA = [['Ybor City was founded as a cigar-making town in which year?', ['1886', '1912', '1923', '1848'], 0], ['Tampa’s Gasparilla festival celebrates a legendary…', ['Pirate', 'Cigar baron', 'General', 'Astronaut'], 0], ['Tampa Bay’s NHL team?', ['Lightning', 'Panthers', 'Storm', 'Rays'], 0],
  ['Which bridge carries I-275 across Old Tampa Bay?', ['Howard Frankland', 'Sunshine Skyway', 'Gandy', 'Courtney Campbell'], 0], ['Clearwater Beach’s famous pier is Pier…', ['60', '19', '99', '7'], 0], ['The Tampa-style Cuban sandwich adds what that Miami’s usually doesn’t?', ['Genoa salami', 'Turkey', 'Chorizo', 'Bacon'], 0],
  ['Florida’s official state beverage?', ['Orange juice', 'Sweet tea', 'Coffee', 'Lemonade'], 0], ['Who released “Thriller” (1982)?', ['Michael Jackson', 'Prince', 'Madonna', 'Whitney Houston'], 0], ['Hip-hop was born in the 1970s in which NYC borough?', ['The Bronx', 'Brooklyn', 'Queens', 'Manhattan'], 0],
  ['Afrobeats star behind “Essence” (2020)?', ['Wizkid', 'Burna Boy', 'Davido', 'Rema'], 0], ['The Roland TR-808 is a classic…', ['Drum machine', 'Turntable', 'Synth pad', 'Microphone'], 0], ['Typical house-music tempo?', ['120–128 BPM', '60–70 BPM', '160–175 BPM', '90–95 BPM'], 0],
  ['Who sang “No Scrubs”?', ['TLC', 'Destiny’s Child', 'SWV', 'En Vogue'], 0], ['Techno’s birthplace is usually credited to…', ['Detroit', 'Chicago', 'Berlin', 'London'], 0], ['The Lightning won back-to-back Stanley Cups in…', ['2020 & 2021', '2004 & 2005', '2015 & 2016', '2010 & 2011'], 0],
  ['Who quarterbacked the Bucs to the Super Bowl LV title?', ['Tom Brady', 'Jameis Winston', 'Brad Johnson', 'Baker Mayfield'], 0], ['A “lector” in Ybor cigar factories would…', ['Read aloud to rollers', 'Inspect leaves', 'Run the payroll', 'Sweep floors'], 0], ['Ybor City’s free-roaming famous residents are…', ['Chickens', 'Peacocks', 'Iguanas', 'Cats'], 0],
  ['DJ term for blending two tracks’ tempos?', ['Beatmatching', 'Sampling', 'Looping', 'Mastering'], 0], ['R&B singer behind “Love On Top”?', ['Beyoncé', 'Rihanna', 'Ciara', 'Keyshia Cole'], 0]];
const MINIGAMES = {};
MINIGAMES.trivia = () => {
  const qs = [...TRIVIA].sort(() => Math.random() - 0.5).slice(0, 8).map(([q, a, c]) => { const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5); return { q, a: order.map(i => a[i]), c: order.indexOf(c) }; });
  const g = { title: lifeDow() === 1 ? 'BAR TRIVIA · Hospitality Night' : 'BAR TRIVIA', help: 'Press 1–4 or tap an answer · 12 seconds each', i: 0, t: 12, score: 0, pick: -1, rev: 0, rival: 3 + Math.floor(Math.random() * 4), buttons: [['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4']] };
  const answer = k => { if (g.rev > 0 || g.over) return; g.pick = k; g.rev = 1.3; if (k === qs[g.i].c) { g.score++; AUDIO.click(0.12, 1500); } else AUDIO.click(0.12, 300); };
  g.update = dt => { if (g.over) return; if (g.rev > 0) { g.rev -= dt; if (g.rev <= 0) { g.i++; g.t = 12 + (LIFE.buzz >= 25 && LIFE.buzz < 65 ? 1.5 : 0); g.pick = -1; if (g.i >= qs.length) { const win = g.score > g.rival; mgResult(win, win ? '1ST PLACE! 🏆' : `${g.score} vs ${g.rival} — so close`, win ? `${g.score}/8 · $50 bar tab + you networked with the bartenders` : 'Team “Quizteama Aguilera” took it', { prize: win ? 50 : 0, mood: win ? 15 : 4, fame: win ? 1 : 0 }); } } } else { g.t -= dt; if (g.t <= 0) answer(-1); } };
  g.draw = x => { const Q = qs[Math.min(g.i, qs.length - 1)]; T(x, `Question ${Math.min(g.i + 1, 8)} / 8`, 400, 34, 16, '#4fd8e8'); T(x, `You ${g.score}  ·  Rival team ${Math.min(g.rival, g.i)}`, 400, 60, 14, '#aaa'); wrapT(x, scramble(Q.q), 400 + jit(LIFE.buzz > 64 ? 3 : 0), 115, 700, 24, '#fff');
    Q.a.forEach((a, k) => { const bx = 70 + (k % 2) * 340, by = 190 + Math.floor(k / 2) * 110; const col = g.rev > 0 ? (k === Q.c ? '#1f7a3a' : k === g.pick ? '#7a1f1f' : '#1a1a2a') : '#1a1a2a'; RR(x, bx, by, 320, 90, 14, col, '#4fd8e8'); T(x, `${k + 1}`, bx + 28, by + 45, 22, '#ffd166'); T(x, scramble(a), bx + 175, by + 45 + jit(LIFE.buzz > 64 ? 2 : 0), 20, '#fff', 'center', 260); });
    RR(x, 100, 430, 600, 10, 5, '#222'); RR(x, 100, 430, 600 * clamp(g.t / 12, 0, 1), 10, 5, g.t < 4 ? '#ff5a5a' : '#ffd166'); drawOver(x); };
  g.key = k => { if (overKey(g)) return; const m = k.match(/Digit([1-4])/); if (m) answer(+m[1] - 1); };
  g.pointer = (t, px, py) => { if (t !== 'down') return; if (overKey(g)) return; for (let k = 0; k < 4; k++) { const bx = 70 + (k % 2) * 340, by = 190 + Math.floor(k / 2) * 110; if (px > bx && px < bx + 320 && py > by && py < by + 90) answer(k); } };
  return g;
};
/* ---------- 2. SPEED BINGO ---------- */
MINIGAMES.bingo = () => {
  const col = c => { const s = []; while (s.length < 5) { const n = 1 + c * 15 + Math.floor(Math.random() * 15); if (!s.includes(n)) s.push(n); } return s; };
  const card = [0, 1, 2, 3, 4].map(col), daub = card.map((c, i) => c.map((_, j) => i === 2 && j === 2)), pool = [...Array(75).keys()].map(i => i + 1).sort(() => Math.random() - 0.5);
  const g = { title: lifeDow() === 2 ? 'SPEED BINGO · Bingo Night' : 'SPEED BINGO', help: 'Tap / click matching numbers fast. Buzz makes the board spin and blur.', called: [], t: 1.5, npcAt: 26 + Math.floor(Math.random() * 12) };
  const cell = (i, j) => [235 + i * 66, 150 + j * 62];
  const bingo = () => { const L = []; for (let i = 0; i < 5; i++) { L.push([0, 1, 2, 3, 4].every(j => daub[i][j]), [0, 1, 2, 3, 4].every(j => daub[j][i])); } L.push([0, 1, 2, 3, 4].every(k => daub[k][k]), [0, 1, 2, 3, 4].every(k => daub[k][4 - k])); return L.some(Boolean); };
  g.update = dt => { if (g.over) return; MG.blur = LIFE.buzz / 100 * 1.6; g.t -= dt; const rate = clamp(2.2 - LIFE.buzz / 120, 1.4, 2.4); if (g.t <= 0) { g.t = rate; const n = pool.pop(); g.called.push(n); AUDIO.click(0.08, 900); if (g.called.length >= g.npcAt) mgResult(false, 'BINGO! …from table 6', 'Somebody else daubed faster', { mood: 3 }); } };
  g.draw = x => { const rot = Math.sin(MG.t * 0.7) * LIFE.buzz / 100 * 0.35, last = g.called[g.called.length - 1];
    T(x, last ? `${'BINGO'[Math.floor((last - 1) / 15)]}-${last}` : '…', 120, 120, 54, '#ffd166'); T(x, 'NOW CALLING', 120, 70, 14, '#aaa'); T(x, g.called.slice(-8, -1).reverse().join('  '), 120, 175, 13, '#888', 'center', 200);
    x.save(); x.translate(400, 290); x.rotate(rot); x.translate(-400, -290);
    'BINGO'.split('').forEach((L, i) => T(x, L, cell(i, 0)[0] + 30, 120, 28, '#4fd8e8'));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const [cx, cy] = cell(i, j), free = i === 2 && j === 2; RR(x, cx, cy, 60, 56, 8, daub[i][j] ? '#ff3e9a' : '#f4efe2'); T(x, free ? 'FREE' : String(card[i][j]), cx + 30, cy + 28, free ? 14 : 22, daub[i][j] ? '#fff' : '#222'); }
    x.restore(); T(x, `Calls: ${g.called.length}`, 680, 120, 16, '#aaa'); drawOver(x); };
  g.pointer = (t, px, py) => { if (t !== 'down') return; if (overKey(g)) return; const rot = Math.sin(MG.t * 0.7) * LIFE.buzz / 100 * 0.35, c = Math.cos(-rot), s = Math.sin(-rot), dx = px - 400, dy = py - 290, qx = 400 + dx * c - dy * s, qy = 290 + dx * s + dy * c;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const [cx, cy] = cell(i, j); if (qx > cx && qx < cx + 60 && qy > cy && qy < cy + 56) { if (g.called.includes(card[i][j]) && !daub[i][j]) { daub[i][j] = true; AUDIO.click(0.12, 1400); if (bingo()) mgResult(true, 'BINGO!! 🎉', `${g.called.length} calls · $60 prize`, { prize: 60, mood: 12 }); } else AUDIO.click(0.1, 200); } } };
  g.key = k => { overKey(g); }; return g;
};
/* ---------- 3. BOWLING (physics) ---------- */
MINIGAMES.bowling = () => {
  const LX0 = 300, LX1 = 500, pinsAt = () => { const p = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) p.push({ x: 400 + (k - r / 2) * 26, y: 110 - r * 22, vx: 0, vy: 0, down: false, x0: 0, y0: 0 }); p.forEach(q => { q.x0 = q.x; q.y0 = q.y; }); return p; };
  const g = { title: lifeDow() === 3 ? 'BOWLING · Ladies Night' : 'BOWLING', help: '←/→ position · ↑/↓ angle · SPACE: power, then spin · 5 frames', phase: 'aim', bx: 400, ang: 0, pow: 0, spin: 0, osc: 0, frame: 1, roll: 1, pins: pinsAt(), ball: null, total: 0, frames: [], t: 0, buttons: [['ArrowLeft', '◀'], ['ArrowUp', '↺'], ['Space', 'ROLL'], ['ArrowDown', '↻'], ['ArrowRight', '▶']] };
  const standing = () => g.pins.filter(p => !p.down).length;
  g.update = dt => { if (g.over) return; const w = aimWobble();
    if (g.phase === 'aim') { if (held('ArrowLeft') || held('KeyA')) g.bx = clamp(g.bx - 90 * dt, LX0 + 14, LX1 - 14); if (held('ArrowRight') || held('KeyD')) g.bx = clamp(g.bx + 90 * dt, LX0 + 14, LX1 - 14); if (held('ArrowUp') || held('KeyW')) g.ang = clamp(g.ang - 0.25 * dt, -0.14, 0.14); if (held('ArrowDown') || held('KeyS')) g.ang = clamp(g.ang + 0.25 * dt, -0.14, 0.14); }
    if (g.phase === 'power' || g.phase === 'spin') g.osc += dt * (g.phase === 'power' ? 1.6 : 2.2);
    if (g.phase === 'roll') { const b = g.ball; g.t += dt; for (let s = 0; s < 4; s++) { const h = dt / 4; if (!b.gutter) { b.vx += g.spin * 60 * h * (b.y < 300 ? 1 : 0.2); b.x += b.vx * h; } b.y += b.vy * h; if (!b.gutter && (b.x < LX0 + 11 || b.x > LX1 - 11)) { b.gutter = true; b.x = b.x < 400 ? LX0 - 6 : LX1 + 6; }
        if (!b.gutter) for (const p of g.pins) { const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy); if (d < 18 && d > 0) { const nx = dx / d, ny = dy / d, rel = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny; if (rel > 0) { p.vx += nx * rel * 1.5; p.vy += ny * rel * 1.5; b.vx -= nx * rel * 0.25; b.vy -= ny * rel * 0.25; AUDIO.click(0.06, 600); } } }
        for (const p of g.pins) { p.x += p.vx * h; p.y += p.vy * h; p.vx *= 0.995; p.vy *= 0.995; for (const q of g.pins) { if (q === p) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < 14 && d > 0) { const nx = dx / d, ny = dy / d, rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; if (rel > 0) { q.vx += nx * rel * 0.9; q.vy += ny * rel * 0.9; p.vx -= nx * rel * 0.5; p.vy -= ny * rel * 0.5; } } } if (Math.hypot(p.x - p.x0, p.y - p.y0) > 7) p.down = true; } }
      if (g.t > 3.2 || (b.y < -30 && g.pins.every(p => Math.hypot(p.vx, p.vy) < 4))) settle(); } };
  const settle = () => { const was = g.roll === 1 ? 10 : g.rollStart, knocked = was - standing(); g.frames.push(knocked); g.total += knocked;
    if (g.roll === 1 && standing() === 0) { g.msg = 'STRIKE! ⚡'; g.total += 10; AUDIO.cheer(0.4); nextFrame(); } else if (g.roll === 2) { if (standing() === 0) { g.msg = 'SPARE!'; g.total += 5; } else g.msg = `${10 - standing()} pins`; nextFrame(); } else { g.roll = 2; g.rollStart = standing(); g.msg = `${knocked} down — pick up the spare`; g.pins.forEach(p => { if (p.down) p.y = -100; }); reset(); } };
  const reset = () => { g.phase = 'aim'; g.ball = null; g.t = 0; g.pins.forEach(p => { p.vx = p.vy = 0; }); };
  const nextFrame = () => { g.frame++; g.roll = 1; g.pins = pinsAt(); reset(); if (g.frame > 5) { const win = g.total >= 60; mgResult(win, win ? `${g.total} — SOLID GAME 🎳` : `${g.total} points`, win ? 'Ladies-night crowd is cheering' : 'Gutter balls happen to the best of us', { mood: win ? 10 : 3, fame: win ? 1 : 0 }); } };
  g.key = k => { if (overKey(g)) return; if (k !== 'Space') return;
    if (g.phase === 'aim') { g.phase = 'power'; g.osc = 0; } else if (g.phase === 'power') { g.pow = 0.45 + 0.55 * Math.abs(Math.sin(g.osc * Math.PI)); g.phase = 'spin'; g.osc = 0; }
    else if (g.phase === 'spin') { g.spin = Math.sin(g.osc * Math.PI) * 1.0; const err = (Math.random() - 0.5) * 0.08 * aimWobble(); const sp = 380 + g.pow * 420; g.ball = { x: g.bx, y: 470, vx: Math.sin(g.ang + err) * sp, vy: -Math.cos(g.ang + err) * sp }; g.phase = 'roll'; g.t = 0; AUDIO.whoosh(0.4); } };
  g.pointer = (t) => { if (t === 'down') g.key('Space'); };
  g.draw = x => { RR(x, LX0 - 18, 0, 236, 500, 0, '#3a2a1a'); RR(x, LX0, 0, 200, 500, 0, '#d8a86a'); for (let i = 0; i < 7; i++) { x.fillStyle = '#7a4a20'; x.beginPath(); x.moveTo(330 + i * 23, 360); x.lineTo(324 + i * 23, 372); x.lineTo(336 + i * 23, 372); x.fill(); } x.fillStyle = '#c33'; x.fillRect(LX0, 452, 200, 3);
    for (const p of g.pins) if (p.y > -50) { x.fillStyle = p.down ? '#aaa' : '#fff'; x.beginPath(); x.arc(p.x, p.y, 7, 0, TAU); x.fill(); x.fillStyle = '#c33'; x.fillRect(p.x - 5, p.y - 1, 10, 2); }
    if (g.ball) { x.fillStyle = '#2a2aff'; x.beginPath(); x.arc(g.ball.x, g.ball.y, 11, 0, TAU); x.fill(); } else { x.fillStyle = '#2a2aff'; x.beginPath(); x.arc(g.bx, 470, 11, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.6)'; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(g.bx, 470); x.lineTo(g.bx + Math.sin(g.ang) * 380, 470 - Math.cos(g.ang) * 380); x.stroke(); x.setLineDash([]); }
    const meter = (lbl, v, y, c) => { T(x, lbl, 100, y - 16, 14, '#aaa'); RR(x, 40, y, 120, 14, 7, '#222'); RR(x, 40, y, 120 * v, 14, 7, c); };
    if (g.phase === 'power') meter('POWER', Math.abs(Math.sin(g.osc * Math.PI)), 260, '#ffd166'); if (g.phase === 'spin') { meter('SPIN (hook)', (Math.sin(g.osc * Math.PI) + 1) / 2, 320, '#ff3e9a'); }
    T(x, `FRAME ${Math.min(g.frame, 5)}/5 · ROLL ${g.roll}`, 660, 60, 16, '#4fd8e8'); T(x, `SCORE ${g.total}`, 660, 100, 28, '#fff'); if (g.msg) T(x, g.msg, 660, 150, 16, '#ffd166', 'center', 240); T(x, g.phase === 'aim' ? 'Line it up, then SPACE' : g.phase === 'roll' ? '' : 'SPACE to lock', 100, 420, 13, '#aaa', 'center', 180); drawOver(x); };
  return g;
};
/* ---------- 4. 301 DARTS ---------- */
const DART_SEG = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
function dartScore(dx, dy, R) { const r = Math.hypot(dx, dy) / R; if (r > 1) return 0; if (r < 0.035) return 50; if (r < 0.08) return 25; const a = (Math.atan2(dx, -dy) / TAU * 20 + 20.5) % 20, n = DART_SEG[Math.floor(a)]; return r > 0.95 ? n * 2 : r > 0.58 && r < 0.63 ? n * 3 : n; }
function dartAimFor(rem) { if (rem > 60) return [0, -0.6]; if (rem === 50) return [0, 0]; const n = rem <= 20 ? rem : rem % 3 === 0 && rem / 3 <= 20 ? rem / 3 : rem <= 40 && rem % 2 === 0 ? rem / 2 : Math.min(20, rem - 1); const ring = rem <= 20 ? 0.78 : rem % 3 === 0 && rem / 3 <= 20 ? 0.605 : rem % 2 === 0 ? 0.975 : 0.78; const i = DART_SEG.indexOf(n), a = i / 20 * TAU; return [Math.sin(a) * ring, -Math.cos(a) * ring]; }
MINIGAMES.darts = () => {
  const R = 190, CX = 400, CY = 255, g = { title: lifeDow() === 4 ? '301 DARTS · Thursday Night' : '301 DARTS', help: 'Aim with mouse / arrows · click or SPACE to throw · 3 darts a turn · first to 0 (bust = turn void)', me: 301, npc: 301, turn: 'me', darts: [], n: 0, start: 301, ax: CX, ay: CY - 100, wait: 0, log: '', buttons: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['Space', 'THROW'], ['ArrowDown', '▼'], ['ArrowRight', '▶']] };
  const throwAt = (tx, ty, who) => { const s = dartScore(tx - CX, ty - CY, R); g.darts.push({ x: tx, y: ty, who }); AUDIO.click(0.12, 700); const key = who === 'me' ? 'me' : 'npc'; const left = g[key] - s;
    if (left < 0) { g[key] = g.start; g.log = `${who === 'me' ? 'You' : 'Big Mike'} BUST!`; g.n = 3; } else { g[key] = left; g.log = `${who === 'me' ? 'You' : 'Big Mike'} hit ${s}`; g.n++; }
    if (g[key] === 0) mgResult(who === 'me', who === 'me' ? 'CHECKED OUT! 🎯' : 'Big Mike checks out', who === 'me' ? 'The regulars buy you a round' : 'He’s been throwing here since 1998', { mood: who === 'me' ? 8 : -3, fame: 0.5 }); };
  g.update = dt => { if (g.over) return; const w = aimWobble() * 14; const ox = Math.sin(MG.t * 2.3) * w + Math.sin(MG.t * 5.1) * w * 0.4, oy = Math.cos(MG.t * 1.9) * w + Math.sin(MG.t * 4.3) * w * 0.4; g.rx = g.ax + ox; g.ry = g.ay + oy;
    if (g.turn === 'me') { const sp = 160; if (held('ArrowLeft') || held('KeyA')) g.ax -= sp * dt; if (held('ArrowRight') || held('KeyD')) g.ax += sp * dt; if (held('ArrowUp') || held('KeyW')) g.ay -= sp * dt; if (held('ArrowDown') || held('KeyS')) g.ay += sp * dt; if (g.n >= 3) { g.turn = 'npc'; g.n = 0; g.start = g.npc; g.wait = 1.2; } }
    else { g.wait -= dt; if (g.wait <= 0) { if (g.n >= 3) { g.turn = 'me'; g.n = 0; g.start = g.me; g.darts = []; return; } const [ax, ay] = dartAimFor(g.npc), sk = 0.1; throwAt(CX + (ax + (Math.random() - 0.5) * sk * 2) * R, CY + (ay + (Math.random() - 0.5) * sk * 2) * R, 'npc'); g.wait = 0.9; } } };
  g.key = k => { if (overKey(g)) return; if (k === 'Space' && g.turn === 'me' && g.n < 3) throwAt(g.rx + (Math.random() - 0.5) * 6, g.ry + (Math.random() - 0.5) * 6, 'me'); };
  g.pointer = (t, px, py) => { if (g.over) { if (t === 'down') overKey(g); return; } if (g.turn !== 'me') return; g.ax = px; g.ay = py; if (t === 'up' && g.n < 3) throwAt(g.rx, g.ry, 'me'); };
  g.draw = x => { for (let i = 0; i < 20; i++) { const a0 = (i - 0.5) / 20 * TAU - Math.PI / 2, a1 = (i + 0.5) / 20 * TAU - Math.PI / 2; for (const [r0, r1, c] of [[0.08, 0.58, i % 2 ? '#f2e6c8' : '#151515'], [0.58, 0.63, i % 2 ? '#1f8a3a' : '#c41e1e'], [0.63, 0.95, i % 2 ? '#f2e6c8' : '#151515'], [0.95, 1, i % 2 ? '#1f8a3a' : '#c41e1e']]) { x.beginPath(); x.arc(CX, CY, R * r1, a0, a1); x.arc(CX, CY, R * r0, a1, a0, true); x.fillStyle = c; x.fill(); }
      T(x, String(DART_SEG[i]), CX + Math.cos((i / 20) * TAU - Math.PI / 2) * R * 1.1, CY + Math.sin((i / 20) * TAU - Math.PI / 2) * R * 1.1, 14, '#fff'); }
    x.fillStyle = '#1f8a3a'; x.beginPath(); x.arc(CX, CY, R * 0.08, 0, TAU); x.fill(); x.fillStyle = '#c41e1e'; x.beginPath(); x.arc(CX, CY, R * 0.035, 0, TAU); x.fill();
    for (const d of g.darts) { x.fillStyle = d.who === 'me' ? '#ffd166' : '#4fd8e8'; x.beginPath(); x.arc(d.x, d.y, 4, 0, TAU); x.fill(); }
    if (g.turn === 'me' && g.rx) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(g.rx, g.ry, 9, 0, TAU); x.moveTo(g.rx - 14, g.ry); x.lineTo(g.rx + 14, g.ry); x.moveTo(g.rx, g.ry - 14); x.lineTo(g.rx, g.ry + 14); x.stroke(); }
    T(x, 'YOU', 90, 80, 16, '#ffd166'); T(x, String(g.me), 90, 120, 40, '#fff'); T(x, 'BIG MIKE', 710, 80, 16, '#4fd8e8'); T(x, String(g.npc), 710, 120, 40, '#fff'); T(x, g.turn === 'me' ? `Your throw · dart ${g.n + 1}/3` : 'Big Mike is throwing…', 400, 28, 16, '#aaa'); T(x, g.log, 400, 488, 15, '#ffd166'); drawOver(x); };
  return g;
};
/* ---------- 5. 8-BALL (2D physics vs. an NPC regular) ---------- */
MINIGAMES.eightball = () => {
  const X0 = 100, X1 = 700, Y0 = 110, Y1 = 410, r = 10, PK = [[X0, Y0], [400, Y0 - 4], [X1, Y0], [X0, Y1], [400, Y1 + 4], [X1, Y1]], COLS = ['#f4f4f4', '#f2c230', '#1d4fd8', '#d81d1d', '#5a1a8a', '#ff7a00', '#0c7a3a', '#7a1010', '#111', '#f2c230', '#1d4fd8', '#d81d1d', '#5a1a8a', '#ff7a00', '#0c7a3a', '#7a1010'];
  const balls = [{ n: 0, x: 250, y: 260, vx: 0, vy: 0, in: false }], order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]; let k = 0;
  for (let row = 0; row < 5; row++) for (let j = 0; j <= row; j++) balls.push({ n: order[k++], x: 520 + row * r * 1.75, y: 260 + (j - row / 2) * r * 2.02, vx: 0, vy: 0, in: false });
  const g = { title: lifeDow() === 4 ? '8-BALL · Thursday Night' : '8-BALL', help: 'Aim with mouse / ←→ · hold SPACE or drag back to power · release to shoot', turn: 'me', group: { me: null, npc: null }, phase: 'aim', ang: 0, pow: 0, moving: false, sunk: [], msg: 'Break!', wait: 0, buttons: [['ArrowLeft', '◀'], ['Space', 'SHOOT (hold)'], ['ArrowRight', '▶']] };
  const cue = () => balls[0], live = () => balls.filter(b => !b.in), groupOf = n => n === 8 || n === 0 ? null : n < 8 ? 'solids' : 'stripes';
  const left = who => balls.filter(b => !b.in && g.group[who] && groupOf(b.n) === g.group[who]).length;
  const shoot = (ang, pow) => { const c = cue(); c.vx = Math.cos(ang) * pow * 900; c.vy = Math.sin(ang) * pow * 900; g.phase = 'roll'; g.sunk = []; g.first = null; AUDIO.click(0.15, 800); };
  const physics = dt => { let mov = false; for (let s = 0; s < 6; s++) { const h = dt / 6; for (const b of live()) { b.x += b.vx * h; b.y += b.vy * h; const sp = Math.hypot(b.vx, b.vy); if (sp > 0) { const f = Math.max(0, sp - 55 * h) / sp; b.vx *= f * (1 - 0.35 * h); b.vy *= f * (1 - 0.35 * h); }
        for (const [px, py] of PK) if (Math.hypot(b.x - px, b.y - py) < 17) { b.in = true; b.vx = b.vy = 0; g.sunk.push(b.n); AUDIO.click(0.12, 300); }
        if (!b.in) { if (b.x < X0 + r) { b.x = X0 + r; b.vx = Math.abs(b.vx) * 0.85; } if (b.x > X1 - r) { b.x = X1 - r; b.vx = -Math.abs(b.vx) * 0.85; } if (b.y < Y0 + r) { b.y = Y0 + r; b.vy = Math.abs(b.vy) * 0.85; } if (b.y > Y1 - r) { b.y = Y1 - r; b.vy = -Math.abs(b.vy) * 0.85; } } }
      const L = live(); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < 2 * r && d > 0) { const nx = dx / d, ny = dy / d, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, pen = 2 * r - d; a.x -= nx * pen / 2; a.y -= ny * pen / 2; b.x += nx * pen / 2; b.y += ny * pen / 2; if (rel > 0) { a.vx -= nx * rel; a.vy -= ny * rel; b.vx += nx * rel; b.vy += ny * rel; if (!g.first && (a.n === 0 || b.n === 0)) g.first = a.n === 0 ? b.n : a.n; } } } }
    for (const b of live()) if (Math.hypot(b.vx, b.vy) > 4) mov = true; else b.vx = b.vy = 0; return mov; };
  const endShot = () => { const who = g.turn, opp = who === 'me' ? 'npc' : 'me', scratch = g.sunk.includes(0), eight = g.sunk.includes(8);
    if (!g.group.me) { const f = g.sunk.find(n => groupOf(n)); if (f && !scratch) { g.group[who] = groupOf(f); g.group[opp] = groupOf(f) === 'solids' ? 'stripes' : 'solids'; g.msg = `${who === 'me' ? 'You are' : 'Tina is'} ${g.group[who]}`; } }
    if (eight) { const clear = g.group[who] && left(who) === 0; mgResult((who === 'me') === (clear && !scratch), (who === 'me') === (clear && !scratch) ? 'YOU WIN 🎱' : 'Tina wins', clear && !scratch ? '8-ball called and sunk' : 'Early 8 / scratch on the 8 = loss', { mood: (who === 'me') === (clear && !scratch) ? 9 : -3, fame: 0.5 }); return; }
    if (scratch) { const c = cue(); c.in = false; c.x = 250; c.y = 260; c.vx = c.vy = 0; g.msg = `${who === 'me' ? 'You' : 'Tina'} scratched — ball in hand`; g.turn = opp; }
    else if (!g.sunk.some(n => g.group[who] ? groupOf(n) === g.group[who] : groupOf(n))) g.turn = opp;
    g.phase = 'aim'; g.wait = g.turn === 'npc' ? 1.0 : 0; if (g.turn === 'npc') g.npcPlan = null; };
  const npcAim = () => { const c = cue(); let best = null; for (const b of live()) { if (b.n === 0) continue; const mine = g.group.npc ? (left('npc') === 0 ? b.n === 8 : groupOf(b.n) === g.group.npc) : b.n !== 8; if (!mine) continue;
      for (const [px, py] of PK) { const tx = px - b.x, ty = py - b.y, tl = Math.hypot(tx, ty), gx = b.x - tx / tl * 2 * r, gy = b.y - ty / tl * 2 * r, ax = gx - c.x, ay = gy - c.y, al = Math.hypot(ax, ay), cut = Math.acos(clamp((ax * tx + ay * ty) / (al * tl), -1, 1)); if (cut > 1.25) continue;
        const sc = cut * 2 + al / 400 + tl / 500; if (!best || sc < best.sc) best = { sc, ang: Math.atan2(ay, ax), pow: clamp(0.35 + (al + tl) / 1200, 0.35, 0.95) }; } }
    if (!best) { const t = live().find(b => b.n !== 0) || cue(); best = { ang: Math.atan2(t.y - c.y, t.x - c.x), pow: 0.6 }; } best.ang += (Math.random() - 0.5) * 0.06; return best; };
  g.update = dt => { if (g.over) return; if (g.phase === 'roll') { if (!physics(dt)) endShot(); return; }
    if (g.turn === 'me') { if (held('ArrowLeft') || held('KeyA')) g.ang -= 1.2 * dt; if (held('ArrowRight') || held('KeyD')) g.ang += 1.2 * dt; if (held('Space') || held('mgShoot')) { g.charging = true; g.pow = Math.min(1, g.pow + dt * 0.8); } else if (g.charging) { g.charging = false; shoot(g.ang + (Math.random() - 0.5) * 0.04 * aimWobble(), g.pow); g.pow = 0; } }
    else { g.wait -= dt; if (!g.npcPlan) g.npcPlan = npcAim(); g.ang = g.npcPlan.ang; if (g.wait <= 0) shoot(g.npcPlan.ang, g.npcPlan.pow); } };
  g.key = k => { overKey(g); };
  g.pointer = (t, px, py) => { if (g.over) { if (t === 'down') overKey(g); return; } if (g.turn !== 'me' || g.phase !== 'aim') return; const c = cue(); if (t === 'down') { g.drag = { x: px, y: py }; } if (t === 'move' && !g.drag) g.ang = Math.atan2(py - c.y, px - c.x); if (t === 'move' && g.drag) g.pow = clamp(Math.hypot(px - g.drag.x, py - g.drag.y) / 160, 0, 1); if (t === 'up' && g.drag) { const p = g.pow; g.drag = null; if (p > 0.05) shoot(g.ang + (Math.random() - 0.5) * 0.04 * aimWobble(), p); g.pow = 0; } };
  g.draw = x => { RR(x, X0 - 26, Y0 - 26, X1 - X0 + 52, Y1 - Y0 + 52, 16, '#4a2a14'); RR(x, X0, Y0, X1 - X0, Y1 - Y0, 4, '#1f6b3a'); for (const [px, py] of PK) { x.fillStyle = '#050505'; x.beginPath(); x.arc(px, py, 15, 0, TAU); x.fill(); }
    for (const b of live()) { x.fillStyle = COLS[b.n]; x.beginPath(); x.arc(b.x, b.y, r, 0, TAU); x.fill(); if (b.n > 8) { x.fillStyle = '#f4f4f4'; x.fillRect(b.x - r * 0.95, b.y - 4, r * 1.9, 8); x.fillStyle = COLS[b.n]; x.beginPath(); x.arc(b.x, b.y, 4.5, 0, TAU); x.fill(); } if (b.n) T(x, String(b.n), b.x, b.y + 0.5, 8, b.n === 8 ? '#fff' : '#111'); }
    if (g.phase === 'aim' && !cue().in) { const c = cue(), w = g.turn === 'me' ? Math.sin(MG.t * 3) * 0.015 * aimWobble() : 0; x.strokeStyle = 'rgba(255,255,255,0.5)'; x.setLineDash([5, 6]); x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.x + Math.cos(g.ang + w) * 420, c.y + Math.sin(g.ang + w) * 420); x.stroke(); x.setLineDash([]);
      x.strokeStyle = '#c9a25a'; x.lineWidth = 5; x.beginPath(); const back = 18 + g.pow * 60; x.moveTo(c.x - Math.cos(g.ang) * back, c.y - Math.sin(g.ang) * back); x.lineTo(c.x - Math.cos(g.ang) * (back + 220), c.y - Math.sin(g.ang) * (back + 220)); x.stroke(); x.lineWidth = 1; }
    T(x, `YOU ${g.group.me ? '(' + g.group.me + ' · ' + left('me') + ' left)' : ''}`, 220, 40, 15, g.turn === 'me' ? '#ffd166' : '#888'); T(x, `TINA ${g.group.npc ? '(' + g.group.npc + ' · ' + left('npc') + ' left)' : ''}`, 580, 40, 15, g.turn === 'npc' ? '#4fd8e8' : '#888'); T(x, g.msg || '', 400, 470, 15, '#fff');
    RR(x, 330, 72, 140, 10, 5, '#222'); RR(x, 330, 72, 140 * g.pow, 10, 5, '#ff3e9a'); drawOver(x); };
  return g;
};
/* ---------- 6. DANCE RHYTHM (synced to the club's beat) ---------- */
MINIGAMES.dance = (o) => {
  const per = 60 / (AUDIO.bpm || 124), lanes = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'], alt = { KeyA: 0, KeyS: 1, KeyW: 2, KeyD: 3 }, sym = ['◀', '▼', '▲', '▶'];
  const lead = (1 - (AUDIO.beatPhase || 0)) * per + per * 2, notes = []; for (let k = 0; k < 40; k++) { const t = lead + k * per * (k % 8 === 7 ? 0.5 : 1); if (Math.random() < 0.82) notes.push({ t, lane: Math.floor(Math.random() * 4), hit: null }); }
  const sweet = LIFE.buzz >= 25 && LIFE.buzz < 65, win = (sweet ? 1.3 : LIFE.buzz >= 65 ? 0.7 : 1);
  const g = { title: lifeDow() === 5 ? 'DANCE-OFF · Club Night' : 'DANCE-OFF', help: `Hit ←↓↑→ (or WASD / tap lanes) as arrows cross the line — on the beat${sweet ? ' · 🍸 Sweet Spot: wider timing!' : ''}`, dance: true, t: 0, combo: 0, best: 0, score: 0, energy: 50, last: '', buttons: lanes.map((l, i) => [l, sym[i]]) };
  const hit = lane => { let best = null, bd = 1e9; for (const n of notes) if (n.hit === null && n.lane === lane) { const d = Math.abs(n.t - g.t); if (d < bd) { bd = d; best = n; } } if (!best || bd > 0.22 * win) { g.combo = 0; g.energy -= 3; g.last = 'MISS'; return; }
    best.hit = bd < 0.07 * win ? 2 : bd < 0.14 * win ? 1 : 0; if (best.hit) { g.combo++; g.best = Math.max(g.best, g.combo); g.score += best.hit * 50 * (1 + Math.min(g.combo, 10) * 0.1); g.energy = Math.min(100, g.energy + best.hit * 3); g.last = best.hit === 2 ? 'PERFECT!' : 'GOOD'; if (g.combo % 8 === 0) { AUDIO.cheer(0.3); for (const n of NPCS) if (n.pos.distanceTo(player.pos) < 10 && n.state === 'dance') { n.state = 'cheerShort'; n.stateT = 0; } } } else { g.combo = 0; g.last = 'LATE'; } };
  g.update = dt => { if (g.over) return; g.t += dt; for (const n of notes) if (n.hit === null && g.t - n.t > 0.25 * win) { n.hit = 0; g.combo = 0; g.energy -= 4; g.last = 'MISS'; }
    if (g.t > notes[notes.length - 1].t + 1) { const acc = notes.filter(n => n.hit).length / notes.length, w2 = acc >= 0.7; mgResult(w2, w2 ? `${Math.round(acc * 100)}% — YOU OWNED THE FLOOR` : `${Math.round(acc * 100)}% — keep practicing`, `Best combo ×${g.best}`, { mood: w2 ? 14 : 4, fame: w2 ? 2 : 0 }); } };
  g.key = k => { if (overKey(g)) return; const i = lanes.indexOf(k); if (i >= 0) hit(i); else if (k in alt) hit(alt[k]); };
  g.pointer = (t, px) => { if (t !== 'down') return; if (overKey(g)) return; const i = Math.floor((px - 240) / 80); if (i >= 0 && i < 4) hit(i); };
  g.draw = x => { const sp = 380, Y = 420, jj = LIFE.buzz >= 65 ? 6 : 0; for (let i = 0; i < 4; i++) { RR(x, 248 + i * 80, 0, 64, 500, 0, 'rgba(255,255,255,0.04)'); T(x, sym[i], 280 + i * 80, Y, 34, held(lanes[i]) ? '#fff' : '#555'); }
    x.fillStyle = '#ff3e9a'; x.fillRect(240, Y + 26, 320, 3);
    for (const n of notes) { if (n.hit) continue; const y = Y - (n.t - g.t) * sp; if (y < -40 || y > 520) continue; T(x, sym[n.lane], 280 + n.lane * 80 + jit(jj), y, 40, ['#ff3e9a', '#4fd8e8', '#3dff7a', '#ffd166'][n.lane]); }
    T(x, g.last, 400, 250, 28, g.last === 'PERFECT!' ? '#3dff7a' : g.last === 'MISS' ? '#ff5a5a' : '#ffd166'); T(x, `×${g.combo}`, 400, 290, 20, '#fff'); T(x, Math.round(g.score) + ' pts', 680, 60, 22, '#fff');
    T(x, 'CROWD', 110, 60, 14, '#aaa'); RR(x, 50, 80, 120, 12, 6, '#222'); RR(x, 50, 80, 120 * g.energy / 100, 12, 6, '#ff3e9a'); drawOver(x); };
  return g;
};
/* ---------- 7. VOLLEYBALL (beach + 2v2 pool) ---------- */
function volleyGame(pool) {
  const g = { title: pool ? '2v2 POOL VOLLEYBALL · Sunday Funday' : 'BEACH VOLLEYBALL', help: 'SPACE / tap when the ring closes on the ball: bump → set → spike', me: 0, them: 0, step: 0, t: 0, dur: 1.4, msg: 'Serve’s coming!', buttons: [['Space', 'HIT']] };
  const window = () => (g.step === 2 ? 0.1 : 0.15) * (LIFE.buzz >= 65 ? 0.7 : 1) * (LIFE.heat > 70 ? 0.8 : 1) * (pool ? 1.1 : 1);
  const point = mine => { if (mine) g.me++; else g.them++; AUDIO.click(0.12, mine ? 1400 : 300); g.step = 0; g.t = -0.8; g.msg = mine ? 'POINT!' : 'Their point'; LIFE.heat = Math.min(100, LIFE.heat + (pool ? 0.5 : 1.2)); if (g.me >= 7 || g.them >= 7) mgResult(g.me > g.them, g.me > g.them ? `WIN ${g.me}–${g.them} 🏐` : `LOSS ${g.me}–${g.them}`, pool ? 'Splash zone champions' : 'Sand everywhere. Worth it.', { mood: g.me > g.them ? 10 : 3, fame: 0.5 }); };
  g.update = dt => { if (g.over) return; g.t += dt; if (g.t > g.dur + window()) point(false); };
  g.key = k => { if (overKey(g)) return; if (k !== 'Space' || g.t < 0) return; const d = Math.abs(g.t - g.dur); if (d < window()) { g.step++; g.t = 0; g.dur = [1.4, 0.9, 0.8][g.step] || 1; g.msg = ['', 'Bump!', 'Set!', 'SPIKE!'][g.step]; AUDIO.click(0.1, 900 + g.step * 200); if (g.step >= 3) point(Math.random() < 0.62 + charisma('beach') / 400); } else if (g.t > 0.2) { g.msg = 'Shanked it…'; point(false); } };
  g.pointer = t => { if (t === 'down') g.key('Space'); };
  g.draw = x => { RR(x, 0, 380, 800, 120, 0, pool ? '#3fb7c9' : '#e3c98f'); x.fillStyle = '#eee'; x.fillRect(398, 250, 4, 130); x.fillRect(380, 250, 40, 4);
    const k = clamp(g.t / g.dur, 0, 1.2), bx = 600 - 380 * Math.min(k, 1), by = 360 - Math.sin(Math.min(k, 1) * Math.PI) * 220 + (k > 1 ? (k - 1) * 300 : 0);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(bx, by, 12, 0, TAU); x.fill(); if (g.t > 0) { x.strokeStyle = '#ffd166'; x.lineWidth = 3; x.beginPath(); x.arc(bx, by, 12 + Math.max(0, (g.dur - g.t)) * 60, 0, TAU); x.stroke(); x.lineWidth = 1; }
    x.fillStyle = '#ffd166'; x.fillRect(210, 330, 18, 50); x.fillStyle = '#4fd8e8'; x.fillRect(560, 330, 18, 50); x.fillRect(640, 330, 18, 50); x.fillStyle = '#ffd166'; x.fillRect(140, 330, 18, 50);
    T(x, `YOU ${g.me} — ${g.them} THEM`, 400, 50, 28, '#fff'); T(x, g.msg, 400, 100, 22, '#ffd166'); if (LIFE.heat > 50) T(x, `🥵 Heat ${Math.round(LIFE.heat)}% — hydrate!`, 400, 140, 14, '#ff6a3d'); drawOver(x); };
  return g;
}
MINIGAMES.volleyball = () => volleyGame(false); MINIGAMES.poolvolley = () => volleyGame(true);
/* ---------- 8. CORNHOLE ---------- */
MINIGAMES.cornhole = () => {
  const B = { x: 340, y: 60, w: 120, h: 190 }, H = { x: 400, y: 100, r: 16 };
  const g = { title: lifeDow() === 0 ? 'CORNHOLE · Sunday Funday' : 'CORNHOLE', help: '←/→ aim · hold SPACE for power, release to toss · hole 3 · board 1 · first to 11 (cancellation scoring)', me: 0, them: 0, round: 1, bags: [], turn: 'me', n: 0, ang: 0, pow: 0, charging: false, fly: null, msg: '', buttons: [['ArrowLeft', '◀'], ['Space', 'TOSS (hold)'], ['ArrowRight', '▶']] };
  const land = (px, py) => { const inHole = Math.hypot(px - H.x, py - H.y) < H.r, onB = px > B.x && px < B.x + B.w && py > B.y && py < B.y + B.h; return inHole ? 3 : onB ? 1 : 0; };
  const toss = (who, ang, pow) => { const d = 140 + pow * 330, tx = 400 + Math.sin(ang) * d, ty = 460 - Math.cos(ang) * d; g.fly = { who, sx: 400, sy: 460, tx, ty, t: 0 }; AUDIO.whoosh(0.3); };
  const finishRound = () => { const pts = w => g.bags.filter(b => b.who === w).reduce((s, b) => s + b.pts, 0), a = pts('me'), b = pts('npc'); if (a > b) g.me += a - b; else g.them += b - a; g.msg = `Round ${g.round}: ${a}–${b}`; g.round++; g.bags = []; g.n = 0; g.turn = 'me';
    if (g.me >= 11 || g.them >= 11 || g.round > 4) mgResult(g.me > g.them, g.me > g.them ? `WIN ${g.me}–${g.them}` : `LOSS ${g.me}–${g.them}`, 'Sunday Funday bragging rights', { mood: g.me > g.them ? 9 : 3, fame: 0.5 }); };
  g.update = dt => { if (g.over) return; const w = aimWobble();
    if (g.fly) { const f = g.fly; f.t += dt * 1.4; if (f.t >= 1) { let x = f.tx + (Math.random() - 0.5) * 6, y = f.ty - Math.random() * 18; if (Math.hypot(x - H.x, y - H.y) < H.r * 1.4) { x = H.x; y = H.y; } const pts = land(x, y); g.bags.push({ who: f.who, x, y, pts }); g.fly = null; g.n++; g.turn = g.n % 2 ? 'npc' : 'me'; g.wait = 0.7; if (g.n >= 8) setTimeout(finishRound, 700); AUDIO.thud(0.12); } return; }
    if (g.turn === 'me' && g.n < 8) { if (held('ArrowLeft') || held('KeyA')) g.ang -= 0.5 * dt; if (held('ArrowRight') || held('KeyD')) g.ang += 0.5 * dt; if (held('Space') || held('mgShoot')) { g.charging = true; g.pow = (g.pow + dt * 0.9) % 1.2; } else if (g.charging) { g.charging = false; toss('me', g.ang + (Math.random() - 0.5) * 0.05 * w, Math.min(1, g.pow) + (Math.random() - 0.5) * 0.06 * w); g.pow = 0; } }
    else if (g.turn === 'npc' && g.n < 8) { g.wait -= dt; if (g.wait <= 0) toss('npc', (Math.random() - 0.5) * 0.1, 0.62 + (Math.random() - 0.5) * 0.18); } };
  g.key = k => { overKey(g); }; g.pointer = (t, px) => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'move') g.ang = clamp((px - 400) / 600, -0.5, 0.5); if (t === 'down') MG.held.mgShoot = true; if (t === 'up') MG.held.mgShoot = false; };
  g.draw = x => { RR(x, 0, 0, 800, 500, 0, '#2f5a3a'); x.save(); x.translate(B.x + B.w / 2, B.y + B.h / 2); x.rotate(0); x.fillStyle = '#d8b07a'; x.fillRect(-B.w / 2, -B.h / 2, B.w, B.h); x.restore(); x.fillStyle = '#111'; x.beginPath(); x.arc(H.x, H.y, H.r, 0, TAU); x.fill();
    for (const b of g.bags) { x.fillStyle = b.who === 'me' ? '#c4161c' : '#1f4e9a'; x.fillRect(b.x - 9, b.y - 9, 18, 18); }
    if (g.fly) { const f = g.fly, k = f.t, x2 = lerp(f.sx, f.tx, k), y2 = lerp(f.sy, f.ty, k), hgt = Math.sin(k * Math.PI) * 60; x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(x2 - 8, y2 - 8, 16, 16); x.fillStyle = f.who === 'me' ? '#c4161c' : '#1f4e9a'; x.fillRect(x2 - 10, y2 - 10 - hgt, 20, 20); }
    else if (g.turn === 'me') { x.strokeStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.moveTo(400, 460); x.lineTo(400 + Math.sin(g.ang) * 300, 460 - Math.cos(g.ang) * 300); x.stroke(); RR(x, 600, 300, 20, 150, 8, '#222'); RR(x, 600, 450 - 150 * Math.min(1, g.pow), 20, 150 * Math.min(1, g.pow), 8, g.pow > 1 ? '#ff5a5a' : '#ffd166'); }
    T(x, `YOU ${g.me}  ·  ${g.them} THEM`, 400, 300, 24, '#fff'); T(x, `Round ${g.round} · bag ${Math.min(8, g.n + 1)}/8 · ${g.turn === 'me' ? 'your toss' : 'their toss'}`, 400, 335, 14, '#ccc'); T(x, g.msg, 400, 365, 15, '#ffd166'); drawOver(x); };
  return g;
};
/* ---------- 9. FIELD SOBRIETY: walk-and-turn + gaze / one-leg stand ---------- */
MINIGAMES.walkturn = () => {
  const g = { title: 'FIELD SOBRIETY · WALK-AND-TURN', help: 'Hold A/D (or ◀ ▶) to stay balanced on the line · SPACE at the turn', noQuit: true, quitResult: { pass: false }, b: 0, v: 0, step: 0, t: 0, clues: 0, turnOpen: 0, buttons: [['ArrowLeft', '◀ lean'], ['Space', 'TURN'], ['ArrowRight', 'lean ▶']] };
  g.update = dt => { if (g.over) return; MG.blur = LIFE.buzz / 100 * 2; const drift = 0.35 + LIFE.buzz / 35; g.v += (Math.sin(MG.t * 2.7) * 0.6 + (Math.random() - 0.5) * 2) * drift * dt; if (held('ArrowLeft') || held('KeyA')) g.v -= 2.4 * dt; if (held('ArrowRight') || held('KeyD')) g.v += 2.4 * dt; g.v *= 0.985; g.b = clamp(g.b + g.v * dt, -1.2, 1.2);
    g.t += dt; if (g.turnOpen > 0) { g.turnOpen -= dt; if (g.turnOpen <= 0) { g.clues++; g.msg = 'Improper turn'; } return; }
    if (g.t > 0.85) { g.t = 0; g.step++; if (Math.abs(g.b) > 0.55) { g.clues++; g.msg = 'Stepped off the line'; } AUDIO.click(0.05, 400); if (g.step === 9) { g.turnOpen = 1.3; g.msg = 'TURN NOW — press SPACE'; } if (g.step >= 18) { const pass = g.clues < 2; mgResult(pass, pass ? 'PASSED' : 'FAILED', `${g.clues} clue(s) observed`, { pass }); } } };
  g.key = k => { if (overKey(g)) return; if (k === 'Space' && g.turnOpen > 0) { g.turnOpen = 0; g.msg = 'Clean turn'; } };
  g.pointer = t => { if (g.over && t === 'down') overKey(g); };
  g.draw = x => { x.fillStyle = '#ddd'; x.fillRect(396, 40, 8, 420); for (let i = 0; i < 9; i++) { const y = 440 - i * 44, on = (g.step > 9 ? 18 - g.step : g.step) > i; x.fillStyle = on ? '#ffd166' : '#333'; x.fillRect(408, y - 14, 18, 30); }
    const px = 400 + g.b * 160; x.fillStyle = Math.abs(g.b) > 0.55 ? '#ff5a5a' : '#3dff7a'; x.beginPath(); x.arc(px, 250, 16, 0, TAU); x.fill(); RR(x, 220, 470, 360, 8, 4, '#222'); x.fillStyle = '#fff'; x.fillRect(400 + g.b * 180 - 2, 466, 4, 16);
    T(x, `Step ${Math.min(g.step, 18)}/18 · clues ${g.clues}`, 150, 60, 16, '#fff'); T(x, g.msg || 'Heel-to-toe…', 400, 24, 16, '#ffd166'); drawOver(x); };
  return g;
};
MINIGAMES.gaze = () => {
  const g = { title: 'FIELD SOBRIETY · ONE-LEG STAND / GAZE', help: 'Keep your eyes (the ring) on the pen light — mouse or arrow keys — for 10 seconds', noQuit: true, quitResult: { pass: false }, rx: 400, ry: 250, inT: 0, t: 0, buttons: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶']] };
  g.update = dt => { if (g.over) return; MG.blur = LIFE.buzz / 100 * 2.4; g.t += dt; const k = 0.4 + LIFE.buzz / 30; g.rx += (Math.sin(MG.t * 1.7) * 40 + Math.sin(MG.t * 4.2) * 25) * k * dt; g.ry += (Math.cos(MG.t * 1.3) * 35 + Math.sin(MG.t * 3.7) * 20) * k * dt;
    const sp = 230; if (held('ArrowLeft') || held('KeyA')) g.rx -= sp * dt; if (held('ArrowRight') || held('KeyD')) g.rx += sp * dt; if (held('ArrowUp') || held('KeyW')) g.ry -= sp * dt; if (held('ArrowDown') || held('KeyS')) g.ry += sp * dt;
    g.lx = 400 + Math.sin(g.t * 0.9) * 230; g.ly = 250 + Math.sin(g.t * 0.5) * 30; if (Math.hypot(g.rx - g.lx, g.ry - g.ly) < 42) g.inT += dt;
    if (g.t >= 10) { const pct = g.inT / g.t, pass = pct >= 0.62; mgResult(pass, pass ? 'PASSED' : 'FAILED', `On target ${Math.round(pct * 100)}% of the time`, { pass }); } };
  g.pointer = (t, px, py) => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'move' || t === 'down') { g.rx = lerp(g.rx, px, 0.35); g.ry = lerp(g.ry, py, 0.35); } };
  g.key = k => { overKey(g); };
  g.draw = x => { x.save(); x.translate(400, 250); x.rotate(Math.sin(MG.t * 0.8) * LIFE.buzz / 100 * 0.12); x.translate(-400, -250); x.fillStyle = '#fffbe0'; x.beginPath(); x.arc(g.lx, g.ly, 10, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,251,224,0.15)'; x.beginPath(); x.arc(g.lx, g.ly, 42, 0, TAU); x.fill(); x.strokeStyle = '#4fd8e8'; x.lineWidth = 3; x.beginPath(); x.arc(g.rx, g.ry, 22, 0, TAU); x.stroke(); x.restore();
    T(x, `${Math.max(0, 10 - g.t).toFixed(1)}s`, 400, 40, 24, '#fff'); T(x, `On target ${g.t ? Math.round(g.inT / g.t * 100) : 0}%`, 400, 470, 16, '#ffd166'); drawOver(x); };
  return g;
};
/* ---------- 10. WINGMAN (dual meters, timed assists) ---------- */
const WING_LINES = [['She mentions she just got back from Tulum.', ['“No way — best tacos you had?”', '“Cool. Anyway, I DJ.”', '“Tulum is overrated.”'], 0], ['He’s wearing a vintage Lightning jersey.', ['“2004 Cup jersey?! Respect.”', '“Hockey is boring.”', '“Is that a costume?”'], 0],
  ['They’re debating the best Cuban sandwich in Tampa.', ['“Has to be the Columbia, 1905 vibes.”', '“I only eat salad.”', '“Who cares.”'], 0], ['Marcus fumbles a joke. Awkward silence.', ['Jump in: “What he MEANS is…” 😂', 'Laugh at Marcus', 'Check your phone'], 0],
  ['She asks what you do.', ['“Photographer + DJ — want to see?”', '“Nothing much.”', '“I’m kind of famous.”'], 0], ['Her friend looks bored.', ['Bring her into the convo', 'Ignore her', 'Ask if she’s okay… loudly'], 0]];
MINIGAMES.wingman = () => {
  const g = { title: 'WINGMAN · Coyote Ugly', help: 'Keep BOTH conversations alive: answer prompts with 1–3. Fill both meters!', a: 50, b: 50, t: 0, dur: 32, q: null, side: 0, qt: 0, buttons: [['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3']] };
  const newQ = () => { const L = pick(WING_LINES), order = [0, 1, 2].sort(() => Math.random() - 0.5); g.q = { text: L[0], opts: order.map(i => L[1][i]), good: order.indexOf(L[2]) }; g.side = Math.random() < 0.5 ? 0 : 1; g.qt = 4.5 * (LIFE.buzz >= 25 && LIFE.buzz < 65 ? 1.2 : 1); };
  g.update = dt => { if (g.over) return; g.t += dt; g.a -= dt * 2.2; g.b -= dt * 2.2; if (!g.q) newQ(); g.qt -= dt; if (g.qt <= 0) { if (g.side) g.b -= 8; else g.a -= 8; g.q = null; }
    if (g.a <= 0 || g.b <= 0) mgResult(false, 'They drifted off…', 'Marcus: “It happens, bro.”', { pass: false }); else if (g.t >= g.dur) { const pass = g.a >= 55 && g.b >= 55; mgResult(pass, pass ? 'THEY’RE IN! 🎉' : 'Close, but no', pass ? 'The group wants to keep the night going' : 'Marcus got a number at least', { pass }); } };
  g.key = k => { if (overKey(g)) return; const m = k.match(/Digit([1-3])/); if (!m || !g.q) return; const ok = +m[1] - 1 === g.q.good, d = ok ? 18 + charisma() / 10 : -10; if (g.side) g.b = Math.min(100, g.b + d); else g.a = Math.min(100, g.a + d); AUDIO.click(0.1, ok ? 1300 : 300); g.q = null; };
  g.pointer = (t, px, py) => { if (t !== 'down') return; if (overKey(g)) return; if (g.q) for (let i = 0; i < 3; i++) if (py > 250 + i * 64 && py < 300 + i * 64) g.key('Digit' + (i + 1)); };
  g.draw = x => { const bar = (lbl, v, px) => { T(x, lbl, px, 40, 15, '#aaa'); RR(x, px - 100, 60, 200, 16, 8, '#222'); RR(x, px - 100, 60, 2 * clamp(v, 0, 100), 16, 8, v > 55 ? '#3dff7a' : v > 25 ? '#ffd166' : '#ff5a5a'); }; bar('YOUR TARGET', g.a, 200); bar('MARCUS’S TARGET', g.b, 600);
    if (g.q) { T(x, g.side ? '→ Marcus needs an assist' : '← Your conversation', 400, 120, 16, '#4fd8e8'); wrapT(x, g.q.text, 400, 170, 640, 20, '#fff'); g.q.opts.forEach((o, i) => { RR(x, 160, 250 + i * 64, 480, 50, 10, '#1a1a2a', '#4fd8e8'); T(x, `${i + 1}  ${o}`, 400, 275 + i * 64, 17, '#fff', 'center', 460); }); RR(x, 200, 460, 400, 8, 4, '#222'); RR(x, 200, 460, 400 * clamp(g.qt / 4.5, 0, 1), 8, 4, '#ffd166'); }
    T(x, `${Math.max(0, g.dur - g.t).toFixed(0)}s`, 400, 40, 18, '#fff'); drawOver(x); };
  return g;
};
/* ---------- 11. SHOOT SETUP (lighting) + 12. PHOTO EDIT ---------- */
MINIGAMES.lighting = (o) => {
  const best = o.style === 'Swimwear' || o.style.startsWith('Golden') ? 0 : 1, opts = ['🌅 Golden-hour backlight + reflector', '🔲 Softbox 45° key + fill', '⭕ Ring light, straight on'];
  const g = { title: `SHOOT SETUP · ${o.style}`, help: 'Pick the light (1–3), then set the fill with ←/→ and press SPACE', sel: -1, fill: 0.2, buttons: [['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['ArrowLeft', '◀'], ['ArrowRight', '▶'], ['Space', 'GO']] };
  g.update = dt => { if (held('ArrowLeft')) g.fill = clamp(g.fill - dt * 0.6, 0, 1); if (held('ArrowRight')) g.fill = clamp(g.fill + dt * 0.6, 0, 1); };
  g.key = k => { if (overKey(g)) return; const m = k.match(/Digit([1-3])/); if (m) g.sel = +m[1] - 1; if (k === 'Space' && g.sel >= 0) { const sc = Math.round((g.sel === best ? 70 : g.sel === 2 ? 45 : 30) + 30 * (1 - Math.abs(g.fill - 0.45) * 2.2)); mgResult(sc >= 60, `Lighting ${sc}%`, g.sel === best ? 'Perfect light for this look' : 'Workable… not ideal', { score: sc }); } };
  g.pointer = (t, px, py) => { if (t !== 'down') return; if (overKey(g)) return; for (let i = 0; i < 3; i++) if (py > 120 + i * 80 && py < 180 + i * 80) g.sel = i; if (py > 400) g.key('Space'); };
  g.draw = x => { opts.forEach((s, i) => { RR(x, 150, 120 + i * 80, 500, 60, 12, g.sel === i ? '#3a2a5a' : '#1a1a2a', '#ff7ab8'); T(x, `${i + 1}  ${s}`, 400, 150 + i * 80, 18, '#fff'); }); T(x, 'FILL', 400, 380, 14, '#aaa'); RR(x, 250, 395, 300, 12, 6, '#222'); RR(x, 250, 395, 300 * g.fill, 12, 6, '#ffd166'); T(x, 'SPACE / tap here to start shooting', 400, 450, 14, '#aaa'); drawOver(x); };
  return g;
};
MINIGAMES.edit = () => {
  const names = ['Exposure', 'Contrast', 'Warmth', 'Saturation'], tgt = names.map(() => 0.25 + Math.random() * 0.5), val = names.map(() => 0.5), img = new Image(); if (G.photos[0]) img.src = G.photos[0].url;
  const g = { title: 'POST-PROCESSING · Workstation', help: '↑/↓ pick a slider · ←/→ adjust · match the client’s reference look · ENTER to export', sel: 0, buttons: [['ArrowUp', '▲'], ['ArrowLeft', '◀'], ['ArrowRight', '▶'], ['ArrowDown', '▼'], ['Enter', 'EXPORT']] };
  const filt = v => `brightness(${0.6 + v[0] * 0.8}) contrast(${0.6 + v[1] * 0.8}) sepia(${v[2] * 0.6}) saturate(${0.3 + v[3] * 1.4})`;
  g.update = dt => { if (held('ArrowLeft') || held('KeyA')) val[g.sel] = clamp(val[g.sel] - dt * 0.5, 0, 1); if (held('ArrowRight') || held('KeyD')) val[g.sel] = clamp(val[g.sel] + dt * 0.5, 0, 1); };
  g.key = k => { if (overKey(g)) return; if (k === 'ArrowUp' || k === 'KeyW') g.sel = (g.sel + 3) % 4; if (k === 'ArrowDown' || k === 'KeyS') g.sel = (g.sel + 1) % 4; if (k === 'Enter') { const err = val.reduce((s, v, i) => s + Math.abs(v - tgt[i]), 0), sc = Math.round(clamp(100 - err * 70, 10, 100)); mgResult(sc >= 60, `Export: ${sc}% match`, sc >= 80 ? 'Client: “OBSESSED.”' : sc >= 60 ? 'Client approved' : 'Client wants revisions…', { score: sc }); } };
  g.pointer = (t, px, py) => { if (t === 'down' && overKey(g)) return; if (!MG.ptr || !MG.ptr.down) return; for (let i = 0; i < 4; i++) if (py > 330 + i * 38 && py < 360 + i * 38 && px > 470 && px < 760) { g.sel = i; val[i] = clamp((px - 480) / 260, 0, 1); } };
  g.draw = x => { const draw = (v, px, lbl) => { x.save(); x.filter = filt(v); if (img.complete && img.naturalWidth) x.drawImage(img, px, 40, 320, 200); else { const gr = x.createLinearGradient(px, 40, px + 320, 240); gr.addColorStop(0, '#ff9a5a'); gr.addColorStop(1, '#3a6aaa'); x.fillStyle = gr; x.fillRect(px, 40, 320, 200); x.fillStyle = '#222'; x.beginPath(); x.arc(px + 160, 150, 50, 0, TAU); x.fill(); } x.restore(); T(x, lbl, px + 160, 260, 14, '#aaa'); };
    draw(val, 60, 'YOUR EDIT'); draw(tgt, 420, 'CLIENT REFERENCE'); names.forEach((n, i) => { T(x, n, 400, 345 + i * 38, 15, g.sel === i ? '#ffd166' : '#aaa', 'right'); RR(x, 480, 338 + i * 38, 260, 12, 6, '#222'); RR(x, 480, 338 + i * 38, 260 * val[i], 12, 6, g.sel === i ? '#ff7ab8' : '#666'); }); drawOver(x); };
  return g;
};
function initMiniGames() {
  const c = $('mgCanvas'); c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); mgPtr(e, 'down'); }); c.addEventListener('pointermove', e => mgPtr(e, 'move')); c.addEventListener('pointerup', e => mgPtr(e, 'up'));
  $('mgBtns').addEventListener('pointerdown', e => { const b = e.target.closest('.mgB'); if (!b) return; e.preventDefault(); MG.held[b.dataset.k] = true; if (MG.active && MG.active.key) MG.active.key(b.dataset.k); });
  addEventListener('pointerup', () => { MG.held = {}; }); $('mgClose').onclick = () => UIX.mg.esc(); addEventListener('resize', () => { if (MG.active) mgResize(); });
}
