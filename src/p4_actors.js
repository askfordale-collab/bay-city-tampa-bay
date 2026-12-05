
/* =====================================================================================
   8. HUMANOIDS — procedural skinned rigs (one draw call per character), outfits, animation
   ===================================================================================== */
const HMAT = {};
const HG = {};
const _capCache = new Map();
function capsule(r, l) { const k = r + '_' + l; if (!_capCache.has(k)) _capCache.set(k, new THREE.CapsuleGeometry(r, l, 3, 10)); return _capCache.get(k); }
function initHumanoidAssets() {
  HMAT.matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0 });
  HMAT.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 1 });
  HG.sphere = new THREE.SphereGeometry(1, 16, 12); HG.sphereLo = new THREE.SphereGeometry(1, 10, 7);
  HG.cyl = new THREE.CylinderGeometry(1, 1, 1, 14); HG.box = new THREE.BoxGeometry(1, 1, 1);
  HG.torus = new THREE.TorusGeometry(1, 0.08, 6, 24); HG.dome = new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2);
  HG.skirt = new THREE.CylinderGeometry(0.6, 1, 1, 16, 1, true); HG.disc = new THREE.CylinderGeometry(1, 1, 1, 20);
}
const BONE_DEFS = [
  ['hips', null, 0, 0.98, 0], ['spine', 'hips', 0, 0.1, 0], ['chest', 'spine', 0, 0.22, 0], ['neck', 'chest', 0, 0.23, 0], ['head', 'neck', 0, 0.09, 0],
  ['armL', 'chest', 0.2, 0.19, 0], ['foreL', 'armL', 0, -0.29, 0], ['handL', 'foreL', 0, -0.25, 0],
  ['armR', 'chest', -0.2, 0.19, 0], ['foreR', 'armR', 0, -0.29, 0], ['handR', 'foreR', 0, -0.25, 0],
  ['thighL', 'hips', 0.1, -0.05, 0], ['shinL', 'thighL', 0, -0.44, 0], ['footL', 'shinL', 0, -0.42, 0],
  ['thighR', 'hips', -0.1, -0.05, 0], ['shinR', 'thighR', 0, -0.44, 0], ['footR', 'shinR', 0, -0.42, 0],
];
const SKIN_TONES = ['#f1c7a5', '#e3b08a', '#c88d62', '#a86b45', '#8a5634', '#6b4029', '#4b2c1d'];
const HAIR_COLS = ['#0d0b0a', '#1c140f', '#3b2416', '#6b4a2b', '#b08850', '#d8c08a', '#8a8a8a'];
/** Jay's outfits (Outfit & Gear Switcher). */
const OUTFITS = [
  { id: 'street', name: 'Streetwear', desc: 'Red fitted cap, black/red/gold bomber over a red tee, tan tailored shorts, black kicks, gold chain + watch.', sw: ['#c4161c', '#111111', '#d4a017', '#c9a77a'],
    top: { type: 'bomber', color: '#121212', accent: '#c4161c', accent2: '#d4a017', inner: '#c4161c' }, bottom: { type: 'shorts', color: '#c2a175' }, shoes: { color: '#0d0d0d', sole: '#f2f2f2', accent: '#c4161c' }, hat: { type: 'cap', color: '#c4161c' }, chain: true, watch: true, shades: false },
  { id: 'vip', name: 'VIP Club Host', desc: 'Black tailored blazer, crisp white shirt, black slacks, gold chain and dark shades. Ybor-ready.', sw: ['#0b0b0b', '#f4f4f4', '#d4a017', '#202020'],
    top: { type: 'blazer', color: '#0e0e10', accent: '#f4f4f4', accent2: '#d4a017', inner: '#f4f4f4' }, bottom: { type: 'pants', color: '#141416' }, shoes: { color: '#090909', sole: '#111111', accent: '#222' }, hat: null, chain: true, watch: true, shades: true },
  { id: 'beach', name: 'Beach / Poolside', desc: 'Open teal resort shirt, white swim shorts, slides, bucket hat and shades for The Hollander.', sw: ['#17a6a0', '#f2f2f2', '#ffd166', '#111111'],
    top: { type: 'resort', color: '#17a6a0', accent: '#ffffff', accent2: '#ffd166', inner: '#8a5634' }, bottom: { type: 'shorts', color: '#f2f2f2', stripe: '#c4161c' }, shoes: { color: '#111111', sole: '#111111', accent: '#c4161c', slides: true }, hat: { type: 'bucket', color: '#f4f4f4' }, chain: true, watch: true, shades: true },
];
const JAY_BASE = { skin: '#8a5634', hair: '#0d0b0a', hairStyle: 'fade', beard: true, female: false, build: 1.04, height: 1.0 };

