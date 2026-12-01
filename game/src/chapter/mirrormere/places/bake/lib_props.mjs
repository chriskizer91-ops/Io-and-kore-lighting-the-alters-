// Shapes for the props (Node only), copied from game/src/props/bake/lib_props.mjs for Mirrormere's places, on top of
// the wall kit's bake tools (the copies in ../../bake/: lib.mjs, lib_wood.mjs). Every shape is a closed surface with a pole at each end, addressed by (u round, v
// from one pole to the other) and re-spaced by surface length, so it bakes exactly as the wall kit's parts do.
//   lathePart(o)   a turned shape (a pole, a bowl, a bell, a bulb, a stone): a profile [r, y] revolved round an axis
//   boxPart(o)     a rounded box (a beam, a plank, a pan's rim, a plinth): a superellipsoid, turned and placed
//   loopPart(o)    a closed ring (a trunk's annual ring, an orrery hoop, a brass band): a section swept round a circle
//   blobPart(o)    any closed shape given by its radius in every direction from a centre (a stone, a head, a hood)
//   tube(o)        the wall kit's tubePart (a bent limb, a cord, a rush), re-exported
// Each part may carry: group (the moving piece it belongs to; default 'body'), role (for paint and displace), minTris.
// part.at(u, v) gives the part's own coordinates at a grid address (for grain that follows the shape).
import { surfacePart, tubePart, columnPart, discPart, centreline, alongPhoto, barkRelief } from '../../bake/lib_wood.mjs';
import * as L from '../../bake/lib.mjs';
export { surfacePart, tubePart, columnPart, discPart, centreline, alongPhoto, barkRelief, L };
export const { TAU, clamp, sst, lerp, mix3, hex, noise3, fbm3, worley3, hashi, rng, triplanar, texAt } = L;
const { sqrt, abs, min, max, floor, sin, cos, PI, pow, atan2, round } = Math;

// ------------------------------------------------------------------ frames
/** a 3x3 rotation from angles [about x, about y, about z], turned about x first, then y, then z */
export function euler(r = [0, 0, 0]) { return L.mul3(L.rotZ(r[2] || 0), L.mul3(L.rotY(r[1] || 0), L.rotX(r[0] || 0))); }
/** a rotation that takes +Y to the direction d (and keeps a twist of `roll` about it) */
export function alignY(d, roll = 0) {
  const l = Math.hypot(d[0], d[1], d[2]) || 1, y = [d[0] / l, d[1] / l, d[2] / l];
  let x = abs(y[1]) < 0.95 ? [y[2], 0, -y[0]] : [1, 0, 0]; { const k = x[0] * y[0] + x[1] * y[1] + x[2] * y[2]; x = [x[0] - y[0] * k, x[1] - y[1] * k, x[2] - y[2] * k]; const m = Math.hypot(...x) || 1; x = x.map(c => c / m); }
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const c = cos(roll), s = sin(roll), X = [x[0] * c + z[0] * s, x[1] * c + z[1] * s, x[2] * c + z[2] * s], Z = [z[0] * c - x[0] * s, z[1] * c - x[1] * s, z[2] * c - x[2] * s];
  return [X[0], y[0], Z[0], X[1], y[1], Z[1], X[2], y[2], Z[2]]; // columns: X, Y, Z
}
const placer = (o) => { const M = o.rotM || euler(o.rot), at = o.at || [0, 0, 0], s = o.scale || 1;
  const f = (x, y, z) => { const r = L.apply3(M, x * s, y * s, z * s); return [r[0] + at[0], r[1] + at[1], r[2] + at[2]]; };
  f.local = (x, y, z) => { const r = L.applyT3(M, x - at[0], y - at[1], z - at[2]); return [r[0] / s, r[1] / s, r[2] / s]; }; f.M = M; return f; };

// ------------------------------------------------------------------ profiles
/**
 * A profile through points [[r, y], ...] (r out from the axis, y up it) as a function of s (0 first point, 1 last) by
 * length along it. Corners are rounded by cutting them (Chaikin) `round` times; a point given as [r, y, 'sharp']
 * keeps its corner. The first and last points should sit on the axis (r = 0) so the shape closes at its poles.
 */
