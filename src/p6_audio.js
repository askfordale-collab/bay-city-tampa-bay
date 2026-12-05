
/* =====================================================================================
   13. WEB AUDIO ENGINE — synthesized radio/club music, engine, tires, footsteps, ambience
   ===================================================================================== */
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
const STATIONS = {
  tileo: { name: 'TILEO FM 81.3', sub: 'DJ TILEO · originals, house & mashups', bpm: 124, step: stepTileo, icon: '🎛', songs: SONGS.map(x => x.id) },
  hiphop: { name: '813 Hip-Hop & R&B', sub: 'DJ TILEO · party cuts & vocals', bpm: 88, step: step813, icon: '🎤', songs: SONGS.filter(x => x.genre === 'hiphop' || x.genre === 'rnb').map(x => x.id) },
  synth: { name: 'Tampa Sunset Synthwave', sub: 'Neon nights · Gulf drives', bpm: 100, step: stepSynth, icon: '🌅' },
  ybor: { name: 'TILEO — Ybor Sunrise', sub: 'Deck B', bpm: 124, step: stepYbor, icon: '💿', songs: SONGS.map(x => x.id) },
  salsa: { name: 'Radio Mambo 1886', sub: 'Salsa · Son · Latin jazz', bpm: 96, step: stepSalsa, icon: '💃' },
  rock: { name: 'Saloon Rock 97X', sub: 'Rock · Country · Bar anthems', bpm: 120, step: stepRock, icon: '🎸' },
  dark: { name: 'Castle Darkwave', sub: 'Goth · Industrial · New wave', bpm: 128, step: stepDark, icon: '🦇' },
  chip: { name: '8-Bit Arcade', sub: 'Chiptune', bpm: 140, step: stepChip, icon: '🕹' },
  lounge: { name: 'Cigar Lounge Jazz', sub: 'Smooth · Bossa · Late night', bpm: 90, step: stepLounge, icon: '🎷' },
  afro: { name: 'Bay Afro House', sub: 'DJ TILEO · afro & deep house', bpm: 104, step: stepAfro, icon: '🌍', songs: SONGS.filter(x => x.genre === 'afro' || x.id === 'deep' || x.id === 'live').map(x => x.id) },
  rnb: { name: '813 Late Night', sub: 'DJ TILEO · smooth & instrumental', bpm: 76, step: stepRnb, icon: '🌙', songs: SONGS.filter(x => x.genre === 'rnb' || x.genre === 'afro').map(x => x.id) },
};
const RADIO_LIST = ['tileo', 'hiphop', 'rnb', 'afro', 'synth', 'salsa', 'rock', null];
const AUDIO = {
  ctx: null, ready: false, beatPhase: 0, bpm: 124, step: 0, nextT: 0, startT: 0, playing: false, curStation: null, decks: [],
  /* ---- setup ---- */
  init() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC();
    const G2 = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this.master = G2(CFG.volume);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.sfx = G2(0.9); this.sfx.connect(this.master); this.amb = G2(0.8); this.amb.connect(this.master); this.ui = G2(0.7); this.ui.connect(this.master);
    // noise buffer
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noise = nb;
    const bb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), bd = bb.getChannelData(0); let last = 0; for (let i = 0; i < bd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; } this.brown = bb;
    // reverb impulse
    const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    // music chain: decks → pre → lowpass (muffle) → highpass (DJ filter) → volume → master
    this.musicPre = G2(0.9); this.musicLP = ctx.createBiquadFilter(); this.musicLP.type = 'lowpass'; this.musicLP.frequency.value = 18000; this.musicLP.Q.value = 0.8;
    this.musicHP = ctx.createBiquadFilter(); this.musicHP.type = 'highpass'; this.musicHP.frequency.value = 20; this.musicHP.Q.value = 0.8;
    this.musicVol = G2(0); this.musicPre.connect(this.musicLP); this.musicLP.connect(this.musicHP); this.musicHP.connect(this.musicVol); this.musicVol.connect(this.master);
    this.rev = ctx.createConvolver(); this.rev.buffer = ir; this.revOut = G2(0.32); this.rev.connect(this.revOut); this.revOut.connect(this.musicPre);
    this.sfxRev = ctx.createConvolver(); this.sfxRev.buffer = ir; this.sfxRevIn = G2(1); this.sfxRevOut = G2(0.25); this.sfxRevIn.connect(this.sfxRev); this.sfxRev.connect(this.sfxRevOut); this.sfxRevOut.connect(this.sfx);
    for (let i = 0; i < 2; i++) { const g = G2(i === 0 ? 1 : 0), r = G2(i === 0 ? 1 : 0); g.connect(this.musicPre); r.connect(this.rev); this.decks.push({ track: null, gain: g, rev: r }); }
    // ambience beds
    const loop = (buf, type, f, q, gain) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = G2(gain); s.connect(fl); fl.connect(g); g.connect(this.amb); s.start(0, Math.random()); return { s, f: fl, g }; };
    this.ocean = loop(this.noise, 'lowpass', 650, 0.5, 0); this.city = loop(this.brown, 'lowpass', 300, 0.6, 0); this.wind = loop(this.noise, 'bandpass', 520, 0.6, 0); this.crowd = loop(this.noise, 'bandpass', 950, 1.1, 0);
    this.screech = loop(this.noise, 'bandpass', 1500, 3.5, 0); this.screech.g.disconnect(); this.screech.g.connect(this.sfx);
    // engine voice
    const e = this.eng = {}; e.o1 = ctx.createOscillator(); e.o1.type = 'sawtooth'; e.o2 = ctx.createOscillator(); e.o2.type = 'square'; e.o3 = ctx.createOscillator(); e.o3.type = 'triangle';
    e.f = ctx.createBiquadFilter(); e.f.type = 'lowpass'; e.f.frequency.value = 600; e.f.Q.value = 2.5; e.ws = ctx.createWaveShaper(); const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.6); } e.ws.curve = cv;
    e.g = G2(0); e.m1 = G2(0.5); e.m2 = G2(0.35); e.m3 = G2(0.3); e.o1.connect(e.m1); e.o2.connect(e.m2); e.o3.connect(e.m3); e.m1.connect(e.f); e.m2.connect(e.f); e.m3.connect(e.f); e.f.connect(e.ws); e.ws.connect(e.g); e.g.connect(this.sfx);
    e.rum = loop(this.brown, 'lowpass', 180, 1, 0); e.rum.g.disconnect(); e.rum.g.connect(this.sfx);
    e.o1.start(); e.o2.start(); e.o3.start(); e.gear = 1; e.on = false;
    // siren voice
    const sv = this.sir = {}; sv.o = ctx.createOscillator(); sv.o.type = 'square'; sv.f = ctx.createBiquadFilter(); sv.f.type = 'bandpass'; sv.f.frequency.value = 1300; sv.f.Q.value = 0.9; sv.g = G2(0); sv.pan = ctx.createStereoPanner(); sv.o.connect(sv.f); sv.f.connect(sv.g); sv.g.connect(sv.pan); sv.pan.connect(this.sfx); sv.o.start();
    // horn voice
    const hv = this.hornV = {}; hv.o1 = ctx.createOscillator(); hv.o2 = ctx.createOscillator(); hv.o1.type = hv.o2.type = 'square'; hv.o1.frequency.value = 415; hv.o2.frequency.value = 523; hv.f = ctx.createBiquadFilter(); hv.f.type = 'lowpass'; hv.f.frequency.value = 2200; hv.g = G2(0); hv.o1.connect(hv.f); hv.o2.connect(hv.f); hv.f.connect(hv.g); hv.g.connect(this.sfx); hv.o1.start(); hv.o2.start();
    this.ready = true; this.initSongs();
    setInterval(() => this.schedule(), 25);
  },
  resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); },
  now() { return this.ctx ? this.ctx.currentTime : 0; },
  setTarget(param, v, tc = 0.08) { param.setTargetAtTime(v, this.ctx.currentTime, tc); },
  /* ---- music transport ---- */
  setStation(id, deck = 0) {
    if (!this.ready) return; const d = this.decks[deck]; if (d.track === id) return;
    d.track = id; if (deck === 0) this.curStation = id;
    if (this.sdecks[deck]) { if (id && STATIONS[id].songs && STATIONS[id].songs.length && !this.songFail) { this.songStation(deck, id); return; } this.songStop(deck); }
    if (id && deck === 0 && STATIONS[id].bpm !== this.bpm) { this.bpm = STATIONS[id].bpm; this.step = 0; this.nextT = this.ctx.currentTime + 0.06; this.startT = this.nextT; }
    if (id && !this.playing) { this.playing = true; this.step = 0; this.nextT = this.ctx.currentTime + 0.06; this.startT = this.nextT; }
  },
  schedule() {
    if (!this.ready || !this.playing) return;
    const ctx = this.ctx, sd = 60 / this.bpm / 4;
    if (this.nextT < ctx.currentTime - 0.3) { this.nextT = ctx.currentTime + 0.05; this.startT = this.nextT - this.step * sd; }
    while (this.nextT < ctx.currentTime + 0.14) {
      this.decks.forEach((d, i) => { if (!d.track || (this.sdecks[i] && this.sdecks[i].live)) return; try { STATIONS[d.track].step(this.step, this.nextT, sd, d.gain, d.rev); } catch (e) { /* keep music alive */ } });
      this.nextT += sd; this.step++;
    }
  },
  beatAt() { const sb = this.songBeatNow(); if (sb) { this.bpm = sb.bpm; return sb.phase; } if (!this.ready || !this.playing) return (G.elapsed * this.bpm / 60) % 1; const b = (this.ctx.currentTime - this.startT) / (60 / this.bpm); return ((b % 1) + 1) % 1; },
  /* ---- per-frame update: music context (muffled outside clubs/cars), ambience, engine ---- */
  update(dt) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, P = player.pos;
    this.beatPhase = this.beatAt();
    // music emitter selection
    let station = null, vol = 0, lp = 18000, hp = 20;
    if (DJ.active) { station = this.decks[0].track || DJ.genre || 'tileo'; vol = 1; lp = DJ.lp; hp = DJ.hp; this.djUpdate(dt); }
    else if (player.mode === 'car' && player.car && player.car.radioOn && player.car.radio) { station = player.car.radio; vol = 0.8; lp = player.car.isBoat ? 9000 : 15000; }
    else {
      for (const c of INTERIORS) {
        if (!c.music) continue; const r = c.rect, inside = inInterior(c, P.x, P.y, P.z);
        const cx = clamp(P.x, r.x0, r.x1), cz = clamp(P.z, r.z0, r.z1), dy = c.y0 === undefined ? 0 : P.y < c.y0 ? c.y0 - P.y : P.y > c.y1 ? P.y - c.y1 : 0, d = Math.hypot(P.x - cx, P.z - cz, dy * 1.6);
        const nightBoost = c.outdoor ? (0.5 + 0.5 * LIGHTS.dayF + LIGHTS.nightF * 0.4) : 1;
        let v = 0, l = 18000;
        if (inside) { v = c.outdoor ? 0.75 : 0.85; l = 18000; } else if (d < 55) { const k = 1 - d / 55; v = Math.pow(k, 1.6) * (c.outdoor ? 0.6 : 0.5) * nightBoost; l = c.outdoor ? 900 + k * 4000 : 260 + k * 650; }
        if (c.practice && !inside) v *= 0.3;
        if (v > vol) { vol = v; lp = l; station = c.music; }
      }
      const lc = G.lastCar;
      if (lc && lc.radioOn && lc.radio && lc.active) { const d = lc.pos.distanceTo(P); if (d < 20) { const open = lc.spec.convertible || lc.isBoat || lc.sunroofOpen; const v = Math.pow(1 - d / 20, 1.5) * (open ? 0.55 : 0.32); if (v > vol) { vol = v; lp = open ? 2400 : 520; station = lc.radio; } } }
    }
    if (!DJ.active && this.earbuds && player.mode !== 'car' && !(G.interior && G.interiorDef && G.interiorDef.music && vol > 0.6)) { station = this.earbuds; vol = 0.62; lp = 18000; hp = 20; }
    if (station) this.setStation(station); else if (vol < 0.01 && this.musicVol.gain.value < 0.01 && !DJ.active) { this.playing = false; this.decks[0].track = null; this.curStation = null; this.songStop(0); this.songStop(1); this.decks[1].track = null; }
    this.songWatch(dt);
    this.setTarget(this.musicVol.gain, vol * CFG.music * (performance.now() < (this.duckUntil || 0) ? 0.12 : 1), 0.25); this.setTarget(this.musicLP.frequency, lp, 0.12); this.setTarget(this.musicHP.frequency, hp, 0.1);
    // ambience
    const beachD = Math.abs(P.x + 917), oceanV = (P.x < -780 ? clamp(1 - beachD / 160, 0, 1) : 0) * 0.5 + (Math.abs(P.z) < 14 && P.x < 40 && P.x > -560 ? 0.12 : 0) + (P.z > 380 ? 0.12 : 0);
    const surge = 0.65 + 0.35 * Math.pow(Math.sin(t * 0.45), 2);
    this.setTarget(this.ocean.g.gain, oceanV * surge, 0.3); this.setTarget(this.ocean.f.frequency, 450 + surge * 500, 0.3);
    const urban = P.x > 170 ? 1 : P.x > 40 ? 0.7 : P.x > -560 ? 0.35 : 0.45;
    this.setTarget(this.city.g.gain, 0.16 * urban * (G.interior ? 0.3 : 1), 0.5);
    const yborNight = (P.x > 395 && P.x < 910 && P.z > -345 && P.z < -100) ? (0.35 + LIGHTS.nightF * 0.65) : 0;
    const hol = WORLD.hollander ? Math.max(0, 1 - Math.hypot(P.x + 795, P.z - 75) / 45) : 0;
    this.setTarget(this.crowd.g.gain, (yborNight * 0.09 + hol * 0.08) * (0.7 + 0.3 * Math.sin(t * 0.7)) + (DJ.active ? 0.05 + DJ.hype / 900 : 0), 0.4);
    const spd = player.car ? Math.abs(player.car.speed) : player.sprinting ? 7 : 0, open = player.car && (player.car.spec.convertible || player.car.sunroofOpen || player.car.isBoat);
    this.setTarget(this.wind.g.gain, clamp(spd / 50, 0, 1) * (open ? 0.22 : 0.07), 0.2); this.setTarget(this.wind.f.frequency, 300 + spd * 22, 0.2);
    // tire screech
    const sk = player.car && !player.car.isBoat ? player.car.skid : 0; this.setTarget(this.screech.g.gain, sk * 0.16, 0.05); this.setTarget(this.screech.f.frequency, 1100 + sk * 900 + Math.sin(t * 30) * 100, 0.05);
    // engine
    this.updateEngine(dt);
    // siren from nearest active police
    let sd = 1e9, sp = null; for (const v of VEHICLES) if (v.siren && v.active) { const d = v.pos.distanceTo(P); if (d < sd) { sd = d; sp = v; } }
    if (sp && sd < 260) { const wail = WANTED.level >= 3 ? (Math.sin(t * 9) > 0 ? 1650 : 1150) : 900 + 520 * (0.5 + 0.5 * Math.sin(t * Math.PI / 1.4)); this.setTarget(this.sir.o.frequency, wail, 0.04); this.setTarget(this.sir.g.gain, Math.pow(1 - sd / 260, 2) * 0.12, 0.1); this.setTarget(this.sir.pan.pan, this.panOf(sp.pos), 0.1); }
    else this.setTarget(this.sir.g.gain, 0, 0.2);
    // horn
    const horn = player.mode === 'car' && INPUT.held('KeyH') && !(player.car && player.car.police && player.car.siren && false);
    this.setTarget(this.hornV.g.gain, horn ? (player.car && player.car.isBoat ? 0.08 : 0.13) : 0, 0.02);
    if (player.car && player.car.isBoat) { this.hornV.o1.frequency.value = 220; this.hornV.o2.frequency.value = 277; } else { this.hornV.o1.frequency.value = 415; this.hornV.o2.frequency.value = 523; }
    // bucket drummer in Ybor
    this.drumT = (this.drumT || 0) - dt; const dd = Math.hypot(P.x - 591, P.z + 191.4);
    if (dd < 30 && this.drumT <= 0) { this.drumT = 0.13; const v = (1 - dd / 30) * 0.3, r = Math.random(); if (r < 0.45) this.tom(v); else if (r < 0.8) this.rim(v * 0.7); }
    // signal ticker
    if (player.car && player.car.signal) { const tk = Math.floor(G.elapsed * 3); if (tk !== this.lastTick) { this.lastTick = tk; this.click(0.05, tk % 2 ? 1800 : 1400); } }
  },
  panOf(pos) { const dx = pos.x - camera.position.x, dz = pos.z - camera.position.z, rx = -Math.cos(CAM.yaw), rz = Math.sin(CAM.yaw); const d = Math.hypot(dx, dz) || 1; return clamp((dx * rx + dz * rz) / d, -0.9, 0.9); },
  attn(pos, range = 70) { if (!pos) return 1; const d = Math.hypot(pos.x - player.pos.x, pos.z - player.pos.z); return Math.pow(clamp(1 - d / range, 0, 1), 2); },
  startEngine(v) { if (!this.ready) return; const e = this.eng; e.on = true; e.kind = v.isBoat ? 'boat' : v.spec.kind === 'exotic' ? 'exotic' : v.police ? 'v8' : v.spec.kind === 'suv' || v.spec.kind === 'pickup' ? 'truck' : 'four';
    const t = this.ctx.currentTime; this.noiseHit(this.sfx, t, 0.35, 'lowpass', 300, 1, 0.3, 0.05); const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(30, t); o.frequency.linearRampToValueAtTime(90, t + 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.75); },
  stopEngine() { if (!this.ready) return; this.eng.on = false; },
  updateEngine(dt) {
    const e = this.eng, v = player.car;
    if (!e.on || !v) { this.setTarget(e.g.gain, 0, 0.15); this.setTarget(e.rum.g.gain, 0, 0.15); return; }
    const sp = Math.abs(v.speed), thr = Math.max(0, Math.abs(INPUT.move.y));
    let rpmN;
    if (v.isBoat) rpmN = clamp(sp / v.spec.maxSpeed, 0, 1) * 0.8 + thr * 0.2;
    else {
      const top = v.spec.maxSpeed, lim = [0, 0.17, 0.33, 0.5, 0.68, 0.85, 1.1].map(x => x * top);
      let gear = 1; while (gear < 6 && sp > lim[gear]) gear++;
      if (gear !== e.gear) { if (gear > e.gear) { this.setTarget(e.g.gain, 0.02, 0.01); this.noiseHit(this.sfx, this.ctx.currentTime, 0.12, 'highpass', 3000, 1, 0.025, 0.01); } e.gear = gear; }
      rpmN = clamp((sp - lim[gear - 1]) / (lim[gear] - lim[gear - 1]), 0, 1) * 0.75 + 0.15 + (sp < 1 ? thr * 0.4 : 0);
    }
    const base = { four: 1, v8: 0.72, exotic: 0.85, truck: 0.65, boat: 0.55 }[e.kind] || 1;
    const rpm = 850 + rpmN * 5600, f = rpm / 60 * 2 * base;
    const n = this.ctx.currentTime;
    e.o1.frequency.setTargetAtTime(f, n, 0.04); e.o2.frequency.setTargetAtTime(f * 0.5, n, 0.04); e.o3.frequency.setTargetAtTime(f * (e.kind === 'exotic' ? 1.5 : 1.01), n, 0.04);
    this.setTarget(e.f.frequency, 380 + thr * 1900 + rpmN * 900 + (e.kind === 'exotic' ? 600 : 0), 0.05);
    const inside = CAM.mode === 'first' ? 0.75 : 1;
    this.setTarget(e.g.gain, (0.045 + thr * 0.075 + rpmN * 0.03) * inside * (e.kind === 'boat' ? 0.8 : 1), 0.06);
    this.setTarget(e.rum.g.gain, (0.1 + thr * 0.12) * (e.kind === 'boat' ? 1.6 : e.kind === 'v8' || e.kind === 'truck' ? 1.2 : 0.8), 0.08); this.setTarget(e.rum.f.frequency, 120 + rpmN * 220, 0.08);
  },
  /* ---- primitives ---- */
  noiseHit(out, t, vol, type, freq, q, dur, attack = 0.002, pan = 0) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return f;
  },
  tone(out, t, type, f0, f1, dur, vol, attack = 0.003) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); return o;
  },
  /* ---- sound effects ---- */
  bell(pos) { if (!this.ctx) return; const t = this.ctx.currentTime, d = pos ? Math.max(1, pos.distanceTo(G.focus)) : 1, v = clamp(1.6 / Math.sqrt(d), 0.04, 0.5); for (let k = 0; k < 2; k++) { this.tone(this.sfx, t + k * 0.32, 'triangle', 1320, 1310, 0.9, v); this.tone(this.sfx, t + k * 0.32, 'sine', 2640, 2600, 0.5, v * 0.4); } },
  crow(pos) { if (!this.ctx) return; const t = this.ctx.currentTime, d = Math.max(1, pos.distanceTo(G.focus)), v = clamp(2 / Math.sqrt(d), 0.03, 0.3); const f = [[700, 900, 0.12], [900, 1150, 0.12], [1100, 1300, 0.18], [1250, 800, 0.55]]; let tt = t; for (const [a, b, du] of f) { this.tone(this.sfx, tt, 'sawtooth', a, b, du, v * 0.5); this.tone(this.sfx, tt, 'square', a * 1.5, b * 1.5, du, v * 0.15); tt += du * 0.9; } },
  footstep(surface, v) {
    if (!this.ready) return; const t = this.ctx.currentTime, o = this.sfx, k = v * (G.interior ? 0.8 : 1);
    if (surface === 'wood') { this.noiseHit(o, t, 0.16 * k, 'bandpass', 420, 2.2, 0.1); this.tone(o, t, 'sine', 190, 120, 0.08, 0.09 * k); }
    else if (surface === 'sand') this.noiseHit(o, t, 0.1 * k, 'lowpass', 1600, 0.7, 0.16, 0.03);
    else if (surface === 'grass') this.noiseHit(o, t, 0.08 * k, 'bandpass', 2600, 0.8, 0.1, 0.01);
    else if (surface === 'pool' || surface === 'water') this.noiseHit(o, t, 0.14 * k, 'lowpass', 900, 0.8, 0.25, 0.02);
    else { this.noiseHit(o, t, 0.1 * k, 'highpass', 1800, 0.7, 0.045); this.tone(o, t, 'sine', 110, 60, 0.05, 0.08 * k); }
  },
  whoosh(v) { if (!this.ready) return; this.noiseHit(this.sfx, this.ctx.currentTime, 0.05 * v, 'bandpass', 900, 1, 0.2, 0.05); },
  thud(v, pos) { if (!this.ready) return; const a = this.attn(pos) * v, t = this.ctx.currentTime; this.tone(this.sfx, t, 'sine', 120, 45, 0.25, 0.35 * a); this.noiseHit(this.sfx, t, 0.2 * a, 'lowpass', 700, 1, 0.15); },
  crash(v, pos) { if (!this.ready) return; const a = this.attn(pos, 120) * v, t = this.ctx.currentTime, p = pos ? this.panOf(pos) : 0; if (a < 0.01) return; this.noiseHit(this.sfx, t, 0.5 * a, 'lowpass', 1400, 0.8, 0.35, 0.002, p); this.tone(this.sfx, t, 'sine', 90, 35, 0.35, 0.45 * a);
    for (let i = 0; i < 4; i++) this.tone(this.sfxRevIn, t + Math.random() * 0.05, 'triangle', 600 + Math.random() * 1800, 300 + Math.random() * 500, 0.3 + Math.random() * 0.3, 0.05 * a); },
  clank(type, v, pos) { if (!this.ready) return; const a = this.attn(pos, 50) * v, t = this.ctx.currentTime; if (type === 'cone') { this.tone(this.sfx, t, 'triangle', 300, 180, 0.15, 0.2 * a); this.noiseHit(this.sfx, t, 0.12 * a, 'bandpass', 800, 1.5, 0.12); } else if (type === 'can') { for (let i = 0; i < 3; i++) this.tone(this.sfx, t + i * 0.02, 'square', 220 + i * 170, 120, 0.25, 0.06 * a); this.noiseHit(this.sfx, t, 0.2 * a, 'bandpass', 1200, 2, 0.3); } else { this.tone(this.sfxRevIn, t, 'triangle', 900, 700, 0.6, 0.12 * a); this.tone(this.sfx, t, 'triangle', 1400, 1300, 0.4, 0.06 * a); } },
  splash(v) { if (!this.ready) return; const t = this.ctx.currentTime; this.noiseHit(this.sfx, t, 0.35 * v, 'lowpass', 1300, 0.8, 0.9, 0.02); this.noiseHit(this.sfx, t + 0.05, 0.15 * v, 'highpass', 3000, 0.7, 0.4, 0.02); },
  door(v, pos) { if (!this.ready) return; const a = this.attn(pos, 40) * v, t = this.ctx.currentTime; this.tone(this.sfx, t, 'sine', 160, 70, 0.14, 0.4 * a); this.noiseHit(this.sfx, t, 0.15 * a, 'bandpass', 1500, 1.5, 0.06); },
  honk(pos, v) { if (!this.ready) return; const a = this.attn(pos, 120) * v, t = this.ctx.currentTime, p = this.panOf(pos); if (a < 0.01) return; for (const f of [392, 494]) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(), pn = this.ctx.createStereoPanner(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06 * a, t + 0.02); g.gain.setValueAtTime(0.06 * a, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); pn.pan.value = p; o.connect(g); g.connect(pn); pn.connect(this.sfx); o.start(t); o.stop(t + 0.5); } },
  click(v, f = 1500) { if (!this.ready) return; this.tone(this.ui, this.ctx.currentTime, 'square', f, f * 0.8, 0.02, v); },
  tap() { if (!this.ready) return; this.tone(this.ui, this.ctx.currentTime, 'sine', 1300, 1100, 0.05, 0.1); },
  notif() { if (!this.ready) return; const t = this.ctx.currentTime; this.tone(this.ui, t, 'sine', 880, 880, 0.12, 0.12); this.tone(this.ui, t + 0.11, 'sine', 1320, 1320, 0.18, 0.12); },
  cash() { if (!this.ready) return; const t = this.ctx.currentTime; this.noiseHit(this.ui, t, 0.15, 'highpass', 4000, 1, 0.05); this.tone(this.ui, t + 0.04, 'sine', 1568, 1568, 0.35, 0.15); this.tone(this.ui, t + 0.1, 'sine', 2093, 2093, 0.5, 0.15); },
  shutter() { if (!this.ready) return; const t = this.ctx.currentTime; this.noiseHit(this.ui, t, 0.35, 'highpass', 2500, 0.8, 0.03); this.tone(this.ui, t, 'sine', 200, 80, 0.05, 0.25); this.noiseHit(this.ui, t + 0.07, 0.3, 'highpass', 2000, 0.8, 0.04); this.tone(this.ui, t + 0.07, 'sine', 160, 70, 0.05, 0.2); },
  alert() { if (!this.ready) return; const t = this.ctx.currentTime; for (let i = 0; i < 2; i++) this.tone(this.ui, t + i * 0.16, 'square', 980, 980, 0.12, 0.07); },
  busted() { if (!this.ready) return; const t = this.ctx.currentTime; [523, 415, 330, 262].forEach((f, i) => this.tone(this.ui, t + i * 0.22, 'triangle', f, f * 0.98, 0.3, 0.18)); },
  missionPass() { if (!this.ready) return; const t = this.ctx.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone(this.ui, t + i * 0.09, 'triangle', f, f, 0.5, 0.14); this.tone(this.ui, t + i * 0.09, 'sine', f / 2, f / 2, 0.5, 0.08); }); this.tone(this.ui, t, 'sine', 65, 55, 1.2, 0.25); },
  missionFail() { if (!this.ready) return; const t = this.ctx.currentTime; [392, 370, 349, 262].forEach((f, i) => this.tone(this.ui, t + i * 0.25, 'sawtooth', f, f, 0.35, 0.06)); },
  ring() { if (!this.ready) return; const t = this.ctx.currentTime; for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { this.tone(this.ui, t + k * 1.1 + i * 0.07, 'sine', 1200, 1200, 0.06, 0.06); this.tone(this.ui, t + k * 1.1 + i * 0.07, 'sine', 1500, 1500, 0.06, 0.04); } },
  tom(v) { const t = this.ctx.currentTime; this.tone(this.sfx, t, 'sine', 170 + Math.random() * 40, 90, 0.2, v); this.noiseHit(this.sfx, t, v * 0.4, 'lowpass', 600, 1, 0.08); },
  rim(v) { const t = this.ctx.currentTime; this.noiseHit(this.sfx, t, v, 'bandpass', 2400, 4, 0.05); this.tone(this.sfx, t, 'triangle', 800, 700, 0.04, v * 0.4); },
  cheer(v) { if (!this.ready) return; const t = this.ctx.currentTime; const f = this.noiseHit(this.sfx, t, 0.25 * v, 'bandpass', 1400, 0.6, 1.6, 0.3); f.frequency.linearRampToValueAtTime(2200, t + 1.2); for (let i = 0; i < 5; i++) { const s = 500 + Math.random() * 500; this.tone(this.sfxRevIn, t + Math.random() * 0.4, 'sawtooth', s, s * 1.4, 0.4 + Math.random() * 0.4, 0.015 * v); } },
  airhorn() { if (!this.ready) return; const t = this.ctx.currentTime, out = this.musicPre; [[0, 0.16], [0.2, 0.16], [0.4, 0.75]].forEach(([o, d]) => { for (const f of [466, 470, 233, 699]) { const os = this.ctx.createOscillator(), g = this.ctx.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f * 1.03, t + o); os.frequency.exponentialRampToValueAtTime(f, t + o + 0.06); os.frequency.setValueAtTime(f, t + o + d - 0.05); os.frequency.exponentialRampToValueAtTime(f * 0.94, t + o + d); g.gain.setValueAtTime(0.0001, t + o); g.gain.exponentialRampToValueAtTime(0.05, t + o + 0.015); g.gain.setValueAtTime(0.05, t + o + d - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + o + d); os.connect(g); g.connect(out); g.connect(this.rev); os.start(t + o); os.stop(t + o + d + 0.05); } }); },
  bassDrop() { if (!this.ready) return; const t = this.ctx.currentTime, out = this.musicPre; this.tone(out, t, 'sine', 110, 32, 2.2, 0.75, 0.005); this.tone(out, t, 'sawtooth', 55, 30, 1.2, 0.12); this.noiseHit(out, t, 0.5, 'lowpass', 900, 0.8, 1.0); this.noiseHit(this.rev, t, 0.4, 'bandpass', 2500, 0.6, 1.4);
    const f = this.musicLP.frequency; f.cancelScheduledValues(t); f.setValueAtTime(250, t); f.exponentialRampToValueAtTime(18000, t + 1.5); },
  scratch() { if (!this.ready) return; const t = this.ctx.currentTime; for (let i = 0; i < 4; i++) { const f = this.noiseHit(this.musicPre, t + i * 0.09, 0.22, 'bandpass', 800, 3, 0.085, 0.005); f.frequency.setValueAtTime(i % 2 ? 2400 : 500, t + i * 0.09); f.frequency.exponentialRampToValueAtTime(i % 2 ? 500 : 2400, t + i * 0.09 + 0.08); } },
  say(text) { try { if (!('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(text); u.rate = 1.05; u.pitch = 0.85; u.volume = CFG.volume; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* no speech */ } },
};

/* ---------- instruments (scheduled at exact audio times) ---------- */
function iKick(out, t, v = 1, p = 1) { const A = AUDIO, c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(155 * p, t); o.frequency.exponentialRampToValueAtTime(44 * p, t + 0.12); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.45); A.noiseHit(out, t, 0.06 * v, 'highpass', 2500, 0.7, 0.012); }
function iHat(out, t, v, open) { AUDIO.noiseHit(out, t, v, 'highpass', open ? 7000 : 8500, 0.9, open ? 0.22 : 0.045); }
function iClap(out, rev, t, v) { const A = AUDIO; for (let i = 0; i < 3; i++) A.noiseHit(out, t + i * 0.011, v * 0.8, 'bandpass', 1150, 1.4, 0.03); A.noiseHit(out, t + 0.03, v, 'bandpass', 1150, 1.2, 0.2); A.noiseHit(rev, t + 0.03, v * 0.6, 'bandpass', 1500, 1, 0.25); }
function iSnare(out, rev, t, v, tone = 190, gated = false) { const A = AUDIO; A.noiseHit(out, t, v, 'bandpass', 1900, 0.8, gated ? 0.28 : 0.18); A.tone(out, t, 'triangle', tone, tone * 0.82, 0.12, v * 0.6); if (rev) A.noiseHit(rev, t, v * (gated ? 1.3 : 0.4), 'bandpass', 2200, 0.7, gated ? 0.35 : 0.2); }
function iConga(out, t, f, v) { const A = AUDIO; A.tone(out, t, 'sine', f * 1.5, f, 0.18, v); A.noiseHit(out, t, v * 0.25, 'bandpass', f * 6, 3, 0.03); }
function iSynth(out, rev, t, freqs, dur, o) {
  const A = AUDIO, c = A.ctx, f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'lowpass'; f.Q.value = o.q || 1; const cut = o.cut || 2000; f.frequency.setValueAtTime(cut + (o.env || 0), t); f.frequency.exponentialRampToValueAtTime(Math.max(80, cut), t + (o.envT || 0.15));
  const v = o.v || 0.1, at = o.attack || 0.005, rel = o.release || 0.1;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + at); g.gain.setValueAtTime(v, t + Math.max(at, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
  f.connect(g); g.connect(out); if (rev && o.rev) { const r = c.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(rev); }
  for (const fr of freqs) for (const dt of (o.detune || [0])) { const os = c.createOscillator(); os.type = o.type || 'sawtooth'; os.frequency.setValueAtTime(fr, t); os.detune.value = dt; if (o.glide) os.frequency.exponentialRampToValueAtTime(o.glide, t + dur * 0.6); os.connect(f); os.start(t); os.stop(t + dur + rel + 0.05); }
}
function iRhodes(out, rev, t, freqs, dur, v) {
  const A = AUDIO, c = A.ctx;
  for (const fr of freqs) { const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain(); car.type = 'sine'; mod.type = 'sine'; car.frequency.value = fr; mod.frequency.value = fr * 1.0; mg.gain.setValueAtTime(fr * 1.8, t); mg.gain.exponentialRampToValueAtTime(fr * 0.2, t + 0.5);
    mod.connect(mg); mg.connect(car.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); car.connect(g); g.connect(out); const r = c.createGain(); r.gain.value = 0.5; g.connect(r); r.connect(rev);
    car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05); }
}
function iRiser(out, rev, t, dur, v) { const f = AUDIO.noiseHit(out, t, v, 'bandpass', 400, 2, dur, dur * 0.95); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(6000, t + dur); }

/* ---------- station sequencers (16th-note steps) ---------- */
function stepTileo(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), sec = Math.floor(bar / 8) % 4;
  const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], ch = prog[bar % 4], root = ch[0] - 24;
  const kickOn = sec !== 2 || (bar % 8 === 7 && s >= 8);
  if (s % 4 === 0 && kickOn) iKick(out, t, 0.9);
  if ((sec === 1 || sec === 3) && (s === 4 || s === 12)) iClap(out, rev, t, 0.32);
  if (sec !== 2) { if (s % 4 === 2) iHat(out, t, 0.13, true); else if (s % 2 === 1) iHat(out, t, 0.05, false); } else if (s % 2 === 0) iHat(out, t, 0.035, false);
  if ((sec === 1 || sec === 3 || (sec === 0 && bar % 8 >= 4)) && (s % 4 === 2 || s % 4 === 3)) iSynth(out, null, t, [midi(root + (s % 8 === 7 ? 12 : 0))], sd * 0.85, { v: 0.2, cut: 300, env: 1400, envT: 0.09, q: 7, release: 0.04 });
  if (sec === 3 && (s === 3 || s === 10)) iSynth(out, rev, t, ch.map(n => midi(n)), sd * 1.4, { v: 0.05, cut: 1800, env: 2500, envT: 0.12, detune: [-9, 9], rev: 0.6, release: 0.12 });
  if ((sec === 2 || sec === 3) && s === 0 && bar % 2 === 0) iSynth(out, rev, t, ch.map(n => midi(n - 12)), sd * 31, { v: 0.022, cut: 900, attack: 0.6, release: 0.8, detune: [-12, 12], rev: 1 });
  if (sec === 2) { const arp = [ch[0], ch[1], ch[2], ch[1] + 12]; iSynth(out, rev, t, [midi(arp[s % 4] + 12)], sd * 0.9, { v: 0.05, type: 'square', cut: 1500 + 900 * Math.sin(i * 0.07), env: 1500, envT: 0.08, rev: 0.7, release: 0.06 }); }
  if (sec === 2 && bar % 8 === 7 && s === 0) iRiser(rev, null, t, sd * 16, 0.06);
  if (sec === 2 && bar % 8 === 7 && s >= 8) iSnare(out, null, t, 0.04 + (s - 8) * 0.012);
}
function step813(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), sec = Math.floor(bar / 8) % 2;
  const prog = [[53, 56, 60, 63, 67], [49, 53, 56, 60], [46, 49, 53, 56], [48, 52, 55, 58]], ch = prog[bar % 4];
  const tt = t + (s % 2 === 1 ? sd * 0.17 : 0);
  if (s === 0 || s === 7 || s === 10 || (s === 14 && bar % 2)) iKick(out, tt, 0.95, 0.8);
  if (s === 4 || s === 12) { iSnare(out, rev, tt, 0.22, 185); iClap(out, rev, tt, 0.16); }
  if (s % 2 === 0) iHat(out, tt, 0.07, false);
  if (bar % 4 === 3 && s >= 12) { iHat(out, tt, 0.045, false); iHat(out, tt + sd / 3, 0.04, false); iHat(out, tt + sd * 2 / 3, 0.04, false); }
  if (s === 6 && bar % 2 === 0) iHat(out, tt, 0.09, true);
  if (s === 0 || s === 7 || s === 10) iSynth(out, null, tt, [midi(ch[0] - 24 + (s === 10 ? 7 : 0))], sd * (s === 0 ? 5 : 2.6), { type: 'sine', v: 0.38, cut: 600, release: 0.12, glide: s === 7 ? midi(ch[0] - 24) * 0.94 : 0 });
  if (s === 0 || (s === 10 && sec === 1)) iRhodes(out, rev, tt, ch.map(n => midi(n)), sd * 6.5, 0.035);
  if (sec === 1 && [0, 3, 6, 8, 11, 14].includes(s) && ((bar * 7 + s * 3) % 5) < 3) { const sc = [65, 68, 70, 72, 75, 77]; iSynth(out, rev, tt, [midi(sc[(bar * 3 + s) % sc.length])], sd * 1.6, { type: 'triangle', v: 0.05, cut: 2500, attack: 0.02, rev: 0.8, release: 0.15 }); }
}
function stepSynth(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), sec = Math.floor(bar / 8) % 2;
  const prog = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], ch = prog[Math.floor(bar / 2) % 4];
  if (s === 0 || s === 8 || (sec === 1 && (s === 4 || s === 12) && false)) iKick(out, t, 0.85);
  if (sec === 1 && s % 4 === 0) iKick(out, t, 0.7);
  if (s === 4 || s === 12) iSnare(out, rev, t, 0.2, 200, true);
  if (s % 2 === 0) iHat(out, t, 0.04, false);
  if (s % 2 === 0) iSynth(out, null, t, [midi(ch[0] - 24 + (s % 4 === 2 ? 12 : 0))], sd * 1.7, { v: 0.15, cut: 420, env: 900, envT: 0.12, q: 4, release: 0.05 });
  const arp = [ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1]]; iSynth(out, rev, t, [midi(arp[i % 6] + 12)], sd * 0.8, { v: 0.035, type: 'square', cut: 2400, env: 1200, envT: 0.06, rev: 0.6, release: 0.05 });
  if (s === 0 && bar % 2 === 0) iSynth(out, rev, t, ch.map(n => midi(n)), sd * 31, { v: 0.025, cut: 1300, attack: 0.5, release: 1, detune: [-14, 0, 14], rev: 0.9 });
  if (sec === 1) { const motif = [74, 72, 69, 72, 74, 77, 76, 72]; if (s % 4 === 0) iSynth(out, rev, t, [midi(motif[(bar * 4 + s / 4) % 8])], sd * 3.5, { v: 0.045, cut: 3000, attack: 0.03, detune: [-6, 6], rev: 0.8, release: 0.2 }); }
}
function stepYbor(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), sec = Math.floor(bar / 8) % 2;
  const prog = [[53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64]], ch = prog[bar % 4];
  if (s % 4 === 0) iKick(out, t, 0.88);
  if (s === 4 || s === 12) iClap(out, rev, t, 0.25);
  iHat(out, t, s % 4 === 2 ? 0.1 : 0.03, s % 4 === 2);
  if ([3, 6, 10, 11, 14].includes(s)) iConga(out, t, [210, 280, 210, 320, 280][[3, 6, 10, 11, 14].indexOf(s)], 0.12);
  if (s % 2 === 0) iSynth(out, null, t, [midi(ch[0] - 24 + (s % 8 === 6 ? 12 : 0))], sd * 0.9, { v: 0.16, cut: 250 + 1800 * (0.5 + 0.5 * Math.sin(i * 0.09)), env: 1200, envT: 0.07, q: 12, release: 0.04 });
  if (sec === 1 && (s === 2 || s === 6 || s === 10 || s === 14)) iSynth(out, rev, t, ch.map(n => midi(n + 12)), sd * 0.7, { v: 0.03, type: 'triangle', cut: 3500, rev: 0.6, release: 0.06 });
  if (s === 0 && bar % 4 === 0) iSynth(out, rev, t, ch.map(n => midi(n - 12)), sd * 60, { v: 0.018, cut: 1100, attack: 1.2, release: 1.2, detune: [-10, 10], rev: 1 });
}

