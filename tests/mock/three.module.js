// Minimal Three.js stand-in for headless logic testing (no rendering). Real math for vectors/matrices.
export class Vector2 { constructor(x = 0, y = 0) { this.x = x; this.y = y; this.isVector2 = true; } set(x, y) { this.x = x; this.y = y; return this; } copy(v) { this.x = v.x; this.y = v.y; return this; } clone() { return new Vector2(this.x, this.y); } multiplyScalar(s) { this.x *= s; this.y *= s; return this; } length() { return Math.hypot(this.x, this.y); } lengthSq() { return this.x * this.x + this.y * this.y; } }
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; this.isVector3 = true; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } setScalar(s) { this.x = this.y = this.z = s; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; } sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; } multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  distanceTo(v) { return Math.sqrt(this.distanceToSquared(v)); } distanceToSquared(v) { const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z; return dx * dx + dy * dy + dz * dz; }
  lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; this.z += (v.z - this.z) * t; return this; }
  length() { return Math.hypot(this.x, this.y, this.z); } lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
  normalize() { const l = this.length() || 1; return this.multiplyScalar(1 / l); }
  applyMatrix4(m) { const e = m.elements, x = this.x, y = this.y, z = this.z, w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15] || 1); this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; return this; }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; } applyQuaternion(q) { const x = this.x, y = this.y, z = this.z, qx = q.x, qy = q.y, qz = q.z, qw = q.w, tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); this.x = x + qw * tx + qy * tz - qz * ty; this.y = y + qw * ty + qz * tx - qx * tz; this.z = z + qw * tz + qx * ty - qy * tx; return this; }
  project(cam) { const dx = this.x - cam.position.x, dz = this.z - cam.position.z; this.x = clampN(dx / 100); this.y = 0; this.z = 0.5; return this; }
}
const clampN = v => Math.max(-0.9, Math.min(0.9, v));
export class Sphere { constructor(c, r) { this.center = c; this.radius = r; } }
export class Vector4 { constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; } set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } clone() { return new Vector4(this.x, this.y, this.z, this.w); } }
export class Euler {
  constructor(x = 0, y = 0, z = 0, o = 'XYZ') { this._x = x; this._y = y; this._z = z; this._order = o; this._cb = () => { }; this.isEuler = true; }
  get x() { return this._x; } set x(v) { this._x = v; this._cb(); } get y() { return this._y; } set y(v) { this._y = v; this._cb(); }
  get z() { return this._z; } set z(v) { this._z = v; this._cb(); } get order() { return this._order; } set order(v) { this._order = v; this._cb(); }
  set(x, y, z, o) { this._x = x; this._y = y; this._z = z; if (o) this._order = o; this._cb(); return this; }
  copy(e) { this._x = e._x; this._y = e._y; this._z = e._z; this._order = e._order; this._cb(); return this; } clone() { return new Euler(this._x, this._y, this._z, this._order); }
  setFromRotationMatrix(m, order, update = true) { const te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10]; const cl = v => Math.max(-1, Math.min(1, v));
    order = order || this._order;
    if (order === 'XYZ') { this._y = Math.asin(cl(m13)); if (Math.abs(m13) < 0.9999999) { this._x = Math.atan2(-m23, m33); this._z = Math.atan2(-m12, m11); } else { this._x = Math.atan2(m32, m22); this._z = 0; } }
    else if (order === 'YXZ') { this._x = Math.asin(-cl(m23)); if (Math.abs(m23) < 0.9999999) { this._y = Math.atan2(m13, m33); this._z = Math.atan2(m21, m22); } else { this._y = Math.atan2(-m31, m11); this._z = 0; } }
    else if (order === 'ZXY') { this._x = Math.asin(cl(m32)); if (Math.abs(m32) < 0.9999999) { this._y = Math.atan2(-m31, m33); this._z = Math.atan2(-m12, m22); } else { this._y = 0; this._z = Math.atan2(m21, m11); } }
    else if (order === 'ZYX') { this._y = Math.asin(-cl(m31)); if (Math.abs(m31) < 0.9999999) { this._x = Math.atan2(m32, m33); this._z = Math.atan2(m21, m11); } else { this._x = 0; this._z = Math.atan2(-m12, m22); } }
    else if (order === 'YZX') { this._z = Math.asin(cl(m21)); if (Math.abs(m21) < 0.9999999) { this._x = Math.atan2(-m23, m22); this._y = Math.atan2(-m31, m11); } else { this._x = 0; this._y = Math.atan2(m13, m33); } }
    else if (order === 'XZY') { this._z = Math.asin(-cl(m12)); if (Math.abs(m12) < 0.9999999) { this._x = Math.atan2(m32, m22); this._y = Math.atan2(m13, m11); } else { this._x = Math.atan2(-m23, m33); this._y = 0; } }
    this._order = order; if (update) this._cb(); return this; }
  setFromQuaternion(q, order, update = true) { return this.setFromRotationMatrix(new Matrix4().makeRotationFromQuaternion(q), order, update); }
  _onChange(cb) { this._cb = cb; return this; }
}
export class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this._x = x; this._y = y; this._z = z; this._w = w; this._cb = () => { }; this.isQuaternion = true; }
  get x() { return this._x; } set x(v) { this._x = v; this._cb(); } get y() { return this._y; } set y(v) { this._y = v; this._cb(); }
  get z() { return this._z; } set z(v) { this._z = v; this._cb(); } get w() { return this._w; } set w(v) { this._w = v; this._cb(); }
  set(x, y, z, w) { this._x = x; this._y = y; this._z = z; this._w = w; this._cb(); return this; }
  copy(q) { this._x = q.x; this._y = q.y; this._z = q.z; this._w = q.w; this._cb(); return this; } clone() { return new Quaternion(this._x, this._y, this._z, this._w); }
  identity() { return this.set(0, 0, 0, 1); }
  setFromEuler(e, update = true) { const x = e._x ?? e.x, y = e._y ?? e.y, z = e._z ?? e.z, o = e._order || e.order || 'XYZ', c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
    let qx, qy, qz, qw;
    if (o === 'XYZ') { qx = s1 * c2 * c3 + c1 * s2 * s3; qy = c1 * s2 * c3 - s1 * c2 * s3; qz = c1 * c2 * s3 + s1 * s2 * c3; qw = c1 * c2 * c3 - s1 * s2 * s3; }
    else if (o === 'YXZ') { qx = s1 * c2 * c3 + c1 * s2 * s3; qy = c1 * s2 * c3 - s1 * c2 * s3; qz = c1 * c2 * s3 - s1 * s2 * c3; qw = c1 * c2 * c3 + s1 * s2 * s3; }
    else if (o === 'ZXY') { qx = s1 * c2 * c3 - c1 * s2 * s3; qy = c1 * s2 * c3 + s1 * c2 * s3; qz = c1 * c2 * s3 + s1 * s2 * c3; qw = c1 * c2 * c3 - s1 * s2 * s3; }
    else if (o === 'ZYX') { qx = s1 * c2 * c3 - c1 * s2 * s3; qy = c1 * s2 * c3 + s1 * c2 * s3; qz = c1 * c2 * s3 - s1 * s2 * c3; qw = c1 * c2 * c3 + s1 * s2 * s3; }
    else if (o === 'YZX') { qx = s1 * c2 * c3 + c1 * s2 * s3; qy = c1 * s2 * c3 + s1 * c2 * s3; qz = c1 * c2 * s3 - s1 * s2 * c3; qw = c1 * c2 * c3 - s1 * s2 * s3; }
    else { qx = s1 * c2 * c3 - c1 * s2 * s3; qy = c1 * s2 * c3 - s1 * c2 * s3; qz = c1 * c2 * s3 + s1 * s2 * c3; qw = c1 * c2 * c3 + s1 * s2 * s3; }
    this._x = qx; this._y = qy; this._z = qz; this._w = qw; if (update) this._cb(); return this; }
  setFromAxisAngle(a, ang) { const s = Math.sin(ang / 2); return this.set(a.x * s, a.y * s, a.z * s, Math.cos(ang / 2)); }
  setFromRotationMatrix(m) { const te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10], tr = m11 + m22 + m33; let s;
    if (tr > 0) { s = 0.5 / Math.sqrt(tr + 1); return this.set((m32 - m23) * s, (m13 - m31) * s, (m21 - m12) * s, 0.25 / s); }
    if (m11 > m22 && m11 > m33) { s = 2 * Math.sqrt(1 + m11 - m22 - m33); return this.set(0.25 * s, (m12 + m21) / s, (m13 + m31) / s, (m32 - m23) / s); }
    if (m22 > m33) { s = 2 * Math.sqrt(1 + m22 - m11 - m33); return this.set((m12 + m21) / s, 0.25 * s, (m23 + m32) / s, (m13 - m31) / s); }
    s = 2 * Math.sqrt(1 + m33 - m11 - m22); return this.set((m13 + m31) / s, (m23 + m32) / s, 0.25 * s, (m21 - m12) / s); }
  setFromUnitVectors(a, b) { let r = a.x * b.x + a.y * b.y + a.z * b.z + 1; let x, y, z, w;
    if (r < 1e-8) { r = 0; if (Math.abs(a.x) > Math.abs(a.z)) { x = -a.y; y = a.x; z = 0; w = r; } else { x = 0; y = -a.z; z = a.y; w = r; } }
    else { x = a.y * b.z - a.z * b.y; y = a.z * b.x - a.x * b.z; z = a.x * b.y - a.y * b.x; w = r; }
    this._x = x; this._y = y; this._z = z; this._w = w; return this.normalize(); }
  invert() { return this.conjugate(); } conjugate() { this._x *= -1; this._y *= -1; this._z *= -1; this._cb(); return this; }
  dot(q) { return this._x * q._x + this._y * q._y + this._z * q._z + this._w * q._w; } lengthSq() { return this.dot(this); } length() { return Math.sqrt(this.lengthSq()); }
  normalize() { let l = this.length(); if (l === 0) { this._x = this._y = this._z = 0; this._w = 1; } else { l = 1 / l; this._x *= l; this._y *= l; this._z *= l; this._w *= l; } this._cb(); return this; }
  multiply(q) { return this.multiplyQuaternions(this, q); } premultiply(q) { return this.multiplyQuaternions(q, this); }
  multiplyQuaternions(a, b) { const ax = a._x, ay = a._y, az = a._z, aw = a._w, bx = b._x, by = b._y, bz = b._z, bw = b._w;
    this._x = ax * bw + aw * bx + ay * bz - az * by; this._y = ay * bw + aw * by + az * bx - ax * bz; this._z = az * bw + aw * bz + ax * by - ay * bx; this._w = aw * bw - ax * bx - ay * by - az * bz; this._cb(); return this; }
  angleTo(q) { return 2 * Math.acos(Math.abs(Math.max(-1, Math.min(1, this.dot(q))))); }
  _onChange(cb) { this._cb = cb; return this; }
}
export class Matrix4 {
  constructor() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  identity() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; return this; }
  copy(m) { this.elements = m.elements.slice(); return this; } clone() { return new Matrix4().copy(this); }
  compose(p, q, s) { const e = this.elements, x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2, sx = s.x, sy = s.y, sz = s.z;
    e[0] = (1 - (yy + zz)) * sx; e[1] = (xy + wz) * sx; e[2] = (xz - wy) * sx; e[3] = 0; e[4] = (xy - wz) * sy; e[5] = (1 - (xx + zz)) * sy; e[6] = (yz + wx) * sy; e[7] = 0; e[8] = (xz + wy) * sz; e[9] = (yz - wx) * sz; e[10] = (1 - (xx + yy)) * sz; e[11] = 0; e[12] = p.x; e[13] = p.y; e[14] = p.z; e[15] = 1; return this; }
  multiplyMatrices(a, b) { const ae = a.elements, be = b.elements, te = new Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { let s = 0; for (let k = 0; k < 4; k++) s += ae[k * 4 + r] * be[c * 4 + k]; te[c * 4 + r] = s; } this.elements = te; return this; }
  multiply(m) { return this.multiplyMatrices(this, m); } premultiply(m) { return this.multiplyMatrices(m, this); }
  makeTranslation(x, y, z) { this.identity(); this.elements[12] = x; this.elements[13] = y; this.elements[14] = z; return this; }
  makeRotationX(t) { this.identity(); const c = Math.cos(t), s = Math.sin(t); this.elements[5] = c; this.elements[6] = s; this.elements[9] = -s; this.elements[10] = c; return this; }
  makeRotationY(t) { this.identity(); const c = Math.cos(t), s = Math.sin(t); this.elements[0] = c; this.elements[2] = -s; this.elements[8] = s; this.elements[10] = c; return this; }
  makeRotationZ(t) { this.identity(); const c = Math.cos(t), s = Math.sin(t); this.elements[0] = c; this.elements[1] = s; this.elements[4] = -s; this.elements[5] = c; return this; }
  invert() { return this; }
}
export class Color {
  constructor(r, g, b) { this.r = 1; this.g = 1; this.b = 1; this.isColor = true; if (r !== undefined) this.set(r, g, b); }
  set(c, g, b) {
    if (c && c.isColor) return this.copy(c);
    if (typeof c === 'number' && g !== undefined) { this.r = c; this.g = g; this.b = b; return this; }
    if (typeof c === 'number') { this.r = ((c >> 16) & 255) / 255; this.g = ((c >> 8) & 255) / 255; this.b = (c & 255) / 255; return this; }
    if (typeof c === 'string') { let h = c.replace('#', ''); if (!/^[0-9a-fA-F]+$/.test(h) || (h.length !== 3 && h.length !== 6)) throw new Error('Bad color string: ' + c); if (h.length === 3) h = h.split('').map(x => x + x).join(''); return this.set(parseInt(h, 16)); }
    throw new Error('Bad color value: ' + c);
  }
  setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; } setScalar(v) { this.r = this.g = this.b = v; return this; } setHSL(h, s, l) { this.r = l; this.g = l; this.b = l; return this; }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; } clone() { return new Color().copy(this); }
  lerp(c, t) { this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this; }
  lerpColors(a, b, t) { return this.copy(a).lerp(b, t); } multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
}
let _id = 0;
export class Object3D {
  constructor() { this.id = _id++; this.position = new Vector3(); this.rotation = new Euler(); this.quaternion = new Quaternion(); { const r = this.rotation, q = this.quaternion; r._onChange(() => q.setFromEuler(r, false)); q._onChange(() => r.setFromQuaternion(q, undefined, false)); } this.scale = new Vector3(1, 1, 1); this.children = []; this.parent = null; this.visible = true; this.matrix = new Matrix4(); this.matrixWorld = new Matrix4(); this.userData = {}; this.isObject3D = true; }
  add(...os) { for (const o of os) { if (o === this) continue; if (o.parent) o.parent.remove(o); o.parent = this; this.children.push(o); } return this; }
  remove(o) { const i = this.children.indexOf(o); if (i >= 0) { this.children.splice(i, 1); o.parent = null; } return this; }
  removeFromParent() { if (this.parent) this.parent.remove(this); return this; }
  traverse(cb) { cb(this); for (const c of this.children) c.traverse(cb); }
  updateMatrix() { this.matrix.compose(this.position, this.quaternion, this.scale); }
  updateMatrixWorld() { this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); for (const c of this.children) c.updateMatrixWorld(); }
  updateWorldMatrix() { if (this.parent) this.parent.updateWorldMatrix(); this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); }
  getWorldPosition(v) { this.updateWorldMatrix(); const e = this.matrixWorld.elements; return v.set(e[12], e[13], e[14]); }
  lookAt() { } clone() { const o = new this.constructor(this.geometry, this.material); o.position.copy(this.position); o.rotation.copy(this.rotation); return o; }
}
export class Group extends Object3D { } export class Bone extends Object3D { constructor() { super(); this.isBone = true; } } export class Scene extends Object3D { constructor() { super(); this.fog = null; this.environment = null; } }
export class Mesh extends Object3D { constructor(g, m) { super(); this.geometry = g || new BufferGeometry(); this.material = m; this.isMesh = true; } }
export class SkinnedMesh extends Mesh { constructor(g, m) { super(g, m); this.isSkinnedMesh = true; this.bindMatrix = new Matrix4(); } bind(s, bm) { this.skeleton = s; if (bm) this.bindMatrix = bm.clone(); } }
export class InstancedMesh extends Mesh { constructor(g, m, n) { super(g, m); this.count = n; this.instanceMatrix = { needsUpdate: false }; this.isInstancedMesh = true; this._n = n; } setMatrixAt(i, m) { if (i >= this._n || i < 0) throw new Error('setMatrixAt out of range ' + i + '/' + this._n); if (m.elements.some(Number.isNaN)) throw new Error('NaN instance matrix'); } setColorAt(i, c) { if (!c.isColor) throw new Error('setColorAt needs Color'); } }
export class Points extends Mesh { } export class Sprite extends Mesh { }
export class Skeleton { constructor(b, inv = []) { this.bones = b; this.boneInverses = inv; } }
export class Light extends Object3D { constructor(c, i) { super(); this.color = new Color(c ?? 0xffffff); this.intensity = i ?? 1; } }
export class DirectionalLight extends Light { constructor(c, i) { super(c, i); this.target = new Object3D(); this.shadow = { mapSize: new Vector2(512, 512), camera: { updateProjectionMatrix() { } }, map: null }; } }
export class HemisphereLight extends Light { constructor(a, b, i) { super(a, i); this.groundColor = new Color(b); } }
export class PointLight extends Light { constructor(c, i, d, de) { super(c, i); this.distance = d; this.decay = de; } }
export class SpotLight extends Light { constructor(c, i, d, a, p, de) { super(c, i); this.distance = d; this.angle = a; this.penumbra = p; this.target = new Object3D(); } }
export class PerspectiveCamera extends Object3D { constructor(f, a, n, fa) { super(); this.fov = f; this.aspect = a; this.near = n; this.far = fa; this.projectionMatrix = new Matrix4(); this.matrixWorldInverse = new Matrix4(); } updateProjectionMatrix() { if (!(this.fov > 0)) throw new Error('bad fov ' + this.fov); } }
export class FogExp2 { constructor(c, d) { this.color = new Color(c); this.density = d; } }
export class Texture { constructor(img) { this.image = img; this.offset = new Vector2(); this.repeat = new Vector2(1, 1); this.needsUpdate = false; } dispose() { } clone() { return new Texture(this.image); } }
export class CanvasTexture extends Texture { constructor(c) { super(c); if (!(c instanceof HTMLCanvasElement)) throw new Error('CanvasTexture needs canvas'); } }
export class Material { constructor(o = {}) { this.color = new Color(); this.emissive = new Color(0); this.uniforms = {}; this.userData = {}; for (const k in o) { if ((k === 'color' || k === 'emissive') && o[k] !== undefined) this[k] = new Color().set(o[k]); else this[k] = o[k]; } this.needsUpdate = false; } clone() { const m = new this.constructor({}); Object.assign(m, this); m.color = this.color.clone(); m.emissive = this.emissive.clone(); return m; } dispose() { } }
export class MeshStandardMaterial extends Material { } export class MeshPhysicalMaterial extends Material { } export class MeshBasicMaterial extends Material { } export class ShaderMaterial extends Material { } export class SpriteMaterial extends Material { }
export class BufferAttribute { setUsage() { return this; } setXYZ(i, x, y, z) { const k = i * this.itemSize; this.array[k] = x; this.array[k + 1] = y; this.array[k + 2] = z; return this; } constructor(a, s) { if (!a || a.length === undefined) throw new Error('BufferAttribute needs array'); this.array = a; this.itemSize = s; this.count = a.length / s; this.needsUpdate = false; this.isBufferAttribute = true; for (let i = 0; i < Math.min(a.length, 50000); i++) if (Number.isNaN(a[i])) throw new Error('NaN in attribute'); }
  getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; } getZ(i) { return this.array[i * this.itemSize + 2]; }
  setX(i, v) { this.array[i * this.itemSize] = v; } setY(i, v) { this.array[i * this.itemSize + 1] = v; } setZ(i, v) { this.array[i * this.itemSize + 2] = v; } setXY(i, x, y) { this.setX(i, x); this.setY(i, y); } }
