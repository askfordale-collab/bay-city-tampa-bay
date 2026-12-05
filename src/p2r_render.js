
/* =====================================================================================
   2c. REALISM RENDERER
       Scene → HDR target (+depth) → SSAO · god rays · motion blur · DOF → bloom → filmic grade → SMAA
       Physically based sky in a round-robin cubemap (drives reflections + image-based lighting)
       Weather: clear → cloudy → overcast → rain → thunderstorm (wet streets, puddles, lightning)
   ===================================================================================== */
const GFX = {
  u: { uFogSunDir: { value: new THREE.Vector3(0, 1, 0) }, uFogSunCol: { value: new THREE.Color(0) }, uFogParams: { value: new THREE.Vector4(0.0042, -2, 0, 0.985) },
    uWet: { value: 0 }, uRainAmt: { value: 0 }, uTime: { value: 0 }, uWindAmt: { value: 0.5 }, uNoiseTex: { value: null } },
  noiseTex: null, white: null, black: null,
};
// three.js chunk overrides: height fog + sun scattering for every built-in material
Object.assign(THREE.ShaderChunk, { fog_pars_vertex: CHUNK_FOG_PARS_VERT, fog_vertex: CHUNK_FOG_VERT, fog_pars_fragment: CHUNK_FOG_PARS_FRAG, fog_fragment: CHUNK_FOG_FRAG });
/** Global material hook: shared fog uniforms for all; wet / wind variants opt in via material.userData.gfx. */
THREE.Material.prototype.onBeforeCompile = function (shader) {
  const U = GFX.u, g = this.userData && this.userData.gfx;
  shader.uniforms.uFogSunDir = U.uFogSunDir; shader.uniforms.uFogSunCol = U.uFogSunCol; shader.uniforms.uFogParams = U.uFogParams;
  if (!g) return;
  if (g.wet && shader.fragmentShader.includes('#include <lights_physical_fragment>')) {
    Object.assign(shader.uniforms, { uWet: U.uWet, uRainAmt: U.uRainAmt, uTime: U.uTime, uNoiseTex: U.uNoiseTex });
    shader.fragmentShader = `#define WET_SURFACE\n#define WET_PUDDLES ${(g.wet.puddles ?? 1).toFixed(2)}\n#define WET_POROSITY ${(g.wet.porosity ?? 1).toFixed(2)}\nuniform float uWet;\nuniform float uRainAmt;\nuniform float uTime;\nuniform sampler2D uNoiseTex;\n`
      + shader.fragmentShader.replace('#include <lights_physical_fragment>', CHUNK_WET + '\n#include <lights_physical_fragment>');
  }
  if (g.wind && shader.vertexShader.includes('#include <begin_vertex>')) {
    Object.assign(shader.uniforms, { uTime: U.uTime, uWindAmt: U.uWindAmt });
    shader.vertexShader = '#define WIND_SWAY\nuniform float uTime;\nuniform float uWindAmt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + CHUNK_WIND);
  }
};
THREE.Material.prototype.customProgramCacheKey = function () { const g = this.userData && this.userData.gfx; return g ? JSON.stringify(g) : ''; };
const gfxWet = (m, puddles = 1, porosity = 1) => { m.userData.gfx = Object.assign(m.userData.gfx || {}, { wet: { puddles, porosity } }); return m; };
const gfxWind = m => { m.userData.gfx = Object.assign(m.userData.gfx || {}, { wind: 1 }); return m; };
function initGfxTextures() {
  const d = makeNoiseRG(); SKYJS.setNoise(d);
  const t = new THREE.DataTexture(d, 256, 256, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  GFX.noiseTex = t; GFX.u.uNoiseTex.value = t;
  const px = v => { const x = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType); x.needsUpdate = true; return x; };
  GFX.white = px(255); GFX.black = px(0);
}

