// The bake's core (node only). A stone model is a list of charts: flat polygons or curved strips, each with its own
// little map (s, t in metres) and a field that says, at every point, how deep the stone is carved there and what it
// is made of. From that one description come:
//   - the very detailed model (every few millimetres, the carving displaced into real triangles),
//   - the light game model (a few triangles per face),
//   - the baked planes the game model wears: surface direction (normal map), small shadows, stone tone, metal,
//     moss and glow masks.
// A chart can be used many times (the ten sides of a ten-sided stone are one chart turned ten times), so the
// texture is spent once and looks crisp everywhere.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const { sqrt, abs, min, max, floor, ceil, PI, cos, sin, hypot } = Math;
export const DEG = PI / 180;

// ------------------------------------------------------------------ chart makers
let CID = 0;
// A flat polygon. outer: [[s, t], ...] counter-clockwise; holes: [[[s, t], ...], ...]; frame: where (s, t) goes in the
// model: o + s * U + t * V (U and V unit and square to each other; the face looks along U x V).
// edges: one flag per outer side: 'edge' (an outside corner of the stone: it wears), 'seam' (continues into the
// next chart), 'inner' (an inside corner: dirt and moss collect).
export function poly(o) {
  const c = { kind: 'poly', id: o.id || 'c' + CID++, outer: o.outer, holes: o.holes || [], edges: o.edges || o.outer.map(() => 'edge'), holeEdges: o.holeEdges || 'edge',
    frame: o.frame, field: o.field, inst: o.inst || [IDENT], dens: o.dens || 1, sub: o.sub ?? 1, rough: o.rough ?? 0.85, pal: o.pal || 0, pairOf: o.pairOf || null, seed: o.seed || 1, tag: o.tag || '' };
  let s0 = 1e9, t0 = 1e9, s1 = -1e9, t1 = -1e9; for (const [s, t] of c.outer) { s0 = min(s0, s); t0 = min(t0, t); s1 = max(s1, s); t1 = max(t1, t); }
  c.box = [s0, t0, s1, t1]; c.size = [s1 - s0, t1 - t0];
  const F = c.frame; F.N = cross(F.U, F.V);
  c.P = (s, t) => [F.o[0] + s * F.U[0] + t * F.V[0], F.o[1] + s * F.U[1] + t * F.V[1], F.o[2] + s * F.U[2] + t * F.V[2]];
  c.Nat = () => F.N;
  c.segs = segsOf(c);
  return c;
}
// A curved strip: P(s, t) for s in [0, S], t in [0, Tt]; nu x nv cells in the game model. Its face looks along
// dP/ds x dP/dt (or the other way if flip). edges: { s0, s1, t0, t1 } flags for its four sides.
export function grid(o) {
  const c = { kind: 'grid', id: o.id || 'c' + CID++, S: o.S, T: o.T, nu: o.nu, nv: o.nv, Pf: o.P, flip: !!o.flip, field: o.field, inst: o.inst || [IDENT],
    dens: o.dens || 1, rough: o.rough ?? 0.85, pal: o.pal || 0, pairOf: null, seed: o.seed || 1, tag: o.tag || '', edgesG: Object.assign({ s0: 'edge', s1: 'edge', t0: 'edge', t1: 'edge' }, o.edges || {}) };
  c.box = [0, 0, o.S, o.T]; c.size = [o.S, o.T];
  c.P = (s, t) => c.Pf(s, t);
  c.Nat = (s, t) => { const e = 1e-4, a = c.Pf(s + e, t), b = c.Pf(s - e, t), d = c.Pf(s, t + e), f = c.Pf(s, t - e); const n = norm(cross(sub3(a, b), sub3(d, f))); return c.flip ? [-n[0], -n[1], -n[2]] : n; };
  c.segs = [[0, 0, o.S, 0, c.edgesG.t0], [o.S, 0, o.S, o.T, c.edgesG.s1], [o.S, o.T, 0, o.T, c.edgesG.t1], [0, o.T, 0, 0, c.edgesG.s0]];
  return c;
}
function segsOf(c) {
  const out = [], n = c.outer.length;
  for (let i = 0; i < n; i++) { const a = c.outer[i], b = c.outer[(i + 1) % n]; out.push([a[0], a[1], b[0], b[1], c.edges[i]]); }
  for (const h of c.holes) for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; out.push([a[0], a[1], b[0], b[1], c.holeEdges]); }
  return out;
}
// distance from (s, t) to the nearest side of each kind
export function edgeDist(c, s, t, out) {
  out.edge = 9; out.seam = 9; out.inner = 9;
  for (const [ax, ay, bx, by, k] of c.segs) {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-12, u = Math.max(0, Math.min(1, ((s - ax) * dx + (t - ay) * dy) / L));
    const d = hypot(s - ax - u * dx, t - ay - u * dy); if (d < out[k]) out[k] = d;
  }
  return out;
}

