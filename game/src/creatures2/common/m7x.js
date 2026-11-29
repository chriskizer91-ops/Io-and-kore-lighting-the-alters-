// Chris's M7 creatures copied from Coven (heartwood/m7coven.data.js): the same decoding as game/src/m7.js, kept here
// so that file stays the hub's. makeM7x(key) returns { mesh, bones, sh } like makeM7 does.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const SH = {};
async function unzip(text) { const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0)); const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')); return new Uint8Array(await new Response(s).arrayBuffer()); }
function decode(meta, bin) {
  const n = meta.vertices, S = meta.stride, D = MeshoptDecoder;
  const vb = new Uint8Array(n * S); D.decodeVertexBuffer(vb, n, S, bin.subarray(0, meta.vbytes));
  const ib = new Uint32Array(meta.indices); D.decodeIndexBuffer(new Uint8Array(ib.buffer), meta.indices, 4, bin.subarray(meta.vbytes, meta.vbytes + meta.ibytes));
  const dv = new DataView(vb.buffer), pos = new Float32Array(n * 3), nrm = new Int8Array(n * 3), uv = new Uint16Array(n * 2), ji = new Uint8Array(n * 4), jw = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const o = i * S;
    for (let a = 0; a < 3; a++) pos[i * 3 + a] = meta.lo[a] + dv.getUint16(o + a * 2, true) / 65535 * (meta.hi[a] - meta.lo[a]);
    for (let a = 0; a < 3; a++) nrm[i * 3 + a] = dv.getInt8(o + 8 + a);
    for (let a = 0; a < 2; a++) uv[i * 2 + a] = dv.getUint16(o + 16 + a * 2, true);
    for (let a = 0; a < 4; a++) { ji[i * 4 + a] = vb[o + 20 + a]; jw[i * 4 + a] = vb[o + 24 + a]; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(jw, 4, true));
  g.setIndex(new THREE.BufferAttribute(ib, 1)); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
const loader = new THREE.TextureLoader();
const tex = (url, srgb) => { if (!url) return null; const t = loader.load(url); t.flipY = false; t.anisotropy = 4; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
export async function loadM7x(key) {
  if (SH[key]) return SH[key];
  const D = (await import('../heartwood/m7coven.data.js')).default, d = D[key];
  await MeshoptDecoder.ready;
  const geo = decode(d.meta, await unzip(d.text)), P = d.tex;
  const free = new THREE.MeshStandardMaterial({ map: tex(P.color, true), normalMap: tex(P.normal), aoMap: tex(P.orm), roughnessMap: tex(P.orm), metalnessMap: tex(P.orm), emissiveMap: tex(P.emit, true), roughness: 1, metalness: d.meta.key === 'rotwarden' ? 0.55 : 0 });
  return (SH[key] = { meta: d.meta, geo, free, height: geo.boundingBox.max.y, kb: Math.round(JSON.stringify(d).length / 1024) });
}
export function makeM7x(key, scale = 1) {
  const sh = SH[key], meta = sh.meta, bones = {}, list = [];
  for (const b of meta.bones) { const bone = new THREE.Bone(); bone.name = b.name; bones[b.name] = bone; list.push(bone); }
  for (const b of meta.bones) { const bone = bones[b.name], h = new THREE.Vector3(...b.head); if (b.parent) { bone.position.copy(h.clone().sub(new THREE.Vector3(...meta.bones.find(x => x.name === b.parent).head))); bones[b.parent].add(bone); } else bone.position.copy(h); }
  const mesh = new THREE.SkinnedMesh(sh.geo, sh.free);
  for (const b of meta.bones) if (!b.parent) mesh.add(bones[b.name]);
  mesh.bind(new THREE.Skeleton(list)); mesh.frustumCulled = false;
  for (const b of list) { b.userData.p0 = b.position.clone(); b.userData.r0 = b.rotation.clone(); }
  mesh.scale.setScalar(scale);
  return { mesh, bones, sh };
}
