// The creature bake. For each creature: builds the source model (a million triangles or more) and the light game
// model from the same surfaces, then bakes into one shared texture layout:
//   albedo (the painting), nx / ny (tangent-space normal map: the source model's surface carried onto the game model),
//   ao (shadowing: rays fired against the whole creature, times the fine creases of the source model),
//   vein (where the curse's threads glow under the skin), glow (parts that give light).
// Then tools/pack.py turns the planes into WebP and writes <region>/<key>.data.js.
//   node bake.mjs <key|all> [more keys] [--hi]      (--hi also writes the source model for the clay proof pictures)
import fs from 'fs';
import path from 'path';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { buildCreature, ctxAt, sub, cross, norm, len, dot, add, mul } from '../common/model.js';
import { setSwatches, curseVeins } from '../common/paint.js';
import { DEFS } from '../defs.js';
import { clamp } from '../common/noise.js';

const args = process.argv.slice(2), WANT_HI = args.includes('--hi');
let keys = args.filter(a => !a.startsWith('--'));
if (!keys.length || keys[0] === 'all') keys = Object.keys(DEFS);
const OUT = '/tmp/c2/bake';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
// swatches (tools/swatches.py)
{
  const dir = '/tmp/c2/swatch', idx = JSON.parse(fs.readFileSync(dir + '/index.json', 'utf8')), m = {};
  for (const [k, v] of Object.entries(idx)) m[k] = { w: v.w, h: v.h, d: new Uint8Array(fs.readFileSync(`${dir}/${k}.raw`)) };
  setSwatches(m);
}
const { floor, ceil, min, max, abs, sqrt, PI, cos, sin, round } = Math;

