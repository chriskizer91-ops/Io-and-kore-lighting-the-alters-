// Bakes one of Mirrormere's places: node src/chapter/mirrormere/places/bake/bake.mjs <piece> [--quick] [--nohi]   (run by bake.py)
// A copy of the props session's bake (game/src/props/bake/bake.mjs: the wall kit's bake made for props), so nothing
// in props/ or edges/ changes; one addition here: the piece may name a close-up grain photo (`detail`), as the wall
// kit's pieces do. The props bake's three additions to the wall kit:
//   * moving parts: every part belongs to a group (a ring that turns, a beam that tips, a lid that flips); each group
//     gets its own near and far model, placed round its own pivot, all sharing one texture layout
//   * metal and glow: paint() may say how metallic a point is and how much it glows; they go into the mask map
//     beside the occlusion (red = occlusion, green = metal, blue = glow)
//   * the source model's fineness is set by a triangle count (piece.source, at least a million) rather than by hand,
//     and the lengths the crevice and edge finders use scale with the piece (piece.scale: 1 = a rock face)
// Steps (as the wall kit's):
//   1. the very detailed source model: every part on a fine grid, pushed in and out by the piece's displace()
//   2. the light in-game models, near and far: a mid-detail copy collapsed edge by edge (quadric error) keeping every
//      vertex's (u, v) address, so near and far share one texture layout
//   3. the maps, texel by texel: the source's direction as a tangent-space normal map (in the frame the game builds
//      from the near model), occlusion (rays through the source model as voxels, and the ground), and the colour,
//      metal and glow painted by the piece's paint() from Chris's photos
// Writes raw planes, meshes and meta.json to src/chapter/mirrormere/places/.cache/<piece>/.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as L from '../../bake/lib.mjs';
import { simplify } from '../../bake/simplify.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const NAME = process.argv[2]; if (!NAME) { console.error('usage: node bake.mjs <piece> [--quick]'); process.exit(1); }
const QUICK = process.argv.includes('--quick');
const OUT = path.join(ROOT, '.cache', NAME); fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const { floor, min, max, abs, sqrt, round } = Math;

const piece = (await import(path.join(ROOT, 'pieces', NAME + '.mjs'))).default;
const parts = piece.parts, AW = piece.atlas || 1024, AH = AW, SC = piece.scale ?? 0.2;
const tex = {}; for (const [k, f] of Object.entries(piece.photos || {})) tex[k] = L.loadTex(path.join(ROOT, '.cache', 'tex'), f);
const timing = {};
for (const p of parts) { p.group = p.group || 'body'; }
const groupNames = [...new Set(parts.map(p => p.group))];
const G = Object.fromEntries(groupNames.map(g => [g, { pivot: [0, 0, 0], ...(piece.groups?.[g] || {}) }]));

// ------------------------------------------------------------------ 1. source model
// grid spacing: fine enough that the whole source has at least piece.source triangles (a million or more)
const area = parts.reduce((s, p) => s + p.uLen * p.vLen, 0), want = (piece.source || 1.2e6) * (QUICK ? 0.12 : 1);
const SP = min(piece.spacing || 1, sqrt(2 * area / want));
const m12 = x => max(12, round(x / 12) * 12);
const hi = [], mid = [];
parts.forEach((part, i) => {
  const nu = m12(part.uLen / SP), nv = m12(part.vLen / SP);
  hi[i] = L.buildGrid(part, nu, nv, piece.displace, 'hi');
  mid[i] = L.buildGrid(part, max(min(nu, 16), round(nu / 4)), max(min(nv, 8), round(nv / 4)), piece.displace, 'mid'); // (small parts keep enough points round to stay their shape)
});
const hiTris = hi.reduce((s, g) => s + g.nu * g.nv * 2, 0); log('source model', hiTris.toLocaleString(), 'triangles,', parts.length, 'parts, spacing', (SP * 1000).toFixed(2), 'mm'); timing.source = (Date.now() - T0) / 1000;

// crevices and edges: how far each point sits below (or above) the surface round it, near and broad (scaled)
for (const g of hi) {
  const s1 = L.blurGrid(g.h, g.W, g.H, max(1, round(0.035 * SC / SP))), s2 = L.blurGrid(g.h, g.W, g.H, max(2, round(0.22 * SC / SP)), 2);
  g.cav = new Float32Array(g.W * g.H); g.crev = new Float32Array(g.W * g.H); g.conv = new Float32Array(g.W * g.H);
  for (let q = 0; q < g.W * g.H; q++) { g.cav[q] = L.clamp((s1[q] - g.h[q]) / (0.025 * SC)); g.conv[q] = L.clamp((g.h[q] - s1[q]) / (0.02 * SC)); g.crev[q] = L.clamp((s2[q] - g.h[q]) / (0.12 * SC)); }
}