/* ---------------------------------------------------------------- SKY (cubemap) */
const SKYX = { inited: false, face: 0, envT: 99, envKey: '', sunDisk: new THREE.Color(), tmp: [0, 0, 0], zen: [0, 0, 0], hz: [0, 0, 0], hzs: [0, 0, 0], T: [1, 1, 1], cloudVis: 1, cloudOff: new THREE.Vector2(0.3, 0.7) };
function initSkyX() {
  const size = QUALITY.skySize || 256;
  SKYX.cubeRT = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  SKYX.cubeCam = new THREE.CubeCamera(0.1, 100, SKYX.cubeRT);
  SKYX.scene = new THREE.Scene();
  const v3 = () => ({ value: new THREE.Vector3() }), c3 = () => ({ value: new THREE.Color(0) });
  SKYX.u = { uNoiseTex: GFX.u.uNoiseTex, uSunDir: v3(), uMoonDir: v3(), uLightDir: v3(), uSunI: { value: 22 }, uMoonI: { value: 0 }, uAtmScale: { value: 0.7 }, uNightCol: c3(), uGlowCol: c3(), uGroundCol: c3(),
    uCloudCover: { value: 0.3 }, uCloudDens: { value: 1 }, uCloudOff: { value: SKYX.cloudOff }, uFlash: { value: 0 }, uCirrus: { value: 0.4 }, uSunLight: c3(), uSkyAmb: c3(), uGroundAmb: c3(), uSteps: { value: QUALITY.skySteps || 24 }, uSeed: { value: 0 } };
  SKYX.mat = new THREE.ShaderMaterial({ uniforms: SKYX.u, vertexShader: SKYCUBE_VERT, fragmentShader: SKYCUBE_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false });
  SKYX.scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), SKYX.mat));
  SKYX.domeU = { uSkyCube: { value: SKYX.cubeRT.texture }, uSunDir: SKYX.u.uSunDir, uMoonDir: SKYX.u.uMoonDir, uSunDiskCol: { value: SKYX.sunDisk }, uNight: { value: 0 }, uTime: { value: 0 }, uFlash: SKYX.u.uFlash, uStarI: { value: 1 } };
  SKYX.domeMat = new THREE.ShaderMaterial({ uniforms: SKYX.domeU, vertexShader: SKYDOME_VERT, fragmentShader: SKYDOME_FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
  SKYX.dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 64, 32), SKYX.domeMat); SKYX.dome.renderOrder = -10; SKYX.dome.frustumCulled = false; scene.add(SKYX.dome);
  SKYX.pmrem = new THREE.PMREMGenerator(renderer);
}
/** CPU sky model → light colors, fog, cloud lighting uniforms. Runs every frame (cheap: ~6 short ray integrations). */
function updateSkyModel(dt) {
  const s = LIGHTS.sunDir, m = LIGHTS.moonDir, e = s.y, W = WEATHER, U = SKYX.u, S = U.uAtmScale.value;
  const night = LIGHTS.nightF, cover = W.cover;
  U.uSunDir.value.copy(s); U.uMoonDir.value.copy(m);
  U.uSunI.value = e > -0.25 ? 22 : 0;
  const heavy = !dt || G.frame % 5 === 0 || SKYX.lastE === undefined || Math.abs(SKYX.lastE - e) > 0.01;
  if (heavy) { SKYX.lastE = e;
  SKYJS.transmittance(s.x, Math.max(s.y, -0.2), s.z, 2000, SKYX.T);
  SKYJS.atmos(0, 1, 0, s.x, s.y, s.z, 22, SKYX.zen); for (let k = 0; k < 3; k++) SKYX.zen[k] *= S;
  const az = Math.atan2(s.z, s.x), hzA = SKYX.hz; hzA[0] = hzA[1] = hzA[2] = 0;
  for (const o of [1.4, -1.4, Math.PI]) { SKYJS.atmos(Math.cos(az + o) * 0.999, 0.035, Math.sin(az + o) * 0.999, s.x, s.y, s.z, 22, SKYX.tmp); for (let k = 0; k < 3; k++) hzA[k] += SKYX.tmp[k] * S / 3; }
  SKYJS.atmos(Math.cos(az) * 0.999, 0.035, Math.sin(az) * 0.999, s.x, s.y, s.z, 22, SKYX.hzs); for (let k = 0; k < 3; k++) SKYX.hzs[k] *= S;
  const tb = SKYJS.transmittance(s.x, Math.max(s.y, -0.1), s.z, 10, SKYX.tb || (SKYX.tb = [0, 0, 0])); SKYX.sunDisk.setRGB(tb[0] * 420, tb[1] * 420, tb[2] * 420).multiplyScalar(smooth(-0.03, 0.02, e)); }
  const nightCol = [0.006 * night, 0.010 * night, 0.024 * night], glow = [0.035 * night, 0.02 * night, 0.01 * night];
  U.uNightCol.value.setRGB(...nightCol); U.uGlowCol.value.setRGB(...glow);
  const sunUp = e > -0.07, L = sunUp ? s : m; U.uLightDir.value.copy(L);
  const fl = W.flash;
  if (sunUp) U.uSunLight.value.setRGB(SKYX.T[0] * 1.05, SKYX.T[1] * 1.05, SKYX.T[2] * 1.05); else U.uSunLight.value.setRGB(0.02, 0.024, 0.035);
  U.uSkyAmb.value.setRGB(SKYX.zen[0] * 1.25 + nightCol[0] * 2.5, SKYX.zen[1] * 1.25 + nightCol[1] * 2.5, SKYX.zen[2] * 1.25 + nightCol[2] * 2.5).multiplyScalar(1 - cover * 0.35);
  const sl = U.uSunLight.value, ly = Math.max(0, L.y);
  U.uGroundAmb.value.setRGB(sl.r * 0.06 * ly + glow[0] * 1.6, sl.g * 0.06 * ly + glow[1] * 1.6, sl.b * 0.06 * ly + glow[2] * 1.6);
  const gb = 0.1 * ly * (1 - cover * 0.6); U.uGroundCol.value.setRGB(sl.r * gb + nightCol[0] * 1.5 + glow[0] * 0.5, sl.g * gb + nightCol[1] * 1.5 + glow[1] * 0.5, sl.b * gb + nightCol[2] * 1.5 + glow[2] * 0.5);
  U.uCloudCover.value = cover; U.uCloudDens.value = W.dens; U.uCirrus.value = W.cirrus; U.uFlash.value = fl * 0.6;
  SKYX.cloudOff.x += dt * 0.0011 * (0.4 + W.wind) * (CFG.timeScale / 60); SKYX.cloudOff.y += dt * 0.0004 * (0.4 + W.wind) * (CFG.timeScale / 60);
  U.uSteps.value = QUALITY.skySteps || 24; U.uSeed.value = (G.frame * 7) % 97;
  // sun disk + night + stars
  SKYX.domeU.uNight.value = night; SKYX.domeU.uTime.value = G.elapsed; SKYX.domeU.uStarI.value = 1 - cover * 0.8;
  // cloud shadow over the player (smoothed) — dims direct sun as clouds drift over
  const P = G.focus, vis = G.frame % 3 && dt ? SKYX.lastVis ?? 1 : SKYX.lastVis = SKYJS.cloudShadow(P.x, P.z, L.x, L.y, L.z, cover, W.dens, SKYX.cloudOff.x, SKYX.cloudOff.y);
  SKYX.cloudVis = damp(SKYX.cloudVis, vis * (1 - smooth(0.82, 1.0, cover) * 0.85), 1.2, dt);
}
function updateSkyCube(force) {
  if (!SKYX.cubeRT) return;
  if (!SKYX.inited || force) { SKYX.cubeCam.update(renderer, SKYX.scene); SKYX.inited = true; SKYX.envT = 99; return; }
  const per = QUALITY.level === 'low' ? 2 : 1;   // faces per N frames
  if (G.frame % per) return;
  const f = SKYX.face = (SKYX.face + 1) % 6, prev = renderer.getRenderTarget();
  renderer.setRenderTarget(SKYX.cubeRT, f); renderer.render(SKYX.scene, SKYX.cubeCam.children[f]); renderer.setRenderTarget(prev);
}
function updateEnvMap(force) {
  if (!SKYX.pmrem) return;
  SKYX.envT += 1 / 60;
  if (!force && SKYX.envT < (QUALITY.level === 'low' ? 4 : 2)) return;
  if (ASSETS.envOn && !force) { SKYX.envT = 0; return; }        // an HDRI is lighting the scene right now
  SKYX.envT = 0; if (force) updateSkyCube(true);
  const old = SKYX.envRT; SKYX.envRT = SKYX.pmrem.fromCubemap(SKYX.cubeRT.texture); scene.environment = SKYX.envRT.texture; if (old) old.dispose();
  if (ASSETS.envOn) { ASSETS.envKey = ''; ASSETS.envT = 9; }   // forced refresh: let the HDRI take over again next frame
}

