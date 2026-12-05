
/* =====================================================================================
   2d. REAL ASSETS — glTF cars + palms, photo-scanned PBR texture sets, HDRI reflections
       Sources (highest first): files dropped into the Asset Studio (this browser, IndexedDB)
       → files hosted with the site (assets/manifest.json, or conventional names) → built-in.
       Everything is optional: with no assets the game looks exactly as before.
   ===================================================================================== */
const TEX_SLOTS = {
  road: { label: 'Roads (asphalt)', mats: ['asphalt'], size: 3.5, alb: true, keys: /asphalt|road|tarmac|street/ },
  sidewalk: { label: 'Sidewalks & lots (concrete)', mats: ['concrete'], size: 3, alb: true, keys: /concrete|sidewalk|pavement|cement/ },
  pavers: { label: 'Ybor brick streets & plazas', mats: ['pavers'], size: 2.5, alb: true, keys: /paver|paving|cobble|herringbone|brick_?floor|floor_?brick/ },
  sand: { label: 'Beaches (sand)', mats: ['sand'], size: 4, alb: true, keys: /sand|beach|dune/ },
  wood: { label: 'Boardwalks & decks (wood)', mats: ['wood'], size: 2.5, alb: true, keys: /wood|plank|deck|board/ },
  brick: { label: 'Brick walls', mats: ['brick'], size: 2.5, alb: true, keys: /brick/ },
  facade: { label: 'Building wall detail (normal + roughness)', mats: ['ybor', 'stucco'], size: 3, alb: false, keys: /plaster|stucco|facade|wall|render/ },
};
const TEX_PARTS = ['albedo', 'normal', 'roughness', 'arm'];
const MODEL_SLOTS = {
  sonata: 'Your Blue Sonata', convertible: 'Red convertible', supercar: 'Supercars', sedan: 'Traffic sedans + parked cars', taxi: 'Taxis',
  police: 'Police cruisers', suv: 'SUVs', pickup: 'Pickups', car: 'Any car (fallback)', palm: 'Palm trees',
};
const MODEL_FALLBACK = { sonata: ['sonata', 'sedan', 'car'], convertible: ['convertible', 'supercar', 'car'], supercar: ['supercar', 'car'], police: ['police', 'sedan', 'car'],
  taxi: ['taxi', 'sedan', 'car'], sedan: ['sedan', 'car'], suv: ['suv', 'car'], pickup: ['pickup', 'car'] };
const HDRI_SLOTS = { day: 'Daytime', golden: 'Golden hour (sunrise / sunset)', night: 'Night' };
const ASSETS = { src: {}, cfg: { tex: {}, model: {}, hdri: {} }, tex: {}, tpl: {}, hdr: {}, status: {}, env: null, envT: 0, envKey: '', envOn: false, palms: null, park: null, busy: 0, loaders: null };
try { Object.assign(ASSETS.cfg, JSON.parse(localStorage.getItem('bc_asset_cfg') || '{}')); } catch (e) { /* storage blocked */ }
function assetCfgSave() { try { localStorage.setItem('bc_asset_cfg', JSON.stringify(ASSETS.cfg)); } catch (e) { /* storage blocked */ } }

/* ---------- local storage of dropped files (IndexedDB) ---------- */
const AIDB = {
  db: null,
  open() { if (this.db) return Promise.resolve(this.db); return new Promise((res, rej) => { let r; try { r = indexedDB.open('bc-assets', 1); } catch (e) { rej(e); return; }
    r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => rej(r.error); }); },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('files', mode), s = t.objectStore('files'), q = fn(s); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); },
  put(k, v) { return this.tx('readwrite', s => s.put(v, k)); }, del(k) { return this.tx('readwrite', s => s.delete(k)); },
  async all() { const db = await this.open(); return new Promise((res, rej) => { const out = {}, t = db.transaction('files', 'readonly'), c = t.objectStore('files').openCursor();
    c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); },
};

/* ---------- file name → slot ---------- */
function assetClassify(name) {
  const n = name.toLowerCase(), ext = (n.match(/\.([a-z0-9]+)$/) || [])[1] || '';
  if (ext === 'glb' || ext === 'gltf') {
    const slot = /palm/.test(n) ? 'palm' : /police|cop|interceptor|sheriff/.test(n) ? 'police' : /taxi|\bcab\b/.test(n) ? 'taxi' : /suv|explorer|tahoe|range.?rover|escalade|jeep/.test(n) ? 'suv'
      : /pickup|truck|f-?150|silverado|ram\b|tacoma/.test(n) ? 'pickup' : /convert|cabrio|spider|spyder|roadster/.test(n) ? 'convertible' : /sonata|hyundai/.test(n) ? 'sonata'
      : /super|sport|lambo|ferrari|mclaren|porsche|bugatti|coupe|exotic|gt\b/.test(n) ? 'supercar' : /sedan|car|vehicle|auto/.test(n) ? 'sedan' : '';
    return { kind: 'model', slot, part: 'file', ext };
  }
  if (ext === 'hdr') return { kind: 'hdri', slot: /night|moon|dark|midnight/.test(n) ? 'night' : /sunset|sunrise|golden|dusk|dawn|evening|morning/.test(n) ? 'golden' : 'day', part: 'file', ext };
  if (/^(jpe?g|png|webp)$/.test(ext)) {
    if (/(^|[_\-. ])(disp|displacement|height|bump|ao|ambient_?occlusion|metal|metallic|metalness|spec|specular|opacity|mask|translucency)([_\-. ]|$)/.test(n)) return { kind: 'skip', ext };
    const part = /(^|[_\-. ])(diff|diffuse|albedo|basecolou?r|base_colou?r|colou?r|col)([_\-. ]|$)/.test(n) ? 'albedo' : /nor_?dx|normal_?dx|_dx[_.]/.test(n) ? 'normaldx'
      : /(^|[_\-. ])(nor|nor_gl|normal|nrm|norm)([_\-. ]|$)|nor_gl/.test(n) ? 'normal' : /(^|[_\-. ])(rough|roughness|rgh)([_\-. ]|$)/.test(n) ? 'roughness' : /(^|[_\-. ])arm([_\-. ]|$)/.test(n) ? 'arm' : '';
    let slot = ''; for (const [k, s] of Object.entries(TEX_SLOTS)) if (s.keys.test(n)) { slot = k; break; }
    if (slot === 'brick' && /floor|paver|street|road/.test(n)) slot = 'pavers';
    return { kind: 'tex', slot, part, ext };
  }
  return { kind: null };
}

