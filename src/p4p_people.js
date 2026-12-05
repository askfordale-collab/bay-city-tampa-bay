
/* =====================================================================================
   8b. REALISTIC PEOPLE — Microsoft Rocketbox avatars (MIT), driven by the procedural rig.
   The procedural humanoid keeps doing all the animation (walk, sit, drive, dance, DJ...);
   it is hidden and each frame its bone rotations are retargeted onto the realistic skeleton,
   which rides inside it (so parenting, seats, vehicles and visibility all keep working).
   ===================================================================================== */
const PEOPLE = { jay: null, cast: [], ready: false, loading: false, hide: null };
const RB_SRC = { pelvis: 'hips', spine: 'spine', spine2: 'chest', neck: 'neck', head: 'head',
  lupperarm: 'armL', lforearm: 'foreL', lhand: 'handL', rupperarm: 'armR', rforearm: 'foreR', rhand: 'handR',
  lthigh: 'thighL', lcalf: 'shinL', lfoot: 'footL', rthigh: 'thighR', rcalf: 'shinR', rfoot: 'footR' };
const RB_LIMB_CHILD = { lupperarm: 'lforearm', lforearm: 'lhand', rupperarm: 'rforearm', rforearm: 'rhand', lthigh: 'lcalf', lcalf: 'lfoot', rthigh: 'rcalf', rcalf: 'rfoot' };
const RB_SRC_ORDER = [['hips', null], ['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck'], ['armL', 'chest'], ['foreL', 'armL'], ['handL', 'foreL'],
  ['armR', 'chest'], ['foreR', 'armR'], ['handR', 'foreR'], ['thighL', 'hips'], ['shinL', 'thighL'], ['footL', 'shinL'], ['thighR', 'hips'], ['shinR', 'thighR'], ['footR', 'shinR']];
const PROC_HIPS_Y = 0.98;
const _pq = new THREE.Quaternion(), _pq2 = new THREE.Quaternion(), _pv = new THREE.Vector3(), _pv2 = new THREE.Vector3();
const rbKey = n => (n || '').replace(/^bip01/i, '').replace(/[^a-z0-9]/gi, '').toLowerCase();

/** Measure a loaded avatar once: joint order, rest pose, alignment of its A-pose to the procedural rest pose. */
function peoplePrepare(gltf, file) {
  const scene = gltf.scene || gltf.scenes[0]; const skinned = []; let rbExtras = null;
  scene.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); if (o.userData && o.userData.rb) rbExtras = o.userData.rb; });
  if (!skinned.length) throw new Error('no skinned mesh in ' + file);
  for (const m of skinned) if (m.material && m.material.name === 'hair') peopleFixHair(m);
  const bones = skinned[0].skeleton.bones, n = bones.length, idx = {};
  bones.forEach((b, i) => { idx[rbKey(b.name)] = i; });
  for (const k of Object.keys(RB_SRC)) if (idx[k] === undefined) throw new Error(`${file}: no ${k} bone`);
  const par = bones.map(b => bones.indexOf(b.parent));
  const order = [], seen = new Set(), visit = i => { if (seen.has(i)) return; if (par[i] >= 0) visit(par[i]); seen.add(i); order.push(i); };
  for (let i = 0; i < n; i++) visit(i);
  // rest pose in model space (the avatar root has no transform)
  const rq = bones.map(() => new THREE.Quaternion()), rp = bones.map(() => new THREE.Vector3());
  for (const i of order) { const b = bones[i], p = par[i];
    if (p < 0) { rq[i].copy(b.quaternion); rp[i].copy(b.position); }
    else { rq[i].multiplyQuaternions(rq[p], b.quaternion); rp[i].copy(b.position).applyQuaternion(rq[p]).add(rp[p]); } }
  // alignment: rotate each limb's rest direction onto the procedural rig's (all limbs hang straight down at rest)
  const A = bones.map(() => new THREE.Quaternion()), down = new THREE.Vector3(0, -1, 0);
  for (const i of order) {
    const k = rbKey(bones[i].name), p = par[i];
    if (p < 0 || /^(pelvis|spine\d?|neck|head)$/.test(k)) A[i].identity();   // torso: both rigs stand upright
    else A[i].copy(A[p]);                                                   // hands follow forearms, feet follow calves, arms follow clavicles
    if (RB_LIMB_CHILD[k]) {                                                 // limbs: swing the A-pose limb to hang straight down
      const c = idx[RB_LIMB_CHILD[k]]; const dir = _pv.copy(rp[c]).sub(rp[i]).normalize().applyQuaternion(A[i]);
      A[i].premultiply(_pq.setFromUnitVectors(dir, down));
    }
  }
  const B = bones.map((b, i) => new THREE.Quaternion().multiplyQuaternions(A[i], rq[i]));
  const srcOf = bones.map(b => RB_SRC[rbKey(b.name)] || null);
  const pelvis = idx.pelvis, headIdx = idx.head;
  const t = { file, scene, skinned, bones, n, idx, par, order, rq, rp, B, srcOf, pelvis, headIdx, chestIdx: idx.spine2, handR: idx.rhand,
    ky: rp[pelvis].y / PROC_HIPS_Y, height: 0, rb: rbExtras || {} };
  let top = 0; const pos = skinned[0].geometry.attributes.position; for (let i = 0; i < pos.count; i += 7) top = Math.max(top, pos.getY ? pos.getY(i) : pos.array[i * 3 + 1]);
  t.height = top;
  return t;
}

