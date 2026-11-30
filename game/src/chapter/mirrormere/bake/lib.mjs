// The bake kit's tools (Node only, used by bake.mjs and the piece sources in pieces/).
//   noise        gradient noise, fbm, cellular (Worley) noise, hashes
//   parts        radialPart(): a closed shape round an axis (a slab, a boulder, a stack, a stump), parameterised by
//                (u round, v bottom to top) with even spacing, so one grid address = one point on the surface
//   grids        buildGrid(): the part sampled on an (nu x nv) grid, pushed out along its normal by the source's
//                displace(); gridNormals(); blurGrid() (for crevices and edges)
//   atlas        packCharts(): one rectangle in the texture per part
//   occlusion    Occupancy: the source model as solid voxels, and ambient occlusion by marching rays through them
//   photos       loadTex() / triplanar(): Chris's texture photos projected onto the surface from three sides
import fs from 'fs';
const { sqrt, abs, min, max, floor, sin, cos, PI, pow, round } = Math;
export const TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const hex = h => { const s = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return s.map(c => (c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4))); }; // sRGB hex -> linear

// ------------------------------------------------------------------ hashes and noise
export function hashi(a, b = 0, c = 0, d = 0) {
  let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1440662683) + Math.imul(d | 0, 2246822519)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296;
}
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const P = new Uint8Array(512); { const R = rng(1337), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const GR = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
const gd = (h, x, y, z) => { const g = (h % 12) * 3; return GR[g] * x + GR[g + 1] * y + GR[g + 2] * z; };
/** gradient noise, about -1..1 */
export function noise3(x, y, z) {
  const X = floor(x), Y = floor(y), Z = floor(z), xi = X & 255, yi = Y & 255, zi = Z & 255; x -= X; y -= Y; z -= Z;
  const u = fade(x), v = fade(y), w = fade(z), A = P[xi] + yi, AA = P[A] + zi, AB = P[A + 1] + zi, B = P[xi + 1] + yi, BA = P[B] + zi, BB = P[B + 1] + zi;
  return lerp(lerp(lerp(gd(P[AA], x, y, z), gd(P[BA], x - 1, y, z), u), lerp(gd(P[AB], x, y - 1, z), gd(P[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(gd(P[AA + 1], x, y, z - 1), gd(P[BA + 1], x - 1, y, z - 1), u), lerp(gd(P[AB + 1], x, y - 1, z - 1), gd(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
export function fbm3(x, y, z, o = 4, lac = 2.03, gain = 0.5) { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += noise3(x, y, z) * a; n += a; a *= gain; x = x * lac + 17.1; y = y * lac + 9.3; z = z * lac + 4.7; } return s / n; }
/** cellular noise: one jittered point per unit cell. Fills out: f1, f2 (distances to the nearest two points), id (nearest cell's hash), cx, cy, cz (nearest point) */
export function worley3(x, y, z, out = {}, seed = 0) {
  const X = floor(x), Y = floor(y), Z = floor(z); let f1 = 1e9, f2 = 1e9, id = 0, cx = 0, cy = 0, cz = 0;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = X + i, b = Y + j, c = Z + k, px = a + hashi(a, b, c, seed), py = b + hashi(a, b, c, seed + 1), pz = c + hashi(a, b, c, seed + 2);
    const dx = px - x, dy = py - y, dz = pz - z, d = sqrt(dx * dx + dy * dy + dz * dz);
    if (d < f1) { f2 = f1; f1 = d; id = hashi(a, b, c, seed + 3); cx = px; cy = py; cz = pz; } else if (d < f2) f2 = d;
  }
  out.f1 = f1; out.f2 = f2; out.id = id; out.cx = cx; out.cy = cy; out.cz = cz; return out;
}

// ------------------------------------------------------------------ small 3x3 rotations
export function rotY(a) { const c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
export function rotX(a) { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
export function rotZ(a) { const c = cos(a), s = sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
export function mul3(A, B) { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; }
export const apply3 = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z];
export const applyT3 = (M, x, y, z) => [M[0] * x + M[3] * y + M[6] * z, M[1] * x + M[4] * y + M[7] * z, M[2] * x + M[5] * y + M[8] * z];

// ------------------------------------------------------------------ parts
/**
 * A closed shape round its own upright axis: a rounded box ("superellipsoid") stood on the ground at `at`, tapered,
 * its top broken off at a slant, warped by noise, then leaned and turned. Parameterised by u (round, wrapping) and
 * v (bottom pole 0 to top pole 1), both re-spaced by surface length so the texture is spread evenly; whatever lies
 * below the ground (y < 0) gets a third of the texture it would have.
 *   o = { name, at: [x, y, z], height, half: [half width, half thickness], sink (metres below its foot point),
 *         round (2 = egg, 4 = boxy), taper: [x, z] (share lost at the top), slant (top's slope), warp (metres),
 *         lean: [about x, about z] (radians), yaw, seed,
 *         cuts: [{ N: plane normal, c: a point on it, lo?, hi? }] (in the part's upright frame: flat fracture faces) }
 * The part also knows its own frame: part.local(p) gives a point in the part's upright coordinates (for layers that
 * lean with the slab).
 */
export function radialPart(o) {
  const H = o.height, sink = o.sink ?? 2, b = (H + sink) / 2, cy = b - sink, a = o.half[0], t = o.half[1], p = o.round ?? 3.2;
  const kx = o.taper?.[0] ?? 0.3, kz = o.taper?.[1] ?? 0.2, slant = o.slant ?? 0, warp = o.warp ?? 0.3, seed = o.seed ?? 1;
  const M = mul3(rotY(o.yaw ?? 0), mul3(rotZ(o.lean?.[1] ?? 0), rotX(o.lean?.[0] ?? 0))), cuts = o.cuts || null;
  const at = o.at || [0, 0, 0];
  function localPoint(th, ph) { // (theta round, phi -pi/2 bottom .. pi/2 top) -> the part's upright coordinates
    const cp = cos(ph), dx = cp * cos(th), dy = sin(ph), dz = -cp * sin(th);
    const r = 1 / pow(pow(abs(dx / a), p) + pow(abs(dy / b), p) + pow(abs(dz / t), p), 1 / p);
    let x = dx * r, y = dy * r + cy, z = dz * r; const s = clamp((y + sink) / (H + sink)), s13 = pow(s, 1.3);
    x *= 1 - kx * s13; z *= 1 - kz * s13; y += slant * x * s * s * s;
    if (o.profile) { const k = o.profile(y, s); x *= k; z *= k; } // (stone kit) a width profile by height: a sea stack's notch at the waterline
    if (warp) { const f = 0.22, q = s * 0.7 + 0.3; x += warp * q * noise3(x * f + seed * 7.1, y * f * 0.6, z * f); z += warp * q * noise3(x * f, y * f * 0.6 + seed * 3.3, z * f + 11); y += warp * 0.5 * s * noise3(x * f + 5, y * f, z * f + seed); }
    // fractures: whatever lies past a cut plane is pushed back onto it (straight along the plane's normal, so the
    // surface never folds over itself); an upright split runs only between heights lo and hi, fading at its ends
    if (cuts) for (const C of cuts) { const d = (x - C.c[0]) * C.N[0] + (y - C.c[1]) * C.N[1] + (z - C.c[2]) * C.N[2]; if (d <= 0) continue;
      const k = C.lo === undefined ? 1 : sst(C.lo - 2, C.lo, y) * sst(C.hi + 2, C.hi, y); x -= C.N[0] * d * k; y -= C.N[1] * d * k; z -= C.N[2] * d * k; }
    return [x, y, z];
  }
  const world = (q) => { const r = apply3(M, q[0], q[1], q[2]); return [r[0] + at[0], r[1] + at[1], r[2] + at[2]]; };
  // re-spacing tables (by surface length; below the ground counts a third)
  const NS = 2048, phTab = new Float64Array(NS + 1), thTab = new Float64Array(NS + 1);
  let vLen = 0, uLen = 0;
  { const acc = new Float64Array(NS + 1), rays = 12;
    for (let k = 0; k < rays; k++) { const th = (k + 0.5) / rays * TAU; let prev = world(localPoint(th, -PI / 2));
      for (let i = 1; i <= NS; i++) { const q = world(localPoint(th, -PI / 2 + PI * i / NS)), d = Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]), w = (q[1] + prev[1]) / 2 < (at[1] - 0.3) ? 0.33 : 1; acc[i] += d * w / rays; prev = q; } }
    for (let i = 1; i <= NS; i++) acc[i] += acc[i - 1]; vLen = acc[NS]; invert(acc, phTab, -PI / 2, PI); }
  { const acc = new Float64Array(NS + 1), rows = 10;
    for (let k = 0; k < rows; k++) { const ph = -0.9 + 1.8 * (k + 0.5) / rows; let prev = localPoint(0, ph);
      for (let i = 1; i <= NS; i++) { const q = localPoint(TAU * i / NS, ph); acc[i] += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]) / rows; prev = q; } }
    for (let i = 1; i <= NS; i++) acc[i] += acc[i - 1]; uLen = acc[NS]; invert(acc, thTab, 0, TAU); }
  function invert(acc, tab, x0, span) { // tab[k] = parameter where the running length reaches k / NS of the whole
    const L = acc[NS]; let i = 0;
    for (let k = 0; k <= NS; k++) { const want = L * k / NS; while (i < NS - 1 && acc[i + 1] < want) i++; const f = clamp((want - acc[i]) / ((acc[i + 1] - acc[i]) || 1)); tab[k] = x0 + span * (i + f) / NS; }
  }
  const look = (tab, s) => { const f = clamp(s) * NS, i = min(NS - 1, floor(f)); return tab[i] + (tab[i + 1] - tab[i]) * (f - i); };
  const inv = M; // rotation only: local = M^T (p - at)
  return {
    name: o.name, kind: 'radial', pole0: true, pole1: true, uLen, vLen, o, seed,
    point(u, v) { return world(localPoint(look(thTab, u - floor(u)), look(phTab, v))); },
    local(x, y, z) { return applyT3(inv, x - at[0], y - at[1], z - at[2]); },
    localDir(x, y, z) { return applyT3(inv, x, y, z); },
    up: apply3(M, 0, 1, 0),
  };
}

// ------------------------------------------------------------------ grids
/** grid normals of a wrapped grid with collapsed first and last rows (poles) */
export function gridNormals(pos, W, H, poles = true) {
  const nrm = new Float32Array(W * H * 3), nu = W - 1;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const i0 = i === 0 ? nu - 1 : i - 1, i1 = i === nu ? 1 : i + 1, j0 = max(0, j - 1), j1 = min(H - 1, j + 1);
    const a = (j * W + i1) * 3, b = (j * W + i0) * 3, c = (j1 * W + i) * 3, d = (j0 * W + i) * 3;
    const ux = pos[a] - pos[b], uy = pos[a + 1] - pos[b + 1], uz = pos[a + 2] - pos[b + 2], vx = pos[c] - pos[d], vy = pos[c + 1] - pos[d + 1], vz = pos[c + 2] - pos[d + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const q = (j * W + i) * 3; nrm[q] = nx / l; nrm[q + 1] = ny / l; nrm[q + 2] = nz / l;
  }
  if (poles) for (const j of [0, H - 1]) {
    const jn = j === 0 ? 1 : H - 2; let sx = 0, sy = 0, sz = 0;
    for (let i = 0; i < nu; i++) { const q = (jn * W + i) * 3; sx += nrm[q]; sy += nrm[q + 1]; sz += nrm[q + 2]; }
    const l = sqrt(sx * sx + sy * sy + sz * sz) || 1; for (let i = 0; i < W; i++) { const q = (j * W + i) * 3; nrm[q] = sx / l; nrm[q + 1] = sy / l; nrm[q + 2] = sz / l; }
  }
  return nrm;
}
/**
 * The part on an nu x nv grid (W = nu + 1 columns: the last repeats the first). level 'mid' or 'hi' is handed to
 * displace(p, n, level, part) which says how far to push each point out along its normal (negative = in).
 * Returns { nu, nv, W, H, pos, nrm, h } (h = how far each point was pushed).
 */
export function buildGrid(part, nu, nv, displace, level) {
  const W = nu + 1, H = nv + 1, pos = new Float32Array(W * H * 3), h = new Float32Array(W * H);
  for (let j = 0; j < H; j++) { for (let i = 0; i < nu; i++) { const p = part.point(i / nu, j / nv), q = (j * W + i) * 3; pos[q] = p[0]; pos[q + 1] = p[1]; pos[q + 2] = p[2]; } copyCol(pos, j, W, 3); }
  if (!displace) return { nu, nv, W, H, pos, nrm: gridNormals(pos, W, H), h };
  const n0 = gridNormals(pos, W, H);
  for (let q = 0; q < W * H; q++) { if (q % W === nu) continue; h[q] = displace([pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]], [n0[q * 3], n0[q * 3 + 1], n0[q * 3 + 2]], level, part, (q % W) / nu, floor(q / W) / nv); } // (u, v) last: the grid address (tube parts use it)
  for (const j of [0, H - 1]) { let s = 0; for (let i = 0; i < nu; i++) s += h[j * W + i]; for (let i = 0; i < nu; i++) h[j * W + i] = s / nu; } // poles: one point
  for (let j = 0; j < H; j++) copyCol(h, j, W, 1);
  for (let q = 0; q < W * H; q++) for (let k = 0; k < 3; k++) pos[q * 3 + k] += n0[q * 3 + k] * h[q];
  return { nu, nv, W, H, pos, nrm: gridNormals(pos, W, H), h, n0 };
}
function copyCol(a, j, W, c) { const s = j * W * c, d = (j * W + W - 1) * c; for (let k = 0; k < c; k++) a[d + k] = a[s + k]; }
/** box blur of a grid field (wraps in u), `passes` times (3 = close to a Gaussian); r in grid steps */
export function blurGrid(f, W, H, r, passes = 3) {
  const nu = W - 1; let a = Float32Array.from(f), b = new Float32Array(W * H);
  for (let p = 0; p < passes; p++) {
    for (let j = 0; j < H; j++) { const o = j * W; let s = 0; for (let k = -r; k <= r; k++) s += a[o + ((k % nu) + nu) % nu];
      for (let i = 0; i < nu; i++) { b[o + i] = s / (2 * r + 1); s += a[o + (i + r + 1) % nu] - a[o + ((i - r) % nu + nu) % nu]; } b[o + nu] = b[o]; }
    for (let i = 0; i < W; i++) { let s = 0; for (let k = -r; k <= r; k++) s += b[clamp(k, 0, H - 1) * W + i];
      for (let j = 0; j < H; j++) { a[j * W + i] = s / (2 * r + 1); s += b[min(H - 1, j + r + 1) * W + i] - b[max(0, j - r) * W + i]; } }
  }
  return a;
}
/** bilinear sampler of grid fields at (u, v) (wraps in u). fields: { name: [array, components] } */
export function gridSampler(g, fields) {
  const { nu, nv, W } = g, names = Object.keys(fields), out = {};
  for (const n of names) out[n] = new Float64Array(fields[n][1]);
  return (u, v) => {
    u -= floor(u); v = clamp(v); const fx = u * nu, fy = v * nv, i0 = min(nu - 1, floor(fx)), j0 = min(nv - 1, floor(fy)), a = fx - i0, b = fy - j0;
    const q00 = j0 * W + i0, q10 = q00 + 1, q01 = q00 + W, q11 = q01 + 1, w00 = (1 - a) * (1 - b), w10 = a * (1 - b), w01 = (1 - a) * b, w11 = a * b;
    for (const n of names) { const [arr, c] = fields[n], o = out[n]; for (let k = 0; k < c; k++) o[k] = arr[q00 * c + k] * w00 + arr[q10 * c + k] * w10 + arr[q01 * c + k] * w01 + arr[q11 * c + k] * w11; }
    return out;
  };
}
export function gridIndex(nu, nv) {
  const W = nu + 1, idx = new Uint32Array(nu * nv * 6); let t = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx[t++] = a; idx[t++] = b; idx[t++] = d; idx[t++] = a; idx[t++] = d; idx[t++] = c; }
  return idx;
}

// ------------------------------------------------------------------ atlas
/**
 * one rectangle per part, sized by its surface (uLen x vLen), shelf-packed into AW x AH with `pad` pixels round each:
 * every order of the parts is tried, the one fitting the most texels per metre kept, then each row is stretched to
 * the full width and the rows to the full height, so no texture is left empty (a chart may end up a little wider
 * than tall in texels per metre; that is fine for rock).
 */
export function packCharts(parts, AW, AH, pad = 6) {
  const shelf = (order, k) => { const rows = []; let row = null, x = 0, y = 0;
    for (const i of order) { const w = parts[i].uLen * k, h = parts[i].vLen * k;
      if (!row || x + w + 2 * pad > AW) { if (row) y += row.h + 2 * pad; row = { y, h: 0, items: [] }; rows.push(row); x = 0; }
      if (w + 2 * pad > AW) return null; row.items.push({ i, w, h }); x += w + 2 * pad; row.h = max(row.h, h); }
    return y + row.h + 2 * pad <= AH ? rows : null; };
  const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  const all = parts.length <= 7 ? perms(parts.map((p, i) => i)) : [parts.map((p, i) => i).sort((x, y) => parts[y].vLen - parts[x].vLen)];
  let best = null, bestK = 0;
  for (const order of all) { let lo = 1, hi = 4096; for (let it = 0; it < 30; it++) { const k = (lo + hi) / 2; if (shelf(order, k)) lo = k; else hi = k; } if (lo > bestK) { bestK = lo; best = order; } }
  if (parts.length > 7) return packEven(parts, AW, AH, pad, shelf, best, bestK); // (Mirrormere's copy: many parts keep one density)
  const rows = shelf(best, bestK), rects = [], sy = (AH - rows.length * 2 * pad) / rows.reduce((s, r) => s + r.h, 0);
  let y = pad;
  for (const r of rows) { const hh = floor(r.h * sy), sx = (AW - r.items.length * 2 * pad) / r.items.reduce((s, it) => s + it.w, 0); let x = pad;
    for (const it of r.items) { const w = floor(it.w * sx); rects[it.i] = { x, y, w, h: hh }; x += w + 2 * pad; } y += hh + 2 * pad; }
  return { rects, texelsPerMetre: bestK * sy };
}

// (Mirrormere's copy) many parts: tallest first, every chart at the same texels a metre (no row stretched more than another)
function packEven(parts, AW, AH, pad, shelf, order0, k0) {
  const order = parts.map((p, i) => i).sort((a, b) => parts[b].vLen - parts[a].vLen || parts[b].uLen - parts[a].uLen);
  let lo = 1, hi = 4096; for (let it = 0; it < 34; it++) { const k = (lo + hi) / 2; if (shelf(order, k)) lo = k; else hi = k; }
  const rows = shelf(order, lo), rects = []; let y = pad;
  for (const r of rows) { let x = pad; for (const it of r.items) { rects[it.i] = { x: Math.floor(x), y: Math.floor(y), w: Math.max(4, Math.floor(it.w)), h: Math.max(4, Math.floor(it.h)) }; x += it.w + 2 * pad; } y += r.h + 2 * pad; }
  return { rects, texelsPerMetre: lo };
}

// ------------------------------------------------------------------ occlusion
/** the source model as solid voxels: shells from its grids, then everything the outside cannot reach is inside */
export class Occupancy {
  constructor(bmin, bmax, vox) {
    this.vox = vox; this.o = bmin.slice(); this.n = [0, 1, 2].map(k => Math.ceil((bmax[k] - bmin[k]) / vox) + 1);
    this.v = new Uint8Array(this.n[0] * this.n[1] * this.n[2]);
  }
  idx(x, y, z) { const i = floor((x - this.o[0]) / this.vox), j = floor((y - this.o[1]) / this.vox), k = floor((z - this.o[2]) / this.vox); if (i < 0 || j < 0 || k < 0 || i >= this.n[0] || j >= this.n[1] || k >= this.n[2]) return -1; return (k * this.n[1] + j) * this.n[0] + i; }
  mark(x, y, z) { const q = this.idx(x, y, z); if (q >= 0) this.v[q] = 1; }
  markGrid(g) { // every grid point, and the line to its neighbours where they lie far apart (steps in the surface)
    const { W, H, pos } = g, half = this.vox * 0.5;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 3; this.mark(pos[q], pos[q + 1], pos[q + 2]);
      for (const r of [i + 1 < W ? q + 3 : -1, j + 1 < H ? q + W * 3 : -1]) { if (r < 0) continue; const dx = pos[r] - pos[q], dy = pos[r + 1] - pos[q + 1], dz = pos[r + 2] - pos[q + 2], d = sqrt(dx * dx + dy * dy + dz * dz);
        if (d > half) { const n = Math.ceil(d / half); for (let s = 1; s < n; s++) this.mark(pos[q] + dx * s / n, pos[q + 1] + dy * s / n, pos[q + 2] + dz * s / n); } } }
  }
  fill() { // flood the outside from the box's faces; whatever is left unreached is solid
    const [nx, ny, nz] = this.n, v = this.v, out = new Uint8Array(v.length), Q = new Int32Array(v.length); let h = 0, t = 0;
    const push = q => { if (!v[q] && !out[q]) { out[q] = 1; Q[t++] = q; } };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1) push((k * ny + j) * nx + i);
    while (h < t) { const q = Q[h++], i = q % nx, j = floor(q / nx) % ny, k = floor(q / (nx * ny));
      if (i > 0) push(q - 1); if (i < nx - 1) push(q + 1); if (j > 0) push(q - nx); if (j < ny - 1) push(q + nx); if (k > 0) push(q - nx * ny); if (k < nz - 1) push(q + nx * ny); }
    let solid = 0; for (let q = 0; q < v.length; q++) if (!out[q]) { v[q] = 1; solid++; }
    return solid;
  }
  /** how open the sky is from p along n (1 open, 0 shut): rays through the voxels and against the ground y < ground */
  ao(px, py, pz, nx, ny, nz, dirs, R, ground = -1e9) {
    let ax = abs(nx) < 0.8 ? 1 : 0, ay = ax ? 0 : 1, tx = ay * nz, ty = -ax * nz, tz = ax * ny - ay * nx; const tl = sqrt(tx * tx + ty * ty + tz * tz); tx /= tl; ty /= tl; tz /= tl;
    const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, vox = this.vox, st = vox * 0.6, start = vox * 1.7;
    const [NX, NY, NZ] = this.n, ox = this.o[0], oy = this.o[1], oz = this.o[2], v = this.v; let occ = 0, wsum = 0;
    for (let d = 0; d < dirs.length; d += 3) {
      const dx = tx * dirs[d] + bx * dirs[d + 1] + nx * dirs[d + 2], dy = ty * dirs[d] + by * dirs[d + 1] + ny * dirs[d + 2], dz = tz * dirs[d] + bz * dirs[d + 1] + nz * dirs[d + 2];
      let hit = 0;
      for (let s = start; s < R; s += st) {
        const x = px + dx * s, y = py + dy * s, z = pz + dz * s; if (y < ground) { hit = 1 - s / R; break; }
        const i = floor((x - ox) / vox), j = floor((y - oy) / vox), k = floor((z - oz) / vox);
        if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) { if (dy >= 0) break; continue; }
        if (v[(k * NY + j) * NX + i]) { hit = 1 - s / R; break; }
      }
      occ += hit; wsum += 1;
    }
    return 1 - occ / wsum;
  }
}
/** n directions over the upper half of a sphere, cosine-weighted (more straight out), as flat [x, y, z, ...] with z up */
export function hemiDirs(n) { const o = []; const ga = PI * (3 - sqrt(5)); for (let i = 0; i < n; i++) { const r = sqrt((i + 0.5) / n), a = i * ga; o.push(r * cos(a), r * sin(a), sqrt(max(0, 1 - r * r))); } return o; }