// ------------------------------------------------------------------ small vector helpers
export const IDENT = new THREE.Matrix4();
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// instance transforms
export const rotY = (a, mirrorX = false) => { const m = new THREE.Matrix4().makeRotationY(a); if (mirrorX) m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); return m; };
export const at = (x, y, z, m = IDENT) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(m);
export const scaleM = k => new THREE.Matrix4().makeScale(k, k, k);

// ------------------------------------------------------------------ packing the charts into the atlas
// Shelf packing; the density (texels per metre) is the largest that still fits. A chart paired with another (two
// right triangles that make one rectangle) shares that chart's rectangle, turned half way round.
export function pack(charts, AW, AH, pad = 6) {
  const own = charts.filter(c => !c.pairOf);
  const tryD = D => {
    const rects = own.map(c => ({ c, w: ceil(c.size[0] * D * c.dens) + pad * 2, h: ceil(c.size[1] * D * c.dens) + pad * 2 }));
    rects.sort((a, b) => b.h - a.h || b.w - a.w);
    let x = 0, y = 0, sh = 0;
    for (const r of rects) {
      if (r.w > AW) return null;
      if (x + r.w > AW) { x = 0; y += sh; sh = 0; }
      r.x = x; r.y = y; x += r.w; sh = max(sh, r.h);
      if (y + r.h > AH) return null;
    }
    return rects;
  };
  let lo = 10, hi = 4000, best = null;
  for (let k = 0; k < 40; k++) { const D = (lo + hi) / 2, r = tryD(D); if (r) { lo = D; best = r; } else hi = D; }
  if (!best) throw new Error('charts do not fit');
  for (const r of best) { r.c.rect = { x: r.x, y: r.y, w: r.w, h: r.h, pad }; r.c.D = lo * r.c.dens; r.c.rot = false; }
  for (const c of charts) if (c.pairOf) { const p = c.pairOf; c.rect = p.rect; c.D = p.D; c.rot = true; }
  return lo;
}
// chart (s, t) -> atlas pixel (x right, y down)
export function toPix(c, s, t) {
  const r = c.rect, [s0, t0] = c.box;
  let u = s - s0, v = t - t0; if (c.rot) { u = c.size[0] - u; v = c.size[1] - v; }
  return [r.x + r.pad + u * c.D, r.y + r.h - r.pad - v * c.D];
}
export function fromPix(c, px, py) {
  const r = c.rect, [s0, t0] = c.box;
  let u = (px - r.x - r.pad) / c.D, v = (r.y + r.h - r.pad - py) / c.D; if (c.rot) { u = c.size[0] - u; v = c.size[1] - v; }
  return [u + s0, v + t0];
}

