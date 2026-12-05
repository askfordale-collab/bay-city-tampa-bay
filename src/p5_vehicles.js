
/* =====================================================================================
   11. VEHICLES — procedural car/boat models, arcade-realistic physics, traffic AI, police
   ===================================================================================== */
const VEHICLES = [];
const VSPEC = {
  sonata: { name: 'Blue Sonata', model: '2018 Hyundai Sonata Sport', kind: 'sedan', len: 4.86, wid: 1.86, R: 0.35, wb: 2.8, maxSpeed: 53, accel: 10.5, brake: 21, grip: 7.6, mass: 1500, sunroof: true, color: '#1d4fb0' },
  convertible: { name: 'Red Convertible', model: 'Red exotic convertible', kind: 'exotic', len: 4.6, wid: 1.98, R: 0.36, wb: 2.65, maxSpeed: 80, accel: 16.5, brake: 27, grip: 9.2, mass: 1400, convertible: true, color: '#c4161c' },
  supercar: { name: 'Supercar', model: 'Exotic coupe', kind: 'exotic', len: 4.6, wid: 1.98, R: 0.36, wb: 2.65, maxSpeed: 84, accel: 17.5, brake: 28, grip: 9.4, mass: 1450, color: '#ffcc00' },
  police: { name: 'Tampa PD Cruiser', model: 'Police interceptor', kind: 'sedan', len: 5.0, wid: 1.95, R: 0.36, wb: 2.9, maxSpeed: 62, accel: 13.5, brake: 24, grip: 8.2, mass: 1800, police: true, color: '#0f1115' },
  sedan: { name: 'Sedan', kind: 'sedan', len: 4.8, wid: 1.84, R: 0.34, wb: 2.75, maxSpeed: 46, accel: 9, brake: 19, grip: 7, mass: 1450 },
  taxi: { name: 'Taxi', kind: 'sedan', len: 4.9, wid: 1.86, R: 0.34, wb: 2.8, maxSpeed: 46, accel: 9, brake: 19, grip: 7, mass: 1500, taxi: true, color: '#ffc61a' },
  suv: { name: 'SUV', kind: 'suv', len: 4.95, wid: 1.98, R: 0.41, wb: 2.9, maxSpeed: 44, accel: 8.5, brake: 18, grip: 6.4, mass: 2100 },
  pickup: { name: 'Pickup', kind: 'pickup', len: 5.6, wid: 2.0, R: 0.42, wb: 3.4, maxSpeed: 43, accel: 8.2, brake: 18, grip: 6.2, mass: 2300 },
  boat: { name: 'Speedboat', kind: 'boat', len: 6.6, wid: 2.3, R: 0.3, wb: 4, maxSpeed: 34, accel: 7.5, brake: 6, grip: 1.6, mass: 1800, boat: true, color: '#ffffff' },
};
const KIND_DIMS = {
  sedan: { seatY: 0.48, driverX: 0.38, seatZ: -0.15, dashY: 0.95, dashZ: 0.72, mirror: [0, 1.31, 0.38], roof: 1.44 },
  exotic: { seatY: 0.3, driverX: 0.4, seatZ: -0.35, dashY: 0.78, dashZ: 0.42, mirror: [0, 1.06, 0.12], roof: 1.15 },
  suv: { seatY: 0.78, driverX: 0.42, seatZ: 0.05, dashY: 1.25, dashZ: 0.95, mirror: [0, 1.62, 0.72], roof: 1.76 },
  pickup: { seatY: 0.8, driverX: 0.42, seatZ: 0.35, dashY: 1.27, dashZ: 1.25, mirror: [0, 1.62, 1.02], roof: 1.76 },
  boat: { seatY: 0.62, driverX: 0.42, seatZ: 0.2, dashY: 1.0, dashZ: 0.75, mirror: [0, 1.4, 0.9], roof: 1.4 },
};
const VMAT = {};
const _wheelGeo = new Map();
function initVehicleAssets() {
  VMAT.glass = new THREE.MeshStandardMaterial({ color: 0x0c121a, roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.62, envMapIntensity: 1.6 });
  VMAT.trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  VMAT.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.45 });
  VMAT.interior = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  VMAT.skid = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
}
function wheelGeo(R) {
  if (_wheelGeo.has(R)) return _wheelGeo.get(R);
  const parts = [tint(place(new THREE.CylinderGeometry(R, R, 0.26, 20), 0, 0, 0, 0, 0, Math.PI / 2), C('#141414')),
    tint(place(new THREE.CylinderGeometry(R * 0.66, R * 0.66, 0.27, 16), 0, 0, 0, 0, 0, Math.PI / 2), C('#c9ccd1')),
    tint(place(new THREE.CylinderGeometry(R * 0.2, R * 0.2, 0.285, 8), 0, 0, 0, 0, 0, Math.PI / 2), C('#2a2a2a'))];
  for (let i = 0; i < 5; i++) parts.push(tint(place(new THREE.BoxGeometry(0.29, R * 1.1, 0.07), 0, 0, 0, i / 5 * Math.PI, 0, 0), C('#9ea3aa')));
  const g = mergeGeos(parts); _wheelGeo.set(R, g); return g;
}
function profileFor(kind, L, sp) {
  const hl = L / 2;
  if (kind === 'sedan') return { bottom: 0.3, top: [[hl, 0.42], [hl + 0.03, 0.62], [hl - 0.06, 0.79], [hl - 0.55, 0.9], [0.98, 0.98], [-1.45, 1.02], [-hl + 0.3, 1.0], [-hl + 0.03, 0.88], [-hl - 0.02, 0.62], [-hl, 0.42]],
    glass: [[1.0, 0.98], [0.18, 1.42], [-0.8, 1.45], [-1.6, 1.02]], roof: [0.22, -0.82, 1.43] };
  if (kind === 'exotic') return { bottom: 0.2, top: [[hl, 0.32], [hl + 0.05, 0.52], [hl - 0.25, 0.72], [1.6, 0.86], [0.75, 0.88], [0.45, 0.9], [-0.75, 0.92], [-1.2, 0.95], [-hl + 0.18, 0.97], [-hl, 0.85], [-hl - 0.02, 0.48], [-hl, 0.32]],
    glass: sp.convertible ? null : [[0.52, 0.86], [-0.15, 1.17], [-0.85, 1.14], [-1.5, 0.93]], roof: sp.convertible ? null : [-0.1, -0.85, 1.15] };
  if (kind === 'suv') return { bottom: 0.42, top: [[hl, 0.55], [hl + 0.03, 0.85], [hl - 0.1, 1.05], [1.35, 1.15], [1.2, 1.19], [-hl + 0.1, 1.22], [-hl, 1.16], [-hl - 0.02, 0.7], [-hl, 0.55]],
    glass: [[1.22, 1.18], [0.62, 1.74], [-hl + 0.22, 1.77], [-hl + 0.12, 1.21]], roof: [0.66, -hl + 0.2, 1.75] };
  if (kind === 'pickup') return { bottom: 0.45, top: [[hl, 0.58], [hl + 0.03, 0.9], [hl - 0.1, 1.08], [1.55, 1.15], [1.38, 1.18], [-0.75, 1.2], [-0.8, 1.05], [-hl, 1.05], [-hl - 0.02, 0.7], [-hl, 0.58]],
    glass: [[1.4, 1.17], [0.85, 1.73], [-0.62, 1.75], [-0.72, 1.19]], roof: [0.88, -0.62, 1.74] };
}
function extrudeSide(points, W, bevel = 0.06) {
  const sh = new THREE.Shape(); sh.moveTo(points[0][0], points[0][1]); for (let i = 1; i < points.length; i++) sh.lineTo(points[i][0], points[i][1]);
  const bt = Math.min(bevel, W * 0.2), depth = Math.max(0.01, W - 2 * bt);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: bevel * 0.7, bevelSegments: 3, curveSegments: 4 });
  g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); return smoothGeo(g);
}
/** Weld vertices by position and recompute normals → smooth (non-faceted) car paint shading. */
function smoothGeo(g) {
  const p = g.attributes.position, map = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4); let id = map.get(k); if (id === undefined) { id = pos.length / 3; map.set(k, id); pos.push(x, y, z); } idx.push(id); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setIndex(idx); out.computeVertexNormals(); g.dispose(); return out;
}
function bodyShape(pr, L, wheelZ, R) {
  const hl = L / 2, pts = [[-hl, pr.bottom]], ar = R + 0.08;
  for (const wz of wheelZ) { pts.push([wz - ar, pr.bottom]); for (let i = 0; i <= 10; i++) { const a = Math.PI - Math.PI * i / 10; pts.push([wz + ar * Math.cos(a), R + ar * Math.sin(a) * 0.95]); } pts.push([wz + ar, pr.bottom]); }
  pts.push([hl, pr.bottom]); for (const p of pr.top) pts.push(p);
  return pts;
}
/** Build a complete car model as a group hierarchy. */
function buildCarModel(sp, color) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const L = sp.len, W = sp.wid, R = sp.R, kind = sp.kind, D = KIND_DIMS[kind];
  const paint = new THREE.MeshPhysicalMaterial({ color: C(color), metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 });
  const out = { root, body, wheels: [], paint, D };
  const trimParts = [], intParts = [];
  if (kind === 'boat') return buildBoatModel(sp, color, out, paint);
  const pr = profileFor(kind, L, sp), wz = [-sp.wb / 2 + (kind === 'pickup' ? -0.15 : 0.02), sp.wb / 2 + (kind === 'pickup' ? -0.15 : 0.02)];
  const bodyMesh = new THREE.Mesh(extrudeSide(bodyShape(pr, L, wz, R), W, 0.07), paint); bodyMesh.castShadow = true; bodyMesh.receiveShadow = true; body.add(bodyMesh);
  if (pr.glass) { const gm = new THREE.Mesh(extrudeSide(pr.glass, W - 0.32, 0.05), VMAT.glass); body.add(gm); out.glass = gm; }
  if (pr.roof) {
    const rl = pr.roof[0] - pr.roof[1], rz = (pr.roof[0] + pr.roof[1]) / 2;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W - 0.26, 0.06, rl), paint); roof.position.set(0, pr.roof[2] + 0.02, rz); roof.castShadow = true; body.add(roof);
    for (const s of [-1, 1]) trimParts.push(tint(place(box(0.07, 0.42, 0.12), s * (W / 2 - 0.16), pr.roof[2] - 0.22, rz - 0.05), C('#111')));
    if (sp.sunroof) {
      const hole = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.012, 0.62), new THREE.MeshBasicMaterial({ color: 0x050505 })); hole.position.set(0, pr.roof[2] + 0.056, rz + 0.12); body.add(hole);
      const sr = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.66), VMAT.glass); sr.position.set(0, pr.roof[2] + 0.07, rz + 0.12); body.add(sr);
      out.sunroof = { mesh: sr, base: sr.position.clone(), t: 0 };
    }
  }
  if (sp.convertible) {
    const ws = new THREE.Mesh(extrudeSide([[0.52, 0.86], [0.06, 1.16], [0.0, 1.16], [0.46, 0.86]], W - 0.36, 0.02), VMAT.glass); body.add(ws);
    trimParts.push(tint(place(box(W - 0.3, 0.05, 0.06), 0, 1.17, 0.03), C('#111')));
    for (const s of [-1, 1]) trimParts.push(tint(place(box(0.06, 0.4, 0.06), s * (W / 2 - 0.2), 0.96, 0.28, -0.6), C('#111')));
    trimParts.push(tint(place(box(W - 0.5, 0.06, 0.4), 0, 1.0, -hlOf(L) + 0.22), C('#111'))); // spoiler
    for (const s of [-1, 1]) trimParts.push(tint(place(box(0.08, 0.16, 0.08), s * 0.6, 0.93, -hlOf(L) + 0.25), C('#111')));
  }
  if (kind === 'pickup') { const bed = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.06, 1.85), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 })); bed.position.set(0, 0.98, -1.7); body.add(bed); }
  const hl = L / 2;
  // grille, bumpers, mirrors, plate
  trimParts.push(tint(place(box(W * 0.56, kind === 'exotic' ? 0.12 : 0.2, 0.06), 0, kind === 'exotic' ? 0.38 : 0.58, hl + 0.02), C('#0d0d0d')));
  trimParts.push(tint(place(box(W - 0.1, 0.12, 0.12), 0, pr.bottom + 0.08, hl - 0.02), C('#161616')));
  trimParts.push(tint(place(box(W - 0.1, 0.12, 0.12), 0, pr.bottom + 0.08, -hl + 0.02), C('#161616')));
  trimParts.push(tint(place(box(0.42, 0.13, 0.02), 0, pr.bottom + 0.3, -hl - 0.02), C('#e8e8e8')));
  for (const s of [-1, 1]) trimParts.push(tint(place(box(0.16, 0.1, 0.22), s * (W / 2 + 0.08), D.dashY + 0.02, D.dashZ + 0.15), C(kind === 'exotic' ? color : '#151515')));
  if (sp.police) { trimParts.push(tint(place(box(W * 0.7, 0.4, 0.1), 0, 0.55, hl + 0.12), C('#111'))); }
  // lights
  const headMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, emissive: 0xfff3d6, emissiveIntensity: 0.2, roughness: 0.1, metalness: 0.5 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0.4 });
  const sigL = new THREE.MeshStandardMaterial({ color: 0x553300, emissive: 0xff9a00, emissiveIntensity: 0 }), sigR = sigL.clone();
  const hy = kind === 'exotic' ? 0.5 : kind === 'sedan' ? 0.7 : 0.88, ty = kind === 'exotic' ? 0.74 : kind === 'sedan' ? 0.84 : 0.98;
  const hg = mergeGeos([place(box(0.42, 0.09, 0.08), W / 2 - 0.3, hy, hl - 0.02, 0, 0.12), place(box(0.42, 0.09, 0.08), -W / 2 + 0.3, hy, hl - 0.02, 0, -0.12)]);
  const tg = mergeGeos([place(box(0.46, 0.1, 0.06), W / 2 - 0.27, ty, -hl + 0.02), place(box(0.46, 0.1, 0.06), -W / 2 + 0.27, ty, -hl + 0.02), place(box(W * 0.5, 0.04, 0.05), 0, ty + 0.04, -hl + 0.03)]);
  body.add(new THREE.Mesh(hg, headMat)); body.add(new THREE.Mesh(tg, tailMat));
  body.add(new THREE.Mesh(mergeGeos([place(box(0.12, 0.07, 0.07), W / 2 - 0.08, hy - 0.08, hl - 0.04), place(box(0.1, 0.07, 0.07), W / 2 - 0.1, ty - 0.1, -hl + 0.03)]), sigL));
  body.add(new THREE.Mesh(mergeGeos([place(box(0.12, 0.07, 0.07), -W / 2 + 0.08, hy - 0.08, hl - 0.04), place(box(0.1, 0.07, 0.07), -W / 2 + 0.1, ty - 0.1, -hl + 0.03)]), sigR));
  Object.assign(out, { headMat, tailMat, sigL, sigR });
  if (sp.police) {
    const rm = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1020, emissiveIntensity: 0.2 }), bm = new THREE.MeshStandardMaterial({ color: 0x000033, emissive: 0x1a4dff, emissiveIntensity: 0.2 });
    const by = (pr.roof ? pr.roof[2] : 1.4) + 0.1, bz = pr.roof ? (pr.roof[0] + pr.roof[1]) / 2 : 0;
    trimParts.push(tint(place(box(1.3, 0.08, 0.34), 0, by, bz), C('#111')));
    const r1 = new THREE.Mesh(box(0.58, 0.1, 0.28), rm); r1.position.set(0.32, by + 0.08, bz); body.add(r1);
    const b1 = new THREE.Mesh(box(0.58, 0.1, 0.28), bm); b1.position.set(-0.32, by + 0.08, bz); body.add(b1);
    out.sirenR = rm; out.sirenB = bm;
    const dm = new THREE.MeshStandardMaterial({ map: TEX.police, roughness: 0.4, metalness: 0.2 });
    const dr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), dm); dr.position.set(-W / 2 - 0.045, 0.68, 0.1); dr.rotation.y = -Math.PI / 2; body.add(dr);
    out.decalMat = dm;
  }
  if (sp.taxi) { const tm = new THREE.MeshStandardMaterial({ map: TEX.taxi, emissiveMap: TEX.taxi, emissive: 0xffffff, emissiveIntensity: 0.3 }); const t = new THREE.Mesh(box(0.7, 0.22, 0.28), tm); t.position.set(0, pr.roof[2] + 0.16, (pr.roof[0] + pr.roof[1]) / 2); body.add(t); out.taxiMat = tm; }
  // driver door (hinged at the front edge, on the left / +x side)
  const doorPivot = new THREE.Group(); const dz0 = D.dashZ + 0.15, dLen = 1.15;
  doorPivot.position.set(W / 2 + 0.03, 0, dz0); body.add(doorPivot);
  const door = new THREE.Mesh(box(0.05, kind === 'exotic' ? 0.45 : 0.55, dLen), sp.police ? new THREE.MeshStandardMaterial({ map: TEX.police, roughness: 0.4 }) : paint);
  door.position.set(0.0, kind === 'exotic' ? 0.55 : kind === 'sedan' ? 0.7 : 0.9, -dLen / 2); door.castShadow = true; doorPivot.add(door);
  const handle = new THREE.Mesh(box(0.03, 0.03, 0.14), new THREE.MeshStandardMaterial({ color: 0x999999, metalness: 1, roughness: 0.3 })); handle.position.set(0.03, door.position.y + 0.12, -dLen + 0.2); doorPivot.add(handle);
  out.door = doorPivot;
  // interior: seats, dash, steering column
  const seatC = C(sp.convertible ? '#c8a27a' : '#1b1b1d');
  for (const s of [-1, 1]) { intParts.push(tint(place(box(0.5, 0.12, 0.5), s * D.driverX, D.seatY - 0.06, D.seatZ), seatC)); intParts.push(tint(place(box(0.5, 0.62, 0.12), s * D.driverX, D.seatY + 0.28, D.seatZ - 0.3, -0.18), seatC)); intParts.push(tint(place(box(0.3, 0.16, 0.1), s * D.driverX, D.seatY + 0.66, D.seatZ - 0.36, -0.18), seatC)); }
  if (kind !== 'exotic') intParts.push(tint(place(box(W - 0.4, 0.12, 0.5), 0, D.seatY - 0.04, D.seatZ - 0.95), seatC));
  intParts.push(tint(place(box(W - 0.24, 0.24, 0.5), 0, D.dashY - 0.08, D.dashZ), C('#141416')));
  intParts.push(tint(place(box(0.25, 0.4, 0.8), 0, D.seatY - 0.05, D.seatZ + 0.35), C('#101012')));
  intParts.push(tint(place(cyl(0.025, 0.025, 0.36, 6), D.driverX, D.dashY - 0.05, D.dashZ - 0.25, -1.1), C('#111')));
  body.add(new THREE.Mesh(mergeGeos(intParts), VMAT.interior));
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 }));
  sw.position.set(D.driverX, D.dashY + 0.05, D.dashZ - 0.36); sw.rotation.x = -0.45; body.add(sw); out.steerWheel = sw;
  if (trimParts.length) { const tm = new THREE.Mesh(mergeGeos(trimParts), VMAT.trim); tm.castShadow = true; body.add(tm); }
  // wheels
  const wg = wheelGeo(R);
  for (const z of wz) for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * (W / 2 - 0.17), R, z); root.add(pivot);
    const spin = new THREE.Mesh(wg, VMAT.wheel); spin.castShadow = true; pivot.add(spin);
    out.wheels.push({ pivot, spin, front: z > 0, x: s * (W / 2 - 0.17), z });
  }
  bodyMesh.userData.vehicleBody = true;
  return out;
}
function hlOf(L) { return L / 2; }
function buildBoatModel(sp, color, out, paint) {
  const L = sp.len, W = sp.wid, hl = L / 2, body = out.body;
  const sh = new THREE.Shape(); sh.moveTo(-W / 2, -hl); sh.lineTo(W / 2, -hl); sh.lineTo(W / 2, hl - 2.4); sh.quadraticCurveTo(W / 2, hl - 0.6, 0, hl); sh.quadraticCurveTo(-W / 2, hl - 0.6, -W / 2, hl - 2.4); sh.lineTo(-W / 2, -hl);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.95, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 10 });
  g.rotateX(Math.PI / 2); g.translate(0, 0.95, 0);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (y < 0.45) { const k = lerp(0.18, 1, y / 0.45); p.setX(i, p.getX(i) * k); } if (z > hl - 1.8 && y < 0.6) p.setY(i, y + (z - (hl - 1.8)) * 0.18); }
  const hull = new THREE.Mesh(smoothGeo(g), paint); hull.castShadow = true; body.add(hull);
  const stripe = new THREE.MeshStandardMaterial({ color: C(sp.stripe || '#1f6fe0'), roughness: 0.4 });
  for (const s of [-1, 1]) { const st = new THREE.Mesh(box(0.03, 0.12, L - 2.2), stripe); st.position.set(s * (W / 2 + 0.07), 0.66, -0.6); body.add(st); }
  const deck = new THREE.Mesh(box(W - 0.3, 0.05, L - 2.6), new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.8 })); deck.position.set(0, 0.97, -0.6); body.add(deck);
  const ws = new THREE.Mesh(box(W - 0.4, 0.45, 0.05), VMAT.glass); ws.position.set(0, 1.25, 0.95); ws.rotation.x = -0.5; body.add(ws);
  const parts = [tint(place(box(0.6, 0.55, 0.5), 0.42, 1.22, 0.62), C('#e8e8e8')), tint(place(box(0.6, 0.55, 0.5), -0.42, 1.22, 0.62), C('#e8e8e8')),
    tint(place(box(0.5, 0.12, 0.5), 0.42, out.D.seatY + 0.36, 0.0), C('#1b1b1d')), tint(place(box(0.5, 0.5, 0.1), 0.42, out.D.seatY + 0.6, -0.28), C('#1b1b1d')),
    tint(place(box(0.5, 0.12, 0.5), -0.42, out.D.seatY + 0.36, 0.0), C('#1b1b1d')), tint(place(box(W - 0.5, 0.35, 0.6), 0, 1.15, -2.2), C('#1b1b1d')),
    tint(place(box(0.5, 0.95, 0.45), 0, 0.85, -hl - 0.15), C('#111')), tint(place(box(0.55, 0.45, 0.6), 0, 1.45, -hl - 0.15), C('#1a1a1a')), tint(place(cyl(0.06, 0.06, 0.4, 8), 0, 0.15, -hl - 0.1), C('#555'))];
  body.add(new THREE.Mesh(mergeGeos(parts), VMAT.trim));
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), new THREE.MeshStandardMaterial({ color: 0x111111 })); sw.position.set(0.42, 1.55, 0.5); sw.rotation.x = -0.7; body.add(sw); out.steerWheel = sw;
  out.headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 0.1 }); out.tailMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2020, emissiveIntensity: 0.3 });
  const nl = new THREE.Mesh(box(0.15, 0.08, 0.08), out.headMat); nl.position.set(0, 1.02, hl - 0.4); body.add(nl);
  const sl = new THREE.Mesh(box(0.1, 0.1, 0.1), out.tailMat); sl.position.set(0, 1.9, -hl + 0.2); body.add(sl);
  out.sigL = out.sigR = new THREE.MeshStandardMaterial(); out.boat = true;
  out.D = { ...out.D, seatY: out.D.seatY + 0.36 };
  return out;
}
const DRIVER_GEO = () => mergeGeos([tint(place(box(0.42, 0.55, 0.28), 0, 0.3, 0), C('#2a2a32')), tint(place(new THREE.SphereGeometry(0.12, 10, 8), 0, 0.72, 0.02), C('#6b4029')), tint(place(new THREE.SphereGeometry(0.125, 10, 8, 0, TAU, 0, 1.3), 0, 0.76, 0.0), C('#111'))]);
let _driverGeo = null;
/** Create and register a vehicle. */
function spawnVehicle(type, x, z, yaw, opts = {}) {
  const sp = { ...VSPEC[type], ...opts.spec };
  const color = opts.color || sp.color || mpick(['#e8e8e8', '#111214', '#7a0e14', '#24324a', '#8a8f96', '#3b4f2c', '#b0b4ba', '#1b3a6b', '#5a1e5a', '#c9a227', '#f2f2f2', '#2f6f73']);
  const m = buildCarModel(sp, color);
  const v = { type, spec: sp, name: opts.name || sp.name, ...m, isBoat: !!sp.boat, pos: new THREE.Vector3(x, 0, z), yaw, vel: new THREE.Vector2(), speed: 0, angVel: 0, steer: 0, throttle: 0,
    roll: 0, pitch: 0, rollV: 0, pitchV: 0, susp: 0, suspV: 0, driver: null, ai: null, police: !!sp.police, siren: false, lights: -1, signal: 0, signalT: 0, signalYaw: 0, horn: false,
    radio: opts.radio || 'tileo', radioOn: true, active: true, inWater: false, sinkT: 0, knockT: 0, mode: opts.mode || 'parked', doorT: 0, blockedT: 0, ghostT: 0, owner: opts.owner || null, skid: 0, hornT: 0, lastSkid: [null, null], color, stuckT: 0, revT: 0 };
  v.pos.y = v.isBoat ? waveHeight(x, z, 0) : groundY(x, z);
  if (opts.driverVisible) { _driverGeo ||= DRIVER_GEO(); const d = new THREE.Mesh(_driverGeo, MAT.trim); d.position.set(v.D.driverX, v.D.seatY - 0.06, v.D.seatZ - 0.05); v.body.add(d); v.npcDriver = d; }
  v.root.position.copy(v.pos); v.root.rotation.y = yaw;
  scene.add(v.root); VEHICLES.push(v); if (ASSETS.tpl && Object.keys(ASSETS.tpl).length) skinVehicle(v);
  INTERACT.push({ vehicle: v, r: v.spec.len / 2 + 1.6, label: () => vehicleLabel(v), kind: 'vehicle', act: () => enterVehicle(v) });
  return v;
}
function vehicleLabel(v) {
  if (v.isBoat) return 'Drive ' + v.name;
  if (v.police) return 'Commandeer Police Cruiser';
  if (v.owner === 'jay') return 'Drive ' + v.name;
  if (v.mode === 'traffic') return 'Borrow this ' + v.name;
  return 'Drive ' + v.name;
}
const vcount = v => v.spec.nCirc || 3;
function vehicleCircles(v, out) { const n = vcount(v), L = v.spec.len, r = v.spec.wid * 0.5, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * L / n; out[i * 2] = v.pos.x + fx * o; out[i * 2 + 1] = v.pos.z + fz * o; } return r; }
const _circ = new Float32Array(16), _circ2 = new Float32Array(16);
/** Push a point (radius r) out of a vehicle's collision circles. */
function vehiclePointPush(v, x, z, r) {
  const rc = vehicleCircles(v, _circ), nc = vcount(v); let hit = false;
  for (let i = 0; i < nc; i++) { const dx = x - _circ[i * 2], dz = z - _circ[i * 2 + 1], d2 = dx * dx + dz * dz, rs = rc + r; if (d2 < rs * rs) { const d = Math.sqrt(d2) || 1e-3; x += dx / d * (rs - d); z += dz / d * (rs - d); hit = true; } }
  return hit ? { x, z } : null;
}

