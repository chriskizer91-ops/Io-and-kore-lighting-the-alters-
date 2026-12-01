// (The edges' bake kit, run for the Heartisle's keep: game/src/heartisle/bake/; pieces in pieces/, the lib from game/src/edges/bake/.)
// Bakes one piece of the wall kit: node src/edges/bake/bake.mjs <piece> [--quick]   (run by bake.py, which packs it)
//   1. the very detailed source model: every part of pieces/<piece>.mjs on a fine grid (about 1.5 cm between points),
//      pushed in and out by the piece's displace() (layers, cracks, ledges, chips, grain)
//   2. the light in-game models, near and far: a mid-detail copy of each part collapsed edge by edge (quadric error),
//      keeping every vertex's (u, v) address, so near and far share one texture layout
//   3. the maps, texel by texel: the source's surface direction as a tangent-space normal map (in the frame the game
//      builds from the near model), ambient occlusion (rays through the source model as voxels, and the ground),
//      and the colour, painted by the piece's paint() from Chris's photos (projected from three sides)
// Writes raw planes, meshes and meta.json to src/edges/bake/.cache/<piece>/.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as L from '../../edges/bake/lib.mjs';
import { simplify } from '../../edges/bake/simplify.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NAME = process.argv[2]; if (!NAME) { console.error('usage: node bake.mjs <piece> [--quick]'); process.exit(1); }
const QUICK = process.argv.includes('--quick');
const OUT = path.join(HERE, '.cache', NAME); fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const { floor, min, max, abs, sqrt, round } = Math;

const piece = (await import(path.join(HERE, 'pieces', NAME + '.mjs'))).default;
const parts = piece.parts, AW = piece.atlas || 1024, AH = AW, SP = (piece.spacing || 0.015) * (QUICK ? 2.5 : 1);
const tex = {}; for (const [k, f] of Object.entries(piece.photos || {})) tex[k] = L.loadTex(path.join(HERE, '.cache', 'tex'), f);
const timing = {};

// ------------------------------------------------------------------ 1. source model
const m12 = x => max(12, round(x / 12) * 12);
const hi = [], mid = [];
parts.forEach((part, i) => {
  const nu = m12(part.uLen / SP), nv = m12(part.vLen / SP);
  hi[i] = L.buildGrid(part, nu, nv, piece.displace, 'hi');
  mid[i] = L.buildGrid(part, nu / 4, nv / 4, piece.displace, 'mid');
  log('source', part.name, nu + ' x ' + nv, (nu * nv * 2).toLocaleString(), 'triangles');
});
const hiTris = hi.reduce((s, g) => s + g.nu * g.nv * 2, 0); log('source model', hiTris.toLocaleString(), 'triangles'); timing.source = (Date.now() - T0) / 1000;

// crevices and edges: how far each point sits below (or above) the surface round it, near and broad
for (const g of hi) {
  const s1 = L.blurGrid(g.h, g.W, g.H, max(1, round(0.035 / SP))), s2 = L.blurGrid(g.h, g.W, g.H, max(2, round(0.22 / SP)), 2);
  g.cav = new Float32Array(g.W * g.H); g.crev = new Float32Array(g.W * g.H); g.conv = new Float32Array(g.W * g.H);
  for (let q = 0; q < g.W * g.H; q++) { g.cav[q] = L.clamp((s1[q] - g.h[q]) / 0.025); g.conv[q] = L.clamp((g.h[q] - s1[q]) / 0.02); g.crev[q] = L.clamp((s2[q] - g.h[q]) / 0.12); }
}

