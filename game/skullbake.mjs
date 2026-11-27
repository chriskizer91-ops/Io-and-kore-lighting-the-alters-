// Bake for the altar skull. Run through skullbake.py (which packs the result into src/skullbake.js).
//   1. builds the detailed source model (about 3.9 million triangles: skull + two horns, with sutures, pores,
//      cracks, growth rings and the carved star sculpted in)
//   2. builds the light in-game model by collapsing edges of a mid-detail copy (quadric error simplification),
//      keeping the same (u, v) addresses so both models share one texture layout
//   3. transfers the source model's surface direction into a tangent-space normal map for the in-game model,
//      and works out ambient occlusion, an "ink" plane (sutures, cracks, deep hollows) and the star's glow mask
// Output: raw planes and a mesh blob in the folder given as argv[2] (default /tmp/skullbake).
import fs from 'fs';
import * as S from './src/skullsrc.js';

const OUT = process.argv[2] || '/tmp/skullbake';
const QUICK = process.argv.includes('--quick'); // half-size planes, for trying things out
const AW = 2048, AH = 1024, K = QUICK ? 2 : 1;
const CH = { skull: { x: 8, y: 8, w: 1264, h: 1008 }, hornR: { x: 1288, y: 8, w: 340, h: 1008 }, hornL: { x: 1644, y: 8, w: 340, h: 1008 } };
const SW = { x: 2016, y: 512 }; // flat patch: straight normal, no shadow, no glow (for anything that is not baked)
const TARGET = { skull: 15000, horn: 2600 };
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a); const T0 = Date.now();
const { sqrt, abs, min, max, floor } = Math;

// ------------------------------------------------------------------ 1. source model
const hi = {}, mid = {};
hi.skull = S.skullGrid(CH.skull.w / K, CH.skull.h / K, true); log('source skull', hi.skull.nu * hi.skull.nv * 2, 'tris');
hi.hornR = S.hornGrid(1, CH.hornR.w / K, CH.hornR.h / K, true); hi.hornL = S.hornGrid(-1, CH.hornL.w / K, CH.hornL.h / K, true); log('source horns', hi.hornR.nu * hi.hornR.nv * 4, 'tris');
mid.skull = S.skullGrid(CH.skull.w / 4, CH.skull.h / 4, false); mid.hornR = S.hornGrid(1, 34, 504, false); mid.hornL = S.hornGrid(-1, 34, 504, false); log('mid models');