/* ---------- driving physics ---------- */
const VIN = { throttle: 0, steer: 0, handbrake: false };
function physicsStep(v, dt, inp) {
  const s = v.spec, boat = v.isBoat;
  // steering → yaw (computed with last frame's forward speed)
  const steerRate = Math.abs(inp.steer) > Math.abs(v.steer) ? 5.5 : 8;
  v.steer = damp(v.steer, inp.steer, steerRate, dt);
  const fwdSp = v.speed, maxSteer = lerp(boat ? 0.5 : 0.62, boat ? 0.3 : 0.16, clamp(Math.abs(fwdSp) / 42, 0, 1));
  const steerAng = v.steer * maxSteer;
  let yawRate = -fwdSp / s.wb * Math.tan(steerAng);
  if (inp.handbrake && Math.abs(fwdSp) > 5 && !boat) yawRate *= 1.55;
  v.angVel = damp(v.angVel, yawRate, boat ? 3.5 : 9, dt);
  v.yaw += v.angVel * dt;
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = -fz, rz = fx;
  let vf = v.vel.x * fx + v.vel.y * fz, vl = v.vel.x * rx + v.vel.y * rz;
  const thr = inp.throttle; let a = 0;
  if (thr > 0.05) a = vf < -0.5 ? s.brake * thr : s.accel * thr * clamp(1 - vf / s.maxSpeed, 0, 1) * (vf < 8 ? 1.15 : 1);
  else if (thr < -0.05) a = vf > 0.5 ? -s.brake * -thr : -s.accel * 0.55 * -thr * clamp(1 + vf / (s.maxSpeed * 0.28), 0, 1);
  else { const c = (boat ? 1.8 : 1.1) + Math.abs(vf) * 0.025; a = -Math.sign(vf) * Math.min(Math.abs(vf) / dt, c); }
  if (inp.handbrake && !boat) a += -Math.sign(vf) * Math.min(Math.abs(vf) / dt, 7);
  a -= vf * Math.abs(vf) * (boat ? 0.002 : 0.0008);
  vf += a * dt;
  const grip = (inp.handbrake && !boat ? s.grip * 0.16 : s.grip) * (v.inWater && !boat ? 0.2 : 1);
  const slip = Math.abs(vl);
  vl *= Math.exp(-grip * dt * (slip > 6 && !boat ? 0.55 : 1));
  v.vel.x = fx * vf + rx * vl; v.vel.y = fz * vf + rz * vl;
  v.speed = vf; v.lat = vl; v.accel = a;
  v.pos.x += v.vel.x * dt; v.pos.z += v.vel.y * dt;
  // wheels
  if (!boat) for (const w of v.wheels) { w.spin.rotation.x += vf / s.R * dt; if (w.front) w.pivot.rotation.y = -steerAng; }
  if (v.steerWheel) v.steerWheel.rotation.z = steerAng * 3.2;
  // skids
  v.skid = boat ? 0 : clamp((slip - 2.2) / 6, 0, 1) + (inp.handbrake && Math.abs(vf) > 6 ? 0.6 : 0) + (thr < -0.5 && vf > 12 ? 0.5 : 0) + (thr > 0.8 && vf < 6 && vf > 0.5 && s.accel > 12 ? 0.5 : 0);
  v.skid = clamp(v.skid, 0, 1);
}
/** Ground follow, suspension tilt, static collisions, water. */
function vehicleGroundAndCollide(v, dt, physical) {
  const s = v.spec;
  if (v.isBoat) return boatWater(v, dt);
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), hw = s.wb / 2;
  const gc = groundInfo(v.pos.x, v.pos.z);
  if (gc.water) { v.inWater = true; v.sinkT += dt; v.vel.multiplyScalar(Math.exp(-2.5 * dt)); v.pos.y -= dt * 1.2; if (v.sinkT < 0.05) splash(v.pos.x, WATER_Y, v.pos.z, 2); if (v.sinkT > 2.2 && v === player.car) rescueCar(v); v.root.position.copy(v.pos); return; }
  v.inWater = false; v.sinkT = 0;
  const yF = groundY(v.pos.x + fx * hw, v.pos.z + fz * hw), yR = groundY(v.pos.x - fx * hw, v.pos.z - fz * hw);
  const gy = (yF + yR) / 2 > -5 ? (yF + yR) / 2 : gc.y;
  v.pos.y = gy;
  // static collisions using three circles
  if (physical) {
    const rc = vehicleCircles(v, _circ); let nx = 0, nz = 0, hit = false;
    for (let i = 0; i < 3; i++) {
      const cx = _circ[i * 2], cz = _circ[i * 2 + 1];
      const r = collideCircle(cx, cz, rc * 0.96, gy + 0.25, gy + 1.4, M_CAR);
      if (r.hit) { v.pos.x += r.x - cx; v.pos.z += r.z - cz; nx += r.nx; nz += r.nz; hit = true; if (i !== 1) v.angVel += (i === 0 ? 1 : -1) * (fx * r.nz - fz * r.nx) * 0.02 * Math.abs(v.speed); }
    }
    if (hit) {
      const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      const vn = v.vel.x * nx + v.vel.y * nz;
      if (vn < 0) { v.vel.x -= nx * vn * 1.35; v.vel.y -= nz * vn * 1.35; const imp = -vn; v.speed = v.vel.x * fx + v.vel.y * fz;
        if (imp > 2.5) { AUDIO.crash(clamp(imp / 20, 0.2, 1), v.pos); if (v === player.car) { shake(clamp(imp / 25, 0.1, 0.8)); if (imp > 10) sparks(v.pos.x + nx * -s.wid * 0.5, gy + 0.6, v.pos.z + nz * -s.wid * 0.5, 12); } } }
    }
    // knock over dynamic props
    kickProps(v.pos.x + fx * s.len * 0.35, v.pos.z + fz * s.len * 0.35, v.vel, 1, s.wid * 0.55);
  }
  // suspension: pitch from slope + accel, roll from lateral accel
  const slopeP = Math.atan2(yR - yF, s.wb);
  const pT = slopeP + clamp(-(v.accel || 0) * 0.0045, -0.05, 0.05), rT = clamp(v.angVel * v.speed * 0.006, -0.075, 0.075);
  v.pitchV += ((pT - v.pitch) * 120 - v.pitchV * 14) * dt; v.pitch += v.pitchV * dt;
  v.rollV += ((rT - v.roll) * 110 - v.rollV * 12) * dt; v.roll += v.rollV * dt;
  v.root.position.copy(v.pos); v.root.rotation.set(0, v.yaw, 0);
  v.body.rotation.set(v.pitch, 0, v.roll); v.body.position.y = Math.sin(G.elapsed * 13 + v.pos.x) * 0.004 * Math.min(1, Math.abs(v.speed) / 10);
}
function boatWater(v, dt) {
  const s = v.spec, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
  // keep boats on water: probe bow/stern/sides
  for (const o of [s.len * 0.45, 0, -s.len * 0.45]) {
    const px = v.pos.x + fx * o, pz = v.pos.z + fz * o, gi = groundInfo(px, pz);
    if (!gi.water && gi.y > WATER_Y - 0.6) { v.pos.x -= v.vel.x * dt * 1.6; v.pos.z -= v.vel.y * dt * 1.6; const imp = Math.abs(v.speed); v.vel.multiplyScalar(-0.35); v.speed *= -0.35; if (imp > 3) { AUDIO.crash(clamp(imp / 20, 0.2, 0.7), v.pos); if (v === player.car) shake(0.3); } break; }
  }
  const rc = vehicleCircles(v, _circ);
  for (let i = 0; i < 3; i++) { const cx = _circ[i * 2], cz = _circ[i * 2 + 1], r = collideCircle(cx, cz, rc * 0.9, WATER_Y - 1, WATER_Y + 1.2, M_BOAT); if (r.hit) { v.pos.x += r.x - cx; v.pos.z += r.z - cz; const vn = v.vel.x * r.nx + v.vel.y * r.nz; if (vn < 0) { v.vel.x -= r.nx * vn * 1.4; v.vel.y -= r.nz * vn * 1.4; if (-vn > 3) AUDIO.crash(0.4, v.pos); } } }
  const t = G.elapsed, wy = waveHeight(v.pos.x, v.pos.z, t), wyF = waveHeight(v.pos.x + fx * 2, v.pos.z + fz * 2, t), wyS = waveHeight(v.pos.x + fz * 1, v.pos.z - fx * 1, t);
  const plane = clamp(Math.abs(v.speed) / s.maxSpeed, 0, 1);
  v.pos.y = wy - 0.42 + plane * 0.12;
  const pT = Math.atan2(wy - wyF, 2) - plane * 0.12 + Math.sin(t * 6) * 0.01 * plane, rT = Math.atan2(wyS - wy, 1) * 0.6 + clamp(v.angVel * v.speed * 0.01, -0.15, 0.15);
  v.pitch = damp(v.pitch, pT, 4, dt); v.roll = damp(v.roll, rT, 4, dt);
  v.root.position.copy(v.pos); v.root.rotation.set(0, v.yaw, 0); v.body.rotation.set(v.pitch, 0, v.roll);
  if (Math.abs(v.speed) > 4 && G.frame % 2 === 0) { const bx = v.pos.x - fx * s.len * 0.5, bz = v.pos.z - fz * s.len * 0.5; emitParticle('spray', bx + (Math.random() - 0.5), WATER_Y + 0.1, bz + (Math.random() - 0.5), -fx * 2 + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, -fz * 2 + (Math.random() - 0.5) * 2, 0.9, 0.5 + plane, 0.95, 0.97, 1, 0.8); }
}
function rescueCar(v) {
  if (v.rescuing) return; v.rescuing = true;
  fadeOut(() => {
    v.rescuing = false;
    const n = NODES[nearestNode(player.lastSafe.x, player.lastSafe.z)];
    const next = NODES[n.adj[0]]; const yaw = Math.atan2(next.x - n.x, next.z - n.z);
    v.pos.set(n.x + Math.cos(yaw) * 5.25, 0, n.z - Math.sin(yaw) * 5.25); v.yaw = yaw; v.vel.set(0, 0); v.speed = 0; v.inWater = false; v.sinkT = 0; v.pos.y = groundY(v.pos.x, v.pos.z);
    v.root.position.copy(v.pos); CAM.snap = true;
    notify('Tampa Tow', 'Fished your ride out of the bay. That’ll be $150.'); G.money = Math.max(0, G.money - 150);
    fadeIn();
  });
}
/** Vehicle ↔ vehicle collisions (only pairs that involve a physical vehicle). */
function vehicleVehicle(v, dt) {
  const rc = vehicleCircles(v, _circ);
  for (const o of VEHICLES) {
    if (o === v || !o.active || o.isBoat !== v.isBoat) continue;
    const dx0 = o.pos.x - v.pos.x, dz0 = o.pos.z - v.pos.z, lim = (o.spec.len + v.spec.len) / 2 + 1.5; if (dx0 * dx0 + dz0 * dz0 > lim * lim) continue;
    if (Math.abs(o.pos.y - v.pos.y) > 2) continue;
    const ro = vehicleCircles(o, _circ2), n1 = vcount(v), n2 = vcount(o);
    for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) {
      const dx = _circ2[j * 2] - _circ[i * 2], dz = _circ2[j * 2 + 1] - _circ[i * 2 + 1], rs = rc + ro, d2 = dx * dx + dz * dz;
      if (d2 >= rs * rs) continue;
      const d = Math.sqrt(d2) || 1e-3, nx = dx / d, nz = dz / d, pen = rs - d;
      const mv = v.spec.mass, mo = o.spec.mass, tot = mv + mo;
      v.pos.x -= nx * pen * mo / tot; v.pos.z -= nz * pen * mo / tot; o.pos.x += nx * pen * mv / tot; o.pos.z += nz * pen * mv / tot;
      const ovx = o.mode === 'traffic' ? Math.sin(o.yaw) * o.speed : o.vel.x, ovz = o.mode === 'traffic' ? Math.cos(o.yaw) * o.speed : o.vel.y;
      const rel = (v.vel.x - ovx) * nx + (v.vel.y - ovz) * nz;
      if (rel > 0) {
        const jimp = rel * 1.2; v.vel.x -= nx * jimp * mo / tot; v.vel.y -= nz * jimp * mo / tot;
        if (o.mode === 'traffic' || o.mode === 'parked') { o.mode = 'knocked'; o.vel.set(ovx, ovz); o.knockT = 0; }
        o.vel.x += nx * jimp * mv / tot; o.vel.y += nz * jimp * mv / tot; o.angVel += (Math.random() - 0.5) * rel * 0.15;
        if (rel > 2.5) { AUDIO.crash(clamp(rel / 18, 0.2, 1), o.pos); if (v === player.car) { shake(clamp(rel / 22, 0.1, 0.7)); if (rel > 9) sparks((v.pos.x + o.pos.x) / 2, v.pos.y + 0.6, (v.pos.z + o.pos.z) / 2, 14); } }
        const own = v.vel.x * nx + v.vel.y * nz;
        if (v === player.car && own > 4) { if (o.police) addWanted(1, 'Rammed a police cruiser'); else if (own > 10 && policeNearby(60)) addWanted(1, 'Reckless driving'); if (o.npcDriver && Math.random() < 0.5) hornAt(o); }
      }
      return;
    }
  }
}
function policeNearby(r, except) { for (const v of VEHICLES) if (v.police && v.active && v !== player.car && v !== except && v.mode !== 'idle' && v.pos.distanceToSquared(player.pos) < r * r) return true; return false; }
function hornAt(v) { v.hornT = 0.6; AUDIO.honk(v.pos, 0.5); }