/* ---------------------------------------------------------------- WEATHER */
const WX_PRESETS = {
  clear:    { cover: 0.1,  dens: 1.0, rain: 0,    wind: 0.35, cirrus: 0.55, fog: 1.0 },
  cloudy:   { cover: 0.5,  dens: 1.1, rain: 0,    wind: 0.6,  cirrus: 0.5,  fog: 1.15 },
  overcast: { cover: 0.9,  dens: 1.7, rain: 0,    wind: 0.8,  cirrus: 0,    fog: 1.7 },
  rain:     { cover: 0.96, dens: 2.1, rain: 0.7,  wind: 1.1,  cirrus: 0,    fog: 2.5 },
  storm:    { cover: 1.0,  dens: 2.9, rain: 1.0,  wind: 1.9,  cirrus: 0,    fog: 3.2 },
};
const WX_NAMES = { clear: '☀️ Clear', cloudy: '⛅ Partly cloudy', overcast: '☁️ Overcast', rain: '🌧️ Rain', storm: '⛈️ Thunderstorm' };
const WEATHER = { mode: CFG.weather || 'auto', kind: 'cloudy', cover: 0.5, dens: 1.1, rain: 0, wind: 0.6, cirrus: 0.5, fog: 1.15, wet: 0, flash: 0, boltT: 8, seq: [], dayType: null, dayKey: -1, audio: null };
/** Florida summer pattern: sunny mornings, afternoon thunderstorms on some days. */
function weatherAuto() {
  if (WEATHER.dayKey !== G.day) { WEATHER.dayKey = G.day; const r = mulberry32(G.day * 7919 + 13)(); WEATHER.dayType = G.day === 1 ? 'nice' : r < 0.38 ? 'nice' : r < 0.66 ? 'partly' : r < 0.9 ? 'stormy' : 'grey'; }
  const h = G.time, t = WEATHER.dayType;
  if (t === 'nice') return h > 13 && h < 18 ? 'cloudy' : 'clear';
  if (t === 'partly') return 'cloudy';
  if (t === 'stormy') return h < 12 ? 'clear' : h < 14.5 ? 'cloudy' : h < 15.2 ? 'overcast' : h < 17 ? 'storm' : h < 18.3 ? 'rain' : h < 20 ? 'overcast' : 'cloudy';
  return h > 10 && h < 12.5 ? 'rain' : h > 15 && h < 16.5 ? 'rain' : 'overcast';
}
function setWeather(mode) { WEATHER.mode = mode; WEATHER.fastT = 10; CFG.weather = mode; try { saveSettings(); } catch (e) { /* ignore */ } if (mode !== 'auto') notify('Weather', `${WX_NAMES[mode]} rolling in…`, '#4fd8e8'); else notify('Weather', 'Live Tampa Bay forecast (auto).', '#4fd8e8'); }
function updateWeather(dt) {
  const W = WEATHER, kind = W.mode === 'auto' ? weatherAuto() : W.mode, P = WX_PRESETS[kind] || WX_PRESETS.clear; W.kind = kind;
  W.fastT = Math.max(0, (W.fastT || 0) - dt); const boost = W.fastT > 0 ? 3.5 : 1;
  const k = 1 - Math.exp(-dt * 0.06 * (CFG.timeScale / 60 + 0.5) * boost), kr = 1 - Math.exp(-dt * 0.12 * boost);
  for (const key of ['cover', 'dens', 'wind', 'cirrus', 'fog']) W[key] += (P[key] - W[key]) * k;
  W.rain += ((W.cover > 0.9 ? P.rain : 0) - W.rain) * kr;
  const outdoorRain = G.interior ? 0 : W.rain;
  W.wet = clamp(W.wet + (W.rain > 0.05 ? dt * 0.05 * W.rain : -dt * 0.004 * (1 + LIGHTS.dayF * 2.5)), 0, 1);
  GFX.u.uWet.value = W.wet; GFX.u.uRainAmt.value = outdoorRain; GFX.u.uWindAmt.value = 0.35 + W.wind * 0.6; GFX.u.uTime.value = G.elapsed;
  // lightning (storms): quick multi-pulse flashes + delayed thunder
  if (kind === 'storm' && W.rain > 0.6) { W.boltT -= dt; if (W.boltT <= 0) { W.boltT = 5 + Math.random() * 14; const t0 = G.elapsed, dist = 0.6 + Math.random() * 3.5; W.seq = [[t0, 1], [t0 + 0.09, 0.25], [t0 + 0.16, 0.85], [t0 + 0.32, 0]]; spawnBolt(); thunder(dist); } }
  let f = 0; for (let i = W.seq.length - 1; i >= 0; i--) if (G.elapsed >= W.seq[i][0]) { f = W.seq[i][1] * Math.exp(-(G.elapsed - W.seq[i][0]) * 9); break; }
  W.flash = f;
  // rain ambience
  if (AUDIO.ready && AUDIO.noise) {
    if (!W.audio) { const ctx = AUDIO.ctx, s = ctx.createBufferSource(); s.buffer = AUDIO.noise; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 2400; fl.Q.value = 0.35; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; const g = ctx.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(lp); lp.connect(g); g.connect(AUDIO.amb); s.start(0, Math.random()); W.audio = { g, lp }; }
    const tgt = W.rain * (G.interior ? 0.12 : player.mode === 'car' ? 0.3 : 0.42); W.audio.g.gain.value += (tgt - W.audio.g.gain.value) * Math.min(1, dt * 2); W.audio.lp.frequency.value = G.interior || player.mode === 'car' ? 1400 : 7000;
  }
}
function thunder(dist) { if (!AUDIO.ready) return; const t = AUDIO.ctx.currentTime + dist; const near = dist < 1.4;
  if (near) AUDIO.noiseHit(AUDIO.sfx, t, 0.45, 'bandpass', 1100, 0.7, 0.35, 0.004);
  AUDIO.noiseHit(AUDIO.sfx, t + 0.05, near ? 0.9 : 0.55, 'lowpass', near ? 260 : 150, 0.8, 2.6 + dist * 0.5, 0.06); }