export function profile(pts, roundPasses = 3) {
  let P = pts.map(p => ({ r: p[0], y: p[1], sharp: p[2] === 'sharp' }));
  for (let k = 0; k < roundPasses; k++) {
    const Q = [P[0]];
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1];
      if (i > 0 && !a.sharp) Q.push({ r: a.r * 0.75 + b.r * 0.25, y: a.y * 0.75 + b.y * 0.25 }); else if (i > 0) Q.push(a);
      if (i + 1 < P.length - 1 && !b.sharp) Q.push({ r: a.r * 0.25 + b.r * 0.75, y: a.y * 0.25 + b.y * 0.75 }); }
    Q.push(P[P.length - 1]); P = Q;
  }
  const acc = [0]; for (let i = 1; i < P.length; i++) acc.push(acc[i - 1] + Math.hypot(P[i].r - P[i - 1].r, P[i].y - P[i - 1].y));
  const Ltot = acc[acc.length - 1];
  const f = (s) => { const want = clamp(s) * Ltot; let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (acc[m] < want) lo = m; else hi = m; }
    const t = clamp((want - acc[lo]) / ((acc[hi] - acc[lo]) || 1)); return [lerp(P[lo].r, P[hi].r, t), lerp(P[lo].y, P[hi].y, t)]; };
  f.len = Ltot; f.points = P; return f;
}

/**
 * A turned shape: o.profile(s) -> [r, y] (s 0..1 from the bottom pole to the top pole), revolved round the local y
 * axis; o.sx, o.sz squash it; o.wobble(th, s) -> share added to the radius (a hand-made, uneven turning); placed with
 * o.at, o.rot (Euler) or o.rotM, o.scale. part.at(u, v) -> { th, s, r, y } (local).
 */
export function lathePart(o) {
  // the profile must run round its shape counterclockwise in (r, y) (out along the bottom, up the outside, in over the
  // top) so the surface faces out; one given the other way round (a shell drawn from the top down) is turned about
  let area = 0; { let a = o.profile(0); for (let i = 1; i <= 256; i++) { const b = o.profile(i / 256); area += a[0] * b[1] - b[0] * a[1]; a = b; } }
  const prof = area >= 0 ? o.profile : (s => o.profile(1 - s)), sx = o.sx || 1, sz = o.sz || 1, wob0 = o.wobble || null, place = placer(o);
  const wob = wob0 && area < 0 ? (th, s) => wob0(th, 1 - s) : wob0;
  const fn = (th, s) => { const [r0, y] = prof(s), r = r0 * (1 + (wob ? wob(th, s) : 0)); return place(cos(th) * r * sx, y, -sin(th) * r * sz); };
  const part = surfacePart({ ...o, fn, rows: o.rows || [0.1, 0.9] });
  part.at = (u, v) => { const [th, s] = part.param(u, v), [r, y] = prof(s); return { th, s, r, y }; };
  part.local = place.local; part.place = place; part.kind = 'lathe';
  return part;
}

/**
 * A rounded box: half sizes o.half [x, y, z], o.round (the superellipse power: 2 a ball, 4 soft, 10 crisp), placed
 * with o.at, o.rot / o.rotM. o.warp(p) may bend the local point (in place) before placing. part.at -> { p (local), th, s }.
 */
export function boxPart(o) {
  const [a, b, c] = o.half, p = o.round ?? 8, place = placer(o), warp = o.warp || null;
  // the superellipsoid's own parametric form (points spread over the whole surface, however flat or long the box)
  const e = 2 / p, sp = (x) => Math.sign(x) * pow(abs(x), e);
  const local = (th, s) => { const ph = -PI / 2 + PI * s, cp = sp(cos(ph)), q = [a * cp * sp(cos(th)), b * sp(sin(ph)), -c * cp * sp(sin(th))]; if (warp) warp(q); return q; };
  const fn = (th, s) => { const q = local(th, s); return place(q[0], q[1], q[2]); };
  const part = surfacePart({ ...o, fn, rows: o.rows || [0.2, 0.8] });
  part.at = (u, v) => { const [th, s] = part.param(u, v); return { p: local(th, s), th, s }; };
  part.local = place.local; part.place = place; part.kind = 'box'; part.half = o.half;
  return part;
}

/**
 * A closed ring: a section swept round a circle of radius o.R in the local x-z plane (round the y axis).
 * o.section(a) -> [out, up] (metres from the ring's centreline, a = 0 points outward, PI / 2 up); default a rounded
 * rectangle of half sizes o.w (out) and o.h (up) with power o.round. o.bump(phi, a) -> metres added along the
 * section's own direction (dents, knots). The ring is made as one tube from just before angle 0 round to just past it,
 * its two rounded ends tucked inside each other, so it shows no seam. placed with o.at, o.rot / o.rotM.
 * part.at(u, v) -> { a (round the section), phi (round the ring, 0..TAU, as atan2(-z, x)), out, up }.
 */
export function loopPart(o) {
  const R = o.R, w = o.w ?? 0.02, h = o.h ?? w, pw = o.round ?? 6, place = placer(o), bump = o.bump || null;
  const ep = 2 / pw, spw = x => Math.sign(x) * pow(abs(x), ep);
  const sec = o.section || (a => [w * spw(cos(a)), h * spw(sin(a))]); // a rounded rectangle (superellipse), points spread round it
  const half = max(w, h), del = min(0.5, (half * 2.2) / R), span = TAU + 2 * del, cs = del / span; // overlap angle and its share of s
  const phiOf = s => -del + span * s, rampOf = s => { const k = min(s, 1 - s) / cs; return k >= 1 ? 1 : sin(clamp(k) * PI / 2); };
  const fn = (a, s) => { const phi = phiOf(s), k = rampOf(s), [x0, y0] = sec(a), d = bump ? bump(((phi % TAU) + TAU) % TAU, a) : 0, l = Math.hypot(x0, y0) || 1;
    const out = (x0 + x0 / l * d) * k, up = (y0 + y0 / l * d) * k, rr = R + out; return place(cos(phi) * rr, up, sin(phi) * rr); }; // (round toward +z: the grid's normals then face out)
  const part = surfacePart({ ...o, fn, rows: o.rows || [cs + 0.02, 1 - cs - 0.02] });
  part.at = (u, v) => { const [a, s] = part.param(u, v), phi = ((-phiOf(s) % TAU) + TAU) % TAU, [x0, y0] = sec(a); return { a, phi, out: x0, up: y0, ramp: rampOf(s) }; }; // phi as atan2(-z, x), as the lathe's
  part.local = place.local; part.place = place; part.kind = 'loop'; part.R = R;
  return part;
}

/**
 * Any closed shape round a centre: o.radius(d) -> metres out along the unit direction d = [x, y, z] (local), from
 * o.at, turned by o.rot / o.rotM. Good for stones, a carved head, a hood. part.at -> { d (direction), r }.
 */
export function blobPart(o) {
  const place = placer(o), rad = o.radius;
  const dir = (th, s) => { const ph = -PI / 2 + PI * s, cp = cos(ph); return [cp * cos(th), sin(ph), -cp * sin(th)]; };
  const fn = (th, s) => { const d = dir(th, s), r = rad(d); return place(d[0] * r, d[1] * r, d[2] * r); };
  const part = surfacePart({ ...o, fn, rows: o.rows || [0.15, 0.85] });
  part.at = (u, v) => { const [th, s] = part.param(u, v), d = dir(th, s); return { d, r: rad(d), th, s }; };
  part.local = place.local; part.place = place; part.kind = 'blob';
  return part;
}

/** the wall kit's tube (a bent limb, a cord, a stem), with a group */
export function tube(o) { const p = tubePart(o); p.kind = 'tube'; return p; }

// ------------------------------------------------------------------ painting helpers (linear colours)
export const lin = hex;
export const mixc = (a, b, t) => mix3(a, b, clamp(t));
export const scale3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** a photo's colour pushed to a target colour while keeping its own light and dark (k: how much of its own tint stays) */
export function tintPhoto(ph, target, k = 0.25, contrast = 1) {
  const l = lum(ph), lm = 0.06, r = pow(max(1e-4, l) / lm, contrast);
  return [lerp(target[0] * r, ph[0], k), lerp(target[1] * r, ph[1], k), lerp(target[2] * r, ph[2], k)];
}
/** the photo's fine light and dark only (as a number around 1), for grain on painted metal and wood */
export function photoGrain(T, p, n, tile, amount = 0.4) { const c = triplanar(T, p, n, tile); return 1 + amount * (lum(c) / lum(T.mean) - 1); }