/** Build skinned geometry + skeleton from a look description. */
function createHumanoid(look) {
  const bones = {}, list = [];
  for (const [name, parent, x, y, z] of BONE_DEFS) { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); if (parent) bones[parent].add(b); bones[name] = b; list.push(b); }
  bones.hips.updateMatrixWorld(true);
  const groups = [[], []], bi = n => list.indexOf(bones[n]);
  const P = (grp, geo, col, bone, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const g = geo.clone(); _e1.set(rx, ry, rz); _q1.setFromEuler(_e1); _m1.compose(_v1.set(x, y, z), _q1, _s1.set(sx, sy, sz)); _m1.premultiply(bones[bone].matrixWorld); g.applyMatrix4(_m1);
    groups[grp].push({ g, c: C(col), b: bi(bone) });
  };
  const L = look, w = L.build || 1, f = !!L.female, skin = L.skin, top = L.top, bot = L.bottom, shoe = L.shoes;
  const sh = f ? 0.86 : 1;
  // ---- torso & clothing
  const topCol = top.color, slv = top.type === 'tank' || top.type === 'dress' && top.sleeveless ? 'none' : (top.type === 'blazer' || top.type === 'hoodie' || top.type === 'bomber' || top.type === 'suitshirt') ? 'long' : 'short';
  P(0, HG.sphere, bot.type === 'dress' ? topCol : bot.color, 'hips', 0, 0.02, 0, (f ? 0.17 : 0.16) * w, 0.12, 0.11);
  P(0, HG.sphere, topCol, 'spine', 0, 0.08, 0, 0.152 * w * (f ? 0.9 : 1), 0.15, 0.104);
  P(0, HG.sphere, topCol, 'chest', 0, 0.08, 0, 0.2 * w * sh, 0.17, 0.12);
  if (f) for (const s of [-1, 1]) P(0, HG.sphere, topCol, 'chest', s * 0.058, 0.07, 0.085, 0.062, 0.058, 0.055);
  for (const s of [-1, 1]) P(0, HG.sphere, slv === 'none' ? skin : topCol, 'chest', s * 0.175 * w * sh, 0.165, 0, 0.078, 0.075, 0.075);
  P(0, HG.cyl, skin, 'neck', 0, 0.04, 0, 0.052, 0.13, 0.05);
  if (top.type === 'bomber') {
    P(0, HG.cyl, top.accent, 'spine', 0, -0.005, 0, 0.158 * w, 0.055, 0.108);
    P(0, HG.torus, top.accent, 'chest', 0, 0.215, 0.0, 0.085, 0.07, 0.6, Math.PI / 2);
    P(0, HG.sphere, top.inner, 'chest', 0, 0.17, 0.075, 0.06, 0.05, 0.04);
    P(1, HG.box, top.accent2, 'chest', 0, 0.02, 0.121, 0.01, 0.3, 0.01);
    P(1, HG.box, top.accent2, 'chest', 0.085, 0.12, 0.112, 0.045, 0.03, 0.008, 0, 0.25);
  } else if (top.type === 'blazer') {
    for (const s of [-1, 1]) P(0, HG.box, top.color, 'chest', s * 0.05, 0.08, 0.118, 0.07, 0.22, 0.012, 0, s * 0.35, s * 0.25);
    P(0, HG.box, top.inner, 'chest', 0, 0.1, 0.113, 0.06, 0.2, 0.01);
    P(0, HG.torus, top.inner, 'chest', 0, 0.215, 0, 0.07, 0.07, 0.5, Math.PI / 2);
    P(0, HG.box, '#0a0a0a', 'chest', 0, 0.06, 0.122, 0.018, 0.16, 0.006);
  } else if (top.type === 'resort') {
    P(0, HG.sphere, L.skin, 'chest', 0, 0.12, 0.09, 0.05, 0.08, 0.035);
    for (let i = 0; i < 9; i++) P(0, HG.sphereLo, i % 3 === 0 ? top.accent2 : top.accent, i < 6 ? 'chest' : 'spine', ((i * 37) % 7 - 3) * 0.04, ((i * 53) % 5) * 0.035 - 0.02, 0.112, 0.018, 0.018, 0.006);
    for (const s of [-1, 1]) P(0, HG.box, top.color, 'chest', s * 0.06, 0.12, 0.118, 0.06, 0.14, 0.01, 0, 0, s * 0.3);
  } else if (top.type === 'polo' || top.type === 'tee') {
    if (top.accent) P(0, HG.box, top.accent, 'chest', 0, 0.1, 0.118, 0.09, 0.05, 0.006);
  } else if (top.type === 'hoodie') {
    P(0, HG.sphere, topCol, 'chest', 0, 0.21, -0.07, 0.11, 0.08, 0.06);
  }
  if (bot.type === 'dress' || bot.type === 'skirt') P(0, HG.skirt, bot.type === 'dress' ? topCol : bot.color, 'hips', 0, -0.17, 0, 0.19 * w, bot.long ? 0.75 : 0.42, 0.16, 0, 0, 0);
  // ---- arms
  for (const s of ['L', 'R']) {
    const arm = 'arm' + s, fore = 'fore' + s, hand = 'hand' + s, sg = s === 'L' ? 1 : -1;
    if (slv === 'long') P(0, capsule(0.056, 0.2), topCol, arm, 0, -0.14, 0); else { P(0, capsule(0.048, 0.2), skin, arm, 0, -0.14, 0); if (slv === 'short') P(0, capsule(0.06, 0.06), topCol, arm, 0, -0.06, 0); }
    P(0, capsule(slv === 'long' ? 0.049 : 0.041, 0.17), slv === 'long' ? topCol : skin, fore, 0, -0.12, 0);
    if (slv === 'long' && top.type === 'bomber') { P(0, HG.cyl, top.accent, fore, 0, -0.22, 0, 0.05, 0.04, 0.05); P(0, HG.cyl, top.accent, arm, 0, -0.08, 0, 0.06, 0.03, 0.06); P(1, HG.cyl, top.accent2, arm, 0, -0.11, 0, 0.061, 0.012, 0.061); }
    if (slv === 'long' && top.type === 'blazer') P(0, HG.cyl, top.inner, fore, 0, -0.235, 0, 0.044, 0.025, 0.044);
    P(0, HG.sphere, skin, hand, 0, -0.065, 0.004, 0.038, 0.072, 0.026);
    P(0, HG.sphere, skin, hand, sg * -0.028, -0.035, 0.022, 0.015, 0.035, 0.015, 0.4);
  }
  if (L.watch) P(1, HG.torus, '#d4a017', 'foreL', 0, -0.225, 0, 0.046, 0.046, 0.1, Math.PI / 2);
  // ---- legs & shoes
  for (const s of ['L', 'R']) {
    const th = 'thigh' + s, sn = 'shin' + s, ft = 'foot' + s;
    const shorts = bot.type === 'shorts' || bot.type === 'swim', pants = bot.type === 'pants';
    const thighCol = pants ? bot.color : skin;
    P(0, capsule(0.074 * w, 0.3), (bot.type === 'dress' || bot.type === 'skirt') ? skin : thighCol, th, 0, -0.22, 0);
    if (shorts) { P(0, capsule(0.086 * w, bot.type === 'swim' ? 0.1 : 0.2), bot.color, th, 0, bot.type === 'swim' ? -0.07 : -0.12, 0); if (bot.stripe) P(0, HG.box, bot.stripe, th, (s === 'L' ? 1 : -1) * 0.085, -0.12, 0, 0.006, 0.24, 0.03); }
    P(0, capsule(0.056, 0.3), pants ? bot.color : skin, sn, 0, -0.2, 0);
    if (!pants && !shoe.slides) P(0, HG.cyl, '#f2f2f2', sn, 0, -0.37, 0, 0.052, 0.07, 0.052);
    if (shoe.slides) { P(0, HG.box, shoe.sole, ft, 0, -0.06, 0.045, 0.1, 0.025, 0.26); P(0, HG.box, shoe.color, ft, 0, -0.035, 0.07, 0.1, 0.03, 0.1); P(0, HG.sphere, skin, ft, 0, -0.03, 0.04, 0.045, 0.03, 0.11); }
    else { P(0, HG.sphere, shoe.color, ft, 0, -0.025, 0.045, 0.056, 0.05, 0.135); P(0, HG.box, shoe.sole, ft, 0, -0.058, 0.045, 0.105, 0.028, 0.275); if (shoe.accent) P(0, HG.box, shoe.accent, ft, (s === 'L' ? 1 : -1) * 0.054, -0.025, 0.04, 0.006, 0.025, 0.1); }
  }
  // ---- head & face
  P(0, HG.sphere, skin, 'head', 0, 0.105, 0.005, 0.098, 0.122, 0.112);
  P(0, HG.sphere, skin, 'head', 0, 0.045, 0.025, 0.083, 0.06, 0.09);
  P(0, HG.sphere, skin, 'head', 0, 0.098, 0.112, 0.017, 0.03, 0.022);
  for (const s of [-1, 1]) { P(0, HG.sphereLo, skin, 'head', s * 0.097, 0.105, 0, 0.018, 0.032, 0.022); P(0, HG.sphereLo, '#f4f1ea', 'head', s * 0.036, 0.126, 0.094, 0.018, 0.014, 0.012); P(0, HG.sphereLo, '#1a1210', 'head', s * 0.036, 0.126, 0.104, 0.009, 0.009, 0.006); P(0, HG.box, L.hair, 'head', s * 0.037, 0.149, 0.104, 0.036, 0.008, 0.01, 0, 0, s * -0.12); }
  P(0, HG.box, f ? '#a0333d' : '#4a2a24', 'head', 0, 0.058, 0.104, 0.042, 0.009, 0.01);
  if (L.beard) { P(0, HG.sphere, L.hair, 'head', 0, 0.034, 0.03, 0.089, 0.066, 0.094); P(0, HG.box, L.hair, 'head', 0, 0.072, 0.107, 0.052, 0.012, 0.012); P(0, HG.box, skin, 'head', 0, 0.056, 0.1, 0.04, 0.012, 0.03); }
  const hs = L.hairStyle;
  if (hs !== 'bald' && !(L.hat && (L.hat.type === 'cap' || L.hat.type === 'bucket' || L.hat.type === 'fedora') && hs === 'fade')) P(0, HG.sphere, L.hair, 'head', 0, 0.14, -0.012, 0.104, hs === 'afro' ? 0.12 : 0.092, 0.117);
  if (hs === 'fade' && L.hat) P(0, HG.sphere, L.hair, 'head', 0, 0.11, -0.02, 0.101, 0.07, 0.11);
  if (hs === 'afro') P(0, HG.sphere, L.hair, 'head', 0, 0.18, -0.01, 0.14, 0.12, 0.14);
  if (hs === 'bun') P(0, HG.sphere, L.hair, 'head', 0, 0.2, -0.085, 0.055, 0.055, 0.055);
  if (hs === 'long') P(0, HG.sphere, L.hair, 'head', 0, 0.04, -0.075, 0.105, 0.17, 0.065);
  if (hs === 'ponytail') P(0, capsule(0.035, 0.15), L.hair, 'head', 0, 0.02, -0.13, 1, 1, 1, 0.35);
  if (hs === 'locs') for (let i = 0; i < 7; i++) { const a = -1.3 + i * 0.43; P(0, capsule(0.02, 0.16), L.hair, 'head', Math.sin(a) * 0.09, 0.03, Math.cos(a) * -0.08 + 0.01, 1, 1, 1, 0.12, 0, Math.sin(a) * 0.2); }
  // ---- hats & accessories
  const hat = L.hat;
  if (hat) {
    if (hat.type === 'cap') {
      P(0, HG.dome, hat.color, 'head', 0, 0.148, -0.004, 0.11, 0.09, 0.12);
      const back = hat.backwards ? -1 : 1;
      P(0, HG.disc, hat.color, 'head', 0, 0.154, back * 0.112, 0.085, 0.012, 0.075, back * -0.12);
      P(0, HG.sphereLo, hat.color, 'head', 0, 0.238, -0.004, 0.012, 0.008, 0.012);
      if (!hat.backwards) P(1, HG.box, '#d4a017', 'head', 0, 0.19, 0.112, 0.045, 0.026, 0.008, -0.45);
    } else if (hat.type === 'bucket') { P(0, HG.dome, hat.color, 'head', 0, 0.145, 0, 0.112, 0.1, 0.12); P(0, HG.skirt, hat.color, 'head', 0, 0.16, 0, 0.17, 0.05, 0.17, Math.PI); }
    else if (hat.type === 'sun') { P(0, HG.dome, hat.color, 'head', 0, 0.15, 0, 0.11, 0.09, 0.12); P(0, HG.disc, hat.color, 'head', 0, 0.155, 0, 0.23, 0.008, 0.23); P(0, HG.cyl, hat.band || '#222', 'head', 0, 0.165, 0, 0.112, 0.02, 0.122); }
    else if (hat.type === 'fedora') { P(0, HG.cyl, hat.color, 'head', 0, 0.2, 0, 0.1, 0.1, 0.11); P(0, HG.disc, hat.color, 'head', 0, 0.155, 0, 0.17, 0.01, 0.17); P(0, HG.cyl, '#c4161c', 'head', 0, 0.165, 0, 0.102, 0.022, 0.112); }
  }
  if (L.shades) { P(0, HG.box, '#050505', 'head', 0, 0.128, 0.108, 0.17, 0.038, 0.012); for (const s of [-1, 1]) P(0, HG.box, '#050505', 'head', s * 0.098, 0.13, 0.05, 0.006, 0.01, 0.11); }
  if (L.chain) { P(1, HG.torus, '#e6b422', 'chest', 0, 0.16, 0.04, 0.105, 0.11, 0.6, 1.15); P(1, HG.disc, '#e6b422', 'chest', 0, 0.07, 0.128, 0.026, 0.008, 0.026, Math.PI / 2); }
  if (L.earrings) for (const s of [-1, 1]) P(1, HG.sphereLo, '#e6b422', 'head', s * 0.1, 0.075, 0, 0.012, 0.012, 0.012);
  if (L.held === 'briefcase') { P(0, HG.box, '#2a1a10', 'handR', 0, -0.2, 0, 0.08, 0.28, 0.38); P(1, HG.box, '#c9a25a', 'handR', 0, -0.06, 0, 0.02, 0.03, 0.12); }
  if (L.held === 'bag') P(0, HG.box, L.bagColor || '#b5651d', 'handL', 0, -0.17, 0, 0.12, 0.22, 0.3);
  // ---- merge into a SkinnedMesh with two material groups (matte, metallic)
  let vc = 0, ic = 0; for (const g of groups) for (const p of g) { vc += p.g.attributes.position.count; ic += p.g.index.count; }
  const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), col = new Float32Array(vc * 3), si = new Uint16Array(vc * 4), sw = new Float32Array(vc * 4);
  const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
  const geo = new THREE.BufferGeometry(); let vo = 0, io = 0;
  groups.forEach((grp, gi) => {
    const start = io;
    for (const p of grp) {
      const a = p.g.attributes, n = a.position.count;
      pos.set(a.position.array, vo * 3); nor.set(a.normal.array, vo * 3);
      for (let i = 0; i < n; i++) { col[(vo + i) * 3] = p.c.r; col[(vo + i) * 3 + 1] = p.c.g; col[(vo + i) * 3 + 2] = p.c.b; si[(vo + i) * 4] = p.b; sw[(vo + i) * 4] = 1; }
      const ia = p.g.index.array; for (let i = 0; i < ia.length; i++) idx[io + i] = ia[i] + vo;
      io += ia.length; vo += n; p.g.dispose();
    }
    if (io > start) geo.addGroup(start, io - start, gi);
  });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.6;
  const mesh = new THREE.SkinnedMesh(geo, [HMAT.matte, HMAT.metal]);
  mesh.add(bones.hips); mesh.bind(new THREE.Skeleton(list));
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.0, 0), 1.5); // generous fixed bounds: no per-pose CPU skinning
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = true;
  const s = L.height || 1; mesh.scale.setScalar(s);
  const h = { mesh, bones, look, anim: { mode: 'loco', speed: 0, phase: Math.random() * 6, t: Math.random() * 10, air: false, upper: null, style: Math.floor(Math.random() * 3), lookYaw: 0, lookPitch: 0, steer: 0, intensity: 1, stepIdx: 0, sitH: 0.46 }, cur: {}, T: {} };
  for (const k of POSE_KEYS) { h.cur[k] = 0; h.T[k] = 0; }
  return h;
}
const POSE_KEYS = ['hipsY', 'hipsX', 'hipsRX', 'hipsRY', 'hipsRZ', 'spineX', 'spineY', 'spineZ', 'chestX', 'chestY', 'neckX', 'neckY', 'headX', 'headY', 'headZ',
  'armLX', 'armLY', 'armLZ', 'foreLX', 'foreLY', 'handLX', 'handLZ', 'armRX', 'armRY', 'armRZ', 'foreRX', 'foreRY', 'handRX', 'handRZ',
  'thighLX', 'thighLZ', 'shinLX', 'footLX', 'thighRX', 'thighRZ', 'shinRX', 'footRX'];