export class Float32BufferAttribute extends BufferAttribute { constructor(a, s) { super(new Float32Array(a), s); } }
export class BufferGeometry {
  constructor() { this.attributes = {}; this.index = null; this.groups = []; this.boundingSphere = null; }
  setAttribute(n, a) { this.attributes[n] = a; return this; } getAttribute(n) { return this.attributes[n]; }
  setIndex(i) { this.index = i && i.isBufferAttribute ? i : new BufferAttribute(new Uint32Array(i), 1); return this; } addGroup(s, c, m) { this.groups.push({ start: s, count: c, materialIndex: m }); }
  clone() { const g = new BufferGeometry(); for (const k in this.attributes) { const a = this.attributes[k]; g.setAttribute(k, new BufferAttribute(a.array.slice(), a.itemSize)); } if (this.index) g.setIndex(new BufferAttribute(this.index.array.slice(), 1)); return g; }
  applyMatrix4(m) { const p = this.attributes.position; if (p) { const v = new Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m); p.setX(i, v.x); p.setY(i, v.y); p.setZ(i, v.z); } } return this; }
  rotateX(a) { return this.applyMatrix4(new Matrix4().makeRotationX(a)); } rotateY(a) { return this.applyMatrix4(new Matrix4().makeRotationY(a)); } rotateZ(a) { return this.applyMatrix4(new Matrix4().makeRotationZ(a)); }
  translate(x, y, z) { return this.applyMatrix4(new Matrix4().makeTranslation(x, y, z)); }
  applyQuaternion(q) { return this.applyMatrix4(new Matrix4().compose(new Vector3(0, 0, 0), q, new Vector3(1, 1, 1))); }
  toNonIndexed() { if (!this.index) return this; const g = new BufferGeometry(), idx = this.index.array; for (const k in this.attributes) { const a = this.attributes[k], s = a.itemSize, out = new a.array.constructor(idx.length * s); for (let i = 0; i < idx.length; i++) for (let j = 0; j < s; j++) out[i * s + j] = a.array[idx[i] * s + j]; g.setAttribute(k, new BufferAttribute(out, s)); } return g; }
  computeVertexNormals() { const p = this.attributes.position; if (p && !this.attributes.normal) this.setAttribute('normal', new BufferAttribute(new Float32Array(p.count * 3).fill(0.5), 3)); }
  computeBoundingSphere() { this.boundingSphere = { radius: 1, center: new Vector3() }; } computeBoundingBox() { this.boundingBox = {}; } dispose() { }
}
class Prim extends BufferGeometry { constructor() { super(); this.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]), 3)); this.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); this.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); this.setIndex([0, 1, 2, 0, 2, 3]); for (const a of arguments) if (typeof a === 'number' && Number.isNaN(a)) throw new Error('NaN geometry arg'); } }
export class CapsuleGeometry extends Prim { }