/* ---------- loaders (pulled from the CDN only when first needed) ---------- */
async function assetLoaders() {
  if (ASSETS.loaders) return ASSETS.loaders;
  const [{ GLTFLoader }, { RGBELoader }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/RGBELoader.js')]);
  const gltf = new GLTFLoader();
  try { const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js'); const d = new DRACOLoader(); d.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/'); gltf.setDRACOLoader(d); } catch (e) { /* optional */ }
  try { const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js'); gltf.setMeshoptDecoder(MeshoptDecoder); } catch (e) { /* optional */ }
  const rgbe = new RGBELoader(); if (rgbe.setDataType) rgbe.setDataType(THREE.FloatType);
  return (ASSETS.loaders = { gltf, rgbe });
}
async function assetBytes(s) { if (s.blob) return s.blob.arrayBuffer(); const r = await fetch(s.url); if (!r.ok) throw new Error(`${s.url}: HTTP ${r.status}`); return r.arrayBuffer(); }
async function assetTexture(s, srgb) {
  const blob = s.blob || await (await fetch(s.url)).blob();
  const bmp = await createImageBitmap(blob, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(bmp); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities && renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4); t.needsUpdate = true; t.userData = { w: bmp.width, h: bmp.height }; return t;
}

/* ---------- triplanar world-space PBR (texel size is set in metres, independent of the old UVs) ---------- */
const TP_FRAG_PARS = `uniform sampler2D tpAlb; uniform sampler2D tpNor; uniform sampler2D tpRgh; uniform float tpScale; uniform float tpNStr; uniform float tpDetail;
varying vec3 vTpP; varying vec3 vTpN;`;
const TP_MAP = `
vec3 tpNn = normalize(vTpN); vec3 tpW = pow(abs(tpNn), vec3(4.0)); tpW /= max(1e-4, tpW.x + tpW.y + tpW.z);
vec3 tpPp = vTpP * tpScale; vec2 tpUX = tpPp.zy, tpUY = tpPp.xz, tpUZ = tpPp.xy;
#ifdef TP_A
{ vec4 c = texture2D(tpAlb, tpUX) * tpW.x + texture2D(tpAlb, tpUY) * tpW.y + texture2D(tpAlb, tpUZ) * tpW.z;
  float avgL = max(0.02, dot(texture2D(tpAlb, vec2(0.5), 14.0).rgb, vec3(0.3333)));
  float macro = dot(texture2D(tpAlb, tpUY * 0.113 + vec2(0.31, 0.17)).rgb, vec3(0.3333)) / avgL;
  c.rgb *= mix(0.86, 1.14, clamp((macro - 1.0) * 1.6 + 0.5, 0.0, 1.0));
  diffuseColor *= c; }
#else
#include <map_fragment>
#endif`;
const TP_ROUGH = `
#ifdef TP_R
float roughnessFactor = roughness;
{ float r = texture2D(tpRgh, tpUX).g * tpW.x + texture2D(tpRgh, tpUY).g * tpW.y + texture2D(tpRgh, tpUZ).g * tpW.z;
  roughnessFactor = tpDetail > 0.5 ? clamp(roughness * (0.55 + r * 0.6), 0.04, 1.0) : clamp(roughness * r, 0.04, 1.0); }
#else
#include <roughnessmap_fragment>
#endif`;
const TP_NORMAL = `
#ifdef TP_N
{ vec3 nX = texture2D(tpNor, tpUX).xyz * 2.0 - 1.0, nY = texture2D(tpNor, tpUY).xyz * 2.0 - 1.0, nZ = texture2D(tpNor, tpUZ).xyz * 2.0 - 1.0;
  #ifdef TP_DX
  nX.y = -nX.y; nY.y = -nY.y; nZ.y = -nZ.y;
  #endif
  nX.xy *= tpNStr; nY.xy *= tpNStr; nZ.xy *= tpNStr;
  nX = vec3(nX.xy + tpNn.zy, abs(nX.z) * tpNn.x); nY = vec3(nY.xy + tpNn.xz, abs(nY.z) * tpNn.y); nZ = vec3(nZ.xy + tpNn.xy, abs(nZ.z) * tpNn.z);
  vec3 wN = normalize(nX.zyx * tpW.x + nY.xzy * tpW.y + nZ.xyz * tpW.z);
  normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz); }
#else
#include <normal_fragment_maps>
#endif`;
function tpInject(shader, m) {
  const t = m.userData.gfx.tp; Object.assign(shader.uniforms, m.userData.tpU);
  shader.vertexShader = 'varying vec3 vTpP;\nvarying vec3 vTpN;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvTpP = (modelMatrix * vec4(transformed, 1.0)).xyz; vTpN = normalize(mat3(modelMatrix) * objectNormal);');
  const defs = (t.a ? '#define TP_A\n' : '') + (t.n ? '#define TP_N\n' : '') + (t.r ? '#define TP_R\n' : '') + (t.dx ? '#define TP_DX\n' : '');
  shader.fragmentShader = defs + TP_FRAG_PARS + '\n' + shader.fragmentShader.replace('#include <map_fragment>', TP_MAP).replace('#include <roughnessmap_fragment>', TP_ROUGH).replace('#include <normal_fragment_maps>', TP_NORMAL);
}
{ const base = THREE.Material.prototype.onBeforeCompile;
  THREE.Material.prototype.onBeforeCompile = function (shader, r) { base.call(this, shader, r); const g = this.userData && this.userData.gfx; if (g && g.tp && this.userData.tpU) tpInject(shader, this); }; }

