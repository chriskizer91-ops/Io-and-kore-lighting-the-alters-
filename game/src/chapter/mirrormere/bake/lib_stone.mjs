// Stone and ice helpers for the wall kit's bakes (ruin wall, sea stack, ice blocks). Node only, used by pieces/*.mjs.
//   coursed(seed)       dressed-stone coursing: courses of uneven height, blocks of uneven length, joints staggered;
//                       .at(s, y, face) -> which block, how far to the nearest joint, where in the block
//   blurTex(T, r)       a softened copy of a photo (its broad colours, the fine detail taken out), for colour by block
//   grainOf(T)          a photo's fine light and dark only, as a factor about 1 (its broad shading taken out)
//   boxPart(o)          a radialPart made boxy (dressed blocks, wall sections), with flat end and top cuts
import { radialPart, hashi, clamp, sst, texAt, noise3, rotX, rotY, rotZ, mul3, apply3, applyT3 } from './lib.mjs';
const { floor, abs, min, max, sqrt, pow } = Math;

/**
 * Courses of dressed stone. Course heights h0 .. h0 + hv, block lengths l0 .. l0 + lv (per face and course, so the
 * joints are staggered and every face has its own blocks). at() fills `out`:
 *   k (course), i (block in the course), id (0..1, the block's own hash), e (metres to the nearest joint's middle),
 *   ex / ey (to the nearest upright / bed joint), fx, fy (0..1 across the block), w, h (block size), y0 (course bottom)
 */
export function coursed({ seed = 1, h0 = 0.4, hv = 0.22, l0 = 0.6, lv = 0.75, from = -4, to = 12, span = 12 } = {}) {
  const ys = [from]; for (let k = 0; ys[k] < to; k++) { const r = hashi(k, seed, 3); ys.push(ys[k] + h0 + hv * r * r * (1.6 - 0.6 * r)); }
  const rows = new Map();
  const rowOf = (k, face) => { const key = k * 64 + face; let R = rows.get(key); if (R) return R;
    const xs = [-span - hashi(k, face, seed + 5) * (l0 + lv)];
    for (let i = 0; xs[i] < span; i++) { const r = hashi(i, k, face * 31 + seed); xs.push(xs[i] + l0 + lv * r * (0.5 + 0.5 * r)); }
    rows.set(key, R = xs); return R; };
  const find = (a, x) => { let lo = 0, hi = a.length - 1; if (x <= a[0]) return 0; if (x >= a[hi]) return hi - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] <= x) lo = m; else hi = m; } return lo; };
  return {
    ys,
    courseAt(y) { return find(ys, y); },
    at(s, y, face = 0, out = {}) {
      const k = find(ys, y), y0 = ys[k], y1 = ys[k + 1], xs = rowOf(k, face), i = find(xs, s), x0 = xs[i], x1 = xs[i + 1];
      out.k = k; out.i = i; out.id = hashi(i, k, face * 7 + seed, 11); out.y0 = y0; out.w = x1 - x0; out.h = y1 - y0;
      out.fx = (s - x0) / (x1 - x0); out.fy = (y - y0) / (y1 - y0);
      out.ex = min(s - x0, x1 - s); out.ey = min(y - y0, y1 - y); out.e = min(out.ex, out.ey);
      return out;
    },
  };
}