const BOLTS = { mesh: null, t: 0 };
function spawnBolt() {
  if (!BOLTS.mesh) { BOLTS.mat = new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); BOLTS.mesh = new THREE.LineSegments(new THREE.BufferGeometry(), BOLTS.mat); BOLTS.mesh.frustumCulled = false; scene.add(BOLTS.mesh); }
  const a = Math.random() * TAU, d = 700 + Math.random() * 900, C = camera.position, pts = [];
  let x = C.x + Math.cos(a) * d, y = 1500, z = C.z + Math.sin(a) * d; const seg = (x0, y0, z0, n, spread) => { let px = x0, py = y0, pz = z0; for (let i = 0; i < n && py > 0; i++) { const nx = px + (Math.random() - 0.5) * spread, ny = py - (1500 / n) * (0.6 + Math.random() * 0.8), nz = pz + (Math.random() - 0.5) * spread; pts.push(px, py, pz, nx, Math.max(0, ny), nz); if (Math.random() < 0.18) seg(nx, ny, nz, 4, spread * 0.8); px = nx; py = ny; pz = nz; } };
  seg(x, y, z, 26, 90);
  BOLTS.mesh.geometry.dispose(); BOLTS.mesh.geometry = new THREE.BufferGeometry(); BOLTS.mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); BOLTS.t = 0.35;
}