async function applyTexSlot(slot) {
  const S = TEX_SLOTS[slot], part = p => ASSETS.src[`tex:${slot}:${p}`], cfg = ASSETS.cfg.tex[slot] || {};
  const want = { albedo: S.alb ? part('albedo') : null, normal: part('normal') || part('normaldx'), roughness: part('roughness') || part('arm') };
  const dx = !part('normal') && !!part('normaldx');
  const set = {}; ASSETS.status['tex:' + slot] = 'loading';
  try { for (const [k, s] of Object.entries(want)) if (s) set[k] = await assetTexture(s, k === 'albedo'); }
  catch (e) { ASSETS.status['tex:' + slot] = 'error: ' + e.message; assetStudioRender(); return; }
  const any = Object.keys(set).length > 0, size = +(cfg.size || S.size);
  for (const key of S.mats) {
    const m = MAT[key]; if (!m) continue;
    m.userData.tpOrig ||= { map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, roughness: m.roughness };
    const o = m.userData.tpOrig, old = ASSETS.tex[key]; Object.assign(m, { map: o.map, normalMap: o.normalMap, roughnessMap: o.roughnessMap, roughness: o.roughness });
    m.userData.gfx ||= {}; delete m.userData.gfx.tp;
    if (old) for (const t of Object.values(old)) if (t && t.dispose) t.dispose();
    if (!any) { delete ASSETS.tex[key]; m.needsUpdate = true; continue; }
    m.userData.tpU = { tpAlb: { value: set.albedo || GFX.white }, tpNor: { value: set.normal || GFX.white }, tpRgh: { value: set.roughness || GFX.white },
      tpScale: { value: 1 / size }, tpNStr: { value: +(cfg.normal ?? 1) }, tpDetail: { value: S.alb ? 0 : 1 } };
    m.userData.gfx.tp = { a: !!set.albedo, n: !!set.normal, r: !!set.roughness, dx };
    if (set.albedo) m.map = null; if (set.normal) m.normalMap = null; if (set.roughness) { m.roughnessMap = null; if (S.alb) m.roughness = 1; }
    ASSETS.tex[key] = set; m.needsUpdate = true;
  }
  if (any) { const t = set.albedo || set.normal || set.roughness; ASSETS.status['tex:' + slot] = `${Object.keys(set).join(' + ')} · ${t.userData.w}×${t.userData.h} · ${size} m tile`; } else delete ASSETS.status['tex:' + slot];
  assetStudioRender();
}
function setTexSize(slot, size, normal) { const c = ASSETS.cfg.tex[slot] ||= {}; if (size) c.size = size; if (normal !== undefined) c.normal = normal; assetCfgSave();
  for (const key of TEX_SLOTS[slot].mats) { const m = MAT[key]; if (m && m.userData.tpU) { m.userData.tpU.tpScale.value = 1 / (c.size || TEX_SLOTS[slot].size); m.userData.tpU.tpNStr.value = c.normal ?? 1; } } }

