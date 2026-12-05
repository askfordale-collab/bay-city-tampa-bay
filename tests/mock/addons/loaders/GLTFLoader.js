// Minimal GLB reader for tests: node hierarchy (names, TRS, extras), meshes (attributes + indices, multi-primitive), skins, materials (names, base color, alpha).
import * as THREE from '../../three.module.js';
export class GLTFLoader {
  setDRACOLoader() { return this; } setMeshoptDecoder() { return this; }
  parse(buf, path, onLoad, onError) {
    try {
      const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not a glb');
      let off = 12, json = null, bin = null;
      while (off < buf.byteLength) { const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true); const chunk = buf.slice(off + 8, off + 8 + len); if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(chunk)); else bin = chunk; off += 8 + len; }
      const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, CT = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
      const acc = i => { const a = json.accessors[i], bv = json.bufferViews[a.bufferView], C = CT[a.componentType]; return new C(bin.slice((bv.byteOffset || 0) + (a.byteOffset || 0), (bv.byteOffset || 0) + (a.byteOffset || 0) + a.count * N[a.type] * C.BYTES_PER_ELEMENT)); };
      const mats = (json.materials || []).map(m => { const mm = new THREE.MeshStandardMaterial(); mm.name = m.name || ''; const c = (m.pbrMetallicRoughness || {}).baseColorFactor; if (c) mm.color.setRGB(c[0], c[1], c[2]); if (m.alphaMode === 'BLEND') { mm.transparent = true; mm.opacity = c ? c[3] : 1; } if (m.alphaMode === 'MASK') mm.alphaTest = m.alphaCutoff ?? 0.5; return mm; });
      const joints = new Set(); for (const s of json.skins || []) s.joints.forEach(j => joints.add(j));
      const makeMesh = (mi, skinned) => { const m = json.meshes[mi], out = [];
        for (const p of m.primitives) { const geo = new THREE.BufferGeometry(), A = p.attributes;
          geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(acc(A.POSITION)), 3));
          if (A.NORMAL !== undefined) geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(acc(A.NORMAL)), 3));
          if (A.TEXCOORD_0 !== undefined) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(acc(A.TEXCOORD_0)), 2));
          if (A.JOINTS_0 !== undefined) geo.setAttribute('skinIndex', new THREE.BufferAttribute(acc(A.JOINTS_0), 4));
          if (A.WEIGHTS_0 !== undefined) { const w = acc(A.WEIGHTS_0), f = w instanceof Float32Array ? w : Float32Array.from(w, v => v / (w instanceof Uint8Array ? 255 : 65535)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(f, 4)); }
          if (p.indices !== undefined) geo.setIndex(new THREE.BufferAttribute(new Uint32Array(acc(p.indices)), 1));
          out.push(skinned ? new THREE.SkinnedMesh(geo, mats[p.material]) : new THREE.Mesh(geo, mats[p.material])); }
        if (out.length === 1) return out[0]; const g = new THREE.Group(); out.forEach(o => g.add(o)); return g; };
      const nodes = json.nodes.map((n, i) => { const o = n.mesh !== undefined ? makeMesh(n.mesh, n.skin !== undefined) : joints.has(i) ? new THREE.Bone() : new THREE.Group(); o.name = n.name || '';
        if (n.translation) o.position.set(...n.translation); if (n.rotation) o.quaternion.set(...n.rotation); if (n.scale) o.scale.set(...n.scale); if (n.extras) o.userData = { ...n.extras }; return o; });
      json.nodes.forEach((n, i) => (n.children || []).forEach(c => nodes[i].add(nodes[c])));
      json.nodes.forEach((n, i) => { if (n.skin === undefined) return; const sk = json.skins[n.skin], ibm = sk.inverseBindMatrices !== undefined ? acc(sk.inverseBindMatrices) : null;
        const skel = new THREE.Skeleton(sk.joints.map(j => nodes[j]), sk.joints.map((j, k) => ibm ? new THREE.Matrix4().fromArray(ibm, k * 16) : new THREE.Matrix4()));
        nodes[i].traverse(o => { if (o.isSkinnedMesh) o.bind(skel, new THREE.Matrix4()); }); });
      const scene = new THREE.Group(); for (const i of json.scenes[json.scene || 0].nodes) scene.add(nodes[i]);
      onLoad({ scene, scenes: [scene] });
    } catch (e) { onError(e); }
  }
}
