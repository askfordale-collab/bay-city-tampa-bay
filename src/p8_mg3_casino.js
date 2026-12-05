
/* =====================================================================================
   17c. CASINO GAMES — Seminole Hard Rock Tampa
        Blackjack (6 decks, dealer stands on all 17s, blackjack pays 3:2, double, split)
        Roulette on Tampa's 39-number wheel (0 · 00 · 000 + 1–36)
        Video slots: 5 reels × 3 rows, 5 lines, wilds, 93% return + a progressive jackpot
   ===================================================================================== */
const CASINO = { net: 0, dayNet: 0, day: -1, biggest: 0, jackpot: 52340 + Math.floor(Math.random() * 6000), hands: 0, spins: 0 };
function casinoDay() { if (CASINO.day !== G.day) { CASINO.day = G.day; CASINO.dayNet = 0; } }
function casinoBet(n) { if (G.money < n) return false; G.money -= n; casinoDay(); CASINO.net -= n; CASINO.dayNet -= n; return true; }
function casinoRefund(n) { if (n <= 0) return; G.money += n; casinoDay(); CASINO.net += n; CASINO.dayNet += n; }
function casinoWin(n) { if (n <= 0) return; G.money += n; casinoDay(); CASINO.net += n; CASINO.dayNet += n; CASINO.biggest = Math.max(CASINO.biggest, n); }
/** Walk up to a table / machine: runs the game, then reacts to how the session went. */
async function playCasino(id, o = {}) {
  if ((G.ui && G.ui !== 'photo') || player.mode !== 'foot' || MG.active) return;
  if (G.money < 1) { notify('Seminole Hard Rock', 'You’re out of cash — hit an ATM first.', '#ff5a5a'); return; }
  casinoDay(); const m0 = G.money; await runMiniGame(id, o); const net = G.money - m0;
  if (net > 0) { lifeMood(Math.min(16, 3 + net / 60)); if (net >= 500) { G.fame += 2; confetti(player.pos.x, player.pos.y + 2.4, player.pos.z, 70); AUDIO.cheer(0.7); speak(mpick(['The house can keep the lights on — I’ll take the cash.', 'Hard Rock paid out tonight!'])); }
    notify('Seminole Hard Rock', `Walked away up ${fmtMoney(net)}. Today at the casino: ${CASINO.dayNet >= 0 ? '+' : '−'}${fmtMoney(Math.abs(CASINO.dayNet))}`, '#3dff7a'); }
  else if (net < 0) { lifeMood(-Math.min(8, 1 + -net / 120)); notify('Seminole Hard Rock', `Down ${fmtMoney(-net)} this session — the house always has an edge.`, '#ffb347'); }
}

/* ---------- shared casino drawing ---------- */
const CSUIT = ['♠', '♥', '♦', '♣'], CRANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
function cFelt(x, col = '#0f5a34') { const g = x.createRadialGradient(400, 230, 60, 400, 260, 520); g.addColorStop(0, col); g.addColorStop(1, '#04140c'); x.fillStyle = g; x.fillRect(0, 0, 800, 500); }
function cCard(x, c, px, py, down = false, w = 62, h = 88) {
  x.save(); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 8; x.shadowOffsetY = 3; RR(x, px, py, w, h, 7, down ? '#7a1028' : '#fbfaf6'); x.restore();
  if (down) { x.strokeStyle = '#d4a017'; x.lineWidth = 2; x.strokeRect(px + 6, py + 6, w - 12, h - 12); x.lineWidth = 1; T(x, '★', px + w / 2, py + h / 2, 22, '#d4a017'); return; }
  const red = c.s === 1 || c.s === 2, col = red ? '#c8102e' : '#111';
  T(x, CRANK[c.r], px + 13, py + 15, 17, col); T(x, CSUIT[c.s], px + 13, py + 33, 15, col); T(x, CSUIT[c.s], px + w / 2 + 4, py + h / 2 + 10, 34, col);
}
function cBtn(x, b, on = true) { RR(x, b.x, b.y, b.w, b.h, 9, on ? (b.col || '#d4a017') : '#3a3a3a', on ? '#fff3c4' : '#555'); T(x, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.size || 15, on ? '#120d10' : '#888'); }
function cChip(x, cx, cy, v, sel) { const col = v >= 1000 ? '#d4a017' : v >= 500 ? '#7a3cff' : v >= 100 ? '#111' : v >= 50 ? '#e0603a' : v >= 25 ? '#0a7a3a' : v >= 10 ? '#1d4fd8' : '#c8102e';
  x.save(); if (sel) { x.shadowColor = '#ffd166'; x.shadowBlur = 16; } x.beginPath(); x.arc(cx, cy, 22, 0, TAU); x.fillStyle = col; x.fill(); x.restore();
  x.strokeStyle = '#fff'; x.setLineDash([5, 5]); x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 18, 0, TAU); x.stroke(); x.setLineDash([]); x.lineWidth = 1; T(x, v >= 1000 ? '1K' : String(v), cx, cy + 1, 13, '#fff'); }