// ambient occlusion from the solid itself: how much bone crowds the space just above each point
const SC = S.SC;
const solid = (x, y, z) => min(S.sdSkull(x / SC[0], y / SC[1], z / SC[2]), S.sdHorns(x, y, z) + 0.025);
const solidSkull = (x, y, z) => S.sdSkull(x / SC[0], y / SC[1], z / SC[2]);
function occlusion(g, f, self) {
  const n = g.W * g.H, ao = new Float32Array(n), hs = [0.008, 0.02, 0.045, 0.085, 0.15], ws = [0.3, 0.26, 0.2, 0.14, 0.1];
  // five directions: straight out, and four leaning 50 degrees
  const dirs = [[0, 0, 1, 0.36], [0.766, 0, 0.643, 0.16], [-0.766, 0, 0.643, 0.16], [0, 0.766, 0.643, 0.16], [0, -0.766, 0.643, 0.16]];
  for (let q = 0; q < n; q++) {
    const x = g.pos[q * 3], y = g.pos[q * 3 + 1], z = g.pos[q * 3 + 2], nx = g.nrm[q * 3], ny = g.nrm[q * 3 + 1], nz = g.nrm[q * 3 + 2]; let o = 0;
    // any two directions square to the normal
    let ax = abs(nx) < 0.8 ? 1 : 0, ay = ax ? 0 : 1, tx = ay * nz, ty = -ax * nz, tz = ax * ny - ay * nx; const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    const d0 = self ? f(x, y, z) : 0; // the sculpted surface sits a hair off the solid: measure relative to it
    for (const D of dirs) {
      const dx = tx * D[0] + bx * D[1] + nx * D[2], dy = ty * D[0] + by * D[1] + ny * D[2], dz = tz * D[0] + bz * D[1] + nz * D[2];
      for (let k = 0; k < 5; k++) { const h = hs[k], d = f(x + dx * h, y + dy * h, z + dz * h) - d0; o += D[3] * ws[k] * max(0, min(1, (h * D[2] - d) / (h * D[2]))); }
    }
    ao[q] = max(0, 1 - 1.6 * o);
  }
  return ao;
}
hi.skull.ao = occlusion(hi.skull, solid, true); log('skull occlusion');
for (const k of ['hornR', 'hornL']) hi[k].ao = occlusion(hi[k], solidSkull, false);
// horns: ink in the troughs between growth rings comes from how the surface tilts against the horn's axis
for (const k of ['hornR', 'hornL']) {
  const g = hi[k], n = g.W * g.H; g.ink = new Float32Array(n).fill(1); g.glow = new Float32Array(n);
  const m = k === 'hornR' ? mid.hornR : mid.hornL; // smooth copy to compare against
  for (let j = 0; j < g.H; j++) for (let i = 0; i < g.W; i++) {
    const q = j * g.W + i, jj = min(m.nv, Math.round(j / g.nv * m.nv)), ii = Math.round((i % g.nu) / g.nu * m.nu) % m.nu, r = (jj * m.W + ii) * 3;
    const dx = g.pos[q * 3] - m.pos[r], dy = g.pos[q * 3 + 1] - m.pos[r + 1], dz = g.pos[q * 3 + 2] - m.pos[r + 2];
    const h = dx * m.nrm[r] + dy * m.nrm[r + 1] + dz * m.nrm[r + 2]; g.ink[q] = 0.72 + 0.28 * S.sst(-0.0035, 0.0015, h);
  }
}
// skull: creases darken a little, and the eye sockets and nose go fully dark and smooth
{
  const g = hi.skull, m = mid.skull;
  for (let q = 0; q < g.W * g.H; q++) {
    const hl = S.hollow(g.pos[q * 3], g.pos[q * 3 + 1], g.pos[q * 3 + 2]);
    g.ink[q] *= (0.5 + 0.5 * S.sst(0.0, 0.75, g.ao[q])) * (1 - 0.94 * hl);
    g.flat = g.flat || new Float32Array(g.W * g.H); g.flat[q] = hl;
  }
}
log('ink');

