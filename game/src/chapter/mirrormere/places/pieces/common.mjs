// What Mirrormere's places share in their source models: weathered wood, rubble stone laid from Chris's photos, moss,
// lichen and the lake's own marks (the waterline, the algae under it). Node only (the bake).
import { boxPart, tube, lathePart, blobPart, surfacePart, triplanar, texAt, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU, L } from '../bake/lib_props.mjs';
const { sin, cos, abs, max, min, pow, sqrt, floor, PI, atan2, hypot, round } = Math;
export { boxPart, tube, lathePart, blobPart, surfacePart, triplanar, texAt, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU, L };

// ------------------------------------------------------------------ planks and beams
/**
 * A plank (or beam) lying along a direction: a rounded box whose own y axis runs along its length (so its texture runs
 * with the grain), w across, t thick, len long. o.along: 'x' | 'z' | 'y' (the world axis the length follows), o.at its
 * middle, o.tilt [about x, about y, about z] turned after. part.at(u, v).p is the local point: [across, along, thick].
 */
const AX = { x: [0, 1, 0, 0, 0, 1, 1, 0, 0], z: [1, 0, 0, 0, 0, 1, 0, -1, 0], y: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
export function plank(o) {
  const base = AX[o.along || 'x'], R = o.tilt ? L.mul3(eul(o.tilt), base) : base;
  return boxPart({ ...o, half: [o.w / 2, o.len / 2, o.t / 2], round: o.round ?? 7, rotM: R, at: o.at });
}
export const eul = (r = [0, 0, 0]) => L.mul3(L.rotZ(r[2] || 0), L.mul3(L.rotY(r[1] || 0), L.rotX(r[0] || 0)));

/** weathered wood's relief at a point given in the wood's own frame (along the grain, across it, depth): metres out */
export function woodRelief(along, across, seed, o = {}) {
  const sc = o.scale ?? 1;
  // the grain: long ridges of hard late wood left standing where the soft early wood has worn away, wandering a little
  const warp = 0.012 * noise3(along * 0.9 + seed, across * 4, seed * 0.7) + 0.004 * noise3(along * 4, across * 9, seed + 3);
  const g = (across + warp) / (0.0105 * sc), ridge = 1 - abs(2 * (g - floor(g)) - 1);              // 0 in a valley, 1 on a ridge
  let d = 0.0019 * sc * (pow(ridge, 2.2) - 0.45) * (0.7 + 0.3 * noise3(along * 2.4, across * 30, seed));
  // checks: splits along the grain, a few long ones and many short (deep, narrow, ending in points)
  for (const [f, depth, len] of [[7, 0.008, 0.32], [17, 0.0045, 0.11]]) {
    const cu = (across + warp * 2) * f * 2.2, ci = floor(cu), fu = cu - ci - 0.5, h = hashi(ci, seed, 91);
    if (h > 0.55) { const ph = along / len + hashi(ci, seed, 92) * 9, k = sin(ph * PI * 0.5) ** 2 * sst(0.25, 0.75, noise3(ph * 0.7, ci, seed)); d -= depth * sc * k * sst(0.13, 0.0, abs(fu)) * (h - 0.55) * 2.2; }
  }
  // the board's face is not flat: cupped a little and worn down in the middle where feet went
  d += 0.0015 * sc * noise3(along * 0.6 + seed * 3, across * 1.5, 1.7);
  return d;
}
/** a knot: how far into one (0..1) a point is, at knot centres hashed along the board */
export function knot(along, across, seed, every = 0.9, w = 1) {
  const k = floor(along / every), c = (k + 0.3 + 0.4 * hashi(k, seed, 5)) * every, cx = (hashi(k, seed, 6) - 0.5) * w;
  if (hashi(k, seed, 7) < 0.45) return 0;
  const r = hypot((along - c) * 0.55, across - cx); return sst(0.035, 0.0, r);
}

// ------------------------------------------------------------------ weathered wood's colour
const WOOD = lin('#6f6b63'), WOODD = lin('#3a3631'), WOODL = lin('#9d998f'), WET = lin('#2a2a26'), ALGAE = lin('#36462a'), ALGAED = lin('#1a2414'), RUST = lin('#6a3a22'), IRON = lin('#2a2624');
/** silver-grey old wood from the photo laid along the grain: s (the bake's sample), T the photo, a = along metres, c = across.
 *  The photo's light and dark is kept at a third of its strength and drawn out along the grain (fine streaks, not blotches). */
export function woodColour(T, a, c, s, o = {}) {
  const ph = texAt(T, c * 4.2 + 0.37, a * 0.22, [0, 0, 0]), ph2 = texAt(T, c * 11 + 0.71, a * 0.6 + 0.3, [0, 0, 0]);
  const l = clamp((lum(ph) * 0.6 + lum(ph2) * 0.4) / lum(T.mean), 0.35, 2.2), k = 0.5 + 0.5 * (l - 1) * (o.contrast ?? 0.55);
  const tone = o.tone ?? 1, warm = o.warm ?? 0;
  let col = k < 0.5 ? mix3(WOODD, WOOD, clamp(k * 2)) : mix3(WOOD, WOODL, clamp(k * 2 - 1));
  col = mix3(col, lin('#6e5a46'), warm * (0.5 + 0.5 * noise3(a * 0.7, c * 3, 9)));                   // a little old brown left in it
  col = col.map(x => x * tone * (0.86 + 0.14 * noise3(a * 0.35 + 5, c * 2, 2)) * (1 - 0.6 * s.cav) * (1 + 0.2 * s.conv));
  return col;
}
/** the lake on wood and stone: wet and dark under the waterline (y = wl), green algae in a band round it and below */
export function lakeMarks(col, p, wl, o = {}) {
  const y = p[1] - wl, wet = sst(0.25, -0.05, y), band = sst(0.18, 0.0, y) * sst(-0.9, -0.15, y), deep = sst(-0.2, -1.6, y);
  const n = noise3(p[0] * 3, p[1] * 7, p[2] * 3);
  col = mix3(col, col.map((x, i) => x * 0.55 + WET[i] * 0.2), wet * 0.8);
  col = mix3(col, mix3(ALGAE, ALGAED, deep).map(x => x * (0.8 + 0.3 * n)), clamp(band * (0.6 + 0.4 * n) + deep * 0.75) * (o.algae ?? 1));
  return col;
}
export { RUST, IRON };

// ------------------------------------------------------------------ rubble stone laid from the photos
/**
 * A wall's stones from Chris's rough-wall photo (shared_stone_wall_rough: field stones in mortar): the photo laid on the
 * wall's own face (s along it, y up), its broad light and dark (blurred) as the stones' rounded faces and its dark
 * mortar lines as joints. Returns { h (relief, metres), joint (0..1), stone (the photo's colour), id } for paint.
 * TB is the blurred copy (lib_stone blurTex), tile the metres one copy covers.
 */
export function rubbleAt(T, TB, s, y, tile, out = {}) {
  const u = s / tile + 0.37, v = -y / tile, c = texAt(T, u, v, [0, 0, 0]), b = texAt(TB, u, v, [0, 0, 0]);
  const l = lum(c) / lum(T.mean), lb = lum(b) / lum(TB.mean);
  // mortar: where the photo is much darker than its surroundings; the stones' faces swell with the broad light
  const joint = sst(0.78, 0.45, l / max(0.3, lb)) * sst(1.1, 0.6, l);
  out.h = 0.012 * (lb - 1) + 0.006 * (l - 1) - 0.014 * joint; out.joint = joint; out.stone = c; out.l = l;
  return out;
}
const MORTAR = lin('#5e5a54'), LICHEN = lin('#9aa284'), LICHENY = lin('#a89a5a'), MOSS = lin('#2f4424'), MOSSL = lin('#4e6a34');
/** stone's colour: the photo, tinted toward the Mirror's grey-green, mortar paler, lichen on what faces up and out,
 *  moss low down and in the joints. k: { tint, lichen, moss, mortar } */
export function stoneColour(ph, s, n, p, k = {}) {
  const l = lum(ph), grey = (k.tint || lin('#8a8e8a')).map(x => x * clamp(l / 0.06, 0.35, 2.4));
  let col = mix3(ph.map(x => x * 1.0), grey, k.toward ?? 0.55);
  col = mix3(col, MORTAR.map(x => x * 0.6), (k.joint || 0) * (k.mortar ?? 0.7));
  const li = sst(0.55, 0.78, noise3(p[0] * 2.6 + 3, p[1] * 2.6, p[2] * 2.6) * 0.5 + 0.5 + 0.25 * sst(0.3, 0.9, n[1])) * (k.lichen ?? 0.6);
  col = mix3(col, mix3(LICHEN, LICHENY, sst(0.3, 0.7, noise3(p[0] * 9, p[1] * 9, p[2] * 9) * 0.5 + 0.5)).map(x => x * 0.55), li * (0.5 + 0.5 * sst(0.4, 0.7, noise3(p[0] * 17, p[1] * 17, p[2] * 17) * 0.5 + 0.5)));
  const mo = clamp((k.mossLow ?? 0) + s.crev * 0.7 + (k.joint || 0) * 0.35 * sst(0.2, 0.8, n[1] + 0.3)) * (k.moss ?? 1);
  col = mix3(col, mix3(MOSS, MOSSL, sst(-0.3, 0.6, noise3(p[0] * 6, p[1] * 6, p[2] * 6))).map(x => x * 0.55), mo * 0.85);
  return col.map(x => x * (1 - 0.6 * s.cav));
}

// ------------------------------------------------------------------ straight and bent wall sections
/**
 * A wall section as a closed surface (u round its cross-section, v along it, like lib_stone's sectionPart), lying along
 * a path: o.path(t) -> { x, z, dx, dz } (t from 0 to 1 along, dx/dz the direction), its length o.len. The section is a
 * rounded rectangle from y = yb to yt(t), half thickness o.t (batter: the top a little thinner). The ends are flat
 * caps closing on a point low on the end face. o.top(t, side) breaks the top (metres taken off, ragged), o.ends: how the
 * two ends are broken ([fn(y) -> metres the end steps back, ...]). part.wall = { along(p) -> [s, y, d] } for paint.
 */
export function wallPart(o) {
  const yb = o.yb ?? -0.6, t = o.t ?? 0.3, rt = o.rt ?? 0.06, rb = o.rb ?? 0.08, bat = o.batter ?? 0.04, Ltot = o.len, path = o.path;
  const topAt = (tt, side) => o.yt - (o.top ? o.top(tt, side) : 0);
  const endBack = [o.ends?.[0] || (() => 0), o.ends?.[1] || (() => 0)];
  // the cross-section's outline, by length, as lib_stone's: bottom, up the -side, across the top, down the +side
  function ring(u, tt) {
    const yt = Math.max(yb + 0.3, topAt(tt, 0)), segs = [], PI2 = PI / 2;
    const line = (a, b) => segs.push({ len: hypot(b[0] - a[0], b[1] - a[1]), at: s => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s] });
    const arc = (c, r, a0, a1) => segs.push({ len: abs(a1 - a0) * r, at: s => { const a = a0 + (a1 - a0) * s; return [c[0] + r * cos(a), c[1] + r * sin(a)]; } });
    line([0, yb], [-t + rb, yb]); arc([-t + rb, yb + rb], rb, -PI2, -PI); line([-t, yb + rb], [-t, yt - rt]); arc([-t + rt, yt - rt], rt, PI, PI2);
    line([-t + rt, yt], [t - rt, yt]); arc([t - rt, yt - rt], rt, PI2, 0); line([t, yt - rt], [t, yb + rb]); arc([t - rb, yb + rb], rb, 0, -PI2); line([t - rb, yb], [0, yb]);
    const tot = segs.reduce((s, g) => s + g.len, 0); let l = (u - floor(u)) * tot;
    for (const g of segs) { if (l <= g.len) return g.at(l / g.len); l -= g.len; } return segs[segs.length - 1].at(1);
  }
  const pole = [0, yb + 0.25];
  const cap = 0.6, vA = cap / (Ltot + 2 * cap), vB = 1 - vA;
  function fn(th, s) {
    const u = th / TAU; let tt, f = 1, k = -1;
    if (s < vA) { tt = 0; f = s / vA; k = 0; } else if (s > vB) { tt = 1; f = (1 - s) / (1 - vB); k = 1; } else tt = (s - vA) / (vB - vA);
    let [z, y] = ring(u, tt); if (k >= 0) { z = pole[0] + (z - pole[0]) * f; y = pole[1] + (y - pole[1]) * f; }
    z *= 1 - bat * clamp((y - yb) / max(0.5, o.yt - yb));
    let along = tt * Ltot;
    if (k === 0) along += endBack[0](y); else if (k === 1) along -= endBack[1](y);
    else { along += endBack[0](y) * sst(0.6, 0, along) ; along -= endBack[1](y) * sst(Ltot - 0.6, Ltot, along); }
    const P = path(clamp(along / Ltot));
    const w = o.warp ?? 0.03; const nx = w * noise3(P.x * 0.4 + (o.seed || 1), y * 0.4, 3), nz = w * noise3(P.z * 0.4, y * 0.4 + (o.seed || 1), 7);
    return [P.x - P.dz * z + nx, y, P.z + P.dx * z + nz];   // across: to the path's left (so the surface faces out)
  }
  const part = surfacePart({ ...o, fn, rows: [vA + 0.02, vB - 0.02] });
  // where a point is in the wall's own terms: s metres along, y, d across (+ on the +side)
  const N = 256, tab = Array.from({ length: N + 1 }, (_, i) => path(i / N));
  part.wall = { len: Ltot, t, yb, yt: o.yt, along(p) { let best = 0, bd = 1e9; for (let i = 0; i <= N; i += 4) { const q = tab[i], d = (p[0] - q.x) ** 2 + (p[2] - q.z) ** 2; if (d < bd) { bd = d; best = i; } }
    for (let i = max(0, best - 4); i <= min(N, best + 4); i++) { const q = tab[i], d = (p[0] - q.x) ** 2 + (p[2] - q.z) ** 2; if (d < bd) { bd = d; best = i; } }
    const q = tab[best]; return [best / N * Ltot, p[1], -(p[0] - q.x) * q.dz + (p[2] - q.z) * q.dx]; } };
  return part;
}
/** a straight path from a to b ([x, z]) */
export const line2 = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz); return t => ({ x: a[0] + dx * t, z: a[1] + dz * t, dx: dx / l, dz: dz / l }); };
/** an arc round c ([x, z]) of radius r from angle a0 to a1 (radians, measured as atan2(z, x)) */
export const arc2 = (c, r, a0, a1) => t => { const a = a0 + (a1 - a0) * t, sg = Math.sign(a1 - a0); return { x: c[0] + r * cos(a), z: c[1] + r * sin(a), dx: -sin(a) * sg, dz: cos(a) * sg }; };

/**
 * A wall panel with a round window through it: a closed surface of one hole (like a ring), swept round the window's
 * middle. In the panel's plane: the window's middle at (cx, cy), its opening's radius rin, the panel's outline a
 * rectangle [x0, x1] x [y0, y1]; thickness 2 t across (z). The reveal is bevelled (splay: the opening wider on the
 * inside face by that many metres). Placed by o.place(x, y, z) -> world (the wall's frame). part.win = { cx, cy, rin }.
 */
export function windowPart(o) {
  const { cx, cy, rin, x0, x1, y0, y1, t } = o, splay = o.splay ?? 0.1, rr = o.round ?? 0.035, place = o.place || ((x, y, z) => [x, y, z]);
  const rOut = phi => { const c = cos(phi), s = sin(phi); let r = 1e9; if (c > 1e-6) r = min(r, (x1 - cx) / c); if (c < -1e-6) r = min(r, (x0 - cx) / c); if (s > 1e-6) r = min(r, (y1 - cy) / s); if (s < -1e-6) r = min(r, (y0 - cy) / s); return r; };
  // the section at angle phi round the window: a loop in (rho, z): the reveal (rin, from the inner face -t to the outer
  // face +t), out across the outer face to the outline, the outline's edge, and back in across the inner face
  function sec(a, phi) {
    const ro = rOut(phi), ri0 = rin, ri1 = rin + splay, Ls = [ri1 - ri0 + 2 * t, ro - ri0, 2 * t, ro - ri1]; // lengths (approximate) of the four sides
    const tot = Ls.reduce((s, x) => s + x, 0); let l = (a / TAU - floor(a / TAU)) * tot;
    if (l < Ls[0]) { const f = l / Ls[0]; return [lerp(ri1, ri0, f), lerp(-t, t, f)]; } l -= Ls[0];               // the reveal, inner face to outer
    if (l < Ls[1]) { const f = l / Ls[1]; return [lerp(ri0, ro, f), t]; } l -= Ls[1];                              // the outer face, outward
    if (l < Ls[2]) { const f = l / Ls[2]; return [ro, lerp(t, -t, f)]; } l -= Ls[2];                               // the outline's edge
    const f = l / Ls[3]; return [lerp(ro, ri1, f), -t];                                                            // the inner face, inward
  }
  const del = 0.35, span = TAU + 2 * del, cs = del / span;
  const fn = (a, s) => { const phi = -del + span * s, k = min(s, 1 - s) / cs, kk = k >= 1 ? 1 : sin(clamp(k) * PI / 2);
    let [rho, z] = sec(a, phi); const mid = (rin + rOut(phi)) * 0.5; rho = mid + (rho - mid) * kk; z *= kk;
    return place(cx + cos(phi) * rho, cy + sin(phi) * rho, z); };
  const part = surfacePart({ ...o, fn, rows: [cs + 0.02, 1 - cs - 0.02] });
  part.win = { cx, cy, rin, t, place };
  return part;
}