/** a softened copy of a photo (wrap-round box blur, r texels, three passes): its broad colours by area */
export function blurTex(T, r = 12) {
  const { w, h } = T; let a = Float32Array.from(T.d), b = new Float32Array(a.length);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) { let s = 0; for (let k = -r; k <= r; k++) s += a[(y * w + ((k % w) + w) % w) * 3 + c];
      for (let x = 0; x < w; x++) { b[(y * w + x) * 3 + c] = s / (2 * r + 1); s += a[(y * w + (x + r + 1) % w) * 3 + c] - a[(y * w + ((x - r) % w + w) % w) * 3 + c]; } }
    for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let k = -r; k <= r; k++) s += b[(((k % h) + h) % h * w + x) * 3 + c];
      for (let y = 0; y < h; y++) { a[(y * w + x) * 3 + c] = s / (2 * r + 1); s += b[((y + r + 1) % h * w + x) * 3 + c] - b[(((y - r) % h + h) % h * w + x) * 3 + c]; } }
  }
  return { ...T, d: a, name: T.name + ':blur' + r };
}
/** the photo's fine light and dark only: photo / its blurred self, as luminance (about 1), stored like a photo */
export function grainOf(T, r = 10) {
  const B = blurTex(T, r), d = new Float32Array(T.d.length);
  for (let q = 0; q < T.w * T.h; q++) { const l = 0.2126 * T.d[q * 3] + 0.7152 * T.d[q * 3 + 1] + 0.0722 * T.d[q * 3 + 2], lb = 0.2126 * B.d[q * 3] + 0.7152 * B.d[q * 3 + 1] + 0.0722 * B.d[q * 3 + 2], g = l / (lb || 1e-4);
    d[q * 3] = d[q * 3 + 1] = d[q * 3 + 2] = g; }
  return { ...T, d, name: T.name + ':grain' };
}
const _g = [0, 0, 0];
/** grain at a point, projected from three sides (as triplanar), one channel */
export function grainAt(G, p, n, tile) {
  let wx = pow(abs(n[0]), 4), wy = pow(abs(n[1]), 4), wz = pow(abs(n[2]), 4); const s = wx + wy + wz || 1, k = 1 / tile; let g = 0;
  if (wx > 0.01) { texAt(G, -p[2] * k + 0.37, -p[1] * k, _g); g += _g[0] * wx; }
  if (wz > 0.01) { texAt(G, p[0] * k + 0.71, -p[1] * k, _g); g += _g[0] * wz; }
  if (wy > 0.01) { texAt(G, p[0] * k, p[2] * k, _g); g += _g[0] * wy; }
  return g / s;
}

/**
 * A boxy radialPart: o as radialPart's, plus `ends: [left x, right x]` and `tops: [[x, y, slope x, slope z], ...]`
 * (in the part's own frame): flat end faces and flat sloping breaks across the top, made with radialPart's cuts.
 * Keeps the box's own measures on the part (part.box = { a, t, top }) for the painter.
 */
export function boxPart(o) {
  const cuts = [...(o.cuts || [])];
  if (o.ends) { const [l, r] = o.ends, tz = o.endTilt || [0, 0];
    cuts.push({ N: norm([-1, 0, tz[0]]), c: [l, 0, 0] }, { N: norm([1, 0, tz[1]]), c: [r, 0, 0] }); }
  for (const [x, y, sx, sz] of o.tops || []) cuts.push({ N: norm([sx, 1, sz]), c: [x, y, 0] });
  const part = radialPart({ round: 10, taper: [0, 0.02], warp: 0.04, ...o, cuts });
  part.box = { a: o.half[0], t: o.half[1], top: o.height, ends: o.ends || [-o.half[0], o.half[0]] };
  return part;
}
/**
 * A straight wall section as a tube lying along x: u goes round its cross-section (a rounded box in z and y: along
 * the bottom, up the front face (-z), across the top, down the back), v along the wall from its left end face to its
 * right end face (each end face a cap closing on a point low down, so the pinch is out of sight). The long faces and
 * the top get the texture evenly, with no stretching (a round-axis part stretches it on anything long).
 *   o = { name, x0, x1 (ends), yb, yt (bottom, top), t (half thickness), rt, rb (corner radii, top and bottom),
 *         batter (share of the thickness lost at the top), warp (metres), seed,
 *         tilt: [[dz, dy], [dz, dy]] (each end face's slope: x moves by dz per metre of z, dy per metre of y),
 *         cuts: [{ N, c }] (flat breaks, as radialPart's), tops: [[x, y, slope x, slope z], ...] (sloping breaks) }
 * Whatever lies below the ground (y < -0.3) gets a third of the texture.
 */