// ------------------------------------------------------------------ 2. in-game model (edge-collapse simplification)
// grid -> welded triangle soup with per-corner u, so the texture seam and the poles survive
function simplify(g, o) {
  const { nu, nv, W } = g, NV = nu * (nv + 1), pos = new Float64Array(NV * 3), U = new Float32Array(NV), V = new Float32Array(NV), flag = new Uint8Array(NV); // 1 seam, 2 pole, 4 open edge
  const vid = (i, j) => ((o.pole0 && j === 0) || (o.pole1 && j === nv)) ? j * nu : j * nu + (i % nu);
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) {
    const v = j * nu + i, q = (j * W + i) * 3; pos[v * 3] = g.pos[q]; pos[v * 3 + 1] = g.pos[q + 1]; pos[v * 3 + 2] = g.pos[q + 2]; U[v] = i / nu; V[v] = j / nv;
    const pole = (o.pole0 && j === 0) || (o.pole1 && j === nv); flag[v] = pole ? 2 : (i === 0 ? 1 : 0) | ((!o.pole0 && j === 0) ? 4 : 0);
  }
  const tv = [], tu = []; // triangle vertex ids, corner u
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = vid(i, j), b = vid(i + 1, j), c = vid(i, j + 1), d = vid(i + 1, j + 1), u0 = i / nu, u1 = (i + 1) / nu, um = (i + 0.5) / nu;
    const cu = (v, u) => (flag[v] & 2 ? um : u);
    if (a !== b && b !== d && a !== d) { tv.push(a, b, d); tu.push(cu(a, u0), cu(b, u1), cu(d, u1)); }
    if (a !== d && d !== c && a !== c) { tv.push(a, d, c); tu.push(cu(a, u0), cu(d, u1), cu(c, u0)); }
  }
  let NT = tv.length / 3; const talive = new Uint8Array(NT).fill(1), valive = new Uint8Array(NV), ver = new Uint32Array(NV), adj = Array.from({ length: NV }, () => []);
  for (let t = 0; t < NT; t++) for (let k = 0; k < 3; k++) { adj[tv[t * 3 + k]].push(t); valive[tv[t * 3 + k]] = 1; }
  // quadrics
  const Q = new Float64Array(NV * 10);
  const addPlane = (v, a, b, c, d, w) => { const q = v * 10; Q[q] += a * a * w; Q[q + 1] += a * b * w; Q[q + 2] += a * c * w; Q[q + 3] += a * d * w; Q[q + 4] += b * b * w; Q[q + 5] += b * c * w; Q[q + 6] += b * d * w; Q[q + 7] += c * c * w; Q[q + 8] += c * d * w; Q[q + 9] += d * d * w; };
  const tnorm = (t, out, sub = -1, by = -1) => {
    const P = k => { let v = tv[t * 3 + k]; if (v === sub) v = by; return v * 3; }, a = P(0), b = P(1), c = P(2);
    const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2], e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
    out[0] = e1y * e2z - e1z * e2y; out[1] = e1z * e2x - e1x * e2z; out[2] = e1x * e2y - e1y * e2x; return out;
  };
  const n0 = [0, 0, 0], n1 = [0, 0, 0];
  for (let t = 0; t < NT; t++) {
    tnorm(t, n0); const l = Math.hypot(n0[0], n0[1], n0[2]); if (l < 1e-14) continue; const a = n0[0] / l, b = n0[1] / l, c = n0[2] / l, p = tv[t * 3] * 3, d = -(a * pos[p] + b * pos[p + 1] + c * pos[p + 2]);
    for (let k = 0; k < 3; k++) addPlane(tv[t * 3 + k], a, b, c, d, l * 0.5);
  }
  if (!o.pole0) for (let i = 0; i < nu; i++) { // keep the open rim where it is
    const a = vid(i, 0), b = vid(i + 1, 0); for (const v of [a, b]) { const q = v * 10; for (const [k, w] of [[0, 1], [4, 1], [7, 1]]) Q[q + k] += 1e-3 * w; Q[q + 3] -= 1e-3 * pos[v * 3]; Q[q + 6] -= 1e-3 * pos[v * 3 + 1]; Q[q + 8] -= 1e-3 * pos[v * 3 + 2]; Q[q + 9] += 1e-3 * (pos[v * 3] ** 2 + pos[v * 3 + 1] ** 2 + pos[v * 3 + 2] ** 2); }
  }
  const qerr = (a, b) => { // error of putting a's and b's planes at b's position
    const x = pos[b * 3], y = pos[b * 3 + 1], z = pos[b * 3 + 2], i = a * 10, j = b * 10, q = k => Q[i + k] + Q[j + k];
    return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9);
  };
  const dist = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
  const allowed = (a, b) => { const fa = flag[a], fb = flag[b]; if (fa & 2) return false; if ((fa & 1) && !(fb & 3)) return false; if ((fa & 4) && !(fb & 4)) return false; return true; };
  // heap of [cost, a, b, ver a, ver b]
  const hc = [], ha = [], hb = [], hva = [], hvb = [];
  const push = (c, a, b) => { let i = hc.length; hc.push(c); ha.push(a); hb.push(b); hva.push(ver[a]); hvb.push(ver[b]); while (i > 0) { const p = (i - 1) >> 1; if (hc[p] <= hc[i]) break; swap(i, p); i = p; } };
  const swap = (i, j) => { let t = hc[i]; hc[i] = hc[j]; hc[j] = t; t = ha[i]; ha[i] = ha[j]; ha[j] = t; t = hb[i]; hb[i] = hb[j]; hb[j] = t; t = hva[i]; hva[i] = hva[j]; hva[j] = t; t = hvb[i]; hvb[i] = hvb[j]; hvb[j] = t; };
  const pop = () => { const r = [hc[0], ha[0], hb[0], hva[0], hvb[0]], n = hc.length - 1; swap(0, n); hc.pop(); ha.pop(); hb.pop(); hva.pop(); hvb.pop(); let i = 0; for (;;) { const l = i * 2 + 1, rr = l + 1; let m = i; if (l < n && hc[l] < hc[m]) m = l; if (rr < n && hc[rr] < hc[m]) m = rr; if (m === i) break; swap(i, m); i = m; } return r; };
  const cand = (a, b) => { if (!allowed(a, b)) return; const L = dist(a, b); push(max(0, qerr(a, b)) + 1e-9 * L * L + (o.weight ? o.weight(pos, a, b) : 0), a, b); };
  const nbrs = v => { const s = new Set(); for (const t of adj[v]) for (let k = 0; k < 3; k++) { const w = tv[t * 3 + k]; if (w !== v) s.add(w); } return s; };
  for (let v = 0; v < NV; v++) if (valive[v]) for (const w of nbrs(v)) cand(v, w);
  let live = NT; const target = o.target;
  const newU = (a, b, cu) => (flag[b] & 2) ? cu : (flag[b] & 1) ? ((flag[a] & 1) ? cu : (cu < 0.5 ? 0 : 1)) : U[b];
  while (live > target && hc.length) {
    const [, a, b, va, vb] = pop(); if (!valive[a] || !valive[b] || ver[a] !== va || ver[b] !== vb) continue;
    // topology: the edge's two ends may share exactly the two (or, on an open rim, one) opposite corners
    const na = nbrs(a), nb = nbrs(b); let common = 0; for (const w of na) if (nb.has(w)) common++;
    let shared = 0; for (const t of adj[a]) if (tv[t * 3] === b || tv[t * 3 + 1] === b || tv[t * 3 + 2] === b) shared++;
    if (common !== shared || shared < 1 || shared > 2) continue;
    // geometry: no triangle may flip (in space or in the texture), none may get too long
    let ok = true; const maxE = o.maxEdge ? o.maxEdge(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]) : 1e9;
    for (const t of adj[a]) {
      const k0 = tv[t * 3], k1 = tv[t * 3 + 1], k2 = tv[t * 3 + 2]; if (k0 === b || k1 === b || k2 === b) continue;
      tnorm(t, n0); tnorm(t, n1, a, b); const d = n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2], l0 = Math.hypot(n0[0], n0[1], n0[2]), l1 = Math.hypot(n1[0], n1[1], n1[2]);
      if (l1 < 1e-12 || d < 0.3 * l0 * l1) { ok = false; break; }
      for (const w of [k0, k1, k2]) if (w !== a && dist(w, b) > maxE) { ok = false; break; }
      if (!ok) break;
      // texture-space area keeps its sign
      const uu = [0, 0, 0], vv = [0, 0, 0], u2 = [0, 0, 0], v2 = [0, 0, 0];
      for (let k = 0; k < 3; k++) { const w = tv[t * 3 + k]; uu[k] = tu[t * 3 + k]; vv[k] = V[w]; if (w === a) { u2[k] = newU(a, b, uu[k]); v2[k] = V[b]; } else { u2[k] = uu[k]; v2[k] = vv[k]; } }
      const A0 = (uu[1] - uu[0]) * (vv[2] - vv[0]) - (uu[2] - uu[0]) * (vv[1] - vv[0]), A1 = (u2[1] - u2[0]) * (v2[2] - v2[0]) - (u2[2] - u2[0]) * (v2[1] - v2[0]);
      if (A0 * A1 <= 0 || abs(A1) < 1e-9) { ok = false; break; }
    }
    if (!ok) continue;
    // collapse a into b
    for (const t of adj[a]) {
      if (!talive[t]) continue; const k0 = tv[t * 3], k1 = tv[t * 3 + 1], k2 = tv[t * 3 + 2];
      if (k0 === b || k1 === b || k2 === b) { talive[t] = 0; live--; for (const w of [k0, k1, k2]) if (w !== a) { const L = adj[w], ix = L.indexOf(t); if (ix >= 0) L.splice(ix, 1); } continue; }
      for (let k = 0; k < 3; k++) if (tv[t * 3 + k] === a) { tu[t * 3 + k] = newU(a, b, tu[t * 3 + k]); tv[t * 3 + k] = b; }
      adj[b].push(t);
    }
    adj[a] = []; valive[a] = 0; for (let k = 0; k < 10; k++) Q[b * 10 + k] += Q[a * 10 + k]; ver[b]++;
    for (const w of nbrs(b)) { cand(w, b); cand(b, w); }
  }
  // output: one vertex per (welded vertex, corner u)
  const key = new Map(), oP = [], oUV = [], oN = [], idx = [];
  const nrmAt = v => { const j = floor(v / nu), i = v % nu, q = (j * W + i) * 3; return [g.nrm[q], g.nrm[q + 1], g.nrm[q + 2]]; };
  for (let t = 0; t < NT; t++) if (talive[t]) for (let k = 0; k < 3; k++) {
    const v = tv[t * 3 + k], u = tu[t * 3 + k], kk = v + ':' + u.toFixed(5); let ix = key.get(kk);
    if (ix === undefined) { ix = oP.length / 3; key.set(kk, ix); oP.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); oUV.push(u, V[v]); oN.push(...nrmAt(v)); }
    idx.push(ix);
  }
  return { pos: oP, uv: oUV, nrm: oN, idx };
}
// keep triangles small on the forehead so the star's straight lines stay straight, and never let any get huge
const st = S.STAR;
const lo = {};
lo.skull = simplify(mid.skull, { pole0: true, pole1: true, target: TARGET.skull, maxEdge: (x, y, z) => { const d = Math.hypot(x - st.c[0], y - st.c[1], z - st.c[2]); return d < st.R * 1.45 ? 0.03 : 0.085; } });
log('in-game skull', lo.skull.idx.length / 3, 'tris', lo.skull.pos.length / 3, 'verts');
for (const k of ['hornR', 'hornL']) { lo[k] = simplify(mid[k], { pole0: false, pole1: true, target: TARGET.horn, maxEdge: () => 0.09 }); log('in-game', k, lo[k].idx.length / 3, 'tris', lo[k].pos.length / 3, 'verts'); }