// ------------------------------------------------------------------ occlusion
{
  const t0 = Date.now(), vox = piece.voxel || 0.08 * SC, bmin = [1e9, 1e9, 1e9], bmax = [-1e9, -1e9, -1e9];
  for (const g of hi) for (let q = 0; q < g.W * g.H; q++) for (let k = 0; k < 3; k++) { bmin[k] = min(bmin[k], g.pos[q * 3 + k]); bmax[k] = max(bmax[k], g.pos[q * 3 + k]); }
  // groups marked loose (a weight lifted from place to place) cast no shadow on the rest, and only the fixed body and
  // themselves shade them: their own occupancy, each
  const loose = g => !!G[parts[g].group]?.loose, clear = g => !!G[parts[g].group]?.glass; // glass casts no shadow either: light goes through it
  const makeOcc = keep => { const o = new L.Occupancy(bmin.map(v => v - 0.4 * SC - vox), bmax.map(v => v + 0.4 * SC + vox), vox); hi.forEach((g, i) => { if (keep(i)) o.markGrid(g); }); o.fill(); return o; };
  const occ = makeOcc(i => !loose(i) && !clear(i)), occLoose = {};
  for (const gname of groupNames) if (G[gname].loose) occLoose[gname] = makeOcc(i => (!loose(i) && !clear(i)) || parts[i].group === gname);
  log('voxels', occ.n.join(' x '), Object.keys(occLoose).length ? '(+ ' + Object.keys(occLoose).length + ' loose groups)' : '');
  const dirs = L.hemiDirs(piece.aoRays || 48), R = piece.aoReach || 3.5 * SC * 2, S = 3, ground = piece.ground ?? 0;
  hi.forEach((g, gi) => {
    const OC = occLoose[parts[gi].group] || occ;
    const sn = [0, 1, 2].map(k => L.blurGrid(Float32Array.from({ length: g.W * g.H }, (_, q) => g.nrm[q * 3 + k]), g.W, g.H, max(1, round(0.05 * SC / SP)), 2));
    const nu = g.nu / S, nv = g.nv / S, W = nu + 1, A = new Float32Array(W * (nv + 1));
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) {
      const q = j * S * g.W + i * S; let nx = sn[0][q], ny = sn[1][q], nz = sn[2][q]; const l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
      const py = g.pos[q * 3 + 1];
      A[j * W + i] = OC.ao(g.pos[q * 3], py, g.pos[q * 3 + 2], nx / l, ny / l, nz / l, dirs, R, py > ground ? ground : -1e9);
    }
    for (let j = 0; j <= nv; j++) A[j * W + nu] = A[j * W];
    g.aoGrid = { nu, nv, W, ao: A };
  });
  timing.occlusion = (Date.now() - t0) / 1000; log('occlusion, voxel', (vox * 1000).toFixed(1), 'mm');
}

// ------------------------------------------------------------------ 2. in-game models
const pArea = parts.map((p, i) => p.uLen * p.vLen / ((p.o?.texScale || 1) ** 2) * (piece.weight ? piece.weight(p, i) : 1) * (p.budgetWeight || 1)), atot = pArea.reduce((s, a) => s + a, 0);
const lo = { near: [], far: [] };
const uvTol = { near: piece.uvTol?.near ?? 0.06 * SC, far: piece.uvTol?.far ?? 0.25 * SC };
for (const [lod, budget, maxE] of [['near', piece.budget.near, piece.maxEdge?.near ?? 1.6 * SC], ['far', piece.budget.far, piece.maxEdge?.far ?? 8 * SC]]) {
  parts.forEach((part, i) => {
    const target = max(part.minTris?.[lod] ?? piece.minTris?.[lod] ?? (lod === 'far' ? 24 : 60), round(budget * pArea[i] / atot)), g = mid[i], s = L.gridSampler(g, { pos: [g.pos, 3] }), sample = (u, v) => s(u, v).pos;
    let tol = uvTol[lod], m;
    if (lod === 'far' && part.far === false) { lo[lod][i] = { pos: [], uv: [], nrm: [], idx: [], uvTol: 0 }; return; }
    for (let k = 0; k < 8; k++, tol *= 1.6) { m = simplify(g, { pole0: part.pole0, pole1: part.pole1, target, maxEdge: () => maxE, uvTol: tol, sample }); if (m.idx.length / 3 <= target * 1.03) break; }
    lo[lod][i] = m; m.uvTol = tol;
  });
  log(lod, lo[lod].reduce((s, m) => s + m.idx.length / 3, 0), 'triangles');
}