export class ExtrudeGeometry extends BufferGeometry { constructor(shape) { super(); if (!shape || shape.pts.length < 3) throw new Error('Extrude needs shape'); this.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3)); this.setAttribute('normal', new BufferAttribute(new Float32Array(9).fill(0.5), 3)); this.setAttribute('uv', new BufferAttribute(new Float32Array(6), 2)); } }
export class Shape { constructor() { this.pts = []; } moveTo(x, y) { this.chk(x, y); this.pts.push([x, y]); } lineTo(x, y) { this.chk(x, y); this.pts.push([x, y]); } quadraticCurveTo(a, b, x, y) { this.chk(x, y); this.pts.push([x, y]); } chk(x, y) { if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('bad shape point'); } }
export class WebGLRenderTarget { constructor(w, h, o = {}) { this.width = w; this.height = h; this.texture = new Texture(); this.samples = o.samples || 0; } dispose() { } setSize() { } clone() { return new WebGLRenderTarget(this.width, this.height, this); } }
export class PMREMGenerator { fromScene() { return new WebGLRenderTarget(1, 1); } fromCubemap() { return new WebGLRenderTarget(1, 1); } }
export class WebGLRenderer { constructor() { this.domElement = document.createElement('canvas'); this.capabilities = { getMaxAnisotropy: () => 8 }; this.shadowMap = {}; this.info = { render: { calls: 0 } }; this.frames = 0; }
  setPixelRatio() { } setSize() { } getRenderTarget() { return this._rt || null; } render(s, c) { this.frames++; if (!c || !(c.fov > 0)) throw new Error('render without camera'); if (Number.isNaN(c.position.x) || Number.isNaN(c.position.y)) throw new Error('camera NaN position'); } setRenderTarget() { } compile() { } getPixelRatio() { return 1; } }