/* ---------- venue genres (Ybor rebuild) ---------- */
function stepSalsa(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), ch = [[57, 60, 64], [62, 65, 69], [52, 56, 59], [57, 60, 64]][bar % 4];
  if ([0, 3, 6, 10, 12].includes(s) && (bar % 2 ? s !== 0 : true)) A_clave(out, t, 0.12);
  if ([2, 3, 6, 7, 10, 11, 14, 15].includes(s)) iConga(out, t, s % 4 === 3 ? 220 : 330, 0.18);
  if (s % 2 === 0) iHat(out, t, 0.035, false);
  if ([3, 6, 11, 14].includes(s)) iSynth(out, null, t, [midi(ch[0] - 24 + (s > 8 ? 7 : 0))], sd * 2.4, { type: 'sine', v: 0.32, cut: 700, release: 0.1 });
  if (s % 2 === 1 || s === 0) iRhodes(out, rev, t, [midi(ch[(s >> 1) % 3] + 12), midi(ch[((s >> 1) + 1) % 3] + 12)], sd * 0.9, 0.03);
  if (bar % 4 === 3 && s === 12) iSynth(out, rev, t, [midi(ch[0] + 12), midi(ch[2] + 12)], sd * 3, { type: 'sawtooth', v: 0.05, cut: 2200, attack: 0.01, rev: 0.5 });
}
function A_clave(out, t, v) { AUDIO.tone(out, t, 'square', 2400, 2300, 0.05, v * 0.4); }
function stepRock(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), ch = [52, 48, 55, 50][bar % 4];
  if (s === 0 || s === 8 || s === 10) iKick(out, t, 1, 0.9);
  if (s === 4 || s === 12) iSnare(out, rev, t, 0.3, 200);
  if (s % 2 === 0) iHat(out, t, s % 4 === 2 ? 0.08 : 0.05, s === 14);
  if (s % 2 === 0) iSynth(out, null, t, [midi(ch - 12)], sd * 1.8, { type: 'sawtooth', v: 0.16, cut: 500, release: 0.05 });
  if (s === 0 || s === 6 || s === 8 || s === 14) iSynth(out, rev, t, [midi(ch), midi(ch + 7), midi(ch + 12)], sd * (s === 6 || s === 14 ? 1.8 : 3.6), { type: 'sawtooth', v: 0.045, cut: 1700, attack: 0.004, release: 0.08, rev: 0.25 });
}
function stepDark(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), root = [45, 41, 43, 40][bar % 4];
  if (s % 4 === 0) iKick(out, t, 1, 1);
  if (s === 4 || s === 12) iSnare(out, rev, t, 0.28, 170, true);
  if (s % 2 === 1) iHat(out, t, 0.05, false);
  iSynth(out, null, t, [midi(root - 12 + (s % 2 ? 12 : 0))], sd * 0.9, { type: 'sawtooth', v: 0.12, cut: 420 + 300 * Math.sin(i * 0.05), release: 0.04 });
  if (s % 4 === 2) iSynth(out, rev, t, [midi(root + [12, 15, 19, 22][(i >> 2) % 4])], sd * 1.6, { type: 'square', v: 0.035, cut: 1900, attack: 0.01, rev: 0.7 });
  if (s === 0 && bar % 2 === 0) iSynth(out, rev, t, [midi(root + 12), midi(root + 15), midi(root + 19)], sd * 30, { type: 'sawtooth', v: 0.02, cut: 900, attack: 0.6, rev: 0.9 });
}
function stepChip(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), ch = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]][bar % 4];
  if (s % 4 === 0) AUDIO.tone(out, t, 'square', 160, 40, 0.08, 0.2);
  if (s === 4 || s === 12) AUDIO.noiseHit(out, t, 0.18, 'highpass', 3000, 0.7, 0.06);
  iSynth(out, null, t, [midi(ch[s % 3] + 12)], sd * 0.8, { type: 'square', v: 0.05, cut: 5000, release: 0.02 });
  if (s % 2 === 0) iSynth(out, null, t, [midi(ch[0] - 12)], sd * 1.6, { type: 'triangle', v: 0.2, cut: 2000, release: 0.02 });
  if ([0, 3, 6, 10].includes(s) && bar % 2) iSynth(out, null, t, [midi(ch[(s + bar) % 3] + 24)], sd * 1.5, { type: 'square', v: 0.03, cut: 6000, release: 0.03 });
}
function stepLounge(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), ch = [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]][bar % 4];
  const tt = t + (s % 2 === 1 ? sd * 0.22 : 0);
  if (s % 4 === 0) iKick(out, tt, 0.35, 0.7);
  if (s % 2 === 0) AUDIO.noiseHit(out, tt, 0.05, 'bandpass', 6000, 0.6, 0.12);
  if (s % 4 === 0 || s === 6) iSynth(out, null, tt, [midi(ch[0] - 24 + (s === 8 ? 7 : s === 6 ? 5 : 0))], sd * 3.5, { type: 'triangle', v: 0.3, cut: 500, release: 0.15 });
  if (s === 0 || s === 7) iRhodes(out, rev, tt, ch.map(midi), sd * 5, 0.03);
  if (bar % 2 && [2, 5, 9, 12].includes(s)) iSynth(out, rev, tt, [midi(ch[(s + bar) % 4] + 12)], sd * 2, { type: 'sine', v: 0.05, cut: 3000, attack: 0.03, rev: 0.6 });
}
function stepAfro(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), ch = [[61, 64, 68], [59, 63, 66], [57, 61, 64], [59, 63, 66]][bar % 4];
  if (s === 0 || s === 6 || s === 10) iKick(out, t, 0.9, 0.8);
  if (s === 4 || s === 12) iClap(out, rev, t, 0.14);
  AUDIO.noiseHit(out, t, s % 2 ? 0.03 : 0.05, 'highpass', 9000, 0.7, 0.04);
  if ([3, 7, 11, 13].includes(s)) iConga(out, t, s === 13 ? 260 : 340, 0.14);
  if ([0, 3, 8, 11, 14].includes(s)) AUDIO.tone(out, t, 'sine', midi(ch[0] - 24) * 1.5, midi(ch[0] - 24), sd * 1.8, 0.32);
  if ([2, 5, 9, 14].includes(s)) iSynth(out, rev, t, [midi(ch[(s >> 1) % 3] + 12)], sd * 0.9, { type: 'triangle', v: 0.06, cut: 3200, release: 0.06, rev: 0.4 });
}
function stepRnb(i, t, sd, out, rev) {
  const s = i % 16, bar = Math.floor(i / 16), ch = [[61, 65, 68, 72], [58, 61, 65, 68], [56, 60, 63, 67], [54, 58, 61, 65]][bar % 4];
  const tt = t + (s % 2 === 1 ? sd * 0.14 : 0);
  if (s === 0 || s === 9 || (s === 11 && bar % 2)) iKick(out, tt, 0.9, 0.75);
  if (s === 4 || s === 12) iClap(out, rev, tt, 0.12);
  if (s % 2 === 0) iHat(out, tt, 0.05, false); if (bar % 2 && s >= 13) iHat(out, tt + sd / 2, 0.035, false);
  if (s === 0 || s === 9) iSynth(out, null, tt, [midi(ch[0] - 24)], sd * 5, { type: 'sine', v: 0.4, cut: 400, release: 0.2 });
  if (s === 0 || s === 8) iRhodes(out, rev, tt, ch.map(midi), sd * 7.5, 0.035);
}

