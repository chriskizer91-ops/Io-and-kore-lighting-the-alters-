// The briar thicket (wall kit piece `thicket`, kind 'briar'): the Heartwood's walls of bramble (chapter IV). A mound
// about 7.5 m across and 4.5 m tall (the Heartwood stands it 1.3 times bigger): dark red-brown canes arching up out of
// five root crowns and back down to the ground, hooked thorns all along them, side shoots with a few leaves and dark
// berries, over a dense mass of tangled bramble (painted from Chris's "Bramble undergrowth" photo).
// Ground at y = 0. The face toward the region's middle is -z (it is round, so any side will do).
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, texAt, mix3, TAU } from '../lib.mjs';
import { tubePart, alongPhoto, norm, cross } from '../lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot } = Math;

const R = rng(20261129), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
// ---------------------------------------------------------------- the dome of tangled bramble
// (it gets 0.6 of the texture per metre the canes get)
const DOME = radialPart({ name: 'bramble dome', at: [0, 0, 0], height: 3.2, sink: 0.4, half: [2.6, 2.3], round: 2.0, taper: [0.12, 0.1], warp: 0.55, slant: 0.08, yaw: 0.4, seed: 3 });
parts.push(role(DOME, 'mass'));
// mounds round it at different heights, so the outline is a bush's, not a boulder's
[[2.4, -1.4, 2.0, 1.5, 1.2], [-2.5, 1.2, 2.3, 1.5, 1.3], [1.6, 2.0, 2.6, 1.4, 1.3], [-1.5, -2.1, 1.8, 1.4, 1.2], [2.8, 1.0, 1.4, 1.1, 0.9], [-2.9, -0.6, 1.2, 1.1, 0.95]].forEach(([x, z, h, a, b], i) =>
  parts.push(role(radialPart({ name: `bramble mound ${i + 1}`, at: [x, 0, z], height: h, sink: 0.3, half: [a, b], round: 2.0, taper: [0.15, 0.15], warp: 0.4, slant: (R() - 0.5) * 0.3, yaw: R() * TAU, lean: [(R() - 0.5) * 0.3, (R() - 0.5) * 0.3], seed: 4 + i }), 'mass')));