function cHud(x, extra) { RR(x, 560, 8, 232, 46, 10, 'rgba(0,0,0,0.55)', '#d4a017'); T(x, `CASH ${fmtMoney(G.money)}`, 676, 24, 16, '#ffd166'); T(x, extra || `TODAY ${CASINO.dayNet >= 0 ? '+' : '−'}${fmtMoney(Math.abs(CASINO.dayNet))}`, 676, 43, 12, CASINO.dayNet >= 0 ? '#3dff7a' : '#ff8a8a'); }
const cIn = (b, px, py) => b && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;

/* ---------- BLACKJACK ---------- */
MINIGAMES.blackjack = (o = {}) => {
  const hi = !!o.high, CH = hi ? [100, 250, 500, 1000] : [10, 25, 50, 100];
  const g = { title: hi ? 'HIGH LIMIT BLACKJACK · HARD ROCK' : 'BLACKJACK · SEMINOLE HARD ROCK', help: '1–4 pick a chip · SPACE deal · H hit · S stand · D double · P split · Esc leaves the table' };
  let shoe = [], bet = CH[0], phase = 'bet', hands = [], dealer = [], act = 0, msg = 'Place your bet and DEAL', hole = true, q = [], t = 0, flash = null;
  const newShoe = () => { shoe = []; for (let d = 0; d < 6; d++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) shoe.push({ r, s }); for (let i = shoe.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [shoe[i], shoe[j]] = [shoe[j], shoe[i]]; } };
  newShoe();
  const draw = () => { if (shoe.length < 70) { newShoe(); msg = 'Fresh shoe — six decks shuffled.'; } AUDIO.click(0.06, 1400); return shoe.pop(); };
  const val = cs => { let s = 0, a = 0; for (const c of cs) { s += Math.min(10, c.r); if (c.r === 1) a++; } const soft = a > 0 && s + 10 <= 21; return { v: soft ? s + 10 : s, soft }; };
  const isBJ = cs => cs.length === 2 && val(cs).v === 21;
  const later = (d, fn) => { const at = Math.max(t, q.length ? q[q.length - 1].at : t) + d; q.push({ at, fn }); };
  const H = () => hands[act];
  const B = { deal: { x: 600, y: 440, w: 180, h: 46, label: 'DEAL', size: 20 }, hit: { x: 330, y: 440, w: 100, h: 46, label: 'HIT' }, stand: { x: 440, y: 440, w: 100, h: 46, label: 'STAND' },
    dbl: { x: 550, y: 440, w: 110, h: 46, label: 'DOUBLE' }, split: { x: 670, y: 440, w: 110, h: 46, label: 'SPLIT' } };
  const chips = CH.map((v, i) => ({ x: 40 + i * 62, y: 440, w: 48, h: 48, v }));
  const canDouble = () => phase === 'play' && H() && H().cards.length === 2 && G.money >= H().bet;
  const canSplit = () => phase === 'play' && hands.length === 1 && H().cards.length === 2 && Math.min(10, H().cards[0].r) === Math.min(10, H().cards[1].r) && G.money >= H().bet;
  const deal = () => {
    if (phase !== 'bet') return; if (!casinoBet(bet)) { msg = `Not enough cash for a ${fmtMoney(bet)} bet.`; return; }
    phase = 'deal'; hands = [{ cards: [], bet, done: false }]; dealer = []; act = 0; hole = true; flash = null; msg = ''; CASINO.hands++;
    later(0.2, () => hands[0].cards.push(draw())); later(0.3, () => dealer.push(draw())); later(0.3, () => hands[0].cards.push(draw())); later(0.3, () => { dealer.push(draw()); afterDeal(); });
  };
  const afterDeal = () => {
    const up = Math.min(10, dealer[0].r), pBJ = isBJ(hands[0].cards), dBJ = isBJ(dealer);
    if ((up === 10 || up === 1) && dBJ) { hole = false; msg = 'Dealer has blackjack.'; later(0.6, settle); return; }
    if (pBJ) { hole = false; msg = 'BLACKJACK!'; later(0.6, settle); return; }
    phase = 'play'; msg = `Your move — ${val(hands[0].cards).v}${val(hands[0].cards).soft ? ' (soft)' : ''}`;
  };
  const next = () => { act++; while (act < hands.length && hands[act].done) act++; if (act >= hands.length) dealerTurn(); else msg = `Hand ${act + 1}: ${val(H().cards).v}`; };
  const hit = () => { if (phase !== 'play') return; const h = H(); h.cards.push(draw()); const v = val(h.cards).v; if (v > 21) { h.done = true; msg = 'Bust.'; AUDIO.click(0.1, 300); next(); } else if (v === 21) { h.done = true; next(); } else msg = `${v}${val(h.cards).soft ? ' (soft)' : ''} — hit or stand?`; };
  const stand = () => { if (phase !== 'play') return; H().done = true; next(); };
  const dbl = () => { if (!canDouble()) return; const h = H(); casinoBet(h.bet); h.bet *= 2; h.doubled = true; h.cards.push(draw()); h.done = true; msg = `Doubled to ${fmtMoney(h.bet)}.`; next(); };
  const split = () => { if (!canSplit()) return; const h = H(); casinoBet(h.bet); const aces = h.cards[0].r === 1;
    hands = [{ cards: [h.cards[0], draw()], bet: h.bet, done: false, split: true }, { cards: [h.cards[1], draw()], bet: h.bet, done: false, split: true }];
    if (aces) { hands.forEach(x => x.done = true); msg = 'Split aces get one card each.'; act = 1; next(); } else { act = 0; msg = `Split! Hand 1: ${val(hands[0].cards).v}`; } };
  const dealerTurn = () => { phase = 'dealer'; hole = false; if (hands.every(h => val(h.cards).v > 21)) { later(0.5, settle); return; }
    const step = () => { if (val(dealer).v < 17) { dealer.push(draw()); later(0.6, step); } else settle(); }; later(0.6, step); };
  const settle = () => {
    const dv = val(dealer).v, dBJ = isBJ(dealer); let ret = 0, staked = 0; const out = [];
    for (const h of hands) { const pv = val(h.cards).v, nat = isBJ(h.cards) && !h.split; staked += h.bet;
      if (nat && !dBJ) { ret += h.bet * 2.5; out.push('Blackjack pays 3:2'); }
      else if (nat && dBJ) { ret += h.bet; out.push('Push'); }
      else if (pv > 21) out.push('Bust'); else if (dBJ) out.push('Dealer blackjack');
      else if (dv > 21 || pv > dv) { ret += h.bet * 2; out.push(dv > 21 ? 'Dealer busts — win' : 'Win'); }
      else if (pv === dv) { ret += h.bet; out.push('Push'); } else out.push('Lose'); }
    casinoWin(ret); const net = ret - staked; flash = { net, t: 0 }; msg = out.join(' · ') + (dv <= 21 ? `  (dealer ${dv})` : '');
    if (net > 0) AUDIO.cash(); phase = 'done'; later(1.6, () => { phase = 'bet'; if (G.money < bet) bet = CH.slice().reverse().find(v => v <= G.money) || CH[0]; msg = 'Place your bet and DEAL'; });
    g.quitResult = { win: CASINO.dayNet > 0 };
  };
  g.update = dt => { t += dt; while (q.length && q[0].at <= t) q.shift().fn(); if (flash) flash.t += dt; };
  g.key = k => { if (k === 'Space' || k === 'Enter') { if (phase === 'bet') deal(); else stand(); } else if (k === 'KeyH' || k === 'ArrowUp') hit(); else if (k === 'KeyS') stand(); else if (k === 'KeyD') dbl(); else if (k === 'KeyP') split();
    else if (/^Digit[1-4]$/.test(k) && phase === 'bet') { bet = CH[+k.slice(5) - 1]; AUDIO.tap(); } };
  g.pointer = (ty, px, py) => { if (ty !== 'down') return; const c = chips.find(c => Math.hypot(px - c.x - 24, py - c.y - 24) < 26); if (c && phase === 'bet') { bet = c.v; AUDIO.tap(); return; }
    if (phase === 'bet' && cIn(B.deal, px, py)) deal(); else if (phase === 'play') { if (cIn(B.hit, px, py)) hit(); else if (cIn(B.stand, px, py)) stand(); else if (cIn(B.dbl, px, py)) dbl(); else if (cIn(B.split, px, py)) split(); } };
  g.draw = x => {
    cFelt(x, hi ? '#16304f' : '#0f5a34');
    x.strokeStyle = 'rgba(232,200,106,0.55)'; x.lineWidth = 3; x.beginPath(); x.ellipse(400, -40, 430, 300, 0, 0.12 * Math.PI, 0.88 * Math.PI); x.stroke(); x.lineWidth = 1;
    T(x, 'BLACKJACK PAYS 3 TO 2', 400, 238, 20, '#e8c86a'); T(x, 'Dealer must stand on all 17s · 6 decks', 400, 262, 13, 'rgba(232,200,106,0.8)');
    cHud(x); T(x, hi ? 'HIGH LIMIT $100–$1,000' : 'TABLE $10–$100', 100, 24, 13, '#ffd166');
    // dealer
    dealer.forEach((c, i) => cCard(x, c, 330 + i * 46, 62, i === 1 && hole));
    if (dealer.length) T(x, hole ? `Dealer shows ${Math.min(10, dealer[0].r) === 1 ? 'A' : Math.min(10, dealer[0].r)}` : `Dealer ${val(dealer).v}`, 400, 44, 15, '#fff');
    // player hands
    hands.forEach((h, hi2) => { const bx = hands.length > 1 ? (hi2 ? 470 : 170) : 330; h.cards.forEach((c, i) => cCard(x, c, bx + i * 30, 288 - i * 4));
      const v = val(h.cards); T(x, `${v.v}${v.soft && v.v < 21 ? ' soft' : ''} · ${fmtMoney(h.bet)}${h.doubled ? ' (doubled)' : ''}`, bx + 60, 400, 14, act === hi2 && phase === 'play' ? '#ffd166' : '#fff');
      if (act === hi2 && phase === 'play' && hands.length > 1) RR(x, bx - 8, 280, 150 + h.cards.length * 8, 112, 10, null, '#ffd166'); });
    T(x, msg, 400, 205, 17, '#fff');
    if (flash && flash.t < 1.6) T(x, flash.net > 0 ? `+${fmtMoney(flash.net)}` : flash.net < 0 ? `−${fmtMoney(-flash.net)}` : 'PUSH', 400, 170, 34, flash.net > 0 ? '#3dff7a' : flash.net < 0 ? '#ff6b6b' : '#ffd166');
    // controls
    chips.forEach(c => cChip(x, c.x + 24, c.y + 24, c.v, c.v === bet && phase === 'bet')); T(x, `BET ${fmtMoney(bet)}`, 140, 425, 13, '#fff');
    if (phase === 'bet') cBtn(x, B.deal, G.money >= bet);
    else { cBtn(x, B.hit, phase === 'play'); cBtn(x, B.stand, phase === 'play'); cBtn(x, B.dbl, canDouble()); cBtn(x, B.split, canSplit()); }
  };
  return g;
};