// ------------------------------------------------------------------ canonical triangles of a chart (in s, t)
// poly: the polygon's triangulation, split `sub` times; grid: the nu x nv cells.
export function chartTris(c) {
  if (c.kind === 'grid') {
    const st = [], idx = [];
    for (let j = 0; j <= c.nv; j++) for (let i = 0; i <= c.nu; i++) st.push([i / c.nu * c.S, j / c.nv * c.T]);
    const W = c.nu + 1;
    for (let j = 0; j < c.nv; j++) for (let i = 0; i < c.nu; i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1; if (c.flip) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); }
    return { st, idx };
  }
  const sh = new THREE.Shape(c.outer.map(([s, t]) => new THREE.Vector2(s, t)));
  for (const h of c.holes) sh.holes.push(new THREE.Path(h.map(([s, t]) => new THREE.Vector2(s, t))));
  const g = new THREE.ShapeGeometry(sh, 1), p = g.attributes.position;
  let st = [], idx = Array.from(g.index.array);
  for (let i = 0; i < p.count; i++) st.push([p.getX(i), p.getY(i)]);
  // keep the winding counter-clockwise in (s, t), so faces look along U x V
  for (let k = 0; k < idx.length; k += 3) { const a = st[idx[k]], b = st[idx[k + 1]], d = st[idx[k + 2]]; if ((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]) < 0) { const tmp = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = tmp; } }
  for (let l = 0; l < c.sub; l++) { // split every triangle into four, sharing the new edge points
    const mid = new Map(), out = [];
    const m = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; let i = mid.get(k); if (i === undefined) { i = st.length; st.push([(st[a][0] + st[b][0]) / 2, (st[a][1] + st[b][1]) / 2]); mid.set(k, i); } return i; };
    for (let k = 0; k < idx.length; k += 3) { const a = idx[k], b = idx[k + 1], d = idx[k + 2], ab = m(a, b), bd = m(b, d), da = m(d, a); out.push(a, ab, da, ab, b, bd, da, bd, d, ab, bd, da); }
    idx = out;
  }
  return { st, idx };
}

// ------------------------------------------------------------------ fields on each chart's own raster
// F: the planes (Float32Array, AW x AH): d (depth), tone, metal, moss, glow, ink, plus cov (which texels are used)
const FIELDS = ['d', 'dw', 'tone', 'metal', 'moss', 'glow', 'ink'];
export function rasterFields(c, ctxExtra = {}) {
  const r = c.rect, W = r.w, H = r.h, n = W * H, out = {};
  for (const k of FIELDS) out[k] = new Float32Array(n);
  const f = { d: 0, dw: 0, tone: 0.5, metal: 0, moss: 0, glow: 0, ink: 1 }, ed = {}, ctx = { c, ed, ...ctxExtra };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [s, t] = fromPix(c, r.x + i + 0.5, r.y + j + 0.5), P = c.P(s, t);
    f.d = 0; f.dw = 0; f.tone = 0.5; f.metal = 0; f.moss = 0; f.glow = 0; f.ink = 1;
    edgeDist(c, s, t, ed); ctx.s = s; ctx.t = t; ctx.p = P;
    c.field(f, ctx);
    const q = j * W + i; out.d[q] = f.d + f.dw; out.dw[q] = f.dw; out.tone[q] = f.tone; out.metal[q] = f.metal; out.moss[q] = f.moss; out.glow[q] = f.glow; out.ink[q] = f.ink;
  }
  out.W = W; out.H = H; return out;
}
// box blur of a plane (radius in texels), for the small shadows
function blur(a, W, H, R) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let j = 0; j < H; j++) { let acc = 0, cnt = 0; const row = j * W;
    for (let i = -R; i < W + R; i++) { if (i + R < W) { acc += a[row + i + R]; cnt++; } if (i - R - 1 >= 0) { acc -= a[row + i - R - 1]; cnt--; } if (i >= 0 && i < W) t[row + i] = acc / cnt; } }
  for (let i = 0; i < W; i++) { let acc = 0, cnt = 0;
    for (let j = -R; j < H + R; j++) { if (j + R < H) { acc += t[(j + R) * W + i]; cnt++; } if (j - R - 1 >= 0) { acc -= t[(j - R - 1) * W + i]; cnt--; } if (j >= 0 && j < H) o[j * W + i] = acc / cnt; } }
  return o;
}
export function sampleD(R, c, s, t) { // bilinear depth from a chart's raster
  const [px, py] = toPix(c, s, t), x = px - c.rect.x - 0.5, y = py - c.rect.y - 0.5, i = Math.max(0, Math.min(R.W - 2, floor(x))), j = Math.max(0, Math.min(R.H - 2, floor(y))), a = Math.max(0, Math.min(1, x - i)), b = Math.max(0, Math.min(1, y - j));
  const q = j * R.W + i; return R.d[q] * (1 - a) * (1 - b) + R.d[q + 1] * a * (1 - b) + R.d[q + R.W] * (1 - a) * b + R.d[q + R.W + 1] * a * b;
}