for (const m of parts) { const k = 0.6; m.uLen *= k; m.vLen *= k; }
// a point on the dome and its outward direction (before the humps, which add up to about 0.4 m)
function onDome(u, v) { const p = DOME.point(u, v), a = DOME.point(u + 0.002, v), b = DOME.point(u, v + 0.002); return { p, n: norm(cross([a[0] - p[0], a[1] - p[1], a[2] - p[2]], [b[0] - p[0], b[1] - p[1], b[2] - p[2]])) }; }
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- canes
//   loops: out of the dome, arching 0.4 to 1.5 m clear of it, and back in (or ending in the air)
//   climbers: up from the ground at the foot, out round the dome and over toward its top
//   trailers: out along the ground from the foot, arching low, rooting again 1.5 to 3 m off
const tips = []; let ci = 0;
function cane(pts, rb, kind, extra = {}) {
  const old = R() < 0.22, c = role(tubePart({ name: `${kind} ${++ci}`, points: pts, radius: t => rb * (1 - 0.72 * pow(t, 0.8)), seed: 100 + ci, far: extra.far }), 'cane', { rb, old, thornSp: 0.07 + R() * 0.04, minTris: { near: 26, far: 30 } });
  parts.push(c);
  if (R() < 0.75) { // a side shoot from the arch, ending in leaves and (some) berries
    const t = 0.3 + R() * 0.4, F = c.curve.at(t, {}), up = [0, 1, 0], sideW = norm(cross(F.T, up)), sg = R() < 0.5 ? -1 : 1;
    const out = norm([F.T[0] * 0.5 + sideW[0] * sg + (R() - 0.5) * 0.5, 0.4 + R() * 0.6, F.T[2] * 0.5 + sideW[2] * sg + (R() - 0.5) * 0.5]), L = 0.45 + R() * 0.7;
    const p0 = F.c, p1 = add3(p0, out, L * 0.5), p2 = [p0[0] + out[0] * L, p0[1] + out[1] * L * 0.55 - 0.1, p0[2] + out[2] * L];
    const r0 = c.radius(t) * 0.5;
    parts.push(role(tubePart({ name: `shoot ${ci}`, points: [p0, p1, p2], radius: q => r0 * (1 - 0.55 * q), seed: 300 + ci, far: false }), 'cane', { rb: r0, old, thornSp: 0.055, minTris: { near: 14 } }));
    tips.push({ p: p2, dir: norm([p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]]), berry: R() < 0.45 });
  }
  return c;
}
for (let k = 0; k < 34; k++) { // loops: big ones, and small ones that fray the dome's outline
  const big = k % 3 === 0, farOK = big && k % 2 === 0, u1 = (k + R() * 0.8) / 34, v1 = 0.48 + R() * 0.47, du = (R() - 0.5) * (big ? 0.22 : 0.1), dv = (R() - 0.5) * (big ? 0.3 : 0.14);
  const A = onDome(u1, v1), B = onDome(u1 + du, clamp(v1 + dv, 0.45, 0.97)), h = big ? 0.6 + R() * 0.9 : 0.15 + R() * 0.4, free = R() < 0.3;
  const nm = norm(add3(A.n, B.n)), mid = add3([(A.p[0] + B.p[0]) / 2, (A.p[1] + B.p[1]) / 2, (A.p[2] + B.p[2]) / 2], nm, 0.35 + h);
  const s = add3(A.p, A.n, -0.4), q1 = add3(A.p, A.n, 0.45 + h * 0.4), e = free ? add3(add3(B.p, B.n, 0.3 + h * 0.5), [0, -0.4, 0]) : add3(B.p, B.n, -0.35), q2 = free ? add3(mid, B.n, 0.2) : add3(B.p, B.n, 0.4 + h * 0.4);
  const w = () => [(R() - 0.5) * 0.3, (R() - 0.5) * 0.2, (R() - 0.5) * 0.3];
  cane([s, add3(q1, w()), add3(mid, w()), add3(q2, w()), e], big ? 0.03 + R() * 0.02 : 0.018 + R() * 0.01, 'loop', { far: farOK });
}
for (let k = 0; k < 12; k++) { // climbers
  const a = (k + R() * 0.7) / 12 * TAU, r0 = 2.5 + R() * 0.6, d = [cos(a), 0, sin(a)], over = 1.0 + R() * 1.6, top = 3.6 + R() * 0.9;
  const P = (r, y) => [d[0] * r + (R() - 0.5) * 0.3, y, d[2] * r + (R() - 0.5) * 0.3];
  cane([P(r0, -0.35), P(r0 + 0.5, 1.0), P(r0 + 0.4, 2.2), P(r0 - 0.6, top - 0.4), P(over + 0.4, top), P(over - 0.6, top - 0.8)], 0.04 + R() * 0.022, 'climber');
}
for (let k = 0; k < 10; k++) { // trailers
  const a = (k + R() * 0.8) / 10 * TAU + 0.3, r0 = 2.4 + R() * 0.5, d = [cos(a), 0, sin(a)], reach = 1.6 + R() * 1.6, H = 0.8 + R() * 1.0, side = [-d[2], 0, d[0]], sw = (R() - 0.5) * 1.4;
  const P = (f, y) => [d[0] * (r0 + reach * f) + side[0] * sw * f * f, y, d[2] * (r0 + reach * f) + side[2] * sw * f * f];
  cane([P(-0.15, 0.6), P(0.15, H), P(0.45, H * 1.05), P(0.75, H * 0.6), P(1, -0.1)], 0.03 + R() * 0.015, 'trailer', { far: false });
}
// ---------------------------------------------------------------- leaves (a pair of leaflets, or one by berries) and berries
let li = 0, bi = 0;
for (const T of tips) {
  if (T.berry) { // a cluster of dark berries hanging under the tip
    const c = [T.p[0] + T.dir[0] * 0.03, T.p[1] - 0.06, T.p[2] + T.dir[2] * 0.03];
    parts.push(role(radialPart({ name: `berries ${++bi}`, at: c, height: 0.1, sink: 0.02, half: [0.075, 0.065], round: 2, taper: [0.1, 0.1], warp: 0, yaw: R() * TAU, lean: [(R() - 0.5) * 0.6, (R() - 0.5) * 0.6], seed: 500 + bi }), 'berry', { far: false }));
  }
  const nl = T.berry ? 1 : 2, up = [0, 1, 0];
  for (let k = 0; k < nl; k++) {
    const az = (k / nl) * TAU + R() * 2, d = norm([T.dir[0] + cos(az) * 0.9, 0.2 + (R() - 0.5) * 0.4, T.dir[2] + sin(az) * 0.9]), L = 0.22 + R() * 0.1;
    const b = T.p, m = [b[0] + d[0] * L * 0.5, b[1] + d[1] * L * 0.5 + 0.02, b[2] + d[2] * L * 0.5], e = [b[0] + d[0] * L, b[1] + d[1] * L - 0.04, b[2] + d[2] * L];
    // a flat leaflet: a tube squashed flat (its N side faces up), widest just past its middle, with a midrib
    parts.push(role(tubePart({ name: `leaf ${++li}`, points: [b, m, e], up, radius: t => 0.006 + 0.08 * pow(sin(PI * min(1, 0.04 + t * 0.98)), 0.75) * (1 - 0.25 * t), section: a => 0.07 + 0.93 * abs(sin(a)), seed: 700 + li, far: false }), 'leaf'));
  }
}

