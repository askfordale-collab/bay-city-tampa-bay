
/* =====================================================================================
   7. WORLD BUILDER — Tampa Bay: land, roads, districts, landmarks, bridges, beach, props
   ===================================================================================== */
const G = {
  time: CFG.startHour, day: 1, elapsed: 0, frame: 0, paused: true, started: false, ui: null,
  interior: false, interiorDef: null, focus: new THREE.Vector3(466, 0, 15),
  money: 1250, fame: 0, waypoint: null, route: null, routeT: 0, photos: [], district: '', street: '',
  fps: 60, fpsAcc: 0, fpsN: 0, cinematic: true
};
const MAT = {};
const GBS = {};                 // geometry builders keyed by material
const BATCH = {};               // extra primitive geometries keyed by material
const BUILDINGS = [];           // footprints for minimap
const LAMPS = [];               // {type,x,z,y0,ry,s, lx,ly,lz}
const INTERACT = [];            // contextual interactions
const INTERIORS = [];           // enterable rooms / clubs
const NEON_MATS = [];           // neon materials (brighter at night)
const SEATS = [];               // benches/loungers (also used by NPCs)
const AVIATION = [];            // rooftop red blinkers
const SPOTS = {
  spawn: { x: 466, z: 14, yaw: 0 },
  sonata: { x: 419.5, z: 30, yaw: Math.PI }, convertible: { x: 419.5, z: 44, yaw: Math.PI },
  photoshoot: { x: -583, z: 36 }, hollander: { x: -800, z: 75 },
  marina: [{ x: 267.5, z: 426, yaw: 0 }, { x: 307.5, z: 426, yaw: 0 }, { x: 347.5, z: 426, yaw: 0 }],
  pursuit: { x: 300, z: 392 }, vipMarker: { x: 469, z: 15 }, goldenMarker: { x: 442, z: 15 },
  performerRiver: { x: 180, z: -40 }, performerYbor: { x: 560, z: -194 }
};
const FACADE = { glass: [24, 28.8], office: [24, 28.8], ybor: [16, 12], stucco: [18, 18], brick: [2, 2] };

/** Lightweight triangle-soup builder with world-scaled UVs and vertex colors. */
class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  quad(a, b, c, d, n, uv, col) {
    const verts = [a, b, c, a, c, d], uvs = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]];
    for (let i = 0; i < 6; i++) { const v = verts[i], t = uvs[i]; this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.u.push(t[0], t[1]); this.c.push(col.r, col.g, col.b); }
  }
  /** Axis-aligned box. faces bitmask: 1:+x 2:-x 4:+y 8:-y 16:+z 32:-z. su/sv = meters per texture repeat. */
  box(x0, x1, y0, y1, z0, z1, col, su = 1, sv = su, faces = 63) {
    if (faces & 16) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [[x0 / su, y0 / sv], [x1 / su, y0 / sv], [x1 / su, y1 / sv], [x0 / su, y1 / sv]], col);
    if (faces & 32) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [[-x1 / su, y0 / sv], [-x0 / su, y0 / sv], [-x0 / su, y1 / sv], [-x1 / su, y1 / sv]], col);
    if (faces & 1) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [[-z1 / su, y0 / sv], [-z0 / su, y0 / sv], [-z0 / su, y1 / sv], [-z1 / su, y1 / sv]], col);
    if (faces & 2) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [[z0 / su, y0 / sv], [z1 / su, y0 / sv], [z1 / su, y1 / sv], [z0 / su, y1 / sv]], col);
    if (faces & 4) this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], [[x0 / su, -z0 / su], [x0 / su, -z1 / su], [x1 / su, -z1 / su], [x1 / su, -z0 / su]], col);
    if (faces & 8) this.quad([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0], [[x0 / su, z1 / su], [x0 / su, z0 / su], [x1 / su, z0 / su], [x1 / su, z1 / su]], col);
  }
  /** Horizontal quad at height y (top-facing). */
  flat(x0, x1, z0, z1, y, col, s = 1) { this.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], [[x0 / s, -z0 / s], [x0 / s, -z1 / s], [x1 / s, -z1 / s], [x1 / s, -z0 / s]], col); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return g;
  }
}
const gb = key => (GBS[key] ||= new GB());
const batch = (key, geo) => (BATCH[key] ||= []).push(geo);
const WHITE = C('#ffffff');