export const UniformsLib = { fog: { fogDensity: { value: 0.00025 }, fogNear: { value: 1 }, fogFar: { value: 2000 }, fogColor: { value: new Color(0xffffff) } } };
export const UniformsUtils = { clone(u) { const o = {}; for (const k in u) { const v = u[k].value; o[k] = { value: v && v.clone ? v.clone() : v }; } return o; } };
export const ACESFilmicToneMapping = 4, AdditiveBlending = 2, BackSide = 1, DoubleSide = 2, ClampToEdgeWrapping = 1001, RepeatWrapping = 1000, HalfFloatType = 1016, PCFSoftShadowMap = 2, SRGBColorSpace = 'srgb';

export const ShaderChunk = { fog_pars_vertex: '', fog_vertex: '', fog_pars_fragment: '', fog_fragment: '' };
export class DataTexture extends Texture { constructor(d, w, h) { super({ data: d, width: w, height: h }); } }
export class DepthTexture extends Texture { constructor(w, h) { super({ width: w, height: h }); } }
export class WebGLCubeRenderTarget extends WebGLRenderTarget { constructor(n, o) { super(n, n, o); } }
export class CubeCamera extends Object3D { constructor(n, f, rt) { super(); this.renderTarget = rt; for (let i = 0; i < 6; i++) this.add(new PerspectiveCamera(90, 1, n, f)); } update(r, s) { for (const c of this.children) r.render(s, c); } }
export class InstancedBufferGeometry extends BufferGeometry { constructor() { super(); this.instanceCount = Infinity; } }
export class InstancedBufferAttribute extends BufferAttribute { setUsage() { return this; } }
export class LineSegments extends Mesh { }
export class LineBasicMaterial extends Material { }
export const NoToneMapping = 0, UnsignedIntType = 1014, RGBAFormat = 1023, UnsignedByteType = 1009, LinearFilter = 1006, DynamicDrawUsage = 35048, DepthFormat = 1026;
// ---- additions for the asset pipeline tests ----
export const NoColorSpace = '', FloatType = 1015, EquirectangularReflectionMapping = 303, NearestFilter = 1003, FrontSide = 0;
Vector3.prototype.fromBufferAttribute = function (a, i) { return this.set(a.getX(i), a.getY(i), a.getZ(i)); };
Vector3.prototype.min = function (v) { this.x = Math.min(this.x, v.x); this.y = Math.min(this.y, v.y); this.z = Math.min(this.z, v.z); return this; };
Vector3.prototype.max = function (v) { this.x = Math.max(this.x, v.x); this.y = Math.max(this.y, v.y); this.z = Math.max(this.z, v.z); return this; };
BufferAttribute.prototype.isBufferAttribute = true;
BufferGeometry.prototype.scale = function (x, y, z) { const m = new Matrix4(); m.elements[0] = x; m.elements[5] = y; m.elements[10] = z; return this.applyMatrix4(m); };
export class Box3 {
  constructor() { this.min = new Vector3(Infinity, Infinity, Infinity); this.max = new Vector3(-Infinity, -Infinity, -Infinity); }
  isEmpty() { return this.max.x < this.min.x; }
  expandByPoint(p) { this.min.min(p); this.max.max(p); return this; }
  expandByObject(o) { o.updateWorldMatrix(); o.updateMatrixWorld(); const v = new Vector3(); o.traverse(c => { const p = c.geometry && c.geometry.attributes && c.geometry.attributes.position; if (!c.isMesh || !p) return; for (let i = 0; i < p.count; i++) this.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld)); }); return this; }
  setFromObject(o) { this.min.set(Infinity, Infinity, Infinity); this.max.set(-Infinity, -Infinity, -Infinity); return this.expandByObject(o); }
  getCenter(v) { return this.isEmpty() ? v.set(0, 0, 0) : v.set((this.min.x + this.max.x) / 2, (this.min.y + this.max.y) / 2, (this.min.z + this.max.z) / 2); }
}
Object3D.prototype.clone = function (recursive = true) { const o = new this.constructor(this.geometry, this.material, this._n); o.name = this.name; o.position.copy(this.position); o.rotation.copy(this.rotation); o.scale.copy(this.scale); o.visible = this.visible; o.userData = { ...this.userData };
  if (this.isInstancedMesh) { o.count = this.count; } if (recursive) for (const c of this.children) o.add(c.clone(true)); return o; };