// ------------------------------------------------------------------ occlusion
{
  const t0 = Date.now(), vox = piece.voxel || 0.08, bmin = [1e9, 1e9, 1e9], bmax = [-1e9, -1e9, -1e9];
  for (const g of hi) for (let q = 0; q < g.W * g.H; q++) for (let k = 0; k < 3; k++) { bmin[k] = min(bmin[k], g.pos[q * 3 + k]); bmax[k] = max(bmax[k], g.pos[q * 3 + k]); }
  const occ = new Occupancy3(bmin.map(v => v - 0.4), bmax.map(v => v + 0.4), vox);
  for (const g of hi) occ.markGrid(g);
  const solid = occ.fill(); log('voxels', occ.n.join(' x '), 'solid', solid.toLocaleString());
  const dirs = L.hemiDirs(piece.aoRays || 40), R = piece.aoReach || 3.5, S = 3, ground = piece.ground ?? 0;
  for (const g of hi) {
    const sn = [0, 1, 2].map(k => L.blurGrid(Float32Array.from({ length: g.W * g.H }, (_, q) => g.nrm[q * 3 + k]), g.W, g.H, max(1, round(0.05 / SP)), 2));
    const nu = g.nu / S, nv = g.nv / S, W = nu + 1, A = new Float32Array(W * (nv + 1));
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) {
      const q = j * S * g.W + i * S; let nx = sn[0][q], ny = sn[1][q], nz = sn[2][q]; const l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
      const py = g.pos[q * 3 + 1]; // the ground shades only what stands above it (below, the rock may be bared on a cliff)
      A[j * W + i] = occ.ao(g.pos[q * 3], py, g.pos[q * 3 + 2], nx / l, ny / l, nz / l, dirs, R, py > ground ? ground : -1e9);
    }
    for (let j = 0; j <= nv; j++) A[j * W + nu] = A[j * W];
    g.aoGrid = { nu, nv, W, ao: A };
  }
  timing.occlusion = (Date.now() - t0) / 1000; log('occlusion');
}
function Occupancy3(a, b, v) { return new L.Occupancy(a, b, v); }

// ------------------------------------------------------------------ 2. in-game models
const area = parts.map((p, i) => p.uLen * p.vLen * (piece.weight ? piece.weight(p, i) : 1)), atot = area.reduce((s, a) => s + a, 0);
const lo = { near: [], far: [] };
// the texture may slide at most uvTol along the surface (doubled until the part fits its share of the budget)
const uvTol = { near: piece.uvTol?.near ?? 0.06, far: piece.uvTol?.far ?? 0.25 };
for (const [lod, budget, maxE] of [['near', piece.budget.near, piece.maxEdge?.near ?? 1.6], ['far', piece.budget.far, piece.maxEdge?.far ?? 8]]) {
  parts.forEach((part, i) => {
    const target = max(part.minTris?.[lod] ?? piece.minTris?.[lod] ?? (lod === 'far' ? 24 : 60), round(budget * area[i] / atot)), g = mid[i], s = L.gridSampler(g, { pos: [g.pos, 3] }), sample = (u, v) => s(u, v).pos;
    let tol = uvTol[lod], m;
    if (lod === 'far' && part.far === false) { lo[lod][i] = { pos: [], uv: [], nrm: [], idx: [], uvTol: 0 }; return; } // (wood) small parts the far model leaves out
    for (let k = 0; k < 8; k++, tol *= 1.6) { m = simplify(g, { pole0: part.pole0, pole1: part.pole1, target, maxEdge: () => maxE, uvTol: tol, sample }); if (m.idx.length / 3 <= target * 1.03) break; }
    lo[lod][i] = m; m.uvTol = tol;
  });
  log(lod, 'texture slides at most', lo[lod].map(m => (m.uvTol * 100).toFixed(0) + ' cm').join(', '));
  log(lod, lo[lod].reduce((s, m) => s + m.idx.length / 3, 0), 'triangles', lo[lod].map(m => m.idx.length / 3).join(' + '));
}