// ------------------------------------------------------------------ 3. maps
const { rects, texelsPerMetre } = L.packCharts(parts, AW, AH, 4); log('atlas', AW, 'texels per metre', texelsPerMetre.toFixed(1));
const N = AW * AH, nx = new Uint8Array(N).fill(128), ny = new Uint8Array(N).fill(128), cov = new Uint8Array(N);
const colF = new Float32Array(N * 3), aoP = new Uint8Array(N).fill(255), metP = new Uint8Array(N), glowP = new Uint8Array(N), inChart = new Uint8Array(N);
let texels = 0, clampZ = 0;
const t3 = Date.now(), SHUT = piece.shut ?? 15;
parts.forEach((part, pi) => {
  const c = rects[pi], g = hi[pi], A = g.aoGrid;
  const r = max(1, round(0.45 / texelsPerMetre / SP)), sn = [0, 1, 2].map(k => L.blurGrid(Float32Array.from({ length: g.W * g.H }, (_, q) => g.nrm[q * 3 + k]), g.W, g.H, r, 2));
  const nrmS = new Float32Array(g.W * g.H * 3); for (let q = 0; q < g.W * g.H; q++) for (let k = 0; k < 3; k++) nrmS[q * 3 + k] = sn[k][q];
  const smp = L.gridSampler(g, { pos: [g.pos, 3], nrm: [g.nrm, 3], nrmS: [nrmS, 3], h: [g.h, 1], cav: [g.cav, 1], crev: [g.crev, 1], conv: [g.conv, 1] });
  const sAO = L.gridSampler(A, { ao: [A.ao, 1] });
  const uvOf = (X, Y) => [(X - c.x) / c.w, 1 - (Y - c.y) / c.h];
  const sample = { p: [0, 0, 0], n: [0, 0, 0], h: 0, cav: 0, crev: 0, conv: 0, ao: 1, part, index: pi };
  for (let py = c.y - 4; py < c.y + c.h + 4; py++) for (let px = c.x - 4; px < c.x + c.w + 4; px++) {
    if (px < 0 || py < 0 || px >= AW || py >= AH) continue;
    const q = py * AW + px; let r = 0, gg = 0, b = 0, ao = 0, me = 0, gl = 0;
    for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      const [u, v] = uvOf(px + ox, py + oy), o = smp(u, v);
      for (let k = 0; k < 3; k++) { sample.p[k] = o.pos[k]; sample.n[k] = o.nrm[k]; }
      const nl = Math.hypot(...sample.n) || 1; for (let k = 0; k < 3; k++) sample.n[k] /= nl;
      sample.h = o.h[0]; sample.cav = o.cav[0]; sample.crev = o.crev[0]; sample.conv = o.conv[0]; sample.ao = sAO(u, v).ao[0]; sample.u = u; sample.v = v;
      const P = piece.paint(sample, tex); r += P.col[0]; gg += P.col[1]; b += P.col[2]; ao += sample.ao; me += P.metal || 0; gl += P.glow || 0;
    }
    colF[q * 3] = r / 4; colF[q * 3 + 1] = gg / 4; colF[q * 3 + 2] = b / 4; aoP[q] = round(255 * L.clamp(ao / 4)); metP[q] = round(255 * L.clamp(me / 4)); glowP[q] = round(255 * L.clamp(gl / 4)); inChart[q] = 1;
  }
  // normal map: every near triangle drawn into the atlas; per texel, the source's direction in the triangle's frame
  const M = lo.near[pi];
  for (let t = 0; t < M.idx.length; t += 3) {
    const ia = M.idx[t], ib = M.idx[t + 1], id = M.idx[t + 2];
    const x0 = c.x + M.uv[ia * 2] * c.w, y0 = c.y + (1 - M.uv[ia * 2 + 1]) * c.h, x1 = c.x + M.uv[ib * 2] * c.w, y1 = c.y + (1 - M.uv[ib * 2 + 1]) * c.h, x2 = c.x + M.uv[id * 2] * c.w, y2 = c.y + (1 - M.uv[id * 2 + 1]) * c.h;
    const area2 = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(area2) < 1e-9) continue;
    const s1 = (x1 - x0) / AW, s2 = (x2 - x0) / AW, t1 = -(y1 - y0) / AH, t2 = -(y2 - y0) / AH, det = s1 * t2 - s2 * t1, Ps = [0, 0, 0], Pt = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const e1 = M.pos[ib * 3 + k] - M.pos[ia * 3 + k], e2 = M.pos[id * 3 + k] - M.pos[ia * 3 + k]; Ps[k] = (e1 * t2 - e2 * t1) / det; Pt[k] = (e2 * s1 - e1 * s2) / det; }
    const sg = det > 0 ? 1 : -1;
    const bx0 = max(c.x - 4, floor(min(x0, x1, x2)) - 1), bx1 = min(c.x + c.w + 3, Math.ceil(max(x0, x1, x2)) + 1), by0 = max(c.y - 4, floor(min(y0, y1, y2)) - 1), by1 = min(c.y + c.h + 3, Math.ceil(max(y0, y1, y2)) + 1);
    for (let py = by0; py <= by1; py++) for (let px = bx0; px <= bx1; px++) {
      const X = px + 0.5, Y = py + 0.5, w0 = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / area2, w1 = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / area2, w2 = 1 - w0 - w1;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue; const q = py * AW + px;
      let Nx = M.nrm[ia * 3] * w0 + M.nrm[ib * 3] * w1 + M.nrm[id * 3] * w2, Ny = M.nrm[ia * 3 + 1] * w0 + M.nrm[ib * 3 + 1] * w1 + M.nrm[id * 3 + 1] * w2, Nz = M.nrm[ia * 3 + 2] * w0 + M.nrm[ib * 3 + 2] * w1 + M.nrm[id * 3 + 2] * w2;
      const nl = Math.hypot(Nx, Ny, Nz) || 1; Nx /= nl; Ny /= nl; Nz /= nl;
      let Tx = sg * (Pt[1] * Nz - Pt[2] * Ny), Ty = sg * (Pt[2] * Nx - Pt[0] * Nz), Tz = sg * (Pt[0] * Ny - Pt[1] * Nx), Bx = sg * (Ny * Ps[2] - Nz * Ps[1]), By = sg * (Nz * Ps[0] - Nx * Ps[2]), Bz = sg * (Nx * Ps[1] - Ny * Ps[0]);
      const sc = 1 / sqrt(max(Tx * Tx + Ty * Ty + Tz * Tz, Bx * Bx + By * By + Bz * Bz)); Tx *= sc; Ty *= sc; Tz *= sc; Bx *= sc; By *= sc; Bz *= sc;
      let hx = 0, hy = 0, hz = 0;
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const [u, v] = uvOf(px + ox, py + oy), o = smp(u, v); hx += o.nrmS[0]; hy += o.nrmS[1]; hz += o.nrmS[2]; }
      if (aoP[q] < SHUT) { nx[q] = ny[q] = 128; cov[q] = 255; continue; } // shut inside another part: never seen, kept flat
      const hl = Math.hypot(hx, hy, hz) || 1; hx /= hl; hy /= hl; hz /= hl;
      if (hx * Nx + hy * Ny + hz * Nz < 0.05) { hx = Nx; hy = Ny; hz = Nz; }
      const D = Tx * (By * Nz - Bz * Ny) - Bx * (Ty * Nz - Tz * Ny) + Nx * (Ty * Bz - Tz * By); if (abs(D) < 1e-12) continue;
      let mx = (hx * (By * Nz - Bz * Ny) - Bx * (hy * Nz - hz * Ny) + Nx * (hy * Bz - hz * By)) / D, my = (Tx * (hy * Nz - hz * Ny) - hx * (Ty * Nz - Tz * Ny) + Nx * (Ty * hz - Tz * hy)) / D, mz = (Tx * (By * hz - Bz * hy) - Bx * (Ty * hz - Tz * hy) + hx * (Ty * Bz - Tz * By)) / D;
      const ml = Math.hypot(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml;
      if (mz < 0.25) { const k = sqrt(1 - 0.0625) / (Math.hypot(mx, my) || 1); mx *= k; my *= k; clampZ++; }
      nx[q] = round(127.5 + 127.5 * mx); ny[q] = round(127.5 + 127.5 * my); cov[q] = 255; texels++;
    }
  }
});
timing.maps = (Date.now() - t3) / 1000; log('maps');
for (let q = 0; q < N; q++) if (inChart[q] && aoP[q] < SHUT) { colF[q * 3] = colF[q * 3 + 1] = colF[q * 3 + 2] = 0.02; glowP[q] = 0; }
const col = new Uint8Array(N * 3); const enc = x => { x = L.clamp(x); return round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); };
for (let q = 0; q < N * 3; q++) col[q] = enc(colF[q]);
log('texels', texels, 'steep-clamped', clampZ);