// ------------------------------------------------------------------ photos
/** a photo decoded by bake.py into .cache/tex/<name>.rgb (+ .json): linear float RGB, tiles seamlessly */
export function loadTex(dir, name) {
  const m = JSON.parse(fs.readFileSync(`${dir}/${name}.json`, 'utf8')), b = fs.readFileSync(`${dir}/${name}.rgb`), lin = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const c = i / 255; lin[i] = c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4); }
  const d = new Float32Array(m.w * m.h * 3); let mean = [0, 0, 0];
  for (let i = 0; i < d.length; i++) { d[i] = lin[b[i]]; mean[i % 3] += d[i]; }
  mean = mean.map(s => s / (m.w * m.h));
  return { w: m.w, h: m.h, d, mean, name };
}
/** bilinear, wrapping; (s, t) in tiles */
export function texAt(T, s, t, out = [0, 0, 0]) {
  const x = (s - floor(s)) * T.w - 0.5, y = (t - floor(t)) * T.h - 0.5, x0 = floor(x), y0 = floor(y), fx = x - x0, fy = y - y0;
  const X0 = ((x0 % T.w) + T.w) % T.w, X1 = (X0 + 1) % T.w, Y0 = ((y0 % T.h) + T.h) % T.h, Y1 = (Y0 + 1) % T.h, d = T.d;
  const a = (Y0 * T.w + X0) * 3, b = (Y0 * T.w + X1) * 3, c = (Y1 * T.w + X0) * 3, e = (Y1 * T.w + X1) * 3;
  for (let k = 0; k < 3; k++) out[k] = (d[a + k] * (1 - fx) + d[b + k] * fx) * (1 - fy) + (d[c + k] * (1 - fx) + d[e + k] * fx) * fy;
  return out;
}
const _t = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
/**
 * A photo projected onto the surface from three sides, blended by the surface's direction. `tile` = metres one
 * copy of the photo covers. Side views keep the photo upright (its top is up), so lit ledges in it stay on top.
 * T may be one photo or [side photo, top photo].
 */
export function triplanar(T, p, n, tile, sharp = 4, out = [0, 0, 0]) {
  const Ts = Array.isArray(T) ? T[0] : T, Tt = Array.isArray(T) ? T[1] : T;
  let wx = pow(abs(n[0]), sharp), wy = pow(abs(n[1]), sharp), wz = pow(abs(n[2]), sharp); const s = wx + wy + wz || 1; wx /= s; wy /= s; wz /= s;
  out[0] = out[1] = out[2] = 0; const k = 1 / tile;
  if (wx > 0.01) { texAt(Ts, (n[0] > 0 ? -p[2] : p[2]) * k + 0.37, -p[1] * k, _t[0]); for (let c = 0; c < 3; c++) out[c] += _t[0][c] * wx; }
  if (wz > 0.01) { texAt(Ts, (n[2] > 0 ? p[0] : -p[0]) * k + 0.71, -p[1] * k, _t[1]); for (let c = 0; c < 3; c++) out[c] += _t[1][c] * wz; }
  if (wy > 0.01) { texAt(Tt, p[0] * k, p[2] * k, _t[2]); for (let c = 0; c < 3; c++) out[c] += _t[2][c] * wy; }
  return out;
}