/** Clone an avatar: new bones + skinned meshes sharing geometry, materials and bone inverses. */
function peopleClone(t) {
  const map = new Map();
  const cloneNode = o => {
    const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, (t.matMap && t.matMap.get(o.material)) || o.material) : o.isBone ? new THREE.Bone() : o.isMesh ? new THREE.Mesh(o.geometry, o.material) : new THREE.Group();
    c.name = o.name; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); map.set(o, c);
    for (const ch of o.children) c.add(cloneNode(ch)); return c;
  };
  const root = cloneNode(t.scene), bones = t.bones.map(b => map.get(b)), meshes = [];
  const skel = new THREE.Skeleton(bones, t.skinned[0].skeleton.boneInverses);
  for (const m of t.skinned) { const c = map.get(m); c.bind(skel, m.bindMatrix); c.castShadow = true; c.receiveShadow = true;
    c.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.5); c.frustumCulled = true; meshes.push(c); }
  return { root, bones, meshes };
}

/** Retarget: realistic bone world rotation = procedural bone world rotation · alignment · realistic rest. */
function peopleDrive(h) {
  const R = h.real; if (!R) return; const t = R.t, b = h.bones, S = R.sq, W = R.w;
  for (const [k, p] of RB_SRC_ORDER) { if (p) S[k].multiplyQuaternions(S[p], b[k].quaternion); else S[k].copy(b[k].quaternion); }
  for (const i of t.order) {
    const bone = R.bones[i], p = t.par[i], s = t.srcOf[i];
    if (s) { W[i].multiplyQuaternions(S[s], t.B[i]); if (p >= 0) bone.quaternion.copy(_pq.copy(W[p]).invert()).multiply(W[i]); else bone.quaternion.copy(W[i]); }
    else if (p >= 0) W[i].multiplyQuaternions(W[p], bone.quaternion); else W[i].copy(bone.quaternion);
  }
  const hp = b.hips.position; R.bones[t.pelvis].position.set(hp.x, hp.y * t.ky, hp.z);
  R.bones[t.headIdx].scale.copy(b.head.scale);                         // first-person hides the head
  let cs = h.mesh.castShadow; if (cs && !R.jay && camera) { const p = h.mesh.position, c = camera.position; cs = (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < 2025; }   // shadows within ~45 m
  for (const m of R.meshes) m.castShadow = cs;
}

function peopleHideMat() { return PEOPLE.hide ||= new THREE.MeshBasicMaterial({ visible: false }); }
function peopleAttach(h, t, opts = {}) {
  peopleDetach(h); if (!t) return;
  const inst = peopleClone(t);
  h.real = { t, ...inst, sq: Object.fromEntries(RB_SRC_ORDER.map(([k]) => [k, new THREE.Quaternion()])), w: t.bones.map(() => new THREE.Quaternion()), acc: [], mat: h.mesh.material, jay: !!opts.jay };
  h.mesh.add(inst.root); h.mesh.material = [peopleHideMat(), peopleHideMat()];
  if (opts.jay) peopleJayGear(h);
  if (t.heels && !opts.noShoes) peopleHeels(h);
  peopleDrive(h);
}
function peopleDetach(h) {
  const R = h && h.real; if (!R) return;
  if (R.jay) peopleJayProps(h, false);
  R.root.removeFromParent(); h.mesh.material = R.mat; h.real = null;
}

/* ---------- Jay: cap / bucket hat, shades and chain on the realistic head; held gear in the realistic hand ---------- */
function peopleAccMat(c, metal) { return new THREE.MeshStandardMaterial({ color: c, roughness: metal ? 0.3 : 0.75, metalness: metal ? 1 : 0 }); }
function peopleAttachRest(R, boneIdx, obj) { // obj is placed in the avatar's rest (model) space: convert to bone-local and attach
  const t = R.t, qi = _pq.copy(t.rq[boneIdx]).invert();
  obj.position.sub(t.rp[boneIdx]).applyQuaternion(qi); obj.quaternion.premultiply(qi);
  R.bones[boneIdx].add(obj); R.acc.push(obj); obj.traverse(m => { if (m.isMesh) m.castShadow = true; });
}
/** Face / neck / chest landmarks measured from the avatar's own mesh (rest pose, model space), cached per avatar. */
function peopleLandmarks(t) {
  if (t.lm) return t.lm;
  const rb = t.rb, eyes = rb.eyes || [0, t.height - 0.17, 0.09], np = t.rp[t.idx.neck];
  const prim = re => t.skinned.find(m => re.test((m.material && m.material.name) || '')) || t.skinned[0];
  const each = (m, fn) => { const P = m.geometry.attributes.position.array, ix = m.geometry.index ? m.geometry.index.array : null, seen = new Uint8Array(P.length / 3);
    const go = i => { if (seen[i]) return; seen[i] = 1; fn(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); };
    if (ix) for (let k = 0; k < ix.length; k++) go(ix[k]); else for (let i = 0; i < P.length / 3; i++) go(i); };
  let faceZ = eyes[2] + 0.012, faceHalfW = 0.072, chestZ = np.z + 0.09, neckHalfW = 0.06;
  each(prim(/head/), (x, y, z) => {
    if (Math.abs(y - eyes[1]) < 0.012) { if (Math.abs(Math.abs(x - eyes[0]) - 0.033) < 0.012) faceZ = Math.max(faceZ, z); if (z > eyes[2] - 0.07 && z < eyes[2] + 0.03) faceHalfW = Math.max(faceHalfW, Math.abs(x - eyes[0])); } });
  const chestY = np.y - 0.1, top = (rb.headMax || [0, t.height, 0])[1], rim = Math.max(eyes[1] + 0.062, top - 0.09), up = [];
  for (const m of t.skinned) each(m, (x, y, z) => {
    if (Math.abs(x) < 0.08 && Math.abs(y - chestY) < 0.02 && z > np.z) chestZ = Math.max(chestZ, z);
    if (Math.abs(y - (np.y + 0.03)) < 0.012 && Math.abs(z - np.z) < 0.06) neckHalfW = Math.max(neckHalfW, Math.abs(x));
    if (y > rim - 0.004 && y > np.y + 0.1) up.push(x, y, z); });
  // hat: the smallest crown ellipsoid (rim at the forehead, or perched on big hair) that contains the head and hair above the rim
  let x0 = 1, x1 = -1, z0 = 1, z1 = -1; for (let i = 0; i < up.length; i += 3) { x0 = Math.min(x0, up[i]); x1 = Math.max(x1, up[i]); z0 = Math.min(z0, up[i + 2]); z1 = Math.max(z1, up[i + 2]); }
  const hat = { rim, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: (x1 - x0) / 2 + 0.006, rz: (z1 - z0) / 2 + 0.006, H: top - rim + 0.012 };
  let k = 1; for (let i = 0; i < up.length; i += 3) k = Math.max(k, Math.hypot((up[i] - hat.cx) / hat.rx, Math.max(0, up[i + 1] - rim) / hat.H, (up[i + 2] - hat.cz) / hat.rz));
  hat.rx *= k; hat.rz *= k; hat.H *= k;
  return t.lm = { eyes, faceZ, faceHalfW: Math.min(faceHalfW, 0.085), chestY, chestZ, neckHalfW: Math.min(neckHalfW, 0.085), neck: np, hat };
}
function peopleJayGear(h) {
  const R = h.real, t = R.t, L = h.look, rb = t.rb, lm = peopleLandmarks(t);
  const eyes = lm.eyes, { rim, cx, cz, rx, rz } = lm.hat, crownH = lm.hat.H;
  const hat = L.hat;
  if (hat) {
    const m = peopleAccMat(hat.color || '#c4161c'), g = new THREE.Group();
    if (hat.type === 'bucket') {
      const crown = new THREE.Mesh(HG.dome, m); crown.scale.set(rx, crownH, rz); g.add(crown);
      const brim = new THREE.Mesh(HG.skirt, m); brim.scale.set(rx + 0.055, 0.045, rz + 0.055); brim.position.y = -0.016; g.add(brim);
    } else {
      const crown = new THREE.Mesh(HG.dome, m); crown.scale.set(rx, crownH, rz); g.add(crown);
      const brim = new THREE.Mesh(HG.disc, m); brim.scale.set(Math.min(rx * 0.78, 0.095), 0.009, 0.072); brim.position.set(0, 0.004, rz * 0.9); brim.rotation.x = -0.13; g.add(brim);
      const btn = new THREE.Mesh(HG.sphereLo, m); btn.scale.setScalar(0.01); btn.position.y = crownH; g.add(btn);
      if (!hat.backwards) { const logo = new THREE.Mesh(HG.box, peopleAccMat('#d4a017', true)); logo.scale.set(0.04, 0.024, 0.006); logo.position.set(0, crownH * 0.45, rz * 0.93); logo.rotation.x = -0.55; g.add(logo); }
      else g.rotation.y = Math.PI;
    }
    g.position.set(cx, rim, cz); peopleAttachRest(R, t.headIdx, g);
  }
  if (L.shades) {   // two dark lenses, bridge and temples, just in front of the eyes
    const frame = peopleAccMat('#0b0b0b'), lensM = new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.08, metalness: 0.6 }), g = new THREE.Group(), lz = lm.faceZ + 0.011;
    for (const s of [-1, 1]) {
      const lens = new THREE.Mesh(HG.sphereLo, lensM); lens.scale.set(0.027, 0.02, 0.006); lens.position.set(s * 0.033, 0, 0); g.add(lens);
      const arm = new THREE.Mesh(HG.box, frame); arm.scale.set(0.004, 0.006, 0.1); arm.position.set(s * (lm.faceHalfW + 0.004), 0.006, -0.05); g.add(arm);
      const hinge = new THREE.Mesh(HG.box, frame); hinge.scale.set(Math.max(0.004, lm.faceHalfW + 0.004 - 0.058), 0.006, 0.006); hinge.position.set(s * (0.058 + (lm.faceHalfW + 0.004 - 0.058) / 2), 0.006, 0); g.add(hinge);
    }
    const bridge = new THREE.Mesh(HG.box, frame); bridge.scale.set(0.014, 0.004, 0.004); bridge.position.set(0, 0.008, 0.001); g.add(bridge);
    g.position.set(eyes[0], eyes[1] + 0.002, lz); peopleAttachRest(R, t.headIdx, g);
  }
  if (L.chain) {    // a ring around the neck base whose front drapes down onto the chest, with a medallion
    const m = peopleAccMat('#e6b422', true), g = new THREE.Group(), np = lm.neck;
    const by = np.y + 0.02, bz = np.z - 0.07, fy = lm.chestY + 0.01, fz = lm.chestZ + 0.006;    // rests on the back of the neck, hangs to the chest
    const cy = (by + fy) / 2, cz0 = (bz + fz) / 2, dy = by - fy, dz = fz - bz, sy = Math.hypot(dy, dz) / 2, tilt = Math.atan2(dy, dz);
    const ring = new THREE.Mesh(HG.torus, m); ring.scale.set(lm.neckHalfW + 0.026, sy, 0.09); ring.rotation.x = Math.PI / 2 + tilt; g.add(ring);
    const pend = new THREE.Mesh(HG.disc, m); pend.scale.set(0.02, 0.006, 0.02); pend.rotation.x = Math.PI / 2; pend.position.set(0, fy - cy - 0.024, fz - cz0 + 0.004); g.add(pend);
    g.position.set(0, cy, cz0); peopleAttachRest(R, t.chestIdx, g);
  }
  peopleJayProps(h, true);
}
/** Move the camera / phone / mic onto the realistic right hand (or back to the procedural hand). */
function peopleJayProps(h, toReal) {
  const P = player.props; if (!P || !P.camera || h !== player.h) return; const R = h.real;
  for (const o of [P.camera, P.phone, P.mic]) {
    if (!o.userData.procLocal) o.userData.procLocal = { p: o.position.clone(), q: o.quaternion.clone() };
    const pl = o.userData.procLocal;
    if (toReal && R) { const qi = _pq2.copy(R.t.B[R.t.handR]).invert(); o.position.copy(pl.p).applyQuaternion(qi); o.quaternion.copy(qi).multiply(pl.q); R.bones[R.t.handR].add(o); }
    else { o.position.copy(pl.p); o.quaternion.copy(pl.q); h.bones.handR.add(o); }
  }
}