// ------------------------------------------------------------------ meshes, one per group and distance, round the group's pivot
function pack(list, ids, pv) {
  const P = [], UV = [], NR = [], I = [];
  for (const pi of ids) { const M = list[pi], c = rects[pi], base = P.length / 3;
    for (let i = 0; i < M.pos.length / 3; i++) { P.push(M.pos[i * 3] - pv[0], M.pos[i * 3 + 1] - pv[1], M.pos[i * 3 + 2] - pv[2]); NR.push(M.nrm[i * 3], M.nrm[i * 3 + 1], M.nrm[i * 3 + 2]); UV.push((c.x + M.uv[i * 2] * c.w) / AW, 1 - (c.y + (1 - M.uv[i * 2 + 1]) * c.h) / AH); }
    for (const k of M.idx) I.push(base + k); }
  // outward winding, part by part (each part is closed): the signed volume must come out positive
  return { pos: new Float32Array(P), uv: new Float32Array(UV), nrm: new Float32Array(NR), idx: new Uint32Array(I) };
}
// each part's winding, from its own closed surface
for (const lod of ['near', 'far']) parts.forEach((p, pi) => { const M = lo[lod][pi]; if (!M.idx.length) return; let vol = 0; const P = M.pos, I = M.idx;
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3; vol += P[a] * (P[b + 1] * P[d + 2] - P[b + 2] * P[d + 1]) - P[a + 1] * (P[b] * P[d + 2] - P[b + 2] * P[d]) + P[a + 2] * (P[b] * P[d + 1] - P[b + 1] * P[d]); }
  if (vol < 0) for (let t = 0; t < I.length; t += 3) { const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; } });