// ---------------------------------------------------------------- shape
const W1 = {}, W2 = {}, W3 = {};
// hooked thorns on a cane, in its own terms: a lattice spiralling round it (golden angle), each thorn a sharp cone
// leaning back toward the root
function thorn(part, A) {
  if (A.cap > 0.3) return 0;
  const sp = part.thornSp, k0 = Math.round(A.s / sp), len = clamp(0.012 + 0.45 * A.r, 0.014, 0.034), rb = len * 0.42 + 0.004; let best = 0;
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    const sc = k * sp + (hashi(k, part.seed) - 0.5) * sp * 0.45, ac = k * 2.39996 + hashi(k, part.seed, 1) * 0.9;
    let da = ((A.a - ac) % TAU + TAU) % TAU; if (da > PI) da -= TAU;
    const dx = da * A.r, dy = A.s - sc, d = hypot(dx, dy * (dy > 0 ? 0.8 : 1.5)) / rb; // longer on the side toward the tip: hooked back
    if (d < 1) best = max(best, len * pow(1 - d, 2.1) * (0.75 + 0.5 * hashi(k, part.seed, 2)));
  }
  return best;
}
// the dome's tangle: canes criss-crossing (sharp ridges of noise in three slants), and leaves (small cells)
function tangle(p) {
  const r1 = 1 - abs(noise3(p[0] * 3.1 + p[1] * 1.2, p[1] * 1.4, p[2] * 3.1) * 2), r2 = 1 - abs(noise3(p[2] * 2.7 + 5, p[1] * 2.9 - p[0], p[0] * 1.3) * 2), r3 = 1 - abs(noise3(p[0] * 1.9 - p[2], p[1] * 3.6 + 2, p[2] * 2.1 + 9) * 2);
  return max(pow(r1, 6), pow(r2, 6), pow(r3, 6));
}
function displace(p, n, level, part, u, v) {
  if (part.role === 'mass') {
    // humps of bramble, and hollows between them
    const wx = 0.5 * fbm3(p[0] * 0.3 + 7, p[1] * 0.3, p[2] * 0.3, 2), wz = 0.5 * fbm3(p[0] * 0.3, p[1] * 0.3 + 3, p[2] * 0.3 + 5, 2);
    worley3((p[0] + wx) / 1.1, p[1] / 0.85, (p[2] + wz) / 1.1, W1, 11 + part.seed);
    let d = 0.22 * (0.5 - W1.f1) + 0.3 * fbm3(p[0] * 0.6 + wz, p[1] * 0.6, p[2] * 0.6 + wx, 4) - 0.05 * (1 - sst(0, 0.2, W1.f2 - W1.f1));
    worley3(p[0] / 0.34 + wx, p[1] / 0.3, p[2] / 0.34, W2, 17 + part.seed); d += 0.12 * (0.45 - W2.f1) * (0.5 + fbm3(p[0], p[1], p[2], 2));
    d -= 0.22 * sst(0.2, 0.6, noise3(p[0] * 0.8 + 2, p[1] * 0.8, p[2] * 0.8)); // deep pockets
    d *= sst(-0.3, 0.4, p[1]); // humps fade out into the ground
    if (level === 'mid') return d;
    d += 0.04 * tangle(p) - 0.025;
    // leaves: each a small facet tilted its own way (so the light scatters as it does off a bush, not a stone),
    // in two sizes; dark pockets between the clumps
    worley3(p[0] / 0.13, p[1] / 0.13, p[2] / 0.13, W2, 31);
    { const g0 = hashi(W2.id * 1e6, 1) - 0.5, g1 = hashi(W2.id * 1e6, 2) - 0.5, g2 = hashi(W2.id * 1e6, 3) - 0.5;
      d += 0.2 * clamp((p[0] / 0.13 - W2.cx) * g0 + (p[1] / 0.13 - W2.cy) * g1 + (p[2] / 0.13 - W2.cz) * g2, -0.6, 0.6) + 0.04 * sst(0.75, 0.25, W2.f1) - 0.03 * sst(0.85, 1.0, W2.f1 / (W2.f2 || 1)); }
    worley3(p[0] / 0.06 + 3, p[1] / 0.06, p[2] / 0.06, W3, 37);
    { const g0 = hashi(W3.id * 1e6, 4) - 0.5, g1 = hashi(W3.id * 1e6, 5) - 0.5, g2 = hashi(W3.id * 1e6, 6) - 0.5;
      d += 0.035 * clamp((p[0] / 0.06 + 3 - W3.cx) * g0 + (p[1] / 0.06 - W3.cy) * g1 + (p[2] / 0.06 - W3.cz) * g2, -0.6, 0.6); }
    d -= 0.12 * sst(0.55, 0.85, noise3(p[0] * 1.7 + 4, p[1] * 1.7, p[2] * 1.7) * 0.5 + 0.5);
    return d;
  }
  if (part.role === 'berry') { // round drupes in a cluster
    if (level === 'mid') return 0;
    worley3(p[0] / 0.032, p[1] / 0.032, p[2] / 0.032, W2, 41); return 0.012 * sst(0.9, 0.3, W2.f1) - 0.005;
  }
  if (part.role === 'leaf') { // veins pressed in, the edge toothed
    if (level === 'mid') return 0;
    const A = part.at(u, v); return -0.0015 * (1 - sst(0, 0.25, abs(sin(A.a)))) + 0.001 * noise3(p[0] * 60, p[1] * 60, p[2] * 60);
  }
  // canes: a slight wander along their length (mid); thorns, ribs and grain (hi)
  const A = part.at(u, v);
  let d = 0.12 * A.r * noise3(A.s * 1.3, part.seed, 0.5);
  if (level === 'mid') return d;
  d += thorn(part, A);
  d += A.r * 0.05 * cos(A.a * 5 + 0.3 * noise3(A.s * 2, part.seed, 3)) * (1 - A.cap); // canes are a little ribbed (five-sided)
  d += 0.0015 * noise3(A.a * A.r * 90, A.s * 14, part.seed);
  return d;
}

