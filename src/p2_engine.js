/* =====================================================================================
   BAY CITY: TAMPA BAY — main game module
   Sections:
     0  Imports, config & utilities
     1  Procedural texture factory (canvas)
     2  Renderer, scene, camera, post-processing
     3  Sky dome, 24h day/night cycle, lights, environment map
     4  Water shader (normal-mapped waves, glints, shoreline foam)
     5  World layout data, ground height, surfaces, road graph
     6  Spatial-hash collision system (AABB + circles + ray casts)
   ===================================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
window.__bcLoaded = true;

/* ------------------------------------------------------------------ 0. CONFIG & UTILS */
const CFG = { timeScale: 60, startHour: 17.4, mouseSens: 0.0022, invertY: false, volume: 0.8, music: 0.75, quality: 'auto', showFps: false };
try { const s = JSON.parse(localStorage.getItem('baycity_settings') || 'null'); if (s) Object.assign(CFG, s); } catch (e) { /* storage unavailable */ }
function saveSettings() { try { localStorage.setItem('baycity_settings', JSON.stringify({ mouseSens: CFG.mouseSens, invertY: CFG.invertY, volume: CFG.volume, music: CFG.music, quality: CFG.quality, showFps: CFG.showFps, weather: CFG.weather || 'auto', noMB: !!CFG.noMB, florida: CFG.florida !== false, people: CFG.people !== false })); } catch (e) { /* ignore */ } }

const IS_TOUCH = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
const TAU = Math.PI * 2;
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
const dampAngle = (a, b, l, dt) => a + angDiff(a, b) * (1 - Math.exp(-l * dt));
function mulberry32(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rand = mulberry32(813);                       // seeded so the city is identical every session
const rr = (a, b) => a + (b - a) * rand();
const ri = (a, b) => Math.floor(rr(a, b + 1));
const pick = arr => arr[Math.floor(rand() * arr.length)];
const mpick = arr => arr[Math.floor(Math.random() * arr.length)];
const C = hex => new THREE.Color(hex);
const DOW_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const fmtMoney = n => '$' + Math.round(n).toLocaleString('en-US');
const fmtTime = h => { h = ((h % 24) + 24) % 24; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); const ap = hh >= 12 ? 'PM' : 'AM'; const h12 = hh % 12 === 0 ? 12 : hh % 12; return h12 + ':' + String(mm).padStart(2, '0') + ' ' + ap; };
const tick = () => new Promise(r => setTimeout(r, 0));
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _e1 = new THREE.Euler(), _m1 = new THREE.Matrix4(), _s1 = new THREE.Vector3(1, 1, 1);

/** Transform a geometry in place: translate, rotate (XYZ euler) and scale. */
function place(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e1.set(rx, ry, rz); _q1.setFromEuler(_e1); _v1.set(x, y, z); _s1.set(sx, sy, sz);
  _m1.compose(_v1, _q1, _s1); g.applyMatrix4(_m1); return g;
}
/** Give a geometry a constant vertex color (linear). */
function tint(g, color) {
  const c = color.isColor ? color : C(color); const n = g.attributes.position.count; const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
/** Merge geometries (position/normal/uv/color). Keeps indices when every input is indexed. */
function mergeGeos(list) {
  if (!list.length) return new THREE.BufferGeometry();
  const allIdx = list.every(g => g.index);
  const geos = allIdx ? list : list.map(g => g.index ? g.toNonIndexed() : g);
  let vc = 0, ic = 0;
  for (const g of geos) { vc += g.attributes.position.count; if (allIdx) ic += g.index.count; }
  const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2), col = new Float32Array(vc * 3);
  const idx = allIdx ? (vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic)) : null;
  let vo = 0, io = 0;
  for (const g of geos) {
    const n = g.attributes.position.count, at = g.attributes;
    pos.set(at.position.array.subarray(0, n * 3), vo * 3);
    if (at.normal) nor.set(at.normal.array.subarray(0, n * 3), vo * 3);
    if (at.uv) uv.set(at.uv.array.subarray(0, n * 2), vo * 2);
    if (at.color && at.color.itemSize === 3) col.set(at.color.array.subarray(0, n * 3), vo * 3); else col.fill(1, vo * 3, (vo + n) * 3);
    if (allIdx) { const ia = g.index.array; for (let i = 0; i < ia.length; i++) idx[io + i] = ia[i] + vo; io += ia.length; }
    vo += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (idx) out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}
/** Scale the uv attribute of a geometry (for world-scaled tiling). */
function scaleUV(g, su, sv, ou = 0, ov = 0) { const uv = g.attributes.uv; if (!uv) return g; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov); return g; }