/* ---------- player driving ---------- */
function updatePlayerVehicle(dt) {
  const v = player.car, s = v.spec;
  if (v.autopilot) { const h = player.h; h.anim.mode = 'drive'; h.anim.steer = 0; h.anim.sitH = 0; h.anim.lookYaw = 0; return; }
  if (v.booted) { v.speed = 0; v.vel.set(0, 0); }
  const mv = INPUT.move;
  VIN.throttle = mv.y; VIN.steer = mv.x; VIN.handbrake = INPUT.held('Space');
  if (v.inWater && !v.isBoat) { VIN.throttle = 0; }
  physicsStep(v, dt, VIN);
  vehicleGroundAndCollide(v, dt, true);
  vehicleVehicle(v, dt);
  // run over pedestrians
  if (Math.abs(v.speed) > 3) { const rc = vehicleCircles(v, _circ); for (const n of NPCS) { if (n.state === 'knocked' || n.state === 'sit' && false) continue; const dx = n.pos.x - v.pos.x, dz = n.pos.z - v.pos.z; if (dx * dx + dz * dz > 36) continue; for (let i = 0; i < 3; i++) { const ex = n.pos.x - _circ[i * 2], ez = n.pos.z - _circ[i * 2 + 1]; if (ex * ex + ez * ez < (rc + 0.3) ** 2) { npcHitByCar(n, v); break; } } } }
  // skid marks + tire smoke
  if (v.skid > 0.25 && v.pos.y > -2) {
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = -fz, rz = fx;
    for (let k = 0; k < 2; k++) { const w = v.wheels[k]; const wx = v.pos.x + fx * w.z + rx * -w.x, wz = v.pos.z + fz * w.z + rz * -w.x; addSkid(v, k, wx, v.pos.y + 0.035, wz); }
    if (G.frame % 3 === 0) emitParticle('smoke', v.pos.x - fx * s.len * 0.4, v.pos.y + 0.3, v.pos.z - fz * s.len * 0.4, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), 1.6, 1.4, 0.75, 0.75, 0.75, 0.35 * v.skid);
  } else { v.lastSkid[0] = v.lastSkid[1] = null; }
  // speeding past patrol cars
  WANTED.speedT -= dt;
  if (Math.abs(v.speed) > 31 && WANTED.speedT <= 0 && !v.isBoat) for (const p of VEHICLES) if (p.police && p.mode === 'traffic' && p.pos.distanceToSquared(v.pos) < 50 * 50) { addWanted(1, 'Speeding past a patrol car'); WANTED.speedT = 15; break; }
  // turn signals auto-cancel
  if (v.signal && v.signal !== 2 && Math.abs(angDiff(v.signalYaw, v.yaw)) > 1.2 && Math.abs(v.steer) < 0.1) v.signal = 0;
  // sunroof anim
  if (v.sunroof) { v.sunroof.t = damp(v.sunroof.t, v.sunroofOpen ? 1 : 0, 4, dt); v.sunroof.mesh.position.set(v.sunroof.base.x, v.sunroof.base.y + v.sunroof.t * 0.04, v.sunroof.base.z - v.sunroof.t * 0.56); }
  // keep Jay seated
  const h = player.h; h.anim.mode = 'drive'; h.anim.steer = v.steer; h.anim.sitH = 0; h.anim.recline = v.spec.kind === 'exotic' ? 0.28 : 0; h.anim.lookYaw = CAM.mode === 'first' ? clamp(CAM.freeYaw, -1.2, 1.2) : 0;
  WANTED.lastPlayerSpeed = Math.abs(v.speed);
  player.safeT += dt; if (player.safeT > 0.5 && !v.isBoat && !v.inWater) { player.safeT = 0; const gi = groundInfo(v.pos.x, v.pos.z); if (!gi.water && gi.y > WATER_Y + 0.5) player.lastSafe.copy(v.pos); }
}
function updateVehicleLights(v, dt) {
  const night = LIGHTS.lampsOn > 0.45, on = v.lights === -1 ? night : v.lights > 0;
  const braking = (v === player.car && INPUT.move.y < -0.1 && v.speed > 0.5) || (v.mode === 'traffic' && v.braking);
  if (v.headMat) v.headMat.emissiveIntensity = on ? (v.lights === 2 ? 9 : 5) : 0.15;
  if (v.tailMat) v.tailMat.emissiveIntensity = braking ? 5 : on ? 1.8 : 0.3;
  const blink = (Math.floor(G.elapsed * 3) % 2) === 0;
  if (v.sigL && v.sigL !== v.sigR) { v.sigL.emissiveIntensity = (v.signal === -1 || v.signal === 2) && blink ? 5 : 0; v.sigR.emissiveIntensity = (v.signal === 1 || v.signal === 2) && blink ? 5 : 0; }
  if (v.sirenR) { const s = v.siren, t = G.elapsed * 7; v.sirenR.emissiveIntensity = s && Math.sin(t) > 0 ? 12 : 0.15; v.sirenB.emissiveIntensity = s && Math.sin(t) <= 0 ? 12 : 0.15; }
  if (v.taxiMat) v.taxiMat.emissiveIntensity = night ? 1.5 : 0.2;
}