function initMaterials() {
  const S = o => new THREE.MeshStandardMaterial(o);
  MAT.asphalt = gfxWet(S({ map: TEX.asphalt, normalMap: TEX.asphaltN, roughnessMap: TEX.asphaltR, roughness: 1.0, vertexColors: true, normalScale: new THREE.Vector2(1.2, 1.2) }), 1, 1);
  MAT.pavers = gfxWet(S({ map: TEX.pavers, normalMap: TEX.paversN, roughness: 0.82, vertexColors: true }), 0.9, 0.9);
  MAT.concrete = gfxWet(S({ map: TEX.concrete, normalMap: TEX.concreteN, roughness: 0.9, vertexColors: true }), 0.55, 0.8);
  MAT.grass = gfxWet(S({ map: TEX.grass, roughness: 1, vertexColors: true }), 0, 0.55);
  MAT.sand = gfxWet(S({ map: TEX.sand, normalMap: TEX.sandN, roughness: 1, vertexColors: true }), 0, 1);
  MAT.wood = gfxWet(S({ map: TEX.wood, normalMap: TEX.woodN, roughness: 0.78, vertexColors: true }), 0.3, 0.7);
  MAT.brick = gfxWet(S({ map: TEX.brick, normalMap: TEX.brickN, roughness: 0.88, vertexColors: true }), 0.2, 0.6);
  MAT.glass = S({ map: TEX.glass, emissiveMap: TEX.glassE, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.05, metalness: 0.9, vertexColors: true, envMapIntensity: 1.35 });
  MAT.office = S({ map: TEX.office, emissiveMap: TEX.officeE, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.55, metalness: 0.25, vertexColors: true });
  MAT.ybor = gfxWet(S({ map: TEX.ybor, emissiveMap: TEX.yborE, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85, vertexColors: true }), 0, 0.5);
  MAT.stucco = gfxWet(S({ map: TEX.stucco, emissiveMap: TEX.stuccoE, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.8, vertexColors: true }), 0, 0.45);
  MAT.roof = gfxWet(S({ map: TEX.roof, roughness: 0.95, vertexColors: true }), 0.8, 0.7);
  MAT.trim = gfxWet(S({ vertexColors: true, roughness: 0.7, metalness: 0.05 }), 0.25, 0.4);
  MAT.metal = S({ vertexColors: true, roughness: 0.38, metalness: 0.8 });
  MAT.paint = S({ vertexColors: true, roughness: 0.45, metalness: 0.1 });
  MAT.marking = gfxWet(S({ vertexColors: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0.35, 0.35);
  MAT.helipad = S({ map: TEX.helipad, roughness: 0.8 });
  MAT.lampHead = S({ color: 0x333333, emissive: 0xffd7a0, emissiveIntensity: 0.05, roughness: 0.4 });
  MAT.bulb = S({ color: 0x332211, emissive: 0xffc56b, emissiveIntensity: 0.2 });
  MAT.aviation = S({ color: 0x220000, emissive: 0xff1a1a, emissiveIntensity: 0 });
  MAT.glowDecal = new THREE.MeshBasicMaterial({ map: TEX.glow, color: 0xffb870, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  MAT.palm = gfxWind(S({ map: TEX.frond, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, alphaTest: 0.42 }));
  MAT.palmTrunk = gfxWind(gfxWet(S({ map: TEX.bark, vertexColors: true, roughness: 0.95 }), 0, 0.6));
  MAT.dance = S({ color: 0x111111, map: TEX.dance, emissiveMap: TEX.dance, emissive: 0xffffff, emissiveIntensity: 1.4, roughness: 0.25, metalness: 0.2 });
  MAT.clubFloor = S({ color: 0x0d0d12, roughness: 0.12, metalness: 0.5 });
  MAT.storeGlass = S({ color: 0x1b2430, roughness: 0.05, metalness: 0.7, transparent: true, opacity: 0.5 });
  MAT.white = S({ color: 0xf2f2f2, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.15 });
  MAT.softbox = S({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.5 });
  MAT.screen = S({ color: 0x000000, emissive: 0x6fb7ff, emissiveIntensity: 1.6 });
  MAT.led = S({ color: 0x000000, emissive: 0x9b4dff, emissiveIntensity: 0 });
  MAT.gold = S({ color: 0xd4a017, metalness: 1, roughness: 0.25, emissive: 0x3a2800, emissiveIntensity: 0.3 });
  MAT.bottles = S({ vertexColors: true, roughness: 0.15, metalness: 0.1, emissive: 0x333333, emissiveIntensity: 1 });
  MAT.poolWater = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDay: { value: 1 } },
    vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uTime,uDay; varying vec2 vP;
      void main(){ vec2 p=vP*0.55; float c=0.0;
        for(int i=0;i<3;i++){ float fi=float(i); p+=vec2(sin(p.y*1.7+uTime*0.9+fi),cos(p.x*1.3-uTime*0.8+fi*2.0))*0.35; c+=pow(abs(sin(p.x+p.y)),8.0); }
        vec3 base=mix(vec3(0.02,0.18,0.28),vec3(0.05,0.55,0.7),0.35+0.65*uDay); vec3 night=vec3(0.0,0.35,0.55);
        vec3 col=mix(night*0.8,base,uDay)+vec3(0.6,0.95,1.0)*c*0.35*(0.4+0.6*uDay);
        gl_FragColor=vec4(col,1.0); }`
  });
}

/* ---------- small geometry helpers ---------- */
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);
function addStatic(key, geo, color) { if (color) tint(geo, color); batch(key, geo); return geo; }
/** Instanced static props from list of {x,y,z,ry,s}. */
function instanced(geo, mat, list, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((t, i) => { d.position.set(t.x, t.y || 0, t.z); d.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0); d.scale.setScalar(t.s || 1); if (t.sy) d.scale.y = t.sy; d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (t.col) m.setColorAt(i, t.col.isColor ? t.col : C(t.col)); });
  m.count = list.length; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
  scene.add(m); return m;
}

/* ---------- buildings ---------- */
function building(x0, x1, z0, z1, h, kind, col, y0 = 0, collide = true) {
  const f = FACADE[kind];
  gb(kind).box(x0, x1, y0, h, z0, z1, col, f[0], f[1], 1 | 2 | 16 | 32);
  gb('roof').box(x0 - 0.15, x1 + 0.15, h, h + 0.45, z0 - 0.15, z1 + 0.15, C('#8d8f94'), 8, 8, 63 - 8);
  if (collide) addBox(x0, x1, z0, z1, y0 - 3, h + 0.5, 7, 'building');
  BUILDINGS.push({ x0, x1, z0, z1, h, kind });
}
const GLASS_TINTS = ['#bcd4ff', '#b4efe6', '#e8d2ae', '#e1e7ef', '#c9f0d4', '#d6c8f5'].map(C);
const STUCCO_TINTS = ['#ffffff', '#ffe6ec', '#d9f5f1', '#fff1c9', '#e8f0ff', '#ffe0c7', '#f5d0e8'].map(C);
function rooftopDetails(x0, x1, z0, z1, h) {
  const w = x1 - x0, d = z1 - z0, n = Math.floor(w * d / 300) + 1;
  for (let i = 0; i < Math.min(n, 5); i++) { const bw = rr(2, 5), bd = rr(2, 4), bh = rr(1.2, 3); const cx = rr(x0 + bw, x1 - bw), cz = rr(z0 + bd, z1 - bd); gb('trim').box(cx - bw / 2, cx + bw / 2, h + 0.45, h + 0.45 + bh, cz - bd / 2, cz + bd / 2, C('#9a9ca2')); }
}
function tower(x0, x1, z0, z1, h) {
  const kind = rand() < 0.62 ? 'glass' : 'office', col = kind === 'glass' ? pick(GLASS_TINTS) : C(pick(['#ffffff', '#f2e6d8', '#e0e4ea']));
  let bx0 = x0, bx1 = x1, bz0 = z0, bz1 = z1;
  if (h > 55 && rand() < 0.65) {
    const podH = rr(9, 16); building(x0, x1, z0, z1, podH, 'office', C('#ece4d8'));
    const ins = Math.min(x1 - x0, z1 - z0) * rr(0.08, 0.18); bx0 += ins; bx1 -= ins; bz0 += ins; bz1 -= ins;
    building(bx0, bx1, bz0, bz1, h, kind, col, podH);
  } else building(x0, x1, z0, z1, h, kind, col);
  if (h > 80 && rand() < 0.5) { // setback crown
    const ins = Math.min(bx1 - bx0, bz1 - bz0) * 0.2; const h2 = h + rr(8, 22);
    building(bx0 + ins, bx1 - ins, bz0 + ins, bz1 - ins, h2, kind, col, h); h = h2; bx0 += ins; bx1 -= ins; bz0 += ins; bz1 -= ins;
  }
  if (h > 110 && (bx1 - bx0) > 16 && (bz1 - bz0) > 16) { const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2; const g = new THREE.PlaneGeometry(14, 14); g.rotateX(-Math.PI / 2); g.translate(cx, h + 0.5, cz); batch('helipad', g); AVIATION.push({ x: bx0 + 1, y: h + 1, z: bz0 + 1 }, { x: bx1 - 1, y: h + 1, z: bz1 - 1 }); }
  else { rooftopDetails(bx0, bx1, bz0, bz1, h); if (h > 70) { const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2; addStatic('metal', place(cyl(0.12, 0.2, 14, 6), cx, h + 7.4, cz), C('#cccccc')); AVIATION.push({ x: cx, y: h + 14.6, z: cz }); } }
}
function lotsOf(x0, x1, z0, z1, nx, nz, gap) {
  const out = []; const w = (x1 - x0 - gap * (nx - 1)) / nx, d = (z1 - z0 - gap * (nz - 1)) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push([x0 + i * (w + gap), x0 + i * (w + gap) + w, z0 + j * (d + gap), z0 + j * (d + gap) + d]);
  return out;
}

/* ---------- land, beach, roads ---------- */
function buildGround() {
  const sea = C('#6f7378');
  for (const L of LANDS) {
    gb('concrete').flat(L.x0, L.x1, L.z0, L.z1, 0, WHITE, 6);
    gb('concrete').box(L.x0, L.x1, -6, 0, L.z0, L.z1, sea, 4, 4, 1 | 2 | 16 | 32);
  }
  // beach: sloped sand strip running into the Gulf
  const g = gb('sand'), step = 5; const Z0 = BEACH.z0, Z1 = BEACH.z1;
  for (let x = BEACH.x0; x < BEACH.x1; x += step) {
    const xa = x, xb = Math.min(x + step, BEACH.x1), ya = sandH(xa), yb = sandH(xb), ny = 1, nx = (ya - yb) / step;
    const l = Math.hypot(nx, ny);
    g.quad([xa, ya, Z0], [xa, ya, Z1], [xb, yb, Z1], [xb, yb, Z0], [nx / l, ny / l, 0], [[xa / 8, -Z0 / 8], [xa / 8, -Z1 / 8], [xb / 8, -Z1 / 8], [xb / 8, -Z0 / 8]], WHITE);
    g.quad([xa, -4, Z1], [xb, -4, Z1], [xb, yb, Z1], [xa, ya, Z1], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], C('#b9a57f'));
    g.quad([xb, -4, Z0], [xa, -4, Z0], [xa, ya, Z0], [xb, yb, Z0], [0, 0, -1], [[0, 0], [1, 0], [1, 1], [0, 1]], C('#b9a57f'));
  }
  // beach boardwalk strip
  gb('wood').flat(-831, -821, -420, 420, 0.06, WHITE, 4);
  // Riverwalk promenade + bayfront promenade (wood)
  gb('wood').flat(170, 189, -420, 386, 0.03, WHITE, 4);
  gb('wood').flat(170, 240, 386, 400, 0.045, WHITE, 4);
}
function landSpanX(z) { const out = []; for (const L of LANDS) if (z >= L.z0 && z <= L.z1) out.push([L.x0, L.x1]); return out; }
/** z-span of land at x; touching land rects merge (Westshore + the stadium district share x 40..140). */
function landSpanZ(x) { let sp = null; for (const L of [...LANDS].sort((a, b) => a.z0 - b.z0)) if (x >= L.x0 && x <= L.x1) { if (!sp) sp = [L.z0, L.z1]; else if (L.z0 <= sp[1]) sp[1] = Math.max(sp[1], L.z1); } return sp; }
function buildRoads() {
  const white = C('#f4f4f0'), yellow = C('#f2c230'), curbC = C('#c9c6bf');
  const mk = gb('marking');
  for (const r of ROADS) {
    const y = r.ew ? 0.06 : 0.03;
    const A = r.a - (r.cont ? 0 : ROAD_HW), B = r.b + ROAD_HW;
    if (r.ew) {
      for (const [lx0, lx1] of landSpanX(r.z)) {
        let a = Math.max(A, lx0), b = Math.min(B, lx1); if (b <= a) continue;
        gb(r.brick ? 'pavers' : 'asphalt').flat(a, b, r.z - ROAD_HW, r.z + ROAD_HW, y, WHITE, r.brick ? 6 : 12);
      }
    } else {
      const span = landSpanZ(r.x); if (!span) continue;
      gb('asphalt').flat(r.x - ROAD_HW, r.x + ROAD_HW, Math.max(A, span[0]), Math.min(B, span[1]), y, WHITE, 12);
    }
  }
  // markings, curbs and crosswalks between consecutive graph nodes that lie on land
  const seen = new Set();
  for (const n of NODES) for (const m of n.adj) {
    const key = Math.min(n.id, m) + '-' + Math.max(n.id, m); if (seen.has(key)) continue; seen.add(key);
    const N2 = NODES[m]; const ew = n.z === N2.z; const len = ew ? Math.abs(N2.x - n.x) : Math.abs(N2.z - n.z);
    const y = (ew ? 0.06 : 0.03) + 0.015;
    const s0 = Math.min(ew ? n.x : n.z, ew ? N2.x : N2.z), c0 = ew ? n.z : n.x;
    // walk along the segment in 1m steps, emitting markings only on land (bridges get their own)
    const onLand = (p) => { const x = ew ? p : c0, z = ew ? c0 : p; return LANDS.some(L => inRect(x, z, L)); };
    const ybor = ew && ROADS.some(r => r.brick && r.ew && r.z === c0 && s0 >= r.a - 1 && s0 < r.b);
    let runStart = null;
    const flush = (a, b) => {
      if (b - a < 2) return;
      const strip = (off, w, col, dash) => {
        for (let p = a; p < b; p += dash ? 9 : (b - a)) { const q = Math.min(b, p + (dash ? 3 : (b - a)));
          if (ew) mk.flat(p, q, c0 + off - w / 2, c0 + off + w / 2, y, col); else mk.flat(c0 + off - w / 2, c0 + off + w / 2, p, q, y, col); }
      };
      if (!ybor) { strip(-0.16, 0.12, yellow); strip(0.16, 0.12, yellow); strip(-3.5, 0.14, white, true); strip(3.5, 0.14, white, true); strip(-6.5, 0.16, white); strip(6.5, 0.16, white); }
      else { strip(0, 0.16, white, true); }
      // curbs
      for (const sgn of [-1, 1]) { const o = c0 + sgn * 7.1; if (ew) gb('concrete').box(a, b, 0, 0.15, o - 0.14, o + 0.14, curbC, 2, 2, 63 - 8); else gb('concrete').box(o - 0.14, o + 0.14, 0, 0.15, a, b, curbC, 2, 2, 63 - 8); }
    };
    for (let p = s0 + 12; p <= s0 + len - 12; p += 1) { const ok = onLand(p); if (ok && runStart === null) runStart = p; if ((!ok || p + 1 > s0 + len - 12) && runStart !== null) { flush(runStart, ok ? p : p - 1); runStart = null; } }
    // crosswalk zebra stripes near both ends (if on land)
    for (const [end, dir] of [[s0, 1], [s0 + len, -1]]) {
      const p0 = end + dir * 8.5; if (!onLand(p0)) continue;
      for (let k = -6; k <= 6; k += 1.2) { if (ew) mk.flat(Math.min(p0, p0 + dir * 2.6), Math.max(p0, p0 + dir * 2.6), c0 + k - 0.3, c0 + k + 0.3, y, white); else mk.flat(c0 + k - 0.3, c0 + k + 0.3, Math.min(p0, p0 + dir * 2.6), Math.max(p0, p0 + dir * 2.6), y, white); }
    }
  }
}

/* ---------- lamps (instanced) ---------- */
function addLamp(type, x, z, ry, y0 = 0, s = 1) {
  const L = { type, x, z, y0, ry, s };
  if (type === 'cobra') { const ax = Math.cos(ry), az = -Math.sin(ry); L.lx = x + ax * 2.2 * s; L.lz = z + az * 2.2 * s; L.ly = y0 + 7.6 * s; }
  else if (type === 'ybor') { L.lx = x; L.lz = z; L.ly = y0 + 4.4; }
  else { L.lx = x; L.lz = z; L.ly = y0 + 3.7 * s; }
  LAMPS.push(L);
  if (type !== 'string') addCircle(x, z, 0.18, y0 - 1, y0 + 8, 3, 'pole');
  return L;
}
function lampsAlongRoads() {
  const seen = new Set();
  for (const n of NODES) for (const m of n.adj) {
    const key = Math.min(n.id, m) + '-' + Math.max(n.id, m); if (seen.has(key)) continue; seen.add(key);
    const N2 = NODES[m], ew = n.z === N2.z, s0 = ew ? Math.min(n.x, N2.x) : Math.min(n.z, N2.z), s1 = ew ? Math.max(n.x, N2.x) : Math.max(n.z, N2.z), c0 = ew ? n.z : n.x;
    const ybor = ew ? (c0 <= -200 && c0 >= -340 && s0 >= 399) : (c0 >= 400 && c0 <= 900 && s1 <= -99), sept = ybor && ew && c0 === -200;
    const spacing = sept ? 20 : ybor ? 26 : 34;
    for (let p = s0 + 16; p <= s1 - 14; p += spacing) for (const sg of [-1, 1]) {
      const x = ew ? p + (sg > 0 ? spacing / 2 : 0) : c0 + sg * 8.7, z = ew ? c0 + sg * 8.7 : p + (sg > 0 ? spacing / 2 : 0);
      if (ew ? x > s1 - 12 : z > s1 - 12) continue;
      if (!LANDS.some(L => inRect(x, z, L))) continue;
      if (x > 168 && x < 192) continue; // riverwalk has its own lamps
      if (ew && c0 === YS.z8 && sg < 0 && s0 >= 399) continue;   // streetcar side of 8th Ave: catenary poles instead
      if (!ew && Math.abs(z - YS.track) < 5 && c0 >= 400) continue;
      if (ybor) { addLamp('ybor', x, z, 0); continue; }
      // arm points toward road center
      const ry = ew ? (sg > 0 ? Math.PI / 2 : -Math.PI / 2) : (sg > 0 ? Math.PI : 0);
      addLamp('cobra', x, z, ry);
    }
  }
}
function buildLampMeshes() {
  const poleC = C('#3b3e44');
  // cobra-head
  const cp = mergeGeos([tint(place(cyl(0.09, 0.14, 7.6, 8), 0, 3.8, 0), poleC), tint(place(box(2.3, 0.1, 0.12), 1.1, 7.55, 0, 0, 0, 0.06), poleC), tint(place(cyl(0.2, 0.25, 0.5, 8), 0, 0.25, 0), poleC)]);
  const ch = place(box(0.75, 0.16, 0.36), 2.25, 7.5, 0);
  // ybor triple globe
  const yb = mergeGeos([tint(place(cyl(0.07, 0.12, 4.2, 8), 0, 2.1, 0), C('#15171a')), tint(place(cyl(0.18, 0.24, 0.8, 8), 0, 0.4, 0), C('#15171a')), tint(place(box(1.2, 0.07, 0.07), 0, 4.05, 0), C('#15171a'))]);
  const yh = mergeGeos([place(new THREE.SphereGeometry(0.22, 12, 8), 0, 4.45, 0), place(new THREE.SphereGeometry(0.2, 12, 8), -0.55, 4.25, 0), place(new THREE.SphereGeometry(0.2, 12, 8), 0.55, 4.25, 0)]);
  // post-top lantern
  const pp = mergeGeos([tint(place(cyl(0.06, 0.1, 3.5, 8), 0, 1.75, 0), C('#1d1f22')), tint(place(cyl(0.16, 0.2, 0.5, 8), 0, 0.25, 0), C('#1d1f22')), tint(place(cyl(0.2, 0.12, 0.12, 8), 0, 3.95, 0), C('#1d1f22'))]);
  const ph = place(new THREE.SphereGeometry(0.24, 12, 8), 0, 3.72, 0);
  const groups = { cobra: [cp, ch], ybor: [yb, yh], post: [pp, ph] };
  for (const type of Object.keys(groups)) {
    const list = LAMPS.filter(l => l.type === type).map(l => ({ x: l.x, y: l.y0, z: l.z, ry: l.ry, s: l.s }));
    if (!list.length) continue;
    instanced(groups[type][0], MAT.trim, list, true);
    instanced(groups[type][1], MAT.lampHead, list, false);
  }
  // ground light pools
  const decal = new THREE.PlaneGeometry(1, 1); decal.rotateX(-Math.PI / 2);
  const dl = LAMPS.filter(l => l.type !== 'string').map(l => ({ x: l.lx, y: groundY(l.lx, l.lz) + 0.09, z: l.lz, s: l.type === 'cobra' ? 15 * l.s : 9 }));
  WORLD.glowDecals = instanced(decal, MAT.glowDecal, dl, false); WORLD.glowDecals.receiveShadow = false; WORLD.glowDecals.renderOrder = 2;
}

/* ---------- palms (single instanced mesh, vertex colored trunk + fronds) ---------- */
const PALM_BEND = 1.2, PALM_H = 10;
function palmTrunkGeometry() {
  const H = PALM_H, bend = PALM_BEND, parts = [];
  const trunk = new THREE.CylinderGeometry(0.18, 0.31, H, 12, 18, true); trunk.translate(0, H / 2, 0);
  const tp = trunk.attributes.position, uv = trunk.attributes.uv, tc = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), t = y / H; tp.setX(i, tp.getX(i) + bend * t * t); uv.setY(i, uv.getY(i) * H / 1.6); uv.setX(i, uv.getX(i) * 2);
    const k = 0.85 + 0.15 * Math.sin(y * 0.7) - (t > 0.93 ? 0.35 : 0); tc[i * 3] = k; tc[i * 3 + 1] = k * 0.97; tc[i * 3 + 2] = k * 0.92; }
  trunk.setAttribute('color', new THREE.BufferAttribute(tc, 3)); trunk.computeVertexNormals(); parts.push(trunk);
  // root flare + fibrous crown "boot"
  parts.push(tint(place(new THREE.CylinderGeometry(0.31, 0.46, 0.5, 12, 1, true), 0, 0.25, 0), C('#8a7a66')));
  parts.push(tint(place(new THREE.CylinderGeometry(0.34, 0.2, 0.9, 10, 1, true), bend * 0.92, H - 0.35, 0), C('#5d4a32')));
  for (let k = 0; k < 6; k++) parts.push(tint(place(new THREE.SphereGeometry(0.15, 8, 6), bend + Math.cos(k * 1.1) * 0.24, H - 0.25 - (k % 2) * 0.12, Math.sin(k * 1.1) * 0.24), C('#6b4a1e')));
  const g = mergeGeos(parts); if (!g.attributes.uv) return g; return g;
}
function palmFrondGeometry() {
  const top = [PALM_BEND, PALM_H, 0], P = [], N = [], UV = [], CO = [], IDX = []; const rnd = mulberry32(277);
  const nF = 16;
  for (let f = 0; f < nF; f++) {
    const dead = f >= nF - 3, a = f / nF * TAU * 1.0 + (f % 2) * 0.21 + rnd() * 0.2;
    const up = dead ? -1.6 : f % 4 === 0 ? 0.7 : f % 4 === 2 ? 0.25 : -0.2, L = dead ? 2.6 : 3.4 + rnd() * 1.2 - (up > 0.5 ? 0.6 : 0);
    const dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, seg = 10, base = P.length / 3;
    const col = dead ? [0.62, 0.47, 0.3] : [0.78 + rnd() * 0.2, 0.86 + rnd() * 0.14, 0.72 + rnd() * 0.15];
    for (let sI = 0; sI <= seg; sI++) {
      const t = sI / seg, r = t * L, y = top[1] + 0.15 + (dead ? -t * 2.2 : (0.9 + up) * Math.sin(t * Math.PI * 0.7) - t * t * (2.6 - up * 1.5));
      const w = (dead ? 0.55 : 1.15) * Math.pow(Math.sin(Math.min(t * 1.08 + 0.06, 1) * Math.PI), 0.55), fold = w * (dead ? 0.6 : 0.42);
      const sx = top[0] + dx * r, sz = top[2] + dz * r;
      P.push(sx + px * w, y - fold, sz + pz * w, sx, y, sz, sx - px * w, y - fold, sz - pz * w);
      UV.push(0, t, 0.5, t, 1, t); for (let k = 0; k < 3; k++) { N.push(0, 1, 0); CO.push(...col); }
      if (sI) { const i0 = base + (sI - 1) * 3, i1 = base + sI * 3; IDX.push(i0, i1, i0 + 1, i0 + 1, i1, i1 + 1, i0 + 1, i1 + 1, i0 + 2, i0 + 2, i1 + 1, i1 + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3)); g.setIndex(IDX); g.computeVertexNormals();
  // bias normals upward so the canopy shades like foliage rather than paper
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const ny = Math.abs(n.getY(i)) * 0.6 + 0.6, l = Math.hypot(n.getX(i), ny, n.getZ(i)); n.setXYZ(i, n.getX(i) / l, ny / l, n.getZ(i) / l); }
  return g;
}
const PALMS = [];
function addPalm(x, z, s = 1) { PALMS.push({ x, z, y: groundY(x, z), ry: rand() * TAU, s: s * rr(0.85, 1.25) }); addCircle(x, z, 0.38 * s, -1, 9, 3, 'palm'); }

/* ---------- seats, trash cans, vending, etc ---------- */
function benchGeometry() {
  const wood = C('#8a5a33'), metal = C('#2a2c30'), parts = [];
  for (let i = 0; i < 4; i++) parts.push(tint(place(box(1.8, 0.05, 0.1), 0, 0.46, -0.18 + i * 0.12), wood));
  for (let i = 0; i < 3; i++) parts.push(tint(place(box(1.8, 0.09, 0.04), 0, 0.62 + i * 0.13, -0.26, -0.2), wood));
  for (const sx of [-0.8, 0.8]) { parts.push(tint(place(box(0.06, 0.45, 0.5), sx, 0.23, -0.02), metal)); parts.push(tint(place(box(0.06, 0.45, 0.06), sx, 0.68, -0.28, -0.2), metal)); }
  return mergeGeos(parts);
}
function loungerGeometry() {
  const w = C('#f4f4f4'), cu = C('#1fb5b0'), parts = [];
  parts.push(tint(place(box(0.7, 0.08, 1.4), 0, 0.32, 0.2), w)); parts.push(tint(place(box(0.66, 0.06, 1.36), 0, 0.38, 0.2), cu));
  parts.push(tint(place(box(0.7, 0.08, 0.7), 0, 0.55, -0.72, 0.55), w)); parts.push(tint(place(box(0.66, 0.06, 0.66), 0, 0.6, -0.69, 0.55), cu));
  for (const sx of [-0.3, 0.3]) for (const sz of [-0.4, 0.8]) parts.push(tint(place(box(0.05, 0.3, 0.05), sx, 0.15, sz), w));
  return mergeGeos(parts);
}
function addSeat(kind, x, z, yaw, y = 0, extra = {}) {
  // yaw = direction a seated person faces
  const s = { kind, x, z, y, yaw, occupied: null, ...extra }; SEATS.push(s);
  const label = extra.label || (kind === 'lounger' ? 'Lie on Beach Lounger' : kind === 'chair' ? 'Sit on Riverwalk Chair' : kind === 'couch' ? 'Chill on the Couch' : kind === 'stool' ? 'Sit at the Bar' : kind === 'dance' ? 'Dance Here' : 'Sit on Bench');
  INTERACT.push({ x, y: y + 0.5, z, r: 1.6, label, kind: 'seat', seat: s, act: () => sitOn(s) });
  return s;
}

/* ---------- railings & seawalls ---------- */
function railing(x0, z0, x1, z1, gaps = [], o = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len, h = o.h || 1.05, y0 = o.y0 || 0;
  const col = C(o.color || '#2b2e33'), key = o.key || 'metal';
  const inGap = p => gaps.some(([a, b]) => p >= a && p <= b);
  let segStart = null;
  const emit = (a, b) => {
    if (b - a < 0.3) return;
    const ax = x0 + dx * a, az = z0 + dz * a, bx = x0 + dx * b, bz = z0 + dz * b;
    const t = 0.05;
    const g = gb(key);
    if (Math.abs(dx) > 0.5) { g.box(Math.min(ax, bx), Math.max(ax, bx), y0 + h - 0.06, y0 + h, az - t, az + t, col); g.box(Math.min(ax, bx), Math.max(ax, bx), y0 + h * 0.5 - 0.03, y0 + h * 0.5 + 0.03, az - t * 0.6, az + t * 0.6, col); }
    else { g.box(ax - t, ax + t, y0 + h - 0.06, y0 + h, Math.min(az, bz), Math.max(az, bz), col); g.box(ax - t * 0.6, ax + t * 0.6, y0 + h * 0.5 - 0.03, y0 + h * 0.5 + 0.03, Math.min(az, bz), Math.max(az, bz), col); }
    for (let p = a; p <= b + 0.01; p += 2.5) { const px = x0 + dx * p, pz = z0 + dz * p; g.box(px - 0.04, px + 0.04, y0, y0 + h, pz - 0.04, pz + 0.04, col); }
    if (o.led) { if (Math.abs(dx) > 0.5) gb('led').box(Math.min(ax, bx), Math.max(ax, bx), y0 + h, y0 + h + 0.04, az - 0.03, az + 0.03, WHITE); else gb('led').box(ax - 0.03, ax + 0.03, y0 + h, y0 + h + 0.04, Math.min(az, bz), Math.max(az, bz), WHITE); }
    if (o.collide !== false) { const pad = 0.15; addBox(Math.min(ax, bx) - pad, Math.max(ax, bx) + pad, Math.min(az, bz) - pad, Math.max(az, bz) + pad, y0 - 0.5, y0 + h + 0.4, o.mask || 3, 'rail'); }
  };
  for (let p = 0; p <= len; p += 1) { const g = inGap(p); if (!g && segStart === null) segStart = p; if ((g || p + 1 > len) && segStart !== null) { emit(segStart, g ? p - 1 : len); segStart = null; } }
}
function buildEdges() {
  const bridgeGap = zc => [zc + 420 - 10, zc + 420 + 10];
  // Tampa west edge (Riverwalk railing with LED strip) — gaps at river bridges
  railing(170.4, -420, 170.4, 400, RIVER_BRIDGES.map(z => [z + 420 - 10, z + 420 + 10]), { led: true, color: '#1b1d21' });
  railing(170, 399.6, 228, 399.6, [], { led: true, color: '#1b1d21' });
  railing(372, 399.6, 916, 399.6);
  railing(915.6, -420, 915.6, 400, [[420 - 10.5, 420 + 10.5]]); railing(420, -419.6, 916, -419.6);
  // stadium district (north of Westshore + downtown): bay side, north shore, east shore, the river's north end
  railing(40.4, -700, 40.4, -420); railing(40, -699.6, 420, -699.6); railing(419.6, -700, 419.6, -420); railing(140, -420.4, 170, -420.4);
  // Westshore
  railing(139.6, -420, 139.6, 420, RIVER_BRIDGES.map(z => [z + 420 - 10, z + 420 + 10]));
  railing(40.4, -420, 40.4, 420, [bridgeGap(0)]);
  railing(40, 419.6, 140, 419.6);
  // West land (bay side + ends)
  railing(-560.4, -420, -560.4, 420, [bridgeGap(0)]);
  railing(-820, -419.6, -560, -419.6); railing(-820, 419.6, -560, 419.6);
}

/* ---------- bridges ---------- */
function sweepX(g, prof, x0, x1, step, hf, col, su = 4) {
  // prof: [[z,y],...] open polyline; swept along x with height offset hf(x)
  for (let x = x0; x < x1 - 1e-6; x += step) {
    const xa = x, xb = Math.min(x + step, x1), ha = hf(xa), hb = hf(xb);
    for (let i = 0; i < prof.length - 1; i++) {
      const [za, ya] = prof[i], [zb, yb] = prof[i + 1];
      const p0 = [xa, ha + ya, za], p1 = [xa, ha + yb, zb], p2 = [xb, hb + yb, zb], p3 = [xb, hb + ya, za];
      const ex = [0, yb - ya, zb - za], el = Math.hypot(ex[1], ex[2]) || 1; const n = [0, -(zb - za) / el, (yb - ya) / el];
      g.quad(p0, p3, p2, p1, n, [[xa / su, za / su], [xb / su, za / su], [xb / su, zb / su], [xa / su, zb / su]], col);
    }
  }
}
function buildBridges() {
  const hf = bridgeH, X0 = BRIDGE.x0, X1 = BRIDGE.x1, W = BRIDGE.hw, conc = C('#b9b6ae'), dark = C('#8e8b85');
  // road deck (asphalt) + concrete fascia/underside + jersey barriers
  sweepX(gb('asphalt'), [[W, 0], [-W, 0]], X0, X1, 5, hf, WHITE, 12);
  sweepX(gb('concrete'), [[-W, 0], [-W - 0.2, -0.1], [-W - 0.2, -1.4], [W + 0.2, -1.4], [W + 0.2, -0.1], [W, 0]], X0, X1, 5, hf, dark, 4);
  for (const s of [-1, 1]) {
    const prof = [[s * (W - 0.6), 0], [s * (W - 0.45), 0.25], [s * (W - 0.25), 0.95], [s * (W - 0.1), 1.0], [s * W, 1.0], [s * (W + 0.15), 0.2], [s * (W + 0.2), -0.1]];
    if (s > 0) prof.reverse();
    sweepX(gb('concrete'), prof, X0, X1, 5, hf, conc, 4);
    sweepX(gb('led'), s > 0 ? [[s * (W + 0.21), -0.45], [s * (W + 0.21), -0.3]] : [[s * (W + 0.21), -0.3], [s * (W + 0.21), -0.45]], X0, X1, 10, hf, WHITE);
    for (let x = X0; x < X1; x += 10) { const h = Math.min(hf(x), hf(x + 10)); addBox(x, x + 10, s * W - 0.6, s * W + 0.6, Math.max(h - 0.8, -0.6), Math.max(hf(x), hf(x + 10)) + 1.3, 3, 'rail'); }
  }
  // markings (dashed lanes, double yellow)
  const mk = gb('marking'), white = C('#f4f4f0'), yellow = C('#f2c230');
  for (let x = X0 + 2; x < X1 - 2; x += 1) {
    const h = hf(x) + 0.03, h2 = hf(x + 1) + 0.03, q = (z0, z1, c) => mk.quad([x, h, z0], [x, h, z1], [x + 1, h2, z1], [x + 1, h2, z0], [0, 1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], c);
    q(-0.28, -0.16, yellow); q(0.16, 0.28, yellow); q(-6.6, -6.45, white); q(6.45, 6.6, white);
    if (((x - X0) % 9) < 3) { q(-3.57, -3.43, white); q(3.43, 3.57, white); }
  }
  // piers + boat colliders
  for (let x = X0 + 20; x < X1 - 10; x += 40) {
    const h = hf(x) - 1.4, height = h + 7;
    for (const s of [-1, 1]) { addStatic('concrete', place(cyl(1.0, 1.15, height, 12), x, h - height / 2, s * 5.5), conc); addCircle(x, s * 5.5, 1.15, -6, h, M_BOAT, 'pier'); }
    gb('concrete').box(x - 1.2, x + 1.2, h - 1.2, h, -W, W, dark, 4);
  }
  for (let x = X0; x < X1; x += 10) { const h = Math.min(hf(x), hf(x + 10)) - 1.4; if (h < 1.6) addBox(x, x + 10, -W - 0.3, W + 0.3, -6, h + 2, M_BOAT, 'deck'); }
  // bridge lamps (cobra heads) staggered
  for (let x = X0 + 15, i = 0; x < X1 - 10; x += 42, i++) { const s = i % 2 ? 1 : -1; addLamp('cobra', x, s * (W - 0.3), s > 0 ? Math.PI / 2 : -Math.PI / 2, hf(x) + 0.95, 1.25); }
  // Hillsborough River bridges
  for (const zb of RIVER_BRIDGES) {
    gb('asphalt').flat(139, 171, zb - W, zb + W, 0.06, WHITE, 12);
    gb('concrete').box(139, 171, -1.3, 0.05, zb - W - 0.2, zb + W + 0.2, dark, 4, 4, 63 - 4);
    for (const s of [-1, 1]) { gb('concrete').box(139, 171, 0, 1.0, zb + s * W - 0.25, zb + s * W + 0.25, conc, 4); addBox(139, 171, zb + s * W - 0.4, zb + s * W + 0.4, -0.5, 1.4, 3, 'rail'); }
    const mk2 = gb('marking'); mk2.flat(141, 169, zb - 0.28, zb - 0.16, 0.08, yellow); mk2.flat(141, 169, zb + 0.16, zb + 0.28, 0.08, yellow);
    addBox(139, 171, zb - W - 0.3, zb + W + 0.3, -6, 1.5, M_BOAT, 'deck');
    addLamp('post', 155, zb - W + 0.4, 0, 1.0); addLamp('post', 155, zb + W - 0.4, 0, 1.0);
  }
}

/* ---------- neon signs, billboards, voxel 3D letters ---------- */
function neonMat(tex, intensity = 2.2) { const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: intensity, roughness: 0.5 }); m.userData.base = intensity; NEON_MATS.push(m); return m; }
function signPlane(tex, w, h, x, y, z, ry, intensity = 2.2, backing = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), neonMat(tex, intensity)); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  if (backing) { const b = place(box(w + 0.3, h + 0.3, 0.25), 0, 0, -0.14); b.applyMatrix4(new THREE.Matrix4().compose(m.position, m.quaternion, new THREE.Vector3(1, 1, 1))); addStatic('trim', b, C('#111114')); }
  return m;
}
function billboard(lines, g1, g2, x, z, y, ry, w = 16, h = 8) {
  const tex = adTex(lines, g1, g2); const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.6 }); mat.userData.base = 0.9; mat.userData.billboard = true; NEON_MATS.push(mat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y + h / 2 + 2, z); m.rotation.y = ry; scene.add(m);
  const back = place(box(w + 0.6, h + 0.6, 0.4), 0, 0, -0.25); back.applyMatrix4(new THREE.Matrix4().compose(m.position, m.quaternion, new THREE.Vector3(1, 1, 1))); addStatic('metal', back, C('#4a4d52'));
  const ph = y + 2.2; addStatic('metal', place(cyl(0.45, 0.6, ph, 10), x, ph / 2, z), C('#4a4d52')); addCircle(x, z, 0.6, -1, ph + 1, 7);
  gb('metal').box(x - 0.3, x + 0.3, y + 1.6, y + 2.0, z - 0.3, z + 0.3, C('#4a4d52'));
}
/** Real extruded 3D letters built from rasterized text (run-length merged voxels). */
function voxelText(text, height, depth, opts = {}) {
  const fs = 40, c = cnv(8, 8); let x = c.getContext('2d'); const font = `900 ${fs}px "Arial Black", Impact, sans-serif`;
  x.font = font; const w = Math.ceil(x.measureText(text).width) + 6; c.width = w; c.height = 52; x = c.getContext('2d');
  x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 3, 27);
  const d = x.getImageData(0, 0, w, 52).data; let minY = 52, maxY = 0;
  for (let yy = 0; yy < 52; yy++) for (let xx = 0; xx < w; xx++) if (d[(yy * w + xx) * 4 + 3] > 110) { minY = Math.min(minY, yy); maxY = Math.max(maxY, yy); }
  const rows = maxY - minY + 1, cs = height / rows, g = new GB(), col = WHITE;
  for (let yy = minY; yy <= maxY; yy++) {
    let run = -1;
    for (let xx = 0; xx <= w; xx++) {
      const on = xx < w && d[(yy * w + xx) * 4 + 3] > 110;
      if (on && run < 0) run = xx;
      if (!on && run >= 0) { const X0 = (run - w / 2) * cs, X1 = (xx - w / 2) * cs, Y1 = (maxY - yy + 1) * cs, Y0 = Y1 - cs; g.box(X0, X1, Y0, Y1, -depth / 2, depth / 2, col); run = -1; }
    }
  }
  const geo = g.geo(); return { geo, width: w * cs };
}

/* ---------- interiors: clubs + Jay's HQ ---------- */
function wallBox(x0, x1, z0, z1, h, key = 'brick', col = WHITE, y0 = 0, collide = true) {
  const s = key === 'brick' ? 2 : 4;
  gb(key).box(Math.min(x0, x1), Math.max(x0, x1), y0, h, Math.min(z0, z1), Math.max(z0, z1), col, s, s);
  if (collide) addBox(x0, x1, z0, z1, y0 - 1, h, 7, 'wall');
}
function buildHQ() {
  const x0 = 430, x1 = 482, z0 = 22, z1 = 52, h = 7.5, fh = 11, T = 0.5, dark = C('#26262c'), slate = C('#3a3d46');
  const front = (a, b, y0 = 0, y1 = fh, col = dark) => gb('trim').box(a, b, y0, y1, z0 - T / 2, z0 + T / 2, col);
  // front: solid / windows / doors
  front(x0, 433); front(450, 462); front(479, x1);
  for (const [a, b] of [[433, 440.5], [443.5, 450], [462, 467.5], [470.5, 479]]) { front(a, b, 0, 0.8, slate); front(a, b, 3.4, fh); const gl = place(box(b - a, 2.6, 0.06), (a + b) / 2, 2.1, z0); batch('storeGlass', gl); addBox(a, b, z0 - 0.3, z0 + 0.3, -1, fh, 7, 'wall'); }
  for (const [a, b] of [[440.5, 443.5], [467.5, 470.5]]) front(a, b, 3.4, fh);
  addBox(x0, 433, z0 - 0.3, z0 + 0.3, -1, fh); addBox(450, 462, z0 - 0.3, z0 + 0.3, -1, fh); addBox(479, x1, z0 - 0.3, z0 + 0.3, -1, fh);
  wallBox(x0, x1, z1 - T / 2, z1 + T / 2, h, 'trim', dark); wallBox(x0 - T / 2, x0 + T / 2, z0, z1, h, 'trim', dark); wallBox(x1 - T / 2, x1 + T / 2, z0, z1, h, 'trim', dark);
  wallBox(456 - 0.2, 456 + 0.2, z0, 44, h, 'trim', C('#ece8e0')); wallBox(456 - 0.2, 456 + 0.2, 47, z1, h, 'trim', C('#ece8e0')); gb('trim').box(455.8, 456.2, 3.2, h, 44, 47, C('#ece8e0'));
  gb('roof').box(x0 - 0.3, x1 + 0.3, h, h + 0.4, z0 - 0.3, z1 + 0.3, C('#5d5f64'), 8, 8, 63 - 8); gb('trim').box(x0, x1, h - 0.04, h - 0.02, z0, z1, C('#1d1d22'), 1, 1, 8);
  BUILDINGS.push({ x0, x1, z0, z1, h: fh, kind: 'hq' });
  // floors: studio white, HQ dark walnut
  batch('white', place(box(25.5, 0.04, 29.5), 443, 0.02, 37)); gb('wood').flat(456.2, 481.8, 22.3, 51.8, 0.04, C('#6b4a35'), 3);
  // ---- Visuals by Ja-Rell studio
  batch('white', place(box(17, 6.5, 0.3), 443, 3.25, 51.4)); batch('white', place(box(17, 0.05, 4), 443, 0.07, 49.3));
  for (const [sx, sz, ry] of [[436, 41, 0.6], [450, 41, -0.6]]) { addStatic('metal', place(cyl(0.03, 0.05, 2.4, 6), sx, 1.2, sz), C('#222')); const sb = place(box(1.3, 1.3, 0.12), sx, 2.6, sz, 0, ry); batch('softbox', sb); addCircle(sx, sz, 0.3, -1, 3); }
  addStatic('metal', place(cyl(0.02, 0.02, 1.4, 5), 443, 0.7, 34), C('#111')); addStatic('trim', place(box(0.18, 0.12, 0.1), 443, 1.45, 34), C('#111')); addStatic('trim', place(cyl(0.05, 0.05, 0.14, 10), 443, 1.45, 34.1, Math.PI / 2), C('#222'));
  INTERACT.push({ x: 443, y: 1.2, z: 34, r: 2.2, label: 'Grab the Nikon DSLR (Pro Photo Mode)', kind: 'tripod', act: () => { setGear(1); notify('Visuals by Ja-Rell', 'Nikon DSLR equipped — frame your shot!'); } });
  gb('trim').box(431, 436, 0, 0.8, 26, 28.2, C('#e9e9e9')); batch('screen', place(box(1.4, 0.85, 0.05), 433.5, 1.35, 27)); addBox(431, 436, 26, 28.2, -1, 1);
  WORLD.galleryFrames = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.15 })); m.position.set(430.3, 3.2, 26.5 + i * 5.2); m.rotation.y = Math.PI / 2; scene.add(m); WORLD.galleryFrames.push(m); addStatic('trim', place(box(0.08, 2.0, 3.4), 430.25, 3.2, 26.5 + i * 5.2), C('#111')); }
  INTERACT.push({ x: 431.5, y: 2, z: 34, r: 3.5, label: 'View Photo Gallery', kind: 'gallery', act: () => openGallery() });
  // ---- Hood Stardom Entertainment / DJ TILEO HQ
  gb('trim').box(458, 470, 0, 0.1, 49, 51, C('#111')); gb('metal').box(458, 470, 2.2, 2.28, 49.9, 50.1, C('#cfcfcf'));
  const rackCols = ['#c4161c', '#0b0b0b', '#d4a017', '#f2f2f2', '#1b4dff', '#0b0b0b', '#c4161c', '#2e2e2e', '#18c3b3', '#d4a017'];
  rackCols.forEach((c, i) => addStatic('paint', place(box(0.9, 1.25, 0.25), 458.8 + i * 1.15, 1.5, 50), C(c)));
  addBox(458, 470, 49, 51.3, -1, 2.5);
  INTERACT.push({ x: 464, y: 1.2, z: 48.2, r: 2.8, label: "Open Jay's Wardrobe", kind: 'wardrobe', act: () => openWardrobe() });
  gb('trim').box(476, 478, 0, 1.15, 34, 40, C('#121218')); addBox(476, 478, 34, 40, -1, 1.2);
  for (const s of [-1, 1]) addStatic('trim', place(cyl(0.3, 0.3, 0.05, 18), 477, 1.18, 37 + s * 1.3), C('#1a1a1a'));
  const hqClub = { id: 'hq', name: 'DJ TILEO HQ', practice: true, standX: 479.2, standZ: 37, standYaw: -Math.PI / 2, crowd: null, rect: { x0: 456, x1: 482, z0: 22, z1: 52 }, heads: [], lasers: [], lightPos: [new THREE.Vector3(470, 5.5, 32), new THREE.Vector3(470, 5.5, 44)], light: ['#9b3dff', '#ffb020'], music: 'tileo', cx: 477, boothZ: 37 };
  INTERACT.push({ x: 478.8, y: 1.2, z: 37, r: 2.4, label: 'Practice a DJ Set', kind: 'dj', club: hqClub, act: () => startDJ(hqClub) });
  INTERIORS.push(hqClub);
  INTERIORS.push({ id: 'studio', name: 'Visuals by Ja-Rell', rect: { x0: 430, x1: 456, z0: 22, z1: 52 }, lightPos: [new THREE.Vector3(443, 5.5, 32), new THREE.Vector3(443, 5.5, 44)], light: ['#ffffff', '#ffe2b8'] });
  gb('trim').box(460, 466, 0, 0.45, 26.5, 28.5, C('#5c1a1a')); gb('trim').box(460, 466, 0.45, 1.1, 26.3, 26.9, C('#5c1a1a')); addBox(460, 466, 26.3, 28.5, -1, 1.1);
  addSeat('couch', 463, 27.8, 0, 0.45);
  for (let i = 0; i < 5; i++) { addStatic('trim', place(box(0.06, 1.3, 1.3), 481.7, 3.6, 25 + i * 2.2), C('#111')); const d = place(cyl(0.45, 0.45, 0.04, 24), 481.62, 3.6, 25 + i * 2.2, 0, 0, Math.PI / 2); batch('gold', d); }
  gb('led').box(456.5, 481.5, h - 0.12, h - 0.06, 22.6, 22.7, WHITE); gb('led').box(456.5, 481.5, h - 0.12, h - 0.06, 51.3, 51.4, WHITE);
  // ---- facade signage (neon) + 3D voxel letters on the roof
  signPlane(neonTex('VISUALS BY JA-RELL', '#2ee6d6', { sub: 'PHOTOGRAPHY · FILM · PRODUCTION', subColor: '#ffffff' }), 15, 3.75, 441.5, 6.4, z0 - T / 2 - 0.05, Math.PI, 2.4);
  signPlane(neonTex('HOOD STARDOM', '#ffd166', { sub: 'ENTERTAINMENT · DJ TILEO HQ', subColor: '#ff3b3b' }), 15, 3.75, 469, 6.4, z0 - T / 2 - 0.05, Math.PI, 2.4);
  const vt = voxelText('DJ TILEO', 3.2, 0.6); const vm = new THREE.MeshStandardMaterial({ color: 0x3a2a00, emissive: 0xffc531, emissiveIntensity: 1.6, metalness: 0.6, roughness: 0.3 }); vm.userData.base = 2.4; NEON_MATS.push(vm);
  const v = new THREE.Mesh(vt.geo, vm); v.position.set(468.5, h + 0.45, 24.5); v.rotation.y = Math.PI; v.castShadow = true; scene.add(v);
  const vt2 = voxelText('JA-RELL', 2.2, 0.5); const vm2 = new THREE.MeshStandardMaterial({ color: 0x002a28, emissive: 0x2ee6d6, emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.3 }); vm2.userData.base = 2.2; NEON_MATS.push(vm2);
  const v2 = new THREE.Mesh(vt2.geo, vm2); v2.position.set(442, h + 0.45, 24.5); v2.rotation.y = Math.PI; v2.castShadow = true; scene.add(v2);
  for (const [vx, vw] of [[468.5, vt.width], [442, vt2.width]]) gb('metal').box(vx - vw / 2, vx + vw / 2, h + 0.4, h + 0.48, 24.1, 24.9, C('#444'));
  // parking lot + entrance canopy
  gb('asphalt').flat(411, 428.5, 13, 60, 0.02, WHITE, 12);
  for (let z = 22; z <= 58; z += 6) gb('marking').flat(411.5, 414.5, z - 0.07, z + 0.07, 0.04, C('#f4f4f0'));
  gb('trim').box(436, 476, 3.5, 3.7, 18.8, 21.8, C('#121216'));
  gb('led').box(436, 476, 3.45, 3.5, 18.85, 18.95, WHITE);
}

/* ---------- Ybor City ---------- */
function roadLineAt(axis, v, mid) { return ROADS.some(r => axis === 'x' ? (!r.ew && r.x === v && mid >= r.a && mid <= r.b) : (r.ew && r.z === v && mid >= r.a && mid <= r.b)); }
function blockInner(xa, xb, za, zb) {
  const mx = (xa + xb) / 2, mz = (za + zb) / 2;
  const m = (axis, v, mid, isEdge) => roadLineAt(axis, v, mid) ? 11.5 : isEdge ? 6 : 2;
  const L = LANDS.find(l => mx >= l.x0 && mx <= l.x1 && mz >= l.z0 && mz <= l.z1);
  return [xa + m('x', xa, mz, L && xa === L.x0), xb - m('x', xb, mz, L && xb === L.x1), za + m('z', za, mx, L && za === L.z0), zb - m('z', zb, mx, L && zb === L.z1)];
}
function grassPatch(x0, x1, z0, z1) { gb('grass').flat(x0, x1, z0, z1, 0.035, WHITE, 5); GRASS.push({ x0, x1, z0, z1 }); }
function fillDowntownBlock(x0, x1, z0, z1, cx, cz) {
  const core = Math.exp(-(((cx - 340) / 140) ** 2 + ((cz + 40) / 170) ** 2));
  const lots = lotsOf(x0, x1, z0, z1, (x1 - x0) > 60 ? 2 : 1, (z1 - z0) > 60 ? 2 : 1, 6);
  for (const [a, b, c, d] of lots) { if (rand() < 0.1) { grassPatch(a + 2, b - 2, c + 2, d - 2); addPalm((a + b) / 2, (c + d) / 2); continue; } tower(a + rr(0, 2), b - rr(0, 2), c + rr(0, 2), d - rr(0, 2), 22 + rand() * 40 + core * rr(40, 150)); }
}
function buildDistricts() {
  const TX = [170, 200, 300, 400, 500, 600, 700, 800, 900], TZ = [-420, -300, -200, -100, 0, 100, 200, 300, 400];
  for (let i = 0; i < TX.length - 1; i++) for (let j = 0; j < TZ.length - 1; j++) {
    const xa = TX[i], xb = TX[i + 1], za = TZ[j], zb = TZ[j + 1], cx = (xa + xb) / 2, cz = (za + zb) / 2;
    if (xb <= 200) continue; // riverwalk strip
    const [x0, x1, z0, z1] = blockInner(xa, xb, za, zb);
    if (cx > 400 && cz < -100) continue; // Ybor City: built venue-by-venue (section 7b)
    if (cx > 800 && cx < 900 && cz > 200 && cz < 300) { buildImpound(x0, x1, z0, z1); continue; }
    if (cx > 200 && cx < 300 && cz > -100 && cz < 0) { buildPark(x0, x1, z0, z1); continue; }
    if (cx > 400 && cx < 500 && cz > 0 && cz < 100) { continue; } // HQ block
    if (cx > 300 && cx < 400 && cz > 100 && cz < 200) { buildBeerCan(x0, x1, z0, z1); continue; }
    if (cz > 300) { if (cx < 420) buildBayfront(x0, x1, z0, z1); else for (const [a, b, c, d] of lotsOf(x0, x1, z0, z1, 2, 1, 8)) { const h = rr(20, 70); building(a, b, c, d - 6, h, rand() < 0.5 ? 'stucco' : 'glass', rand() < 0.5 ? pick(STUCCO_TINTS) : pick(GLASS_TINTS)); } continue; }
    if (cx < 500 && cz < -300) { for (const [a, b, c, d] of lotsOf(x0, x1, z0, z1, 2, 1, 8)) building(a, b, c, d, rr(14, 40), rand() < 0.5 ? 'office' : 'stucco', C(pick(['#ffffff', '#f3ead8', '#e2ecf5']))); continue; }
    if (cx < 500) { fillDowntownBlock(x0, x1, z0, z1, cx, cz); continue; }
    // Channel District
    for (const [a, b, c, d] of lotsOf(x0, x1, z0, z1, 2, 2, 7)) { const r = rand(); if (r < 0.12) { grassPatch(a, b, c, d); addPalm((a + b) / 2, (c + d) / 2); continue; } const h = rr(14, 62); const k = r < 0.45 ? 'stucco' : r < 0.75 ? 'glass' : 'office'; building(a, b, c, d, h, k, k === 'stucco' ? pick(STUCCO_TINTS) : k === 'glass' ? pick(GLASS_TINTS) : WHITE); }
  }
  // Westshore
  const WX = [40, 90, 140], WZ = [-420, -300, -200, 0, 200, 420];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) {
    const [x0, x1, z0, z1] = blockInner(WX[i], WX[i + 1], WZ[j], WZ[j + 1]);
    if (j === 1) { buildDaleMabry(i, x0, x1, z0, z1); continue; }   // N Dale Mabry Hwy strip (p3z_dalemabry.js)
    if (i === 1) { grassPatch(x0, x1, z0, z1); for (let z = z0 + 8; z < z1 - 4; z += 22) { addPalm(x1 - 4, z); addPalm(x0 + 6, z + 11); } for (let z = z0 + 15; z < z1 - 10; z += 40) { addSeat('bench', x1 - 2.5, z, Math.PI / 2); addLamp('post', x1 - 2, z + 6, 0); } if (j === 1) building(x0 + 4, x0 + 28, z0 + 60, z0 + 100, 14, 'stucco', pick(STUCCO_TINTS)); continue; }
    for (const [a, b, c, d] of lotsOf(x0, x1, z0, z1, 1, 3, 10)) building(a + 1, b - 1, c, d, rr(18, 75), rand() < 0.6 ? 'glass' : 'office', pick(GLASS_TINTS));
  }
  // Clearwater / St. Pete
  const PX = [-820, -740, -650, -560], PZ = [-420, -300, -150, 0, 150, 300, 420];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) {
    const xa = PX[i], xb = PX[i + 1], za = PZ[j], zb = PZ[j + 1], cz = (za + zb) / 2;
    const [x0, x1, z0, z1] = blockInner(xa, xb, za, zb);
    if (i === 0 && cz > 0 && cz < 150) { buildHollander(x0, x1, z0, z1); continue; }
    if (i === 0 && cz > -300 && cz < -150) { buildBeachLot(x0, x1, z0, z1); continue; }
    if (i === 2 && cz > 0 && cz < 150) { buildOverlook(x0, x1, z0, z1); continue; }
    if (i === 0) { for (const [a, b, c, d] of lotsOf(x0, x1, z0, z1, 1, 2, 12)) { building(a + 18, b, c, d, rr(14, 38), 'stucco', pick(STUCCO_TINTS)); for (let z = c; z < d; z += 9) addPalm(a + 8, z + 4); } continue; }
    for (const [a, b, c, d] of lotsOf(x0, x1, z0, z1, 2, 3, 8)) { if (rand() < 0.15) { grassPatch(a, b, c, d); addPalm((a + b) / 2, (c + d) / 2); continue; } building(a, b, c, d, rr(5, i === 2 ? 22 : 12), 'stucco', pick(STUCCO_TINTS)); }
  }
}
function buildPark(x0, x1, z0, z1) {
  grassPatch(x0, x1, z0, z1);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  gb('concrete').flat(x0, x1, cz - 2.5, cz + 2.5, 0.045, C('#e6e1d6'), 6); gb('concrete').flat(cx - 2.5, cx + 2.5, z0, z1, 0.045, C('#e6e1d6'), 6);
  addStatic('concrete', place(new THREE.CylinderGeometry(6, 6.3, 0.7, 32), cx, 0.35, cz), C('#d4cfc4')); addCircle(cx, cz, 6.2, -1, 0.7, 3);
  const pool = new THREE.CircleGeometry(5.6, 32); pool.rotateX(-Math.PI / 2); pool.translate(cx, 0.6, cz); WORLD.fountainWater = pool;
  addStatic('concrete', place(cyl(0.6, 0.9, 2.2, 12), cx, 1.1, cz), C('#d4cfc4'));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; addPalm(cx + Math.cos(a) * 26, cz + Math.sin(a) * 26); }
  for (const [bx, bz, yaw] of [[cx - 10, cz - 6, 0], [cx + 10, cz + 6, Math.PI], [cx - 10, cz + 6, Math.PI], [cx + 10, cz - 6, 0]]) addSeat('bench', bx, bz, yaw);
  addLamp('post', cx - 8, cz - 3.5, 0); addLamp('post', cx + 8, cz + 3.5, 0); addLamp('post', cx - 3.5, cz + 15, 0); addLamp('post', cx + 3.5, cz - 15, 0);
  WORLD.foodTrucks.push({ x: x0 + 8, z: z1 - 3, yaw: Math.PI / 2, name: 'CUBAN SANDWICHES', color: '#ffb347', item: 'cuban' });
}
function buildBeerCan(x0, x1, z0, z1) {
  // Rivergate-style cylindrical tower — Tampa's "Beer Can"
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = 17, h = 104;
  const g = new THREE.CylinderGeometry(r, r, h, 40, 1, true); g.translate(cx, h / 2, cz); scaleUV(g, TAU * r / 24, h / 28.8); tint(g, C('#e8cfa8')); batch('glass', g);
  const top = new THREE.CircleGeometry(r + 0.2, 40); top.rotateX(-Math.PI / 2); top.translate(cx, h, cz); tint(top, C('#8d8f94')); batch('roof', top);
  addCircle(cx, cz, r, -3, h, 7, 'building'); BUILDINGS.push({ x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r, h, kind: 'round' });
  gb('concrete').flat(x0, x1, z0, z1, 0.03, C('#efe9df'), 6);
  for (const [px, pz] of [[x0 + 4, z0 + 4], [x1 - 4, z0 + 4], [x0 + 4, z1 - 4], [x1 - 4, z1 - 4]]) addPalm(px, pz);
  AVIATION.push({ x: cx, y: h + 1, z: cz });
}
function buildBayfront(x0, x1, z0, z1) {
  gb('concrete').flat(x0, x1, z0, z1, 0.03, C('#efe7da'), 6);
  for (let x = x0 + 6; x < x1; x += 14) addPalm(x, z1 - 4);
  for (let x = x0 + 13; x < x1 - 6; x += 28) addSeat('bench', x, z1 - 2.5, 0);
  for (let x = x0 + 10; x < x1; x += 24) addLamp('post', x, z1 - 1.2, 0);
  if (x0 < 300) { building(x0 + 50, x0 + 80, z0 + 8, z0 + 30, 7, 'stucco', C('#ffffff')); WORLD.marinaSign = { x: x0 + 65, z: z0 + 30.3 }; }
  // docks + pilings (once)
  if (WORLD.docksBuilt) return; WORLD.docksBuilt = true;
  for (const d of DOCKS) { gb('wood').flat(d.x0, d.x1, d.z0, d.z1, 0.05, WHITE, 4); gb('wood').box(d.x0, d.x1, -1.4, 0.05, d.z0, d.z1, C('#7a6a5a'), 4, 4, 63 - 4); addBox(d.x0, d.x1, d.z0, d.z1, -6, 0.6, M_BOAT, 'dock'); }
  for (let x = 247.5; x <= 367.5; x += 40) for (let z = 410; z <= 440; z += 10) addStatic('trim', place(cyl(0.18, 0.18, 3, 8), x, -0.6, z), C('#5a4a3a'));
  for (const x of [247.5, 287.5, 327.5, 367.5]) addLamp('post', x, 441, 0, 0.05);
}
function buildHollander(x0, x1, z0, z1) {
  const P = POOL, deck = C('#d9c7b0'), dk = gb('wood');
  dk.flat(x0, x1, z0, P.z0 - 0.6, 0.04, deck, 3); dk.flat(x0, x1, P.z1 + 0.6, z1, 0.04, deck, 3); dk.flat(x0, P.x0 - 0.6, P.z0 - 0.6, P.z1 + 0.6, 0.04, deck, 3); dk.flat(P.x1 + 0.6, x1, P.z0 - 0.6, P.z1 + 0.6, 0.04, deck, 3);
  // pool (sunken) with coping
  const pg = new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0); pg.rotateX(-Math.PI / 2); pg.translate((P.x0 + P.x1) / 2, 0, (P.z0 + P.z1) / 2); WORLD.poolGeo = pg;
  gb('trim').box(P.x0, P.x1, -1.3, -1.25, P.z0, P.z1, C('#3fb7c9'));
  for (const [a, b, c, d] of [[P.x0 - 0.6, P.x1 + 0.6, P.z0 - 0.6, P.z0], [P.x0 - 0.6, P.x1 + 0.6, P.z1, P.z1 + 0.6], [P.x0 - 0.6, P.x0, P.z0, P.z1], [P.x1, P.x1 + 0.6, P.z0, P.z1]]) gb('concrete').box(a, b, -1.3, 0.1, c, d, C('#f2efe8'), 2);
  gb('trim').box(P.x0, P.x1, -1.3, 0.0, P.z0, P.z0 + 0.05, C('#3fb7c9')); gb('trim').box(P.x0, P.x1, -1.3, 0.0, P.z1 - 0.05, P.z1, C('#3fb7c9'));
  gb('trim').box(P.x0, P.x0 + 0.05, -1.3, 0.0, P.z0, P.z1, C('#3fb7c9')); gb('trim').box(P.x1 - 0.05, P.x1, -1.3, 0.0, P.z0, P.z1, C('#3fb7c9'));
  // hotel building
  building(-770, -753, 30, 120, 13, 'stucco', C('#ffffff'));
  const sign = neonTex('THE HOLLANDER', '#ff7ab8', { sub: 'POOL · DAYCLUB · HOTEL', subColor: '#7ff5ff' });
  signPlane(sign, 16, 4, -770.2, 10, 75, -Math.PI / 2, 2.6); signPlane(sign, 16, 4, -752.8, 10, 75, Math.PI / 2, 2.6);
  // loungers + umbrellas along the pool
  for (let x = P.x0 + 1; x < P.x1 - 0.5; x += 2.2) { addSeat('lounger', x, P.z0 - 3.5, 0, 0.35); addSeat('lounger', x, P.z1 + 3.5, Math.PI, 0.35); }
  // cabanas
  for (const cz of [z0 + 6, z1 - 6]) for (let x = x0 + 6; x < -775; x += 7) { const g = gb('trim'); g.box(x - 2.4, x + 2.4, 3.1, 3.3, cz - 2.4, cz + 2.4, C('#f7f3ea')); for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) g.box(x + sx - 0.08, x + sx + 0.08, 0, 3.1, cz + sz - 0.08, cz + sz + 0.08, C('#e0d6c2')); g.box(x - 2.2, x + 2.2, 0, 0.4, cz - 1.4, cz + 1.4, C('#f2f2f2')); addSeat('couch', x, cz, cz < 75 ? 0 : Math.PI, 0.4); addBox(x - 2.3, x + 2.3, cz - 1.5, cz + 1.5, -1, 0.5, 1); }
  // DJ booth facing the pool (east)
  const bx = -809, bz = 75;
  gb('trim').box(bx - 2.5, bx + 2.5, 0, 0.3, bz - 5, bz + 5, C('#f2f2f2')); gb('trim').box(bx + 0.1, bx + 1.0, 0.3, 1.35, bz - 2.2, bz + 2.2, C('#ffffff'));
  addBox(bx, bx + 1.1, bz - 2.3, bz + 2.3, -1, 1.4, 3); for (const s of [-1, 1]) addStatic('trim', place(cyl(0.32, 0.32, 0.06, 20), bx + 0.55, 1.38, bz + s * 1.25), C('#222'));
  signPlane(neonTex('TILEO', '#ffd166', { border: false }), 4, 0.9, bx + 1.02, 0.85, bz, Math.PI / 2, 2.0, false);
  for (const s of [-1, 1]) { gb('trim').box(bx - 0.6, bx + 0.9, 0.5, 3.4, bz + s * 4 - 0.7, bz + s * 4 + 0.7, C('#111')); addBox(bx - 0.6, bx + 0.9, bz + s * 4 - 0.7, bz + s * 4 + 0.7, -1, 3.4); }
  const hol = { id: 'hollander', name: 'THE HOLLANDER', outdoor: true, standX: bx - 0.5, standZ: bz, standYaw: Math.PI / 2, boothZ: bz, cx: bx, crowd: { x0: -806, x1: -799, z0: 66, z1: 84 }, rect: { x0: -814, x1: -775, z0: 40, z1: 110 }, heads: [], lasers: [], lightPos: [new THREE.Vector3(-800, 5, 66), new THREE.Vector3(-800, 5, 84)], light: ['#ff7ab8', '#19d3c5'], music: 'tileo' };
  INTERACT.push({ x: bx - 0.5, y: 1.2, z: bz, r: 2.6, label: 'Spin the Pool-Party Decks', kind: 'dj', club: hol, act: () => startDJ(hol) });
  WORLD.hollander = hol;
  // string lights over the pool
  const bulbs = [];
  for (const zz of [58, 70, 82, 94]) { for (let i = 0; i <= 24; i++) { const t = i / 24, x = lerp(-812, -772, t), y = 5.2 - Math.sin(t * Math.PI) * 1.2; bulbs.push({ x, y, z: zz, s: 1 }); } }
  for (const zz of [58, 70, 82, 94]) for (const x of [-812, -772]) { addStatic('metal', place(cyl(0.06, 0.08, 5.3, 6), x, 2.65, zz), C('#222')); addCircle(x, zz, 0.15, -1, 5); }
  WORLD.bulbs = instanced(new THREE.SphereGeometry(0.09, 8, 6), MAT.bulb, bulbs, false);
  for (const [px, pz] of [[-812, 30], [-812, 120], [-776, 30], [-776, 120], [-790, 20], [-790, 130]]) addPalm(px, pz, 1.1);
  WORLD.foodTrucks.push({ x: -726, z: 60, yaw: Math.PI, name: 'TACOS DEL GOLFO', color: '#7cff6b', item: 'taco', onRoadside: true });
}
function buildOverlook(x0, x1, z0, z1) {
  gb('concrete').flat(x0, x1, z0, z1, 0.03, C('#f1ebe0'), 6);
  for (let z = z0 + 6; z < z1; z += 16) { addPalm(x1 - 3, z); addLamp('post', x1 - 2, z + 8, 0); }
  for (let z = z0 + 12; z < z1 - 8; z += 30) addSeat('bench', x1 - 4.5, z, Math.PI / 2);
  billboard([['VISUALS BY JA-RELL', '900 92px Arial Black, Impact', '#ffffff', 170], ['PHOTOGRAPHY · FILM · BRAND CONTENT', '700 44px Segoe UI, Arial', '#ffe08a', 270], ['BOOK THE GOLDEN HOUR', 'italic 800 54px Segoe UI, Arial', '#ffffff', 370]], '#ff7a3d', '#a3245f', x0 + 12, z0 + 6, 0, Math.PI / 2 + 0.6, 18, 9);
}
function buildRiverwalk() {
  for (let z = -410; z < 386; z += 22) { addLamp('post', 172.2, z, 0); }
  for (let z = -400; z < 380; z += 45) { addSeat(rand() < 0.5 ? 'bench' : 'chair', 173.4, z + 10, -Math.PI / 2); addPalm(187.5, z + 24); }
  for (let x = 180; x < 240; x += 18) { addLamp('post', x, 398.2, 0); addPalm(x + 8, 388); }
  WORLD.foodTrucks.push({ x: 177, z: -150, yaw: 0, name: 'RIVERWALK GELATO', color: '#ff7ab8', item: 'gelato', noRoad: true });
}
function buildBeach() {
  for (let z = -410; z <= 410; z += 30) { addLamp('post', -821.5, z, 0, 0.06); addPalm(-817, z + 15, 1.1); }
  // umbrellas + loungers
  const ums = [], umCols = ['#ff3e7a', '#ffd166', '#19d3c5', '#ff9f43', '#8a4dff', '#ffffff'];
  for (let z = -390; z < 400; z += 14) for (const x of [-846, -862]) {
    if (Math.abs(z + 100) < 10) continue;
    const jx = x + rr(-2, 2), jz = z + rr(-3, 3);
    ums.push({ x: jx, y: sandH(jx), z: jz, ry: rand() * TAU, col: pick(umCols) });
    addSeat('lounger', jx - 1, jz + 1.4, -Math.PI / 2 + 0.2, sandH(jx) + 0.35); if (rand() < 0.6) addSeat('lounger', jx + 1, jz + 1.4, -Math.PI / 2 - 0.2, sandH(jx) + 0.35);
    addCircle(jx, jz, 0.15, -2, 3);
  }
  const ug = mergeGeos([tint(place(new THREE.ConeGeometry(1.9, 0.6, 12, 1, true), 0, 2.35, 0), WHITE), tint(place(cyl(0.035, 0.035, 2.4, 5), 0, 1.2, 0), C('#eeeeee'))]);
  instanced(ug, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), ums, true);
  // lifeguard towers
  for (const z of [-250, 150]) { const x = -872, y = sandH(x), g = gb('paint'); g.box(x - 1.6, x + 1.6, y + 2.2, y + 4.4, z - 1.6, z + 1.6, C(z < 0 ? '#ff6b9a' : '#4fd8e8')); g.box(x - 1.9, x + 1.9, y + 4.4, y + 4.6, z - 1.9, z + 1.9, C('#ffffff')); for (const sx of [-1.4, 1.4]) for (const sz of [-1.4, 1.4]) g.box(x + sx - 0.08, x + sx + 0.08, y, y + 2.2, z + sz - 0.08, z + sz + 0.08, C('#f4f4f4')); g.box(x - 2.8, x - 1.6, y + 2.15, y + 2.25, z - 0.6, z + 0.6, C('#f4f4f4')); addBox(x - 1.6, x + 1.6, z - 1.6, z + 1.6, y - 1, y + 4.6, 3); }
  // parked beach cruisers (racks at the boardwalk)
  const bikeCols = ['#4fd8e8', '#ff7ab8', '#ffd166', '#7cff6b', '#ffffff', '#ff9f43'];
  for (const z0 of [-180, 40, 260]) for (let i = 0; i < 6; i++) {
    const x = -826, z = z0 + i * 1.1, g = gb('metal'), c = C(bikeCols[i % 6]);
    for (const wx of [0, 1.1]) { const t = new THREE.TorusGeometry(0.33, 0.03, 6, 18); place(t, x + wx, 0.4, z); tint(t, C('#151515')); batch('metal', t); }
    g.box(x, x + 1.1, 0.62, 0.68, z - 0.03, z + 0.03, c); g.box(x + 0.5, x + 0.56, 0.4, 0.95, z - 0.03, z + 0.03, c); g.box(x + 0.95, x + 1.05, 0.6, 1.05, z - 0.03, z + 0.03, c); g.box(x + 0.9, x + 1.1, 1.05, 1.1, z - 0.3, z + 0.3, C('#222')); g.box(x + 0.35, x + 0.65, 0.97, 1.03, z - 0.1, z + 0.1, C('#5a3a22'));
  }
  addBox(-827, -824.5, -181, -173, -1, 1.1, 3); addBox(-827, -824.5, 39, 47, -1, 1.1, 3); addBox(-827, -824.5, 259, 267, -1, 1.1, 3);
  // volleyball net
  { const g = gb('metal'); g.box(-880.1, -879.9, sandH(-880), sandH(-880) + 2.5, 290 - 4.6, 290 - 4.4, C('#ddd')); g.box(-880.1, -879.9, sandH(-880), sandH(-880) + 2.5, 290 + 4.4, 290 + 4.6, C('#ddd')); gb('trim').box(-880.03, -879.97, sandH(-880) + 1.5, sandH(-880) + 2.4, 290 - 4.4, 290 + 4.4, C('#f4f4f4')); }
  // pier
  const P = PIER, wood = gb('wood');
  for (let x = P.x0; x < P.x1; x += 4) { const xb = Math.min(x + 4, P.x1), ya = pierH(x), yb = pierH(xb); wood.quad([x, ya, P.z - P.hw], [x, ya, P.z + P.hw], [xb, yb, P.z + P.hw], [xb, yb, P.z - P.hw], [0, 1, 0], [[P.z / 4 - 1.5, x / 4], [P.z / 4 + 1.5, x / 4], [P.z / 4 + 1.5, xb / 4], [P.z / 4 - 1.5, xb / 4]], WHITE); }
  gb('wood').box(P.x0, -880, P.h - 0.6, P.h - 0.02, P.z - P.hw, P.z + P.hw, C('#8a7560'), 4, 4, 63 - 4);
  for (let x = P.x0 + 2; x < -885; x += 6) for (const s of [-1, 1]) { addStatic('trim', place(cyl(0.22, 0.22, P.h + 5, 8), x, (P.h - 5) / 2, P.z + s * (P.hw - 0.3)), C('#6b5a48')); addCircle(x, P.z + s * (P.hw - 0.3), 0.3, -6, P.h - 0.5, M_BOAT); }
  addBox(P.x0, -885, P.z - P.hw, P.z + P.hw, -6, P.h - 0.6, M_BOAT, 'pier');
  railing(P.x0, P.z - P.hw + 0.1, -880, P.z - P.hw + 0.1, [], { y0: P.h, color: '#f2f2f2', key: 'paint' });
  railing(P.x0, P.z + P.hw - 0.1, -880, P.z + P.hw - 0.1, [], { y0: P.h, color: '#f2f2f2', key: 'paint' });
  railing(P.x0 + 0.1, P.z - P.hw, P.x0 + 0.1, P.z + P.hw, [], { y0: P.h, color: '#f2f2f2', key: 'paint' });
  for (let x = P.x0 + 8; x < -884; x += 15) { addLamp('post', x, P.z - P.hw + 0.6, 0, P.h); addLamp('post', x + 7, P.z + P.hw - 0.6, 0, P.h); }
  for (let x = P.x0 + 30; x < -900; x += 30) { addSeat('bench', x, P.z - P.hw + 1.4, 0, P.h); }
  { const g = gb('paint'), x = P.x0 + 10, y = P.h; g.box(x - 7, x + 7, y + 3.4, y + 3.7, P.z - 5.5, P.z + 5.5, C('#2fb8c6')); for (const sx of [-6.5, 6.5]) for (const sz of [-5, 5]) { g.box(x + sx - 0.12, x + sx + 0.12, y, y + 3.4, P.z + sz - 0.12, P.z + sz + 0.12, C('#ffffff')); addCircle(x + sx, P.z + sz, 0.2, y - 1, y + 3.4); } }
  signPlane(neonTex('CLEARWATER PIER', '#4fd8e8', { sub: 'SUNSETS NIGHTLY', subColor: '#ff9f43' }), 8, 2, -872, P.h + 3.5, P.z, Math.PI / 2, 2.2);
  gb('metal').box(-872.3, -871.9, 0, P.h + 2.5, P.z - 4.2, P.z - 3.8, C('#333')); gb('metal').box(-872.3, -871.9, 0, P.h + 2.5, P.z + 3.8, P.z + 4.2, C('#333'));
  // beach access food truck + vending
  WORLD.foodTrucks.push({ x: -800, z: -60, yaw: -Math.PI / 2, name: 'BEACH BITES', color: '#ffd166', item: 'taco', noRoad: true });
}
function buildStreetProps() {
  // benches + trash cans + hydrants along downtown sidewalks
  const cans = [], hyd = [];
  const seen = new Set();
  for (const n of NODES) {
    if (!LANDS.some(L => inRect(n.x, n.z, L)) || n.x < 0 && n.x > -560) continue;
    for (const [sx, sz] of [[1, 1], [-1, -1]]) {
      const x = n.x + sx * 10.2, z = n.z + sz * 10.2; if (!LANDS.some(L => inRect(x, z, L)) || (x > 168 && x < 192)) continue;
      const k = Math.round(x) + ',' + Math.round(z); if (seen.has(k)) continue; seen.add(k);
      if (x > 378 && x < 908 && z > -288 && z < -277) continue;   // TECO streetcar corridor
      if (sx > 0) cans.push({ x, z }); else hyd.push({ x, y: 0, z, ry: 0 });
    }
  }
  for (let z = -380; z < 380; z += 60) cans.push({ x: 174.5, z });
  for (let z = -380; z < 380; z += 80) cans.push({ x: -824, z: z + 20 });
  WORLD.trashCans = cans.concat(YB.cans || []);
  const hg = mergeGeos([tint(place(cyl(0.16, 0.2, 0.6, 10), 0, 0.3, 0), C('#e0261b')), tint(place(new THREE.SphereGeometry(0.17, 10, 6, 0, TAU, 0, Math.PI / 2), 0, 0.6, 0), C('#e0261b')), tint(place(cyl(0.07, 0.07, 0.5, 8), 0, 0.42, 0, 0, 0, Math.PI / 2), C('#d1d1d1'))]);
  instanced(hg, MAT.paint, hyd, true); for (const h of hyd) addCircle(h.x, h.z, 0.25, -1, 0.8, 3, 'hydrant');
  // construction zone cones + street signs (dynamic props created in props system)
  const cones = []; for (let z = -185; z < -120; z += 3.2) cones.push({ x: 303.5, z }); for (let x = 340; x < 380; x += 3) cones.push({ x, z: 103.5 }); for (let x = -500; x < -380; x += 12) cones.push({ x, z: 7.6 });
  for (let i = 0; i < 6; i++) cones.push({ x: 560 + i * 1.5, z: -190.5 });
  WORLD.cones = cones;
  const signs = []; for (const n of NODES) { if (!LANDS.some(L => inRect(n.x, n.z, L))) continue; if (n.x > 378 && n.x < 908 && n.z === YS.z8) continue; signs.push({ x: n.x - 9.3, z: n.z - 9.3 }); } WORLD.streetSigns = signs;
  // vending machines + ATMs
  WORLD.vending = [{ x: 191.2, z: -110, yaw: -Math.PI / 2 }, { x: 309.6, z: 12, yaw: -Math.PI / 2 }, { x: -829, z: -120, yaw: -Math.PI / 2 }, { x: -882, z: -95, yaw: Math.PI, y: PIER.h }, { x: 591, z: -210.4, yaw: 0 }, { x: 80.6, z: 12, yaw: Math.PI / 2 }];
  WORLD.atms = [{ x: 428.8, z: 18, yaw: Math.PI }, { x: 612.5, z: -189.7, yaw: Math.PI }, { x: 290.6, z: 91, yaw: Math.PI / 2 }, { x: -748.6, z: -13, yaw: Math.PI / 2 }, { x: 52, z: -9.4, yaw: 0 }];
}
function buildVendingATMFood() {
  const vt = neonTex('ICE COLD', '#4dd2ff', { sub: 'DRINKS & SNACKS', subColor: '#ffffff', w: 512, h: 512 });
  const at = neonTex('ATM', '#3dff7a', { sub: 'BAY CITY CREDIT UNION', subColor: '#ffffff', w: 512, h: 512 });
  const vf = [], af = [];
  for (const v of WORLD.vending) {
    const y = v.y || 0, s = Math.sin(v.yaw), c = Math.cos(v.yaw);
    const g = place(box(1.0, 1.9, 0.8), v.x, y + 0.95, v.z, 0, v.yaw); tint(g, C('#1d3c78')); batch('paint', g);
    const f = new THREE.PlaneGeometry(0.85, 1.5); place(f, v.x + s * 0.41, y + 1.05, v.z + c * 0.41, 0, v.yaw); vf.push(f);
    addCircle(v.x, v.z, 0.6, y - 1, y + 2, 3, 'vending');
    INTERACT.push({ x: v.x + s * 0.9, y: y + 1, z: v.z + c * 0.9, r: 1.8, label: 'Buy a Cold Drink ($2)', kind: 'vending', act: () => buyItem('soda') });
  }
  for (const a of WORLD.atms) {
    const s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    const g = place(box(0.8, 1.7, 0.6), a.x, 0.85, a.z, 0, a.yaw); tint(g, C('#3b3f46')); batch('metal', g);
    const f = new THREE.PlaneGeometry(0.6, 0.6); place(f, a.x + s * 0.31, 1.3, a.z + c * 0.31, 0, a.yaw); af.push(f);
    addCircle(a.x, a.z, 0.5, -1, 2, 3, 'atm');
    INTERACT.push({ x: a.x + s * 0.8, y: 1, z: a.z + c * 0.8, r: 1.6, label: 'Use ATM', kind: 'atm', act: () => useATM() });
  }
  const vm = neonMat(vt, 1.4), am = neonMat(at, 1.6);
  scene.add(new THREE.Mesh(mergeGeos(vf), vm)); scene.add(new THREE.Mesh(mergeGeos(af), am));
  // food trucks
  for (const t of WORLD.foodTrucks) {
    const s = Math.sin(t.yaw), c = Math.cos(t.yaw), rx = c, rz = -s; // local +x
    const parts = [];
    const L = (lx, ly, lz) => [t.x + rx * lx + s * lz, ly, t.z + rz * lx + c * lz];
    const grp = new THREE.Group(); grp.position.set(t.x, 0, t.z); grp.rotation.y = t.yaw; scene.add(grp);
    const body = new THREE.Mesh(mergeGeos([tint(place(box(2.4, 2.4, 5.2), 0, 1.75, -0.3), C('#f4f4f4')), tint(place(box(2.3, 1.6, 1.6), 0, 1.35, 2.95), C(t.color)), tint(place(box(2.2, 0.7, 1.2), 0, 2.0, 3.25), C('#20303a')), tint(place(box(0.05, 1.0, 2.6), 1.22, 2.0, -0.4), C('#2a2a2a')), tint(place(box(2.5, 0.12, 1.2), 0, 2.85, -0.4), C(t.color))]), MAT.paint);
    body.castShadow = true; grp.add(body);
    for (const [wx, wz] of [[-1.1, 2.6], [1.1, 2.6], [-1.1, -1.8], [1.1, -1.8]]) { const w = new THREE.Mesh(place(cyl(0.4, 0.4, 0.3, 14), wx, 0.4, wz, 0, 0, Math.PI / 2), MAT.trim); grp.add(w); }
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), neonMat(neonTex(t.name, t.color, { border: true }), 1.8)); sm.position.set(1.23, 3.4, -0.4); sm.rotation.y = Math.PI / 2; grp.add(sm);
    const wx = t.x + rx * 1.8 - s * 0.4, wz = t.z + rz * 1.8 - c * 0.4;
    addBox(Math.min(L(-1.3, 0, -3)[0], L(1.3, 0, 3.8)[0]), Math.max(L(-1.3, 0, -3)[0], L(1.3, 0, 3.8)[0]), Math.min(L(-1.3, 0, -3)[2], L(1.3, 0, 3.8)[2]), Math.max(L(-1.3, 0, -3)[2], L(1.3, 0, 3.8)[2]), -1, 3.2, 7, 'truck');
    const lbl = t.item === 'cuban' ? 'Buy a Cuban Sandwich ($9)' : t.item === 'gelato' ? 'Buy Gelato ($6)' : 'Buy Tacos ($8)';
    INTERACT.push({ x: wx, y: 1.2, z: wz, r: 2.6, label: lbl, kind: 'food', act: () => buyItem(t.item) });
  }
}
function buildBillboards() {
  billboard([['DJ TILEO', '900 150px Arial Black, Impact', '#ffd166', 190], ['LIVE @ SHOWBAR · YBOR CITY', '800 52px Segoe UI, Arial', '#ffffff', 310], ['FRIDAY · 10PM · HOOD STARDOM ENT.', '700 40px Segoe UI, Arial', '#ffb3d9', 400]], '#2a0a4a', '#c4161c', 118, 34, 12, -Math.PI / 2, 20, 10);
  billboard([['TILEO FM', '900 140px Arial Black, Impact', '#ffffff', 200], ['PROGRESSIVE · TECH HOUSE · 24/7', '700 46px Segoe UI, Arial', '#7ff5ff', 320], ['TAMPA BAY’S UNDERGROUND', 'italic 700 44px Segoe UI, Arial', '#ffd166', 400]], '#0c1a4a', '#7a2bff', 911, -56, 14, -Math.PI / 2, 18, 9);
  billboard([['813', '900 190px Arial Black, Impact', '#ffd166', 200], ['HIP-HOP & R&B', '800 70px Segoe UI, Arial', '#ffffff', 330]], '#111111', '#c4161c', -572, 128, 4, Math.PI / 2, 14, 7);
  billboard([['HOOD STARDOM', '900 110px Arial Black, Impact', '#ffd166', 200], ['ENTERTAINMENT', '800 60px Segoe UI, Arial', '#ffffff', 300], ['ARTISTS · EVENTS · DJ BOOKINGS', '700 38px Segoe UI, Arial', '#ff8a8a', 390]], '#1a1a1a', '#5a0f14', 181, 250, 9, -Math.PI / 2, 22, 11);
}
function buildMinorFinish() {
  // fountain water, pool water, marina sign
  if (WORLD.fountainWater) { const m = new THREE.Mesh(WORLD.fountainWater, new THREE.MeshStandardMaterial({ color: 0x5fb8d8, roughness: 0.05, metalness: 0.4 })); scene.add(m); }
  if (WORLD.poolGeo) { const m = new THREE.Mesh(WORLD.poolGeo, MAT.poolWater); m.position.y = 0.05; /* above the land slab (y 0), inside the raised coping */ scene.add(m); WORLD.poolMesh = m; }
  if (WORLD.marinaSign) signPlane(neonTex('BAYFRONT MARINA', '#4fd8e8', { sub: 'SPEEDBOAT RENTALS', subColor: '#ffffff' }), 9, 2.25, WORLD.marinaSign.x, 5.5, WORLD.marinaSign.z, 0, 1.8);
  // aviation lights
  if (AVIATION.length) WORLD.aviation = instanced(new THREE.SphereGeometry(0.35, 8, 6), MAT.aviation, AVIATION.map(a => ({ x: a.x, y: a.y, z: a.z })), false);
  // palms + seats
  WORLD.palms = instanced(palmFrondGeometry(), MAT.palm, PALMS, true); WORLD.palmTrunks = instanced(palmTrunkGeometry(), MAT.palmTrunk, PALMS, true);
  const benches = SEATS.filter(s => s.kind === 'bench' || s.kind === 'chair').map(s => ({ x: s.x - Math.sin(s.yaw) * 0.05, y: s.y, z: s.z - Math.cos(s.yaw) * 0.05, ry: s.yaw }));
  instanced(benchGeometry(), MAT.trim, benches, true);
  for (const s of SEATS) if (s.kind === 'bench' || s.kind === 'chair') addBox(s.x - 0.9 * Math.abs(Math.cos(s.yaw)) - 0.3 * Math.abs(Math.sin(s.yaw)), s.x + 0.9 * Math.abs(Math.cos(s.yaw)) + 0.3 * Math.abs(Math.sin(s.yaw)), s.z - 0.9 * Math.abs(Math.sin(s.yaw)) - 0.3 * Math.abs(Math.cos(s.yaw)), s.z + 0.9 * Math.abs(Math.sin(s.yaw)) + 0.3 * Math.abs(Math.cos(s.yaw)), s.y - 1, s.y + 0.95, 3, 'bench');
  const loungers = SEATS.filter(s => s.kind === 'lounger').map(s => ({ x: s.x, y: s.y - 0.35, z: s.z, ry: s.yaw }));
  instanced(loungerGeometry(), MAT.trim, loungers, true);
}
const WORLD = { foodTrucks: [] };
/** Turn all builders/batches into a handful of merged meshes. */
function finalizeWorld() {
  const shadowKeys = new Set(['glass', 'office', 'ybor', 'stucco', 'brick', 'roof', 'trim', 'metal', 'paint', 'concrete', 'wood']);
  const noReceive = new Set(['led', 'softbox', 'screen', 'bottles']);
  const matFor = k => MAT[k] || MAT.trim;
  const keys = new Set([...Object.keys(GBS), ...Object.keys(BATCH)]);
  for (const k of keys) {
    const list = []; if (GBS[k]) list.push(GBS[k].geo()); if (BATCH[k]) list.push(...BATCH[k]);
    const geo = list.length === 1 ? list[0] : mergeGeos(list);
    const m = new THREE.Mesh(geo, matFor(k));
    m.castShadow = shadowKeys.has(k); m.receiveShadow = !noReceive.has(k);
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.updateMatrix();
    scene.add(m); WORLD['mesh_' + k] = m;
  }
}
async function buildWorld(progress) {
  initMaterials();
  buildRoadGraph();
  buildGround(); await progress(0.42, 'Paving Kennedy Blvd…');
  buildRoads(); buildEdges(); await progress(0.48, 'Raising the Howard Frankland…');
  buildBridges(); await progress(0.54, 'Building the Downtown skyline…');
  buildDistricts(); buildHQ(); await progress(0.6, 'Lighting up Ybor City neon…');
  buildYbor(); buildLifeWorld(); buildRiverwalk(); buildBeach(); await progress(0.66, 'Planting palm trees…');
  lampsAlongRoads(); buildStreetProps(); buildVendingATMFood(); buildBillboards();
  buildLampMeshes(); buildMinorFinish(); finalizeWorld();
}
/** Per-frame world animation: emissive night lights, neon flicker, club lights, LED strips. */
function updateWorldLights(dt) {
  const n = LIGHTS.lampsOn, wg = LIGHTS.windowGlow;
  MAT.glass.emissiveIntensity = wg * 0.9; MAT.office.emissiveIntensity = wg; MAT.ybor.emissiveIntensity = wg * 0.9; MAT.stucco.emissiveIntensity = wg * 0.85;
  MAT.lampHead.emissiveIntensity = 0.05 + n * 6; MAT.bulb.emissiveIntensity = 0.2 + n * 7;
  MAT.glowDecal.opacity = n * 0.55;
  MAT.aviation.emissiveIntensity = (Math.sin(G.elapsed * 3) > 0.3 ? 8 : 0.2) * (0.3 + 0.7 * n);
  const hue = (G.elapsed * 0.03) % 1; MAT.led.emissive.setHSL(hue, 0.9, 0.55); MAT.led.emissiveIntensity = 0.6 + n * 3.2;
  if (MAT.winLit) MAT.winLit.emissiveIntensity = wg * 1.1;
  for (const m of NEON_MATS) { const flick = m.userData.billboard || m.userData.steady ? 1 : (Math.random() < 0.002 ? 0.3 : 1); m.emissiveIntensity = m.userData.base * (m.userData.billboard ? n : (0.45 + 0.55 * n)) * flick; }
  MAT.poolWater.uniforms.uTime.value = G.elapsed; MAT.poolWater.uniforms.uDay.value = LIGHTS.dayF;
  MAT.dance.emissiveIntensity = 1.2 + (DJ.active ? DJ.pulse * 3 : 0);
  if (MAT.dance.map) { const step = Math.floor(G.elapsed * (DJ.active ? 4.13 : 1)) % 8; MAT.dance.map.offset.set(step / 8, 0); }
  // club moving heads + lasers
  for (const c of INTERIORS) {
    if (!c.heads) continue;
    const near = G.focus.distanceToSquared(_v1.set(c.cx || 0, c.baseY || 0, c.boothZ || 0)) < 70 * 70; c.heads.forEach(h => h.visible = near); c.lasers.forEach(l => l.visible = near); if (!near) continue;
    const beat = AUDIO.beatPhase || 0, dj = DJ.active && DJ.club === c;
    c.heads.forEach((h, i) => { h.position.y = (h.userData.by ?? (c.h || 8) - 1.35) + Math.sin(G.elapsed * 2 + i) * 0.1; });
    if (c.headMats) c.headMats.forEach((m, i) => { m.emissiveIntensity = (dj && DJ.strobe > 0) ? (Math.sin(G.elapsed * 60) > 0 ? 12 : 0) : 2 + 4 * Math.pow(1 - beat, 3) * (i === Math.floor(G.elapsed * 2) % 2 ? 1 : 0.3); });
    c.lasers.forEach((l, i) => { l.rotation.z = Math.sin(G.elapsed * (0.8 + i * 0.3) + i) * 0.7; });
    if (c.laserMat) c.laserMat.opacity = dj ? 0.25 + 0.4 * (1 - beat) : 0.18;
  }
}