/** Procedural keyframe-style animation. Writes target pose then blends bones toward it. */
function animateHumanoid(h, dt, onStep) {
  const a = h.anim, T = h.T, b = h.bones; a.t += dt; const t = a.t;
  for (const k of POSE_KEYS) T[k] = 0;
  let rate = 14;
  const beat = AUDIO.beatPhase || 0, bt = beat * TAU;
  switch (a.mode) {
    case 'loco': {
      const sp = a.speed, walkW = clamp(sp / 1.4, 0, 1), runW = clamp((sp - 3.6) / 3.2, 0, 1), stride = lerp(0.7, 1.32, runW);
      if (sp > 0.05) a.phase += dt * Math.PI * sp / stride;
      const s = Math.sin(a.phase), c = Math.cos(a.phase);
      const legA = lerp(0.42, 0.88, runW) * walkW, kb = lerp(0.6, 1.55, runW);
      T.thighLX = -legA * s; T.thighRX = legA * s;
      T.shinLX = walkW * (0.08 + kb * Math.max(0, c)); T.shinRX = walkW * (0.08 + kb * Math.max(0, -c));
      T.footLX = -(T.thighLX + T.shinLX) * 0.45; T.footRX = -(T.thighRX + T.shinRX) * 0.45;
      const armA = lerp(0.32, 0.9, runW) * walkW;
      T.armLX = armA * s; T.armRX = -armA * s; T.armLZ = 0.07 + runW * 0.08; T.armRZ = -T.armLZ;
      T.foreLX = T.foreRX = -0.14 - runW * 1.2 - walkW * 0.12;
      T.spineX = 0.03 * walkW + 0.22 * runW; T.spineY = -0.1 * s * walkW; T.hipsRY = 0.09 * s * walkW;
      T.hipsY = -Math.abs(s) * 0.03 * walkW - 0.04 * runW;
      T.headX = -T.spineX * 0.7;
      const iw = 1 - walkW;
      if (iw > 0) {
        const ws = Math.sin(t * 0.42);
        T.chestX += Math.sin(t * 1.7) * 0.02 * iw; T.hipsRZ += ws * 0.035 * iw; T.hipsX = ws * 0.022 * iw;
        T.thighLZ += 0.035 * iw; T.thighRZ -= 0.035 * iw; T.shinLX += (ws > 0 ? 0.14 : 0.03) * iw; T.shinRX += (ws > 0 ? 0.03 : 0.14) * iw;
        T.armLZ += 0.06 * iw; T.armRZ -= 0.06 * iw; T.foreLX -= 0.08 * iw; T.foreRX -= 0.08 * iw;
        T.headY += Math.sin(t * 0.3) * 0.12 * iw;
      }
      if (a.air) { T.thighLX = -0.75; T.thighRX = -0.15; T.shinLX = 1.15; T.shinRX = 0.55; T.armLX = -0.6; T.armRX = 0.35; T.armLZ = 0.5; T.armRZ = -0.5; T.spineX = 0.12; T.foreLX = T.foreRX = -0.6; T.footLX = T.footRX = 0.2; }
      if (a.wade) { T.armLZ += 0.35; T.armRZ -= 0.35; }
      const si = Math.floor((a.phase + Math.PI / 2) / Math.PI);
      if (si !== a.stepIdx) { a.stepIdx = si; if (sp > 0.6 && !a.air && onStep) onStep(sp); }
      rate = 20; break;
    }
    case 'sit': case 'drive': case 'stool': {
      T.hipsY = a.sitH - 0.98 + 0.08; T.thighLX = T.thighRX = -1.5; T.shinLX = T.shinRX = a.mode === 'stool' ? 1.2 : 1.5; T.thighLZ = 0.07; T.thighRZ = -0.07;
      T.spineX = -0.06; T.chestX = Math.sin(t * 1.6) * 0.015;
      if (a.mode === 'drive') { const rc = a.recline || 0; T.armLX = -1.05 + rc * 0.4 + a.steer * 0.3; T.armRX = -1.05 + rc * 0.4 - a.steer * 0.3; T.armLZ = -0.08; T.armRZ = 0.08; T.foreLX = T.foreRX = -0.5; T.spineX = -0.12 - rc; T.headX = rc * 0.6; T.headY = a.lookYaw * 0.5; }
      else { T.armLX = T.armRX = -0.5; T.foreLX = T.foreRX = -0.55; T.headY = Math.sin(t * 0.25) * 0.3; }
      break;
    }
    case 'lounge': { T.hipsY = a.sitH - 0.98 + 0.05; T.spineX = -0.95; T.headX = 0.5; T.thighLX = T.thighRX = -1.35; T.shinLX = 0.15; T.shinRX = 0.35; T.armLX = T.armRX = -2.7; T.armLZ = 0.55; T.armRZ = -0.55; T.foreLX = T.foreRX = -2.1; break; }
    case 'dj': {
      const bounce = Math.abs(Math.sin(beat * Math.PI));
      T.hipsY = -0.035 * bounce; T.shinLX = T.shinRX = 0.14 * bounce; T.thighLX = T.thighRX = -0.07 * bounce;
      T.armLX = -0.8; T.foreLX = -0.95; T.armLZ = -0.12;
      T.armRX = -0.85 + Math.sin(bt) * 0.08; T.foreRX = -1.0; T.armRZ = 0.14 + (a.scratch > 0 ? Math.sin(t * 28) * 0.25 : 0);
      T.headX = 0.12 + 0.2 * bounce; T.spineX = 0.1; T.headY = Math.sin(t * 0.7) * 0.2;
      if (a.fist > 0) { T.armLX = -2.8; T.armLZ = 0.25; T.foreLX = -0.2; }
      break;
    }
    case 'cheer': {
      const k = a.intensity; T.armLX = -2.7 + Math.sin(t * 9) * 0.25 * k; T.armLZ = 0.35; T.foreLX = -0.25; T.armRX = -2.7 + Math.sin(t * 9 + 1.5) * 0.25 * k; T.armRZ = -0.35; T.foreRX = -0.25;
      T.hipsY = Math.abs(Math.sin(t * 6.5)) * 0.08 * k; T.headX = -0.25; T.shinLX = T.shinRX = 0.2; break;
    }
    case 'dance': {
      const bounce = Math.abs(Math.sin(beat * Math.PI)), k = a.intensity, st = a.style % 3;
      T.hipsY = -0.05 * bounce * k; T.shinLX = T.shinRX = 0.18 * bounce * k; T.thighLX = T.thighRX = -0.08 * bounce * k;
      if (st === 0) { T.armLX = -0.4 + Math.sin(bt) * 0.5; T.armRX = -0.4 - Math.sin(bt) * 0.5; T.foreLX = T.foreRX = -1.3; T.hipsRY = Math.sin(beat * Math.PI) * 0.25; T.headX = 0.15 * bounce; }
      else if (st === 1) { T.armLX = -2.5 + Math.sin(bt * 0.5) * 0.3; T.armRX = -2.5 - Math.sin(bt * 0.5) * 0.3; T.armLZ = 0.4; T.armRZ = -0.4; T.foreLX = T.foreRX = -0.4; T.hipsRZ = Math.sin(bt * 0.5) * 0.1; }
      else { T.hipsX = Math.sin(bt * 0.5) * 0.1; T.hipsRZ = -Math.sin(bt * 0.5) * 0.12; T.armLX = -0.9; T.armRX = -0.9; T.foreLX = T.foreRX = -1.5; T.armLZ = 0.3 + Math.sin(bt) * 0.2; T.armRZ = -0.3 - Math.sin(bt) * 0.2; T.headY = Math.sin(bt * 0.5) * 0.3; }
      rate = 18; break;
    }
    case 'cower': { T.hipsY = -0.42; T.thighLX = T.thighRX = -1.35; T.shinLX = T.shinRX = 2.1; T.footLX = T.footRX = -0.7; T.spineX = 0.75; T.headX = 0.3; T.armLX = T.armRX = -2.6; T.armLZ = -0.35; T.armRZ = 0.35; T.foreLX = T.foreRX = -1.9; break; }
    case 'knocked': { T.armLZ = 1.2; T.armRZ = -1.2; T.thighLZ = 0.2; T.thighRZ = -0.2; T.shinLX = 0.4; T.headX = -0.2; rate = 8; break; }
    case 'drum': { T.hipsY = -0.55; T.thighLX = T.thighRX = -1.45; T.shinLX = T.shinRX = 1.45; T.thighLZ = 0.3; T.thighRZ = -0.3; T.spineX = 0.25;
      T.armLX = -0.75 + Math.max(0, Math.sin(t * 15)) * 0.4; T.armRX = -0.75 + Math.max(0, Math.sin(t * 15 + Math.PI)) * 0.4; T.foreLX = T.foreRX = -0.9; T.headX = 0.2 + Math.abs(Math.sin(t * 7.5)) * 0.15; rate = 30; break; }
    case 'breakdance': { const sp = t * 4; T.hipsY = -0.6 + Math.abs(Math.sin(sp)) * 0.1; T.spineX = 0.5; T.armLX = -1.2; T.armRX = -1.2; T.foreLX = T.foreRX = -0.3; T.thighLX = -1.2 + Math.sin(sp) * 0.8; T.thighRX = -1.2 - Math.sin(sp) * 0.8; T.thighLZ = 0.8; T.thighRZ = -0.8; T.shinLX = T.shinRX = 0.6; rate = 20; break; }
    case 'pose': { const st = a.style % 2; if (st === 0) { T.armLX = 0.2; T.armLZ = 0.75; T.armLY = -1.3; T.foreLX = -1.7; T.armRZ = -0.12; T.hipsRZ = 0.08; T.hipsX = 0.03; T.headY = 0.25; T.thighRZ = -0.12; T.shinRX = 0.2; }
      else { T.armRX = -2.4; T.armRZ = -0.9; T.foreRX = -2.2; T.armLZ = 0.15; T.hipsRZ = -0.07; T.headX = -0.1; T.headZ = 0.12; T.thighLZ = 0.1; T.shinLX = 0.25; } rate = 4; break; }
    case 'talk': { T.armRX = -0.35 + Math.sin(t * 3) * 0.15; T.foreRX = -0.9 + Math.sin(t * 4) * 0.2; T.armLZ = 0.08; T.headY = Math.sin(t * 2) * 0.08; T.headX = Math.sin(t * 5) * 0.04; break; }
    case 'lie': { T.armLZ = 0.3; T.armRZ = -0.3; break; }
    case 'pole': {   // the pole is at her right hand: right arm up gripping it, slow circling steps; spins lift her off the floor
      T.armRX = -2.7; T.armRZ = -0.32; T.foreRX = -0.3; T.handRZ = 0.2;
      if (a.poleSpin > 0.5) { T.hipsY = 0.3; T.thighLX = -1.2; T.thighRX = -0.25; T.shinLX = 1.55; T.shinRX = 0.7; T.footLX = 0.6; T.footRX = 0.5; T.armLX = -0.5; T.armLZ = 1.45; T.foreLX = -0.25; T.hipsRZ = -0.2; T.spineZ = -0.12; T.headX = -0.2; T.headZ = -0.15; rate = 9; }
      else { const st = Math.sin(t * 3.0), ct = Math.cos(t * 3.0); T.thighLX = -0.36 * st; T.thighRX = 0.36 * st; T.shinLX = 0.06 + 0.3 * Math.max(0, ct); T.shinRX = 0.06 + 0.3 * Math.max(0, -ct);
        T.armLX = -0.55 + Math.sin(bt) * 0.2; T.armLZ = 0.95; T.foreLX = -0.6; T.hipsRZ = Math.sin(bt * 0.5) * 0.09; T.hipsRY = 0.12 * st; T.spineZ = -0.05; T.headX = -0.06; T.headZ = 0.07; rate = 12; }
      break;
    }
  }
  // platform heels on the showgirl avatars: toes pointed, whole body lifted onto the shoes
  if (h.real && h.real.t.heels && a.mode !== 'sit' && a.mode !== 'lounge' && a.mode !== 'stool' && a.mode !== 'drive') { T.footLX += HEEL_PITCH; T.footRX += HEEL_PITCH; T.hipsY += HEEL_LIFT; }
  // upper-body overlays for held gear
  if (a.upper === 'phone' && (a.mode === 'loco' || a.mode === 'sit')) { T.armRX = -0.5; T.armRZ = 0.28; T.foreRX = -1.8; T.handRX = 0.3; T.headX = 0.35; }
  else if (a.upper === 'camera' && a.mode === 'loco') { T.armLX = -1.25; T.armLZ = -0.5; T.foreLX = -1.45; T.armRX = -1.2; T.armRZ = 0.5; T.foreRX = -1.55; T.headX = 0.03; }
  else if (a.upper === 'mic' && (a.mode === 'loco' || a.mode === 'dj')) { T.armRX = -0.55; T.armRZ = 0.45; T.foreRX = -2.25; T.headX = -0.05; }
  // head look (relative yaw)
  if (a.lookYaw) { const ly = clamp(a.lookYaw, -1.2, 1.2); T.headY += ly * 0.7; T.neckY += ly * 0.3; }
  if (a.lookPitch) T.headX += clamp(a.lookPitch, -0.6, 0.6);
  const cur = h.cur, k = 1 - Math.exp(-rate * dt);
  for (const key of POSE_KEYS) cur[key] += (T[key] - cur[key]) * k;
  b.hips.position.set(cur.hipsX, 0.98 + cur.hipsY, 0); b.hips.rotation.set(cur.hipsRX, cur.hipsRY, cur.hipsRZ);
  b.spine.rotation.set(cur.spineX, cur.spineY, cur.spineZ); b.chest.rotation.set(cur.chestX, cur.chestY, 0);
  b.neck.rotation.set(cur.neckX, cur.neckY, 0); b.head.rotation.set(cur.headX, cur.headY, cur.headZ);
  b.armL.rotation.set(cur.armLX, cur.armLY, cur.armLZ); b.foreL.rotation.set(cur.foreLX, cur.foreLY, 0); b.handL.rotation.set(cur.handLX, 0, cur.handLZ);
  b.armR.rotation.set(cur.armRX, cur.armRY, cur.armRZ); b.foreR.rotation.set(cur.foreRX, cur.foreRY, 0); b.handR.rotation.set(cur.handRX, 0, cur.handRZ);
  b.thighL.rotation.set(cur.thighLX, 0, cur.thighLZ); b.shinL.rotation.set(cur.shinLX, 0, 0); b.footL.rotation.set(cur.footLX, 0, 0);
  b.thighR.rotation.set(cur.thighRX, 0, cur.thighRZ); b.shinR.rotation.set(cur.shinRX, 0, 0); b.footR.rotation.set(cur.footRX, 0, 0);
  if (h.real) peopleDrive(h);
}