/* ---------- ROULETTE (39-number wheel) ---------- */
const RL_ORDER = ['0', '28', '9', '26', '30', '11', '7', '20', '32', '17', '5', '22', '34', '15', '3', '24', '36', '13', '1', '00', '27', '10', '25', '29', '12', '8', '19', '31', '18', '6', '21', '33', '16', '4', '23', '35', '14', '2', '000'];
const RL_RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const rlCol = n => (n === '0' || n === '00' || n === '000') ? '#0a7a3a' : RL_RED.has(+n) ? '#c8102e' : '#111';
MINIGAMES.roulette = () => {
  const CH = [5, 25, 100, 500];
  const g = { title: 'ROULETTE · SEMINOLE HARD ROCK', help: 'Pick a chip (1–4) · click the layout to bet · SPACE spin · C clear · R rebet · Esc leaves' };
  let chip = 5, bets = {}, last = {}, phase = 'bet', msg = 'Place your bets', hist = [], wa = 0, ba = 0, spin = null, res = null, flash = null;
  const GX = 300, GY = 64, CW = 34, RH = 44;      // layout geometry
  const cells = [];
  ['0', '00', '000'].forEach((n, i) => cells.push({ k: 'n' + n, x: GX, y: GY + i * RH, w: 40, h: RH, label: n, nums: [n], pay: 35, col: '#0a7a3a' }));
  for (let c = 0; c < 12; c++) for (let r = 0; r < 3; r++) { const n = String(c * 3 + (3 - r)); cells.push({ k: 'n' + n, x: GX + 42 + c * CW, y: GY + r * RH, w: CW, h: RH, label: n, nums: [n], pay: 35, col: rlCol(n) }); }
  const nums = f => { const out = []; for (let i = 1; i <= 36; i++) if (f(i)) out.push(String(i)); return out; };
  for (let r = 0; r < 3; r++) cells.push({ k: 'col' + r, x: GX + 42 + 12 * CW, y: GY + r * RH, w: 40, h: RH, label: '2:1', nums: nums(i => i % 3 === (3 - r) % 3), pay: 2 });
  for (let d = 0; d < 3; d++) cells.push({ k: 'doz' + d, x: GX + 42 + d * 4 * CW, y: GY + 3 * RH + 4, w: 4 * CW, h: 34, label: ['1st 12', '2nd 12', '3rd 12'][d], nums: nums(i => i > d * 12 && i <= d * 12 + 12), pay: 2 });
  [['low', '1–18', i => i <= 18], ['even', 'EVEN', i => i % 2 === 0], ['red', 'RED', i => RL_RED.has(i)], ['black', 'BLACK', i => !RL_RED.has(i)], ['odd', 'ODD', i => i % 2 === 1], ['high', '19–36', i => i > 18]]
    .forEach(([k, l, f], i) => cells.push({ k, x: GX + 42 + i * 2 * CW, y: GY + 3 * RH + 42, w: 2 * CW, h: 34, label: l, nums: nums(f), pay: 1, col: k === 'red' ? '#c8102e' : k === 'black' ? '#111' : null }));
  const chips = CH.map((v, i) => ({ cx: 330 + i * 60, cy: 330, v }));
  const B = { spin: { x: 600, y: 300, w: 180, h: 54, label: 'SPIN', size: 22 }, clear: { x: 600, y: 362, w: 86, h: 40, label: 'CLEAR' }, rebet: { x: 694, y: 362, w: 86, h: 40, label: 'REBET' } };
  const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
  const place = c => { if (phase !== 'bet') return; if ((bets[c.k] || 0) + chip > (c.pay === 35 ? 500 : 1000)) { msg = `Table max: ${c.pay === 35 ? '$500 straight up' : '$1,000 outside'}`; return; }
    if (!casinoBet(chip)) { msg = 'Not enough cash for that chip.'; return; } bets[c.k] = (bets[c.k] || 0) + chip; AUDIO.click(0.07, 1100); msg = `On the table: ${fmtMoney(total())}`; };
  const clear = () => { if (phase !== 'bet') return; const tt = total(); if (tt) casinoRefund(tt); bets = {}; msg = 'Bets cleared'; };
  const rebet = () => { if (phase !== 'bet' || !Object.keys(last).length) return; clear(); const need = Object.values(last).reduce((a, b) => a + b, 0); if (G.money < need) { msg = 'Not enough cash to rebet.'; return; } for (const [k, v] of Object.entries(last)) { casinoBet(v); bets[k] = v; } msg = `Rebet ${fmtMoney(need)}`; };
  const doSpin = () => { if (phase !== 'bet') return; if (!total()) { msg = 'Place a bet first.'; return; } last = { ...bets }; phase = 'spin'; res = Math.floor(Math.random() * 39); spin = { t: 0, dur: 5.2, wa0: wa, ba0: ba }; msg = 'No more bets!'; AUDIO.whoosh(0.4); CASINO.spins++; };
  const settle = () => { const n = RL_ORDER[res]; let ret = 0, staked = total(); for (const [k, v] of Object.entries(bets)) { const c = cells.find(c => c.k === k); if (c && c.nums.includes(n)) ret += v * (c.pay + 1); }
    casinoWin(ret); hist.unshift(n); hist = hist.slice(0, 14); const net = ret - staked; flash = { net, t: 0, n }; msg = `${n} ${rlCol(n) === '#c8102e' ? 'RED' : rlCol(n) === '#111' ? 'BLACK' : 'GREEN'}${ret ? ` · paid ${fmtMoney(ret)}` : ''}`;
    if (net > 0) AUDIO.cash(); bets = {}; phase = 'bet'; g.quitResult = { win: CASINO.dayNet > 0 }; };
  g.update = dt => { if (flash) flash.t += dt; if (phase !== 'spin') { wa += dt * 0.25; ba += dt * 0.25; return; }   // the ball rides in its pocket while the wheel idles
    spin.t += dt; const k = Math.min(1, spin.t / spin.dur), e = 1 - Math.pow(1 - k, 3);
    wa = spin.wa0 + e * 7.5; const free = spin.ba0 - e * 16, target = wa + (res + 0.5) / 39 * TAU;                      // ball settles into the result pocket
    const s = smooth(0.7, 1, k); let tgt = target; while (tgt > free) tgt -= TAU; ba = lerp(free, tgt, s);
    if (k >= 1) settle(); };
  g.key = k => { if (k === 'Space' || k === 'Enter') doSpin(); else if (k === 'KeyC') clear(); else if (k === 'KeyR') rebet(); else if (/^Digit[1-4]$/.test(k)) { chip = CH[+k.slice(5) - 1]; AUDIO.tap(); } };
  g.pointer = (ty, px, py) => { if (ty !== 'down') return; const ch = chips.find(c => Math.hypot(px - c.cx, py - c.cy) < 24); if (ch) { chip = ch.v; AUDIO.tap(); return; }
    if (cIn(B.spin, px, py)) return doSpin(); if (cIn(B.clear, px, py)) return clear(); if (cIn(B.rebet, px, py)) return rebet();
    const c = cells.find(c => cIn(c, px, py)); if (c) place(c); };
  g.quitResult = null;
  g.draw = x => {
    cFelt(x); cHud(x);
    // wheel
    const cx = 150, cy = 230, R = 128; x.beginPath(); x.arc(cx, cy, R + 16, 0, TAU); x.fillStyle = '#3a1f0e'; x.fill(); x.beginPath(); x.arc(cx, cy, R + 6, 0, TAU); x.fillStyle = '#d4a017'; x.fill();
    for (let i = 0; i < 39; i++) { const a0 = wa + i / 39 * TAU, a1 = a0 + TAU / 39; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, a0, a1); x.closePath(); x.fillStyle = rlCol(RL_ORDER[i]); x.fill(); x.strokeStyle = '#d4a017'; x.stroke();
      x.save(); x.translate(cx + Math.cos(a0 + TAU / 78) * (R - 14), cy + Math.sin(a0 + TAU / 78) * (R - 14)); x.rotate(a0 + TAU / 78 + Math.PI / 2); T(x, RL_ORDER[i], 0, 0, RL_ORDER[i].length > 2 ? 8 : 10, '#fff'); x.restore(); }
    x.beginPath(); x.arc(cx, cy, R * 0.62, 0, TAU); x.fillStyle = '#5a3216'; x.fill(); x.beginPath(); x.arc(cx, cy, 16, 0, TAU); x.fillStyle = '#d4a017'; x.fill();
    for (let i = 0; i < 4; i++) { const a = wa * 1 + i * Math.PI / 2; x.strokeStyle = '#d4a017'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55); x.stroke(); } x.lineWidth = 1;
    const br = phase === 'spin' ? lerp(R + 2, R - 24, smooth(0.6, 1, spin.t / spin.dur)) : R - 24; x.beginPath(); x.arc(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br, 6, 0, TAU); x.fillStyle = '#fff'; x.fill();
    T(x, '0 · 00 · 000 · 1–36', cx, cy + R + 32, 12, 'rgba(232,200,106,0.85)');
    // layout
    for (const c of cells) { RR(x, c.x, c.y, c.w - 2, c.h - 2, 3, c.col || 'rgba(0,0,0,0.25)', '#e8e0c8'); T(x, c.label, c.x + c.w / 2 - 1, c.y + c.h / 2, c.label.length > 3 ? 12 : 14, '#fff');
      if (bets[c.k]) { cChip(x, c.x + c.w / 2, c.y + c.h / 2, bets[c.k], false); } }
    T(x, 'Straight up 35:1 · Dozens & columns 2:1', cx, cy + R + 50, 11, 'rgba(232,200,106,0.9)'); T(x, 'Even money 1:1 · zeros lose outside bets', cx, cy + R + 66, 11, 'rgba(232,200,106,0.9)');
    chips.forEach(c => cChip(x, c.cx, c.cy, c.v, c.v === chip)); T(x, 'PICK A CHIP', 420, 298, 11, '#ffd166');
    cBtn(x, B.spin, phase === 'bet' && total() > 0); cBtn(x, B.clear, phase === 'bet' && total() > 0); cBtn(x, B.rebet, phase === 'bet' && Object.keys(last).length > 0);
    T(x, msg, 450, 392, 16, '#fff'); T(x, `ON THE TABLE ${fmtMoney(total())}`, 450, 416, 13, '#ffd166');
    hist.forEach((n, i) => { RR(x, 300 + i * 34, 446, 30, 30, 6, rlCol(n), '#e8e0c8'); T(x, n, 315 + i * 34, 461, n.length > 2 ? 10 : 13, '#fff'); }); if (hist.length) T(x, 'LAST', 270, 461, 11, '#ffd166');
    if (flash && flash.t < 1.8) { RR(x, 40, 30, 220, 60, 12, 'rgba(0,0,0,0.6)', rlCol(flash.n)); T(x, `${flash.n}`, 90, 60, 34, '#fff'); T(x, flash.net > 0 ? `+${fmtMoney(flash.net)}` : flash.net < 0 ? `−${fmtMoney(-flash.net)}` : 'EVEN', 185, 60, 20, flash.net > 0 ? '#3dff7a' : '#ff8a8a'); }
  };
  return g;
};