/* ---------- HDRI: image-based lighting + reflections, matched to the game's sun and brightness ---------- */
const HDR_W = 512, HDR_H = 256;
async function applyHDRISlot(slot) {
  const s = ASSETS.src['hdri:' + slot]; delete ASSETS.hdr[slot]; ASSETS.envKey = '';
  if (!s) { delete ASSETS.status['hdri:' + slot]; assetStudioRender(); return; }
  ASSETS.status['hdri:' + slot] = 'loading';
  try {
    const { rgbe } = await assetLoaders(), d = rgbe.parse(await assetBytes(s)), W = d.width, H = d.height, src = d.data;
    const half = !(src instanceof Float32Array), get = i => half ? THREE.DataUtils.fromHalfFloat(src[i]) : src[i];
    const out = new Float32Array(HDR_W * HDR_H * 4); let sum = 0, best = -1, bu = 0.5;
    for (let y = 0; y < HDR_H; y++) for (let x = 0; x < HDR_W; x++) {
      const x0 = Math.floor(x * W / HDR_W), x1 = Math.max(x0 + 1, Math.floor((x + 1) * W / HDR_W)), y0 = Math.floor(y * H / HDR_H), y1 = Math.max(y0 + 1, Math.floor((y + 1) * H / HDR_H));
      let r = 0, g = 0, b = 0, n = 0; for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const i = (yy * W + xx) * 4; r += get(i); g += get(i + 1); b += get(i + 2); n++; }
      const o = (y * HDR_W + x) * 4; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 1;
      const L = 0.2126 * out[o] + 0.7152 * out[o + 1] + 0.0722 * out[o + 2]; sum += L; if (y < HDR_H / 2 && L > best) { best = L; bu = (x + 0.5) / HDR_W; }
    }
    // the game already has a sun light: clamp the HDRI's sun so it isn't counted twice
    const mean0 = sum / (HDR_W * HDR_H), cap = mean0 * 24; let s2 = 0;
    for (let i = 0; i < out.length; i += 4) { const L = 0.2126 * out[i] + 0.7152 * out[i + 1] + 0.0722 * out[i + 2]; if (L > cap) { const k = cap / L; out[i] *= k; out[i + 1] *= k; out[i + 2] *= k; } s2 += Math.min(L, cap); }
    ASSETS.hdr[slot] = { data: out, sunU: bu, mean: s2 / (HDR_W * HDR_H), name: s.name };
    ASSETS.status['hdri:' + slot] = `${W}×${H} · sun auto-aligned`;
  } catch (e) { ASSETS.status['hdri:' + slot] = 'error: ' + e.message; }
  assetStudioRender();
}
function hdriWanted() {
  if (G.interior || !SKYX.pmrem || CFG.hdriOff) return null; const W = WEATHER; if (W.cover > 0.74 || W.rain > 0.05) return null;
  const e = LIGHTS.sunDir.y, pref = e < -0.08 ? ['night'] : e < 0.22 ? ['golden', 'day'] : ['day', 'golden'];
  for (const k of pref) if (ASSETS.hdr[k]) return k; return null;
}
function assetsUpdate(dt) {
  ASSETS.envT += dt; if (ASSETS.envT < 1.5) return; ASSETS.envT = 0;
  const slot = hdriWanted();
  if (!slot) { if (ASSETS.envOn) { ASSETS.envOn = false; ASSETS.envKey = ''; updateEnvMap(true); } return; }
  const h = ASSETS.hdr[slot], s = LIGHTS.sunDir, Z = SKYX.zen, Hz = SKYX.hz, lum = a => 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  const tgt = Math.max(1e-4, (lum(Z) + lum(Hz)) * 0.5) * (ASSETS.cfg.hdri.strength ?? 1), k = tgt / Math.max(1e-6, h.mean);
  const shift = Math.round(((Math.atan2(s.z, s.x) / (2 * Math.PI) + 0.5) - h.sunU) * HDR_W);
  const key = `${slot}|${Math.round(Math.log(k) * 12)}|${((shift % HDR_W) + HDR_W) % HDR_W >> 2}`;
  if (key === ASSETS.envKey && ASSETS.envOn) return;
  // half floats: linear filtering of 32-bit float textures isn't guaranteed on every GPU
  const buf = new Uint16Array(h.data.length), H16 = v => THREE.DataUtils.toHalfFloat(Math.min(65000, v)), one = H16(1);
  for (let y = 0; y < HDR_H; y++) for (let x = 0; x < HDR_W; x++) { const i = (y * HDR_W + x) * 4, j = (y * HDR_W + (((x + shift) % HDR_W) + HDR_W) % HDR_W) * 4; buf[j] = H16(h.data[i] * k); buf[j + 1] = H16(h.data[i + 1] * k); buf[j + 2] = H16(h.data[i + 2] * k); buf[j + 3] = one; }
  const tex = new THREE.DataTexture(buf, HDR_W, HDR_H, THREE.RGBAFormat, THREE.HalfFloatType); tex.mapping = THREE.EquirectangularReflectionMapping; tex.flipY = true;
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const rt = SKYX.pmrem.fromEquirectangular(tex); tex.dispose();
  if (ASSETS.env) ASSETS.env.dispose(); ASSETS.env = rt; scene.environment = rt.texture; ASSETS.envOn = true; ASSETS.envKey = key;
}