/* =====================================================================================
   9. PLAYER — Jay aka "DJ TILEO"
   ===================================================================================== */
const player = {
  pos: new THREE.Vector3(SPOTS.spawn.x, 0, SPOTS.spawn.z), vel: new THREE.Vector3(), yaw: SPOTS.spawn.yaw, mode: 'foot', onGround: true,
  h: null, car: null, seat: null, health: 100, stamina: 100, gear: 0, outfit: 0, opts: { cap: true, shades: false, chain: true },
  lastSafe: new THREE.Vector3(SPOTS.spawn.x, 0, SPOTS.spawn.z), safeT: 0, knockT: 0, flashlight: false, tr: null, sprinting: false, surface: 'concrete', props: {}, bubbleT: 0, wanderMsgT: 0
};
function jayLook() {
  const o = OUTFITS[player.outfit];
  return { ...JAY_BASE, top: o.top, bottom: o.bottom, shoes: o.shoes, hat: player.opts.cap ? o.hat || { type: 'cap', color: '#c4161c' } : null, chain: player.opts.chain && o.chain, watch: o.watch, shades: player.opts.shades };
}
function buildPlayerRig() {
  const old = player.h; const parent = old ? old.mesh.parent : scene;
  const h = createHumanoid(jayLook());
  if (old) { for (const k of POSE_KEYS) h.cur[k] = old.cur[k]; Object.assign(h.anim, old.anim); h.mesh.position.copy(old.mesh.position); h.mesh.rotation.copy(old.mesh.rotation); old.mesh.removeFromParent(); old.mesh.geometry.dispose(); }
  (parent || scene).add(h.mesh); player.h = h;
  // held gear props: Nikon DSLR, smartphone, microphone (attached to the right hand bone)
  const P = player.props;
  if (!P.camera) {
    const cam = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.075), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 })); cam.add(body);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.1, 18), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.3, metalness: 0.4 })); lens.rotation.x = Math.PI / 2; lens.position.set(0.02, -0.005, 0.08); cam.add(lens);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.008, 18), new THREE.MeshStandardMaterial({ color: 0xffcc00, emissive: 0x332200 })); ring.rotation.x = Math.PI / 2; ring.position.set(0.02, -0.005, 0.12); cam.add(ring);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.03, 18), new THREE.MeshStandardMaterial({ color: 0x223355, metalness: 1, roughness: 0.05 })); glass.position.set(0.02, -0.005, 0.131); cam.add(glass);
    const prism = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.05), body.material); prism.position.set(0, 0.06, 0); cam.add(prism);
    P.camera = cam;
    const phone = new THREE.Group(); const pb = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.155, 0.009), new THREE.MeshStandardMaterial({ color: 0x1b1b1f, metalness: 0.6, roughness: 0.3 })); phone.add(pb);
    const ps = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.145), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff5aa8, emissiveIntensity: 1.2 })); ps.position.z = 0.0046; phone.add(ps); P.phone = phone;
    const mic = new THREE.Group(); const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.17, 10), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 })); mic.add(mh);
    const mb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.9, roughness: 0.4 })); mb.position.y = 0.1; mic.add(mb);
    const mr = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.004, 6, 14), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 1, roughness: 0.3 })); mr.rotation.x = Math.PI / 2; mr.position.y = 0.075; mic.add(mr); P.mic = mic;
  }
  const hand = h.bones.handR;
  P.camera.position.set(-0.02, -0.09, 0.07); P.camera.rotation.set(-0.3, 0, 0);
  P.phone.position.set(0, -0.09, 0.035); P.phone.rotation.set(-0.2, Math.PI, 0);
  P.mic.position.set(0, -0.07, 0.03); P.mic.rotation.set(-0.2, 0, 0);
  hand.add(P.camera); hand.add(P.phone); hand.add(P.mic);
  refreshHeldProps();
  for (const o of [P.camera, P.phone, P.mic]) { o.traverse(m => { if (m.isMesh) m.castShadow = true; }); o.userData.procLocal = null; }
  peopleJay();
}
function refreshHeldProps() {
  const P = player.props, g = player.gear; if (!P.camera) return;
  P.camera.visible = g === 1 && !PHOTO.active; P.phone.visible = g === 2 || G.ui === 'phone'; P.mic.visible = g === 3 || (DJ.active && DJ.mic);
  if (player.h) player.h.anim.upper = G.ui === 'phone' ? 'phone' : g === 1 ? 'camera' : g === 2 ? 'phone' : g === 3 ? 'mic' : null;
}
function onPlayerStep(sp) { AUDIO.footstep(player.surface, clamp(sp / 7, 0.35, 1)); }
function placePlayerMesh() { const m = player.h.mesh; m.position.copy(player.pos); m.rotation.set(0, player.yaw, 0); }