/* ------------------------------------------------------------------ 1. PROCEDURAL TEXTURES */
let MAX_ANISO = 4;
const TEX = {};
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texFrom(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (o.clamp) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; } else { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = o.aniso ?? MAX_ANISO; return t;
}
/** Tileable multi-octave value noise in [0,1]. */
function makeNoise(w, h, cells, oct, seed) {
  const out = new Float32Array(w * h), r = mulberry32(seed); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const n = cells << o, lat = new Float32Array(n * n); for (let i = 0; i < n * n; i++) lat[i] = r();
    for (let y = 0; y < h; y++) {
      const fy = y / h * n, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % n;
      for (let x = 0; x < w; x++) {
        const fx = x / w * n, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % n;
        const a = lat[y0 * n + x0], b = lat[y0 * n + x1], c = lat[y1 * n + x0], d = lat[y1 * n + x1];
        const top = a + (b - a) * sx, bot = c + (d - c) * sx;
        out[y * w + x] += amp * (top + (bot - top) * sy);
      }
    }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < w * h; i++) out[i] /= tot;
  return out;
}
/** Tangent-space normal map from a height field. */
function normalFromHeight(hgt, w, h, strength) {
  const c = cnv(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
    const l = hgt[y * w + ((xx - 1 + w) % w)], r = hgt[y * w + ((xx + 1) % w)], u = hgt[((y - 1 + h) % h) * w + xx], dn = hgt[((y + 1) % h) * w + xx];
    let nx = (l - r) * strength, ny = (dn - u) * strength; const nz = 1, len = Math.hypot(nx, ny, nz);
    const i = (y * w + xx) * 4; d[i] = (nx / len * 0.5 + 0.5) * 255; d[i + 1] = (ny / len * 0.5 + 0.5) * 255; d[i + 2] = (nz / len * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0); return texFrom(c, { srgb: false });
}
function heightFromCanvas(c) { const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, h = new Float32Array(n); for (let i = 0; i < n; i++) h[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765; return h; }

function genAsphalt() {
  // 1024² dense-graded asphalt: aggregate speckle, binder variation, cracks, patches, oil drips + roughness & normal maps
  const S = 1024, c = cnv(S, S), x = c.getContext('2d'), img = x.createImageData(S, S), n = makeNoise(S, S, 8, 4, 11), n2 = makeNoise(S, S, 128, 2, 12), n3 = makeNoise(S, S, 4, 2, 14);
  const r = mulberry32(5), hgt = new Float32Array(S * S), rough = new Uint8ClampedArray(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    const sp = r(), agg = sp < 0.06 ? 30 * r() : sp < 0.12 ? -14 * r() : 0;
    const v = 38 + n[i] * 24 + (n2[i] - 0.5) * 26 + (n3[i] - 0.5) * 14 + agg;
    img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v + 3; img.data[i * 4 + 3] = 255;
    hgt[i] = n2[i] * 0.55 + (agg > 0 ? 0.35 : agg < 0 ? -0.1 : 0) + n[i] * 0.1;
    const ro = 200 + (n2[i] - 0.5) * 60 - (n3[i] > 0.62 ? 45 : 0) + (agg > 0 ? 20 : 0); rough[i * 4 + 1] = ro; rough[i * 4] = ro; rough[i * 4 + 2] = ro; rough[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // patched repairs (darker, smoother) + oil drips
  for (let k = 0; k < 5; k++) { x.fillStyle = `rgba(14,14,16,${0.25 + r() * 0.2})`; const w = 80 + r() * 220, h = 50 + r() * 160; x.fillRect(r() * S, r() * S, w, h); }
  for (let k = 0; k < 14; k++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(8,8,10,0.45)'); g.addColorStop(1, 'rgba(8,8,10,0)'); x.save(); x.translate(r() * S, r() * S); x.scale(10 + r() * 40, 6 + r() * 22); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore(); }
  // crack network
  x.strokeStyle = 'rgba(10,10,12,0.75)'; x.lineCap = 'round';
  for (let k = 0; k < 16; k++) { x.lineWidth = 1 + r() * 1.8; x.beginPath(); let px = r() * S, py = r() * S; x.moveTo(px, py); const dir = r() * TAU; for (let j = 0; j < 14; j++) { px += Math.cos(dir + (r() - 0.5) * 1.6) * 22; py += Math.sin(dir + (r() - 0.5) * 1.6) * 22; x.lineTo(px, py); } x.stroke(); }
  const crack = x.getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) if (crack[i * 4] < 16) { hgt[i] -= 0.35; rough[i * 4 + 1] = 255; }
  TEX.asphalt = texFrom(c); TEX.asphaltN = normalFromHeight(hgt, S, S, 2.6);
  const rc = cnv(S, S); rc.getContext('2d').putImageData(new ImageData(rough, S, S), 0, 0); TEX.asphaltR = texFrom(rc, { srgb: false });
}
function genConcrete() {
  const S = 512, c = cnv(S, S), x = c.getContext('2d'), img = x.createImageData(S, S), n = makeNoise(S, S, 16, 4, 21);
  const hgt = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) { const v = 150 + n[i] * 40 + (Math.random() - 0.5) * 10; img.data[i * 4] = v; img.data[i * 4 + 1] = v - 2; img.data[i * 4 + 2] = v - 6; img.data[i * 4 + 3] = 255; hgt[i] = 0.6 + n[i] * 0.2; }
  x.putImageData(img, 0, 0);
  x.fillStyle = 'rgba(40,38,35,0.35)';
  for (let k = 0; k <= 4; k++) { x.fillRect(k * 128 - 1, 0, 3, S); x.fillRect(0, k * 128 - 1, S, 3); }
  for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) if (xx % 128 < 2 || y % 128 < 2) hgt[y * S + xx] = 0.2;
  const r = mulberry32(7); for (let k = 0; k < 12; k++) { x.fillStyle = 'rgba(60,55,50,0.10)'; x.beginPath(); x.arc(r() * S, r() * S, 5 + r() * 30, 0, TAU); x.fill(); }
  TEX.concrete = texFrom(c); TEX.concreteN = normalFromHeight(hgt, S, S, 2);
}
/** Draws bricks into ctx area; returns nothing. */
function drawBricks(x, W, H, bw, bh, mortar, r, base = [150, 62, 46]) {
  x.fillStyle = mortar; x.fillRect(0, 0, W, H);
  for (let row = 0; row * bh < H; row++) {
    const off = (row % 2) * bw / 2;
    for (let col = -1; col * bw < W + bw; col++) {
      const v = r(), dark = r() < 0.12 ? 0.7 : 1;
      x.fillStyle = `rgb(${(base[0] + (v - 0.5) * 60) * dark | 0},${(base[1] + (v - 0.5) * 26) * dark | 0},${(base[2] + (v - 0.5) * 20) * dark | 0})`;
      x.fillRect(col * bw + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
    }
  }
}
function genBrick() {
  const S = 512, c = cnv(S, S), x = c.getContext('2d'), r = mulberry32(31);
  drawBricks(x, S, S, 64, 24, '#b8ab98', r);
  const img = x.getImageData(0, 0, S, S), n = makeNoise(S, S, 32, 2, 33);
  for (let i = 0; i < S * S; i++) { const k = (n[i] - 0.5) * 30; img.data[i * 4] += k; img.data[i * 4 + 1] += k; img.data[i * 4 + 2] += k; }
  x.putImageData(img, 0, 0);
  const h = heightFromCanvas(c); for (let i = 0; i < h.length; i++) h[i] = h[i] > 0.62 ? 0.1 : 0.6 + n[i] * 0.3;
  TEX.brick = texFrom(c); TEX.brickN = normalFromHeight(h, S, S, 4);
  // Ybor street pavers (herringbone-ish rotated bricks)
  const c2 = cnv(S, S), x2 = c2.getContext('2d'), r2 = mulberry32(37);
  x2.fillStyle = '#5c4033'; x2.fillRect(0, 0, S, S);
  for (let row = 0; row < 16; row++) for (let col = 0; col < 8; col++) {
    const v = r2(); x2.fillStyle = `rgb(${120 + v * 50 | 0},${55 + v * 25 | 0},${40 + v * 15 | 0})`;
    if ((row + col) % 2) x2.fillRect(col * 64 + 2, row * 32 + 2, 60, 28); else { x2.fillRect(col * 64 + 2, row * 32 + 2, 28, 28); x2.fillRect(col * 64 + 34, row * 32 + 2, 28, 28); }
  }
  const i2 = x2.getImageData(0, 0, S, S), n2 = makeNoise(S, S, 64, 2, 39);
  for (let i = 0; i < S * S; i++) { const k = (n2[i] - 0.5) * 40; i2.data[i * 4] += k; i2.data[i * 4 + 1] += k; i2.data[i * 4 + 2] += k; }
  x2.putImageData(i2, 0, 0);
  const h2 = heightFromCanvas(c2); for (let i = 0; i < h2.length; i++) h2[i] = h2[i] < 0.24 ? 0.1 : 0.7;
  TEX.pavers = texFrom(c2); TEX.paversN = normalFromHeight(h2, S, S, 3);
}
function genSand() {
  const S = 512, c = cnv(S, S), x = c.getContext('2d'), img = x.createImageData(S, S), n = makeNoise(S, S, 8, 4, 41), n2 = makeNoise(S, S, 128, 1, 42), hgt = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
    const i = y * S + xx, rip = Math.sin((xx * 0.06 + n[i] * 9) * 2.0) * 0.5 + 0.5;
    const v = n[i] * 0.5 + n2[i] * 0.35 + rip * 0.15, sp = Math.random() < 0.02 ? -40 : 0;
    img.data[i * 4] = 214 + v * 30 + sp; img.data[i * 4 + 1] = 192 + v * 28 + sp; img.data[i * 4 + 2] = 150 + v * 24 + sp; img.data[i * 4 + 3] = 255;
    hgt[i] = rip * 0.4 + n2[i] * 0.6;
  }
  x.putImageData(img, 0, 0); TEX.sand = texFrom(c); TEX.sandN = normalFromHeight(hgt, S, S, 2.5);
}
function genGrass() {
  const S = 512, c = cnv(S, S), x = c.getContext('2d'), img = x.createImageData(S, S), n = makeNoise(S, S, 8, 4, 51), n2 = makeNoise(S, S, 128, 1, 52);
  for (let i = 0; i < S * S; i++) { const v = n[i] * 0.6 + n2[i] * 0.4; img.data[i * 4] = 52 + v * 50; img.data[i * 4 + 1] = 98 + v * 70; img.data[i * 4 + 2] = 38 + v * 30; img.data[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0);
  for (let k = 0; k < 3000; k++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? 140 : 40},${150 + Math.random() * 60 | 0},50,0.35)`; const px = Math.random() * S, py = Math.random() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 4, py - 4 - Math.random() * 5); x.stroke(); }
  TEX.grass = texFrom(c);
}
function genWood() {
  const S = 512, c = cnv(S, S), x = c.getContext('2d'), r = mulberry32(61), n = makeNoise(S, S, 4, 3, 62), img = x.createImageData(S, S), hgt = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    const plank = Math.floor(y / 64), pv = mulberry32(plank * 17 + 3)();
    for (let xx = 0; xx < S; xx++) {
      const i = y * S + xx, gap = (y % 64) < 3, grain = Math.sin(xx * 0.05 + n[((y * 7) % S) * S + xx] * 20 + plank * 3) * 0.5 + 0.5;
      const v = gap ? 0.15 : 0.55 + grain * 0.25 + pv * 0.2;
      img.data[i * 4] = 128 * v + 30; img.data[i * 4 + 1] = 92 * v + 18; img.data[i * 4 + 2] = 62 * v + 10; img.data[i * 4 + 3] = 255; hgt[i] = gap ? 0 : 0.6 + grain * 0.2;
    }
  }
  x.putImageData(img, 0, 0);
  for (let k = 0; k < 60; k++) { x.fillStyle = 'rgba(40,25,15,0.6)'; const py = Math.floor(r() * 8) * 64 + 32; x.beginPath(); x.arc(r() * S, py - 10, 2, 0, TAU); x.arc(r() * S, py + 10, 2, 0, TAU); x.fill(); }
  TEX.wood = texFrom(c); TEX.woodN = normalFromHeight(hgt, S, S, 3);
}
function genRoof() { const S = 256, c = cnv(S, S), x = c.getContext('2d'), img = x.createImageData(S, S), n = makeNoise(S, S, 32, 3, 71); for (let i = 0; i < S * S; i++) { const v = 70 + n[i] * 40 + (Math.random() - 0.5) * 30; img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v + 3; img.data[i * 4 + 3] = 255; } x.putImageData(img, 0, 0); TEX.roof = texFrom(c); }

/** Window-lit emissive layer shared by facade generators. cells: array of [x,y,w,h]. */
function drawLitWindows(x, cells, r, litChance) {
  for (const [cx, cy, cw, ch] of cells) {
    if (r() > litChance) continue;
    const warm = r() < 0.72, k = 0.55 + r() * 0.45;
    const g = x.createLinearGradient(cx, cy, cx, cy + ch);
    const c1 = warm ? `rgba(${255 * k | 0},${214 * k | 0},${150 * k | 0},1)` : `rgba(${190 * k | 0},${215 * k | 0},${255 * k | 0},1)`;
    g.addColorStop(0, c1); g.addColorStop(1, warm ? `rgba(${200 * k | 0},${150 * k | 0},${90 * k | 0},1)` : `rgba(${120 * k | 0},${150 * k | 0},${200 * k | 0},1)`);
    x.fillStyle = g; x.fillRect(cx, cy, cw, ch);
    if (r() < 0.5) { x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(cx + cw * r() * 0.6, cy + ch * 0.55, cw * 0.3, ch * 0.45); } // silhouettes / furniture
    if (r() < 0.25) { x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(cx, cy, cw * (0.3 + r() * 0.5), ch); } // blinds
  }
}
function genFacades() {
  const S = 1024, r = mulberry32(81);
  // ---- glass curtain wall: 8 columns x 8 floors (24m x 28.8m)
  { const c = cnv(S, S), x = c.getContext('2d'), e = cnv(S, S), ex = e.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, S, S);
    const cells = [];
    for (let fy = 0; fy < 8; fy++) for (let fx = 0; fx < 8; fx++) {
      const px = fx * 128, py = fy * 128, v = r();
      const g = x.createLinearGradient(px, py, px + 128, py + 128); g.addColorStop(0, `rgb(${120 + v * 40 | 0},${150 + v * 40 | 0},${175 + v * 40 | 0})`); g.addColorStop(1, `rgb(${70 + v * 30 | 0},${95 + v * 30 | 0},${120 + v * 30 | 0})`);
      x.fillStyle = g; x.fillRect(px, py, 128, 128);
      x.fillStyle = 'rgb(58,64,74)'; x.fillRect(px, py + 108, 128, 20); // spandrel
      x.fillStyle = 'rgb(190,195,200)'; x.fillRect(px, py, 5, 128); x.fillRect(px, py + 106, 128, 3);
      cells.push([px + 5, py + 2, 123, 104]);
    }
    drawLitWindows(ex, cells, r, 0.42);
    TEX.glass = texFrom(c); TEX.glassE = texFrom(e); }
  // ---- concrete office with ribbon windows (24m x 28.8m)
  { const c = cnv(S, S), x = c.getContext('2d'), e = cnv(S, S), ex = e.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, S, S);
    const n = makeNoise(256, 256, 16, 3, 83); const ti = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 196 + n[i] * 40; ti.data[i * 4] = v; ti.data[i * 4 + 1] = v - 6; ti.data[i * 4 + 2] = v - 16; ti.data[i * 4 + 3] = 255; }
    const tc = cnv(256, 256); tc.getContext('2d').putImageData(ti, 0, 0); x.fillStyle = x.createPattern(tc, 'repeat'); x.fillRect(0, 0, S, S);
    const cells = [];
    for (let fy = 0; fy < 8; fy++) { const py = fy * 128 + 30; x.fillStyle = 'rgb(40,52,64)'; x.fillRect(0, py, S, 70); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, py, S, 6);
      for (let fx = 0; fx < 16; fx++) { x.fillStyle = 'rgb(150,150,150)'; x.fillRect(fx * 64, py, 4, 70); cells.push([fx * 64 + 4, py, 60, 70]); }
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, py + 70, S, 6); }
    drawLitWindows(ex, cells, r, 0.38);
    TEX.office = texFrom(c); TEX.officeE = texFrom(e); }
  // ---- Ybor brick facade: 4 bays x 3 floors (16m x 12m), arched windows
  { const W = 1024, H = 768, c = cnv(W, H), x = c.getContext('2d'), e = cnv(W, H), ex = e.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
    drawBricks(x, W, H, 32, 12, '#a89c8a', mulberry32(85), [160, 72, 52]);
    const cells = [];
    for (let fl = 0; fl < 3; fl++) for (let b = 0; b < 4; b++) {
      const cx = b * 256 + 128, top = H - (fl + 1) * 256 + 40, ww = fl === 0 ? 170 : 96, hh = fl === 0 ? 190 : 160, lx = cx - ww / 2;
      x.fillStyle = '#e9e2d0'; x.beginPath(); x.moveTo(lx - 10, top + hh + 8); x.lineTo(lx - 10, top + ww / 2); x.arc(cx, top + ww / 2, ww / 2 + 10, Math.PI, 0); x.lineTo(lx + ww + 10, top + hh + 8); x.fill();
      x.fillStyle = fl === 0 ? '#1b2026' : '#232b33'; x.beginPath(); x.moveTo(lx, top + hh); x.lineTo(lx, top + ww / 2); x.arc(cx, top + ww / 2, ww / 2, Math.PI, 0); x.lineTo(lx + ww, top + hh); x.fill();
      x.strokeStyle = '#e9e2d0'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx, top + hh); x.moveTo(lx, top + hh * 0.55); x.lineTo(lx + ww, top + hh * 0.55); x.stroke();
      if (fl === 0) { x.fillStyle = '#7a1f24'; x.fillRect(lx - 14, top - 14, ww + 28, 18); }
      cells.push([lx, top + 4, ww, hh - 4]);
    }
    x.fillStyle = '#d9cfbb'; for (let fl = 1; fl < 3; fl++) x.fillRect(0, H - fl * 256 - 6, W, 12); x.fillRect(0, 0, W, 16);
    drawLitWindows(ex, cells, r, 0.6);
    TEX.ybor = texFrom(c); TEX.yborE = texFrom(e); }
  // ---- Stucco hotel / condo with balconies: 6 units x 6 floors (18m x 18m) — tinted by vertex color
  { const c = cnv(S, S), x = c.getContext('2d'), e = cnv(S, S), ex = e.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, S, S);
    const n = makeNoise(S, S, 16, 3, 87); const img = x.createImageData(S, S); for (let i = 0; i < S * S; i++) { const v = 228 + n[i] * 24; img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v - 4; img.data[i * 4 + 3] = 255; } x.putImageData(img, 0, 0);
    const cells = [];
    for (let fy = 0; fy < 6; fy++) for (let fx = 0; fx < 6; fx++) {
      const px = fx * 170.6, py = fy * 170.6;
      x.fillStyle = '#2b3d4c'; x.fillRect(px + 30, py + 30, 110, 112); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(px + 30, py + 30, 110, 10);
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px, py + 142, 170, 10);
      x.strokeStyle = '#f4f4f4'; x.lineWidth = 4; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(px + 22, py + 105 + k * 12); x.lineTo(px + 148, py + 105 + k * 12); x.stroke(); }
      x.fillStyle = '#f4f4f4'; x.fillRect(px + 18, py + 140, 134, 6);
      cells.push([px + 30, py + 30, 110, 75]);
    }
    drawLitWindows(ex, cells, r, 0.5);
    TEX.stucco = texFrom(c); TEX.stuccoE = texFrom(e); }
}
function genMisc() {
  // radial glow (lamp pools, light flares)
  { const c = cnv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); TEX.glow = texFrom(c, { clamp: true }); }
  // helipad
  { const c = cnv(512, 512), x = c.getContext('2d'); x.fillStyle = '#3a3d42'; x.fillRect(0, 0, 512, 512); x.strokeStyle = '#ffd23f'; x.lineWidth = 18; x.beginPath(); x.arc(256, 256, 200, 0, TAU); x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 300px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', 256, 270); TEX.helipad = texFrom(c, { clamp: true }); }
  // palm trunk bark
  { const c = cnv(128, 256), x = c.getContext('2d'); x.fillStyle = '#7a6248'; x.fillRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 10) { x.fillStyle = `rgba(${60 + Math.random() * 30 | 0},${45 + Math.random() * 20 | 0},30,0.9)`; x.fillRect(0, y, 128, 4); x.fillStyle = 'rgba(200,180,150,0.25)'; x.fillRect(0, y + 5, 128, 2); } TEX.bark = texFrom(c); }
  // palm frond: alpha-cut leaflets along a central rachis (u across, v along the frond)
  { const W = 256, H = 512, c = cnv(W, H), x = c.getContext('2d'), r = mulberry32(97); x.clearRect(0, 0, W, H); x.lineCap = 'round';
    for (let y = 6; y < H - 4; y += 4.2) { const t = y / H, len = W * 0.5 * Math.pow(Math.sin(Math.min(t * 1.08 + 0.06, 1) * Math.PI), 0.55) * (0.82 + r() * 0.2);
      for (const sgn of [-1, 1]) { if (r() < 0.07) continue; const g = 0.75 + r() * 0.25, tipY = y + 22 + r() * 10;
        const grad = x.createLinearGradient(W / 2, y, W / 2 + sgn * len, tipY); grad.addColorStop(0, `rgb(${70 * g | 0},${112 * g | 0},${42 * g | 0})`); grad.addColorStop(0.7, `rgb(${92 * g | 0},${140 * g | 0},${52 * g | 0})`); grad.addColorStop(1, `rgb(${150 * g | 0},${150 * g | 0},${70 * g | 0})`);
        x.strokeStyle = grad; x.lineWidth = 3.2 + r() * 1.4; x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + sgn * len * 0.55, y + 4, W / 2 + sgn * len, tipY); x.stroke(); } }
    x.strokeStyle = '#6b5a2e'; x.lineWidth = 5; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke();
    TEX.frond = texFrom(c, { clamp: true }); TEX.frond.flipY = false; }
  // LED dance floor
  { const c = cnv(256, 256), x = c.getContext('2d'), cols = ['#ff2d95', '#7a3cff', '#19d3c5', '#ffd166', '#ff7a2f', '#2d7bff']; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = cols[(i * 3 + j * 5) % cols.length]; x.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); } TEX.dance = texFrom(c); }
  // water normals: sum of tileable sines + noise
  { const S = 512, h = new Float32Array(S * S), n = makeNoise(S, S, 16, 3, 91), r = mulberry32(93); const waves = [];
    for (let k = 0; k < 14; k++) waves.push([ri(-7, 7) || 1, ri(-7, 7), r() * TAU, 0.3 + r() * 0.7]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const w of waves) v += Math.sin(TAU * (w[0] * x + w[1] * y) / S + w[2]) * w[3]; h[y * S + x] = v * 0.08 + n[y * S + x] * 0.9; }
    TEX.waterN = normalFromHeight(h, S, S, 6); }
  // police door decal
  { const c = cnv(512, 256), x = c.getContext('2d'); x.fillStyle = '#f4f5f7'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#0d2b6b'; x.fillRect(0, 170, 512, 26); x.fillStyle = '#c8102e'; x.fillRect(0, 198, 512, 8);
    x.fillStyle = '#0d2b6b'; x.font = 'bold 64px Arial Black, Arial'; x.textAlign = 'center'; x.fillText('TAMPA', 256, 80); x.font = 'bold 46px Arial'; x.fillText('POLICE', 256, 140); x.fillStyle = '#d4a017'; x.beginPath(); x.arc(60, 90, 34, 0, TAU); x.fill(); x.fillStyle = '#0d2b6b'; x.font = 'bold 28px Arial'; x.fillText('★', 60, 100); TEX.police = texFrom(c); }
  // taxi roof sign
  { const c = cnv(256, 64), x = c.getContext('2d'); x.fillStyle = '#ffcc00'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#111'; x.font = 'bold 44px Arial Black, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAXI', 128, 34); TEX.taxi = texFrom(c, { clamp: true }); }
  // shore mask (world-space, blurred land map) for water foam/shallows
  { const W = 1024, H = 512, c = cnv(W, H), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const sx = W / SHORE_RECT.w, sz = H / SHORE_RECT.h; x.fillStyle = '#fff';
    const rect = (x0, x1, z0, z1) => x.fillRect((x0 - SHORE_RECT.x) * sx, (z0 - SHORE_RECT.z) * sz, (x1 - x0) * sx, (z1 - z0) * sz);
    for (const L of LANDS) rect(L.x0, L.x1, L.z0, L.z1);
    rect(BEACH.x0 + 25, BEACH.x1, BEACH.z0, BEACH.z1);
    rect(PIER.x0, PIER.x1, PIER.z - 2, PIER.z + 2);
    const img = x.getImageData(0, 0, W, H); const a = new Float32Array(W * H); for (let i = 0; i < W * H; i++) a[i] = img.data[i * 4] / 255;
    boxBlur(a, W, H, 6); boxBlur(a, W, H, 6); boxBlur(a, W, H, 4);
    for (let i = 0; i < W * H; i++) { const v = Math.min(255, a[i] * 255); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; }
    x.putImageData(img, 0, 0); TEX.shore = texFrom(c, { srgb: false, clamp: true }); }
}
function boxBlur(a, W, H, r) {
  const t = new Float32Array(W * H), d = 2 * r + 1;
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * W + clamp(x, 0, W - 1)]; for (let x = 0; x < W; x++) { t[y * W + x] = s / d; s += a[y * W + Math.min(x + r + 1, W - 1)] - a[y * W + Math.max(x - r, 0)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[clamp(y, 0, H - 1) * W + x]; for (let y = 0; y < H; y++) { a[y * W + x] = s / d; s += t[Math.min(y + r + 1, H - 1) * W + x] - t[Math.max(y - r, 0) * W + x]; } }
}
/** Neon sign canvas: glowing tube lettering on black. */
function neonCanvas(text, color, o = {}) {
  const w = o.w || 1024, h = o.h || 256, c = cnv(w, h), x = c.getContext('2d');
  x.fillStyle = o.bg || '#050307'; x.fillRect(0, 0, w, h);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  let fs = o.size || Math.floor(h * 0.62); const font = s => `${o.italic ? 'italic ' : ''}${o.weight || '900'} ${s}px ${o.font || '"Arial Black", Impact, "Helvetica Neue", sans-serif'}`;
  x.font = font(fs); while (x.measureText(text).width > w * 0.9 && fs > 10) { fs -= 4; x.font = font(fs); }
  const ty = o.sub ? h * 0.42 : h * 0.5;
  if (o.border !== false) { x.strokeStyle = color; x.lineWidth = 6; x.shadowColor = color; x.shadowBlur = 25; const m = 14; x.beginPath(); x.roundRect ? x.roundRect(m, m, w - 2 * m, h - 2 * m, 26) : x.rect(m, m, w - 2 * m, h - 2 * m); x.stroke(); }
  for (const b of [45, 22, 9]) { x.shadowBlur = b; x.shadowColor = color; x.fillStyle = color; x.fillText(text, w / 2, ty); }
  x.shadowBlur = 4; x.shadowColor = '#fff'; x.fillStyle = 'rgba(255,255,255,0.9)'; x.font = font(fs * 0.97); x.fillText(text, w / 2, ty);
  if (o.sub) { const sc = o.subColor || '#fff'; x.font = `700 ${Math.floor(h * 0.17)}px "Segoe UI", Arial, sans-serif`; for (const b of [20, 6]) { x.shadowBlur = b; x.shadowColor = sc; x.fillStyle = sc; x.fillText(o.sub, w / 2, h * 0.8); } }
  return c;
}
function neonTex(text, color, o) { return texFrom(neonCanvas(text, color, o), { clamp: true }); }
/** Billboard / ad canvas. */
function adTex(lines, g1, g2, o = {}) {
  const w = 1024, h = 512, c = cnv(w, h), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, g1); g.addColorStop(1, g2); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 40 + Math.random() * 160, 0, TAU); x.fill(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 12;
  lines.forEach((L, i) => { x.font = L[1]; x.fillStyle = L[2] || '#fff'; x.fillText(L[0], w / 2, L[3] ?? (h * (i + 1) / (lines.length + 1))); });
  if (o.frame !== false) { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); }
  return texFrom(c, { clamp: true });
}

/* ------------------------------------------------------------------ 2. RENDERER / POST */
let renderer, scene, camera, composer, gfxPass, bloomPass, bokehPass, gradePass, smaaPass;
const QUALITY = { level: 'high', pr: 1, shadow: 2048, bloom: true, ao: true, rays: true, mb: true, smaa: true, skySize: 384, skySteps: 30, rainN: 12000, shadowSpan: 80 };
const CinemaShader = () => ({
  uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, tDepth: { value: null }, uSunUV: { value: new THREE.Vector2(0.5, 0.5) }, uFlare: { value: 0 }, uAspect: { value: 1.7 }, uFlareCol: { value: new THREE.Color(1, 0.9, 0.8) }, uExposure: { value: 1 }, uTime: { value: 0 }, uVig: { value: 0.32 }, uGrain: { value: 0.022 }, uCA: { value: 0.012 }, uSat: { value: 1.08 }, uContrast: { value: 0.14 },
    uDirt: { value: 0.35 }, uMode: { value: 0 }, uFlash: { value: 0 }, uWB: { value: new THREE.Color(1, 1, 1) }, uShadowTint: { value: new THREE.Color(0.97, 0.99, 1.03) }, uHighTint: { value: new THREE.Color(1.03, 1, 0.97) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: CINEMA_FRAG
});
function pickQuality() {
  let q = CFG.quality;
  if (q === 'auto') q = IS_TOUCH ? 'medium' : 'high';
  QUALITY.level = q;
  const dpr = window.devicePixelRatio || 1;
  if (q === 'ultra') Object.assign(QUALITY, { pr: Math.min(dpr, 1.6), shadow: 4096, bloom: true, ao: true, rays: true, mb: true, smaa: true, skySize: 512, skySteps: 40, rainN: 16000, shadowSpan: 110 });
  else if (q === 'high') Object.assign(QUALITY, { pr: Math.min(dpr, 1.25), shadow: 2048, bloom: true, ao: true, rays: true, mb: true, smaa: true, skySize: 384, skySteps: 30, rainN: 12000, shadowSpan: 80 });
  else if (q === 'medium') Object.assign(QUALITY, { pr: Math.min(dpr, 1.0), shadow: 2048, bloom: true, ao: false, rays: true, mb: false, smaa: true, skySize: 256, skySteps: 20, rainN: 7000, shadowSpan: 70 });
  else Object.assign(QUALITY, { pr: Math.min(dpr, 0.75), shadow: 1024, bloom: false, ao: false, rays: false, mb: false, smaa: false, skySize: 192, skySteps: 12, rainN: 3500, shadowSpan: 65 });
}
function initRenderer() {
  pickQuality();
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(QUALITY.pr); renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;            // tone mapping happens in the cinematic pass
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  $('gameRoot').appendChild(renderer.domElement);
  renderer.domElement.tabIndex = 0;
  MAX_ANISO = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xa8c0d8, 0.0011);
  camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.25, 2600);
  scene.add(camera);
  initGfxTextures();
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 });
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(QUALITY.pr); composer.setSize(innerWidth, innerHeight);
  gfxPass = new GfxScenePass(); composer.addPass(gfxPass);
  bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.5, 0.92); bloomPass.enabled = QUALITY.bloom; composer.addPass(bloomPass);
  gradePass = new ShaderPass(CinemaShader()); composer.addPass(gradePass);
  smaaPass = new SMAAPass(innerWidth * QUALITY.pr, innerHeight * QUALITY.pr); smaaPass.enabled = QUALITY.smaa; composer.addPass(smaaPass);
  bokehPass = { enabled: false, uniforms: { focus: { value: 12 }, aperture: { value: 0.00025 }, maxblur: { value: 0.012 } } };
  addEventListener('resize', onResize);
}
function onResize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
}
function applyQuality() {
  pickQuality();
  renderer.setPixelRatio(QUALITY.pr); composer.setPixelRatio(QUALITY.pr);
  composer.setSize(innerWidth, innerHeight);
  bloomPass.enabled = QUALITY.bloom; smaaPass.enabled = QUALITY.smaa;
  if (LIGHTS.sun) { LIGHTS.sun.shadow.mapSize.set(QUALITY.shadow, QUALITY.shadow); const S = QUALITY.shadowSpan, c = LIGHTS.sun.shadow.camera; c.left = -S; c.right = S; c.top = S; c.bottom = -S; c.updateProjectionMatrix(); if (LIGHTS.sun.shadow.map) { LIGHTS.sun.shadow.map.dispose(); LIGHTS.sun.shadow.map = null; } }
}

/* ------------------------------------------------------------------ 3. SKY, DAY/NIGHT, LIGHTS */
const SKY = { mesh: null };
const LIGHTS = { sun: null, hemi: null, sunDir: new THREE.Vector3(0, 1, 0), moonDir: new THREE.Vector3(), dayF: 1, nightF: 0, sunsetF: 0, lampsOn: 0, windowGlow: 0 };
const _zen = new THREE.Color(), _hor = new THREE.Color(), _tmpC = new THREE.Color(), _tmpC2 = new THREE.Color();
function initSky() {
  initSkyX(); SKY.mesh = SKYX.dome;
  LIGHTS.sun = new THREE.DirectionalLight(0xffffff, 3);
  LIGHTS.sun.castShadow = true; const sh = LIGHTS.sun.shadow;
  sh.mapSize.set(QUALITY.shadow, QUALITY.shadow); sh.camera.near = 1; sh.camera.far = 700; sh.bias = -0.00035; sh.normalBias = 0.035; sh.radius = 2.5;
  const S = QUALITY.shadowSpan; sh.camera.left = -S; sh.camera.right = S; sh.camera.top = S; sh.camera.bottom = -S; sh.camera.updateProjectionMatrix();
  scene.add(LIGHTS.sun); scene.add(LIGHTS.sun.target);
  LIGHTS.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x5a4a3a, 0.3); scene.add(LIGHTS.hemi);
  initRain();
}
/** Advance and apply the 24-hour cycle: physically based sky, sun/moon light, fog, exposure, emissive city lights. */
function updateDayNight(dt) {
  const t = G.time;
  const ang = (t - 6) / 12 * Math.PI;
  LIGHTS.sunDir.set(Math.cos(ang) * 0.95, Math.sin(ang), 0.3).normalize();
  LIGHTS.moonDir.set(-Math.cos(ang) * 0.9, -Math.sin(ang) * 0.95 + 0.12, -0.35).normalize();
  const e = LIGHTS.sunDir.y, W = WEATHER;
  LIGHTS.dayF = smooth(-0.06, 0.25, e);
  LIGHTS.nightF = 1 - smooth(-0.16, 0.03, e);
  LIGHTS.sunsetF = smooth(-0.2, 0.02, e) * (1 - smooth(0.05, 0.42, e)) * (1 - smooth(0.75, 1, W.cover) * 0.8);
  const gloom = smooth(0.8, 1.0, W.cover) * LIGHTS.dayF;           // storms switch the street lights on early
  LIGHTS.lampsOn = Math.max(1 - smooth(-0.02, 0.1, e), gloom * smooth(0.9, 1, W.cover) * 0.85);
  LIGHTS.windowGlow = 0.04 + 1.5 * (1 - smooth(-0.08, 0.16, e)) + gloom * 0.35;
  updateSkyModel(dt);
  // sun / moon directional light, attenuated by atmosphere and passing clouds
  const sun = LIGHTS.sun, P = G.focus, T = SKYX.T, cv = SKYX.cloudVis;
  if (e > -0.05) { const mx = Math.max(T[0], T[1], T[2], 1e-4), pk = CFG.florida !== false ? LIGHTS.sunsetF : 0; sun.color.setRGB(T[0] / mx, T[1] / mx * (1 - pk * 0.07), T[2] / mx * (1 - pk * 0.02)); sun.intensity = 3.4 * mx * smooth(-0.05, 0.1, e) * cv; _v1.copy(LIGHTS.sunDir); }
  else { sun.color.set(0x9db4ff); sun.intensity = 0.3 * LIGHTS.nightF * (1 - W.cover * 0.7); _v1.copy(LIGHTS.moonDir); }
  sun.intensity += W.flash * 2.5;
  const span = QUALITY.shadowSpan, texel = span * 2 / QUALITY.shadow; const cx = Math.round(P.x / texel) * texel, cz = Math.round(P.z / texel) * texel;
  sun.target.position.set(cx, 0, cz); sun.position.set(cx + _v1.x * 300, Math.max(20, _v1.y * 300), cz + _v1.z * 300);
  sun.target.updateMatrixWorld();
  // sky light comes mostly from the environment map now; hemisphere is a gentle fill (and the night base)
  const Z = SKYX.zen, H = SKYX.hz;
  _zen.setRGB(Z[0], Z[1], Z[2]); _hor.setRGB(H[0], H[1], H[2]);
  const hemi = LIGHTS.hemi;
  hemi.color.setRGB(Z[0] * 2 + 0.05 * LIGHTS.nightF, Z[1] * 2 + 0.07 * LIGHTS.nightF, Z[2] * 2 + 0.14 * LIGHTS.nightF);
  hemi.groundColor.set(0x6a5640).multiplyScalar(0.25 * LIGHTS.dayF + 0.05).lerp(_tmpC2.set(0x1a1612), LIGHTS.nightF * 0.5);
  hemi.intensity = (0.18 + 0.25 * LIGHTS.nightF + 0.15 * W.cover * LIGHTS.dayF + W.flash * 3) * (G.interior ? 0.6 : 1);
  // aerial perspective: fog color = horizon sky (greyer under clouds), sun-side glow, height falloff
  const nf = LIGHTS.nightF, grey = smooth(0.4, 1.0, W.cover) * 0.85, A = SKYX.u.uSkyAmb.value;
  scene.fog.color.setRGB(H[0] + 0.012 * nf, H[1] + 0.018 * nf, H[2] + 0.032 * nf).lerp(_tmpC.setRGB(A.r * 1.4, A.g * 1.4, A.b * 1.4), grey);
  // Florida grade: humid coastal haze — warm peach by day and at golden hour, lavender-blue at dusk and night
  const FL = CFG.florida !== false, hum = FL ? (1 - grey) * (1 - smooth(0.05, 0.6, W.rain)) : 0;
  if (FL) { const fc = scene.fog.color, L = Math.max(1e-4, fc.r * 0.2126 + fc.g * 0.7152 + fc.b * 0.0722), day = LIGHTS.dayF, gold = LIGHTS.sunsetF, dusk = nf * (1 - smooth(-0.3, -0.12, e)) + smooth(-0.16, -0.02, e) * (1 - smooth(-0.02, 0.06, e));
    fc.lerp(_tmpC.setRGB(L * 1.24, L * 0.98, L * 0.80), hum * (0.28 * day + 0.32 * gold)).lerp(_tmpC.setRGB(L * 0.92, L * 0.9, L * 1.28), hum * 0.45 * Math.min(1, dusk)); }
  scene.fog.density = 0.00085 * W.fog * (1 + LIGHTS.sunsetF * 0.25) * (1 + hum * 0.35 * LIGHTS.dayF) * (G.interior ? 0.3 : 1);
  GFX.u.uFogSunDir.value.copy(LIGHTS.sunDir);
  const hs = SKYX.hzs, sk = 0.55 * (1 - grey) * smooth(-0.1, 0.05, e); GFX.u.uFogSunCol.value.setRGB(Math.max(0, hs[0] - H[0]) * sk, Math.max(0, hs[1] - H[1]) * sk, Math.max(0, hs[2] - H[2]) * sk);
  GFX.u.uFogParams.value.set(0.0042, -2, 0, 0.985);
  // exposure (camera auto-exposure approximation)
  const target = lerp(lerp(1.62, 1.28, smooth(-0.12, 0.02, e)), 1.0, smooth(0.05, 0.3, e)) * (1 + W.cover * 0.22 * LIGHTS.dayF) * (G.interior ? 1.25 : 1);
  POST.exposure = damp(POST.exposure || target, target, 2.5, dt || 0.016);
  // bloom: only emissives/sun glints by day, richer neon glow at night
  bloomPass.threshold = lerp(0.82, 1.75, LIGHTS.dayF) * (G.interior ? 0.85 : 1); bloomPass.strength = lerp(0.62, 0.32, LIGHTS.dayF) + (DJ.active ? DJ.pulse * 0.35 : 0);
  SKY.mesh.position.copy(camera.position);
}

/* ------------------------------------------------------------------ 4. WATER */
const WATER_Y = -1.0;
let WATER = null;
function initWater() {
  const uniforms = Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), {
    uTime: { value: 0 }, uNormal: { value: TEX.waterN }, uShore: { value: TEX.shore }, uShoreRect: { value: new THREE.Vector4(SHORE_RECT.x, SHORE_RECT.z, SHORE_RECT.w, SHORE_RECT.h) },
    uSkyCube: { value: SKYX.cubeRT.texture }, uSunDir: { value: new THREE.Vector3() }, uSunColor: { value: new THREE.Color() }, uDeep: { value: C('#062a38') }, uShallow: { value: C('#13867f') },
    uAmbient: { value: 1 }, uNight: { value: 0 }, uRain: { value: 0 }, uCity: { value: C('#ffb36b') }, uSkyTint: { value: new THREE.Color(1, 1, 1) }
  });
  const mat = new THREE.ShaderMaterial({ uniforms, fog: true, vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG });
  const geo = new THREE.PlaneGeometry(7600, 7600, 1, 1); geo.rotateX(-Math.PI / 2);
  WATER = new THREE.Mesh(geo, mat); WATER.position.set(-150, WATER_Y, 0); WATER.receiveShadow = false;
  scene.add(WATER);
}
function updateWater() {
  const u = WATER.material.uniforms, e = LIGHTS.sunDir.y, T = SKYX.T;
  u.uTime.value = G.elapsed; u.uSunDir.value.copy(LIGHTS.sunDir);
  const k = 3.2 * smooth(-0.05, 0.12, e) * SKYX.cloudVis; u.uSunColor.value.setRGB(T[0] * k, T[1] * k, T[2] * k);
  u.uAmbient.value = 0.1 + 0.9 * LIGHTS.dayF * (1 - WEATHER.cover * 0.35); u.uNight.value = LIGHTS.nightF; u.uRain.value = G.interior ? 0 : WEATHER.rain;
  u.uSkyTint.value.setScalar(1 - WEATHER.cover * 0.15);
}
/** Small analytic swell used for boats / floating things (matches water feel, not exact). */
function waveHeight(x, z, t) { return WATER_Y + Math.sin(x * 0.11 + t * 1.3) * 0.12 + Math.sin(z * 0.15 - t * 1.1) * 0.1 + Math.sin((x + z) * 0.05 + t * 0.7) * 0.15; }

/* ------------------------------------------------------------------ 5. WORLD LAYOUT */
// x = east, z = south, y = up. Tampa mainland east, Old Tampa Bay in the middle, Gulf beaches west.
const LANDS = [
  { id: 'west', x0: -820, x1: -560, z0: -420, z1: 420 },      // Clearwater / St. Pete Beach
  { id: 'westshore', x0: 40, x1: 140, z0: -420, z1: 420 },    // Westshore (Tampa west bank)
  { id: 'tampa', x0: 170, x1: 916, z0: -420, z1: 400 },       // Downtown, Riverwalk, Ybor City, Channel District
  { id: 'brandon', x0: 1100, x1: 1520, z0: -300, z1: 300 },   // Brandon suburbs (east across McKay Bay)
  { id: 'reservation', x0: 916, x1: 1100, z0: -430, z1: -232 }, // north of McKay Bay: Seminole Tribe's Tampa reservation (Hard Rock)
  { id: 'stadium', x0: 40, x1: 420, z0: -700, z1: -420 },     // West Tampa north of Columbus Dr: Raymond James Stadium (p3z_stadium.js)
];
const BEACH = { x0: -945, x1: -820, z0: -420, z1: 420 };
const BRIDGE = { x0: -560, x1: 40, hw: 9.5 };                 // Howard Frankland / Courtney Campbell causeway (z = 0)
const RIVER_BRIDGES = [-300, -200, 0, 200];   // Columbus Dr, 7th Ave, Kennedy, Platt
const CAUSEWAY = { x0: 916, x1: 1100, hw: 9.5, y: 0.06 };          // Selmon Expressway over McKay Bay → Brandon                         // Hillsborough River crossings (x 140..170)
const PIER = { x0: -1060, x1: -866, z: -100, hw: 6, h: 1.3 };
const DOCKS = [{ x0: 228, x1: 372, z0: 400, z1: 405 }, { x0: 245, x1: 250, z0: 405, z1: 442 }, { x0: 285, x1: 290, z0: 405, z1: 442 }, { x0: 325, x1: 330, z0: 405, z1: 442 }, { x0: 365, x1: 370, z0: 405, z1: 442 }];
const POOL = { x0: -796, x1: -777, z0: 52, z1: 98, y: -1.25 };
const SHORE_RECT = { x: -1250, z: -760, w: 2950, h: 1410 };
const WORLD_BOUNDS = { x0: -1080, x1: 1540, z0: -720, z1: 450 };
const GRASS = [];   // grass patch rects (filled by world builder) for footstep sounds
const ROAD_HW = 7;
const ROADS = [
  { ew: true, z: 0, a: -740, b: 900, name: 'Kennedy Blvd · Courtney Campbell Cswy' }, { ew: true, z: 0, a: 900, b: 1100, name: 'Selmon Expressway · I-4 (McKay Bay)', cont: true }, { ew: true, z: 0, a: 1100, b: 1500, name: 'Brandon Blvd (SR 60)', cont: true },
  { ew: true, z: -250, a: 1200, b: 1500, name: 'Lumsden Road' }, { ew: true, z: -150, a: 1200, b: 1500, name: 'Oakfield Drive' }, { ew: true, z: 150, a: 1200, b: 1500, name: 'Bloomingdale Avenue' }, { ew: true, z: 250, a: 1200, b: 1500, name: 'Bryan Road' },
  { ew: false, x: 1200, a: -250, b: 250, name: 'Parsons Avenue' }, { ew: false, x: 1350, a: -250, b: 250, name: 'Kings Avenue' }, { ew: false, x: 1500, a: -250, b: 250, name: 'Lithia Pinecrest Road' },
  { ew: true, z: -200, a: 90, b: 400, name: '7th Avenue' }, { ew: true, z: -200, a: 400, b: 900, name: 'E 7th Ave · La Séptima', cont: true, brick: true },
  { ew: true, z: -270, a: 400, b: 900, name: 'E 8th Ave · TECO Line', brick: true }, { ew: true, z: -340, a: 400, b: 900, name: 'E 9th Avenue' },
  { ew: true, z: -340, a: 900, b: 1060, name: 'I-4 East · Orient Rd exit', cont: true }, { ew: false, x: 1060, a: -340, b: -250, name: 'N Orient Road' }, { ew: true, z: -250, a: 1060, b: 1200, name: 'Lumsden Road', cont: true },
  { ew: true, z: -300, a: 200, b: 400, name: 'Palm Avenue' }, { ew: true, z: -100, a: 200, b: 400, name: 'Cass Street' }, { ew: true, z: -100, a: 400, b: 900, name: 'E 6th Avenue', cont: true },
  { ew: true, z: 100, a: 200, b: 900, name: 'Whiting Street' }, { ew: true, z: 200, a: 90, b: 900, name: 'Platt Street' }, { ew: true, z: 300, a: 200, b: 900, name: 'Channelside Drive' },
  { ew: true, z: -300, a: -740, b: -650, name: 'Mandalay Avenue' }, { ew: true, z: -150, a: -740, b: -650, name: 'Causeway Blvd' },
  { ew: true, z: 150, a: -740, b: -650, name: 'Corey Avenue' }, { ew: true, z: 300, a: -740, b: -650, name: '75th Avenue' },
  { ew: false, x: 200, a: -300, b: 300, name: 'Ashley Drive' }, { ew: false, x: 300, a: -300, b: 300, name: 'Franklin Street' },
  { ew: false, x: 400, a: -340, b: -100, name: 'Nuccio Pkwy · N 14th St' }, { ew: false, x: 400, a: -100, b: 300, name: 'Florida Avenue', cont: true },
  { ew: false, x: 500, a: -340, b: 300, name: 'N 15th Street' }, { ew: false, x: 600, a: -340, b: 300, name: 'N 16th Street' },
  { ew: false, x: 700, a: -340, b: 300, name: 'N 17th Street' }, { ew: false, x: 800, a: -340, b: 300, name: 'N 18th Street' }, { ew: false, x: 900, a: -340, b: 300, name: 'N 19th Street' },
  { ew: false, x: 90, a: -200, b: 200, name: 'Westshore Blvd' },
  { ew: false, x: 90, a: -300, b: -200, name: 'N Dale Mabry Hwy' }, { ew: true, z: -300, a: 90, b: 200, name: 'W Columbus Dr' },
  { ew: false, x: -740, a: -300, b: 300, name: 'Gulf Boulevard' }, { ew: false, x: -650, a: -300, b: 300, name: 'Pasadena Avenue' },
  // stadium district (appended last so every older road keeps its node ids)
  { ew: false, x: 90, a: -686, b: -300, name: 'N Dale Mabry Hwy' }, { ew: true, z: -440, a: 90, b: 405, name: 'Dr. Martin Luther King Jr. Blvd' },
  { ew: true, z: -686, a: 90, b: 405, name: 'Tampa Bay Blvd' }, { ew: false, x: 405, a: -686, b: -440, name: 'N Himes Ave' },
];
const FLOORS = [];   // walkable upper levels / stairs (Ybor venues): {x0,x1,z0,z1,y,s} or ramps {.., ax, a, b, ya, yb}
const SURFS = [];    // special ground surfaces for footsteps: {x0,x1,z0,z1,s}
function floorY(f, x, z) { if (f.ax === undefined) return f.y; const p = f.ax === 'x' ? x : z, t = clamp((p - f.a) / (f.b - f.a), 0, 1); return f.ya + (f.yb - f.ya) * t; }
/** Is a point inside an interior volume (rect + optional y band)? */
function inInterior(c, x, y, z) { return inRect(x, z, c.rect) && (c.y0 === undefined || (y >= c.y0 && y < c.y1)); }
const inRect = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
function bridgeH(x) { const t = (x + 260) / 170; const bump = Math.abs(t) < 1 ? 0.5 * (1 + Math.cos(Math.PI * t)) : 0; return 0.18 + 7.5 * bump; }
function sandH(x) { return x > -888 ? 0.02 : 0.02 - (-888 - x) * 0.036; }
function pierH(x) { return x < -880 ? PIER.h : lerp(PIER.h, 0.02, (x + 880) / 14); }
function roadAt(x, z) {
  for (const r of ROADS) {
    if (r.ew) { if (Math.abs(z - r.z) <= ROAD_HW && x >= r.a - ROAD_HW && x <= r.b + ROAD_HW) return r; }
    else if (Math.abs(x - r.x) <= ROAD_HW && z >= r.a - ROAD_HW && z <= r.b + ROAD_HW) return r;
  }
  return null;
}
function surfaceAt(x, z) {
  if (x >= 170 && x <= 189) return 'wood';                          // Riverwalk
  if (z >= 386 && x >= 170 && x <= 240) return 'wood';
  for (const g of GRASS) if (inRect(x, z, g)) return 'grass';
  for (const g of SURFS) if (inRect(x, z, g)) return g.s;
  return roadAt(x, z) ? 'road' : 'concrete';
}
const GI = { y: 0, s: 'concrete', water: false, bridge: false };
/** Ground height + surface under a point. Water returns water:true. hint = current height of the walker (enables upper floors). */
function groundInfo(x, z, hint) {
  GI.water = false; GI.bridge = false;
  if (x >= BRIDGE.x0 - 1 && x <= BRIDGE.x1 + 1 && Math.abs(z) <= BRIDGE.hw) { GI.y = bridgeH(x); GI.s = 'road'; GI.bridge = true; return GI; }
  if (x > CAUSEWAY.x0 - 1 && x < CAUSEWAY.x1 + 1 && Math.abs(z) <= CAUSEWAY.hw) { GI.y = CAUSEWAY.y; GI.s = 'road'; GI.bridge = true; return GI; }
  if (x > 139 && x < 171) for (const zb of RIVER_BRIDGES) if (Math.abs(z - zb) <= BRIDGE.hw) { GI.y = 0.06; GI.s = 'road'; GI.bridge = true; return GI; }
  if (x >= PIER.x0 && x <= PIER.x1 && Math.abs(z - PIER.z) <= PIER.hw) { GI.y = pierH(x); GI.s = 'wood'; return GI; }
  for (const d of DOCKS) if (inRect(x, z, d)) { GI.y = 0.05; GI.s = 'wood'; return GI; }
  for (const L of LANDS) if (inRect(x, z, L)) {
    if (L.id === 'west' && inRect(x, z, POOL)) { GI.y = POOL.y; GI.s = 'pool'; return GI; }
    if (hint !== undefined && (x > 380 || z < -420)) { /* upper floors: Ybor/Brandon (x > 380) + the stadium district */ let by = 0, bs = null; const lim = hint + 0.62; for (const f of FLOORS) { if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue; const fy = floorY(f, x, z); if (fy <= lim && fy > by) { by = fy; bs = f.s; } } if (bs) { GI.y = by; GI.s = bs; return GI; } }
    GI.y = 0; GI.s = surfaceAt(x, z); return GI;
  }
  if (inRect(x, z, BEACH)) { const y = sandH(x); if (y > WATER_Y - 0.55) { GI.y = y; GI.s = x > -831 ? 'wood' : 'sand'; return GI; } }
  GI.y = -8; GI.s = 'water'; GI.water = true; return GI;
}
function groundY(x, z) { return groundInfo(x, z).y; }

/** District + flavor name for HUD banners. */
function districtAt(x, z) {
  if (x < -820) return z > -110 && z < -90 && x < -866 ? ['Clearwater Pier', 'Gulf of Mexico'] : [z < 0 ? 'Clearwater Beach' : 'St. Pete Beach', 'Gulf Coast'];
  if (x < -560) { if (x < -751 && z > 0 && z < 150) return ['The Hollander', 'Poolside Dayclub · St. Pete']; return [z < 0 ? 'Clearwater' : 'St. Petersburg', 'Pinellas County']; }
  if (x < 40) { if (Math.abs(z) < 12) return x < -260 ? ['Courtney Campbell Causeway', 'Old Tampa Bay'] : ['Howard Frankland Bridge', 'Old Tampa Bay']; return ['Old Tampa Bay', 'Open Water']; }
  if (z < -420 && x >= 40 && x <= 420) { const v = venueAt(x, z); return v ? [v.name, v.addr] : ['N Dale Mabry Hwy', 'West Tampa · stadium district']; }
  if (x < 140 && z < -199 && z > -301) { const v = venueAt(x, z); return v ? [v.name, v.addr] : ['N Dale Mabry Hwy', 'West Tampa · the strip-club mile']; }
  if (x < 140) return ['Westshore', 'Tampa'];
  if (x < 170) return ['Hillsborough River', 'Tampa'];
  if (x < 190) return ['Tampa Riverwalk', 'Downtown Tampa'];
  if (z > 386) return ['Bayfront Marina', 'Hillsborough Bay'];
  if (x > 915 && x < 1100 && z < -231) { const v = venueAt(x, z); return v ? [v.name, v.addr] : ['Seminole Hard Rock', 'Tampa Reservation · I-4 & Orient Rd']; }
  if (x > 915 && x < 1100) return ['McKay Bay', 'Selmon Expressway · I-4 to Brandon'];
  if (x >= 1100) { const v = venueAt(x, z) || (typeof lifePlaceAt === 'function' && lifePlaceAt(x, z)); return v ? [v.name, v.addr] : ['Brandon', 'Hillsborough County suburbs']; }
  if (x >= 380 && z <= -93) { const v = venueAt(x, z); if (v) return [v.name, v.addr]; return ['Ybor City', z < -333 ? 'Historic District · north of 9th Ave' : z < -263 ? 'E 8th Avenue · TECO Line Streetcar' : z < -207 || z > -193 ? 'La Séptima · E 7th Avenue' : 'E 7th Avenue · Cigar Capital of the World']; }
  if (x >= 500) return ['Channel District', 'Tampa'];
  return ['Downtown Tampa', 'Central Business District'];
}

/* ---- road graph for traffic AI + GPS routing */
const NODES = [];
const _nodeIdx = new Map();
function nodeId(x, z) { const k = x + ',' + z; if (!_nodeIdx.has(k)) { _nodeIdx.set(k, NODES.length); NODES.push({ id: NODES.length, x, z, adj: [] }); } return _nodeIdx.get(k); }
function buildRoadGraph() {
  for (const r of ROADS) {
    const pts = new Set([r.a, r.b]);
    for (const s of ROADS) {
      if (s.ew === r.ew) continue;
      if (r.ew) { if (s.x >= r.a && s.x <= r.b && r.z >= s.a && r.z <= s.b) pts.add(s.x); }
      else if (s.z >= r.a && s.z <= r.b && r.x >= s.a && r.x <= s.b) pts.add(s.z);
    }
    const arr = [...pts].sort((a, b) => a - b);
    for (let i = 0; i < arr.length - 1; i++) {
      const A = r.ew ? nodeId(arr[i], r.z) : nodeId(r.x, arr[i]), B = r.ew ? nodeId(arr[i + 1], r.z) : nodeId(r.x, arr[i + 1]);
      if (!NODES[A].adj.includes(B)) NODES[A].adj.push(B); if (!NODES[B].adj.includes(A)) NODES[B].adj.push(A);
    }
  }
}
function nearestNode(x, z) { let best = 0, bd = 1e18; for (const n of NODES) { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = n.id; } } return best; }
/** A* shortest path on the road graph. Returns array of node ids. */
function findPath(a, b) {
  if (a === b) return [a];
  const open = new Set([a]), came = new Map(), g = new Map([[a, 0]]), f = new Map([[a, Math.hypot(NODES[a].x - NODES[b].x, NODES[a].z - NODES[b].z)]]);
  let guard = 0;
  while (open.size && guard++ < 5000) {
    let cur = -1, bf = Infinity; for (const n of open) { const v = f.get(n); if (v < bf) { bf = v; cur = n; } }
    if (cur === b) { const path = [b]; let c = b; while (came.has(c)) { c = came.get(c); path.unshift(c); } return path; }
    open.delete(cur);
    for (const nb of NODES[cur].adj) {
      const tg = g.get(cur) + Math.hypot(NODES[cur].x - NODES[nb].x, NODES[cur].z - NODES[nb].z);
      if (tg < (g.get(nb) ?? Infinity)) { came.set(nb, cur); g.set(nb, tg); f.set(nb, tg + Math.hypot(NODES[nb].x - NODES[b].x, NODES[nb].z - NODES[b].z)); open.add(nb); }
    }
  }
  return [a, b];
}

/* ------------------------------------------------------------------ 6. COLLISION (spatial hash) */
// Masks: 1 = on-foot, 2 = road vehicles, 4 = boats
const M_FOOT = 1, M_CAR = 2, M_BOAT = 4;
const CELL = 16, COLMAP = new Map(), COLLIDERS = [];
let colQ = 0;
const ck = (ix, iz) => (ix + 512) * 4096 + (iz + 512);
function addCol(c) {
  c.id = COLLIDERS.length; c._q = 0; COLLIDERS.push(c);
  const minX = c.t === 0 ? c.minX : c.x - c.r, maxX = c.t === 0 ? c.maxX : c.x + c.r, minZ = c.t === 0 ? c.minZ : c.z - c.r, maxZ = c.t === 0 ? c.maxZ : c.z + c.r;
  for (let ix = Math.floor(minX / CELL); ix <= Math.floor(maxX / CELL); ix++) for (let iz = Math.floor(minZ / CELL); iz <= Math.floor(maxZ / CELL); iz++) {
    const k = ck(ix, iz); let a = COLMAP.get(k); if (!a) { a = []; COLMAP.set(k, a); } a.push(c);
  }
  return c;
}
function addBox(minX, maxX, minZ, maxZ, minY = -3, maxY = 400, mask = 7, tag = null) { return addCol({ t: 0, minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX), minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ), minY, maxY, mask, tag }); }
function addCircle(x, z, r, minY = -3, maxY = 400, mask = 3, tag = null) { return addCol({ t: 1, x, z, r, minY, maxY, mask, tag }); }
const CR = { x: 0, z: 0, hit: false, nx: 0, nz: 0, depth: 0, tag: null };
/** Push a vertical cylinder (circle in XZ, y-range) out of all static colliders. */
function collideCircle(x, z, r, y0, y1, mask) {
  CR.hit = false; CR.nx = 0; CR.nz = 0; CR.depth = 0; CR.tag = null;
  const q = ++colQ;
  for (let ix = Math.floor((x - r) / CELL); ix <= Math.floor((x + r) / CELL); ix++) for (let iz = Math.floor((z - r) / CELL); iz <= Math.floor((z + r) / CELL); iz++) {
    const arr = COLMAP.get(ck(ix, iz)); if (!arr) continue;
    for (const c of arr) {
      if (c._q === q) continue; c._q = q;
      if (!(c.mask & mask) || c.maxY < y0 || c.minY > y1) continue;
      if (c.t === 0) {
        const qx = clamp(x, c.minX, c.maxX), qz = clamp(z, c.minZ, c.maxZ); let dx = x - qx, dz = z - qz; const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2), p = r - d; dx /= d; dz /= d; x += dx * p; z += dz * p; CR.nx += dx; CR.nz += dz; if (p > CR.depth) CR.depth = p; }
        else {
          const l = x - c.minX, rt = c.maxX - x, tp = z - c.minZ, bt = c.maxZ - z, m = Math.min(l, rt, tp, bt);
          if (m === l) { x = c.minX - r; CR.nx -= 1; } else if (m === rt) { x = c.maxX + r; CR.nx += 1; } else if (m === tp) { z = c.minZ - r; CR.nz -= 1; } else { z = c.maxZ + r; CR.nz += 1; }
          CR.depth = Math.max(CR.depth, r + m);
        }
        CR.hit = true; CR.tag = c.tag || CR.tag;
      } else {
        let dx = x - c.x, dz = z - c.z; const rs = r + c.r, d2 = dx * dx + dz * dz;
        if (d2 >= rs * rs) continue;
        const d = Math.sqrt(d2) || 1e-4, p = rs - d; dx /= d; dz /= d; x += dx * p; z += dz * p; CR.nx += dx; CR.nz += dz; if (p > CR.depth) CR.depth = p; CR.hit = true; CR.tag = c.tag || CR.tag;
      }
    }
  }
  if (CR.hit) { const l = Math.hypot(CR.nx, CR.nz) || 1; CR.nx /= l; CR.nz /= l; }
  CR.x = x; CR.z = z; return CR;
}
/** Ray vs static boxes/large circles. Returns hit distance (or maxD). */
function rayStatic(ox, oy, oz, dx, dy, dz, maxD, mask = 1) {
  let best = maxD; const q = ++colQ;
  const ex = ox + dx * maxD, ez = oz + dz * maxD;
  for (let ix = Math.floor(Math.min(ox, ex) / CELL); ix <= Math.floor(Math.max(ox, ex) / CELL); ix++) for (let iz = Math.floor(Math.min(oz, ez) / CELL); iz <= Math.floor(Math.max(oz, ez) / CELL); iz++) {
    const arr = COLMAP.get(ck(ix, iz)); if (!arr) continue;
    for (const c of arr) {
      if (c._q === q) continue; c._q = q; if (!(c.mask & mask)) continue;
      let x0, x1, z0, z1; if (c.t === 0) { x0 = c.minX; x1 = c.maxX; z0 = c.minZ; z1 = c.maxZ; } else { if (c.r < 0.6) continue; const k = c.r * 0.85; x0 = c.x - k; x1 = c.x + k; z0 = c.z - k; z1 = c.z + k; }
      let tmin = 0, tmax = best;
      if (Math.abs(dx) < 1e-9) { if (ox < x0 || ox > x1) continue; } else { let t1 = (x0 - ox) / dx, t2 = (x1 - ox) / dx; if (t1 > t2) [t1, t2] = [t2, t1]; tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) continue; }
      if (Math.abs(dz) < 1e-9) { if (oz < z0 || oz > z1) continue; } else { let t1 = (z0 - oz) / dz, t2 = (z1 - oz) / dz; if (t1 > t2) [t1, t2] = [t2, t1]; tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) continue; }
      if (Math.abs(dy) < 1e-9) { if (oy < c.minY || oy > c.maxY) continue; } else { let t1 = (c.minY - oy) / dy, t2 = (c.maxY - oy) / dy; if (t1 > t2) [t1, t2] = [t2, t1]; tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) continue; }
      if (tmin < best) best = tmin;
    }
  }
  return best;
}