// ------------------------------------------------------------------ 3. maps
const { rects, texelsPerMetre } = L.packCharts(parts, AW, AH, 6); log('atlas', AW, 'texels per metre', texelsPerMetre.toFixed(1));
const N = AW * AH, nx = new Uint8Array(N).fill(128), ny = new Uint8Array(N).fill(128), cov = new Uint8Array(N);
const colF = new Float32Array(N * 3), overF = new Float32Array(N * 3), mossF = new Float32Array(N), aoP = new Uint8Array(N).fill(255), mossP = new Uint8Array(N), inChart = new Uint8Array(N);
let texels = 0, clampZ = 0;
const t3 = Date.now();
parts.forEach((part, pi) => {
  const c = rects[pi], g = hi[pi], A = g.aoGrid;
  // the source's directions, softened to the texel's own size so finer grain does not shimmer (or cost bytes)
  const r = max(1, round(0.45 / texelsPerMetre / SP)), sn = [0, 1, 2].map(k => L.blurGrid(Float32Array.from({ length: g.W * g.H }, (_, q) => g.nrm[q * 3 + k]), g.W, g.H, r, 2));
  const nrmS = new Float32Array(g.W * g.H * 3); for (let q = 0; q < g.W * g.H; q++) for (let k = 0; k < 3; k++) nrmS[q * 3 + k] = sn[k][q];
  const smp = L.gridSampler(g, { pos: [g.pos, 3], nrm: [g.nrm, 3], nrmS: [nrmS, 3], h: [g.h, 1], cav: [g.cav, 1], crev: [g.crev, 1], conv: [g.conv, 1] });
  const sAO = L.gridSampler(A, { ao: [A.ao, 1] });
  const uvOf = (X, Y) => [(X - c.x) / c.w, 1 - (Y - c.y) / c.h]; // v runs up the chart, so the maps read upright
  // colour, occlusion, moss: every texel of the chart and its margin, 2 x 2 samples each
  const sample = { p: [0, 0, 0], n: [0, 0, 0], h: 0, cav: 0, crev: 0, conv: 0, ao: 1, part, index: pi };
  for (let py = c.y - 6; py < c.y + c.h + 6; py++) for (let px = c.x - 6; px < c.x + c.w + 6; px++) {
    if (px < 0 || py < 0 || px >= AW || py >= AH) continue;
    const q = py * AW + px; let r = 0, gg = 0, b = 0, mo = 0, ao = 0, o0 = 0, o1 = 0, o2 = 0;
    for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      const [u, v] = uvOf(px + ox, py + oy), o = smp(u, v);
      for (let k = 0; k < 3; k++) { sample.p[k] = o.pos[k]; sample.n[k] = o.nrm[k]; }
      const nl = Math.hypot(...sample.n) || 1; for (let k = 0; k < 3; k++) sample.n[k] /= nl;
      sample.h = o.h[0]; sample.cav = o.cav[0]; sample.crev = o.crev[0]; sample.conv = o.conv[0]; sample.ao = sAO(u, v).ao[0]; sample.u = u; sample.v = v;
      const P = piece.paint(sample, tex), m = P.moss || 0; r += P.col[0]; gg += P.col[1]; b += P.col[2]; mo += m; ao += sample.ao;
      if (P.over) { o0 += P.over[0] * m; o1 += P.over[1] * m; o2 += P.over[2] * m; }
    }
    colF[q * 3] = r / 4; colF[q * 3 + 1] = gg / 4; colF[q * 3 + 2] = b / 4; mossF[q] = mo / 4; mossP[q] = round(255 * L.clamp(mo / 4)); aoP[q] = round(255 * L.clamp(ao / 4)); inChart[q] = 1;
    if (mo > 0) { overF[q * 3] = o0 / mo; overF[q * 3 + 1] = o1 / mo; overF[q * 3 + 2] = o2 / mo; }
  }
  // normal map: every near triangle drawn into the atlas; per texel, the source's direction in the triangle's frame
  // (T along +s, B along +t, worked out from the triangle's positions and texture slopes, as the game's shader does)
  const M = lo.near[pi];
  for (let t = 0; t < M.idx.length; t += 3) {
    const ia = M.idx[t], ib = M.idx[t + 1], id = M.idx[t + 2];
    const x0 = c.x + M.uv[ia * 2] * c.w, y0 = c.y + (1 - M.uv[ia * 2 + 1]) * c.h, x1 = c.x + M.uv[ib * 2] * c.w, y1 = c.y + (1 - M.uv[ib * 2 + 1]) * c.h, x2 = c.x + M.uv[id * 2] * c.w, y2 = c.y + (1 - M.uv[id * 2 + 1]) * c.h;
    const area2 = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(area2) < 1e-9) continue;
    const s1 = (x1 - x0) / AW, s2 = (x2 - x0) / AW, t1 = -(y1 - y0) / AH, t2 = -(y2 - y0) / AH, det = s1 * t2 - s2 * t1, Ps = [0, 0, 0], Pt = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const e1 = M.pos[ib * 3 + k] - M.pos[ia * 3 + k], e2 = M.pos[id * 3 + k] - M.pos[ia * 3 + k]; Ps[k] = (e1 * t2 - e2 * t1) / det; Pt[k] = (e2 * s1 - e1 * s2) / det; }
    const sg = det > 0 ? 1 : -1;
    const bx0 = max(c.x - 6, floor(min(x0, x1, x2)) - 1), bx1 = min(c.x + c.w + 5, Math.ceil(max(x0, x1, x2)) + 1), by0 = max(c.y - 6, floor(min(y0, y1, y2)) - 1), by1 = min(c.y + c.h + 5, Math.ceil(max(y0, y1, y2)) + 1);
    for (let py = by0; py <= by1; py++) for (let px = bx0; px <= bx1; px++) {
      const X = px + 0.5, Y = py + 0.5, w0 = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / area2, w1 = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / area2, w2 = 1 - w0 - w1;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue; const q = py * AW + px;
      let Nx = M.nrm[ia * 3] * w0 + M.nrm[ib * 3] * w1 + M.nrm[id * 3] * w2, Ny = M.nrm[ia * 3 + 1] * w0 + M.nrm[ib * 3 + 1] * w1 + M.nrm[id * 3 + 1] * w2, Nz = M.nrm[ia * 3 + 2] * w0 + M.nrm[ib * 3 + 2] * w1 + M.nrm[id * 3 + 2] * w2;
      const nl = Math.hypot(Nx, Ny, Nz) || 1; Nx /= nl; Ny /= nl; Nz /= nl;
      let Tx = sg * (Pt[1] * Nz - Pt[2] * Ny), Ty = sg * (Pt[2] * Nx - Pt[0] * Nz), Tz = sg * (Pt[0] * Ny - Pt[1] * Nx), Bx = sg * (Ny * Ps[2] - Nz * Ps[1]), By = sg * (Nz * Ps[0] - Nx * Ps[2]), Bz = sg * (Nx * Ps[1] - Ny * Ps[0]);
      const sc = 1 / sqrt(max(Tx * Tx + Ty * Ty + Tz * Tz, Bx * Bx + By * By + Bz * Bz)); Tx *= sc; Ty *= sc; Tz *= sc; Bx *= sc; By *= sc; Bz *= sc;
      let hx = 0, hy = 0, hz = 0; // the source's direction, averaged over the texel
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const [u, v] = uvOf(px + ox, py + oy), o = smp(u, v); hx += o.nrmS[0]; hy += o.nrmS[1]; hz += o.nrmS[2]; }
      if (aoP[q] < 15) { nx[q] = ny[q] = 128; cov[q] = 255; continue; } // shut inside the rock (where slabs overlap): never seen, kept flat
      const hl = Math.hypot(hx, hy, hz) || 1; hx /= hl; hy /= hl; hz /= hl;
      if (hx * Nx + hy * Ny + hz * Nz < 0.05) { hx = Nx; hy = Ny; hz = Nz; }
      const D = Tx * (By * Nz - Bz * Ny) - Bx * (Ty * Nz - Tz * Ny) + Nx * (Ty * Bz - Tz * By); if (abs(D) < 1e-12) continue;
      let mx = (hx * (By * Nz - Bz * Ny) - Bx * (hy * Nz - hz * Ny) + Nx * (hy * Bz - hz * By)) / D, my = (Tx * (hy * Nz - hz * Ny) - hx * (Ty * Nz - Tz * Ny) + Nx * (Ty * hz - Tz * hy)) / D, mz = (Tx * (By * hz - Bz * hy) - Bx * (Ty * hz - Tz * hy) + hx * (Ty * Bz - Tz * By)) / D;
      const ml = Math.hypot(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml;
      if (mz < 0.25) { const k = sqrt(1 - 0.0625) / (Math.hypot(mx, my) || 1); mx *= k; my *= k; clampZ++; }
      nx[q] = round(127.5 + 127.5 * mx); ny[q] = round(127.5 + 127.5 * my); cov[q] = 255; texels++;
    }
  }
  log('maps', part.name);
});
timing.maps = (Date.now() - t3) / 1000;
for (let q = 0; q < N; q++) if (inChart[q] && aoP[q] < 15) { colF[q * 3] = colF[q * 3 + 1] = colF[q * 3 + 2] = 0.04; mossF[q] = 0; mossP[q] = 0; } // never seen
// colour: set the rock's overall brightness to the valley's (linear luminance of the bare rock), then store as sRGB
let lum = 0, nl = 0; for (let q = 0; q < N; q++) if (inChart[q] && mossF[q] < 0.15) { lum += 0.2126 * colF[q * 3] + 0.7152 * colF[q * 3 + 1] + 0.0722 * colF[q * 3 + 2]; nl++; }
const gain = piece.gain ?? (piece.rockLuminance || 0.1) / (lum / nl); log('colour gain', gain.toFixed(3), 'mean rock luminance before', (lum / nl).toFixed(4)); // (wood) piece.gain: paint() gives its colours outright
const col = new Uint8Array(N * 3); const enc = x => { x = L.clamp(x); return round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); };
// paint() gives the rock's colour (brightness set here) and, laid over it by the moss share, colours set outright
for (let q = 0; q < N * 3; q++) { const m = mossF[floor(q / 3)]; col[q] = enc(colF[q] * gain * (1 - m) + overF[q] * m); }
log('texels', texels, 'steep-clamped', clampZ);

