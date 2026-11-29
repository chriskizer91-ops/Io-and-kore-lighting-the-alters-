// Decodes Chris's M7 creature meshes from game/src/m7data.js into raw arrays in /tmp/c2 (for measuring them).
//   node m7geo.mjs rotstag wickstoat glowcap
import fs from 'fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import zlib from 'zlib';
const s = fs.readFileSync(new URL('../../m7data.js', import.meta.url), 'utf8'); const D = JSON.parse(s.slice(s.indexOf('{')).trim().replace(/;$/, ''));
await MeshoptDecoder.ready;
for (const key of process.argv.slice(2)) {
  const d = D[key], meta = d.meta, bin = zlib.gunzipSync(Buffer.from(d.text, 'base64'));
  const n = meta.vertices, S = meta.stride, vb = new Uint8Array(n * S); MeshoptDecoder.decodeVertexBuffer(vb, n, S, bin.subarray(0, meta.vbytes));
  const ib = new Uint32Array(meta.indices); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(ib.buffer), meta.indices, 4, bin.subarray(meta.vbytes, meta.vbytes + meta.ibytes));
  const dv = new DataView(vb.buffer), pos = new Float32Array(n * 3), ji = new Uint8Array(n * 4), jw = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const o = i * S; for (let a = 0; a < 3; a++) pos[i * 3 + a] = meta.lo[a] + dv.getUint16(o + a * 2, true) / 65535 * (meta.hi[a] - meta.lo[a]); for (let a = 0; a < 4; a++) { ji[i * 4 + a] = vb[o + 20 + a]; jw[i * 4 + a] = vb[o + 24 + a]; } }
  fs.writeFileSync(`/tmp/c2/${key}_pos.f32`, Buffer.from(pos.buffer)); fs.writeFileSync(`/tmp/c2/${key}_idx.u32`, Buffer.from(ib.buffer)); fs.writeFileSync(`/tmp/c2/${key}_ji.u8`, Buffer.from(ji.buffer)); fs.writeFileSync(`/tmp/c2/${key}_jw.u8`, Buffer.from(jw.buffer));
  console.log(key, n, meta.bones.map(b => b.name).join(' '));
}