// ------------------------------------------------------------------ the bake: planes for the whole atlas
export function bake(charts, AW, AH, o = {}) {
  const P = { nx: new Uint8Array(AW * AH).fill(128), ny: new Uint8Array(AW * AH).fill(128), ao: new Uint8Array(AW * AH).fill(255), tone: new Uint8Array(AW * AH).fill(128),
    metal: new Uint8Array(AW * AH), moss: new Uint8Array(AW * AH), glow: new Uint8Array(AW * AH), cov: new Uint8Array(AW * AH) };
  const rasters = new Map(); let texels = 0;
  const cavK = o.cavity ?? 160;
  for (const c of charts) {
    if (c.pairOf && !rasters.has(c.pairOf.id)) { /* the pair bakes into the same rectangle: fine, coverage decides */ }
    const R = rasterFields(c, o.ctx || {}); rasters.set(c.id, R);
    const dc = new Float32Array(R.d.length); for (let i = 0; i < dc.length; i++) dc[i] = R.d[i] - R.dw[i];
    const W = R.W, H = R.H, b1 = blur(dc, W, H, Math.max(1, Math.round(0.008 * c.D))), b2 = blur(dc, W, H, Math.max(2, Math.round(0.03 * c.D)));
    // hi-detail surface direction in the chart's own model space, per texel
    const hx = new Float32Array(W * H), hy = new Float32Array(W * H), hz = new Float32Array(W * H), e = 1 / c.D;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const q = j * W + i, il = Math.max(0, i - 1), ir = Math.min(W - 1, i + 1), jd = Math.max(0, j - 1), ju = Math.min(H - 1, j + 1);
      // pixel x runs along +s (or -s when turned), pixel y runs along -t (or +t when turned)
      const sgn = c.rot ? -1 : 1;
      const dS = sgn * (R.d[j * W + ir] - R.d[j * W + il]) / ((ir - il) * e), dT = -sgn * (R.d[ju * W + i] - R.d[jd * W + i]) / ((ju - jd) * e);
      let n;
      if (c.kind === 'poly') { const F = c.frame; n = norm([F.N[0] + dS * F.U[0] + dT * F.V[0], F.N[1] + dS * F.U[1] + dT * F.V[1], F.N[2] + dS * F.U[2] + dT * F.V[2]]); }
      else {
        const [s, t] = fromPix(c, c.rect.x + i + 0.5, c.rect.y + j + 0.5), h = 0.002, N0 = c.Nat(s, t);
        const ph = (ss, tt, dd) => { const p = c.P(ss, tt), nn = c.Nat(ss, tt); return [p[0] - dd * nn[0], p[1] - dd * nn[1], p[2] - dd * nn[2]]; };
        const d0 = R.d[q], ps = sub3(ph(s + h, t, d0 + dS * h), ph(s - h, t, d0 - dS * h)), pt = sub3(ph(s, t + h, d0 + dT * h), ph(s, t - h, d0 - dT * h));
        n = norm(cross(ps, pt)); if (dot(n, N0) < 0) n = [-n[0], -n[1], -n[2]];
      }
      hx[q] = n[0]; hy[q] = n[1]; hz[q] = n[2];
    }
    // per lo triangle: the tangent frame three.js builds at run time, then the texels it covers
    const T = chartTris(c), pos = T.st.map(([s, t]) => c.P(s, t)), nrm = T.st.map(([s, t]) => c.Nat(s, t)), pix = T.st.map(([s, t]) => toPix(c, s, t));
    for (let k = 0; k < T.idx.length; k += 3) {
      const a = T.idx[k], b = T.idx[k + 1], d = T.idx[k + 2];
      const [x0, y0] = pix[a], [x1, y1] = pix[b], [x2, y2] = pix[d], area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(area) < 1e-9) continue;
      const s1 = (x1 - x0) / AW, s2 = (x2 - x0) / AW, t1 = -(y1 - y0) / AH, t2 = -(y2 - y0) / AH, det = s1 * t2 - s2 * t1, Ps = [0, 0, 0], Pt = [0, 0, 0];
      for (let q = 0; q < 3; q++) { const e1 = pos[b][q] - pos[a][q], e2 = pos[d][q] - pos[a][q]; Ps[q] = (e1 * t2 - e2 * t1) / det; Pt[q] = (e2 * s1 - e1 * s2) / det; }
      const sg = det > 0 ? 1 : -1;
      const bx0 = floor(min(x0, x1, x2)) - 1, bx1 = ceil(max(x0, x1, x2)) + 1, by0 = floor(min(y0, y1, y2)) - 1, by1 = ceil(max(y0, y1, y2)) + 1;
      for (let py = by0; py <= by1; py++) for (let px = bx0; px <= bx1; px++) {
        if (px < 0 || py < 0 || px >= AW || py >= AH) continue;
        const X = px + 0.5, Y = py + 0.5, w0 = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / area, w1 = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / area, w2 = 1 - w0 - w1;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const li = px - c.rect.x, lj = py - c.rect.y; if (li < 0 || lj < 0 || li >= W || lj >= H) continue;
        const q = py * AW + px, lq = lj * W + li;
        let Nx = nrm[a][0] * w0 + nrm[b][0] * w1 + nrm[d][0] * w2, Ny = nrm[a][1] * w0 + nrm[b][1] * w1 + nrm[d][1] * w2, Nz = nrm[a][2] * w0 + nrm[b][2] * w1 + nrm[d][2] * w2;
        const nl = hypot(Nx, Ny, Nz) || 1; Nx /= nl; Ny /= nl; Nz /= nl;
        let Tx = sg * (Pt[1] * Nz - Pt[2] * Ny), Ty = sg * (Pt[2] * Nx - Pt[0] * Nz), Tz = sg * (Pt[0] * Ny - Pt[1] * Nx), Bx = sg * (Ny * Ps[2] - Nz * Ps[1]), By = sg * (Nz * Ps[0] - Nx * Ps[2]), Bz = sg * (Nx * Ps[1] - Ny * Ps[0]);
        const sc = 1 / sqrt(max(Tx * Tx + Ty * Ty + Tz * Tz, Bx * Bx + By * By + Bz * Bz)); Tx *= sc; Ty *= sc; Tz *= sc; Bx *= sc; By *= sc; Bz *= sc;
        let h0 = hx[lq], h1 = hy[lq], h2 = hz[lq];
        const D = Tx * (By * Nz - Bz * Ny) - Bx * (Ty * Nz - Tz * Ny) + Nx * (Ty * Bz - Tz * By); if (abs(D) < 1e-12) continue;
        let mx = (h0 * (By * Nz - Bz * Ny) - Bx * (h1 * Nz - h2 * Ny) + Nx * (h1 * Bz - h2 * By)) / D, my = (Tx * (h1 * Nz - h2 * Ny) - h0 * (Ty * Nz - Tz * Ny) + Nx * (Ty * h2 - Tz * h1)) / D, mz = (Tx * (By * h2 - Bz * h1) - Bx * (Ty * h2 - Tz * h1) + h0 * (Ty * Bz - Tz * By)) / D;
        const ml = hypot(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml;
        if (mz < 0.3) { const kk = sqrt(1 - 0.09) / (hypot(mx, my) || 1); mx *= kk; my *= kk; }
        P.nx[q] = Math.round(127.5 + 127.5 * mx); P.ny[q] = Math.round(127.5 + 127.5 * my);
        const cav = Math.max(0, 1 - cavK * Math.max(0, dc[lq] - b1[lq]) - cavK * 0.35 * Math.max(0, dc[lq] - b2[lq]));
        P.ao[q] = Math.round(255 * Math.max(0, Math.min(1, cav * R.ink[lq])));
        P.tone[q] = Math.round(255 * Math.max(0, Math.min(1, R.tone[lq]))); P.metal[q] = Math.round(255 * Math.max(0, Math.min(1, R.metal[lq])));
        P.moss[q] = Math.round(255 * Math.max(0, Math.min(1, R.moss[lq]))); P.glow[q] = Math.round(255 * Math.max(0, Math.min(1, R.glow[lq])));
        if (!P.cov[q]) texels++; P.cov[q] = 255;
      }
    }
  }
  return { planes: P, rasters, texels };
}