Object3D.prototype.attach = function (o) { this.updateWorldMatrix(); o.updateWorldMatrix(); const e = o.matrixWorld.elements, me = this.matrixWorld.elements; const p = new Vector3(e[12] - me[12], e[13] - me[13], e[14] - me[14]); this.add(o); o.position.copy(p); return this; };
Object3D.prototype.name = '';
PMREMGenerator.prototype.fromEquirectangular = function (t) { if (!t || !t.image || !t.image.data) throw new Error('fromEquirectangular needs a data texture'); return new WebGLRenderTarget(1, 1); };
export const DataUtils = { toHalfFloat(v) { if (!Number.isFinite(v)) throw new Error('toHalfFloat NaN'); return Math.min(65535, Math.round(Math.abs(v) * 100)); }, fromHalfFloat(h) { return h / 100; } };

// ---- additions for realistic-people tests: real matrix inverse + helpers ----
Matrix4.prototype.fromArray = function (a, o = 0) { for (let i = 0; i < 16; i++) this.elements[i] = a[i + o]; return this; };
Matrix4.prototype.makeRotationFromQuaternion = function (q) { return this.compose(new Vector3(0, 0, 0), q, new Vector3(1, 1, 1)); };
Matrix4.prototype.invert = function () { const m = this.elements, inv = new Array(16);
  inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
  const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12]; if (det === 0) { this.elements = new Array(16).fill(0); return this; }
  for (let i = 0; i < 16; i++) inv[i] /= det; this.elements = inv; return this; };