/* ---------- VIDEO SLOTS: 5 reels × 3 rows, 5 lines (93% return) ---------- */
const SL_STRIPS = ['CBRDCBMBRRCBCNWNCMBCRSCMNSNRCNBDDBMN', 'CWMBBDNCRBBBCBSCNRMRBRCCWNWNNSCRDMNDCM', 'MRCDSDNCBWBNBCSRBRCRNMBCNNBWCWRCMNMBCD', 'BMCWNCMRBWBCDCBNNCCMNBRDWRBRCBSNRSCDMN', 'SDBCCMNRDCBCMBMBBRCRSNCCBDRCNRNBMWNN'];
const SL_PAY = { W: [75, 380, 1900], S: [38, 150, 760], D: [23, 95, 380], M: [15, 58, 230], R: [10, 35, 135], N: [8, 23, 77], B: [6, 15, 48], C: [4, 12, 35] };
const SL_LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2]];
const SL_THEMES = [
  { name: 'ROCK & REELS', col: '#ff2d6b', bg: '#1a0410', sym: { W: '🎸', S: '7', D: '💎', M: '🎤', R: '🥁', N: '🎵', B: 'BAR', C: '🍒' } },
  { name: 'GATOR GOLD', col: '#3dff7a', bg: '#03160a', sym: { W: '🐊', S: '7', D: '💰', M: '🌴', R: '🦩', N: '🍊', B: 'BAR', C: '🐚' } },
  { name: 'GASPARILLA GOLD', col: '#ffd166', bg: '#170f02', sym: { W: '☠️', S: '7', D: '💎', M: '⚓', R: '🦜', N: '🗝️', B: 'BAR', C: '🪙' } },
  { name: 'NEON NIGHTS', col: '#19d3ff', bg: '#02101a', sym: { W: '⭐', S: '7', D: '💎', M: '🎧', R: '🎷', N: '🎵', B: 'BAR', C: '🍸' } },
  { name: 'TRIPLE 777', col: '#ff3e3e', bg: '#180303', sym: { W: '🔥', S: '7', D: '💎', M: '🔔', R: '🍉', N: '🍋', B: 'BAR', C: '🍒' } },
  { name: 'LUCKY DRAGON', col: '#ff6bd6', bg: '#160314', sym: { W: '🐉', S: '7', D: '💎', M: '🏮', R: '🧧', N: '🀄', B: 'BAR', C: '🍑' } }];