// ------------------------------------------------------------------ colours (from the painting, lifted for the night scene)
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { t = S.clamp(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const BONE_HI = hex('#efe2e4'), BONE = hex('#d4bec8'), BONE_LO = hex('#a68c9e'), TOOTH = hex('#f0e6d6'), MOSS = hex('#9cab84');
const HORN_BASE = hex('#5a4868'), HORN_MID = hex('#8c78a0'), HORN_TIP = hex('#dcd2e2');
function skullColour(x, y, z) {
  const n = S.fbm3(x * 7, y * 7, z * 7, 3), up = S.sst(-0.12, 0.16, y);
  let c = mix(BONE_LO, BONE, 0.35 + 0.65 * up + 0.5 * n); c = mix(c, BONE_HI, S.sst(0.05, 0.2, y) * (0.55 + 0.6 * n));
  // a little moss-green creeping up from where it rests, as on the lit edges in the painting
  c = mix(c, MOSS, 0.4 * S.sst(-0.08, -0.17, y) * (0.5 + 0.8 * S.fbm3(x * 15 + 3, y * 15, z * 15, 2)));
  // teeth
  if (y < -0.16 && z > 0.0 && z < 0.27 && abs(x) > 0.065) c = mix(c, TOOTH, S.sst(-0.16, -0.176, y));
  return c;
}
function hornColour(v, x, y, z) { const n = S.fbm3(x * 9, y * 9, z * 9, 2); let c = mix(HORN_BASE, HORN_MID, S.sst(0.0, 0.5, v) + 0.4 * n); return mix(c, HORN_TIP, S.sst(0.5, 1.0, v) * 0.85 + 0.2 * n * v); }

// ------------------------------------------------------------------ 3. planes
const nx = new Uint8Array(AW * AH).fill(128), ny = new Uint8Array(AW * AH).fill(128), oc = new Uint8Array(AW * AH).fill(255), gl = new Uint8Array(AW * AH), cov = new Uint8Array(AW * AH);
// sample a source grid at (u, v): bilinear, wrapping in u
function sampler(g) {
  const { nu, nv, W } = g, o = new Float64Array(6);
  return (u, v) => {
    u -= floor(u); v = S.clamp(v); const fx = u * nu, fy = v * nv, i0 = min(nu - 1, floor(fx)), j0 = min(nv - 1, floor(fy)), a = fx - i0, b = fy - j0;
    const q00 = j0 * W + i0, q10 = q00 + 1, q01 = q00 + W, q11 = q01 + 1, w00 = (1 - a) * (1 - b), w10 = a * (1 - b), w01 = (1 - a) * b, w11 = a * b;
    for (let k = 0; k < 3; k++) o[k] = g.nrm[q00 * 3 + k] * w00 + g.nrm[q10 * 3 + k] * w10 + g.nrm[q01 * 3 + k] * w01 + g.nrm[q11 * 3 + k] * w11;
    const l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l;
    o[3] = (g.ao[q00] * w00 + g.ao[q10] * w10 + g.ao[q01] * w01 + g.ao[q11] * w11) * (g.ink[q00] * w00 + g.ink[q10] * w10 + g.ink[q01] * w01 + g.ink[q11] * w11);
    o[4] = g.glow[q00] * w00 + g.glow[q10] * w10 + g.glow[q01] * w01 + g.glow[q11] * w11; o[5] = g.flat ? g.flat[q00] : 0; return o;
  };
}
const mesh = { pos: [], uv: [], nrm: [], col: [], idx: [] }; let clampZ = 0, texels = 0;
for (const name of ['skull', 'hornR', 'hornL']) {
  const c = CH[name], g = hi[name], L = lo[name], smp = sampler(g), base = mesh.pos.length / 3, nV = L.pos.length / 3;
  // occlusion / ink and glow: straight from the source grid, with a margin so texture filtering never bleeds
  for (let py = c.y - 7; py < c.y + c.h + 7; py++) for (let px = c.x - 7; px < c.x + c.w + 7; px++) {
    const o = smp((px + 0.5 - c.x) / c.w, (py + 0.5 - c.y) / c.h), q = py * AW + px; oc[q] = Math.round(255 * S.clamp(o[3])); gl[q] = Math.round(255 * S.clamp(o[4]));
  }
  // vertices: atlas coordinates (image y runs down, texture t runs up)
  const sx = new Float64Array(nV), sy = new Float64Array(nV);
  for (let i = 0; i < nV; i++) {
    sx[i] = c.x + L.uv[i * 2] * c.w; sy[i] = c.y + L.uv[i * 2 + 1] * c.h;
    const x = L.pos[i * 3], y = L.pos[i * 3 + 1], z = L.pos[i * 3 + 2];
    mesh.pos.push(x, y, z); mesh.nrm.push(L.nrm[i * 3], L.nrm[i * 3 + 1], L.nrm[i * 3 + 2]); mesh.uv.push(sx[i] / AW, 1 - sy[i] / AH);
    mesh.col.push(...(name === 'skull' ? skullColour(x, y, z) : hornColour(L.uv[i * 2 + 1], x, y, z)));
  }
  // normal map: rasterise every in-game triangle into the atlas; per texel, re-express the source normal in the
  // tangent frame three.js builds at run time (T along +s, B along +t, from the triangle's position and uv slopes)
  for (let t = 0; t < L.idx.length; t += 3) {
    const a = L.idx[t], b = L.idx[t + 1], d = L.idx[t + 2]; mesh.idx.push(base + a, base + b, base + d);
    const x0 = sx[a], y0 = sy[a], x1 = sx[b], y1 = sy[b], x2 = sx[d], y2 = sy[d], area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(area) < 1e-9) continue;
    // dP/ds, dP/dt with s = x / AW, t = 1 - y / AH
    const s1 = (x1 - x0) / AW, s2 = (x2 - x0) / AW, t1 = -(y1 - y0) / AH, t2 = -(y2 - y0) / AH, det = s1 * t2 - s2 * t1, Ps = [0, 0, 0], Pt = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const e1 = L.pos[b * 3 + k] - L.pos[a * 3 + k], e2 = L.pos[d * 3 + k] - L.pos[a * 3 + k]; Ps[k] = (e1 * t2 - e2 * t1) / det; Pt[k] = (e2 * s1 - e1 * s2) / det; }
    const sg = det > 0 ? 1 : -1; // texture winding (counter-clockwise = +)
    const bx0 = max(c.x - 7, floor(min(x0, x1, x2)) - 1), bx1 = min(c.x + c.w + 6, Math.ceil(max(x0, x1, x2)) + 1), by0 = max(c.y - 7, floor(min(y0, y1, y2)) - 1), by1 = min(c.y + c.h + 6, Math.ceil(max(y0, y1, y2)) + 1);
    for (let py = by0; py <= by1; py++) for (let px = bx0; px <= bx1; px++) {
      const X = px + 0.5, Y = py + 0.5; let w0 = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / area, w1 = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / area, w2 = 1 - w0 - w1;
      const q = py * AW + px; if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
      let Nx = L.nrm[a * 3] * w0 + L.nrm[b * 3] * w1 + L.nrm[d * 3] * w2, Ny = L.nrm[a * 3 + 1] * w0 + L.nrm[b * 3 + 1] * w1 + L.nrm[d * 3 + 1] * w2, Nz = L.nrm[a * 3 + 2] * w0 + L.nrm[b * 3 + 2] * w1 + L.nrm[d * 3 + 2] * w2;
      const nl = Math.hypot(Nx, Ny, Nz) || 1; Nx /= nl; Ny /= nl; Nz /= nl;
      // T = sg * cross(Pt, N), B = sg * cross(N, Ps), both scaled by 1 / sqrt(max(T.T, B.B))
      let Tx = sg * (Pt[1] * Nz - Pt[2] * Ny), Ty = sg * (Pt[2] * Nx - Pt[0] * Nz), Tz = sg * (Pt[0] * Ny - Pt[1] * Nx), Bx = sg * (Ny * Ps[2] - Nz * Ps[1]), By = sg * (Nz * Ps[0] - Nx * Ps[2]), Bz = sg * (Nx * Ps[1] - Ny * Ps[0]);
      const sc = 1 / sqrt(max(Tx * Tx + Ty * Ty + Tz * Tz, Bx * Bx + By * By + Bz * Bz)); Tx *= sc; Ty *= sc; Tz *= sc; Bx *= sc; By *= sc; Bz *= sc;
      const o = smp((X - c.x) / c.w, (Y - c.y) / c.h); let hx = o[0], hy = o[1], hz = o[2]; if (o[5] > 0) { const f = Math.min(1, o[5] * 1.5); hx += (Nx - hx) * f; hy += (Ny - hy) * f; hz += (Nz - hz) * f; } if (hx * Nx + hy * Ny + hz * Nz < 0.05) { hx = Nx; hy = Ny; hz = Nz; }
      // solve [T B N] m = h
      const D = Tx * (By * Nz - Bz * Ny) - Bx * (Ty * Nz - Tz * Ny) + Nx * (Ty * Bz - Tz * By); if (abs(D) < 1e-12) continue;
      let mx = (hx * (By * Nz - Bz * Ny) - Bx * (hy * Nz - hz * Ny) + Nx * (hy * Bz - hz * By)) / D, my = (Tx * (hy * Nz - hz * Ny) - hx * (Ty * Nz - Tz * Ny) + Nx * (Ty * hz - Tz * hy)) / D, mz = (Tx * (By * hz - Bz * hy) - Bx * (Ty * hz - Tz * hy) + hx * (Ty * Bz - Tz * By)) / D;
      const ml = Math.hypot(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml;
      if (mz < 0.3) { const k = sqrt(1 - 0.09) / (Math.hypot(mx, my) || 1); mx *= k; my *= k; clampZ++; }
      nx[q] = Math.round(127.5 + 127.5 * mx); ny[q] = Math.round(127.5 + 127.5 * my); cov[q] = 255; texels++;
    }
  }
  log('baked', name);
}
// flat patch
for (let py = SW.y - 24; py < SW.y + 24; py++) for (let px = SW.x - 24; px < SW.x + 24; px++) { const q = py * AW + px; nx[q] = ny[q] = 128; oc[q] = 255; gl[q] = 0; cov[q] = 255; }
log('texels', texels, 'steep-clamped', clampZ);

// ------------------------------------------------------------------ pack the in-game mesh
const nV = mesh.pos.length / 3, bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
for (let i = 0; i < nV; i++) for (let k = 0; k < 3; k++) { bb[k] = min(bb[k], mesh.pos[i * 3 + k]); bb[k + 3] = max(bb[k + 3], mesh.pos[i * 3 + k]); }
const P16 = new Uint16Array(nV * 3), UV16 = new Uint16Array(nV * 2), N8 = new Int8Array(nV * 3), C8 = new Uint8Array(nV * 3), I = nV < 65536 ? new Uint16Array(mesh.idx) : new Uint32Array(mesh.idx);
for (let i = 0; i < nV; i++) {
  for (let k = 0; k < 3; k++) { P16[i * 3 + k] = Math.round(65535 * (mesh.pos[i * 3 + k] - bb[k]) / (bb[k + 3] - bb[k])); N8[i * 3 + k] = Math.round(127 * mesh.nrm[i * 3 + k]); C8[i * 3 + k] = Math.round(S.clamp(mesh.col[i * 3 + k] / 255) * 255); }
  UV16[i * 2] = Math.round(65535 * mesh.uv[i * 2]); UV16[i * 2 + 1] = Math.round(65535 * mesh.uv[i * 2 + 1]);
}
const W = (n, a) => fs.writeFileSync(`${OUT}/${n}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
W('nx.raw', nx); W('ny.raw', ny); W('oc.raw', oc); W('gl.raw', gl); W('cov.raw', cov);
W('pos.u16', P16); W('uv.u16', UV16); W('nrm.i8', N8); W('col.u8', C8); W('idx.bin', I);
// the source model itself, for the clay proof pictures
if (!process.argv.includes('--nohi')) {
  let nv = 0, ni = 0; for (const k in hi) { nv += hi[k].W * hi[k].H; ni += hi[k].nu * hi[k].nv * 6; }
  const hp = new Float32Array(nv * 3), hn = new Float32Array(nv * 3), hx = new Uint32Array(ni); let vo = 0, io = 0;
  for (const k in hi) { const g = hi[k], ix = S.gridIndex(g.nu, g.nv); hp.set(g.pos, vo * 3); hn.set(g.nrm, vo * 3); for (let i = 0; i < ix.length; i++) hx[io + i] = ix[i] + vo; vo += g.W * g.H; io += ix.length; }
  W('hi_pos.f32', hp); W('hi_nrm.f32', hn); W('hi_idx.u32', hx);
}
const hiTris = Object.values(hi).reduce((s, g) => s + g.nu * g.nv * 2, 0);
const meta = { atlas: [AW, AH], verts: nV, tris: mesh.idx.length / 3, bbox: bb, hiTris, hiParts: Object.fromEntries(Object.entries(hi).map(([k, g]) => [k, g.nu * g.nv * 2])), loParts: Object.fromEntries(Object.entries(lo).map(([k, g]) => [k, g.idx.length / 3])), index: nV < 65536 ? 16 : 32, star: S.STAR, sw: [SW.x / AW, 1 - SW.y / AH], quick: QUICK };
fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify(meta));
log('done', JSON.stringify({ verts: nV, tris: meta.tris, hiTris }));
