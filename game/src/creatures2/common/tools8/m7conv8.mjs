// Step 2 of bringing Chris's Aethermoor M7 creatures into this game's baked format (slip creatures8), unchanged:
// his model, its bones and skinning, his painting, normal map and shadowing are copied as they are; the curse's veins are
// worked out on his model here (as tools/bake.mjs does for the new creatures), and the few pieces Coven adds in code are
// built from Coven's own numbers:
//   snowstoat  - this game's Wickstoat (game/src/m7data.js, Chris's peak Wickstoat) with Coven's nine clear ice spines
//                and the spark in each (game/battle/models/m7/peak/peak-foe.js and wickstoat/wickstoat.js, `peak`)
//   hoarmantle - Coven's Hoarmantle with its face from Chris's sheet (hoarmantle/face.js: the face pictures, projected
//                onto the model's own face here, so they sit in its painting) and its small pale-blue eyes
//   forgespark - Coven's Forge-Spark as it is
// Writes /tmp/c2/bake/<key>/ like tools/bake.mjs, so tools/pack.py packs it. Coven is only read.
//   python3 m7tex8.py <keys> && node m7conv8.mjs <keys> && (cd ../../tools && python3 pack.py <keys>)
import fs from 'fs';
import zlib from 'zlib';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { curseVeins } from '../paint.js';
const COVEN = '/home/claude/chriskizer91-ops/coven-of-the-moon-faire', M7 = COVEN + '/game/battle/models/m7';
const KEYS = {
  snowstoat: { region: 'frostcrown', name: 'Snow Wickstoat (Chris\'s Wickstoat with Coven\'s ice spines)', game: 'wickstoat' },
  hoarmantle: { region: 'frostcrown', name: 'The Hoarmantle (Chris\'s, from Coven)', coven: 'hoarmantle' },
  forgespark: { region: 'mesas', name: 'Forge-Spark (Chris\'s, from Coven)', coven: 'forge-spark' },
};
await MeshoptDecoder.ready;
const { floor, ceil, min, max, abs, round, sqrt } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
// Coven's coordinates for its sheets: x his right, y forward, z up -> three.js (+X his left, +Y up, +Z forward)
const toModel = s => [-s[0], s[2], s[1]];