/* ---------- traffic AI ---------- */
function setupAI(v, fromId, toId) {
  const lane = Math.random() < 0.6 ? 1.9 : 5.2;
  v.mode = 'traffic'; v.ai = { from: fromId, to: toId, lane, cruise: rrM(11, 14.5) };
  const A = NODES[fromId], B = NODES[toId], len = Math.hypot(B.x - A.x, B.z - A.z), dx = (B.x - A.x) / len, dz = (B.z - A.z) / len, t = rrM(15, Math.max(16, len - 20));
  v.pos.set(A.x + dx * t - dz * lane, 0, A.z + dz * t + dx * lane); v.yaw = Math.atan2(dx, dz); v.pos.y = groundY(v.pos.x, v.pos.z);
  v.speed = v.ai.cruise * 0.6;
}
function edgeSpeed(A, B) { return (Math.min(A.x, B.x) < 40 && Math.max(A.x, B.x) > -560) ? 24 : 0; }
function updateTrafficCar(v, dt) {
  const ai = v.ai, A = NODES[ai.from], B = NODES[ai.to];
  let len = Math.hypot(B.x - A.x, B.z - A.z); const dx = (B.x - A.x) / len, dz = (B.z - A.z) / len, rx = -dz, rz = dx;
  const ax = A.x + rx * ai.lane, az = A.z + rz * ai.lane;
  const t = (v.pos.x - ax) * dx + (v.pos.z - az) * dz;
  if (t > len - 10.5) {
    let opts = B.adj.filter(n => n !== ai.from); if (!opts.length) opts = B.adj;
    // prefer going straight a bit more often
    const straight = opts.find(n => { const N = NODES[n]; const ddx = N.x - B.x, ddz = N.z - B.z, l = Math.hypot(ddx, ddz); return Math.abs(ddx / l - dx) < 0.1 && Math.abs(ddz / l - dz) < 0.1; });
    const next = straight !== undefined && Math.random() < 0.55 ? straight : mpick(opts);
    const N = NODES[next], ndx = N.x - B.x, ndz = N.z - B.z, turn = dx * ndz - dz * ndx;
    v.signal = Math.abs(turn) > 0.5 ? (turn > 0 ? -1 : 1) : 0; v.signalT = 2.5;
    ai.from = ai.to; ai.to = next; return;
  }
  v.signalT -= dt; if (v.signalT <= 0) v.signal = 0;
  const look = 5 + Math.abs(v.speed) * 0.55;
  const tt = Math.min(t + look, len + 3), tx = ax + dx * tt, tz = az + dz * tt;
  const want = Math.atan2(tx - v.pos.x, tz - v.pos.z), diff = angDiff(v.yaw, want);
  let target = Math.max(ai.cruise, edgeSpeed(A, B));
  if (t > len - 30) target = Math.min(target, 8 + (len - t) * 0.25);
  if (Math.abs(diff) > 0.3) target = Math.min(target, 7);
  // obstacle scan (vehicles, Jay, pedestrians)
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); let block = 99;
  const scan = (px, pz, w) => { const ox = px - v.pos.x, oz = pz - v.pos.z, f = ox * fx + oz * fz; if (f < 0 || f > 28) return; const l = Math.abs(ox * -fz + oz * fx); if (l < w) block = Math.min(block, f); };
  if (v.ghostT <= 0) {
    for (const o of VEHICLES) if (o !== v && o.active && !o.isBoat && Math.abs(o.pos.y - v.pos.y) < 3) { const ox = o.pos.x - v.pos.x, oz = o.pos.z - v.pos.z; if (o.tram) { if (ox * ox + oz * oz < 1600) { vehicleCircles(o, _circ2); for (let k = 0; k < vcount(o); k++) scan(_circ2[k * 2], _circ2[k * 2 + 1], 3); } } else if (ox * ox + oz * oz < 900) scan(o.pos.x, o.pos.z, 2.2); }
    if (player.mode === 'foot') scan(player.pos.x, player.pos.z, 1.8);
    for (const n of NPCS) { const ox = n.pos.x - v.pos.x, oz = n.pos.z - v.pos.z; if (ox * ox + oz * oz < 700 && roadAt(n.pos.x, n.pos.z)) scan(n.pos.x, n.pos.z, 1.6); }
  } else v.ghostT -= dt;
  if (block < 99) { target = Math.min(target, Math.max(0, (block - 6.5) * 0.9)); }
  if (target < 0.5 && block < 99) { v.blockedT += dt; if (v.blockedT > 2.5 && player.mode === 'foot' && player.pos.distanceTo(v.pos) < 12 && v.hornT <= 0) hornAt(v); if (v.blockedT > 5) { v.ghostT = 2.5; v.blockedT = 0; } } else v.blockedT = 0;
  v.hornT -= dt;
  const acc = target > v.speed ? 3.2 : 9; v.braking = target < v.speed - 1;
  v.speed = target > v.speed ? Math.min(target, v.speed + acc * dt) : Math.max(target, v.speed - acc * dt);
  v.steer = clamp(-diff * 2.2, -1, 1);
  const maxSteer = 0.6, steerAng = v.steer * maxSteer;
  v.yaw += -v.speed / v.spec.wb * Math.tan(steerAng) * dt;
  v.pos.x += Math.sin(v.yaw) * v.speed * dt; v.pos.z += Math.cos(v.yaw) * v.speed * dt;
  v.vel.set(Math.sin(v.yaw) * v.speed, Math.cos(v.yaw) * v.speed);
  for (const w of v.wheels) { w.spin.rotation.x += v.speed / v.spec.R * dt; if (w.front) w.pivot.rotation.y = -steerAng; }
  v.accel = 0; v.angVel = -v.speed / v.spec.wb * Math.tan(steerAng);
  vehicleGroundAndCollide(v, dt, false);
}
function updateKnockedCar(v, dt) {
  v.knockT += dt; physicsStep(v, dt, { throttle: 0, steer: 0, handbrake: true }); vehicleGroundAndCollide(v, dt, true); vehicleVehicle(v, dt);
  if (v.knockT > 3 && Math.abs(v.speed) < 0.5 && v.vel.length() < 0.6) {
    if (v.ai) { const n = nearestNode(v.pos.x, v.pos.z), N = NODES[n]; const nb = mpick(N.adj); v.ai.from = n; v.ai.to = nb; v.mode = 'traffic'; v.ghostT = 3; }
    else v.mode = 'parked';
  }
}