// ------------------------------------------------------------------ the light game model
// One vertex per (chart corner, instance). Returns flat arrays; AO per vertex comes after (vertexAO).
export const instOf = (c, layout) => (c.layouts ? (c.layouts[layout] || []) : c.inst);
export function buildLo(charts, AW, AH, layout = null) {
  const pos = [], nrm = [], uv = [], rough = [], pal = [], idx = [], parts = {}, ranges = {}; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const c of charts) {
    const T = chartTris(c), cpos = T.st.map(([s, t]) => c.P(s, t)), cn = T.st.map(([s, t]) => c.Nat(s, t)), cuv = T.st.map(([s, t]) => { const [px, py] = toPix(c, s, t); return [px / AW, 1 - py / AH]; });
    let tri = 0;
    for (const I of instOf(c, layout)) {
      const m = I.isMatrix4 ? I : I.m, ipal = I.isMatrix4 ? c.pal : (I.pal ?? c.pal), mirror = m.determinant() < 0, base = pos.length / 3;
      nm.getNormalMatrix(m);
      for (let i = 0; i < cpos.length; i++) {
        v.set(...cpos[i]).applyMatrix4(m); pos.push(v.x, v.y, v.z);
        v.set(...cn[i]).applyMatrix3(nm).normalize(); nrm.push(v.x, v.y, v.z);
        uv.push(cuv[i][0], cuv[i][1]); rough.push(c.rough); pal.push(ipal);
      }
      for (let k = 0; k < T.idx.length; k += 3) { const a = base + T.idx[k], b = base + T.idx[k + 1], d = base + T.idx[k + 2]; if (mirror) idx.push(a, d, b); else idx.push(a, b, d); tri++; }
    }
    const tg = c.tag || c.id; parts[tg] = (parts[tg] || 0) + tri;
    if (!ranges[tg]) ranges[tg] = [idx.length / 3 - tri, 0]; ranges[tg][1] = idx.length / 3 - ranges[tg][0]; // charts of one tag come together
  }
  return { pos, nrm, uv, rough, pal, idx, parts, ranges };
}
// Big shadows (from the whole stone: an arch over a floor, an inside corner), per vertex, by casting rays.
// extra: more geometry that casts shadow but is not part of the model (the ground).
export function vertexAO(L, o = {}) {
  const g = new THREE.BufferGeometry(); const P = L.pos.slice();
  let I = L.idx.slice(); const base = P.length / 3;
  if (o.ground !== undefined) { const y = o.ground, R = 40; P.push(-R, y, -R, R, y, -R, R, y, R, -R, y, R); I.push(base, base + 2, base + 1, base, base + 3, base + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const bvh = new MeshBVH(g), ray = new THREE.Ray(), n = L.pos.length / 3, ao = new Float32Array(n), N = o.rays || 64, far = o.far || 2.5;
  const dirs = []; for (let k = 0; k < N; k++) { const u = (k + 0.5) / N, phi = k * 2.399963, r = sqrt(u); dirs.push([r * cos(phi), r * sin(phi), sqrt(1 - u)]); }
  const tmp = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const nx = L.nrm[i * 3], ny = L.nrm[i * 3 + 1], nz = L.nrm[i * 3 + 2];
    let ax = abs(nx) < 0.8 ? 1 : 0, ay = ax ? 0 : 1; let tx = ay * nz, ty = -ax * nz, tz = ax * ny - ay * nx; const tl = hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    let open = 0;
    for (const [a, b, cc] of dirs) {
      const dx = tx * a + bx * b + nx * cc, dy = ty * a + by * b + ny * cc, dz = tz * a + bz * b + nz * cc;
      ray.origin.set(L.pos[i * 3] + nx * 0.004, L.pos[i * 3 + 1] + ny * 0.004, L.pos[i * 3 + 2] + nz * 0.004); ray.direction.set(dx, dy, dz);
      const h = bvh.raycastFirst(ray, THREE.DoubleSide);
      open += !h || h.distance > far ? 1 : sqrt(h.distance / far);
      void tmp;
    }
    ao[i] = open / N;
  }
  return ao;
}

// ------------------------------------------------------------------ the very detailed model
// Every chart at `step` metres, displaced by its carving. Returns the triangle count; with o.write, also the
// triangles themselves (Float32 positions and normals, Uint32 indices), every instance placed.
export function buildHi(charts, rasters, step, o = {}) {
  const layout = o.layout || null;
  let tris = 0; const outP = [], outI = []; let vbase = 0; const v = new THREE.Vector3();
  for (const c of charts) {
    const R = rasters.get(c.id), st = [], ix = [];
    if (c.kind === 'grid') {
      const nu = Math.max(2, ceil(c.S / step)), nv = Math.max(2, ceil(c.T / step));
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) st.push([i / nu * c.S, j / nv * c.T]);
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; if (c.flip) ix.push(a, d, b, b, d, e); else ix.push(a, b, d, b, e, d); }
    } else {
      // a fine triangle lattice over the polygon's box, kept where all three corners are inside
      const [s0, t0, s1, t1] = c.box, nu = Math.max(2, ceil((s1 - s0) / step)), nv = Math.max(2, ceil((t1 - t0) / (step * 0.866)));
      const inside = (s, t) => { if (!pip(c.outer, s, t)) return false; for (const h of c.holes) if (pip(h, s, t)) return false; return true; };
      const id = new Int32Array((nu + 2) * (nv + 1)).fill(-1), W = nu + 2;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu + 1; i++) { const s = s0 + (i - (j & 1) * 0.5) * (s1 - s0) / nu, t = t0 + j * (t1 - t0) / nv; if (inside(s, t)) { id[j * W + i] = st.length; st.push([s, t]); } }
      for (let j = 0; j < nv; j++) for (let i = 0; i <= nu; i++) {
        const even = !(j & 1), a = id[j * W + i], b = id[j * W + i + 1], d = id[(j + 1) * W + i], e = id[(j + 1) * W + i + 1];
        if (even) { if (a >= 0 && b >= 0 && e >= 0) ix.push(a, b, e); if (a >= 0 && e >= 0 && d >= 0) ix.push(a, e, d); }
        else { if (a >= 0 && b >= 0 && d >= 0) ix.push(a, b, d); if (b >= 0 && e >= 0 && d >= 0) ix.push(b, e, d); }
      }
    }
    const insts = instOf(c, layout), nInst = insts.length; tris += (ix.length / 3) * nInst; if (!nInst) continue;
    if (!o.write || (o.filter && !o.filter(c))) continue;
    const loc = st.map(([s, t]) => { const p = c.P(s, t), n = c.Nat(s, t), dd = sampleD(R, c, s, t); return [p[0] - dd * n[0], p[1] - dd * n[1], p[2] - dd * n[2]]; });
    for (const I of (o.firstOnly ? insts.slice(0, 1) : o.maxInst ? insts.slice(0, o.maxInst) : insts)) {
      const m = I.isMatrix4 ? I : I.m, mirror = m.determinant() < 0;
      for (const p of loc) { v.set(p[0], p[1], p[2]).applyMatrix4(m); outP.push(v.x, v.y, v.z); }
      for (let k = 0; k < ix.length; k += 3) { if (mirror) outI.push(vbase + ix[k], vbase + ix[k + 2], vbase + ix[k + 1]); else outI.push(vbase + ix[k], vbase + ix[k + 1], vbase + ix[k + 2]); }
      vbase += loc.length;
    }
  }
  return { tris, pos: o.write ? new Float32Array(outP) : null, idx: o.write ? new Uint32Array(outI) : null };
}
function pip(poly, x, y) { let inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; }
export const pointInPoly = pip;