/* ---------- glTF models ---------- */
const WHEEL_RX = /wheel|tire|tyre|rim\b|rims|felge/i, WHEEL_NOT = /steer|spare|well|arch|cover|house|hub.?cap.?decal|wheelbase/i;
async function loadModelTemplate(slot) {
  const s = ASSETS.src['model:' + slot]; delete ASSETS.tpl[slot];
  if (!s) { delete ASSETS.status['model:' + slot]; return null; }
  ASSETS.status['model:' + slot] = 'loading'; assetStudioRender();
  try {
    const { gltf: L } = await assetLoaders(), base = s.url ? s.url.replace(/[^/]*$/, '') : '';
    const g = await new Promise(async (res, rej) => { try { L.parse(await assetBytes(s), base, res, rej); } catch (e) { rej(e); } });
    const root = g.scene || (g.scenes && g.scenes[0]); if (!root) throw new Error('no scene in file');
    const holder = new THREE.Group(), fit = new THREE.Group(); holder.add(root); fit.add(holder);
    const turn = ASSETS.cfg.model[slot] && ASSETS.cfg.model[slot].turn; let yaw = turn !== undefined ? turn * Math.PI / 180 : 0;
    holder.rotation.y = yaw; fit.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(fit);
    if (turn === undefined && slot !== 'palm' && (bb.max.x - bb.min.x) > (bb.max.z - bb.min.z) * 1.15) { yaw = -Math.PI / 2; holder.rotation.y = yaw; fit.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(fit); }
    if (slot === 'palm') { // trunk base at the origin: centre on the lowest metre of geometry
      const low = new THREE.Box3(), v = new THREE.Vector3(); fit.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += Math.max(1, p.count >> 11)) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y < bb.min.y + (bb.max.y - bb.min.y) * 0.08) low.expandByPoint(v); } });
      const c = low.isEmpty() ? bb.getCenter(new THREE.Vector3()) : low.getCenter(new THREE.Vector3()); holder.position.set(-c.x, -bb.min.y, -c.z);
    } else holder.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
    fit.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(fit);
    const t = { slot, obj: fit, len: bb.max.z - bb.min.z, wid: bb.max.x - bb.min.x, h: bb.max.y - bb.min.y, tris: 0, paint: new Set(), glass: new Set(), head: new Set(), tail: new Set(), wheelPaths: [], recolor: true };
    // classify materials + count triangles
    const area = new Map(), wheelNodes = new Set();
    if (slot !== 'palm') {
      const spans = o => { const b = new THREE.Box3().setFromObject(o); return b.isEmpty() || (b.max.x - b.min.x) > t.wid * 0.55 || (b.max.z - b.min.z) > t.len * 0.4; };
      const visit = (o, inh) => { const m = inh || (WHEEL_RX.test(o.name || '') && !WHEEL_NOT.test(o.name || '')); if (m && o !== fit && !spans(o)) { wheelNodes.add(o); return; } for (const c of o.children) visit(c, m); };
      visit(fit, false);
    }
    const inWheel = o => { for (let p = o; p; p = p.parent) if (wheelNodes.has(p)) return true; return false; };
    fit.traverse(o => { if (!o.isMesh) return; const gm = o.geometry, n = gm.index ? gm.index.count / 3 : (gm.attributes.position ? gm.attributes.position.count / 3 : 0); t.tris += n;
      for (const mm of [].concat(o.material)) { if (!mm) continue; const nm = (mm.name || '') + ' ' + (o.name || '');
        if (/glass|window|windshield|windscreen|glas\b/i.test(nm) || (mm.transparent && mm.opacity < 0.95) || mm.transmission > 0) t.glass.add(mm);
        else if (/head.?l|headlamp|front.?light|\bhl[_\b]/i.test(nm)) t.head.add(mm);
        else if (/tail|rear.?light|brake.?l|stop.?l|taillamp/i.test(nm)) t.tail.add(mm);
        else if (/(^|[^a-z])(light|lamp)/i.test(nm)) { const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); (c.z > 0 ? t.head : t.tail).add(mm); }
        else if (!inWheel(o)) area.set(mm, (area.get(mm) || 0) + n * (/paint|body|carpaint|car_paint|exterior|chassis|shell|carroc|lack/i.test(nm) ? 50 : 1)); } });
    if (slot !== 'palm') { let best = null, bv = 0; for (const [mm, v] of area) if (v > bv && !(mm.color && mm.color.r + mm.color.g + mm.color.b < 0.12 && !/paint|body/i.test(mm.name || ''))) { bv = v; best = mm; }
      if (best) t.paint.add(best); t.recolor = !(best && best.map) && (ASSETS.cfg.model[slot] || {}).recolor !== false;
      // wheel clusters by corner
      const pathOf = o => { const p = []; for (let c = o; c && c !== fit; c = c.parent) p.unshift(c.parent.children.indexOf(c)); return p; };
      const groups = {}; for (const o of wheelNodes) { const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), k = (c.x >= 0 ? 'L' : 'R') + (c.z >= 0 ? 'F' : 'B'); (groups[k] ||= []).push(o); }
      for (const [k, nodes] of Object.entries(groups)) { const b = new THREE.Box3(); nodes.forEach(o => b.expandByObject(o)); t.wheelPaths.push({ k, c: b.getCenter(new THREE.Vector3()), paths: nodes.map(pathOf) }); }
    }
    fit.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } if (/roof.?sign|taxi.?sign|top.?light/i.test(o.name || '')) t.ownSign = true; });
    ASSETS.tpl[slot] = t; const tri = t.tris < 1000 ? `${t.tris} triangles` : `${Math.round(t.tris / 1000)}k triangles`;
    ASSETS.status['model:' + slot] = `${tri}${slot === 'palm' ? (t.tris > 6000 ? ` · heavy for ${WORLD.palms ? WORLD.palms.count : 'hundreds of'} palms: aim for under 6k` : '') : ` · ${t.wheelPaths.length} wheels found · ${t.paint.size ? (t.recolor ? 'body recolored' : 'original paint') : 'no body paint found'}${t.ownSign ? ' · own roof sign' : ''}`}${t.tris > 150000 ? ' · heavy: aim for under 80k' : ''}`;
    return t;
  } catch (e) { ASSETS.status['model:' + slot] = 'error: ' + (e.message || e); return null; }
}
const nodeAt = (root, path) => { let o = root; for (const i of path) { o = o && o.children[i]; } return o; };
function vehicleTemplate(v) { if (v.isBoat) return null; for (const k of MODEL_FALLBACK[v.type] || [v.type, 'car']) if (ASSETS.tpl[k]) return ASSETS.tpl[k]; return null; }
function unskinVehicle(v) {
  const s = v.glb; if (!s) return; v.body.remove(s.inst); for (const p of s.pivots) v.root.remove(p);
  for (const [o, vis] of s.hidden) o.visible = vis; v.wheels = s.wheels; v.glb = null;
}
function skinVehicle(v) {
  const t = vehicleTemplate(v); if (v.glb && v.glb.t === t) return; unskinVehicle(v); if (!t) return;
  const sc = v.spec.len / Math.max(0.5, t.len), inst = t.obj.clone(true); inst.scale.setScalar(sc);
  const mats = new Map(), conv = mm => { if (!mm) return mm; if (mats.has(mm)) return mats.get(mm); let r = mm;
    if (t.paint.has(mm) && t.recolor) r = v.paint; else if (t.glass.has(mm)) r = VMAT.glass; else if (t.head.has(mm) && v.headMat) r = v.headMat; else if (t.tail.has(mm) && v.tailMat) r = v.tailMat;
    mats.set(mm, r); return r; };
  inst.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
  // procedural parts the model replaces; keep sirens, taxi sign, driver, and our lamps when the model has none
  const keep = new Set([v.npcDriver].filter(Boolean)), keepMat = new Set([v.sirenR, v.sirenB, t.ownSign ? null : v.taxiMat, t.head.size ? null : v.headMat, t.tail.size ? null : v.tailMat, t.head.size ? null : v.sigL, t.head.size ? null : v.sigR].filter(Boolean));
  const hidden = [];
  for (const c of v.body.children) { const mm = c.material; if (keep.has(c) || (mm && keepMat.has(mm))) continue; hidden.push([c, c.visible]); c.visible = false; }
  // wheels: give each model wheel its own pivot (steer) + spin group, in place of the procedural wheel
  const tmp = new THREE.Group(); tmp.add(inst); tmp.updateMatrixWorld(true);
  const pivots = [], newWheels = v.wheels.map(w => ({ ...w })), resolved = t.wheelPaths.map(wp => ({ wp, nodes: wp.paths.map(p => nodeAt(inst, p)).filter(Boolean) })); // resolve before any re-parenting
  for (const { wp, nodes } of resolved) {
    if (!nodes.length) continue;
    const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.position.copy(wp.c).multiplyScalar(sc); pivot.add(spin); tmp.add(pivot); tmp.updateMatrixWorld(true);
    for (const n of nodes) spin.attach(n);
    pivots.push(pivot);
    const front = wp.k[1] === 'F', left = wp.k[0] === 'L', w = newWheels.find(w => !w.glbUsed && w.front === front && (w.x >= 0) === left);
    if (w) { w.glbUsed = true; w.pivot = pivot; w.spin = spin; }
  }
  tmp.remove(inst); v.body.add(inst); for (const p of pivots) { tmp.remove(p); v.root.add(p); }
  for (const w of v.wheels) { hidden.push([w.pivot, w.pivot.visible]); w.pivot.visible = false; }
  // sirens / taxi sign sit on the model's roof
  const roofY = t.h * sc; for (const c of v.body.children) if (c.material && (c.material === v.sirenR || c.material === v.sirenB || c.material === v.taxiMat)) { c.userData.y0 ??= c.position.y; c.position.y = roofY + 0.1; }
  v.glb = { t, inst, pivots, hidden, wheels: v.wheels }; v.wheels = newWheels;
}
function reskinAllVehicles() { for (const v of VEHICLES) { if (v.glb) unskinVehicle(v); skinVehicle(v); } }
/** Palms: one instanced mesh per material of the model, at the original palm positions. */
function applyPalmModel() {
  if (ASSETS.palms) { for (const m of ASSETS.palms) scene.remove(m); ASSETS.palms = null; }
  const t = ASSETS.tpl.palm, P = WORLD.palms, T = WORLD.palmTrunks; if (P) P.visible = !t; if (T) T.visible = !t; if (!t || !P) return;
  const k = (PALM_H + 1.5) / Math.max(0.5, t.h), byMat = new Map(); t.obj.updateMatrixWorld(true);
  t.obj.traverse(o => { if (!o.isMesh) return; const mm = [].concat(o.material)[0]; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.scale(k, k, k); (byMat.get(mm) || byMat.set(mm, []).get(mm)).push(g); });
  ASSETS.palms = [];
  for (const [mm, geos] of byMat) {
    const m = mm.clone(); if (m.map && (m.transparent || m.alphaTest > 0 || /leaf|frond|leav/i.test(mm.name || ''))) { m.transparent = false; m.alphaTest = Math.max(0.4, m.alphaTest || 0); m.side = THREE.DoubleSide; }
    gfxWind(m); const im = new THREE.InstancedMesh(geos.length === 1 ? geos[0] : mergeGeos(geos), m, P.count);
    im.instanceMatrix = P.instanceMatrix; im.count = P.count; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); ASSETS.palms.push(im);
  }
}
/** Parked street cars: the sedan (or any-car) model, instanced, sharing the spots' matrices and colors. */
function applyParkedModel() {
  if (ASSETS.park) { for (const m of ASSETS.park) scene.remove(m); ASSETS.park = null; }
  const t = ASSETS.tpl.sedan || ASSETS.tpl.car; if (PARK.inst) PARK.inst.visible = !t; if (PARK.wheels) PARK.wheels.visible = !t; if (!t || !PARK.inst) return;
  const k = 4.6 / Math.max(0.5, t.len), byMat = new Map(); t.obj.updateMatrixWorld(true);
  t.obj.traverse(o => { if (!o.isMesh) return; const mm = [].concat(o.material)[0]; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.scale(k, k, k); (byMat.get(mm) || byMat.set(mm, []).get(mm)).push(g); });
  ASSETS.park = [];
  for (const [mm, geos] of byMat) {
    const paint = t.paint.has(mm) && t.recolor, m = paint ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }) : t.glass.has(mm) ? VMAT.glass : mm;
    const im = new THREE.InstancedMesh(geos.length === 1 ? geos[0] : mergeGeos(geos), m, PARK.inst.count);
    im.instanceMatrix = PARK.inst.instanceMatrix; if (paint && PARK.inst.instanceColor) im.instanceColor = PARK.inst.instanceColor;
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); ASSETS.park.push(im);
  }
}
async function applyModelSlot(slot) {
  await loadModelTemplate(slot);
  if (slot === 'palm') applyPalmModel(); else { reskinAllVehicles(); if (slot === 'sedan' || slot === 'car') applyParkedModel(); }
  assetStudioRender();
}