export function sectionPart(o) {
  const { x0, x1, yb, yt, t } = o, rt = o.rt ?? 0.05, rb = o.rb ?? 0.08, bat = o.batter ?? 0.02, warp = o.warp ?? 0.03, seed = o.seed ?? 1;
  const tilt = o.tilt || [[0, 0], [0, 0]], cuts = [...(o.cuts || [])];
  for (const [x, y, sx, sz] of o.tops || []) cuts.push({ N: norm([sx, 1, sz]), c: [x, y, 0] });
  // the cross-section's outline, by length: straight runs and quarter circles (z, y)
  const segs = [], PI = Math.PI;
  const line = (a, b) => segs.push({ len: Math.hypot(b[0] - a[0], b[1] - a[1]), at: s => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s] });
  const arc = (c, r, a0, a1) => segs.push({ len: Math.abs(a1 - a0) * r, at: s => { const a = a0 + (a1 - a0) * s; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; } });
  line([0, yb], [-t + rb, yb]); arc([-t + rb, yb + rb], rb, -PI / 2, -PI); line([-t, yb + rb], [-t, yt - rt]); arc([-t + rt, yt - rt], rt, PI, PI / 2);
  line([-t + rt, yt], [t - rt, yt]); arc([t - rt, yt - rt], rt, PI / 2, 0); line([t, yt - rt], [t, yb + rb]); arc([t - rb, yb + rb], rb, 0, -PI / 2); line([t - rb, yb], [0, yb]);
  const raw = segs.reduce((s, g) => s + g.len, 0);
  const outline = l => { for (const g of segs) { if (l <= g.len) return g.at(l / g.len); l -= g.len; } return segs[segs.length - 1].at(1); };
  // re-spaced by length, below the ground a third
  const NS = 4096, acc = new Float64Array(NS + 1); let prev = outline(0);
  for (let i = 1; i <= NS; i++) { const q = outline(raw * i / NS); acc[i] = acc[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]) * ((q[1] + prev[1]) / 2 < -0.3 ? 1 / 3 : 1); prev = q; }
  const uLen = acc[NS], tab = new Float64Array(NS + 1);
  { let i = 0; for (let k = 0; k <= NS; k++) { const want = uLen * k / NS; while (i < NS - 1 && acc[i + 1] < want) i++; const f = clamp((want - acc[i]) / ((acc[i + 1] - acc[i]) || 1)); tab[k] = raw * (i + f) / NS; } }
  const ring = u => { u -= floor(u); const f = u * NS, i = min(NS - 1, floor(f)); return outline(tab[i] + (tab[i + 1] - tab[i]) * (f - i)); };
  // the end caps close on a point low on the end face; their share of v is their mean reach (weighted as above)
  const pole = [0, yb + Math.min(0.4, (yt - yb) * 0.2)];
  let cap = 0; for (let k = 0; k < 64; k++) { const q = ring((k + 0.5) / 64); cap += Math.hypot(q[0] - pole[0], q[1] - pole[1]) * (q[1] < -0.3 ? 1 / 3 : 1) / 64; }
  const run = x1 - x0, vLen = run + 2 * cap, vA = cap / vLen, vB = (cap + run) / vLen;
  const endX = (k, z, y) => (k ? x1 : x0) + tilt[k][0] * z + tilt[k][1] * (y - yb);
  function point(u, v) {
    const q = ring(u); let z, y, x;
    if (v <= vA || v >= vB) { const k = v >= vB ? 1 : 0, f = k ? (1 - v) / (1 - vB) : v / vA; z = pole[0] + (q[0] - pole[0]) * f; y = pole[1] + (q[1] - pole[1]) * f; x = endX(k, z, y); }
    else { z = q[0]; y = q[1]; const g = (v - vA) / (vB - vA); x = endX(0, z, y) + (endX(1, z, y) - endX(0, z, y)) * g; }
    z *= 1 - bat * clamp((y - yb) / (yt - yb));
    if (warp) { const s = 0.3; x += warp * noise3(x * s + seed * 7.1, y * s, z * s); z += warp * noise3(x * s, y * s + seed * 3.3, z * s + 11); y += warp * 0.5 * noise3(x * s + 5, y * s, z * s + seed); }
    for (const C of cuts) { const d = (x - C.c[0]) * C.N[0] + (y - C.c[1]) * C.N[1] + (z - C.c[2]) * C.N[2]; if (d > 0) { x -= C.N[0] * d; y -= C.N[1] * d; z -= C.N[2] * d; } }
    if (!M) return [x, y, z];
    const r = apply3(M, x, y, z); return [r[0] + at[0], r[1] + at[1], r[2] + at[2]];
  }
  // optional: turned (yaw), tipped (lean about x and z) and moved (at), for a loose block
  const at = o.at || [0, 0, 0], M = o.yaw || o.lean || o.at ? mul3(rotY(o.yaw || 0), mul3(rotZ(o.lean?.[1] || 0), rotX(o.lean?.[0] || 0))) : null;
  return {
    name: o.name, kind: 'tube', pole0: true, pole1: true, uLen, vLen, o, seed, point, cuts,
    local: M ? (x, y, z) => applyT3(M, x - at[0], y - at[1], z - at[2]) : (x, y, z) => [x, y, z], localDir: M ? (x, y, z) => applyT3(M, x, y, z) : (x, y, z) => [x, y, z], up: M ? apply3(M, 0, 1, 0) : [0, 1, 0],
    box: { x0, x1, yb, yt, t, bat, tilt },
  };
}
export const norm = v =>{ const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export { clamp, sst };