/* ---------- DJ TILEO soundtrack engine: streams the embedded songs through the music chain ---------- */
const SONGBOOK = { byId: Object.fromEntries(SONGS.map(x => [x.id, x])), urls: {}, pending: {}, epoch: {}, order: {}, crateIx: {},
  crates: { tileo: SONGS.filter(x => x.genre === 'house').map(x => x.id), hiphop: SONGS.filter(x => x.genre === 'hiphop').map(x => x.id), rnb: SONGS.filter(x => x.genre === 'rnb').map(x => x.id), afro: SONGS.filter(x => x.genre === 'afro' || x.id === 'deep').map(x => x.id) } };
for (const x of SONGS) { let t = 0; x.beatT = x.beats.split(',').map(v => (t += +v / 1000)); }
const SONG_LEVEL = 0.62;
/** Decode an embedded song to a Blob URL once (lazy — the base64 stays out of the JS heap until needed). */
function songURL(song) {
  if (SONGBOOK.urls[song.id]) return Promise.resolve(SONGBOOK.urls[song.id]);
  if (SONGBOOK.pending[song.id]) return SONGBOOK.pending[song.id];
  const el = document.getElementById('song-' + song.id);
  if (!el) { if (/^https?:$/.test(location.protocol)) { SONGBOOK.urls[song.id] = 'music/' + song.id + '.mp3'; return Promise.resolve(SONGBOOK.urls[song.id]); } return Promise.reject(new Error('missing song ' + song.id)); }   // hosted build: songs are separate files
  const p = fetch('data:' + (el.dataset.mime || 'audio/mpeg') + ';base64,' + el.textContent.trim()).then(r => r.blob()).then(b => { const u = URL.createObjectURL(b); SONGBOOK.urls[song.id] = u; el.textContent = ''; return u; });
  SONGBOOK.pending[song.id] = p; return p;
}
/** "Live radio": each station runs on its own clock, so tuning in lands mid-song like a real broadcast. */
function stationLive(st) {
  const ids = SONGBOOK.order[st] || (SONGBOOK.order[st] = shuffleSeeded(STATIONS[st].songs.slice(), st.length * 977 + 31));
  const total = ids.reduce((a, id) => a + SONGBOOK.byId[id].dur, 0);
  if (SONGBOOK.epoch[st] === undefined) SONGBOOK.epoch[st] = Math.random() * total;
  let t = ((performance.now() / 1000 + SONGBOOK.epoch[st]) % total + total) % total;
  for (const id of ids) { const sg = SONGBOOK.byId[id]; if (t < sg.dur - 0.5) return { song: sg, at: t }; t -= sg.dur; }
  return { song: SONGBOOK.byId[ids[0]], at: 0 };
}
function shuffleSeeded(a, seed) { const r = mulberry32(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
Object.assign(AUDIO, {
  sdecks: [], earbuds: null, songFail: false, songListeners: [],
  /** Build the two streaming decks (called from init, inside the Play click so playback is unlocked). */
  initSongs() {
    const ctx = this.ctx;
    for (let i = 0; i < 2; i++) {
      const el = new Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous'; if ('preservesPitch' in el) el.preservesPitch = true;
      let src; try { src = ctx.createMediaElementSource(el); } catch (e) { this.songFail = true; return; }
      const g = ctx.createGain(); g.gain.value = 0; const send = ctx.createGain(); send.gain.value = 0.08;
      src.connect(g); g.connect(this.decks[i].gain); g.connect(send); send.connect(this.decks[i].rev);
      const sd = { i, el, g, send, song: null, station: null, live: false, ct: 0, perf: 0, rate: 1, baseRate: 1, crate: null, loading: 0, retryT: 0 };
      el.addEventListener('ended', () => { if (sd.station && sd.live) { if (sd.dj) this.djNext(i); else this.songStation(i, sd.station, true); } });
      el.addEventListener('error', () => { sd.errors = (sd.errors || 0) + 1; if (sd.errors > 3) { this.songFail = true; this.songStop(i); } });
      this.sdecks.push(sd);
    }
    // unlock both elements inside the user gesture (iOS/Safari)
    const silent = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
    for (const sd of this.sdecks) { sd.el.src = silent; const p = sd.el.play(); if (p) p.then(() => sd.el.pause()).catch(() => { }); }
  },
  songLoad(i, song, at, onPlay) {
    const sd = this.sdecks[i]; sd.loading++; const tok = sd.tok = (sd.tok || 0) + 1;
    songURL(song).then(url => {
      sd.loading--; if (tok !== sd.tok || !sd.station) return;
      const start = () => { try { sd.el.currentTime = Math.max(0, Math.min(at, song.dur - 1)); } catch (e) { /* not seekable yet */ } sd.el.playbackRate = sd.rate; const p = sd.el.play(); if (p) p.catch(() => { sd.retryT = 1.5; }); sd.ct = at; sd.perf = performance.now(); if (onPlay) onPlay(); };
      if (sd.song !== song || !sd.el.src.startsWith('blob:')) { sd.song = song; sd.el.src = url; sd.el.addEventListener('loadedmetadata', start, { once: true }); sd.el.load(); } else start();
      this.setTarget(sd.g.gain, SONG_LEVEL * song.gain, 0.05); sd.live = true;
      for (const f of this.songListeners) try { f(song, sd.station, i); } catch (e) { /* listeners are cosmetic */ }
    }).catch(() => { sd.loading--; sd.live = false; this.songFail = true; });
  },
  songStation(i, st, next = false) {
    const sd = this.sdecks[i]; if (!sd) return; sd.station = st; sd.dj = false; sd.rate = 1;
    const L = stationLive(st); this.songLoad(i, L.song, next ? 0 : L.at);
  },
  songStop(i) { const sd = this.sdecks[i]; if (!sd) return; sd.station = null; sd.live = false; sd.tok = (sd.tok || 0) + 1; sd.dj = false; try { sd.el.pause(); } catch (e) { /* ignore */ } if (this.ready) this.setTarget(sd.g.gain, 0, 0.05); },
  /** Current playback time of a deck, smoothed between the element's coarse currentTime updates. */
  songTime(sd) { const ct = sd.el.currentTime, now = performance.now(); if (ct !== sd.ct) { sd.ct = ct; sd.perf = now; } return sd.el.paused ? ct : sd.ct + Math.min(0.25, (now - sd.perf) / 1000) * sd.el.playbackRate; },
  songBeat(sd) {
    if (!sd || !sd.live || !sd.song || sd.el.paused) return null; const B = sd.song.beatT, t = this.songTime(sd) - (this.ctx.outputLatency || 0.02);
    let lo = 0, hi = B.length - 1; if (t <= B[0]) { const iv = B[1] - B[0]; return { phase: ((((t - B[0]) / iv) % 1) + 1) % 1, bpm: 60 / iv * sd.el.playbackRate, t }; }
    if (t >= B[hi]) { const iv = B[hi] - B[hi - 1]; return { phase: ((t - B[hi]) / iv) % 1, bpm: 60 / iv * sd.el.playbackRate, t }; }
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m] <= t) lo = m; else hi = m; }
    const iv = B[hi] - B[lo]; return { phase: (t - B[lo]) / iv, bpm: 60 / iv * sd.el.playbackRate, t, ix: lo };
  },
  songBeatNow() { if (!this.sdecks.length) return null; const i = DJ.active ? (DJ.xf > 0.5 ? 1 : 0) : 0; return this.songBeat(this.sdecks[i]) || this.songBeat(this.sdecks[1 - i]); },
  nowPlaying(i = 0) { const sd = this.sdecks[i]; return sd && sd.live && sd.song ? sd.song : null; },
  /** Watchdog: restart a stalled stream (autoplay refusal, tab switch, decode hiccup). */
  songWatch(dt) { for (const sd of this.sdecks) { if (!sd.station || sd.loading) continue; if (sd.el.paused && sd.live) { sd.retryT -= dt; if (sd.retryT <= 0) { sd.retryT = 2; const p = sd.el.play(); if (p) p.catch(() => { }); } } } },
  /** Skip the current song on a station (shifts that station's broadcast clock). */
  songSkip(st) { st = st || this.decks[0].track; if (!st || !STATIONS[st].songs) return; const L = stationLive(st); SONGBOOK.epoch[st] += L.song.dur - L.at + 0.6; if (this.decks[0].track === st) this.songStation(0, st, true); },
  /** Cue a specific song on a station right now. */
  songCue(id, st = 'tileo') { const ids = SONGBOOK.order[st] || (stationLive(st), SONGBOOK.order[st]); if (!ids.includes(id)) return; const L = stationLive(st); let off = 0; for (const x of ids) { if (x === id) break; off += SONGBOOK.byId[x].dur; } const total = ids.reduce((a, x) => a + SONGBOOK.byId[x].dur, 0);
    const now = ((performance.now() / 1000 + SONGBOOK.epoch[st]) % total + total) % total; SONGBOOK.epoch[st] += ((off - now) % total + total) % total + 0.01; if (this.decks[0].track === st) this.songStation(0, st, true); },
  /* ---- DJ mode: two beat-synced decks, crossfader + filters from the existing booth ---- */
  djPick(genre, avoid) { const c = SONGBOOK.crates[genre] && SONGBOOK.crates[genre].length ? SONGBOOK.crates[genre] : STATIONS.tileo.songs; let ix = SONGBOOK.crateIx[genre] || 0, id = c[ix % c.length];
    for (let k = 0; k < c.length && id === avoid; k++) id = c[++ix % c.length]; SONGBOOK.crateIx[genre] = ix + 1; return SONGBOOK.byId[id]; },
  djStart(genre) { if (!this.sdecks.length || this.songFail) return false; const a = this.djPick(genre), b = this.djPick(genre === 'tileo' ? 'hiphop' : 'tileo', a.id);
    this.songStop(1); this.djLoad(0, a, genre, false, () => this.djLoad(1, b, genre === 'tileo' ? 'hiphop' : 'tileo', true)); return true; },
  /** Load a song on a deck; when sync is on, tempo- and phase-match it to the other deck. */
  djLoad(i, song, crate, sync = true, onPlay) {
    const sd = this.sdecks[i], other = this.sdecks[1 - i], ob = sync && other.dj ? this.songBeat(other) : null;
    this.decks[i].track = 'ybor'; sd.station = 'dj'; sd.dj = true; sd.crate = crate;
    sd.baseRate = ob ? clamp(ob.bpm / song.bpm, 0.9, 1.1) : 1; sd.rate = sd.baseRate; sd.align = !!ob; sd.alignT = 0;
    const k = Math.min(16, song.beatT.length - 2), at = ob ? song.beatT[k] + ob.phase * (song.beatT[k + 1] - song.beatT[k]) + 0.05 * sd.rate : 0;
    this.songLoad(i, song, at, onPlay);
    const el = $(i ? 'djTrackB' : 'djTrackA'); if (el) el.textContent = `${song.title} · ${Math.round(song.bpm * sd.rate)} BPM`;
  },
  djNext(i) { const sd = this.sdecks[i]; this.djLoad(i, this.djPick(sd.crate || 'tileo', this.sdecks[1 - i].song && this.sdecks[1 - i].song.id), sd.crate || 'tileo', true); },
  /** Load a crate onto whichever deck is currently quiet, synced and ready to crossfade in. */
  djCue(genre) { const i = DJ.xf > 0.5 ? 0 : 1; const song = this.djPick(genre, this.sdecks[1 - i].song && this.sdecks[1 - i].song.id); this.djLoad(i, song, genre, true); return { deck: i, song }; },
  djGenre() { const sd = this.sdecks[DJ.xf > 0.5 ? 1 : 0]; return sd && sd.crate; },
  djUpdate(dt) {
    if (!this.sdecks.length || this.songFail) return; const dom = DJ.xf > 0.5 ? 1 : 0, A = this.sdecks[dom], B = this.sdecks[1 - dom];
    if (A.crate) DJ.genre = A.crate;
    // soft phase-lock: keep the follower deck's beats on the leader's
    const a = this.songBeat(A), b = this.songBeat(B);
    if (a && b) { let e = b.phase - a.phase; e -= Math.round(e);
      if (B.align) { B.alignT += dt; if (B.alignT > 0.35) { B.align = false; if (Math.abs(e) > 0.03) { const ix = b.ix ?? 0, iv = (B.song.beatT[ix + 1] || B.song.beatT[ix] + 0.47) - B.song.beatT[ix]; try { B.el.currentTime = Math.max(0, B.el.currentTime - e * iv); } catch (er) { /* not seekable */ } e = 0; } } } B.rate = B.baseRate * clamp(1 - e * 0.06, 0.97, 1.03); B.el.playbackRate = B.rate; A.el.playbackRate = A.rate = A.baseRate; }
    for (const sd of this.sdecks) if (sd.dj && sd.song && !sd.el.paused && sd.song.dur - this.songTime(sd) < 2 && !sd.queued) { sd.queued = true; setTimeout(() => { sd.queued = false; }, 4000); }
  },
});

// GTA-style now-playing toast when a new song starts on the car radio or earbuds
AUDIO.songListeners.push((song, st, i) => { if (i !== 0 || DJ.active || !G.started) return; const now = performance.now(); if (AUDIO._npLast === song.id && now - (AUDIO._npT || 0) < 20000) return; if (player.mode === 'car' || AUDIO.earbuds) { AUDIO._npLast = song.id; AUDIO._npT = now; notifyQuick(`♪ ${song.title} — ${song.artist} · ${STATIONS[st] ? STATIONS[st].name : ''}`); } });
