// Quadric edge-collapse simplification of a parametric grid (taken from the altar skull's bake, game/skullbake.mjs).
// Collapses only along existing vertices (half-edge collapse), so every vertex keeps its grid (u, v) address and
// any number of versions made from the same grid (near, far) share one texture layout.
//   g: { nu, nv, W, pos, nrm }  (W = nu + 1 columns, the last a copy of the first: the grid wraps in u)
//   o: { pole0, pole1, target, maxEdge?(x, y, z), weight?, uvTol? (metres), sample?(u, v) -> [x, y, z] (needed with uvTol) }  ->  { pos, uv, nrm, idx } with uv in the grid's [0, 1]^2
const { sqrt, abs, min, max, floor } = Math;
const UVW = [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]];
export function simplify(g, o) {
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
      // (added for the wall kit) the texture must not slide over the surface: points of the new triangle, looked up
      // again on the grid by their (u, v), lie within uvTol of where the triangle puts them (measured along it)
      if (o.uvTol) {
        const c0 = (tv[t * 3] === a ? b : tv[t * 3]) * 3, c1 = (tv[t * 3 + 1] === a ? b : tv[t * 3 + 1]) * 3, c2 = (tv[t * 3 + 2] === a ? b : tv[t * 3 + 2]) * 3;
        tnorm(t, n1, a, b); const nl = Math.hypot(n1[0], n1[1], n1[2]) || 1, nx = n1[0] / nl, ny = n1[1] / nl, nz = n1[2] / nl;
        for (const [w0, w1, w2] of UVW) {
          const sp = o.sample(u2[0] * w0 + u2[1] * w1 + u2[2] * w2, v2[0] * w0 + v2[1] * w1 + v2[2] * w2);
          const dx = sp[0] - (pos[c0] * w0 + pos[c1] * w1 + pos[c2] * w2), dy = sp[1] - (pos[c0 + 1] * w0 + pos[c1 + 1] * w1 + pos[c2 + 1] * w2), dz = sp[2] - (pos[c0 + 2] * w0 + pos[c1 + 2] * w1 + pos[c2 + 2] * w2);
          const dn = dx * nx + dy * ny + dz * nz, tx = dx - dn * nx, ty = dy - dn * ny, tz = dz - dn * nz;
          if (tx * tx + ty * ty + tz * tz > o.uvTol * o.uvTol) { ok = false; break; }
        }
        if (!ok) break;
      }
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