/** On-foot controller: camera-relative movement, sprint, jump/vault, collisions, water. */
function updatePlayerFoot(dt) {
  const mv = INPUT.move, h = player.h;
  let mx = mv.x, my = mv.y; const mag = Math.min(1, Math.hypot(mx, my));
  if (G.ui === 'phone' || PHOTO.active) { mx *= 0.4; my *= 0.4; }
  const cy = CAM.yaw, fx = Math.sin(cy), fz = Math.cos(cy), rx = -Math.cos(cy), rz = Math.sin(cy);
  let wx = fx * my + rx * mx, wz = fz * my + rz * mx; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  const wantSprint = INPUT.sprint && player.stamina > 2 && mag > 0.5 && !PHOTO.active;
  player.sprinting = wantSprint;
  const gi0 = groundInfo(player.pos.x, player.pos.z, player.pos.y);
  const wade = gi0.s === 'pool' || (gi0.s === 'sand' && gi0.y < WATER_Y);
  let speed = (wantSprint ? 7.3 : IS_TOUCH && mag < 0.6 ? 1.6 : 3.3) * (wade ? 0.5 : 1);
  const acc = player.onGround ? 11 : 2.5;
  player.vel.x = damp(player.vel.x, wx * speed, acc, dt); player.vel.z = damp(player.vel.z, wz * speed, acc, dt);
  if (CAM.mode === 'first' || PHOTO.active) player.yaw = cy;
  else if (wl > 0.1) player.yaw = dampAngle(player.yaw, Math.atan2(wx, wz), 11, dt);
  if (INPUT.pressed('Space') && player.onGround && !PHOTO.active) { player.vel.y = 5.4; player.onGround = false; AUDIO.whoosh(0.3); }
  player.vel.y -= 18 * dt;
  let nx = player.pos.x + player.vel.x * dt, nz = player.pos.z + player.vel.z * dt, ny = player.pos.y + player.vel.y * dt;
  const r = collideCircle(nx, nz, 0.36, ny + 0.25, ny + 1.75, M_FOOT); nx = r.x; nz = r.z;
  if (r.hit && wantSprint && r.tag === 'building' && Math.random() < 0.02) speak(mpick(['Watch the wall, Jay.', 'Ouch — fresh kicks!']));
  // vehicles push Jay (and can knock him down)
  for (const v of VEHICLES) {
    if (!v.active || v === player.car) continue; const dx = nx - v.pos.x, dz = nz - v.pos.z; if (dx * dx + dz * dz > 49) continue;
    const res = vehiclePointPush(v, nx, nz, 0.36); if (!res) continue;
    nx = res.x; nz = res.z; const rel = Math.abs(v.speed);
    if (rel > 7 && player.mode === 'foot' && !v.isBoat) knockPlayer(Math.min(45, rel * 2), v);
  }
  for (const n of NPCS) { if (!n.active) continue; const dx = nx - n.pos.x, dz = nz - n.pos.z, d2 = dx * dx + dz * dz; if (d2 < 0.5 && d2 > 1e-6) { const d = Math.sqrt(d2), p = (0.71 - d) * 0.5; nx += dx / d * p; nz += dz / d * p; n.pos.x -= dx / d * p; n.pos.z -= dz / d * p; } }
  kickProps(nx, nz, player.vel, wantSprint ? 1 : 0.4, 0.4);
  const gi = groundInfo(nx, nz, player.pos.y);
  if (gi.water) {
    if (ny < WATER_Y + 0.3) { player.pos.set(nx, ny, nz); splash(nx, WATER_Y, nz, 1); return respawnFromWater(); }
    player.onGround = false;
  } else if (ny <= gi.y + 0.02 || (player.onGround && ny - gi.y < 0.45 && player.vel.y <= 0.01)) {
    if (!player.onGround && player.vel.y < -6) AUDIO.footstep(gi.s, 1);
    ny = gi.y; player.vel.y = 0; player.onGround = true;
  } else player.onGround = false;
  player.pos.set(nx, ny, nz); player.surface = gi.water ? 'water' : gi.s;
  if (wade && Math.hypot(player.vel.x, player.vel.z) > 1 && Math.random() < dt * 4) splash(nx, gi.s === 'pool' ? -0.2 : WATER_Y, nz, 0.3);
  // stamina
  player.stamina = clamp(player.stamina + (wantSprint ? -13 : 9) * dt, 0, 100);
  if (player.health < 100) player.health = Math.min(100, player.health + dt * 0.8);
  // safe-ground breadcrumb for water respawn
  player.safeT += dt; if (player.safeT > 0.5 && player.onGround && !gi.water && gi.s !== 'pool' && gi.y > WATER_Y + 0.5) { player.safeT = 0; player.lastSafe.copy(player.pos); }
  h.anim.mode = 'loco'; h.anim.speed = Math.hypot(player.vel.x, player.vel.z); h.anim.air = !player.onGround; h.anim.wade = wade;
  placePlayerMesh();
}
function respawnFromWater() {
  if (player.mode === 'respawn') return;
  player.mode = 'respawn'; AUDIO.splash(1);
  fadeOut(() => {
    player.pos.copy(player.lastSafe); player.vel.set(0, 0, 0); player.mode = 'foot'; placePlayerMesh(); CAM.snap = true;
    notify('Bay City', mpick(["Jay doesn't swim in fresh kicks. Back on dry land.", 'Saltwater + suede = no. Back to shore.', 'The Gulf will have to wait — back on land.']));
    fadeIn();
  });
}
function knockPlayer(dmg, src) {
  if (player.mode !== 'foot') return;
  player.mode = 'knocked'; player.knockT = 0; player.health -= dmg; AUDIO.thud(1); shake(0.5);
  if (src) { const dx = player.pos.x - src.pos.x, dz = player.pos.z - src.pos.z, d = Math.hypot(dx, dz) || 1; player.vel.set(dx / d * 6, 3, dz / d * 6); }
  if (player.health <= 0) { player.health = 0; setTimeout(() => { bigMessage('KNOCKED OUT', 'Patched up at Tampa General · −$100', '#ff5a5a'); G.money = Math.max(0, G.money - 100); fadeOut(() => { player.health = 100; teleportPlayer(SPOTS.spawn.x, SPOTS.spawn.z, SPOTS.spawn.yaw); player.mode = 'foot'; fadeIn(); }); }, 900); }
}
function updatePlayerKnocked(dt) {
  player.knockT += dt; const m = player.h.mesh, k = player.knockT;
  player.vel.y -= 18 * dt; player.pos.addScaledVector(player.vel, dt); const gy = groundInfo(player.pos.x, player.pos.z, player.pos.y + 0.2).y; if (player.pos.y < gy) { player.pos.y = gy; player.vel.set(player.vel.x * 0.85, 0, player.vel.z * 0.85); }
  const r = collideCircle(player.pos.x, player.pos.z, 0.4, player.pos.y, player.pos.y + 1, M_FOOT); player.pos.x = r.x; player.pos.z = r.z;
  const fall = k < 2 ? smooth(0, 0.35, k) : 1 - smooth(2, 2.6, k);
  player.h.anim.mode = fall > 0.5 ? 'knocked' : 'loco'; player.h.anim.speed = 0;
  m.position.set(player.pos.x, player.pos.y + fall * 0.15, player.pos.z); m.rotation.set(-fall * Math.PI / 2, player.yaw, 0, 'YXZ');
  if (k > 2.7 && player.health > 0) { player.mode = 'foot'; m.rotation.set(0, player.yaw, 0); }
}
function teleportPlayer(x, z, yaw = player.yaw, y) { player.pos.set(x, y ?? groundY(x, z), z); player.vel.set(0, 0, 0); player.yaw = yaw; CAM.yaw = yaw; CAM.snap = true; placePlayerMesh(); }
function sitOn(seat) {
  if (seat.occupied && seat.occupied !== player) { speakNPC(seat.occupied, mpick(["This seat's taken, TILEO!", 'Find your own spot, Jay 😅'])); return; }
  player.mode = 'sit'; player.seat = seat; seat.occupied = player;
  player.pos.set(seat.x, seat.y, seat.z); player.yaw = seat.yaw; player.vel.set(0, 0, 0);
  const a = player.h.anim; a.mode = seat.kind === 'lounger' ? 'lounge' : seat.kind === 'stool' ? 'stool' : seat.kind === 'dance' ? 'dance' : 'sit'; a.sitH = 0.08; if (seat.kind === 'dance') { a.style = (Math.random() * 3) | 0; a.intensity = 1; player.danceT = 0; }
  const m = player.h.mesh; m.position.set(seat.x, seat.y - (seat.kind === 'dance' ? 0 : 0.08), seat.z); m.rotation.set(0, seat.yaw, 0);
  if (typeof onSitDown === 'function') onSitDown(seat);
  AUDIO.thud(0.25);
}
function standUp() {
  const s = player.seat; if (s) s.occupied = null; player.seat = null; player.mode = 'foot';
  const st = s && s.kind === 'dance' && s.y > 0.5 ? 1.1 : 0.8, nx = s && s.exit ? s.exit.x : player.pos.x + Math.sin(player.yaw) * st, nz = s && s.exit ? s.exit.z : player.pos.z + Math.cos(player.yaw) * st;   // exit: seats you can't step down from (stadium stands)
  player.pos.set(nx, groundInfo(nx, nz, s && s.exit ? (s.exit.y ?? 0) : s ? s.y : player.pos.y).y, nz); player.h.anim.mode = 'loco'; placePlayerMesh();
}
function updatePlayerSit(dt) { if (typeof lifeSit === 'function') lifeSit(dt, player.seat); if (player.stamina < 100) player.stamina = Math.min(100, player.stamina + 20 * dt); if (player.health < 100) player.health = Math.min(100, player.health + 2 * dt); }