Object3D.prototype.getWorldQuaternion = function (q) { this.updateWorldMatrix(); const e = this.matrixWorld.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]); const m = new Matrix4(); m.elements = [e[0] / sx, e[1] / sx, e[2] / sx, 0, e[4] / sy, e[5] / sy, e[6] / sy, 0, e[8] / sz, e[9] / sz, e[10] / sz, 0, 0, 0, 0, 1]; return q.setFromRotationMatrix(m); };
Object3D.prototype.clone = (function (orig) { return function (recursive = true) { const o = orig.call(this, recursive); o.quaternion.copy(this.quaternion); return o; }; })(Object3D.prototype.clone);

// ---- real primitive geometry (indexed position/normal/uv) so world exports can be rendered offline ----
class RealGeo extends BufferGeometry { fin(P, N, U, I) { this.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); this.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); this.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); this.setIndex(new BufferAttribute(new Uint32Array(I), 1)); } }
export class BoxGeometry extends RealGeo { constructor(w = 1, h = 1, d = 1) { super(); const P = [], N = [], U = [], I = [];
  const face = (o, a, b, n) => { const base = P.length / 3; for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(o[0] + a[0] * su + b[0] * sv, o[1] + a[1] * su + b[1] * sv, o[2] + a[2] * su + b[2] * sv); N.push(...n); U.push((su + 1) / 2, (sv + 1) / 2); } I.push(base, base + 1, base + 2, base, base + 2, base + 3); };
  const x = w / 2, y = h / 2, z = d / 2;
  face([0, 0, z], [x, 0, 0], [0, y, 0], [0, 0, 1]); face([0, 0, -z], [-x, 0, 0], [0, y, 0], [0, 0, -1]); face([x, 0, 0], [0, 0, -z], [0, y, 0], [1, 0, 0]); face([-x, 0, 0], [0, 0, z], [0, y, 0], [-1, 0, 0]); face([0, y, 0], [x, 0, 0], [0, 0, -z], [0, 1, 0]); face([0, -y, 0], [x, 0, 0], [0, 0, z], [0, -1, 0]);
  this.fin(P, N, U, I); } }