function readM7(k) {
  if (k.game) { const s = fs.readFileSync(new URL('../../../m7data.js', import.meta.url), 'utf8'); const D = JSON.parse(s.slice(s.indexOf('{')).trim().replace(/;$/, ''))[k.game]; return { meta: D.meta, text: D.text }; }
  const s = fs.readFileSync(`${M7}/${k.coven}/light.js`, 'utf8'), body = s.slice(s.indexOf('window.M7.bin(') + 14), a = body.indexOf('{');
  let depth = 0, b = a; for (let i = a; i < body.length; i++) { if (body[i] === '{') depth++; else if (body[i] === '}') { depth--; if (!depth) { b = i + 1; break; } } }
  const meta = JSON.parse(body.slice(a, b)), rest = body.slice(b), q0 = rest.indexOf('"'), q1 = rest.indexOf('"', q0 + 1);
  return { meta, text: rest.slice(q0 + 1, q1) };
}
function decode({ meta, text }) {
  const bin = zlib.gunzipSync(Buffer.from(text, 'base64')), n = meta.vertices, S = meta.stride, vb = new Uint8Array(n * S);
  MeshoptDecoder.decodeVertexBuffer(vb, n, S, bin.subarray(0, meta.vbytes));
  const ib = new Uint32Array(meta.indices); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(ib.buffer), meta.indices, 4, bin.subarray(meta.vbytes, meta.vbytes + meta.ibytes));
  const dv = new DataView(vb.buffer), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), ji = new Uint8Array(n * 4), jw = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const o = i * S;
    for (let a = 0; a < 3; a++) { pos[i * 3 + a] = meta.lo[a] + dv.getUint16(o + a * 2, true) / 65535 * (meta.hi[a] - meta.lo[a]); nrm[i * 3 + a] = dv.getInt8(o + 8 + a) / 127; }
    for (let a = 0; a < 2; a++) uv[i * 2 + a] = dv.getUint16(o + 16 + a * 2, true) / 65535;
    for (let a = 0; a < 4; a++) { ji[i * 4 + a] = vb[o + 20 + a]; jw[i * 4 + a] = vb[o + 24 + a]; } }
  return { pos, nrm, uv, ji, jw, idx: ib, n };
}
// a piece made in code: flat-shaded triangles (or a three.js geometry), rigid on one bone, painted with one strip patch
function piece(list, geo, mat, bone, patch, M) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); if (M) g.applyMatrix4(M);
  const P = g.attributes.position, N = g.attributes.normal; const out = { mat, bone, patch, pos: [], nrm: [] };
  for (let i = 0; i < P.count; i++) { out.pos.push(P.getX(i), P.getY(i), P.getZ(i)); out.nrm.push(N.getX(i), N.getY(i), N.getZ(i)); }
  list.push(out);
}
function spineGeo(L, W, Hh) { // Coven's crystal (peak-foe.js): a diamond base, its apex high and toward the back, a ridge down its front edge
  const v = [[0, 0, L * 0.55], [W * 0.5, 0, 0], [0, 0, -L * 0.45], [-W * 0.5, 0, 0], [0, Hh, -L * 0.3], [0, Hh * 0.5, L * 0.18], [W * 0.18, Hh * 0.55, -L * 0.25], [-W * 0.18, Hh * 0.55, -L * 0.25]];
  const f = [[0, 1, 5], [1, 6, 5], [5, 6, 4], [1, 2, 6], [6, 2, 4], [0, 5, 3], [3, 5, 7], [5, 4, 7], [3, 7, 2], [7, 4, 2], [0, 3, 1], [1, 3, 2]];
  const pos = []; for (const t of f) for (const i of t) pos.push(...v[i]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}

for (const key of process.argv.slice(2)) {
  const K = KEYS[key], raw = readM7(K), meta = raw.meta, M = decode(raw), dir = `/tmp/c8/m7/${key}`, L = JSON.parse(fs.readFileSync(dir + '/layout.json', 'utf8'));
  const AW = L.AW, AH = L.AH, A = AW, NP = AW * AH, bones = meta.bones.map(b => ({ name: b.name, parent: b.parent, head: b.head })), bi = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  const col = new Uint8Array(fs.readFileSync(dir + '/color.raw')), nrmT = new Uint8Array(fs.readFileSync(dir + '/normal.raw')), ao = new Uint8Array(fs.readFileSync(dir + '/ao.raw')), emit = new Uint8Array(fs.readFileSync(dir + '/emit.raw'));
  const extras = [];
  if (key === 'snowstoat') { // Coven's nine spines (wickstoat.js `peak`): sheet pixels to metres, hung on their bones
    const S = { m: 1.6 / 982, mid: 748, ground: 694 };
    const SP = [[987, 445, 66, 62, 48, 8, 'chest'], [924, 452, 58, 58, 44, 8, 'chest'], [857, 458, 50, 54, 40, 8, 'spine'], [794, 462, 44, 50, 36, 8, 'spine'], [730, 458, 38, 46, 33, 8, 'spine'], [671, 452, 33, 42, 30, 8, 'hips'], [615, 460, 28, 38, 27, 8, 'hips'], [562, 467, 24, 34, 24, 4, 'hips'], [513, 478, 20, 30, 21, 4, 'hips']];
    for (const [px, py, tall, len, wide, sink, bone] of SP) {
      const base = toModel([0, (px - S.mid) * S.m, (S.ground - (py + sink)) * S.m]), T = new THREE.Matrix4().makeTranslation(...base);
      piece(extras, spineGeo(len * S.m, wide * S.m, (tall + sink) * S.m), 'glass', bone, 'ice', T);
      const core = new THREE.OctahedronGeometry(tall * S.m * 0.17, 0); core.translate(0, (tall * 0.42 + sink) * S.m, -len * S.m * 0.08); piece(extras, core, 'skin', bone, 'spark', T);
    }
  }
  let face = null;
  if (key === 'hoarmantle') { // the face from Chris's sheet (face.js), and the eyes (peak-foe.js, with the Hoarmantle's own numbers)
    const s = fs.readFileSync(`${M7}/hoarmantle/face.js`, 'utf8'), FC = JSON.parse(s.slice(s.indexOf('{')).trim().replace(/;$/, ''));
    face = { skins: FC.skins.map(sk => ({ ...sk, P: sk.p.map(toModel) })), pics: {} };
    for (const side of ['front', 'side']) { const [w, h] = L['face-' + side]; face.pics[side] = { w, h, d: new Uint8Array(fs.readFileSync(`${dir}/face-${side}.raw`)) }; }
    const r = 0.015;
    for (const e of FC.eyes) { const v = toModel(e), at = new THREE.Matrix4().makeTranslation(...v);
      const ball = new THREE.SphereGeometry(r, 12, 8); ball.scale(1, 0.85, 0.6); piece(extras, ball, 'eye', 'head', 'eye', at);
      const lid = new THREE.SphereGeometry(r * 1.25, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42); lid.scale(1, 0.9, 0.75); lid.rotateX(0.35); lid.translate(0, r * 0.15, -r * 0.2); piece(extras, lid, 'skin', 'head', 'lid', at);
      const pup = new THREE.SphereGeometry(r * 0.55, 8, 6); pup.scale(1, 1, 0.5); pup.translate(0, 0, r * 0.4); piece(extras, pup, 'eye', 'head', 'pupil', at); }
  }
  // ---------------- planes: Chris's painting, normal map and shadowing, as they are; the veins worked out on his model
  const alb = new Uint8Array(NP * 3), nx = new Uint8Array(NP), ny = new Uint8Array(NP), aoP = new Uint8Array(NP), vein = new Uint8Array(NP), glow = new Uint8Array(NP), cov = new Uint8Array(NP).fill(255);
  for (let i = 0; i < NP; i++) { alb[i * 3] = col[i * 3]; alb[i * 3 + 1] = col[i * 3 + 1]; alb[i * 3 + 2] = col[i * 3 + 2]; nx[i] = nrmT[i * 3]; ny[i] = 255 - nrmT[i * 3 + 1]; aoP[i] = ao[i]; glow[i] = emit[i]; }
  const box0 = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < M.n; i++) for (let k = 0; k < 3; k++) { box0[k] = min(box0[k], M.pos[i * 3 + k]); box0[k + 3] = max(box0[k + 3], M.pos[i * 3 + k]); }
  const veinK = 9 / max(0.3, box0[4] - box0[1]);
  // the face: a BVH over Coven's face skins; every texel of the head that lies on them takes the sheet's picture
  let fbvh = null, fgeo = null, fuv = null, fpic = null;
  if (face) {
    const pos = [], uvs = [], pic = [], idx = []; let o = 0;
    for (const sk of face.skins) { sk.P.forEach((p, i) => { pos.push(...p); uvs.push(sk.uv[i][0], sk.uv[i][1]); pic.push(sk.picture === 'front' ? 0 : 1); }); for (const t of sk.t) idx.push(t[0] + o, t[1] + o, t[2] + o); o += sk.P.length; }
    fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fgeo.setIndex(idx); fbvh = new MeshBVH(fgeo); fuv = uvs; fpic = pic;
  }
  const tgt = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 }, q = new THREE.Vector3(), tri = new THREE.Triangle(), bary = new THREE.Vector3();
  const pick = (pc, u, v) => { const x = clamp(u) * (pc.w - 1), y = clamp(v) * (pc.h - 1), x0 = floor(x), y0 = floor(y), x1 = min(pc.w - 1, x0 + 1), y1 = min(pc.h - 1, y0 + 1), a = x - x0, b = y - y0, out = [0, 0, 0, 0];
    for (let c = 0; c < 4; c++) { const g = (xx, yy) => pc.d[(yy * pc.w + xx) * 4 + c]; out[c] = (g(x0, y0) * (1 - a) + g(x1, y0) * a) * (1 - b) + (g(x0, y1) * (1 - a) + g(x1, y1) * a) * b; } return out; };
  const done = new Uint8Array(NP); let faceTexels = 0;
  const headI = bi.head;
  for (let t = 0; t < M.idx.length; t += 3) {
    const ia = M.idx[t], ib = M.idx[t + 1], ic = M.idx[t + 2];
    const X = i => M.uv[i * 2] * AW, Y = i => M.uv[i * 2 + 1] * A;
    const x0 = X(ia), y0 = Y(ia), x1 = X(ib), y1 = Y(ib), x2 = X(ic), y2 = Y(ic), area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(area) < 1e-9) continue;
    const onHead = face && [ia, ib, ic].some(i => { for (let k = 0; k < 4; k++) if (M.ji[i * 4 + k] === headI && M.jw[i * 4 + k] > 100) return true; return false; });
    for (let py = max(0, floor(min(y0, y1, y2)) - 1); py <= min(A - 1, ceil(max(y0, y1, y2)) + 1); py++) for (let px = max(0, floor(min(x0, x1, x2)) - 1); px <= min(AW - 1, ceil(max(x0, x1, x2)) + 1); px++) {
      const Xp = px + 0.5, Yp = py + 0.5, w0 = ((x1 - Xp) * (y2 - Yp) - (x2 - Xp) * (y1 - Yp)) / area, w1 = ((x2 - Xp) * (y0 - Yp) - (x0 - Xp) * (y2 - Yp)) / area, w2 = 1 - w0 - w1;
      if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;
      const Q = py * AW + px; if (done[Q]) continue; done[Q] = 1;
      const P = [0, 1, 2].map(k => M.pos[ia * 3 + k] * w0 + M.pos[ib * 3 + k] * w1 + M.pos[ic * 3 + k] * w2);
      vein[Q] = round(255 * clamp(curseVeins(P, veinK)));
      if (onHead) { q.set(...P); const hit = fbvh.closestPointToPoint(q, tgt, 0, 0.02);
        if (hit) { const f = tgt.faceIndex, I = fgeo.index; const a = I.getX(f * 3), b = I.getX(f * 3 + 1), c = I.getX(f * 3 + 2), Pa = fgeo.attributes.position;
          tri.setFromAttributeAndIndices(Pa, a, b, c); tri.getBarycoord(tgt.point, bary);
          const u = fuv[a * 2] * bary.x + fuv[b * 2] * bary.y + fuv[c * 2] * bary.z, v = fuv[a * 2 + 1] * bary.x + fuv[b * 2 + 1] * bary.y + fuv[c * 2 + 1] * bary.z;
          const s = pick(fpic[a] ? face.pics.side : face.pics.front, u, v), al = s[3] / 255 * (1 - sst(0.008, 0.02, tgt.distance));
          if (al > 0.01) { for (let k = 0; k < 3; k++) alb[Q * 3 + k] = round(alb[Q * 3 + k] * (1 - al) + s[k] * al); faceTexels++; } } }
    }
  }
  // ---------------- the mesh: his vertices as they are, then the pieces made in code, grouped by material
  const pos = [], nrm = [], uv = [], ji = [], jw = [], groups = {};
  const addIdx = (mat, list) => { (groups[mat] = groups[mat] || []).push(...list); };
  for (let i = 0; i < M.n; i++) { pos.push(M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]); nrm.push(M.nrm[i * 3], M.nrm[i * 3 + 1], M.nrm[i * 3 + 2]); uv.push(M.uv[i * 2], 1 - M.uv[i * 2 + 1] * A / AH); for (let k = 0; k < 4; k++) { ji.push(M.ji[i * 4 + k]); jw.push(M.jw[i * 4 + k]); } }
  addIdx('skin', Array.from(M.idx));
  for (const e of extras) { const base = pos.length / 3, [x0, y0, w, h] = L.patches[e.patch], u = (x0 + w / 2) / AW, v = 1 - (y0 + h / 2) / AH, list = [];
    for (let i = 0; i < e.pos.length / 3; i++) { pos.push(e.pos[i * 3], e.pos[i * 3 + 1], e.pos[i * 3 + 2]); nrm.push(e.nrm[i * 3], e.nrm[i * 3 + 1], e.nrm[i * 3 + 2]); uv.push(u, v); ji.push(bi[e.bone], 0, 0, 0); jw.push(255, 0, 0, 0); list.push(base + i); }
    addIdx(e.mat, list); }
  const idx = [], grp = []; for (const [mat, list] of Object.entries(groups)) { grp.push({ mat, start: idx.length, count: list.length }); idx.push(...list); }
  const nV = pos.length / 3, box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < nV; i++) for (let k = 0; k < 3; k++) { box[k] = min(box[k], pos[i * 3 + k]); box[k + 3] = max(box[k + 3], pos[i * 3 + k]); }
  const P16 = new Uint16Array(nV * 3), N8 = new Int8Array(nV * 3), UV16 = new Uint16Array(nV * 2), I = nV < 65536 ? new Uint16Array(idx) : new Uint32Array(idx);
  for (let i = 0; i < nV; i++) { for (let k = 0; k < 3; k++) { P16[i * 3 + k] = round(65535 * (pos[i * 3 + k] - box[k]) / (box[k + 3] - box[k] || 1)); N8[i * 3 + k] = round(127 * clamp(nrm[i * 3 + k], -1, 1)); } UV16[i * 2] = round(65535 * clamp(uv[i * 2])); UV16[i * 2 + 1] = round(65535 * clamp(uv[i * 2 + 1])); }
  const out = `/tmp/c2/bake/${key}`; fs.mkdirSync(out, { recursive: true });
  const Wf = (n, a) => fs.writeFileSync(`${out}/${n}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  Wf('alb.raw', alb); Wf('nx.raw', nx); Wf('ny.raw', ny); Wf('ao.raw', aoP); Wf('vein.raw', vein); Wf('glow.raw', glow); Wf('cov.raw', cov);
  Wf('pos.u16', P16); Wf('nrm.i8', N8); Wf('uv.u16', UV16); Wf('ji.u8', new Uint8Array(ji)); Wf('jw.u8', new Uint8Array(jw)); Wf('idx.bin', I);
  let glowAny = false; for (let i = 0; i < NP; i += 3) if (glow[i]) { glowAny = true; break; }
  const outMeta = { key, region: K.region, name: K.name, atlas: [AW, AH], verts: nV, tris: idx.length / 3, hiTris: 0, m7: true, from: L.from, box, index: nV < 65536 ? 16 : 32, bones, groups: grp, glow: glowAny, height: box[4], parts: [] };
  fs.writeFileSync(`${out}/meta.json`, JSON.stringify(outMeta));
  console.log(key, `${nV} verts, ${outMeta.tris} tris (Chris's ${meta.indices / 3}), height ${box[4].toFixed(2)} m, extras ${extras.length}, face texels ${faceTexels}, groups ${grp.map(g => g.mat + ':' + g.count / 3).join(' ')}`);
}
function sst(a, b, x) { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }
