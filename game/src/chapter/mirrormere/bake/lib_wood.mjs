// Wood part types for the bake kit (Node only): thin, long, bent and branching shapes, which radialPart (a closed
// shape round an upright axis) cannot make. Every part here is a closed surface with a pole at each end, addressed by
// (u round, v from one end to the other), re-spaced by surface length, so it bakes exactly as a radialPart does.
//   surfacePart(o)   any closed surface given as fn(theta, s) (theta round 0..TAU, s from the first pole 0 to the
//                    second 1); the kit's common ground for the two below
//   tubePart(o)      a limb: a tube round a bent centreline through control points (a cane, a root, a branch, a
//                    hanging strand of moss, a whole fallen trunk), with a radius along it, a cross-section that may
//                    be flattened or ridged, and rounded (or blunt, broken) ends
//   columnPart(o)    an upright column (a trunk, a stump): radius by angle and height round a gently bent axis, closed
//                    below the ground, its top either a dome or broken off ragged and rotted
// Each part also answers part.at(u, v): where on the part a grid address is, in the part's own terms ({ t share
// along, s metres along, a angle round, r radius there, c centre point, T direction along, N, B }), which the piece's
// displace() and paint() use for grain that runs along the wood (bake.mjs and lib.mjs hand them u and v).
import { TAU, clamp, noise3, lerp, texAt } from './lib.mjs';
const { sqrt, abs, min, max, floor, sin, cos, PI, pow } = Math;
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export { norm, cross, dot };

/**
 * A closed surface from fn(th, s) -> [x, y, z] (world). th wraps; s = 0 and s = 1 are poles (every th gives the same
 * point there). Re-spaced like radialPart: v by length up the surface (averaged over 12 rays; `weight(p)` < 1 makes a
 * stretch get less texture, e.g. below the ground or high up), u by length round (averaged over rows between `rows`;
 * `weightU(p)` < 1 does the same round the part: Mirrormere's copy only).
 * o.texScale scales the part's share of the texture (and of the source grid) as a whole. o.far = false leaves the part
 * out of the far model.
 */
export function surfacePart(o) {
  const fn = o.fn, NS = 2048, phTab = new Float64Array(NS + 1), thTab = new Float64Array(NS + 1), wgt = o.weight || null, wgtU = o.weightU || null; // (Mirrormere's copy: weightU, the same round the part)
  let vLen = 0, uLen = 0;
  { const acc = new Float64Array(NS + 1), rays = 12;
    for (let k = 0; k < rays; k++) { const th = (k + 0.5) / rays * TAU; let prev = fn(th, 0);
      for (let i = 1; i <= NS; i++) { const q = fn(th, i / NS), d = Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]); acc[i] += d * (wgt ? wgt([(q[0] + prev[0]) / 2, (q[1] + prev[1]) / 2, (q[2] + prev[2]) / 2], i / NS) : 1) / rays; prev = q; } }
    for (let i = 1; i <= NS; i++) acc[i] += acc[i - 1]; vLen = acc[NS]; invert(acc, phTab, 0, 1); }
  { const acc = new Float64Array(NS + 1), [r0, r1] = o.rows || [0.15, 0.85], nr = 10;
    for (let k = 0; k < nr; k++) { const s = r0 + (r1 - r0) * (k + 0.5) / nr; let prev = fn(0, s);
      for (let i = 1; i <= NS; i++) { const q = fn(TAU * i / NS, s); acc[i] += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]) * (wgtU ? wgtU([(q[0] + prev[0]) / 2, (q[1] + prev[1]) / 2, (q[2] + prev[2]) / 2]) : 1) / nr; prev = q; } }
    for (let i = 1; i <= NS; i++) acc[i] += acc[i - 1]; uLen = acc[NS]; invert(acc, thTab, 0, TAU); }
  function invert(acc, tab, x0, span) { const L = acc[NS]; let i = 0;
    for (let k = 0; k <= NS; k++) { const want = L * k / NS; while (i < NS - 1 && acc[i + 1] < want) i++; const f = clamp((want - acc[i]) / ((acc[i + 1] - acc[i]) || 1)); tab[k] = x0 + span * (i + f) / NS; } }
  const look = (tab, s) => { const f = clamp(s) * NS, i = min(NS - 1, floor(f)); return tab[i] + (tab[i + 1] - tab[i]) * (f - i); };
  const ts = o.texScale || 1;
  return {
    name: o.name, kind: 'surface', pole0: true, pole1: true, uLen: uLen * ts, vLen: vLen * ts, o, seed: o.seed ?? 1, far: o.far,
    param(u, v) { return [look(thTab, u - floor(u)), look(phTab, v)]; },
    point(u, v) { return fn(look(thTab, u - floor(u)), look(phTab, v)); },
    local: o.local || ((x, y, z) => [x, y, z]), localDir: (x, y, z) => [x, y, z], up: [0, 1, 0],
  };
}

// ------------------------------------------------------------------ centrelines
/** a smooth curve through control points (Catmull-Rom), as a table by arc length with twist-free frames */
export function centreline(P, n = 768, up0 = [0, 1, 0]) {
  const dense = [];
  const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return [0, 1, 2].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)); };
  const ext = [P[0].map((x, k) => 2 * x - P[1][k]), ...P, P[P.length - 1].map((x, k) => 2 * x - P[P.length - 2][k])];
  for (let i = 1; i < ext.length - 2; i++) for (let j = 0; j < 48; j++) dense.push(cr(ext[i - 1], ext[i], ext[i + 1], ext[i + 2], j / 48));
  dense.push(P[P.length - 1]);
  const acc = [0]; for (let i = 1; i < dense.length; i++) acc.push(acc[i - 1] + Math.hypot(...[0, 1, 2].map(k => dense[i][k] - dense[i - 1][k])));
  const L = acc[acc.length - 1], C = [], T = [], N = [], B = [];
  let j = 0;
  for (let i = 0; i <= n; i++) { const want = L * i / n; while (j < dense.length - 2 && acc[j + 1] < want) j++; const f = clamp((want - acc[j]) / ((acc[j + 1] - acc[j]) || 1)); C.push([0, 1, 2].map(k => lerp(dense[j][k], dense[j + 1][k], f))); }
  for (let i = 0; i <= n; i++) T.push(norm([0, 1, 2].map(k => C[min(n, i + 1)][k] - C[max(0, i - 1)][k])));
  // first N: the given up, made square to the first direction (or any square direction if they line up)
  let n0 = up0.map((x, k) => x - T[0][k] * dot(up0, T[0])); if (Math.hypot(...n0) < 1e-3) n0 = abs(T[0][0]) < 0.9 ? cross(T[0], [1, 0, 0]) : cross(T[0], [0, 0, 1]);
  N.push(norm(n0));
  for (let i = 1; i <= n; i++) { const p = N[i - 1], d = dot(p, T[i]); N.push(norm([p[0] - T[i][0] * d, p[1] - T[i][1] * d, p[2] - T[i][2] * d])); }
  for (let i = 0; i <= n; i++) B.push(cross(N[i], T[i]));
  const at = (t, out) => { const f = clamp(t) * n, i = min(n - 1, floor(f)), a = f - i; out.c = lerp3(C[i], C[i + 1], a); out.T = norm(lerp3(T[i], T[i + 1], a)); out.N = norm(lerp3(N[i], N[i + 1], a)); out.B = norm(lerp3(B[i], B[i + 1], a)); return out; };
  return { L, at, C, T, N, B, n };
}
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * A limb: a tube round a smooth centreline through o.points (world metres).
 *   radius(t) metres at share t along (0 first end, 1 second end); section(a, t) a multiplier round (a = angle round,
 *   N side is a = 0: flattening, ridges, a plank-like buttress); o.up: which way the tube's N side faces at its start
 *   (default up: for a root or a lying log, a = 0 is its top).
 *   ends: [first, second], each 'round' (a half sphere), or a number k (0..1: a blunt end, the cap squashed to k of its
 *   radius: a broken-off or cut end); o.split(a) can bend a blunt second end ragged (metres along, + = longer).
 *   Everything else as surfacePart (name, seed, weight, texScale, far).
 * part.at(u, v) -> { t, s (metres along the centreline), a, r, c, T, N, B, cap (0 on the body, 1 at a pole), end (0, 1) }
 */
export function tubePart(o) {
  const CL = centreline(o.points, o.samples || 768, o.up || [0, 1, 0]), L = CL.L, rad = o.radius, sec = o.section || null, sp = o.split || null;
  const e0 = o.ends?.[0] ?? 'round', e1 = o.ends?.[1] ?? 'round', k0 = e0 === 'round' ? 1 : e0, k1 = e1 === 'round' ? 1 : e1;
  const r0 = rad(0), r1 = rad(1), cap0 = r0 * PI / 2 * (0.4 + 0.6 * k0), cap1 = r1 * PI / 2 * (0.4 + 0.6 * k1), tot = cap0 + L + cap1;
  const c0 = cap0 / tot, c1 = cap1 / tot, F = { c: 0, T: 0, N: 0, B: 0 };
  // squash of the round ends: k = 1 half sphere; small k = nearly flat (a cut); split bends the far end's rim
  function fn(th, s) {
    let t, R, along = 0;
    if (s < c0) { const psi = (s / c0) * PI / 2; CL.at(0, F); R = r0 * sin(psi) * (sec ? sec(th, 0) : 1); along = -r0 * cos(psi) * k0; t = 0; }
    else if (s > 1 - c1) { const psi = ((1 - s) / c1) * PI / 2; CL.at(1, F); R = r1 * sin(psi) * (sec ? sec(th, 1) : 1); along = r1 * cos(psi) * k1 + (sp ? sp(th) * sin(psi) : 0); t = 1; }
    else { t = (s - c0) / (1 - c0 - c1); CL.at(t, F); R = rad(t) * (sec ? sec(th, t) : 1); if (sp && t > 0.96) along = sp(th) * sst01((t - 0.96) / 0.04); }
    const cx = cos(th), sx = -sin(th);
    return [F.c[0] + (F.N[0] * cx + F.B[0] * sx) * R + F.T[0] * along, F.c[1] + (F.N[1] * cx + F.B[1] * sx) * R + F.T[1] * along, F.c[2] + (F.N[2] * cx + F.B[2] * sx) * R + F.T[2] * along];
  }
  const part = surfacePart({ ...o, fn, rows: [c0 + 0.02, 1 - c1 - 0.02] });
  const G = { c: 0, T: 0, N: 0, B: 0 };
  part.curve = CL; part.length = L;
  part.at = (u, v) => { const [th, s] = part.param(u, v); let t, cap = 0;
    if (s < c0) { t = 0; cap = 1 - s / c0; } else if (s > 1 - c1) { t = 1; cap = (s - (1 - c1)) / c1; } else t = (s - c0) / (1 - c0 - c1);
    CL.at(t, G); return { t, s: s * tot - cap0, a: th, r: rad(t) * (sec ? sec(th, t) : 1), c: G.c, T: G.T, N: G.N, B: G.B, cap, end: s < 0.5 ? 0 : 1 }; };
  part.radius = rad;
  return part;
}
const sst01 = x => { x = clamp(x); return x * x * (3 - 2 * x); };

/**
 * An upright column (a trunk, a stump) on the ground at o.at: s runs from the bottom pole (o.bottom metres below the
 * ground) up the side to the top, then in across the top to the top pole.
 *   radius(a, y) metres (a angle round, y height above the foot); lean(y) -> [dx, dz] the axis's offset at height y;
 *   top(a) the side's top height round the rim (ragged for a broken stump); topIn(a, q) the top surface's height at
 *   share q in from the rim (0 rim, 1 centre: a hollow rotted in, a splinter standing up); topShare: the share of s
 *   the top gets (default from the lengths).
 * part.at(u, v) -> { a, y, side (1 on the side, 0 on the top), q (share in from the rim on the top), r }
 */
export function columnPart(o) {
  const at = o.at || [0, 0, 0], bot = o.bottom ?? 2, R = o.radius, lean = o.lean || (() => [0, 0]), top = o.top, topIn = o.topIn || ((a, q) => top(a));
  // lengths: bottom cap (a quarter circle of radius r), side, top (radius in)
  const rm = R(0, 0), hm = top(0) + bot, rt = R(0, top(0)), lb = rm * 1.2, ls = hm, lt = rt * 1.05;
  const tot = lb + ls + lt, sb = lb / tot, st = o.topShare ?? lt / tot;
  function fn(th, s) {
    const ca = cos(th), sa = -sin(th);
    if (s < sb) { const q = s / sb, y = -bot - rm * 0.35 * (1 - q) * (1 - q), r = R(th, -bot) * sin(q * PI / 2), d = lean(-bot); return [at[0] + d[0] + ca * r, at[1] + y, at[2] + d[1] + sa * r]; }
    const h = top(th);
    if (s < 1 - st) { const y = -bot + (h + bot) * (s - sb) / (1 - sb - st), r = R(th, y), d = lean(y); return [at[0] + d[0] + ca * r, at[1] + y, at[2] + d[1] + sa * r]; }
    const q = (s - (1 - st)) / st, r = R(th, h) * (1 - q), y = lerp(h, topIn(th, q), sst01(q * 1.6)), d = lean(y);
    return [at[0] + d[0] + ca * r, at[1] + y, at[2] + d[1] + sa * r];
  }
  const part = surfacePart({ ...o, fn, rows: [sb + 0.05, 1 - st - 0.05] });
  part.at = (u, v) => { const [th, s] = part.param(u, v);
    if (s < sb) return { a: th, y: -bot, side: 1, q: 0, r: R(th, -bot), bottom: 1 };
    const h = top(th);
    if (s < 1 - st) { const y = -bot + (h + bot) * (s - sb) / (1 - sb - st); return { a: th, y, side: 1, q: 0, r: R(th, y) }; }
    const q = (s - (1 - st)) / st; return { a: th, y: lerp(h, topIn(th, q), sst01(q * 1.6)), side: 0, q, r: R(th, h) * (1 - q) }; };
  part.radius = R; part.top = top; part.foot = at;
  return part;
}

// ------------------------------------------------------------------ painting helpers
/**
 * A photo laid along a part by its own (u, v): its rows run along the wood (the bark's grain follows the limb), its
 * columns round, with a whole number of copies round so the seam never shows. `around` = metres round the part (its
 * mean circumference), `along` = metres along at that v, `tile` = metres one copy covers.
 */
export function alongPhoto(T, u, along, around, tile, out = [0, 0, 0]) {
  const n = max(1, Math.round(around / tile)); return texAt(T, u * n + 0.37, -along / (around / n), out);
}
/** bark grain for displace(): ridges running along the wood, broken into plates; x round (metres), y along (metres) */
export function barkRelief(x, y, scale, seed = 0) {
  const w = x / scale, l = y / (scale * 3.2);
  const warp = 0.6 * noise3(w * 0.5 + seed, l * 0.5, 3.3);
  const ridge = 1 - abs(noise3(w + warp, l, seed * 1.7 + 0.5) * 2); // sharp crests where the noise crosses zero
  const plates = noise3(w * 1.7, l * 2.4 + 9, seed + 4.1);
  return ridge * ridge * (0.7 + 0.3 * plates) - 0.5;
}

/**
 * A thick disc (a root plate torn up on end, a shelf, a slab of earth): centre o.at, its axis o.axis (the way its
 * front face looks), o.up (which way is up across its face). Its outline radius(a) round its face (a = 0 is up),
 * its thickness thick(a, q) at share q out from the middle (0) to the rim (1). s runs from the back face's middle (a
 * pole) out to the rim, round the rim's edge, and in across the front face to its middle (the other pole).
 * part.at(u, v) -> { a, q, face: -1 back, 0 rim, 1 front }
 */
export function discPart(o) {
  const C = o.at, X = norm(o.axis), Y0 = o.up || [0, 1, 0], Yd = dot(Y0, X), Y = norm([Y0[0] - X[0] * Yd, Y0[1] - X[1] * Yd, Y0[2] - X[2] * Yd]), Z = cross(X, Y);
  const rad = o.radius, th = o.thick, sb = 0.42, sr = 0.16; // shares of s: back face, rim, front face (the rest)
  function local(a, s) { // -> [along the axis, across (radius)]
    if (s < sb) { const q = s / sb; return [-th(a, q) / 2, rad(a) * q, q, -1]; }
    if (s < sb + sr) { const f = (s - sb) / sr, ph = -PI / 2 + PI * f, T = th(a, 1) / 2; return [T * sin(ph), rad(a) + T * 0.6 * cos(ph), 1, 0]; }
    const q = 1 - (s - sb - sr) / (1 - sb - sr); return [th(a, q) / 2, rad(a) * q, q, 1];
  }
  function fn(a, s) { const [x, r] = local(a, s), ca = cos(a), sa = sin(a); // a round the face: Y cos a + Z sin a
    return [C[0] + X[0] * x + (Y[0] * ca + Z[0] * sa) * r, C[1] + X[1] * x + (Y[1] * ca + Z[1] * sa) * r, C[2] + X[2] * x + (Y[2] * ca + Z[2] * sa) * r]; }
  const part = surfacePart({ ...o, fn, rows: [sb + 0.02, sb + sr - 0.02] });
  part.at = (u, v) => { const [a, s] = part.param(u, v), L = local(a, s); return { a, q: L[2], face: L[3], x: L[0], r: L[1] }; };
  part.axis = X; part.centre = C; part.Y = Y; part.Z = Z; part.radius = rad;
  return part;
}