/* ---------- vehicle enter / exit with door animation ---------- */
function enterVehicle(v) {
  if (player.mode !== 'foot' || !v.active) return;
  if (v.owner === 'jay' && !v.isBoat && LIFE.buzz >= BUZZ_LIMIT) notify('Over the limit 🚫', 'You’ve been drinking — erratic steering and a likely traffic stop. A Waymo is the smart move (Tab → Waymo).', '#ff5a5a');
  if (v.booted) { notify('Booted 🟡', 'A wheel boot is locked on. Pay the $85 release in the Park Tampa app (Tab → Park Tampa).', '#ff5a5a'); return; }
  if (v.mode === 'roadblock' || v.mode === 'pursuit') { notify('Tampa PD', 'That cruiser is occupied.'); return; }
  player.mode = 'enter'; player.tr = { v, t: 0, from: player.pos.clone(), fromYaw: player.yaw };
  if (v.mode === 'traffic') { v.mode = 'parked'; v.speed = 0; v.vel.set(0, 0); if (v.npcDriver) v.npcDriver.visible = false; notify('Bay City', 'The driver hopped out and ran. Ride borrowed!'); if (!v.police && policeNearby(70, v)) addWanted(1, 'Grand theft auto'); }
  if (v.police && v.owner !== 'jay') { addWanted(2, 'Stole a police cruiser'); v.siren = false; }
  AUDIO.door(0.6, v.pos); setGear(0, true);
}
function updateEnterExit(dt) {
  const tr = player.tr, v = tr.v, D = v.D, entering = player.mode === 'enter';
  tr.t += dt; const T = 0.85, k = clamp(tr.t / T, 0, 1);
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), lx = Math.cos(v.yaw), lz = -Math.sin(v.yaw);
  const doorX = v.pos.x + lx * (v.spec.wid / 2 + 0.75) + fx * (D.dashZ - 0.4), doorZ = v.pos.z + lz * (v.spec.wid / 2 + 0.75) + fz * (D.dashZ - 0.4);
  const seatX = v.pos.x + lx * D.driverX + fx * D.seatZ, seatZ = v.pos.z + lz * D.driverX + fz * D.seatZ, seatY = v.pos.y + D.seatY;
  if (v.door) v.door.rotation.y = -1.15 * Math.sin(Math.min(1, k * 1.2) * Math.PI);
  const h = player.h, m = h.mesh;
  if (entering) {
    if (k < 0.45) { const q = k / 0.45; m.position.set(lerp(tr.from.x, doorX, q), lerp(tr.from.y, v.pos.y, q), lerp(tr.from.z, doorZ, q)); m.rotation.y = dampAngle(m.rotation.y, Math.atan2(doorX - tr.from.x, doorZ - tr.from.z) || v.yaw, 10, dt); h.anim.mode = 'loco'; h.anim.speed = 2.5; }
    else { const q = smooth(0.45, 1, k); m.position.set(lerp(doorX, seatX, q), lerp(v.pos.y, seatY - 0.08, q), lerp(doorZ, seatZ, q)); m.rotation.y = dampAngle(m.rotation.y, v.yaw, 12, dt); h.anim.mode = q > 0.4 ? 'drive' : 'loco'; h.anim.sitH = 0; h.anim.speed = 0; }
    if (k >= 1) { player.mode = 'car'; player.car = v; v.driver = 'player'; v.mode = 'player'; v.body.add(m); m.position.set(D.driverX, D.seatY - 0.08, D.seatZ); m.rotation.set(0, 0, 0); if (v.door) v.door.rotation.y = 0; AUDIO.door(0.5, v.pos); AUDIO.startEngine(v); CAM.snap = false; CAM.yaw = v.yaw; showRadioName(v); if (v.police && v.owner !== 'jay') v.siren = false; onEnterVehicleHint(v); }
  } else {
    if (k < 0.15) { /* door opening */ }
    if (k >= 0.15 && !tr.detached) { tr.detached = true; scene.add(m); }
    if (tr.detached) { const q = smooth(0.15, 0.75, k); m.position.set(lerp(seatX, doorX, q), lerp(seatY - 0.08, v.pos.y, q), lerp(seatZ, doorZ, q)); m.rotation.set(0, v.yaw + q * 0.0, 0); h.anim.mode = q < 0.5 ? 'drive' : 'loco'; h.anim.speed = 0; }
    if (k >= 1) { player.mode = 'foot'; player.pos.set(doorX, v.pos.y, doorZ); player.yaw = v.yaw + Math.PI / 2; player.vel.set(0, 0, 0); if (v.door) v.door.rotation.y = 0; AUDIO.door(0.5, v.pos); placePlayerMesh(); G.lastCar = v; }
  }
  if (!entering || player.mode === 'enter') animateHumanoid(h, dt, null);
}
function exitVehicle() {
  const v = player.car; if (!v) return;
  if (v.autopilot) { notifyQuick('Riding in a Waymo — press SPACE to skip to your stop'); return; }
  if (LIFE.stop && LIFE.stop.phase !== 'pull') return;
  if (Math.abs(v.speed) > 7 && !v.isBoat) { notify('Bay City', 'Slow down before bailing out!'); return; }
  if (v.isBoat) { // step onto the nearest dock/shore if close; otherwise stay aboard
    let best = null, bd = 1e9; for (let a = 0; a < TAU; a += TAU / 16) for (const r of [3, 5, 8]) { const x = v.pos.x + Math.cos(a) * r, z = v.pos.z + Math.sin(a) * r, gi = groundInfo(x, z); if (!gi.water && gi.y > WATER_Y + 0.4) { const d = r; if (d < bd) { bd = d; best = [x, gi.y, z]; } } }
    if (!best) { notify('Bay City', 'Get closer to a dock or the shore to step off.'); return; }
    AUDIO.stopEngine(); v.driver = null; v.mode = 'parked'; player.car = null; scene.add(player.h.mesh); player.mode = 'foot'; player.pos.set(best[0], best[1], best[2]); player.vel.set(0, 0, 0); placePlayerMesh(); G.lastCar = v; return;
  }
  v.driver = null; v.mode = 'parked'; v.vel.multiplyScalar(0.5); player.car = null; AUDIO.stopEngine();
  player.mode = 'exit'; player.tr = { v, t: 0 }; AUDIO.door(0.6, v.pos);
}