export class PlaneGeometry extends RealGeo { constructor(w = 1, h = 1, ws = 1, hs = 1) { super(); const P = [], N = [], U = [], I = [];
  for (let iy = 0; iy <= hs; iy++) for (let ix = 0; ix <= ws; ix++) { P.push(ix / ws * w - w / 2, -(iy / hs * h - h / 2), 0); N.push(0, 0, 1); U.push(ix / ws, 1 - iy / hs); }
  for (let iy = 0; iy < hs; iy++) for (let ix = 0; ix < ws; ix++) { const a = ix + (ws + 1) * iy, b = ix + (ws + 1) * (iy + 1), c = ix + 1 + (ws + 1) * (iy + 1), d = ix + 1 + (ws + 1) * iy; I.push(a, b, d, b, c, d); }
  this.fin(P, N, U, I); } }
export class CylinderGeometry extends RealGeo { constructor(rt = 1, rb = 1, h = 1, rs = 8, hs = 1, open = false, t0 = 0, tl = Math.PI * 2) { super(); const P = [], N = [], U = [], I = []; const sl = (rb - rt) / h;
  for (let y = 0; y <= hs; y++) { const v = y / hs, r = v * (rb - rt) + rt; for (let x = 0; x <= rs; x++) { const u = x / rs, th = u * tl + t0, si = Math.sin(th), co = Math.cos(th); P.push(r * si, -v * h + h / 2, r * co); const l = Math.hypot(si, sl, co); N.push(si / l, sl / l, co / l); U.push(u, 1 - v); } }
  for (let x = 0; x < rs; x++) for (let y = 0; y < hs; y++) { const a = y * (rs + 1) + x, b = (y + 1) * (rs + 1) + x, c = (y + 1) * (rs + 1) + x + 1, d = y * (rs + 1) + x + 1; I.push(a, b, d, b, c, d); }
  if (!open) for (const top of [true, false]) { const r = top ? rt : rb, sg = top ? 1 : -1; if (r <= 0) continue; const c0 = P.length / 3; P.push(0, sg * h / 2, 0); N.push(0, sg, 0); U.push(0.5, 0.5);
    for (let x = 0; x <= rs; x++) { const th = x / rs * tl + t0; P.push(r * Math.sin(th), sg * h / 2, r * Math.cos(th)); N.push(0, sg, 0); U.push(Math.cos(th) * 0.5 + 0.5, Math.sin(th) * 0.5 * sg + 0.5); }
    for (let x = 0; x < rs; x++) top ? I.push(c0 + x + 1, c0, c0 + x + 2) : I.push(c0, c0 + x + 1, c0 + x + 2); }
  this.fin(P, N, U, I); } }