function slotLineWin(cs) {
  const tgt = cs.find(c => c !== 'W') || 'W'; let n = 0; for (const c of cs) { if (c === tgt || c === 'W') n++; else break; }
  let best = n >= 3 ? SL_PAY[tgt][n - 3] : 0, sym = tgt, cnt = n; let nw = 0; for (const c of cs) { if (c === 'W') nw++; else break; }
  if (nw >= 3 && SL_PAY.W[nw - 3] > best) { best = SL_PAY.W[nw - 3]; sym = 'W'; cnt = nw; }
  return { mult: best, sym, cnt };
}
MINIGAMES.slots = (o = {}) => {
  const TH = SL_THEMES[(o.theme || 0) % SL_THEMES.length], BETS = [5, 10, 25, 50, 100];
  const g = { title: `${TH.name} · HARD ROCK SLOTS`, help: 'SPACE spin · ↑/↓ or 1–5 change bet · 5 lines · wilds substitute · 5 wilds at $100 wins the progressive · Esc leaves' };
  let bi = 1, stops = SL_STRIPS.map(s => Math.random() * s.length | 0), spin = null, msg = 'Press SPIN', wins = [], show = 0, winAmt = 0, t = 0, auto = false;
  const sym = (r, row) => { const s = SL_STRIPS[r]; return s[((stops[r] + row) % s.length + s.length) % s.length]; };
  const B = { spin: { x: 610, y: 432, w: 170, h: 56, label: 'SPIN', size: 24 }, up: { x: 470, y: 432, w: 44, h: 26, label: '▲' }, dn: { x: 470, y: 462, w: 44, h: 26, label: '▼' }, auto: { x: 526, y: 432, w: 74, h: 56, label: 'AUTO' } };
  const doSpin = () => {
    if (spin) return; const bet = BETS[bi]; if (!casinoBet(bet)) { msg = 'Not enough cash — lower the bet.'; auto = false; return; }
    CASINO.jackpot += bet * 0.01; CASINO.spins++; wins = []; winAmt = 0; msg = 'Good luck!';
    const target = SL_STRIPS.map(s => Math.random() * s.length | 0); spin = { t: 0, target, from: stops.slice(), stopAt: [0.7, 0.95, 1.2, 1.45, 1.7], done: [false, false, false, false, false] }; AUDIO.whoosh(0.25);
  };
  const evaluate = () => {
    const bet = BETS[bi], lineBet = bet / 5; let tot = 0, jack = false;
    SL_LINES.forEach((L, li) => { const cs = L.map((row, r) => sym(r, row)); const w = slotLineWin(cs); if (w.mult) { let amt = w.mult * lineBet; if (w.sym === 'W' && w.cnt === 5 && bet === 100) { amt = CASINO.jackpot; jack = true; CASINO.jackpot = 50000; } tot += amt; wins.push({ li, cnt: w.cnt, amt, sym: w.sym }); } });
    tot = Math.round(tot * 100) / 100; winAmt = tot; show = 0;
    if (tot > 0) { casinoWin(tot); AUDIO.cash(); msg = jack ? `PROGRESSIVE JACKPOT! ${fmtMoney(tot)}` : tot >= bet * 10 ? `BIG WIN ${fmtMoney(tot)}!` : `Win ${fmtMoney(tot)}`; if (tot >= bet * 10) AUDIO.cheer(0.5); }
    else msg = 'No win — spin again';
    g.quitResult = { win: CASINO.dayNet > 0 };
  };
  g.update = dt => { t += dt; show += dt;
    if (spin) { spin.t += dt; for (let r = 0; r < 5; r++) { if (spin.done[r]) continue; if (spin.t >= spin.stopAt[r]) { spin.done[r] = true; stops[r] = spin.target[r]; AUDIO.click(0.08, 600 + r * 120); } else stops[r] = (spin.from[r] - Math.floor(spin.t * 26)) % SL_STRIPS[r].length; }
      if (spin.done.every(Boolean)) { spin = null; evaluate(); } }
    else if (auto && show > (winAmt ? 1.4 : 0.6)) doSpin(); };
  g.key = k => { if (k === 'Space' || k === 'Enter') doSpin(); else if (k === 'ArrowUp' && !spin) bi = Math.min(BETS.length - 1, bi + 1); else if (k === 'ArrowDown' && !spin) bi = Math.max(0, bi - 1); else if (/^Digit[1-5]$/.test(k) && !spin) bi = +k.slice(5) - 1; };
  g.pointer = (ty, px, py) => { if (ty !== 'down') return; if (cIn(B.spin, px, py)) doSpin(); else if (cIn(B.up, px, py) && !spin) bi = Math.min(BETS.length - 1, bi + 1); else if (cIn(B.dn, px, py) && !spin) bi = Math.max(0, bi - 1); else if (cIn(B.auto, px, py)) { auto = !auto; if (auto) doSpin(); } };
  g.quitResult = null;
  g.draw = x => {
    const gr = x.createLinearGradient(0, 0, 0, 500); gr.addColorStop(0, TH.bg); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, 800, 500);
    T(x, TH.name, 290, 34, 30, TH.col); cHud(x, `PROGRESSIVE $${Math.floor(CASINO.jackpot).toLocaleString()}`);
    const X0 = 70, Y0 = 70, CWd = 128, CHt = 104; RR(x, X0 - 12, Y0 - 12, CWd * 5 + 24, CHt * 3 + 24, 16, '#0b0b10', TH.col);
    for (let r = 0; r < 5; r++) for (let row = 0; row < 3; row++) { const s = sym(r, row), px = X0 + r * CWd, py = Y0 + row * CHt, blur = spin && !spin.done[r];
      RR(x, px + 4, py + 4, CWd - 8, CHt - 8, 10, blur ? '#15151c' : '#f6f2ea'); const lab = TH.sym[s];
      x.save(); if (blur) x.globalAlpha = 0.45; if (s === 'S') T(x, '7', px + CWd / 2, py + CHt / 2 + 2, 58, '#c8102e'); else if (s === 'B') { RR(x, px + 22, py + 34, CWd - 44, 36, 6, '#111'); T(x, 'BAR', px + CWd / 2, py + CHt / 2 + 1, 22, '#fff'); } else T(x, lab, px + CWd / 2, py + CHt / 2 + 4, 52, '#111');
      if (s === 'W' && !blur) T(x, 'WILD', px + CWd / 2, py + CHt - 16, 12, TH.col === '#ffd166' ? '#b8860b' : TH.col); x.restore(); }
    // winning lines
    if (!spin && wins.length) { const w = wins[Math.floor(show / 1.1) % wins.length], L = SL_LINES[w.li]; x.strokeStyle = TH.col; x.lineWidth = 6; x.shadowColor = TH.col; x.shadowBlur = 14; x.beginPath();
      L.forEach((row, r) => { const px = X0 + r * CWd + CWd / 2, py = Y0 + row * CHt + CHt / 2; r ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); x.shadowBlur = 0; x.lineWidth = 1;
      for (let r = 0; r < w.cnt; r++) RR(x, X0 + r * CWd + 2, Y0 + L[r] * CHt + 2, CWd - 4, CHt - 4, 12, null, TH.col); }
    T(x, msg, 400, 412, 20, winAmt ? '#3dff7a' : '#fff');
    RR(x, 70, 432, 380, 56, 12, 'rgba(255,255,255,0.06)', '#444'); T(x, `BET ${fmtMoney(BETS[bi])}  (5 lines × ${fmtMoney(BETS[bi] / 5)})`, 260, 450, 15, '#ffd166'); T(x, winAmt ? `WIN ${fmtMoney(winAmt)}` : 'WIN —', 260, 472, 15, '#fff');
    cBtn(x, B.up, !spin); cBtn(x, B.dn, !spin); cBtn(x, { ...B.auto, col: auto ? '#3dff7a' : '#888' }, true); cBtn(x, B.spin, !spin && G.money >= BETS[bi]);
  };
  return g;
};