/* ---------- skid marks (instanced ring buffer) ---------- */
let SKIDS = null; const SKID_MAX = 900; let skidIdx = 0;
const _skObj = new THREE.Object3D();
function initSkids() { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); SKIDS = new THREE.InstancedMesh(g, VMAT.skid, SKID_MAX); SKIDS.count = SKID_MAX; SKIDS.frustumCulled = false; _skObj.scale.set(0, 0, 0); _skObj.updateMatrix(); for (let i = 0; i < SKID_MAX; i++) SKIDS.setMatrixAt(i, _skObj.matrix); scene.add(SKIDS); }
function addSkid(v, k, x, y, z) {
  const last = v.lastSkid[k];
  if (last) { const dx = x - last[0], dz = z - last[2], d = Math.hypot(dx, dz); if (d < 0.35) return; if (d < 4) { _skObj.position.set((x + last[0]) / 2, y, (z + last[2]) / 2); _skObj.rotation.set(0, Math.atan2(dx, dz), 0); _skObj.scale.set(0.24, 1, d); _skObj.updateMatrix(); SKIDS.setMatrixAt(skidIdx, _skObj.matrix); skidIdx = (skidIdx + 1) % SKID_MAX; SKIDS.instanceMatrix.needsUpdate = true; } }
  v.lastSkid[k] = [x, y, z];
}