const W = (n, a) => fs.writeFileSync(path.join(OUT, n), Buffer.from(a.buffer, a.byteOffset, a.byteLength));
W('nx.raw', nx); W('ny.raw', ny); W('cov.raw', cov); W('col.raw', col); W('ao.raw', aoP); W('metal.raw', metP); W('glow.raw', glowP); W('chart.raw', inChart);
const gmeta = {};
for (const g of groupNames) {
  const ids = parts.map((p, i) => (p.group === g ? i : -1)).filter(i => i >= 0); gmeta[g] = { ...G[g], parts: ids.map(i => parts[i].name) };
  for (const lod of ['near', 'far']) { const m = pack(lo[lod], ids, G[g].pivot); gmeta[g][lod] = { verts: m.pos.length / 3, tris: m.idx.length / 3 };
    W(`${g}.${lod}_pos.f32`, m.pos); W(`${g}.${lod}_uv.f32`, m.uv); W(`${g}.${lod}_nrm.f32`, m.nrm); W(`${g}.${lod}_idx.u32`, m.idx); }
}
// the source model itself, for the clay proof pictures (positions, and directions as bytes; the grid gives the triangles)
if (!process.argv.includes('--nohi')) hi.forEach((g, i) => { W(`hi${i}_pos.f32`, g.pos); W(`hi${i}_nrm.i8`, Int8Array.from(g.nrm, x => round(x * 127))); });
const sumT = lod => Object.values(gmeta).reduce((s, g) => s + g[lod].tris, 0);
const meta = {
  name: NAME, title: piece.title || NAME, atlas: [AW, AH], detail: piece.detail || null, maps: piece.maps || { col: AW, nx: AW, ny: AW, ao: AW / 2, metal: AW / 4, glow: AW / 4 }, rects, texelsPerMetre, hiTris, quick: QUICK, spacing: SP,
  hiParts: hi.map((g, i) => ({ name: parts[i].name, group: parts[i].group, nu: g.nu, nv: g.nv, tris: g.nu * g.nv * 2 })),
  groups: gmeta, order: groupNames, near: { tris: sumT('near') }, far: { tris: sumT('far') },
  timing: { ...timing, total: (Date.now() - T0) / 1000 },
};
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
log('done', JSON.stringify({ hiTris, near: meta.near.tris, far: meta.far.tris, groups: Object.fromEntries(Object.entries(gmeta).map(([k, v]) => [k, v.near.tris])) }));