/* ---------- who gets which body ---------- */
function peoplePoolFor(n) {
  const type = n.bouncer ? 'bouncer' : n.type, want = type === 'model' || type === 'showgirl' ? 'f' : null;
  let pool = PEOPLE.cast.filter(t => (t.tags || []).includes(type) && (!want || t.sex === want));
  if (!pool.length && type === 'showgirl') pool = PEOPLE.cast.filter(t => t.sex === 'f' && (t.tags || []).includes('dancer'));
  if (!pool.length) pool = PEOPLE.cast.filter(t => (t.tags || []).includes('local'));
  return pool;
}
function peopleAssign(n) {
  if (CFG.people === false || !PEOPLE.ready || !n || !n.h) return;
  const pool = peoplePoolFor(n); if (!pool.length) return;
  // avoid twins standing next to each other: prefer a body none of the 4 nearest NPCs wear
  const near = NPCS.filter(o => o !== n && o.h.real).map(o => [o, (o.pos.x - n.pos.x) ** 2 + (o.pos.z - n.pos.z) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 4).map(a => a[0].h.real.t);
  const fresh = pool.filter(t => !near.includes(t)), t = mpick(fresh.length ? fresh : pool);
  n.h.look.procHeight ??= n.h.look.height || 1; n.h.look.procFemale ??= !!n.h.look.female;
  peopleAttach(n.h, t); n.h.look.female = t.sex === 'f';
  const s = rrM(0.97, 1.03); n.h.mesh.scale.setScalar(s); n.h.look.height = s;
}
function peopleJay() { if (player.h) { if (CFG.people !== false && PEOPLE.jay) peopleAttach(player.h, PEOPLE.jay, { jay: true }); else peopleDetach(player.h); } }
function peopleApplyAll() {
  peopleJay();
  for (const n of NPCS) {
    if (CFG.people === false) { if (n.h.real) { peopleDetach(n.h); const L = n.h.look; L.height = L.procHeight || 1; L.female = !!L.procFemale; n.h.mesh.scale.setScalar(L.height); } }
    else if (!n.h.real) peopleAssign(n);
  }
}

/* ---------- loading (hosted build: assets/manifest.json → "people") ---------- */
async function peopleLoad(man, rel) {
  if (!man || PEOPLE.loading) return; PEOPLE.loading = true;
  const { gltf: L } = await assetLoaders();
  const load = async file => { const url = rel(file), r = await fetch(url); if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
    const buf = await r.arrayBuffer(); const g = await new Promise((res, rej) => L.parse(buf, url.replace(/[^/]*$/, ''), res, rej)); return peoplePrepare(g, file); };
  ASSETS.status.people = 'loading';
  if (man.jay) { try { PEOPLE.jay = await load(man.jay); peopleJay(); } catch (e) { console.warn('[people] jay', e); } }
  const cast = man.cast || []; let next = 0, failed = 0;
  const worker = async () => { while (next < cast.length) { const c = cast[next++]; try { const t = await load(c.file); t.sex = c.sex; t.tags = c.tags || []; PEOPLE.cast.push(t); } catch (e) { failed++; console.warn('[people]', e); } } };
  await Promise.all([worker(), worker(), worker()]);
  try { PEOPLE.dancers = await peopleDancers(); } catch (e) { console.warn('[people] dancers', e); }
  PEOPLE.ready = true; ASSETS.status.people = `${PEOPLE.cast.length} realistic people${PEOPLE.jay ? ' + Jay' : ''}${failed ? ` · ${failed} failed` : ''}`;
  if (CFG.people !== false) peopleApplyAll();
}


/* ---------- showgirls (Dale Mabry): bikini / lingerie variants of the swimwear avatar ----------
   Recolored at load from the one swimwear model (no extra downloads): outfit color (+ sheer thigh-high stockings
   for the lingerie sets), skin tone and hair color, plus platform heels attached to the feet. */
const HEEL_PITCH = 0.42, HEEL_LIFT = 0.105;            // procedural foot pitch (rad, toes down) + hip lift (procedural units)
const DANCER_OUTFITS = { pink: null, black: ['#121014', '#5c0f24'], red: ['#9e0d1b', '#e8384a'], white: ['#ecebef', '#ffffff'], blue: ['#1286cf', '#a8ecff'], gold: ['#b5871a', '#ffe7a0'], purple: ['#4e168f', '#c9a2ff'] };
const DANCER_SKIN = [null, [184, 128, 90], [150, 100, 66], [118, 76, 50], [84, 54, 38]];
const DANCER_HAIR = { blonde: null, black: [30, 24, 22], brown: [64, 41, 27], auburn: [122, 50, 28], platinum: [236, 222, 196], pink: [240, 120, 176] };
const DANCER_LOOKS = [
  { outfit: 'black', skin: 0, hair: 'blonde', stock: true, shoe: '#111111' }, { outfit: 'white', skin: 3, hair: 'black', shoe: 'clear' },
  { outfit: 'red', skin: 1, hair: 'auburn', stock: true, shoe: '#a00d1a' }, { outfit: 'gold', skin: 4, hair: 'black', shoe: '#c9a227' },
  { outfit: 'blue', skin: 0, hair: 'platinum', shoe: 'clear' }, { outfit: 'pink', skin: 2, hair: 'brown', shoe: '#f2f2f2' },
  { outfit: 'purple', skin: 1, hair: 'pink', stock: true, shoe: '#111111' }, { outfit: 'black', skin: 3, hair: 'brown', stock: true, shoe: '#111111' }];
const DANCER_SKIN_REF = [201, 150, 112];
function dancerRGB(hex) { const c = new THREE.Color(hex); return [c.r * 255, c.g * 255, c.b * 255]; }
function dancerPixels(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return { c, x, d: x.getImageData(0, 0, c.width, c.height) }; }
/** Per-pixel class: 1 skin, 2 swimsuit (aux = flower-print weight), 3 hair (aux = brightness); 0 = leave alone. */
function dancerClassify(d, head) {
  const W = d.width, n = W * d.height, D = d.data, cls = new Uint8Array(n), aux = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = D[i * 4], g = D[i * 4 + 1], b = D[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255; if (v < 0.06) continue;
    const dd = mx - mn, s = mx ? dd / mx : 0; let hh = 0; if (dd > 0) { hh = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; hh *= 60; if (hh < 0) hh += 360; }
    if (!head) { if ((hh > 290 || hh < 4) && s > 0.18) { cls[i] = 2; aux[i] = Math.min(1, Math.max(0, (0.52 - s) / 0.22)); continue; } }
    else { const u = (i % W) / W, vv = ((i / W) | 0) / d.height; if (u < 0.39 && vv > 0.6) continue;           // eyes / mouth / teeth corner
      const face = ((u - 0.5) / 0.25) ** 2 + ((vv - 0.38) / 0.27) ** 2 < 1;
      if (s > 0.3 && hh < 52 && (hh >= 27.5 || (!face && v < 0.5 && hh > 12))) { cls[i] = 3; aux[i] = v; continue; } }
    if ((hh < 40 || hh > 340) && s > 0.12) cls[i] = 1;
  }
  return { cls, aux };
}
/** Thigh-high stocking mask in texture space: 255 = sheer stocking, 128 = lace band (from the mesh's rest heights). */
function dancerStockings(geo, W, H) {
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index; if (!P || !U) return null;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.lineWidth = 1.5;
  const n = I ? I.count : P.count;
  for (let k = 0; k + 2 < n; k += 3) { const a = I ? I.getX(k) : k, b = I ? I.getX(k + 1) : k + 1, e = I ? I.getX(k + 2) : k + 2, y = (P.getY(a) + P.getY(b) + P.getY(e)) / 3;
    if (y > 0.62) continue; x.fillStyle = x.strokeStyle = y < 0.575 ? '#ffffff' : '#808080';
    x.beginPath(); x.moveTo(U.getX(a) * W, U.getY(a) * H); x.lineTo(U.getX(b) * W, U.getY(b) * H); x.lineTo(U.getX(e) * W, U.getY(e) * H); x.closePath(); x.fill(); x.stroke(); }
  const d = x.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) m[i] = d[i * 4]; return m;
}
function dancerTex(S, K, lk, stock, src, size) {
  const W = S.d.width, H = S.d.height, out = S.x.createImageData(W, H), I = S.d.data, O = out.data, n = W * H;
  const sk = DANCER_SKIN[lk.skin], hr = DANCER_HAIR[lk.hair], of = DANCER_OUTFITS[lk.outfit], base = of && dancerRGB(of[0]), pr = of && dancerRGB(of[1]);
  const f = sk && [sk[0] / DANCER_SKIN_REF[0], sk[1] / DANCER_SKIN_REF[1], sk[2] / DANCER_SKIN_REF[2]];
  for (let i = 0; i < n; i++) {
    let r = I[i * 4], g = I[i * 4 + 1], b = I[i * 4 + 2]; const c = K.cls[i];
    if (c === 1) { if (f) { r *= f[0]; g *= f[1]; b *= f[2]; }
      const m = stock && stock[i]; if (m) { const px = i % W, py = (i / W) | 0;
        if (m > 200) { r = r * 0.3 + 14; g = g * 0.3 + 11; b = b * 0.3 + 13; }                                   // sheer black nylon
        else if (((px >> 1) + (py >> 1)) % 3 === 0 || (px * 7 + py * 3) % 11 < 3) { r = r * 0.45; g = g * 0.45; b = b * 0.45; } else { r = 18; g = 14; b = 16; } } }   // lace band
    else if (c === 2 && base) { const v = Math.max(r, g, b) / 255, sh = v / 0.6, p = K.aux[i]; r = base[0] * sh * (1 - p) + pr[0] * Math.min(1.15, sh) * p; g = base[1] * sh * (1 - p) + pr[1] * Math.min(1.15, sh) * p; b = base[2] * sh * (1 - p) + pr[2] * Math.min(1.15, sh) * p; }
    else if (c === 3 && hr) { const l = 0.3 + 0.75 * K.aux[i] / 0.48; r = hr[0] * l; g = hr[1] * l; b = hr[2] * l; }
    O[i * 4] = r > 255 ? 255 : r; O[i * 4 + 1] = g > 255 ? 255 : g; O[i * 4 + 2] = b > 255 ? 255 : b; O[i * 4 + 3] = 255;
  }
  const c0 = document.createElement('canvas'); c0.width = W; c0.height = H; c0.getContext('2d').putImageData(out, 0, 0);
  let c1 = c0; if (size && size < W) { c1 = document.createElement('canvas'); c1.width = size; c1.height = Math.round(H * size / W); const x1 = c1.getContext('2d'); x1.imageSmoothingQuality = 'high'; x1.drawImage(c0, 0, 0, c1.width, c1.height); }
  const t = new THREE.CanvasTexture(c1); t.flipY = src.flipY; t.colorSpace = src.colorSpace; t.wrapS = src.wrapS; t.wrapT = src.wrapT; t.anisotropy = src.anisotropy || 4; t.needsUpdate = true; return t;
}
async function peopleDancers() {
  const base = PEOPLE.cast.find(t => /beach_female/.test(t.file)); if (!base || typeof document === 'undefined') return 0;
  const bodyM = base.skinned.find(m => /body/i.test(m.material && m.material.name || '')), headM = base.skinned.find(m => /head/i.test(m.material && m.material.name || ''));
  const bi = bodyM && bodyM.material.map && bodyM.material.map.image, hi = headM && headM.material.map && headM.material.map.image;
  if (!bi || !hi || !bi.width || !hi.width) return 0;
  const B = dancerPixels(bi), Hd = dancerPixels(hi), BK = dancerClassify(B.d, false), HK = dancerClassify(Hd.d, true), stock = dancerStockings(bodyM.geometry, B.d.width, B.d.height);
  let made = 0;
  for (const [k, lk] of DANCER_LOOKS.entries()) {
    const bm = bodyM.material.clone(), hm = headM.material.clone(); bm.map = dancerTex(B, BK, lk, lk.stock ? stock : null, bodyM.material.map, 768); hm.map = dancerTex(Hd, HK, lk, null, headM.material.map);
    PEOPLE.cast.push({ ...base, file: base.file + '#showgirl' + k, tags: ['showgirl'], sex: 'f', heels: lk.shoe, look: lk, matMap: new Map([[bodyM.material, bm], [headM.material, hm]]) }); made++;
    await new Promise(r => setTimeout(r, 0));
  }
  return made;
}
/* platform heels: built in the "posed" frame (toes down by HEEL_PITCH, body lifted), mapped back to the foot's rest frame */
const HEEL_FOOT = { heel: [0.128, -0.098], ball: [0.150, 0.045], toe: [0.144, 0.133] };      // sole landmarks (x, z) of the swimwear avatar's left foot
/** The feet's actual pose in the heel stance (foot bone → avatar root), measured once per avatar by posing a throwaway rig. */
function peopleShoeFrame(t) {
  const key = t.file.split('#')[0]; PEOPLE.shoeFrame ||= {}; if (PEOPLE.shoeFrame[key]) return PEOPLE.shoeFrame[key];
  const h = createHumanoid(npcLook('showgirl')); peopleAttach(h, t, { noShoes: true });
  Object.assign(h.anim, { mode: 'loco', speed: 0, upper: null, air: false, lookYaw: 0, lookPitch: 0 }); h.mesh.position.set(0, 0, 0); h.mesh.rotation.set(0, 0, 0); h.mesh.scale.setScalar(1);
  for (let i = 0; i < 90; i++) animateHumanoid(h, 1 / 60, null);
  h.mesh.updateMatrixWorld(true); const out = {};
  for (const side of [1, -1]) { const e = h.real.bones[t.idx[side > 0 ? 'lfoot' : 'rfoot']].matrixWorld.elements;
    out[side] = { pos: new THREE.Vector3(e[12], e[13], e[14]), q: new THREE.Quaternion().setFromRotationMatrix(h.real.bones[t.idx[side > 0 ? 'lfoot' : 'rfoot']].matrixWorld) }; }
  peopleDetach(h); return PEOPLE.shoeFrame[key] = out;
}
function peopleShoeGeo(t, side) {
  const key = side + ':' + t.file.split('#')[0]; PEOPLE.shoeGeo ||= {}; if (PEOPLE.shoeGeo[key]) return PEOPLE.shoeGeo[key];
  // rest (model) space ↔ heel stance: rest → bone-local via the rest pose, bone-local → stance via the measured frame
  const fi = t.idx[side > 0 ? 'lfoot' : 'rfoot'], rp = t.rp[fi], rq = t.rq[fi], rqi = rq.clone().invert(), Fr = peopleShoeFrame(t)[side], Fq = Fr.q, Fqi = Fq.clone().invert();
  const toPosed = p => p.clone().sub(rp).applyQuaternion(rqi).applyQuaternion(Fq).add(Fr.pos), toRest = p => p.clone().sub(Fr.pos).applyQuaternion(Fqi).applyQuaternion(rq).add(rp);
  const A = rp.clone();
  const F = HEEL_FOOT, xAt = z => (F.heel[0] + (F.toe[0] - F.heel[0]) * (z - F.heel[1]) / (F.toe[1] - F.heel[1])) * side, ys = -0.004, hw = 0.046;
  const parts = [];
  // forefoot platform: top follows the sole, bottom sits flat on the floor in the posed stance
  { const zs = [F.ball[1] - 0.025, F.toe[1] + 0.012], top = [], bot = [];
    for (const z of zs) for (const s of [-1, 1]) { const p = toPosed(new THREE.Vector3(xAt(z) + s * hw, ys, z)); top.push(toRest(p)); bot.push(toRest(new THREE.Vector3(p.x, 0.002, p.z))); }
    const V = [...bot, ...top], pos = []; V.forEach(v => pos.push(v.x, v.y, v.z));
    const idx = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push(g); }
  // sole plate under the arch + heel cup
  { const z0 = F.heel[1] - 0.012, z1 = F.ball[1], g = new THREE.BoxGeometry(hw * 1.75, 0.01, z1 - z0); g.translate((xAt(z0) + xAt(z1)) / 2, ys - 0.005, (z0 + z1) / 2); parts.push(g); }
  // stiletto: vertical in the posed stance from the heel to the floor
  { const top = new THREE.Vector3(xAt(F.heel[1] + 0.012), ys - 0.008, F.heel[1] + 0.012), pt = toPosed(top), bot = toRest(new THREE.Vector3(pt.x, 0.0, pt.z)), d = top.clone().sub(bot), len = d.length();
    const g = new THREE.CylinderGeometry(0.013, 0.006, len, 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((top.x + bot.x) / 2, (top.y + bot.y) / 2, (top.z + bot.z) / 2); parts.push(g); }
  // ankle strap + toe strap
  { const g = new THREE.TorusGeometry(1, 0.006 / 0.042, 6, 24); g.rotateX(Math.PI / 2); g.scale(0.042, 0.042, 0.046); g.translate(A.x - 0.004 * side, 0.082, A.z + 0.012); parts.push(g); }
  { const g = new THREE.TorusGeometry(0.05, 0.007, 6, 14, Math.PI); g.scale(1, 0.78, 1); g.translate(xAt(0.085), 0.0, 0.085); parts.push(g); }
  return PEOPLE.shoeGeo[key] = mergeGeos(parts);
}
function peopleHeels(h) {
  const R = h.real, t = R && R.t; if (!t || !t.heels) return;
  PEOPLE.shoeMats ||= {}; const mat = PEOPLE.shoeMats[t.heels] ||= t.heels === 'clear'
    ? new THREE.MeshStandardMaterial({ color: 0xe6eef5, transparent: true, opacity: 0.5, roughness: 0.04, metalness: 0.1, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ color: new THREE.Color(t.heels), roughness: 0.2, metalness: 0.2, side: THREE.DoubleSide });
  for (const side of [1, -1]) { const fi = t.idx[side > 0 ? 'lfoot' : 'rfoot']; if (fi === undefined) continue; peopleAttachRest(R, fi, new THREE.Mesh(peopleShoeGeo(t, side), mat)); }
}

/**
 * Hair cards from the Rocketbox FBX have some normals pointing against their triangle's winding; with double-sided
 * lighting those cards get N·V ≈ 0 and catch full-strength Fresnel reflections (white streaks in the hair).
 * Rebuild the hair's normals from its own triangles — on a private copy, because body/head/hair share one vertex
 * buffer — and keep the hair matte.
 */
function peopleFixHair(m) { try { peopleFixHairNormals(m); } catch (e) { console.warn('[people] hair normals', e); } const mt = m.material; mt.roughness = 1; mt.metalness = 0; mt.envMapIntensity = 0.45; mt.needsUpdate = true; }
function peopleFixHairNormals(m) {
  const g = m.geometry, P = g.attributes.position, I = g.index, N0 = g.attributes.normal; if (!P || !I || !N0) return;
  const na = new Float32Array(N0.count * 3); for (let i = 0; i < N0.count; i++) { na[i * 3] = N0.getX(i); na[i * 3 + 1] = N0.getY(i); na[i * 3 + 2] = N0.getZ(i); }
  const N = new THREE.BufferAttribute(na, 3), acc = new Float32Array(P.count * 3), used = new Uint8Array(P.count);
  for (let k = 0; k + 2 < I.count; k += 3) {
    const i0 = I.getX(k), i1 = I.getX(k + 1), i2 = I.getX(k + 2), ax = P.getX(i0), ay = P.getY(i0), az = P.getZ(i0);
    const bx = P.getX(i1) - ax, by = P.getY(i1) - ay, bz = P.getZ(i1) - az, cx = P.getX(i2) - ax, cy = P.getY(i2) - ay, cz = P.getZ(i2) - az;
    const nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx;   // area-weighted face normal
    for (const i of [i0, i1, i2]) { acc[i * 3] += nx; acc[i * 3 + 1] += ny; acc[i * 3 + 2] += nz; used[i] = 1; }
  }
  for (let i = 0; i < P.count; i++) if (used[i]) { const x = acc[i * 3], y = acc[i * 3 + 1], z = acc[i * 3 + 2], l = Math.hypot(x, y, z); if (l > 1e-12) N.setXYZ(i, x / l, y / l, z / l); }
  N.needsUpdate = true; g.setAttribute('normal', N);
}