/* ---------- particles (smoke, splashes, sparks, confetti, spray) ---------- */
const PART = { n: 2000, idx: 0 };   // room for stadium fireworks + pyro
function initParticles() {
  const n = PART.n, g = new THREE.BufferGeometry();
  PART.pos = new Float32Array(n * 3); PART.col = new Float32Array(n * 3); PART.size = new Float32Array(n); PART.alpha = new Float32Array(n);
  PART.vel = new Float32Array(n * 3); PART.life = new Float32Array(n); PART.max = new Float32Array(n); PART.kind = new Uint8Array(n); PART.a0 = new Float32Array(n); PART.s0 = new Float32Array(n);
  for (let i = 0; i < n; i++) PART.pos[i * 3 + 1] = -999;
  g.setAttribute('position', new THREE.BufferAttribute(PART.pos, 3)); g.setAttribute('pcolor', new THREE.BufferAttribute(PART.col, 3)); g.setAttribute('psize', new THREE.BufferAttribute(PART.size, 1)); g.setAttribute('palpha', new THREE.BufferAttribute(PART.alpha, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 pcolor; attribute float psize; attribute float palpha; varying vec3 vC; varying float vA; void main(){ vC=pcolor; vA=palpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=psize*(520.0/max(0.5,-mv.z)); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d); if(r>0.5) discard; gl_FragColor=vec4(vC, smoothstep(0.5,0.12,r)*vA); }' });
  PART.mesh = new THREE.Points(g, m); PART.mesh.frustumCulled = false; PART.mesh.renderOrder = 5; scene.add(PART.mesh);
}
const PKIND = { smoke: 0, splash: 1, spark: 2, confetti: 3, spray: 4 };
function emitParticle(kind, x, y, z, vx, vy, vz, life, size, r, g, b, a) {
  const i = PART.idx; PART.idx = (PART.idx + 1) % PART.n;
  PART.pos[i * 3] = x; PART.pos[i * 3 + 1] = y; PART.pos[i * 3 + 2] = z; PART.vel[i * 3] = vx; PART.vel[i * 3 + 1] = vy; PART.vel[i * 3 + 2] = vz;
  PART.life[i] = life; PART.max[i] = life; PART.kind[i] = PKIND[kind]; PART.col[i * 3] = r; PART.col[i * 3 + 1] = g; PART.col[i * 3 + 2] = b; PART.a0[i] = a; PART.s0[i] = size; PART.size[i] = size; PART.alpha[i] = a;
}
function updateParticles(dt) {
  const P = PART;
  for (let i = 0; i < P.n; i++) {
    if (P.life[i] <= 0) continue;
    P.life[i] -= dt; const t = 1 - P.life[i] / P.max[i], k = P.kind[i];
    if (P.life[i] <= 0) { P.pos[i * 3 + 1] = -999; P.alpha[i] = 0; continue; }
    const grav = k === 0 ? -0.3 : k === 3 ? 1.2 : 9.8;
    P.vel[i * 3 + 1] -= grav * dt; const drag = k === 0 ? 0.6 : k === 3 ? 1.8 : 0.2;
    for (let j = 0; j < 3; j += 2) P.vel[i * 3 + j] *= Math.exp(-drag * dt);
    if (k === 3) { P.vel[i * 3] += Math.sin(G.elapsed * 3 + i) * dt; }
    P.pos[i * 3] += P.vel[i * 3] * dt; P.pos[i * 3 + 1] += P.vel[i * 3 + 1] * dt; P.pos[i * 3 + 2] += P.vel[i * 3 + 2] * dt;
    P.size[i] = k === 0 ? P.s0[i] * (1 + t * 3) : P.s0[i];
    P.alpha[i] = P.a0[i] * (1 - t) * (k === 2 ? 1 : 1);
  }
  const g = P.mesh.geometry; g.attributes.position.needsUpdate = true; g.attributes.psize.needsUpdate = true; g.attributes.palpha.needsUpdate = true; g.attributes.pcolor.needsUpdate = true;
}
function splash(x, y, z, s = 1) { for (let i = 0; i < 18 * s; i++) emitParticle('splash', x + (Math.random() - 0.5) * s, y + 0.1, z + (Math.random() - 0.5) * s, (Math.random() - 0.5) * 4 * s, 2 + Math.random() * 4 * s, (Math.random() - 0.5) * 4 * s, 0.9 + Math.random() * 0.5, 0.18 + Math.random() * 0.2, 0.85, 0.93, 1, 0.9); AUDIO.splash(clamp(s * 0.5, 0.2, 1)); }
function sparks(x, y, z, n) { for (let i = 0; i < n; i++) emitParticle('spark', x, y, z, (Math.random() - 0.5) * 8, Math.random() * 5, (Math.random() - 0.5) * 8, 0.4 + Math.random() * 0.4, 0.07, 6, 3.2, 0.8, 1); }
function confetti(x, y, z, n = 60) { const cols = [[1, 0.2, 0.6], [1, 0.8, 0.2], [0.2, 0.9, 0.85], [0.6, 0.3, 1], [1, 1, 1]]; for (let i = 0; i < n; i++) { const c = cols[i % cols.length]; emitParticle('confetti', x + (Math.random() - 0.5) * 6, y + Math.random() * 2, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, 1 + Math.random() * 3, (Math.random() - 0.5) * 3, 3 + Math.random() * 2, 0.12, c[0], c[1], c[2], 1); } }

/* ---------- knock-over street props (cones, signs, trash cans) ---------- */
const DYN = [];
const DYNMESH = {};
const _dObj = new THREE.Object3D(), _dQ = new THREE.Quaternion(), _dQ2 = new THREE.Quaternion(), _dAx = new THREE.Vector3();
function initDynProps() {
  const coneG = mergeGeos([tint(place(new THREE.ConeGeometry(0.17, 0.62, 12), 0, 0.33, 0), C('#ff5a14')), tint(place(cyl(0.135, 0.105, 0.1, 12), 0, 0.33, 0), C('#f4f4f4')), tint(place(box(0.42, 0.04, 0.42), 0, 0.02, 0), C('#222'))]);
  const signG = mergeGeos([tint(place(cyl(0.035, 0.035, 2.7, 6), 0, 1.35, 0), C('#9aa0a6')), tint(place(box(1.0, 0.22, 0.02), 0.45, 2.55, 0), C('#0f6b3a')), tint(place(box(0.02, 0.22, 1.0), 0, 2.3, 0.45), C('#0f6b3a')), tint(place(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 8), 0, 1.95, 0, Math.PI / 2, 0, 0), C('#c4161c'))]);
  const canG = mergeGeos([tint(place(cyl(0.3, 0.27, 0.95, 14), 0, 0.475, 0), C('#1f3d2b')), tint(place(cyl(0.31, 0.31, 0.06, 14), 0, 0.2, 0), C('#2d5a3d'))]);
  const lidG = tint(place(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 14), 0, 0.035, 0.3), C('#163024'));
  const mk = (g, list) => { const m = new THREE.InstancedMesh(g, MAT.paint, Math.max(1, list.length)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = list.length; scene.add(m); return m; };
  DYNMESH.cone = mk(coneG, WORLD.cones); DYNMESH.sign = mk(signG, WORLD.streetSigns); DYNMESH.can = mk(canG, WORLD.trashCans); DYNMESH.lid = mk(lidG, WORLD.trashCans);
  const add = (type, list, r, mass) => list.forEach((p, i) => { const y = groundY(p.x, p.z); const d = { type, i, x: p.x, y, z: p.z, hx: p.x, hz: p.z, r, mass, vx: 0, vz: 0, tilt: 0, tiltT: 0, axis: new THREE.Vector3(1, 0, 0), spin: Math.random() * TAU, moving: false, down: false, t: 0, lid: 0, lidT: 0, searched: -999 }; DYN.push(d); writeDyn(d); });
  add('cone', WORLD.cones, 0.22, 0.6); add('sign', WORLD.streetSigns, 0.12, 2); add('can', WORLD.trashCans, 0.32, 1.2);
  for (const d of DYN) if (d.type === 'can') INTERACT.push({ prop: d, r: 1.5, label: () => d.down ? 'Stand Trash Can Up' : (d.lid > 0.5 ? 'Close Trash Can' : 'Open & Search Trash Can'), kind: 'can', act: () => searchCan(d) });
  for (const d of DYN) if (d.type === 'cone') INTERACT.push({ prop: d, r: 1.3, label: () => d.down ? 'Set Cone Upright' : 'Kick Traffic Cone', kind: 'cone', act: () => { if (d.down) resetDyn(d); else knockDyn(d, Math.sin(player.yaw) * 7, Math.cos(player.yaw) * 7, 1); } });
}
function writeDyn(d) {
  const m = DYNMESH[d.type]; _dAx.copy(d.axis); _dQ.setFromAxisAngle(_dAx, d.tilt); _dQ2.setFromAxisAngle(_v3.set(0, 1, 0), d.spin); _dQ.multiply(_dQ2);
  const lift = Math.sin(d.tilt) * (d.type === 'cone' ? 0.12 : d.type === 'can' ? 0.29 : 0.04);
  _dObj.position.set(d.x, d.y + lift, d.z); _dObj.quaternion.copy(_dQ); _dObj.scale.set(1, 1, 1); _dObj.updateMatrix(); m.setMatrixAt(d.i, _dObj.matrix); m.instanceMatrix.needsUpdate = true;
  if (d.type === 'can') { const L = DYNMESH.lid; _dObj.position.set(d.x, d.y + lift, d.z); _dObj.updateMatrix(); const base = _dObj.matrix.clone(); _m1.makeTranslation(0, 0.95, -0.3); base.multiply(_m1); _m1.makeRotationX(-d.lid * 1.9); base.multiply(_m1); L.setMatrixAt(d.i, base); L.instanceMatrix.needsUpdate = true; }
}
function knockDyn(d, vx, vz, force) {
  const sp = Math.hypot(vx, vz); if (sp < 0.5) return;
  d.vx = vx * force * (1.3 / d.mass) + (Math.random() - 0.5); d.vz = vz * force * (1.3 / d.mass) + (Math.random() - 0.5);
  if (!d.down) { d.axis.set(vz / sp, 0, -vx / sp); d.down = true; d.tiltT = 0; d.lid = d.type === 'can' ? 1 : 0; }
  d.moving = true; d.t = 0;
  AUDIO.clank(d.type, clamp(sp / 12, 0.2, 1), d);
}
function kickProps(x, z, vel, force, r) {
  const vx = vel.x, vz = vel.isVector3 ? vel.z : vel.y, sp = Math.hypot(vx, vz); if (sp < 1.5) return;
  for (const d of DYN) { const dx = d.x - x, dz = d.z - z, rr2 = (r + d.r) ** 2; if (dx * dx + dz * dz < rr2) { if (d.moving && d.t < 0.2) continue; knockDyn(d, vx, vz, force); } }
}
function resetDyn(d) { d.x = d.hx; d.z = d.hz; d.y = groundY(d.x, d.z); d.tilt = 0; d.down = false; d.moving = false; d.vx = d.vz = 0; d.lid = 0; writeDyn(d); }
function searchCan(d) {
  if (d.down) { resetDyn(d); return; }
  d.lidT = d.lid > 0.5 ? 0 : 1; AUDIO.clank('can', 0.4, d);
  if (d.lidT === 1 && G.elapsed - d.searched > 240) { d.searched = G.elapsed; const r = Math.random(); if (r < 0.35) { const c = 1 + Math.floor(Math.random() * 20); G.money += c; notify('Lucky find', `Found $${c} in the trash. Classic Tampa.`); AUDIO.cash(); } else if (r < 0.55) { player.stamina = 100; notify('Hmm…', 'An unopened Cuban soda. Stamina restored!'); } else notify('Ew.', mpick(['Just old flyers for Jay’s last show.', 'Nothing but a broken umbrella.', 'A pigeon glares at you.'])); }
}
function updateDynProps(dt) {
  for (const d of DYN) {
    if (d.type === 'can' && Math.abs(d.lid - d.lidT) > 0.01 && !d.down) { d.lid = damp(d.lid, d.lidT, 8, dt); writeDyn(d); }
    if (!d.moving) { if (d.down && (d.t += dt) > 90 && player.pos.distanceToSquared(_v1.set(d.x, 0, d.z)) > 6400) resetDyn(d); continue; }
    d.t += dt; d.tilt = Math.min(Math.PI / 2, d.tilt + dt * 6); d.spin += (d.vx + d.vz) * dt * 0.3;
    d.x += d.vx * dt; d.z += d.vz * dt; const fr = Math.exp(-3.2 * dt); d.vx *= fr; d.vz *= fr;
    const r = collideCircle(d.x, d.z, d.r, d.y, d.y + 0.5, M_FOOT); if (r.hit) { d.x = r.x; d.z = r.z; const vn = d.vx * r.nx + d.vz * r.nz; if (vn < 0) { d.vx -= r.nx * vn * 1.6; d.vz -= r.nz * vn * 1.6; } }
    const gi = groundInfo(d.x, d.z); if (gi.water) { d.y -= dt * 2; if (d.y < WATER_Y - 2) { resetDyn(d); continue; } } else d.y = gi.y;
    if (Math.hypot(d.vx, d.vz) < 0.15 && d.tilt >= Math.PI / 2) { d.moving = false; d.t = 0; }
    writeDyn(d);
  }
}

/* =====================================================================================
   12. WANTED LEVEL & TAMPA PD
   ===================================================================================== */