// ------------------------------------------------------------------ meshes, atlas coordinates (t runs up)
function pack(list) {
  const P = [], UV = [], NR = [], I = [];
  list.forEach((M, pi) => { const c = rects[pi], base = P.length / 3;
    for (let i = 0; i < M.pos.length / 3; i++) { P.push(M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]); NR.push(M.nrm[i * 3], M.nrm[i * 3 + 1], M.nrm[i * 3 + 2]); UV.push((c.x + M.uv[i * 2] * c.w) / AW, 1 - (c.y + (1 - M.uv[i * 2 + 1]) * c.h) / AH); }
    for (const k of M.idx) I.push(base + k); });
  // outward winding: the signed volume must come out positive
  let vol = 0; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3; vol += P[a] * (P[b + 1] * P[d + 2] - P[b + 2] * P[d + 1]) - P[a + 1] * (P[b] * P[d + 2] - P[b + 2] * P[d]) + P[a + 2] * (P[b] * P[d + 1] - P[b + 1] * P[d]); }
  if (vol < 0) for (let t = 0; t < I.length; t += 3) { const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; }
  // (kits) a vertex whose direction came out empty or broken (a pole on a very thin blade): the mean of its triangles'
  // directions instead, so no vertex reaches the game without one (an empty one turns the screen black under bloom)
  { const acc = new Float64Array(NR.length);
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[d] - P[a], P[d + 1] - P[a + 1], P[d + 2] - P[a + 2]];
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; for (const v of [a, b, d]) for (let k = 0; k < 3; k++) acc[v + k] += n[k]; }
    let fixed = 0;
    for (let v = 0; v < NR.length; v += 3) { const l = Math.hypot(NR[v], NR[v + 1], NR[v + 2]); if (l > 0.5 && isFinite(l)) continue;
      const m = Math.hypot(acc[v], acc[v + 1], acc[v + 2]) || 1; NR[v] = acc[v] / m; NR[v + 1] = acc[v + 1] / m; NR[v + 2] = acc[v + 2] / m; if (!(Math.hypot(NR[v], NR[v + 1], NR[v + 2]) > 0.5)) { NR[v] = 0; NR[v + 1] = 1; NR[v + 2] = 0; } fixed++; }
    if (fixed) log('directions repaired', fixed); }
  return { pos: new Float32Array(P), uv: new Float32Array(UV), nrm: new Float32Array(NR), idx: new Uint32Array(I), flipped: vol < 0 };
}
const near = pack(lo.near), far = pack(lo.far);
const W = (n, a) => fs.writeFileSync(path.join(OUT, n), Buffer.from(a.buffer, a.byteOffset, a.byteLength));
W('nx.raw', nx); W('ny.raw', ny); W('cov.raw', cov); W('col.raw', col); W('ao.raw', aoP); W('moss.raw', mossP); W('chart.raw', inChart);
for (const [k, m] of [['near', near], ['far', far]]) { W(k + '_pos.f32', m.pos); W(k + '_uv.f32', m.uv); W(k + '_nrm.f32', m.nrm); W(k + '_idx.u32', m.idx); }
// the source model itself, for the clay proof pictures (positions, and directions as bytes; the grid gives the triangles)
if (!process.argv.includes('--nohi')) hi.forEach((g, i) => { W(`hi${i}_pos.f32`, g.pos); W(`hi${i}_nrm.i8`, Int8Array.from(g.nrm, x => round(x * 127))); });
const meta = {
  name: NAME, atlas: [AW, AH], maps: piece.maps, detail: piece.detail || null, rects, texelsPerMetre, hiTris, quick: QUICK, gain,
  hiParts: hi.map((g, i) => ({ name: parts[i].name, nu: g.nu, nv: g.nv, tris: g.nu * g.nv * 2 })),
  near: { verts: near.pos.length / 3, tris: near.idx.length / 3, flipped: near.flipped, uvTol: lo.near.map(m => m.uvTol) }, far: { verts: far.pos.length / 3, tris: far.idx.length / 3, flipped: far.flipped, uvTol: lo.far.map(m => m.uvTol) },
  timing: { ...timing, total: (Date.now() - T0) / 1000 },
};
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
log('done', JSON.stringify({ hiTris, near: meta.near.tris, far: meta.far.tris }));