/* =====================================================================================
   10. NPC ECOSYSTEM — pedestrians, clubgoers, tourists, performers, dancers
   ===================================================================================== */
const NPCS = [];
const FIRST = ['Marcus', 'Keisha', 'Diego', 'Brianna', 'Tyrell', 'Sofia', 'Jamal', 'Ashley', 'Carlos', 'Destiny', 'Andre', 'Mia', 'Xavier', 'Jasmine', 'Luis', 'Taylor', 'Kevin', 'Aaliyah', 'Ryan', 'Gabriela', 'Darnell', 'Emily', 'Hector', 'Nia'];
const LINES = {
  commuter: ['Running late for a meeting on Franklin St.', 'Yo, aren’t you DJ TILEO?', 'Traffic on the Howard Frankland is crazy today.', 'Love the Riverwalk at lunch.', 'My boss booked Visuals by Ja-Rell for our headshots!'],
  tourist: ['Is this the way to Clearwater Beach?', 'Can you take our picture? …Oh wait, you’re famous!', 'First time in Tampa — the sunsets are unreal!', 'Where can I get a real Cuban sandwich?', 'We’re going to The Hollander tonight!'],
  clubgoer: ['TILEO! Are you spinning tonight?!', 'Showbar is packed already.', 'Ybor on a Friday hits different.', 'Your last set at Coyote Ugly was legendary!', 'Can I get a selfie, DJ TILEO?'],
  beach: ['Water’s perfect today.', 'Did you see the dolphins by the pier?', 'Reapply that sunscreen, Jay!', 'Pool party at The Hollander later?'],
  dancer: ['THIS BEAT THOUGH!', 'Drop the bass, TILEO!', 'Turn it up!', 'Best night ever!'],
  performer: ['Tips appreciated, superstar!', 'Wanna jam, TILEO?'],
  model: ['Ready when you are, Jay!', 'Golden hour is my angle.', 'Make sure you get the car in frame!'],
  showgirl: ['Hey DJ TILEO! Here for the show?', 'Tip the stage, superstar!', 'You spinning here tonight, Jay?', 'Your last mix is on my playlist!', 'VIP booth’s open, baby.']
};
const NPC_COLORS = ['#e63946', '#f4a261', '#2a9d8f', '#264653', '#e9c46a', '#8338ec', '#ff006e', '#3a86ff', '#fb5607', '#06d6a0', '#ffffff', '#111111', '#7f5539', '#ffb4a2', '#9d4edd', '#00b4d8'];
function npcLook(type) {
  const f = Math.random() < 0.5, skin = mpick(SKIN_TONES), hair = mpick(HAIR_COLS), c1 = mpick(NPC_COLORS), c2 = mpick(NPC_COLORS);
  const L = { skin, hair, female: f, build: f ? rrM(0.88, 0.98) : rrM(0.95, 1.1), height: f ? rrM(0.92, 1.0) : rrM(0.97, 1.06), beard: !f && Math.random() < 0.35,
    hairStyle: f ? mpick(['long', 'bun', 'ponytail', 'afro', 'locs']) : mpick(['fade', 'short', 'bald', 'afro', 'locs', 'fade']), shades: Math.random() < 0.25, chain: Math.random() < 0.2, watch: Math.random() < 0.3, earrings: f && Math.random() < 0.6 };
  if (type === 'commuter') { L.top = { type: f && Math.random() < 0.4 ? 'suitshirt' : 'blazer', color: mpick(['#1d2b3a', '#2b2b2b', '#3d3d45', '#5a5a66', '#1a1a1a']), inner: mpick(['#ffffff', '#cfe3ff', '#f7d6e0']), accent: '#fff' }; L.bottom = { type: f && Math.random() < 0.4 ? 'skirt' : 'pants', color: mpick(['#1d2b3a', '#2b2b2b', '#4a4a52']) }; L.shoes = { color: '#111', sole: '#222' }; L.held = Math.random() < 0.5 ? 'briefcase' : null; L.shades = Math.random() < 0.15; }
  else if (type === 'tourist' || type === 'beach') { L.top = { type: Math.random() < 0.5 ? 'tank' : 'tee', color: c1, accent: Math.random() < 0.5 ? c2 : null }; L.bottom = { type: type === 'beach' && Math.random() < 0.5 ? 'swim' : 'shorts', color: mpick(['#f2f2f2', '#2a9d8f', '#e9c46a', '#3a86ff', '#c2a175', '#264653']) }; L.shoes = { color: mpick(['#111', '#fff', '#e76f51']), sole: '#fff', slides: Math.random() < 0.6 }; L.hat = Math.random() < 0.5 ? { type: f ? 'sun' : mpick(['cap', 'bucket']), color: mpick(['#f4e3c1', '#ffffff', '#e63946', '#264653']), backwards: Math.random() < 0.3 } : null; L.shades = Math.random() < 0.6; if (f && Math.random() < 0.3) { L.bottom = { type: 'dress' }; L.top = { type: 'tank', color: c1 }; } if (Math.random() < 0.3) { L.held = 'bag'; L.bagColor = mpick(['#b5651d', '#f4e3c1', '#e63946']); } }
  else if (type === 'clubgoer' || type === 'dancer') { if (f) { L.top = { type: 'tank', color: mpick(['#ff006e', '#8338ec', '#111111', '#ffd166', '#e63946', '#c0c0c0']) }; L.bottom = Math.random() < 0.6 ? { type: 'dress' } : { type: 'skirt', color: '#111' }; } else { L.top = { type: mpick(['tee', 'polo', 'blazer']), color: mpick(['#111111', '#ffffff', '#8338ec', '#264653', '#7f5539']), inner: '#fff', accent: mpick(['#ffd166', null]) }; L.bottom = { type: 'pants', color: mpick(['#111', '#2b2b2b', '#264653', '#c2a175']) }; } L.shoes = { color: mpick(['#111', '#fff']), sole: mpick(['#fff', '#111']) }; L.chain = Math.random() < 0.5; L.hat = !f && Math.random() < 0.3 ? { type: 'cap', color: mpick(['#111', '#e63946', '#fff']), backwards: Math.random() < 0.5 } : null; }
  else if (type === 'performer') { L.top = { type: 'hoodie', color: mpick(['#e63946', '#3a86ff', '#ffd166']) }; L.bottom = { type: 'pants', color: '#222' }; L.shoes = { color: '#fff', sole: '#fff', accent: '#e63946' }; L.hat = { type: 'cap', color: '#111', backwards: true }; L.female = false; L.beard = false; }
  else if (type === 'showgirl') { const col = mpick(['#111111', '#c8102e', '#ff2d95', '#ffffff', '#7a3cff', '#19d3ff', '#d4a017']); L.female = true; L.top = { type: 'tank', color: col }; L.bottom = { type: 'swim', color: col }; L.shoes = { color: col, sole: '#111' }; L.hairStyle = mpick(['long', 'ponytail', 'long', 'bun']); L.earrings = true; L.shades = false; L.chain = Math.random() < 0.3; L.build = 0.9; L.height = rrM(0.97, 1.02); }
  else if (type === 'model') { L.female = true; L.top = { type: 'tank', color: '#f4f1ea' }; L.bottom = { type: 'dress', long: true }; L.shoes = { color: '#d4a017', sole: '#111' }; L.hairStyle = 'long'; L.shades = false; L.earrings = true; L.chain = true; L.build = 0.9; L.height = 1.0; }
  else { L.top = { type: mpick(['tee', 'polo', 'tank', 'hoodie']), color: c1, accent: Math.random() < 0.4 ? c2 : null }; L.bottom = { type: mpick(['shorts', 'pants']), color: mpick(['#264653', '#c2a175', '#2b2b2b', '#3a5a7a']) }; L.shoes = { color: mpick(['#111', '#fff', '#e63946']), sole: '#fff' }; L.hat = Math.random() < 0.3 ? { type: 'cap', color: c2, backwards: Math.random() < 0.4 } : null; }
  if (L.female) L.beard = false;
  return L;
}
function rrM(a, b) { return a + (b - a) * Math.random(); }
function spawnNPC(type, x, z, behavior) {
  const h = createHumanoid(npcLook(type)); scene.add(h.mesh);
  const n = { h, type, name: mpick(FIRST), pos: new THREE.Vector3(x, groundY(x, z), z), yaw: Math.random() * TAU, vel: new THREE.Vector2(), speed: rrM(1.1, 1.55),
    state: 'walk', stateT: 0, beh: behavior, idx: 0, dir: 1, target: null, active: true, visible: true, talkT: 0, bubbleCool: 0, knockT: 0, seat: null, lod: 0, stuckT: 0, homeX: x, homeZ: z };
  if (behavior.type === 'loop' || behavior.type === 'line') { let best = 0, bd = 1e9; behavior.pts.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = i; } }); n.idx = best; n.dir = Math.random() < 0.5 ? 1 : -1; if (behavior.type === 'line') n.dir = 1; }
  if (behavior.type === 'dance') { n.state = 'dance'; h.anim.style = Math.floor(Math.random() * 3); }
  if (behavior.type === 'perform') n.state = behavior.anim;
  if (behavior.type === 'pole') { n.state = 'pole'; n.poleA = Math.random() * TAU; n.poleSpin = 0; n.pos.set(behavior.cx + Math.sin(n.poleA) * behavior.r, behavior.y, behavior.cz + Math.cos(n.poleA) * behavior.r); n.yaw = n.poleA - Math.PI / 2; }
  if (behavior.type === 'pose') { n.state = 'pose'; n.yaw = behavior.yaw; }
  if (behavior.type === 'watch') { n.state = 'idle'; n.yaw = Math.atan2(behavior.fx - x, behavior.fz - z); }
  if (behavior.type === 'sitter') { n.seat = behavior.seat; behavior.seat.occupied = n; n.state = 'sit'; n.pos.set(n.seat.x, n.seat.y, n.seat.z); n.yaw = n.seat.yaw; }
  if (behavior.yaw !== undefined && behavior.type !== 'pose') n.yaw = behavior.yaw;
  if (behavior.y !== undefined) n.pos.y = behavior.y;
  if (behavior.club && behavior.club.rect) n.inside = behavior.club;
  NPCS.push(n); if (PEOPLE.ready) peopleAssign(n); return n;
}
function blockRing(xa, xb, za, zb, off = 9.2) { return [[xa + off, za + off], [xb - off, za + off], [xb - off, zb - off], [xa + off, zb - off]]; }
function spawnAllNPCs() {
  // downtown commuters looping their block sidewalks
  const dtBlocks = [[200, 300, -300, -200], [300, 400, -200, -100], [300, 400, 0, 100], [400, 500, -100, 0], [200, 300, 100, 200], [300, 400, -100, 0], [400, 500, 100, 200], [200, 300, 0, 100], [500, 600, 0, 100], [600, 700, 100, 200], [300, 400, 200, 300]];
  dtBlocks.forEach(([a, b, c, d], i) => { const pts = blockRing(a, b, c, d); const p = pts[i % 4]; spawnNPC(i % 3 === 0 ? 'local' : 'commuter', p[0], p[1], { type: 'loop', pts }); });
  // Riverwalk strollers
  for (let i = 0; i < 6; i++) spawnNPC(i % 2 ? 'local' : 'tourist', 184.5, -380 + i * 140, { type: 'line', pts: [[184.5, -400], [184.5, 380]], pingpong: true });
  // Ybor clubgoers along 7th Ave
  const ybLines = []; for (const xa of [412, 512, 612, 712, 812]) for (const z of [-207.7, -192.3]) ybLines.push([[xa, z], [xa + 76, z]]);
  ybLines.push([[641, -214], [659, -255]], [[405, -276], [895, -276]], [[848, -300], [886, -300]]);
  for (let i = 0; i < 16; i++) { const L = ybLines[i % ybLines.length]; spawnNPC('clubgoer', lerp(L[0][0], L[1][0], Math.random()), L[0][1], { type: 'line', pts: L, pingpong: true }); }
  // club crowds + pool party dancers
  for (const c of INTERIORS) if (c.crowd) { const n = c.nCrowd ?? (c.id === 'hollander' ? 7 : 5); for (let i = 0; i < n; i++) { const x = rrM(c.crowd.x0, c.crowd.x1), z = rrM(c.crowd.z0, c.crowd.z1); spawnNPC(c.id === 'hollander' ? 'beach' : 'dancer', x, z, { type: 'dance', club: c, yaw: Math.atan2(c.standX - x, c.standZ - z), y: c.crowd.y }); } }
  // Ybor venue staff, bar-top dancers, rollers + a few bar patrons
  for (const q of YB.npcs) spawnNPC(q.t, q.x, q.z, { ...q.b, y: q.y });
  const ybSeats = SEATS.filter(s => s.yb && !s.occupied); for (let i = 0; i < 14 && ybSeats.length; i++) { const s = ybSeats.splice(Math.floor(Math.random() * ybSeats.length), 1)[0]; spawnNPC(mpick(['clubgoer', 'local', 'tourist']), s.x, s.z, { type: 'sitter', seat: s }); }
  // beach tourists wandering the sand
  for (let i = 0; i < 9; i++) { const z = -380 + i * 95; spawnNPC(i % 3 ? 'beach' : 'tourist', -850 - Math.random() * 25, z, { type: 'wander', area: { x0: -888, x1: -832, z0: z - 50, z1: z + 50 } }); }
  // Clearwater / St. Pete strollers
  for (const blk of [[-740, -650, -150, 0], [-740, -650, 150, 300], [-650, -560, -300, -150]]) { const pts = blockRing(...blk); spawnNPC('tourist', pts[0][0], pts[0][1], { type: 'loop', pts }); }
  // pier fishermen-ish wanderers
  spawnNPC('local', -960, -100, { type: 'wander', area: { x0: -1050, x1: -890, z0: -104, z1: -96 } });
  // street performers + watchers
  const br = SPOTS.performerRiver; spawnNPC('performer', 179.2, br.z, { type: 'perform', anim: 'breakdance', yaw: Math.PI / 2 });
  for (let i = 0; i < 3; i++) spawnNPC('tourist', 181.8 + (i % 2) * 0.6, br.z - 2 + i * 2, { type: 'watch', fx: 179.2, fz: br.z });
  spawnNPC('performer', 591, -191.4, { type: 'perform', anim: 'drum', yaw: Math.PI, drummer: true });
  spawnNPC('clubgoer', 589.5, -194.2, { type: 'watch', fx: 591, fz: -191.4 });
  // golden-hour model at the Causeway overlook
  WORLD.model = spawnNPC('model', SPOTS.photoshoot.x + 3, SPOTS.photoshoot.z, { type: 'pose', yaw: Math.PI / 2 });
  // a few sitters on benches / loungers
  const freeSeats = SEATS.filter(s => (s.kind === 'bench' || s.kind === 'lounger') && !s.occupied);
  for (let i = 0; i < 6 && freeSeats.length; i++) { const s = freeSeats.splice(Math.floor(Math.random() * freeSeats.length), 1)[0]; spawnNPC(s.kind === 'lounger' ? 'beach' : 'local', s.x, s.z, { type: 'sitter', seat: s }); }
}
/** NPC brain: path following, idling, reactions (look, flee, cower, cheer), separation. */
function updateNPCs(dt) {
  const P = player.pos, pc = player.car;
  for (const n of NPCS) {
    if (n.riding || n.offstage) { n.h.mesh.visible = false; continue; }   // offstage: venue crowds that only show up for events
    const dx = n.pos.x - P.x, dz = n.pos.z - P.z, d2 = dx * dx + dz * dz;
    let lod = d2 > 230 * 230 ? 2 : d2 > 95 * 95 ? 1 : 0;
    if ((n.inside || n.seat && n.seat.yb || n.beh.type === 'staff') && d2 > 60 * 60) lod = 2;
    n.h.mesh.visible = lod < 2; n.h.mesh.castShadow = lod === 0;
    if (lod === 2 && (G.frame + NPCS.indexOf(n)) % 10) continue;
    const ndt = lod === 2 ? dt * 10 : dt;
    n.stateT += ndt; n.bubbleCool -= ndt;
    const a = n.h.anim; let moveSpeed = 0, faceYaw = n.yaw;
    // ---- danger check: speeding vehicle approaching
    if (n.state !== 'knocked' && n.state !== 'flee' && n.state !== 'cower') {
      for (const v of [pc, ...POLICE.chasers]) {
        if (!v || !v.active || Math.abs(v.speed) < 9) continue;
        const rx = n.pos.x - v.pos.x, rz = n.pos.z - v.pos.z, rd = Math.hypot(rx, rz); if (rd > 16) continue;
        const vx = Math.sin(v.yaw) * v.speed, vz = Math.cos(v.yaw) * v.speed, tc = (rx * vx + rz * vz) / (v.speed * v.speed);
        if (tc > 0 && tc < 1.6) { const cx = v.pos.x + vx * tc - n.pos.x, cz = v.pos.z + vz * tc - n.pos.z; if (cx * cx + cz * cz < 9) { n.state = 'flee'; n.stateT = 0; const side = (rx * vz - rz * vx) > 0 ? 1 : -1; n.fleeYaw = Math.atan2(-vz * side, vx * side); if (n.seat) { n.seat.occupied = null; n.seat = null; } if (n.bubbleCool < 0) { speakNPC(n, mpick(['WHOA!', 'Slow down!!', 'Are you crazy?!', 'AYO!'])); n.bubbleCool = 6; } break; } }
      }
    }
    switch (n.state) {
      case 'walk': {
        const B = n.beh;
        if (B.type === 'loop' || B.type === 'line') {
          const tp = B.pts[n.idx], tx = tp[0], tz = tp[1], ddx = tx - n.pos.x, ddz = tz - n.pos.z, dd = Math.hypot(ddx, ddz);
          if (dd < 0.8) { if (B.type === 'line') { if (n.idx + n.dir >= B.pts.length || n.idx + n.dir < 0) n.dir *= -1; n.idx += n.dir; } else n.idx = (n.idx + n.dir + B.pts.length) % B.pts.length; }
          faceYaw = Math.atan2(ddx, ddz); moveSpeed = n.speed;
          if (Math.random() < ndt * 0.04) { n.state = 'idle'; n.stateT = 0; n.idleFor = rrM(2, 5); a.upper = Math.random() < 0.5 ? 'phone' : null; }
        } else if (B.type === 'wander') {
          if (!n.target || Math.hypot(n.target[0] - n.pos.x, n.target[1] - n.pos.z) < 1) { if (n.target) { n.state = 'idle'; n.stateT = 0; n.idleFor = rrM(3, 9); } n.target = [rrM(B.area.x0, B.area.x1), rrM(B.area.z0, B.area.z1)]; }
          faceYaw = Math.atan2(n.target[0] - n.pos.x, n.target[1] - n.pos.z); moveSpeed = n.speed * 0.8;
        } else if (B.type === 'follow') {
          const C = player.car ? player.car.pos : P, fy = player.car ? player.car.yaw : player.yaw, back = 1.8 + n.follow * 1.1, side = (n.follow - 1) * 0.9, tx = C.x - Math.sin(fy) * back + Math.cos(fy) * side, tz = C.z - Math.cos(fy) * back - Math.sin(fy) * side, dd = Math.hypot(tx - n.pos.x, tz - n.pos.z);
          if (dd > 45) { const sp = safeFootSpot(tx, tz); n.pos.set(sp.x, sp.y ?? groundY(sp.x, sp.z), sp.z); } else if (dd > 0.8) { faceYaw = Math.atan2(tx - n.pos.x, tz - n.pos.z); moveSpeed = Math.min(6.2, dd * 1.5); }
        } else { n.state = 'idle'; }
        break;
      }
      case 'idle': { if (n.beh.type === 'watch') { faceYaw = Math.atan2(n.beh.fx - n.pos.x, n.beh.fz - n.pos.z); if (Math.random() < ndt * 0.2) { n.state = 'cheerShort'; n.stateT = 0; } }
        else if (n.stateT > (n.idleFor || 3)) { n.state = 'walk'; a.upper = null; } break; }
      case 'cheerShort': { if (n.stateT > 1.5) n.state = 'idle'; break; }
      case 'flee': { faceYaw = n.fleeYaw; moveSpeed = 5.8; if (n.stateT > 1.3) { n.state = 'cower'; n.stateT = 0; } break; }
      case 'cower': { if (n.stateT > 1.8) { n.state = n.beh.type === 'pole' ? 'pole' : n.beh.type === 'dance' ? 'dance' : n.beh.type === 'perform' ? n.beh.anim : n.beh.type === 'pose' ? 'pose' : 'walk'; n.stateT = 0; if (n.beh.type === 'sitter') n.state = 'walk', n.beh = { type: 'wander', area: { x0: n.pos.x - 15, x1: n.pos.x + 15, z0: n.pos.z - 15, z1: n.pos.z + 15 } }; } break; }
      case 'knocked': { n.vel.multiplyScalar(Math.exp(-3 * ndt)); n.pos.x += n.vel.x * ndt; n.pos.z += n.vel.y * ndt; if (pc && pc.active) { const res = vehiclePointPush(pc, n.pos.x, n.pos.z, 0.4); if (res) { n.pos.x = res.x; n.pos.z = res.z; } } { const r = collideCircle(n.pos.x, n.pos.z, 0.3, n.pos.y + 0.1, n.pos.y + 1, M_FOOT); n.pos.x = r.x; n.pos.z = r.z; const g = groundInfo(n.pos.x, n.pos.z); if (!g.water) n.pos.y = g.y; } if (n.stateT > 3.2) { n.state = 'walk'; n.stateT = 0; if (n.bubbleCool < 3) speakNPC(n, mpick(['Ugh… watch it!', 'My back!', 'Not cool, TILEO!'])); } break; }
      case 'talk': { faceYaw = Math.atan2(P.x - n.pos.x, P.z - n.pos.z); if (n.stateT > 4) { n.state = n.prevState || 'walk'; } break; }
      case 'dance': {
        const c = n.beh.club; if (!c) { n.state = 'walk'; break; } const active = DJ.active && DJ.club === c;
        faceYaw = Math.atan2(c.standX - n.pos.x, c.standZ - n.pos.z);
        const music = AUDIO.musicLevelAt ? AUDIO.musicLevelAt(n.pos) : 1;
        a.intensity = active ? 0.6 + DJ.hype / 100 : clamp(music, 0.25, 0.8);
        if (active && DJ.hype > 70 && Math.random() < ndt * 0.6) { n.state = 'cheerShort'; n.stateT = 0; n.beh.returnTo = 'dance'; }
        break;
      }
      case 'sit': { if (n.seat) faceYaw = n.seat.yaw; break; }
      case 'pole': {
        const B = n.beh, hype = DJ.active && DJ.club === B.club ? DJ.hype / 100 : 0;
        if (n.poleSpin > 0) n.poleSpin -= ndt; else if (Math.random() < ndt * (0.08 + hype * 0.25)) n.poleSpin = rrM(1.4, 2.2);
        const spin = n.poleSpin > 0; n.poleA -= (spin ? 3.3 : 0.5 + hype * 0.45) * ndt; /* clockwise: the pole stays at her right hand */ const r = spin ? B.r * 0.82 : B.r;
        n.pos.set(B.cx + Math.sin(n.poleA) * r, B.y, B.cz + Math.cos(n.poleA) * r); n.yaw = n.poleA - Math.PI / 2; faceYaw = n.yaw;
        a.poleSpin = spin ? 1 : 0; a.intensity = 1; break;
      }
    }
    if (n.state === 'cheerShort' && n.stateT > 1.4) n.state = n.beh.returnTo || (n.beh.type === 'pole' ? 'pole' : n.beh.type === 'watch' ? 'idle' : n.beh.type === 'dance' ? 'dance' : n.beh.type === 'pose' ? 'pose' : 'walk');
    // look at Jay when close
    if (d2 < 30 && n.state !== 'flee' && n.state !== 'knocked') { const want = Math.atan2(P.x - n.pos.x, P.z - n.pos.z); a.lookYaw = clamp(angDiff(n.yaw, want), -1.2, 1.2); if (n.bubbleCool < 0 && d2 < 12 && Math.random() < ndt * 0.15 && G.cinematic === false) { speakNPC(n, mpick(['Yo, DJ TILEO!', 'Is that Jay?!', 'Visuals by Ja-Rell! 📸', 'TILEO in the building!', 'Big fan, Jay!'])); n.bubbleCool = 30; } }
    else a.lookYaw *= 0.9;
    // movement + steering
    if (moveSpeed > 0) {
      n.yaw = dampAngle(n.yaw, faceYaw, 6, ndt);
      let vx = Math.sin(n.yaw) * moveSpeed, vz = Math.cos(n.yaw) * moveSpeed;
      // separation from other NPCs
      for (const o of NPCS) { if (o === n || !o.active) continue; const sx = n.pos.x - o.pos.x, sz = n.pos.z - o.pos.z, s2 = sx * sx + sz * sz; if (s2 < 1.0 && s2 > 1e-6) { const s = Math.sqrt(s2); vx += sx / s * (1 - s) * 2.5; vz += sz / s * (1 - s) * 2.5; } }
      if (pc && pc.active) { const res = vehiclePointPush(pc, n.pos.x + vx * ndt, n.pos.z + vz * ndt, 0.3); if (res) { vx = (res.x - n.pos.x) / ndt; vz = (res.z - n.pos.z) / ndt; } }
      let nx = n.pos.x + vx * ndt, nz = n.pos.z + vz * ndt;
      const r = collideCircle(nx, nz, 0.3, n.pos.y + 0.2, n.pos.y + 1.7, M_FOOT);
      if (r.hit) { n.stuckT += ndt; if (n.stuckT > 1.5) { n.yaw += Math.PI * 0.5; n.stuckT = 0; if (n.beh.type === 'loop' || n.beh.type === 'line') n.idx = (n.idx + n.dir + n.beh.pts.length) % n.beh.pts.length; } } else n.stuckT = Math.max(0, n.stuckT - ndt);
      nx = r.x; nz = r.z;
      const gi = groundInfo(nx, nz, n.pos.y); if (!gi.water && gi.s !== 'pool') { n.pos.set(nx, gi.y, nz); } else { n.yaw += Math.PI; }
    } else if (n.state !== 'sit') { n.yaw = dampAngle(n.yaw, faceYaw, 4, ndt); }
    // animation mode
    a.mode = n.state === 'pole' ? 'pole' : n.state === 'dance' ? 'dance' : n.state === 'cheerShort' ? 'cheer' : n.state === 'cower' ? 'cower' : n.state === 'knocked' ? 'knocked' : n.state === 'sit' ? (n.seat && n.seat.kind === 'lounger' ? 'lounge' : 'sit') : n.state === 'talk' ? 'talk' : n.state === 'pose' ? 'pose' : n.state === 'drum' ? 'drum' : n.state === 'breakdance' ? 'breakdance' : 'loco';
    a.speed = moveSpeed; a.air = false; if (n.state === 'cheerShort') a.intensity = 1;
    if (n.state === 'sit' && n.seat) a.sitH = 0.08;
    if (lod < 2) animateHumanoid(n.h, ndt, null);
    const m = n.h.mesh;
    if (n.state === 'sit' && n.seat) { m.position.set(n.seat.x, n.seat.y - 0.08, n.seat.z); m.rotation.set(0, n.seat.yaw, 0); }
    else if (n.state === 'knocked') { const k = smooth(0, 0.3, n.stateT) * (1 - smooth(2.6, 3.1, n.stateT)); m.position.set(n.pos.x, n.pos.y + k * 0.15, n.pos.z); m.rotation.set(-k * Math.PI / 2, n.yaw, 0, 'YXZ'); }
    else { m.position.copy(n.pos); m.rotation.set(0, n.yaw, 0); }
  }
}
function npcHitByCar(n, v) {
  if (n.state === 'knocked') return;
  if (n.seat) { n.seat.occupied = null; n.seat = null; }
  n.state = 'knocked'; n.stateT = 0; const sp = Math.abs(v.speed), fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = -fz, rz = fx;
  const side = ((n.pos.x - v.pos.x) * rx + (n.pos.z - v.pos.z) * rz) >= 0 ? 1 : -1;
  n.vel.set(fx * sp * 0.75 + rx * side * sp * 0.6, fz * sp * 0.75 + rz * side * sp * 0.6);
  AUDIO.thud(clamp(sp / 15, 0.3, 1));
  if (v === player.car) { addWanted(1, 'Pedestrian struck'); G.fame = Math.max(0, G.fame - 5); }
}
function speakNPC(n, text) { showBubble(n.h.mesh, text, 3.2, 2.05 * (n.h.look.height || 1)); }
function talkToNPC(n) {
  n.prevState = n.state === 'talk' ? 'walk' : n.state; n.state = 'talk'; n.stateT = 0;
  if (player.gear !== 3 && lifeTalk(n)) return;
  const lines = LINES[n.type] || LINES.tourist; speakNPC(n, mpick(lines));
  if (player.gear === 3) { G.fame += 1; AUDIO.cheer(0.4); }
}