// ---------------------------------------------------------------- colour (set outright, linear: gain 1)
// in the night light the valley's oak bark is 0.02 (luminance), its rocks 0.10: the briar is a little darker than bark
const MAROON = [0.078, 0.03, 0.02], BROWN = [0.07, 0.04, 0.025], YOUNG = [0.095, 0.03, 0.026], BLOOM = [0.075, 0.062, 0.066], OLD = [0.07, 0.056, 0.048];
const THORNC = [0.17, 0.095, 0.06], THORNT = [0.28, 0.21, 0.14];
const _c = [0, 0, 0], _m = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'mass') { // the bramble photo, brought to luminance 0.02, its violet cast taken down a little
    triplanar(T.bramble, p, n, 2.4, 3, _c);
    const l = 0.75 + 0.5 * clamp(lum(_c) / lum(T.bramble.mean) - 1, -0.6, 0.6); // the photo's light and dark, gently
    worley3(p[0] / 0.13, p[1] / 0.13, p[2] / 0.13, W2, 31); // each leaf its own tone (the same cells as the relief)
    const tg = sst(0.35, 0.75, tangle(p)), leafT = 0.65 + 0.7 * W2.id, red = sst(0.25, 0.6, fbm3(p[0] * 0.5 + 9, p[1] * 0.5, p[2] * 0.5, 2)) * 0.5;
    let c = mix3([0.042, 0.092, 0.048], [0.08, 0.046, 0.038], red).map(x => x * leafT * l);
    c = mix3(c, [0.06, 0.024, 0.017], tg * 0.85);
    c = mix3(c, [c[0] * 0.4, c[1] * 0.4, c[2] * 0.45], clamp(s.cav * 0.7 + s.crev * 0.6));
    c = mix3(c, [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7], 1 - sst(0, 0.8, p[1])); // darker at the foot
    return { col: c, moss: 0 };
  }
  if (part.role === 'berry') {
    const ripe = hashi(part.seed, 9) > 0.25, hl = sst(0.003, 0.009, s.h);
    const c = ripe ? mix3([0.005, 0.0025, 0.007], [0.035, 0.016, 0.045], hl) : mix3([0.06, 0.008, 0.01], [0.12, 0.022, 0.022], hl);
    return { col: c, moss: 0 };
  }
  if (part.role === 'leaf') {
    const A = part.at(s.u, s.v); triplanar(T.leaves, p, n, 0.5, 3, _m);
    const l = lum(_m) / (lum(T.leaves.mean) || 1), red = hashi(part.seed, 3) < 0.25;
    let c = red ? [0.09, 0.026, 0.04] : [0.03, 0.085, 0.045];
    const rib = 1 - sst(0, 0.18, abs(sin(A.a))), under = n[1] < -0.2 ? 0.7 : 1;
    c = mix3(c, [c[0] * 1.7, c[1] * 1.5, c[2] * 1.3], rib * 0.6).map(x => x * (0.7 + 0.5 * l) * under);
    return { col: c, moss: 0 };
  }
  // canes: the black thorn bark photo laid along the cane, coloured red-brown; young wood toward the tips redder,
  // the old base greyer with a bloom, old dead canes grey-brown; thorns pale at their points
  const A = part.at(s.u, s.v);
  alongPhoto(T.bark, s.u, A.s, part.uLen, 0.16, _c);
  const l = lum(_c) / (lum(T.bark.mean) || 1);
  let c = mix3(MAROON, BROWN, 0.5 + 0.5 * noise3(A.s * 0.6, part.seed * 1.3, 2));
  c = mix3(c, YOUNG, sst(0.55, 0.95, A.t));
  c = mix3(c, BLOOM, (1 - sst(0.0, 0.25, A.t)) * 0.6);
  if (part.old) c = mix3(c, OLD, 0.8);
  c = c.map(x => x * (0.6 + 0.5 * l));
  const th = thorn(part, A), len = clamp(0.012 + 0.45 * A.r, 0.014, 0.034);
  if (th > 0.001) { const f = clamp(th / len); c = mix3(c, mix3(THORNC, THORNT, sst(0.4, 0.9, f)), sst(0.0, 0.25, f)); }
  c = c.map(x => x * (1 - 0.45 * s.cav));
  return { col: c, moss: 0 };
}

export default {
  title: 'Thicket (briar)',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 512 },
  budget: { near: 4000, far: 720 },
  minTris: { near: 12, far: 18 },
  maxEdge: { near: 0.9, far: 1.8 },
  uvTol: { near: 0.05, far: 0.2 },
  spacing: 0.008,                 // source model: 8 mm between points (thorns about 3 to 5 points across)
  voxel: 0.04, aoReach: 2.2, aoRays: 36,
  gain: 1,                        // paint() sets the colours outright
  photos: { bark: 'thorn_bark_black', bramble: 'thorn_bramble_ground', leaves: 'wick_leaf_canopy' },
  weight: p => p.role === 'mass' ? 0.22 : 1,
  parts, displace, paint,
};