/* ---------- sources: hosted files + this browser's dropped files ---------- */
async function assetsSiteScan() {
  const meta = document.querySelector('meta[name="bc-assets"]');            // only the hosted build ships a manifest
  if (!meta || !/^https?:$/.test(location.protocol)) return {};
  const out = {}, rel = u => new URL(u, location.href).href;
  let man = null; try { const r = await fetch(meta.content || 'assets/manifest.json', { cache: 'no-cache' }); if (r.ok) man = await r.json(); } catch (e) { /* none */ }
  if (man) {
    ASSETS.man = man; ASSETS.rel = rel;
    for (const [slot, v] of Object.entries(man.textures || {})) { for (const p of [...TEX_PARTS, 'normaldx']) if (v[p]) out[`tex:${slot}:${p}`] = { url: rel(v[p]), name: v[p], from: 'site' }; if (v.size && !(ASSETS.cfg.tex[slot] && ASSETS.cfg.tex[slot].size)) (ASSETS.cfg.tex[slot] ||= {}).size = v.size; }
    for (const [slot, v] of Object.entries(man.models || {})) { const f = typeof v === 'string' ? v : v.file; if (!f) continue; out['model:' + slot] = { url: rel(f), name: f, from: 'site' }; if (v.turn !== undefined && !(ASSETS.cfg.model[slot] && ASSETS.cfg.model[slot].turn !== undefined)) (ASSETS.cfg.model[slot] ||= {}).turn = v.turn; if (v.recolor === false) (ASSETS.cfg.model[slot] ||= {}).recolor = false; }
    for (const [slot, v] of Object.entries(man.hdri || {})) { const f = typeof v === 'string' ? v : v.file; if (f) out['hdri:' + slot] = { url: rel(f), name: f, from: 'site' }; if (v.strength) ASSETS.cfg.hdri.strength ??= v.strength; }
    return out;
  }
  return out;
}
async function assetsInit() {
  let site = {}, local = {}; try { site = await assetsSiteScan(); } catch (e) { /* offline */ } try { local = await AIDB.all(); } catch (e) { /* no IndexedDB */ }
  for (const [k, v] of Object.entries(local)) local[k] = { blob: v.blob, name: v.name, from: 'local' };
  ASSETS.site = site; ASSETS.src = { ...site, ...local };
  if (ASSETS.man && ASSETS.man.people) peopleLoad(ASSETS.man.people, ASSETS.rel).catch(e => console.warn('[people]', e));
  const keys = Object.keys(ASSETS.src); if (!keys.length) return;
  const slots = k => [...new Set(keys.filter(x => x.startsWith(k)).map(x => x.split(':')[1]))];
  for (const s of slots('tex:')) if (TEX_SLOTS[s]) applyTexSlot(s);
  for (const s of slots('hdri:')) if (HDRI_SLOTS[s]) applyHDRISlot(s);
  for (const s of slots('model:')) if (MODEL_SLOTS[s]) await applyModelSlot(s);
  notify('Asset Studio', `Loaded ${keys.length} real asset file${keys.length > 1 ? 's' : ''}.`, '#4fd8e8');
}