for (const key of keys) {
  if (!DEFS[key]) { console.error('no creature', key); continue; }
  const def = DEFS[key].make();
  def.key = key;
  log(key, 'building');
  const M = buildCreature(def);
  log(key, `source model ${(M.hiTris / 1e6).toFixed(2)} M triangles, game model ${M.loTris} triangles, atlas ${M.atlas}, ${M.parts.length} parts`);
  const [AW, AH] = M.atlas, NP = AW * AH;
  const alb = new Uint8Array(NP * 3), nx = new Uint8Array(NP).fill(128), ny = new Uint8Array(NP).fill(128), ao = new Uint8Array(NP).fill(255), vein = new Uint8Array(NP), glow = new Uint8Array(NP), cov = new Uint8Array(NP);
  // ---------------- macro occlusion: rays against the whole game model in its rest pose
  const allP = [], allI = []; let vo = 0;
  for (const q of M.parts) { if (q.part.noShadow) { continue; } for (let i = 0; i < q.lo.pos.length; i++) allP.push(q.lo.pos[i]); for (const k of q.lo.idx) allI.push(k + vo); vo += q.lo.pos.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(allP, 3)); g.setIndex(allI);
  const bvh = new MeshBVH(g);
  const ray = new THREE.Ray(), o3 = new THREE.Vector3(), d3 = new THREE.Vector3();
  const bb = new THREE.Box3().setFromBufferAttribute(g.attributes.position), size = bb.getSize(new THREE.Vector3());
  const AOD = def.aoDist || max(size.x, size.y, size.z) * 0.35, NR = def.aoRays || 40;
  const dirs = []; for (let k = 0; k < NR; k++) { const a = (k + 0.5) / NR, r = sqrt(a), phi = k * 2.39996; dirs.push([r * cos(phi), r * sin(phi), sqrt(1 - a)]); } // cosine-weighted
  function occl(P, N) {
    let ax = abs(N[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]; const t = norm(cross(ax, N)), b = cross(N, t); let s = 0;
    for (const d of dirs) {
      const D = add(add(mul(t, d[0]), mul(b, d[1])), mul(N, d[2]));
      o3.set(P[0] + N[0] * 0.002 + D[0] * 0.002, P[1] + N[1] * 0.002 + D[1] * 0.002, P[2] + N[2] * 0.002 + D[2] * 0.002); d3.set(D[0], D[1], D[2]); ray.set(o3, d3);
      const hit = bvh.raycastFirst(ray, THREE.DoubleSide);
      if (hit && hit.distance < AOD) s += Math.pow(1 - hit.distance / AOD, 0.6);
    }
    return 1 - s / NR;
  }
  // ---------------- per part
  let texels = 0;
  const groups = {}; // mat -> list of [part index]
  for (let pi = 0; pi < M.parts.length; pi++) {
    const q = M.parts[pi], p = q.part, c = p.chart, lo = q.lo, hi = q.hi;
    // hi sampler (bilinear on the (NU+1) x (NV+1) grid)
    const HW = hi.W, HH = hi.H, hn = hi.nrm, hh = hi.h;
    // blurred height for the fine creases
    const hb = boxBlur(hh, HW, HH, max(1, round(q.NU / c.w * 2.5)));
    let vs = 0, vn = 0; for (let i = 0; i < hh.length; i += 7) { const d = hh[i] - hb[i]; vs += d * d; vn++; } const sig = sqrt(vs / vn) + 1e-7;
    const smp = (u, v) => {
      const fx = clamp(u) * (HW - 1), fy = clamp(v) * (HH - 1), i0 = min(HW - 2, floor(fx)), j0 = min(HH - 2, floor(fy)), a = fx - i0, b = fy - j0;
      const k00 = j0 * HW + i0, k10 = k00 + 1, k01 = k00 + HW, k11 = k01 + 1, w00 = (1 - a) * (1 - b), w10 = a * (1 - b), w01 = (1 - a) * b, w11 = a * b;
      const n = [0, 0, 0]; for (let k = 0; k < 3; k++) n[k] = hn[k00 * 3 + k] * w00 + hn[k10 * 3 + k] * w10 + hn[k01 * 3 + k] * w01 + hn[k11 * 3 + k] * w11;
      const h = hh[k00] * w00 + hh[k10] * w10 + hh[k01] * w01 + hh[k11] * w11, hbl = hb[k00] * w00 + hb[k10] * w10 + hb[k01] * w01 + hb[k11] * w11;
      return { n: norm(n), h, cav: (h - hbl) / sig };
    };
    // coarse occlusion grid over (u, v)
    const CU = max(8, round(c.w / 10)), CV = max(4, round(c.h / 10)), aoG = new Float32Array((CU + 1) * (CV + 1));
    for (let j = 0; j <= CV; j++) for (let i = 0; i <= CU; i++) {
      const u = i / CU, v = j / CV, e = p.eval(u, v), eu = p.eval((u + 0.002) % 1, v), ev = p.eval(u, min(1, v + 0.002)), ev2 = p.eval(u, max(0, v - 0.002));
      let N = norm(cross(sub(eu.P, e.P), sub(ev.P, ev2.P))); if (!isFinite(N[0]) || len(N) < 0.5) N = v < 0.5 ? mul(e.fr.t, -1) : e.fr.t;
      aoG[j * (CU + 1) + i] = p.noShadow ? 1 : occl(e.P, N);
    }
    const aoAt = (u, v) => { const fx = u * CU, fy = v * CV, i0 = min(CU - 1, floor(fx)), j0 = min(CV - 1, floor(fy)), a = fx - i0, b = fy - j0, W = CU + 1; return (aoG[j0 * W + i0] * (1 - a) + aoG[j0 * W + i0 + 1] * a) * (1 - b) + (aoG[(j0 + 1) * W + i0] * (1 - a) + aoG[(j0 + 1) * W + i0 + 1] * a) * b; };
    // rasterise every game triangle into the chart
    const W = lo.W, sx = i => c.x + (i % W) / lo.nu * c.w, sy = i => c.y + floor(i / W) / lo.nv * c.h;
    const LP = lo.pos, LN = lo.nrm;
    for (let t = 0; t < lo.idx.length; t += 3) {
      const a = lo.idx[t], b = lo.idx[t + 1], d = lo.idx[t + 2];
      const x0 = sx(a), y0 = sy(a), x1 = sx(b), y1 = sy(b), x2 = sx(d), y2 = sy(d), area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(area) < 1e-9) continue;
      const s1 = (x1 - x0) / AW, s2 = (x2 - x0) / AW, t1 = -(y1 - y0) / AH, t2 = -(y2 - y0) / AH, det = s1 * t2 - s2 * t1, Ps = [0, 0, 0], Pt = [0, 0, 0];
      for (let k = 0; k < 3; k++) { const e1 = LP[b * 3 + k] - LP[a * 3 + k], e2 = LP[d * 3 + k] - LP[a * 3 + k]; Ps[k] = (e1 * t2 - e2 * t1) / det; Pt[k] = (e2 * s1 - e1 * s2) / det; }
      const sg = det > 0 ? 1 : -1;
      const bx0 = max(c.x - 4, floor(min(x0, x1, x2)) - 1), bx1 = min(c.x + c.w + 3, ceil(max(x0, x1, x2)) + 1), by0 = max(c.y - 4, floor(min(y0, y1, y2)) - 1), by1 = min(c.y + c.h + 3, ceil(max(y0, y1, y2)) + 1);
      for (let py = by0; py <= by1; py++) for (let px = bx0; px <= bx1; px++) {
        const X = px + 0.5, Y = py + 0.5; const w0 = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / area, w1 = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / area, w2 = 1 - w0 - w1;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const Q = py * AW + px; if (Q < 0 || Q >= NP || cov[Q]) continue;
        let Nx = LN[a * 3] * w0 + LN[b * 3] * w1 + LN[d * 3] * w2, Ny = LN[a * 3 + 1] * w0 + LN[b * 3 + 1] * w1 + LN[d * 3 + 1] * w2, Nz = LN[a * 3 + 2] * w0 + LN[b * 3 + 2] * w1 + LN[d * 3 + 2] * w2;
        const nl = Math.hypot(Nx, Ny, Nz) || 1; Nx /= nl; Ny /= nl; Nz /= nl;
        let Tx = sg * (Pt[1] * Nz - Pt[2] * Ny), Ty = sg * (Pt[2] * Nx - Pt[0] * Nz), Tz = sg * (Pt[0] * Ny - Pt[1] * Nx), Bx = sg * (Ny * Ps[2] - Nz * Ps[1]), By = sg * (Nz * Ps[0] - Nx * Ps[2]), Bz = sg * (Nx * Ps[1] - Ny * Ps[0]);
        const sc = 1 / sqrt(max(Tx * Tx + Ty * Ty + Tz * Tz, Bx * Bx + By * By + Bz * Bz) || 1e-12); Tx *= sc; Ty *= sc; Tz *= sc; Bx *= sc; By *= sc; Bz *= sc;
        const u = clamp((X - c.x) / c.w), v = clamp((Y - c.y) / c.h), S = smp(u, v);
        let [hx, hy, hz] = S.n; if (p.flat || hx * Nx + hy * Ny + hz * Nz < 0.05) { hx = Nx; hy = Ny; hz = Nz; }
        const D = Tx * (By * Nz - Bz * Ny) - Bx * (Ty * Nz - Tz * Ny) + Nx * (Ty * Bz - Tz * By); if (abs(D) < 1e-12) continue;
        let mx = (hx * (By * Nz - Bz * Ny) - Bx * (hy * Nz - hz * Ny) + Nx * (hy * Bz - hz * By)) / D, my = (Tx * (hy * Nz - hz * Ny) - hx * (Ty * Nz - Tz * Ny) + Nx * (Ty * hz - Tz * hy)) / D, mz = (Tx * (By * hz - Bz * hy) - Bx * (Ty * hz - Tz * hy) + hx * (Ty * Bz - Tz * By)) / D;
        const ml = Math.hypot(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml;
        if (mz < 0.25) { const k = sqrt(1 - 0.0625) / (Math.hypot(mx, my) || 1); mx *= k; my *= k; }
        nx[Q] = round(127.5 + 127.5 * mx); ny[Q] = round(127.5 + 127.5 * my); cov[Q] = 255; texels++;
        // the painting and the masks, from the exact surface point
        const e = p.eval(u, v), cx = ctxAt(p, u, v, e.P, [Nx, Ny, Nz]); cx.h = S.h; cx.cav = S.cav; cx.Nh = [hx, hy, hz];
        const col = p.paint ? p.paint(cx) : [0.6, 0.6, 0.6];
        for (let k = 0; k < 3; k++) alb[Q * 3 + k] = round(255 * clamp(col[k]));
        const micro = clamp(1 + (p.cavK ?? def.cavK ?? 0.18) * clamp(S.cav, -3, 2), 0.3, 1.1);
        ao[Q] = round(255 * clamp(aoAt(u, v) * micro));
        const vn2 = p.veins === false ? 0 : p.veins ? p.veins(cx) : def.veins ? def.veins(cx) : curseVeins(e.P, def.veinK || 9 / max(0.3, size.y));
        vein[Q] = round(255 * clamp(vn2));
        glow[Q] = round(255 * clamp(p.glow ? p.glow(cx) : 0));
      }
    }
    (groups[p.mat || 'skin'] = groups[p.mat || 'skin'] || []).push(pi);
  }
  log(key, 'baked', texels, 'texels');
  // ---------------------------------------------------------------- a morph (the same game model in a second shape)
  let M2 = null;
  if (DEFS[key].morph) {
    const alt = DEFS[key].morph(); alt.key = key + '_morph'; alt.atlas = [256, 256]; alt.pad = 1; alt.hiTris = 1; // only its game model is used
    M2 = buildCreature(alt);
    M.parts.forEach((q, i) => { if (M2.parts[i].lo.pos.length !== q.lo.pos.length) throw new Error(`${key}: morph part ${q.part.name} has another grid`); });
  }
  const mor = [];
  // ---------------- pack the game mesh, grouped by material
  const pos = [], nrm = [], uv = [], ji = [], jw = [], idx = [], grp = [];
  for (const [mat, list] of Object.entries(groups)) {
    const start = idx.length;
    for (const pi of list) {
      const q = M.parts[pi], lo = q.lo, c = q.part.chart, base = pos.length / 3, W = lo.W;
      for (let i = 0; i < lo.W * lo.H; i++) {
        pos.push(lo.pos[i * 3], lo.pos[i * 3 + 1], lo.pos[i * 3 + 2]); nrm.push(lo.nrm[i * 3], lo.nrm[i * 3 + 1], lo.nrm[i * 3 + 2]);
        if (M2) { const l2 = M2.parts[pi].lo.pos; for (let k = 0; k < 3; k++) mor.push(l2[i * 3 + k] - lo.pos[i * 3 + k]); }
        const u = (i % W) / lo.nu, v = floor(i / W) / lo.nv; uv.push((c.x + u * c.w) / AW, 1 - (c.y + v * c.h) / AH);
        for (let k = 0; k < 4; k++) { ji.push(lo.skin.ji[i * 4 + k]); jw.push(lo.skin.jw[i * 4 + k]); }
      }
      for (const k of lo.idx) idx.push(k + base);
    }
    grp.push({ mat, start, count: idx.length - start });
  }
  const nV = pos.length / 3, box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < nV; i++) for (let k = 0; k < 3; k++) { box[k] = min(box[k], pos[i * 3 + k]); box[k + 3] = max(box[k + 3], pos[i * 3 + k]); }
  const P16 = new Uint16Array(nV * 3), N8 = new Int8Array(nV * 3), UV16 = new Uint16Array(nV * 2), JI = new Uint8Array(nV * 4), JW = new Uint8Array(nV * 4), I = nV < 65536 ? new Uint16Array(idx) : new Uint32Array(idx);
  for (let i = 0; i < nV; i++) {
    for (let k = 0; k < 3; k++) { P16[i * 3 + k] = round(65535 * (pos[i * 3 + k] - box[k]) / (box[k + 3] - box[k] || 1)); N8[i * 3 + k] = round(127 * nrm[i * 3 + k]); }
    UV16[i * 2] = round(65535 * clamp(uv[i * 2])); UV16[i * 2 + 1] = round(65535 * clamp(uv[i * 2 + 1]));
    let s = 0; const w = [0, 0, 0, 0]; for (let k = 0; k < 4; k++) { w[k] = round(255 * jw[i * 4 + k]); s += w[k]; } w[0] += 255 - s;
    for (let k = 0; k < 4; k++) { JI[i * 4 + k] = ji[i * 4 + k]; JW[i * 4 + k] = w[k]; }
  }
  const dir = `${OUT}/${key}`; fs.mkdirSync(dir, { recursive: true });
  const Wf = (n, a) => fs.writeFileSync(`${dir}/${n}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  Wf('alb.raw', alb); Wf('nx.raw', nx); Wf('ny.raw', ny); Wf('ao.raw', ao); Wf('vein.raw', vein); Wf('glow.raw', glow); Wf('cov.raw', cov);
  Wf('pos.u16', P16); Wf('nrm.i8', N8); Wf('uv.u16', UV16); Wf('ji.u8', JI); Wf('jw.u8', JW); Wf('idx.bin', I);
  if (M2) { // the morph as signed bytes, one scale for all
    let mx = 1e-6; for (const d of mor) mx = max(mx, abs(d));
    const D8 = new Int8Array(mor.length); for (let i = 0; i < mor.length; i++) D8[i] = round(127 * mor[i] / mx);
    Wf('morph.i8', D8); var morphMeta = { scale: mx / 127, max: mx };
  }
  let glowAny = false; for (let i = 0; i < NP; i += 3) if (glow[i]) { glowAny = true; break; }
  const meta = {
    key, region: DEFS[key].region, name: def.name, atlas: [AW, AH], verts: nV, tris: idx.length / 3, hiTris: M.hiTris, box, index: nV < 65536 ? 16 : 32,
    bones: M.bones.map(b => ({ name: b.name, parent: b.parent, head: b.head.map(x => +x.toFixed(5)) })), groups: grp, glow: glowAny,
    height: box[4], morph: M2 ? morphMeta : undefined, parts: M.parts.map(q => ({ name: q.part.name, lo: q.lo.tris, hi: q.hi.tris, chart: q.part.chart })),
  };
  fs.writeFileSync(`${dir}/meta.json`, JSON.stringify(meta));
  if (WANT_HI) { // the source model for the clay pictures
    const hp = [], parts = []; let n = 0;
    for (const q of M.parts) { parts.push({ W: q.hi.W, H: q.hi.H, off: n }); n += q.hi.W * q.hi.H; }
    const HP = new Float32Array(n * 3), HN = new Float32Array(n * 3); let o = 0;
    for (const q of M.parts) { HP.set(q.hi.pos, o * 3); HN.set(q.hi.nrm, o * 3); o += q.hi.W * q.hi.H; }
    Wf('hi_pos.f32', HP); Wf('hi_nrm.f32', HN); fs.writeFileSync(`${dir}/hi.json`, JSON.stringify(parts)); void hp;
  }
  log(key, `done: ${nV} verts, ${meta.tris} tris, height ${box[4].toFixed(2)} m`);
}

function boxBlur(a, W, H, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let j = 0; j < H; j++) { let s = 0, n = 0; for (let i = -r; i <= r; i++) { s += a[j * W + ((i + W) % W)]; n++; } for (let i = 0; i < W; i++) { t[j * W + i] = s / n; s += a[j * W + ((i + r + 1) % W)] - a[j * W + ((i - r + W) % W)]; } }
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { let s = 0, n = 0; for (let k = max(0, j - r); k <= min(H - 1, j + r); k++) { s += t[k * W + i]; n++; } o[j * W + i] = s / n; }
  return o;
}