export class ConeGeometry extends CylinderGeometry { constructor(r = 1, h = 1, rs = 8, hs = 1, open = false, t0 = 0, tl = Math.PI * 2) { super(0, r, h, rs, hs, open, t0, tl); } }
export class SphereGeometry extends RealGeo { constructor(r = 1, ws = 32, hs = 16, p0 = 0, pl = Math.PI * 2, t0 = 0, tl = Math.PI) { super(); const P = [], N = [], U = [], I = [];
  for (let iy = 0; iy <= hs; iy++) { const v = iy / hs; for (let ix = 0; ix <= ws; ix++) { const u = ix / ws, x = -Math.cos(p0 + u * pl) * Math.sin(t0 + v * tl), y = Math.cos(t0 + v * tl), z = Math.sin(p0 + u * pl) * Math.sin(t0 + v * tl); P.push(r * x, r * y, r * z); N.push(x, y, z); U.push(u, 1 - v); } }
  for (let iy = 0; iy < hs; iy++) for (let ix = 0; ix < ws; ix++) { const a = iy * (ws + 1) + ix + 1, b = iy * (ws + 1) + ix, c = (iy + 1) * (ws + 1) + ix, d = (iy + 1) * (ws + 1) + ix + 1; if (iy !== 0 || t0 > 0) I.push(a, b, d); if (iy !== hs - 1 || t0 + tl < Math.PI) I.push(b, c, d); }
  this.fin(P, N, U, I); } }
export class TorusGeometry extends RealGeo { constructor(R = 1, tube = 0.4, rs = 12, ts = 48, arc = Math.PI * 2) { super(); const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rs; j++) for (let i = 0; i <= ts; i++) { const u = i / ts * arc, v = j / rs * Math.PI * 2, cx = R * Math.cos(u), cy = R * Math.sin(u); const x = (R + tube * Math.cos(v)) * Math.cos(u), y = (R + tube * Math.cos(v)) * Math.sin(u), z = tube * Math.sin(v);
    P.push(x, y, z); const nx = x - cx, ny = y - cy, nz = z, l = Math.hypot(nx, ny, nz) || 1; N.push(nx / l, ny / l, nz / l); U.push(i / ts, j / rs); }
  for (let j = 1; j <= rs; j++) for (let i = 1; i <= ts; i++) { const a = (ts + 1) * j + i - 1, b = (ts + 1) * (j - 1) + i - 1, c = (ts + 1) * (j - 1) + i, d = (ts + 1) * j + i; I.push(a, b, d, b, c, d); }
  this.fin(P, N, U, I); } }
export class CircleGeometry extends RealGeo { constructor(r = 1, segs = 32, t0 = 0, tl = Math.PI * 2) { super(); const P = [0, 0, 0], N = [0, 0, 1], U = [0.5, 0.5], I = [];
  for (let s = 0; s <= segs; s++) { const a = t0 + s / segs * tl; P.push(r * Math.cos(a), r * Math.sin(a), 0); N.push(0, 0, 1); U.push(Math.cos(a) / 2 + 0.5, Math.sin(a) / 2 + 0.5); }
  for (let i = 1; i <= segs; i++) I.push(i, i + 1, 0); this.fin(P, N, U, I); } }
export class DodecahedronGeometry extends SphereGeometry { constructor(r = 1) { super(r, 6, 4); } }