const WANTED = { level: 0, coolT: 0, bustT: 0, speedT: 0, roadblockT: 10, roadblocks: [], lastPlayerSpeed: 0, flashing: false };
const POLICE = { chasers: [], pool: [] };
function addWanted(n, reason) {
  const old = WANTED.level; WANTED.level = clamp(Math.max(WANTED.level, 0) + n, 0, 5); WANTED.coolT = 0;
  if (WANTED.level > old) { notify('TAMPA PD', `${reason} — ${'★'.repeat(WANTED.level)}`, '#ff4040'); AUDIO.alert(); }
}
function clearWanted(msg) {
  if (WANTED.level === 0) return; WANTED.level = 0; WANTED.coolT = 0;
  for (const c of POLICE.chasers) { c.siren = false; c.mode = 'returning'; c.retT = 0; }
  POLICE.chasers = []; for (const r of WANTED.roadblocks) for (const c of r.cars) c.mode = 'returning';
  WANTED.roadblocks = [];
  if (msg) notify('TAMPA PD', msg, '#44ff88');
}
function freePoliceCar() { return POLICE.pool.find(v => v.mode === 'idle'); }
function spawnPolicePursuit(roadblock) {
  const v = freePoliceCar(); if (!v) return null;
  const P = player.car ? player.car.pos : player.pos, cf = _v1.set(Math.sin(CAM.yaw), 0, Math.cos(CAM.yaw));
  let best = null, bs = -1e9;
  for (const n of NODES) { const dx = n.x - P.x, dz = n.z - P.z, d = Math.hypot(dx, dz); if (d < 110 || d > 240) continue; if (Math.abs(n.x) < 600 && n.x < 40 && n.x > -560) continue; const behind = -(dx * cf.x + dz * cf.z) / d; const sc = behind + Math.random() * 0.5; if (sc > bs) { bs = sc; best = n; } }
  if (!best) return null;
  const yaw = Math.atan2(P.x - best.x, P.z - best.z);
  v.pos.set(best.x, groundY(best.x, best.z), best.z); v.yaw = yaw; v.vel.set(Math.sin(yaw) * 15, Math.cos(yaw) * 15); v.speed = 15; v.active = true; v.root.visible = true; v.mode = 'pursuit'; v.siren = true; v.stuckT = 0; v.revT = 0;
  v.root.position.copy(v.pos); POLICE.chasers.push(v); return v;
}
function updatePoliceCar(v, dt) {
  if (v.mode === 'idle') return;
  if (v.mode === 'roadblock') { v.siren = true; vehicleGroundAndCollide(v, dt, false); return; }
  if (v.mode === 'returning') { v.retT += dt; v.siren = false; physicsStep(v, dt, { throttle: 0, steer: 0, handbrake: true }); vehicleGroundAndCollide(v, dt, true); const d = v.pos.distanceTo(player.pos); if (v.retT > 4 && (d > 150 || !inView(v.pos))) { v.mode = 'idle'; v.active = false; v.root.visible = false; v.pos.set(0, -50, 0); v.root.position.copy(v.pos); } return; }
  // pursuit driving
  const tgt = player.car || null, P = tgt ? tgt.pos : player.pos, TV = tgt ? tgt.vel : { x: player.vel.x, y: player.vel.z };
  const px = P.x + TV.x * 0.7, pz = P.z + TV.y * 0.7, dx = px - v.pos.x, dz = pz - v.pos.z, dist = Math.hypot(dx, dz);
  const want = Math.atan2(dx, dz), diff = angDiff(v.yaw, want);
  let thr = dist > 30 ? 1 : dist > 12 ? 0.7 : (WANTED.lastPlayerSpeed > 4 && tgt ? 0.9 : -0.3), steer = clamp(-diff * 2.4, -1, 1), hb = Math.abs(diff) > 1.1 && v.speed > 13;
  if (tgt && tgt.isBoat) thr = dist > 25 ? 0.6 : -0.4;
  if (v.revT > 0) { v.revT -= dt; thr = -1; steer = -steer; hb = false; }
  else if (Math.abs(v.speed) < 1.2 && thr > 0.3) { v.stuckT += dt; if (v.stuckT > 1.4) { v.revT = 1.1; v.stuckT = 0; } } else v.stuckT = 0;
  physicsStep(v, dt, { throttle: thr, steer, handbrake: hb });
  vehicleGroundAndCollide(v, dt, true); vehicleVehicle(v, dt);
  if (Math.abs(v.speed) > 4) for (const n of NPCS) { const ex = n.pos.x - v.pos.x, ez = n.pos.z - v.pos.z; if (ex * ex + ez * ez < 4 && n.state !== 'knocked') npcHitByCar(n, v); }
  if (v.inWater) { v.mode = 'returning'; }
  if (dist > 300 || v.pos.y < -3) { POLICE.chasers = POLICE.chasers.filter(c => c !== v); v.mode = 'idle'; v.active = false; v.root.visible = false; }
}
function inView(p) { _v2.copy(p).project(camera); return _v2.z < 1 && Math.abs(_v2.x) < 1.1 && Math.abs(_v2.y) < 1.1; }
function updateWanted(dt) {
  const L = WANTED.level; WANTED.flashing = false;
  if (L <= 0) return;
  // keep enough chasers
  const want = Math.min(L + (L >= 3 ? 1 : 0), POLICE.pool.length);
  POLICE.chasers = POLICE.chasers.filter(c => c.mode === 'pursuit');
  if (POLICE.chasers.length < want && Math.random() < dt * 0.8) spawnPolicePursuit();
  // patrol cars nearby join in
  for (const v of VEHICLES) if (v.police && v.mode === 'traffic' && v.pos.distanceToSquared(player.pos) < 90 * 90 && POLICE.chasers.length < want + 1) { v.mode = 'pursuit'; v.siren = true; v.vel.set(Math.sin(v.yaw) * v.speed, Math.cos(v.yaw) * v.speed); POLICE.chasers.push(v); }
  const P = player.car ? player.car.pos : player.pos;
  let nearest = 1e9; for (const c of POLICE.chasers) nearest = Math.min(nearest, c.pos.distanceTo(P));
  for (const r of WANTED.roadblocks) for (const c of r.cars) nearest = Math.min(nearest, c.pos.distanceTo(P) + 30);
  const sightR = 75 + L * 18;
  if (nearest < sightR) WANTED.coolT = 0; else { WANTED.coolT += dt; WANTED.flashing = true; }
  if (WANTED.coolT > 7 + L * 2.2) { clearWanted('You lost Tampa PD. Wanted level cleared.'); if (MISSION.active && MISSION.active.id === 'pursuit') missionEvent('escaped'); return; }
  // roadblocks at 3+ stars
  WANTED.roadblockT -= dt;
  if (L >= 3 && WANTED.roadblockT <= 0 && player.car && Math.abs(player.car.speed) > 10) { WANTED.roadblockT = 28; placeRoadblock(); }
  for (const r of WANTED.roadblocks) { r.t += dt; if (r.t > 50 && r.cars.every(c => c.pos.distanceTo(P) > 160)) { for (const c of r.cars) { c.mode = 'idle'; c.active = false; c.root.visible = false; } r.dead = true; } }
  WANTED.roadblocks = WANTED.roadblocks.filter(r => !r.dead);
  // busted when boxed in
  let close = false; for (const c of POLICE.chasers) if (c.pos.distanceTo(P) < 7 && Math.abs(c.speed) < 6) close = true;
  const slow = player.car ? Math.abs(player.car.speed) < 1.6 : Math.hypot(player.vel.x, player.vel.z) < 2.5;
  if (close && slow && player.mode !== 'enter' && player.mode !== 'exit') { WANTED.bustT += dt; if (WANTED.bustT > 2.2) busted(); } else WANTED.bustT = Math.max(0, WANTED.bustT - dt);
}
function placeRoadblock() {
  const v = player.car, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
  let best = null, bs = -1;
  for (const n of NODES) { const dx = n.x - v.pos.x, dz = n.z - v.pos.z, d = Math.hypot(dx, dz); if (d < 90 || d > 220) continue; const al = (dx * fx + dz * fz) / d; if (al > 0.85 && al > bs) { bs = al; best = n; } }
  if (!best) return;
  const cars = [];
  for (const s of [-1, 1]) { const c = freePoliceCar(); if (!c) break; const ax = Math.abs(fx) > Math.abs(fz); const ox = ax ? 0 : s * 3.6, oz = ax ? s * 3.6 : 0; c.pos.set(best.x + ox - fx * 12, 0, best.z + oz - fz * 12); c.pos.y = groundY(c.pos.x, c.pos.z); c.yaw = Math.atan2(fz, -fx) + (s > 0 ? 0 : Math.PI); c.vel.set(0, 0); c.speed = 0; c.mode = 'roadblock'; c.active = true; c.root.visible = true; c.siren = true; c.root.position.copy(c.pos); c.root.rotation.y = c.yaw; cars.push(c); }
  if (cars.length) { WANTED.roadblocks.push({ cars, t: 0 }); notify('TAMPA PD', 'Roadblock ahead!', '#ff4040'); }
}
function busted() {
  WANTED.bustT = 0; const fee = Math.min(G.money, 250 + WANTED.level * 100);
  bigMessage('BUSTED', `Tampa PD booked DJ TILEO · −${fmtMoney(fee)}`, '#4da3ff'); AUDIO.busted();
  G.money -= fee; clearWanted(null);
  if (MISSION.active && MISSION.active.id === 'pursuit') missionFail('Busted by Tampa PD.');
  fadeOut(() => {
    if (player.car) { const v = player.car; v.driver = null; v.mode = 'parked'; player.car = null; scene.add(player.h.mesh); AUDIO.stopEngine(); }
    player.mode = 'foot'; teleportPlayer(SPOTS.spawn.x, SPOTS.spawn.z, SPOTS.spawn.yaw); fadeIn();
  }, 1600);
}

/* ---------- spawn the fleet ---------- */
function spawnVehicles() {
  const sonata = spawnVehicle('sonata', SPOTS.sonata.x, SPOTS.sonata.z, SPOTS.sonata.yaw, { owner: 'jay', radio: 'tileo' }); G.sonata = sonata;
  G.convertible = spawnVehicle('convertible', SPOTS.convertible.x, SPOTS.convertible.z, SPOTS.convertible.yaw, { owner: 'jay', radio: 'hiphop' });
  spawnVehicle('sedan', 419.5, 56, Math.PI);
  WORLD.supercars = [spawnVehicle('supercar', -590, 27, -Math.PI / 2 + 0.3, { color: '#ffcc00', name: 'Yellow Supercar' }), spawnVehicle('supercar', -590, 45, -Math.PI / 2 - 0.3, { color: '#ff5f00', name: 'Orange Supercar' })];
  for (const m of SPOTS.marina) spawnVehicle('boat', m.x, m.z, m.yaw, { color: mpick(['#ffffff', '#f4f4f4']), spec: { stripe: mpick(['#1f6fe0', '#c4161c', '#ff3e9a']) } });
  spawnVehicle('boat', -930, 40, -Math.PI / 2, { name: 'Gulf Speedboat', spec: { stripe: '#ffd166' } });
  // traffic across the city
  const types = ['sedan', 'sedan', 'suv', 'pickup', 'taxi', 'sedan', 'suv', 'sedan'];
  const edges = []; for (const n of NODES) for (const m of n.adj) edges.push([n.id, m]);
  const pickEdge = () => { for (let k = 0; k < 50; k++) { const e = mpick(edges); const A = NODES[e[0]], B = NODES[e[1]]; const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; if (VEHICLES.some(v => v.pos.distanceToSquared(_v1.set(mx, 0, mz)) < 400)) continue; return e; } return mpick(edges); };
  for (const [x, z, y] of YB.parked || []) spawnVehicle(mpick(['sedan', 'suv', 'sedan', 'pickup']), x, z, y, { color: mpick(['#d8d8d8', '#1a1a1a', '#8a1a1a', '#2a4a7a', '#f2f2f2']) });
  for (let i = 0; i < 22; i++) { const e = pickEdge(); const v = spawnVehicle(types[i % types.length], 0, 0, 0, { driverVisible: true }); setupAI(v, e[0], e[1]); }
  for (let i = 0; i < 3; i++) { const e = pickEdge(); const v = spawnVehicle('police', 0, 0, 0, { driverVisible: true, color: '#0f1115' }); setupAI(v, e[0], e[1]); }
  for (let i = 0; i < 4; i++) { const v = spawnVehicle('police', 0, -50, 0, { driverVisible: true }); v.mode = 'idle'; v.active = false; v.root.visible = false; POLICE.pool.push(v); }
}
function updateVehicles(dt) {
  const P = player.pos;
  for (const v of VEHICLES) {
    if (!v.active) continue;
    const d2 = v.pos.distanceToSquared(P), far = d2 > 420 * 420;
    v.root.visible = d2 < 520 * 520 || v.mode === 'pursuit';
    if (v.tram) { updateStreetcar(v, dt); continue; }
    if (v === player.car) { updateVehicleLights(v, dt); continue; }
    if (far && v.mode === 'traffic' && (G.frame % 4) !== 0) continue;
    const vdt = far && v.mode === 'traffic' ? dt * 4 : dt;
    if (v.mode === 'traffic') updateTrafficCar(v, vdt);
    else if (v.police && (v.mode === 'pursuit' || v.mode === 'roadblock' || v.mode === 'returning')) updatePoliceCar(v, vdt);
    else if (v.mode === 'knocked') updateKnockedCar(v, vdt);
    else if (v.mode === 'parked') { if (v.vel.lengthSq() > 0.01 || Math.abs(v.speed) > 0.05) { physicsStep(v, dt, { throttle: 0, steer: 0, handbrake: true }); vehicleGroundAndCollide(v, dt, true); } else if (v.isBoat) boatWater(v, dt); }
    if (d2 < 200 * 200) updateVehicleLights(v, dt);
  }
}