/* ---------------------------------------------------------------- RAIN + WET STREET LIGHT STREAKS */
const RAIN = { mesh: null, u: null };
function initRain() {
  const N = QUALITY.rainN || 9000, base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); base.setIndex([0, 1, 2, 0, 2, 3]);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.instanceCount = N;
  const seed = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) seed[i] = Math.random(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  RAIN.u = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uRain: { value: 0 }, uBox: { value: 34 }, uWind: { value: new THREE.Vector2(1.5, 0.6) }, uRainCol: { value: new THREE.Color(0.3, 0.32, 0.36) } };
  RAIN.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: RAIN.u, vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  RAIN.mesh.frustumCulled = false; RAIN.mesh.renderOrder = 5; RAIN.mesh.visible = false; scene.add(RAIN.mesh);
}
const STREAKS = { mesh: null, max: 180, lamps: null };
function initStreaks() {
  const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); base.setIndex([0, 1, 2, 0, 2, 3]);
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.instanceCount = 0;
  const aL = new THREE.InstancedBufferAttribute(new Float32Array(STREAKS.max * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(STREAKS.max * 4), 4);
  aL.setUsage(THREE.DynamicDrawUsage); aC.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aLight', aL); g.setAttribute('aCol', aC);
  STREAKS.u = { uWet: { value: 0 }, uTime: { value: 0 } };
  STREAKS.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: STREAKS.u, vertexShader: STREAK_VERT, fragmentShader: STREAK_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  STREAKS.mesh.frustumCulled = false; STREAKS.mesh.renderOrder = 4; STREAKS.mesh.visible = false; scene.add(STREAKS.mesh);
  STREAKS.lamps = LAMPS.filter(l => l.ly !== undefined).map(l => { const gy = groundY(l.lx, l.lz); return { x: l.lx, y: l.ly, z: l.lz, g: gy > 0.08 && gy < 0.3 ? 0.02 : gy }; });
}
function updateStreaks() {
  const M = STREAKS.mesh; if (!M) return; const wet = WEATHER.wet, on = LIGHTS.lampsOn;
  STREAKS.u.uWet.value = wet; STREAKS.u.uTime.value = G.elapsed;
  M.visible = wet > 0.05 && !G.interior; if (!M.visible || G.frame % 3) return;
  const C = camera.position, aL = M.geometry.attributes.aLight, aC = M.geometry.attributes.aCol, L = aL.array, Cc = aC.array; let n = 0;
  if (on > 0.05) for (const l of STREAKS.lamps) { if (n >= STREAKS.max - 40) break; const dx = l.x - C.x, dz = l.z - C.z; if (dx * dx + dz * dz > 150 * 150) continue;
    L.set([l.x, l.y, l.z, l.g], n * 4); Cc.set([1.0, 0.72, 0.42, 1.1 * on], n * 4); n++; }
  const night = Math.max(on, WEATHER.cover > 0.9 ? 0.6 : 0);
  if (night > 0.05) for (const v of VEHICLES) { if (n >= STREAKS.max - 2) break; if (!v.active || v.isBoat || v.tram || v.mode === 'idle') continue; const dx = v.pos.x - C.x, dz = v.pos.z - C.z; if (dx * dx + dz * dz > 110 * 110) continue;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), hl = v.spec.len / 2, gy = v.pos.y;
    L.set([v.pos.x + fx * (hl + 0.3), gy + 0.7, v.pos.z + fz * (hl + 0.3), gy], n * 4); Cc.set([1.0, 0.95, 0.85, 1.4 * night], n * 4); n++;
    L.set([v.pos.x - fx * (hl + 0.2), gy + 0.8, v.pos.z - fz * (hl + 0.2), gy], n * 4); Cc.set([1.0, 0.08, 0.04, (v.braking || v === player.car && INPUT.move.y < -0.1 ? 1.4 : 0.6) * night], n * 4); n++; }
  M.geometry.instanceCount = n; aL.needsUpdate = true; aC.needsUpdate = true;
}