/* ---------- Asset Studio (pause menu → ASSET STUDIO, or drop files anywhere) ---------- */
const ASTUDIO = { pending: [] };
function openAssetStudio() { if (G.ui && G.ui !== 'pause') return; if (G.ui === 'pause') $('pause').classList.add('hidden'); ASTUDIO.prevUi = G.ui; G.ui = 'assets'; G.paused = true; unlockPointer(); $('assetStudio').classList.remove('hidden'); assetStudioRender(); }
function closeAssetStudio() { $('assetStudio').classList.add('hidden'); if (ASTUDIO.prevUi === 'pause') { G.ui = 'pause'; $('pause').classList.remove('hidden'); } else { G.ui = null; G.paused = false; lockPointer(); } }
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function assetStudioRender() {
  const el = $('asList'); if (!el || $('assetStudio').classList.contains('hidden')) return;
  const src = k => ASSETS.src[k], tag = s => s ? `<span class="asTag ${s.from}">${s.from === 'local' ? 'this browser' : 'site'}</span> ${escH(s.name)}` : '<span class="asNone">built-in</span>';
  const st = k => ASSETS.status[k] ? `<div class="asSt${/^error/.test(ASSETS.status[k]) ? ' err' : ''}">${escH(ASSETS.status[k])}</div>` : '';
  let h = '';
  if (ASTUDIO.pending.length) { h += '<h3>Needs a slot</h3>'; ASTUDIO.pending.forEach((p, i) => { const opts = p.c.kind === 'model' ? MODEL_SLOTS : p.c.kind === 'hdri' ? HDRI_SLOTS : Object.fromEntries(Object.entries(TEX_SLOTS).map(([k, s]) => [k, s.label]));
    const parts = p.c.kind === 'tex' ? `<select data-pp="${i}">${['', ...TEX_PARTS, 'normaldx'].map(x => `<option value="${x}"${x === p.c.part ? ' selected' : ''}>${x || 'map type…'}</option>`).join('')}</select>` : '';
    h += `<div class="asRow"><div class="asName">${escH(p.file.name)}</div><select data-ps="${i}"><option value="">slot…</option>${Object.entries(opts).map(([k, l]) => `<option value="${k}"${k === p.c.slot ? ' selected' : ''}>${escH(l)}</option>`).join('')}</select>${parts}<button class="btn alt sm" data-pa="${i}">Use</button></div>`; }); }
  h += '<h3>Models (.glb)</h3>';
  for (const [k, l] of Object.entries(MODEL_SLOTS)) { const s = src('model:' + k), turn = (ASSETS.cfg.model[k] || {}).turn;
    h += `<div class="asRow"><div class="asName">${escH(l)}</div><div class="asSrc">${tag(s)}${st('model:' + k)}</div>${s && k !== 'palm' ? `<button class="btn alt sm" data-turn="${k}" title="Turn the model if it faces the wrong way">Turn ${turn === undefined ? 'auto' : turn + '°'}</button><button class="btn alt sm" data-rc="${k}" title="Switch between each car's own color and the model's paint">Paint: ${(ASSETS.cfg.model[k] || {}).recolor === false ? 'model' : 'car color'}</button>` : ''}${s && s.from === 'local' ? `<button class="btn alt sm" data-clr="model:${k}">Remove</button>` : ''}</div>`; }
  h += '<h3>PBR textures (albedo + normal + roughness)</h3>';
  for (const [k, S] of Object.entries(TEX_SLOTS)) { const parts = [...TEX_PARTS, 'normaldx'].filter(p => src(`tex:${k}:${p}`)), c = ASSETS.cfg.tex[k] || {};
    h += `<div class="asRow"><div class="asName">${escH(S.label)}</div><div class="asSrc">${parts.length ? parts.map(p => tag(src(`tex:${k}:${p}`))).join('<br>') : tag(null)}${st('tex:' + k)}</div>${parts.length ? `<label class="asSl">tile ${c.size || S.size} m<input type="range" min="0.5" max="12" step="0.25" value="${c.size || S.size}" data-size="${k}"></label><label class="asSl">bumps ${(c.normal ?? 1).toFixed(1)}<input type="range" min="0" max="2.5" step="0.1" value="${c.normal ?? 1}" data-nrm="${k}"></label>` : ''}${parts.some(p => src(`tex:${k}:${p}`).from === 'local') ? `<button class="btn alt sm" data-clr="tex:${k}">Remove</button>` : ''}</div>`; }
  h += '<h3>HDRI skies (.hdr) — reflections and ambient light</h3>';
  for (const [k, l] of Object.entries(HDRI_SLOTS)) { const s = src('hdri:' + k); h += `<div class="asRow"><div class="asName">${escH(l)}</div><div class="asSrc">${tag(s)}${st('hdri:' + k)}</div>${s && s.from === 'local' ? `<button class="btn alt sm" data-clr="hdri:${k}">Remove</button>` : ''}</div>`; }
  h += `<div class="asRow"><div class="asName">HDRI strength</div><label class="asSl">${(ASSETS.cfg.hdri.strength ?? 1).toFixed(2)}×<input type="range" min="0.25" max="3" step="0.05" value="${ASSETS.cfg.hdri.strength ?? 1}" data-hs="1"></label><span class="asNone">${ASSETS.envOn ? 'in use now' : 'live sky in use (overcast, rain, interiors, or no HDRI for this time of day)'}</span></div>`;
  el.innerHTML = h;
}
async function assetStore(key, file) {
  try { await AIDB.put(key, { name: file.name, blob: file }); } catch (e) { notify('Asset Studio', 'This browser would not save the file; it will work until you reload.', '#ffb347'); }
  ASSETS.src[key] = { blob: file, name: file.name, from: 'local' };
}
async function assetAccept(file, c) {
  if (c.kind === 'model') { if (c.ext === 'gltf') { notify('Asset Studio', 'Use the binary .glb version — a .gltf needs its separate .bin and texture files.', '#ffb347'); return; } await assetStore('model:' + c.slot, file); await applyModelSlot(c.slot); }
  else if (c.kind === 'hdri') { await assetStore('hdri:' + c.slot, file); await applyHDRISlot(c.slot); }
  else if (c.kind === 'tex') { await assetStore(`tex:${c.slot}:${c.part}`, file); return c.slot; }
}
async function assetDrop(files) {
  if (G.ui !== 'assets') openAssetStudio(); const texSlots = new Set();
  for (const f of files) { const c = assetClassify(f.name); if (c.kind === 'skip') { notify('Asset Studio', `${f.name}: not needed (the game uses albedo, normal and roughness maps).`, '#4fd8e8'); continue; } if (!c.kind) { notify('Asset Studio', `${f.name}: not a .glb, .hdr or image file.`, '#ffb347'); continue; }
    if (!c.slot || (c.kind === 'tex' && !c.part)) { ASTUDIO.pending.push({ file: f, c }); continue; }
    const s = await assetAccept(f, c); if (s) texSlots.add(s); }
  for (const s of texSlots) await applyTexSlot(s);
  assetStudioRender();
}
async function assetClear(key) {
  const [kind, slot] = key.split(':'), keys = Object.keys(ASSETS.src).filter(k => k === key || k.startsWith(key + ':'));
  for (const k of keys) { try { await AIDB.del(k); } catch (e) { /* ignore */ } delete ASSETS.src[k]; if (ASSETS.site && ASSETS.site[k]) ASSETS.src[k] = ASSETS.site[k]; }
  if (kind === 'tex') await applyTexSlot(slot); else if (kind === 'hdri') await applyHDRISlot(slot); else await applyModelSlot(slot);
}
function initAssetStudio() {
  const P = $('assetStudio'); if (!P) return;
  $('asClose').onclick = closeAssetStudio; $('asOpen').onclick = openAssetStudio;
  $('asFile').onchange = e => { assetDrop([...e.target.files]); e.target.value = ''; };
  $('asReset').onclick = async () => { for (const k of Object.keys(ASSETS.src)) if (ASSETS.src[k].from === 'local') await assetClear(k); assetStudioRender(); };
  P.addEventListener('click', e => { const d = e.target.dataset; if (!d) return;
    if (d.clr) assetClear(d.clr);
    if (d.turn) { const c = ASSETS.cfg.model[d.turn] ||= {}; c.turn = c.turn === undefined ? 0 : (c.turn + 90) % 360; assetCfgSave(); applyModelSlot(d.turn); }
    if (d.rc) { const c = ASSETS.cfg.model[d.rc] ||= {}; c.recolor = c.recolor === false; assetCfgSave(); applyModelSlot(d.rc); }
    if (d.pa !== undefined) { const p = ASTUDIO.pending[+d.pa]; if (!p || !p.c.slot || (p.c.kind === 'tex' && !p.c.part)) { notify('Asset Studio', 'Pick a slot' + (p && p.c.kind === 'tex' ? ' and a map type' : '') + ' first.', '#ffb347'); return; }
      ASTUDIO.pending.splice(+d.pa, 1); assetAccept(p.file, p.c).then(s => s && applyTexSlot(s)); } });
  P.addEventListener('change', e => { const d = e.target.dataset;
    if (d.ps !== undefined) ASTUDIO.pending[+d.ps].c.slot = e.target.value; if (d.pp !== undefined) ASTUDIO.pending[+d.pp].c.part = e.target.value;
    if (d.size || d.nrm || d.hs) assetStudioRender(); });
  P.addEventListener('input', e => { const d = e.target.dataset, v = +e.target.value;
    if (d.size) setTexSize(d.size, v); if (d.nrm) setTexSize(d.nrm, 0, v); if (d.hs) { ASSETS.cfg.hdri.strength = v; assetCfgSave(); ASSETS.envKey = ''; ASSETS.envT = 9; } });
  addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); P.classList.add('dragging'); } });
  addEventListener('dragleave', e => { if (!e.relatedTarget) P.classList.remove('dragging'); });
  addEventListener('drop', e => { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); P.classList.remove('dragging'); assetDrop([...e.dataTransfer.files]); });
}
