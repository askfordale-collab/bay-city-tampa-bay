
/* =====================================================================================
   7b. YBOR CITY — La Séptima rebuilt from research (addresses, facades, interiors)
       Toolkit: sign atlas · lot frames · multi-level floors · furniture & club kit
   ===================================================================================== */
const VENUES = [];                 // researched destinations → teleport list, minimap, banners
const YB = { tram: null, doors: [], npcs: [], tvMats: [], fountains: [] };
// street grid (x = east, z = south): avenues run E–W, numbered streets N–S
const YS = { z6: -100, z7: -200, z8: -270, z9: -340, track: -281.5 };
const YROW = { s7: -188.5, n7: -211.5, s8: -258.5, n8: -290, s9: -328.5, n9: -351.5, n6: -111.5 };
const YX = [400, 500, 600, 700, 800, 900];   // N 14th … N 19th Street
const RED_BRICK = C('#d97c62'), DARK_BRICK = C('#b25a43'), BLOND = C('#f2dcb2'), CREAM = C('#f4ead2'), IRON = C('#121214'), GOLDC = C('#d4a017');

/* ---------- sign atlas: all Ybor signage shares 2048² canvases → 2 draw calls per page ---------- */
const ATLAS = { pages: [] };
function atlasPage() {
  const id = ATLAS.pages.length, c = cnv(2048, 2048), x = c.getContext('2d'); x.fillStyle = '#050307'; x.fillRect(0, 0, 2048, 2048);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const nm = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 2.2, roughness: 0.45 }); nm.userData.base = 2.3; nm.userData.steady = true; NEON_MATS.push(nm);
  const pm = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, roughness: 0.65 }); pm.userData.base = 0.4; pm.userData.billboard = true; NEON_MATS.push(pm);
  MAT['signN' + id] = nm; MAT['signP' + id] = pm;
  const p = { id, c, x, tex, wide: 0, tall: 0 }; ATLAS.pages.push(p); return p;
}
function atlasCell(tall) {
  let p = ATLAS.pages[ATLAS.pages.length - 1] || atlasPage();
  if (tall ? p.tall >= 16 : p.wide >= 48) p = atlasPage();
  const i = tall ? p.tall++ : p.wide++;
  const r = tall ? { x: i * 128, y: 1536, w: 128, h: 512 } : { x: (i % 4) * 512, y: Math.floor(i / 4) * 128, w: 512, h: 128 };
  r.page = p; r.u0 = (r.x + 2) / 2048; r.u1 = (r.x + r.w - 2) / 2048; r.v1 = 1 - (r.y + 2) / 2048; r.v0 = 1 - (r.y + r.h - 2) / 2048; return r;
}
function cellNeon(text, color, o = {}) { const r = atlasCell(false); r.page.x.drawImage(neonCanvas(text, color, { w: 512, h: 128, ...o }), r.x, r.y); return r; }
function cellNeonTall(text, color) {
  const r = atlasCell(true), x = r.page.x, ch = [...text], n = ch.length; x.save(); x.translate(r.x, r.y); x.fillStyle = '#050307'; x.fillRect(0, 0, r.w, r.h);
  x.strokeStyle = color; x.lineWidth = 5; x.shadowColor = color; x.shadowBlur = 16; x.strokeRect(9, 9, r.w - 18, r.h - 18);
  const sz = Math.min(r.w * 0.7, (r.h - 40) / n * 0.92); x.font = `900 ${sz}px "Arial Black", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const yAt = i => 20 + (i + 0.5) * (r.h - 40) / n;
  for (const b of [28, 12, 5]) { x.shadowBlur = b; x.fillStyle = color; ch.forEach((c, i) => x.fillText(c, r.w / 2, yAt(i))); }
  x.shadowBlur = 3; x.shadowColor = '#fff'; x.fillStyle = 'rgba(255,255,255,0.88)'; ch.forEach((c, i) => x.fillText(c, r.w / 2, yAt(i)));
  x.restore(); return r;
}
function cellDraw(fn, tall = false) { const r = atlasCell(tall), x = r.page.x; x.save(); x.translate(r.x, r.y); x.beginPath(); x.rect(0, 0, r.w, r.h); x.clip(); fn(x, r.w, r.h); x.restore(); return r; }
/** Painted / lettered sign (daylight readable; softly lit at night). */
function cellPaint(text, fg, bg, o = {}) {
  const r = atlasCell(!!o.tall), x = r.page.x; x.save(); x.translate(r.x, r.y); x.beginPath(); x.rect(0, 0, r.w, r.h); x.clip();
  x.fillStyle = bg; x.fillRect(0, 0, r.w, r.h);
  if (o.border) { x.strokeStyle = o.border; x.lineWidth = 6; x.strokeRect(8, 8, r.w - 16, r.h - 16); }
  const fam = o.font || (o.serif ? 'Georgia, "Times New Roman", serif' : o.stencil ? '"Courier New", monospace' : '"Arial Black", Impact, sans-serif');
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; if (o.glow) { x.shadowColor = fg; x.shadowBlur = o.glow; }
  if (o.tall) { const ch = [...text], n = ch.length, sz = Math.min(r.w * 0.78, r.h / n * 0.86); x.font = `${o.weight || 900} ${sz}px ${fam}`; ch.forEach((c, i) => x.fillText(c, r.w / 2, (i + 0.5) * r.h / n)); }
  else {
    const ty = o.sub ? r.h * 0.4 : r.h * 0.53; let fs = o.size || r.h * (o.sub ? 0.48 : 0.6); const f = s => `${o.italic ? 'italic ' : ''}${o.weight || 900} ${s}px ${fam}`;
    x.font = f(fs); while (x.measureText(text).width > r.w * 0.9 && fs > 8) { fs -= 2; x.font = f(fs); }
    x.fillText(text, r.w / 2, ty);
    if (o.sub) { x.shadowBlur = 0; x.fillStyle = o.subColor || fg; let ss = r.h * 0.2; x.font = `700 ${ss}px "Segoe UI", Arial, sans-serif`; while (x.measureText(o.sub).width > r.w * 0.92 && ss > 7) { ss -= 1; x.font = `700 ${ss}px "Segoe UI", Arial, sans-serif`; } x.fillText(o.sub, r.w / 2, r.h * 0.8); }
  }
  x.restore(); return r;
}
/** Emit a sign quad for an atlas cell. yaw = direction the sign faces; two = double-sided (blade signs). */
function signQuad(r, kind, cx, cy, cz, w, h, yaw, two = false) {
  const g = gb((kind === 'neon' ? 'signN' : 'signP') + r.page.id);
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw), hw = w / 2, hh = h / 2;
  const V = (sr, sy, off) => [cx + rx * hw * sr + nx * off, cy + hh * sy, cz + rz * hw * sr + nz * off];
  const uv = [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]];
  g.quad(V(-1, -1, 0.012), V(1, -1, 0.012), V(1, 1, 0.012), V(-1, 1, 0.012), [nx, 0, nz], uv, WHITE);
  if (two) g.quad(V(1, -1, -0.012), V(-1, -1, -0.012), V(-1, 1, -0.012), V(1, 1, -0.012), [-nx, 0, -nz], uv, WHITE);
}
function signBack(x, y, z, w, h, yaw, col = '#111114', d = 0.16) { const g = box(w + 0.2, h + 0.2, d); g.rotateY(yaw); g.translate(x - Math.sin(yaw) * (d / 2), y, z - Math.cos(yaw) * (d / 2)); addStatic('trim', g, C(col)); }
function neonSign(text, color, x, y, z, w, h, yaw, o = {}) { const r = o.tall ? cellNeonTall(text, color) : cellNeon(text, color, o); signQuad(r, 'neon', x, y, z, w, h, yaw, o.two); if (o.back !== false && !o.two) signBack(x, y, z, w, h, yaw, o.backCol); return r; }
function paintSign(text, fg, bg, x, y, z, w, h, yaw, o = {}) { const r = cellPaint(text, fg, bg, o); signQuad(r, 'paint', x, y, z, w, h, yaw, o.two); if (o.back && !o.two) signBack(x, y, z, w, h, yaw, o.back); return r; }

/* ---------- lot frame: local u (along the facade, viewer's left→right), w (depth from facade), world AABBs ---------- */
function lot(x0, x1, z0, z1, front) {
  const ns = front === 'n' || front === 's';
  const L = { x0, x1, z0, z1, front, ns, W: ns ? x1 - x0 : z1 - z0, D: ns ? z1 - z0 : x1 - x0 };
  L.P = (u, w) => front === 's' ? [x0 + u, z1 - w] : front === 'n' ? [x1 - u, z0 + w] : front === 'e' ? [x1 - w, z1 - u] : [x0 + w, z0 + u];
  L.out = front === 's' ? 0 : front === 'n' ? Math.PI : front === 'e' ? Math.PI / 2 : -Math.PI / 2;   // yaw facing the street
  L.dir = (du, dw) => L.out + Math.atan2(du, -dw);                                                      // local direction → world yaw
  L.aabb = (u0, u1, w0, w1) => { const [ax, az] = L.P(u0, w0), [bx, bz] = L.P(u1, w1); return [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)]; };
  L.rect = (u0, u1, w0, w1) => { const [a, b, c, d] = L.aabb(u0, u1, w0, w1); return { x0: a, x1: b, z0: c, z1: d }; };
  L.box = (key, u0, u1, y0, y1, w0, w1, col = WHITE, s = 2, collide = false, mask = 7, tag = 'wall') => {
    const [a, b, c, d] = L.aabb(u0, u1, w0, w1); gb(key).box(a, b, y0, y1, c, d, col, s, s); if (collide) addBox(a, b, c, d, y0 < 0.1 ? -1 : y0 - 0.05, y1, mask, tag); return [a, b, c, d];
  };
  L.col = (u0, u1, y0, y1, w0, w1, mask = 7, tag = 'wall') => { const [a, b, c, d] = L.aabb(u0, u1, w0, w1); return addBox(a, b, c, d, y0, y1, mask, tag); };
  L.flat = (key, u0, u1, w0, w1, y, col = WHITE, s = 3) => { const [a, b, c, d] = L.aabb(u0, u1, w0, w1); gb(key).flat(a, b, c, d, y, col, s); };
  /** place a BufferGeometry built in local space (+x = +u, +z = toward street, y up) at (u, y, w) with a local yaw */
  L.put = (key, g, u, y, w, lyaw = 0, col) => { g.rotateY(L.out + lyaw); const [x, z] = L.P(u, w); g.translate(x, y, z); if (col) tint(g, col); batch(key, g); return g; };
  return L;
}
/* ---------- walkable upper levels (FLOORS lives in the engine; groundInfo(x,z,hintY) reads it) ---------- */
function floorRect(L, u0, u1, w0, w1, y, s = 'concrete') { const r = L.rect(u0, u1, w0, w1); FLOORS.push({ ...r, y, s }); return r; }
function slab(L, u0, u1, w0, w1, y, key = 'wood', col = WHITE, th = 0.32) { L.box(key, u0, u1, y - th, y, w0, w1, col, 3); return floorRect(L, u0, u1, w0, w1, y, key === 'wood' ? 'wood' : key === 'sand' ? 'sand' : 'concrete'); }
/** Staircase: rises from yA at the low end (u0 or w0) to yB at the high end. along = 'u' | 'w'. */
function stairs(L, u0, u1, w0, w1, yA, yB, along = 'w', key = 'wood', col = WHITE) {
  const n = Math.max(3, Math.ceil(Math.abs(yB - yA) / 0.19)), lo = Math.min(yA, yB) - 0.05;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, top = yA + (yB - yA) * (yB > yA ? t1 : t0);
    if (along === 'w') L.box(key, u0, u1, lo, top, w0 + (w1 - w0) * t0, w0 + (w1 - w0) * t1, col, 2); else L.box(key, u0 + (u1 - u0) * t0, u0 + (u1 - u0) * t1, lo, top, w0, w1, col, 2);
  }
  const r = L.rect(u0, u1, w0, w1), A = along === 'w' ? L.P((u0 + u1) / 2, w0) : L.P(u0, (w0 + w1) / 2), B = along === 'w' ? L.P((u0 + u1) / 2, w1) : L.P(u1, (w0 + w1) / 2);
  const ax = Math.abs(A[0] - B[0]) > Math.abs(A[1] - B[1]) ? 'x' : 'z';
  FLOORS.push({ ...r, ax, a: ax === 'x' ? A[0] : A[1], b: ax === 'x' ? B[0] : B[1], ya: yA, yb: yB, s: key === 'wood' ? 'wood' : 'concrete' });
  // side guards (open low end + high end); they also block walking under / off the flight
  const hi = Math.max(yA, yB) + 1.1, m = 1.1;
  if (along === 'w') { const ws = yB > yA ? w0 + m : w0, we = yB > yA ? w1 : w1 - m; L.col(u0 - 0.12, u0, lo, hi, ws, we, 1, 'rail'); L.col(u1, u1 + 0.12, lo, hi, ws, we, 1, 'rail'); L.box('metal', u0 - 0.06, u0, Math.max(yA, yB) + 0.95, Math.max(yA, yB) + 1.0, w0, w1, IRON); L.box('metal', u1, u1 + 0.06, Math.max(yA, yB) + 0.95, Math.max(yA, yB) + 1.0, w0, w1, IRON); }
  else { const us = yB > yA ? u0 + m : u0, ue = yB > yA ? u1 : u1 - m; L.col(us, ue, lo, hi, w0 - 0.12, w0, 1, 'rail'); L.col(us, ue, lo, hi, w1, w1 + 0.12, 1, 'rail'); }
}
/** Railing (glass or iron) along a thin local rect at floor height y; collides on foot only at that level. */
function rail(L, u0, u1, w0, w1, y, style = 'iron', h = 1.05) {
  const lenU = u1 - u0, lenW = w1 - w0, alongU = lenU >= lenW, col = style === 'gold' ? GOLDC : style === 'steel' ? C('#8e959e') : IRON;
  L.box('metal', u0, u1, y + h - 0.06, y + h, w0, w1, col); L.col(u0, u1, y - 0.05, y + h + 0.35, w0, w1, 1, 'rail');
  if (style === 'glass') { const [a, b, c, d] = L.aabb(u0, u1, w0, w1); batch('storeGlass', place(box(Math.max(0.04, b - a), h - 0.1, Math.max(0.04, d - c)), (a + b) / 2, y + h / 2, (c + d) / 2)); return; }
  const n = Math.max(1, Math.floor((alongU ? lenU : lenW) / 0.24));
  for (let i = 0; i <= n; i++) { const t = i / n; if (alongU) { const u = u0 + lenU * t; L.box('metal', u - 0.018, u + 0.018, y, y + h, w0, w1, col); } else { const w = w0 + lenW * t; L.box('metal', u0, u1, y, y + h, w - 0.018, w + 0.018, col); } }
  L.box('metal', u0, u1, y + 0.08, y + 0.12, w0, w1, col);
}
/** Cylinder segment from p to q (world), for ropes, wires, poles. */
const _up = new THREE.Vector3(0, 1, 0);
function segment(key, p, q, r, col, sides = 6) {
  const d = _v2.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length(); if (len < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, len, sides, 1, true); g.applyQuaternion(_q1.setFromUnitVectors(_up, d.normalize())); g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); addStatic(key, g, col);
}
/** Festoon string lights: bulbs hung on a sagging wire between consecutive points [x,y,z]. */
function stringLights(pts, sag = 0.5, spacing = 0.9) {
  const wire = C('#1a1a1a');
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1], len = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.max(2, Math.round(len / spacing)); let prev = A;
    for (let k = 1; k <= n; k++) { const t = k / n, p = [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - Math.sin(t * Math.PI) * sag, lerp(A[2], B[2], t)]; segment('trim', prev, p, 0.012, wire, 4); if (k < n) batch('bulb', place(new THREE.SphereGeometry(0.075, 6, 4), p[0], p[1] - 0.08, p[2])); prev = p; }
  }
}

/* ---------- facades ---------- */
/** Street wall with ground openings. ops: [{u0,u1,type:'door'|'glass', top, sill}] ; returns nothing. */
function facadeWall(L, h, key, col, ops = [], T = 0.45, w0 = 0) {
  const sorted = [...ops].sort((a, b) => a.u0 - b.u0); let u = 0;
  const solid = (a, b) => { if (b - a > 0.01) L.box(key, a, b, 0, h, w0, w0 + T, col, 2, true); };
  for (const o of sorted) {
    solid(u, o.u0); const top = o.top || 3.4;
    L.box(key, o.u0, o.u1, top, h, w0, w0 + T, col, 2);
    if (o.type === 'glass') { const sill = o.sill ?? 0.55; L.box('trim', o.u0, o.u1, 0, sill, w0, w0 + T, C(o.kick || '#2a2422')); const [a, b, c, d] = L.aabb(o.u0, o.u1, w0 + T * 0.3, w0 + T * 0.55); batch('storeGlass', place(box(b - a, top - sill, d - c), (a + b) / 2, (top + sill) / 2, (c + d) / 2)); L.col(o.u0, o.u1, -1, top, w0, w0 + T, 7, 'glass');
      for (let m = o.u0 + 1.6; m < o.u1 - 0.4; m += 1.6) L.box('metal', m - 0.04, m + 0.04, sill, top, w0 + T * 0.2, w0 + T * 0.65, C(o.frame || '#1c1c1f')); }
    else { L.box('trim', o.u0 - 0.12, o.u0, 0, top + 0.12, w0 - 0.06, w0 + T + 0.06, C(o.frame || '#1c1c1f')); L.box('trim', o.u1, o.u1 + 0.12, 0, top + 0.12, w0 - 0.06, w0 + T + 0.06, C(o.frame || '#1c1c1f')); L.box('trim', o.u0, o.u1, top, top + 0.12, w0 - 0.06, w0 + T + 0.06, C(o.frame || '#1c1c1f')); }
    u = o.u1;
  }
  solid(u, L.W);
}
/** Decorative upper-floor windows on the outside face (with sills, lintels, optional arches & shutters). */
function windows(L, o) {
  const { u0 = 1, u1 = L.W - 1, rows = [], hgt = 2.2, wid = 1.2, step = 3, arch = false, lit = 0.5, sill = BLOND, shutters = null, w0 = 0 } = o;
  for (const y of rows) for (let u = u0 + step / 2; u <= u1 - step / 2 + 0.01; u += step) {
    const key = rand() < lit ? 'winLit' : 'winDark';
    L.box(key, u - wid / 2, u + wid / 2, y, y + hgt, w0 - 0.04, w0 + 0.02, WHITE);
    L.box('trim', u - wid / 2 - 0.12, u + wid / 2 + 0.12, y - 0.14, y, w0 - 0.14, w0 + 0.02, sill);
    if (arch) { for (let k = 0; k < 3; k++) { const hw = wid / 2 * Math.sqrt(1 - ((k + 1) / 3.4) ** 2); L.box(key, u - hw, u + hw, y + hgt + 0.16 * k, y + hgt + 0.16 * (k + 1), w0 - 0.04, w0 + 0.02, WHITE); } L.box('trim', u - wid / 2 - 0.1, u + wid / 2 + 0.1, y + hgt + 0.5, y + hgt + 0.62, w0 - 0.1, w0 + 0.02, sill); }
    else L.box('trim', u - wid / 2 - 0.1, u + wid / 2 + 0.1, y + hgt, y + hgt + 0.16, w0 - 0.1, w0 + 0.02, sill);
    if (shutters) for (const s of [-1, 1]) L.box('paint', u + s * (wid / 2 + 0.05) - 0.24, u + s * (wid / 2 + 0.05) + 0.24, y, y + hgt, w0 - 0.07, w0 + 0.02, shutters);
  }
}
/** Ybor-style wrought-iron balcony on the street face at height y. */
function balcony(L, u0, u1, y, depth = 1.5, col = IRON, w0 = 0) {
  L.box('concrete', u0, u1, y - 0.2, y, w0 - depth, w0, C('#d8d2c4'), 2);
  rail(L, u0, u1, w0 - depth, w0 - depth + 0.05, y, 'iron'); rail(L, u0, u0 + 0.05, w0 - depth, w0, y, 'iron'); rail(L, u1 - 0.05, u1, w0 - depth, w0, y, 'iron');
  for (let u = u0 + 0.6; u < u1 - 0.3; u += 3.2) for (let t = 0; t < 3; t++) L.box('metal', u - 0.03, u + 0.03, y - 0.65 + t * 0.2, y - 0.45 + t * 0.2, w0 - (0.2 + t * 0.4), w0, col);
}
/** Canvas awning sloping toward the street. */
function awning(L, u0, u1, y, depth, col, w0 = 0) {
  const tilt = 0.32, w = u1 - u0, g = box(w, 0.06, depth); g.translate(0, 0, depth / 2); g.rotateX(tilt); L.put('paint', g, (u0 + u1) / 2, y, w0, 0, C(col));
  const v = box(w, 0.35, 0.05); v.translate(0, -0.17, depth * Math.cos(tilt)); v.translate(0, -depth * Math.sin(tilt), 0); L.put('paint', v, (u0 + u1) / 2, y, w0, 0, C(col).multiplyScalar(0.8));
}
/** Cornice + parapet with optional crenellation. */
function cornice(L, h, col = BLOND, crenel = false, w0 = 0) {
  L.box('trim', -0.15, L.W + 0.15, h - 0.55, h - 0.25, w0 - 0.35, w0 + 0.1, col);
  L.box('trim', -0.1, L.W + 0.1, h - 0.25, h - 0.15, w0 - 0.22, w0 + 0.1, col);
  if (crenel) for (let u = 0.2; u < L.W - 0.5; u += 1.6) L.box('trim', u, u + 0.8, h, h + 0.7, w0 - 0.05, w0 + 0.45, col);
}

/* ---------- venue registry + generic room shell ---------- */
function venue(o) {
  VENUES.push(o); if (o.rect) BUILDINGS.push({ ...o.rect, h: o.h || 10, kind: o.cat === 'club' ? 'club' : o.cat === 'park' ? 'park' : 'venue' }); return o;
}
function doorPt(L, u, dist = 3.2) { const [x, z] = L.P(u, -dist); return { x, z, yaw: L.out + Math.PI }; }
/** Split rect [u0,u1,w0,w1] around holes. */
function rectHoles(r, holes) {
  let out = [r];
  for (const [hu0, hu1, hw0, hw1] of holes || []) { const nx = []; for (const [a, b, c, d] of out) { if (hu1 <= a || hu0 >= b || hw1 <= c || hw0 >= d) { nx.push([a, b, c, d]); continue; }
    if (hw0 > c) nx.push([a, b, c, hw0]); if (hw1 < d) nx.push([a, b, hw1, d]); const cc = Math.max(c, hw0), dd = Math.min(d, hw1); if (hu0 > a) nx.push([a, hu0, cc, dd]); if (hu1 < b) nx.push([hu1, b, cc, dd]); } out = nx; }
  return out;
}
/** Enterable masonry shell: street facade with openings, side/back walls (with openings), floor, roof (with holes), parapet. */
function shell(L, o) {
  const T = o.T || 0.45, h = o.h, key = o.key || 'brick', col = o.col || RED_BRICK, ic = o.inCol || col, sk = o.sideKey || key;
  if (o.facade !== false) facadeWall(L, h, key, col, o.ops || [], T);
  const sideWall = (u0, u1, ops) => { let w = T; for (const b of [...(ops || [])].sort((a, c) => a.w0 - c.w0)) { if (b.w0 > w) L.box(sk, u0, u1, 0, h, w, b.w0, ic, 2, true); L.box(sk, u0, u1, b.top || 3, h, b.w0, b.w1, ic, 2); w = b.w1; } if (L.D > w) L.box(sk, u0, u1, 0, h, w, L.D, ic, 2, true); };
  sideWall(0, T, o.sideOps && o.sideOps.l); sideWall(L.W - T, L.W, o.sideOps && o.sideOps.r);
  let u = T;
  for (const b of [...(o.backOps || [])].sort((a, c) => a.u0 - c.u0)) { if (b.u0 > u) L.box(sk, u, b.u0, 0, h, L.D - T, L.D, ic, 2, true); L.box(sk, b.u0, b.u1, b.top || 3, h, L.D - T, L.D, ic, 2); u = b.u1; }
  if (L.W - T > u) L.box(sk, u, L.W - T, 0, h, L.D - T, L.D, ic, 2, true);
  L.flat(o.floorKey || 'wood', T, L.W - T, T, L.D - T, 0.035, o.floorCol || WHITE, o.floorKey === 'concrete' ? 4 : 3);
  for (const rr0 of (o.roofRects || [[-0.15, L.W + 0.15, -0.15, L.D + 0.15]])) for (const [a, b, c, d] of rectHoles(rr0, o.roofHoles)) {
    L.box('roof', a, b, h - 0.35, h, c, d, C('#77797e'), 8);
    const a2 = Math.max(a, T), b2 = Math.min(b, L.W - T), c2 = Math.max(c, T), d2 = Math.min(d, L.D - T); if (b2 > a2 && d2 > c2) L.box('trim', a2, b2, h - 0.38, h - 0.35, c2, d2, C(o.ceil || '#1c1a1f'), 2);
  }
  if (o.parapet !== false) { const ph = o.parapet || 1.1; for (const [a, b, c, d] of [[0, L.W, 0, T], [0, L.W, L.D - T, L.D], [0, T, 0, L.D], [L.W - T, L.W, 0, L.D]]) L.box(key, a, b, h, h + ph, c, d, col, 2, !!o.roofDeck, 1, 'rail');
    if (o.cornice !== false) cornice(L, h + ph, o.trim || BLOND, o.crenel); }
  if (o.roofDeck) floorRect(L, T, L.W - T, T, L.D - T, h, 'concrete');
  BUILDINGS.push({ ...L.rect(0, L.W, 0, L.D), h: h, kind: o.kind || 'venue' });
}
/** Register an interior (camera, lighting pool, music emitter, ceiling clamp). */
function room(L, o) {
  const r = { id: o.id, name: o.name, rect: L.rect(o.u0 ?? 0, o.u1 ?? L.W, o.w0 ?? 0, o.w1 ?? L.D), y0: o.y0 ?? 0, y1: o.y1 ?? 999, ceil: o.ceil, music: o.music, outdoor: !!o.outdoor, light: o.light || ['#ffd9a8', '#ffb070'],
    lightPos: (o.lights || [[0.3, 0.35], [0.7, 0.7]]).map(([fu, fw]) => { const [x, z] = L.P((o.u0 ?? 0) + ((o.u1 ?? L.W) - (o.u0 ?? 0)) * fu, (o.w0 ?? 0) + ((o.w1 ?? L.D) - (o.w0 ?? 0)) * fw); return new THREE.Vector3(x, (o.y0 ?? 0) + (o.lh || 3.4), z); }), lightI: o.lightI };
  INTERIORS.push(r); return r;
}

/* ---------- furniture kit ---------- */
function stool(x, z, y, yaw) { addStatic('metal', place(cyl(0.21, 0.21, 0.07, 12), x, y + 0.76, z), C('#2a2a2e')); addStatic('metal', place(cyl(0.035, 0.05, 0.74, 6), x, y + 0.37, z), C('#888')); addSeat('stool', x, z, yaw, y + 0.36, { yb: true }); }
/** Bar counter running along local axis `along` from s0→s1 at cross coordinate c; patrons on side `side` (±1). */
function bar(L, o) {
  const { along = 'u', s0, s1, c, side = 1, y = 0, body = '#3a2416', top = '#c9a25a', stools = true, item = 'drink', label, back = true, bottles = true } = o;
  const B = (a0, a1, b0, b1, y0, y1, key, col, coll) => along === 'u' ? L.box(key, a0, a1, y0, y1, b0, b1, col, 2, coll, 3, 'bar') : L.box(key, b0, b1, y0, y1, a0, a1, col, 2, coll, 3, 'bar');
  B(s0, s1, c - 0.42, c + 0.42, y, y + 1.08, 'trim', C(body), true); B(s0 - 0.05, s1 + 0.05, c - 0.5, c + 0.5, y + 1.08, y + 1.15, 'metal', C(top));
  B(s0, s1, c + side * 0.42, c + side * 0.47, y + 0.12, y + 0.2, 'metal', C('#b08d57'));
  if (o.glow) B(s0, s1, c + side * 0.43, c + side * 0.45, y + 0.95, y + 1.0, nkey(o.glow), WHITE);
  if (back) { const bc = c - side * 2.05; B(s0, s1, bc - 0.3, bc + 0.3, y, y + 1.0, 'trim', C(body)); B(s0, s1, bc - side * 0.18 - 0.05, bc - side * 0.18 + 0.05, y + 1.0, y + 3.0, 'trim', C('#1d120b'));
    if (bottles) for (let s = Math.min(s0, s1) + 0.3; s < Math.max(s0, s1) - 0.2; s += 0.32) for (const yy of [1.35, 2.05, 2.7]) { const [x, z] = along === 'u' ? L.P(s, bc - side * 0.08) : L.P(bc - side * 0.08, s); batch('bottles', tint(place(cyl(0.045, 0.045, 0.3, 6), x, y + yy, z), C(mpick(['#3cff8a', '#ffb400', '#ff3e7a', '#6ad1ff', '#fff1c4', '#7a3a10'])))); }
    for (const sh of [1.2, 1.9, 2.55]) B(s0, s1, bc - side * 0.18 - 0.02, bc - side * 0.18 + side * 0.25, y + sh - 0.03, y + sh, 'metal', C('#9a7a4a')); }
  const pc = c + side * 1.0, faceYaw = along === 'u' ? L.dir(0, -side) : L.dir(-side, 0);
  if (stools) for (let s = Math.min(s0, s1) + 0.8; s < Math.max(s0, s1) - 0.4; s += 1.25) { const [x, z] = along === 'u' ? L.P(s, pc) : L.P(pc, s); stool(x, z, y, faceYaw); }
  const [ix, iz] = along === 'u' ? L.P((s0 + s1) / 2, pc) : L.P(pc, (s0 + s1) / 2);
  INTERACT.push({ x: ix, y: y + 1, z: iz, r: Math.max(3.2, Math.abs(s1 - s0) / 2 + 0.5), label: label || `Buy a ${SHOP[item] ? SHOP[item][0].split(' (')[0] : 'Drink'} ($${SHOP[item] ? SHOP[item][1] : 8})`, kind: 'bar', act: () => buyItem(item) });
  const [sx, sz] = along === 'u' ? L.P((s0 + s1) / 2 + (o.staffOff || 0), c - side * 1.25) : L.P(c - side * 1.25, (s0 + s1) / 2 + (o.staffOff || 0));
  if (o.staff !== false) YB.npcs.push({ t: o.staffType || 'local', x: sx, z: sz, y, b: { type: 'staff', yaw: faceYaw + Math.PI } });
}
/** Neon-colored emissive material key (cached). */
function nkey(hex) { const k = 'neon_' + hex.replace('#', ''); if (!MAT[k]) { const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: C(hex), emissiveIntensity: 2.2, roughness: 0.5 }); m.userData.base = 2.4; m.userData.steady = true; NEON_MATS.push(m); MAT[k] = m; } return k; }
/** Couch along a run (a0→a1) at cross coordinate c; face = direction the sitter faces: '-w' | '+w' | '-u' | '+u'. */
function couch(L, a0, a1, c, y, face = '-w', col = '#5a1414', seats = true) {
  const alongU = face[1] === 'w', sg = face[0] === '-' ? -1 : 1;   // sitter faces sg along the cross axis
  const B = (p0, p1, q0, q1, y0, y1, cc) => alongU ? L.box('paint', p0, p1, y0, y1, q0, q1, cc) : L.box('paint', q0, q1, y0, y1, p0, p1, cc);
  const k = C(col);
  B(a0, a1, c - 0.45, c + 0.45, y, y + 0.45, k); B(a0, a1, c - sg * 0.45 - 0.12, c - sg * 0.45 + 0.12, y + 0.45, y + 1.05, k.clone().multiplyScalar(0.8));
  B(a0 - 0.15, a0, c - 0.45, c + 0.45, y, y + 0.7, k.clone().multiplyScalar(0.7)); B(a1, a1 + 0.15, c - 0.45, c + 0.45, y, y + 0.7, k.clone().multiplyScalar(0.7));
  if (alongU) L.col(a0 - 0.15, a1 + 0.15, y - 0.05, y + 0.8, c - 0.5, c + 0.5, 1, 'couch'); else L.col(c - 0.5, c + 0.5, y - 0.05, y + 0.8, a0 - 0.15, a1 + 0.15, 1, 'couch');
  const yaw = alongU ? L.dir(0, sg) : L.dir(sg, 0);
  if (seats) for (let a = a0 + 0.6; a < a1 - 0.3; a += 1.15) { const [x, z] = alongU ? L.P(a, c + sg * 0.05) : L.P(c + sg * 0.05, a); addSeat('couch', x, z, yaw, y + 0.45, { yb: true, label: 'Chill on the Couch' }); }
}
function cafeTable(x, z, y, n = 2, col = '#1a1a1a', top = '#2a2a2a', seats = true) {
  addStatic('metal', place(cyl(0.38, 0.38, 0.04, 14), x, y + 0.75, z), C(top)); addStatic('metal', place(cyl(0.03, 0.03, 0.75, 6), x, y + 0.37, z), C(col)); addCircle(x, z, 0.42, y - 0.05, y + 0.8, 1, 'table');
  for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.4, cx = x + Math.sin(a) * 0.78, cz = z + Math.cos(a) * 0.78;
    addStatic('metal', place(box(0.42, 0.05, 0.42), cx, y + 0.45, cz, 0, a), C(col)); addStatic('metal', place(box(0.42, 0.45, 0.04), cx + Math.sin(a) * 0.2, y + 0.68, cz + Math.cos(a) * 0.2, 0, a), C(col));
    if (seats) addSeat('cafe', cx, cz, a + Math.PI, y + 0.42, { yb: true, label: 'Sit at the Table' }); }
}
function umbrella(x, z, y, col) { addStatic('paint', place(new THREE.ConeGeometry(1.35, 0.5, 10, 1, true), x, y + 2.4, z), C(col)); addStatic('metal', place(cyl(0.025, 0.025, 2.3, 5), x, y + 1.25, z), C('#ddd')); }
function pendant(x, y, z, col = '#1a1a1a') { addStatic('trim', place(cyl(0.01, 0.01, 0.9, 4), x, y + 0.45, z), C('#111')); addStatic('metal', place(new THREE.ConeGeometry(0.22, 0.2, 10, 1, true), x, y, z), C(col)); batch('bulb', place(new THREE.SphereGeometry(0.08, 8, 6), x, y - 0.06, z)); }
function chandelier(x, y, z, r = 0.9, glass = null) {
  addStatic('metal', place(new THREE.TorusGeometry(r, 0.035, 6, 20), x, y, z, Math.PI / 2), GOLDC); addStatic('metal', place(cyl(0.02, 0.02, 1.2, 5), x, y + 0.6, z), GOLDC);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; batch('bulb', place(new THREE.SphereGeometry(0.07, 6, 4), x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r)); }
  if (glass) for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, rr2 = Math.random() * r * 0.9, yy = y - Math.random() * 1.1; batch(nkey(mpick(glass)), place(new THREE.SphereGeometry(0.09 + Math.random() * 0.07, 7, 5), x + Math.cos(a) * rr2, yy, z + Math.sin(a) * rr2)); }
}
function planter(x, z, y = 0, s = 1) { addStatic('paint', place(cyl(0.38 * s, 0.3 * s, 0.6 * s, 10), x, y + 0.3 * s, z), C('#6b4a35')); addStatic('paint', place(new THREE.SphereGeometry(0.55 * s, 8, 6), x, y + 0.95 * s, z), C('#3f7a35')); addCircle(x, z, 0.4 * s, y - 0.1, y + 1.4, 1, 'plant'); }
function barrel(x, z, y = 0, s = 1) { addStatic('trim', place(cyl(0.32 * s, 0.36 * s, 0.9 * s, 12), x, y + 0.45 * s, z), C('#6a4426')); for (const yy of [0.15, 0.75]) addStatic('metal', place(cyl(0.37 * s, 0.37 * s, 0.05, 12), x, y + yy * s, z), C('#2a2a2a')); addCircle(x, z, 0.36 * s, y - 0.1, y + 1, 7, 'barrel'); }
/** Big-screen / TV: emissive sports feed (shared animated texture). */
function tv(x, y, z, w, h, yaw) { const g = new THREE.PlaneGeometry(w, h); g.rotateY(yaw); g.translate(x + Math.sin(yaw) * 0.06, y, z + Math.cos(yaw) * 0.06); batch('tvScreen', g); const b = box(w + 0.12, h + 0.12, 0.1); b.rotateY(yaw); b.translate(x, y, z); addStatic('trim', b, C('#0a0a0c')); }
/** Pool table with balls; E → rack 'em up mini-game. */
function poolTable(L, u, w, y, alongU = true, felt = '#1f6b3a') {
  const lu = alongU ? 1.35 : 0.75, lw = alongU ? 0.75 : 1.35;
  L.box('trim', u - lu, u + lu, y + 0.62, y + 0.8, w - lw, w + lw, C('#3a2212'), 2, true, 7, 'pool'); L.box('trim', u - lu + 0.12, u + lu - 0.12, y + 0.8, y + 0.81, w - lw + 0.12, w + lw - 0.12, C(felt));
  for (const [su, sw] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) L.box('trim', u + su * (lu - 0.18) - 0.08, u + su * (lu - 0.18) + 0.08, y, y + 0.62, w + sw * (lw - 0.18) - 0.08, w + sw * (lw - 0.18) + 0.08, C('#2a170c'));
  const cols = ['#f4f4f4', '#ffd400', '#1d4fd8', '#d81d1d', '#5a1a8a', '#ff7a00', '#0c7a3a', '#7a1010', '#111111'];
  cols.forEach((c, i) => { const [x, z] = L.P(u + (alongU ? (i % 3 - 1) * 0.12 + 0.6 : (i % 3 - 1) * 0.12), w + (alongU ? (Math.floor(i / 3) - 1) * 0.12 : (Math.floor(i / 3) - 1) * 0.12 + 0.6)); addStatic('paint', place(new THREE.SphereGeometry(0.03, 8, 6), x, y + 0.84, z), C(c)); });
  const [x, z] = L.P(u, w); pendant(x, y + 2.2, z, '#0f5a2a');
  INTERACT.push({ x, y: y + 0.8, z, r: 2.4, label: 'Shoot a Rack of Pool ($5)', kind: 'pool', act: () => playPool() });
}
/** Arcade cabinet (screen from the shared pixel-art atlas). */
function arcadeCab(L, u, w, y, lyaw, idx) {
  const yaw = L.out + lyaw, [x, z] = L.P(u, w), col = ['#ff2d95', '#19d3c5', '#ffd166', '#7a2bff', '#3dff7a', '#ff6b1a'][idx % 6];
  const body = box(0.78, 1.85, 0.8); body.translate(0, 0.925, 0); body.rotateY(yaw); body.translate(x, y, z); addStatic('paint', body, C(col).multiplyScalar(0.55));
  const mq = box(0.8, 0.22, 0.1); mq.translate(0, 1.95, 0.34); mq.rotateY(yaw); mq.translate(x, y, z); batch(nkey(col), mq);
  const scr = new THREE.PlaneGeometry(0.62, 0.5), t = idx % 16, cu = (t % 4) / 4, cv = 1 - Math.floor(t / 4) / 4 - 0.25, uv = scr.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, cu + uv.getX(i) * 0.25, cv + uv.getY(i) * 0.25);
  scr.rotateX(-0.25); scr.translate(0, 1.42, 0.41); scr.rotateY(yaw); scr.translate(x, y, z); batch('arcade', scr);
  const panel = box(0.78, 0.12, 0.34); panel.rotateX(0.35); panel.translate(0, 1.02, 0.5); panel.rotateY(yaw); panel.translate(x, y, z); addStatic('trim', panel, C('#1a1a1e'));
  addCircle(x, z, 0.55, y - 0.1, y + 2, 1, 'arcade');
  INTERACT.push({ x: x + Math.sin(yaw) * 0.9, y: y + 1, z: z + Math.cos(yaw) * 0.9, r: 1.3, label: 'Play Arcade ($2)', kind: 'arcade', act: () => playArcade() });
}
function nightDecals() { /* reserved */ }

/* ---------- DJ rig (booth, speakers, truss, moving heads, lasers) for any club / floor ---------- */
function djRig(L, o) {
  const { u: uc, w: wb, y = 0, s = -1, ch = 6, name, color = '#ffc531', light = ['#ffb020', '#9b3dff'], crowdSpan = 9, crowdW = 5, music = 'tileo', gap = 2.6 } = o, fy = o.floorY ?? y;
  const P = L.P, faceYaw = L.dir(0, s);
  // raised booth platform (walkable)
  const pw0 = Math.min(wb - s * 2.2, wb + s * 0.7), pw1 = Math.max(wb - s * 2.2, wb + s * 0.7);
  L.box('trim', uc - 3.6, uc + 3.6, y, y + 0.3, pw0, pw1, C('#1a1a22')); floorRect(L, uc - 3.6, uc + 3.6, pw0, pw1, y + 0.3, 'wood');
  L.box('trim', uc - 2.2, uc + 2.2, y + 0.3, y + 1.35, wb - 0.45, wb + 0.45, C('#15151b'), 2, true, 3, 'booth');
  for (const k of [-1, 1]) { const [x, z] = P(uc + k * 1.25, wb); addStatic('trim', place(cyl(0.32, 0.32, 0.06, 20), x, y + 1.38, z), C('#222')); addStatic('metal', place(cyl(0.1, 0.1, 0.07, 12), x, y + 1.4, z), C('#ccc')); }
  { const [x, z] = P(uc, wb); addStatic('trim', place(box(0.7, 0.09, 0.5), x, y + 1.4, z, 0, faceYaw), C('#2b2b33')); }
  { const [x, z] = P(uc, wb + s * 0.47); neonSign(name, color, x, y + 0.85, z, 4.2, 0.9, faceYaw, { border: false, back: false }); }
  for (const k of [-1, 1]) { L.box('trim', uc + k * 5 - 0.75, uc + k * 5 + 0.75, y, y + Math.min(3.2, ch - 0.6), wb - 0.7, wb + 0.7, C('#0e0e10'), 2, true, 3, 'speaker');
    for (const yy of [0.8, 2.2]) { if (yy > ch - 1) continue; const [x, z] = P(uc + k * 5, wb + s * 0.72); const g = cyl(0.42, 0.42, 0.05, 16); g.rotateX(Math.PI / 2); g.rotateY(faceYaw); g.translate(x, y + yy, z); addStatic('metal', g, C('#333')); } }
  const tw0 = wb + s * 3.5, tw1 = wb + s * (3.5 + crowdSpan * 0.6);
  for (const tw of [tw0, tw1]) L.box('metal', uc - 6, uc + 6, y + ch - 0.9, y + ch - 0.75, tw - 0.08, tw + 0.08, C('#9a9a9a'));
  const hm = [new THREE.MeshStandardMaterial({ color: 0x111111, emissive: C(light[0]), emissiveIntensity: 3 }), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: C(light[1]), emissiveIntensity: 3 })];
  const heads = [];
  for (let i = 0; i < 6; i++) { const [x, z] = P(uc - 5 + i * 2, i < 3 ? tw0 : tw1); const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), hm[i % 2]); m.position.set(x, y + ch - 1.1, z); m.userData.by = y + ch - 1.1; scene.add(m); heads.push(m); }
  const lm = new THREE.MeshBasicMaterial({ color: C(light[1]), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), lasers = [];
  for (let i = 0; i < 4; i++) { const [x, z] = P(uc + (i - 1.5) * 1.1, wb + s * 0.5); const grp = new THREE.Group(); grp.position.set(x, y + Math.min(3, ch - 1), z); grp.rotation.y = faceYaw; const g = new THREE.CylinderGeometry(0.02, 0.02, crowdSpan + 6, 4, 1, true); g.translate(0, (crowdSpan + 6) / 2, 0); const m = new THREE.Mesh(g, lm); m.rotation.x = 1.3; grp.add(m); scene.add(grp); lasers.push(m); }
  // dance floor
  const cw0 = wb + s * gap, cw1 = wb + s * (gap + crowdSpan), [dx, dz] = P(uc, (cw0 + cw1) / 2);
  if (!o.noDance) { const df = new THREE.PlaneGeometry(crowdW * 2 + 1, crowdSpan); df.rotateX(-Math.PI / 2); df.rotateY(L.out); df.translate(dx, fy + 0.045, dz); batch('dance', df); }
  const [sx, sz] = P(uc, wb - s * 0.85), [bx, bz] = P(uc, wb);
  const cr = L.rect(uc - crowdW, uc + crowdW, Math.min(cw0 + s * 0.6, cw1), Math.max(cw0 + s * 0.6, cw1)), l1 = P(uc - 3, (cw0 + cw1) / 2), l2 = P(uc + 3, cw1);
  return { name, cx: bx, boothZ: bz, h: y + ch, baseY: y, standX: sx, standZ: sz, standY: y + 0.3, standYaw: faceYaw, heads, headMats: hm, lasers, laserMat: lm, music, light,
    crowd: { ...cr, y: fy }, lightPos: [new THREE.Vector3(l1[0], y + ch - 1.4, l1[1]), new THREE.Vector3(l2[0], y + ch - 1.4, l2[1])] };
}
/** Hook a DJ rig into the interiors + interaction lists. */
function djClub(L, id, rig, rect, extra = {}) {
  const club = { id, ...rig, rect, y0: extra.y0 ?? rig.baseY - 0.5, y1: extra.y1 ?? rig.h + 1, ceil: extra.ceil, outdoor: !!extra.outdoor, nCrowd: extra.nCrowd ?? 5, venue: extra.venue };
  INTERIORS.push(club);
  INTERACT.push({ x: club.standX, y: club.standY + 0.9, z: club.standZ, r: 2.6, kind: 'dj', club, act: () => startDJ(club),
    label: () => (MISSION.active && MISSION.active.id === 'vip' && MISSION.active.stage === 1 && id === 'showbar') ? 'Headline Your VIP Set' : `Spin the Decks at ${extra.short || rig.name}` });
  return club;
}