/* ---------------------------------------------------------------- POST-PROCESSING */
const POST = { sceneRT: null, aoRT: null, aoRT2: null, raysRT: null, prevVP: new THREE.Matrix4(), curVP: new THREE.Matrix4(), invVP: new THREE.Matrix4(), exposure: 1, sunUV: new THREE.Vector2(), rayK: 0, mbK: 0, w: 1, h: 1 };
class GfxScenePass extends Pass {
  constructor() {
    super(); this.needsSwap = true;
    const q = (frag, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: FSQ_VERT, fragmentShader: frag, depthTest: false, depthWrite: false }));
    const proj = { value: new THREE.Vector4() };
    POST.uAO = { tDepth: { value: null }, uProj: proj, uTexel: { value: new THREE.Vector2() }, uRadius: { value: 1.1 }, uSeed: { value: 0 } };
    POST.uBlur = { tDepth: { value: null }, tAO: { value: null }, uProj: proj, uTexel: { value: new THREE.Vector2() } };
    POST.uRays = { tDepth: { value: null }, tScene: { value: null }, uSunUV: { value: POST.sunUV }, uSeed: { value: 0 } };
    POST.uComp = { tDepth: { value: null }, tScene: { value: null }, tAO: { value: GFX.white }, tRays: { value: GFX.black }, uProj: proj, uInvVP: { value: POST.invVP }, uPrevVP: { value: POST.prevVP }, uTexel: { value: new THREE.Vector2() },
      uAO: { value: 0.9 }, uMB: { value: 0 }, uDof: { value: 0 }, uFocus: { value: 12 }, uAperture: { value: 0.0003 }, uMaxBlur: { value: 0.012 }, uSeed: { value: 0 }, uRayCol: { value: new THREE.Color(0) } };
    this.qAO = q(AO_FRAG, POST.uAO); this.qBlur = q(AOBLUR_FRAG, POST.uBlur); this.qRays = q(RAYS_FRAG, POST.uRays); this.qComp = q(COMPOSITE_FRAG, POST.uComp);
  }
  setSize(w, h) {
    POST.w = w; POST.h = h; for (const k of ['sceneRT', 'aoRT', 'aoRT2', 'raysRT']) if (POST[k]) POST[k].dispose();
    const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType;
    POST.sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthTexture: dt, depthBuffer: true, samples: 0 });
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), o = { type: THREE.HalfFloatType, depthBuffer: false };
    POST.aoRT = new THREE.WebGLRenderTarget(hw, hh, o); POST.aoRT2 = new THREE.WebGLRenderTarget(hw, hh, o); POST.raysRT = new THREE.WebGLRenderTarget(hw, hh, o);
    POST.uAO.uTexel.value.set(1 / hw, 1 / hh); POST.uBlur.uTexel.value.set(1 / hw, 1 / hh); POST.uComp.uTexel.value.set(1 / w, 1 / h);
  }
  render(r, writeBuffer) {
    const S = POST.sceneRT; if (!S) return;
    r.setRenderTarget(S); r.render(scene, camera);
    const dtex = S.depthTexture, P = camera.projectionMatrix.elements;
    POST.uAO.uProj.value.set(P[0], P[5], camera.near, camera.far);
    POST.uAO.tDepth.value = POST.uBlur.tDepth.value = POST.uRays.tDepth.value = POST.uComp.tDepth.value = dtex;
    POST.uRays.tScene.value = POST.uComp.tScene.value = S.texture; const seed = (G.frame % 64) * 1.37;
    POST.uAO.uSeed.value = seed; POST.uRays.uSeed.value = seed; POST.uComp.uSeed.value = seed;
    if (QUALITY.ao && !CFG.noAO) { r.setRenderTarget(POST.aoRT); this.qAO.render(r); POST.uBlur.tAO.value = POST.aoRT.texture; r.setRenderTarget(POST.aoRT2); this.qBlur.render(r); POST.uComp.tAO.value = POST.aoRT2.texture; POST.uComp.uAO.value = G.interior ? 0.7 : 0.95; }
    else { POST.uComp.tAO.value = GFX.white; POST.uComp.uAO.value = 0; }
    if (QUALITY.rays && POST.rayK > 0.01) { r.setRenderTarget(POST.raysRT); this.qRays.render(r); POST.uComp.tRays.value = POST.raysRT.texture; } else POST.uComp.tRays.value = GFX.black;
    r.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.qComp.render(r);
  }
}
/** Per-frame post parameters (call after the camera has been updated). */
function updatePostParams(dt) {
  camera.updateMatrixWorld(); POST.prevVP.copy(POST.curVP);
  POST.curVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); POST.invVP.copy(POST.curVP).invert();
  if (POST.firstFrame !== false) { POST.prevVP.copy(POST.curVP); POST.firstFrame = false; }
  // god rays: sun on screen, low-ish in the sky, not hidden by overcast
  const s = LIGHTS.sunDir; _v1.copy(camera.position).addScaledVector(s, 1500).project(camera);
  _v2.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const facing = _v2.dot(s), on = facing > 0.05 && s.y > -0.02 ? smooth(0.05, 0.5, facing) * (1 - smooth(-0.2, 1.2, Math.max(Math.abs(_v1.x), Math.abs(_v1.y)) - 1)) : 0;
  POST.sunUV.set(_v1.x * 0.5 + 0.5, _v1.y * 0.5 + 0.5);
  POST.rayK = on * (1 - smooth(0.6, 0.98, WEATHER.cover)) * (G.interior ? 0 : 1);
  const T = SKYX.T, k = POST.rayK * (0.45 + LIGHTS.sunsetF * 0.9) * SKYX.cloudVis; POST.uComp.uRayCol.value.setRGB(T[0] * k, T[1] * k * 0.92, T[2] * k * 0.8);
  // motion blur: only while moving fast in a car
  const v = player.car, sp = v ? Math.abs(v.speed) : 0; POST.mbK = damp(POST.mbK, QUALITY.mb && !CFG.noMB && player.mode === 'car' ? smooth(12, 40, sp) * 0.55 : 0, 4, dt);
  POST.uComp.uMB.value = PHOTO.active ? 0 : POST.mbK;
  // photo-mode depth of field (keeps the old BokehPass API)
  const b = bokehPass; POST.uComp.uDof.value = b.enabled ? 1 : 0; POST.uComp.uFocus.value = b.uniforms.focus.value; POST.uComp.uAperture.value = b.uniforms.aperture.value; POST.uComp.uMaxBlur.value = b.uniforms.maxblur.value;
  // cinematic grade
  const cu = gradePass.uniforms; cu.uExposure.value = POST.exposure; cu.uTime.value = G.elapsed; cu.uFlash.value = WEATHER.flash * 0.06 * (G.interior ? 0.2 : 1);
  cu.tBloom.value = bloomPass.enabled && bloomPass.renderTargetsHorizontal ? bloomPass.renderTargetsHorizontal[0].texture : GFX.black;
  cu.uDirt.value = bloomPass.enabled ? 0.35 : 0;
  cu.tDepth.value = POST.sceneRT ? POST.sceneRT.depthTexture : GFX.white; cu.uSunUV.value.copy(POST.sunUV); cu.uAspect.value = camera.aspect;
  cu.uFlare.value = QUALITY.rays && LIGHTS.sunDir.y > -0.02 ? POST.rayK * SKYX.cloudVis * (PHOTO.active ? 0.6 : 1) : 0; cu.uFlareCol.value.setRGB(T[0], T[1] * 0.95, T[2] * 0.9);
  const gold = LIGHTS.sunsetF, nf = LIGHTS.nightF, ov = smooth(0.7, 1.0, WEATHER.cover);
  cu.uWB.value.setRGB(1 + gold * 0.04 - nf * 0.03, 1, 1 - gold * 0.05 + nf * 0.04 + ov * 0.03);
  cu.uSat.value = 1.08 + gold * 0.08 - ov * 0.14 + nf * 0.05; cu.uContrast.value = 0.14 + nf * 0.06 - ov * 0.04;
  cu.uShadowTint.value.setRGB(0.96 - nf * 0.02, 0.99, 1.04 + nf * 0.04); cu.uHighTint.value.setRGB(1.03 + gold * 0.04, 1.0, 0.96 - gold * 0.04);
  if (CFG.florida !== false) { // warm golden-pink highlights over cool teal-lavender shadows, a touch more saturation
    const cl = 1 - ov; cu.uSat.value += 0.06 * cl; cu.uContrast.value += 0.02 * cl;
    cu.uHighTint.value.setRGB(1.05 + gold * 0.06, 0.995 - gold * 0.02, 0.95 - gold * 0.015 + nf * 0.02);
    cu.uShadowTint.value.setRGB(0.93 + gold * 0.02 - nf * 0.02, 0.985, 1.07 + nf * 0.05); }
}
/** Called from the main loop after the camera update: weather, sky, rain, streaks, post. */
function updateGfx(dt) {
  updateWeather(dt);
  updateSkyCube(false); updateEnvMap(false); assetsUpdate(dt);
  if (RAIN.mesh) { const r = G.interior ? 0 : WEATHER.rain; RAIN.mesh.visible = r > 0.02 && QUALITY.level !== 'off'; RAIN.u.uRain.value = r; RAIN.u.uTime.value = G.elapsed; RAIN.u.uCam.value.copy(camera.position);
    RAIN.u.uWind.value.set(1.2 + WEATHER.wind * 2.2, 0.4 + WEATHER.wind); const amb = 0.12 + LIGHTS.dayF * 0.32 + LIGHTS.lampsOn * 0.08 + WEATHER.flash * 1.5; RAIN.u.uRainCol.value.setRGB(amb * 0.9, amb * 0.95, amb); }
  updateStreaks();
  if (BOLTS.mesh) { BOLTS.t -= dt; BOLTS.mat.opacity = Math.max(0, BOLTS.t / 0.35) * (WEATHER.flash > 0.05 ? 1 : 0.4); BOLTS.mesh.visible = BOLTS.t > 0; }
  updatePostParams(dt);
}
