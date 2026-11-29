// The deadfall (wall kit piece `deadfall`): Northwood (chapter V) and Mirrormere's slopes. A great pine blown down:
// its trunk about 11.5 m long lying along x, a little sunk into the ground, its top snapped off ragged; broken
// branch stubs along it and two dead branches fallen beside it; its root plate torn up on end at the -x end, about
// 4 m across, earth and stones on its face, roots sticking out of it all round. Moss over the top of the log.
// Ground at y = 0. Lies along x; wallkit turns it to the region's middle as it does every piece.
import { noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, TAU } from '../lib.mjs';
import { tubePart, discPart, alongPhoto, barkRelief, norm, cross } from '../lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow } = Math;

const R = rng(9090), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const ragged = (seed, r) => a => r * (0.3 + 1.7 * max(0, noise3(cos(a) * 1.7 + seed, sin(a) * 1.7, seed * 0.3)) + 1.0 * pow(max(0, noise3(cos(a) * 4 + seed, sin(a) * 4, 2)), 2));

// ---------------------------------------------------------------- the trunk
const PLATE_C = [-5.45, 0.85, 0.05];
const TR = tubePart({ name: 'log', points: [[-5.35, 0.85, 0.05], [-3.2, 0.72, 0.1], [0, 0.6, 0.25], [3.2, 0.5, 0.42], [6.1, 0.42, 0.5]], up: [0, 1, 0],
  radius: t => 0.68 - 0.3 * t + 0.22 * (1 - sst(0, 0.1, t)), ends: ['round', 0.25], split: ragged(3.3, 0.5), seed: 1 });
parts.push(role(TR, 'log', { minTris: { near: 500, far: 90 } }));
// ---------------------------------------------------------------- the root plate, up on end, and its roots
const PLATE = discPart({ name: 'root plate', at: PLATE_C, axis: norm([-1, 0.12, 0.05]), up: [0, 1, 0], seed: 2,
  radius: a => 2.1 * (1 + 0.22 * noise3(cos(a) * 1.3, sin(a) * 1.3, 4) + 0.1 * noise3(cos(a) * 4, sin(a) * 4, 7)) * (1 - 0.15 * max(0, -cos(a))),
  thick: (a, q) => 0.75 + 0.75 * (1 - q * q) + 0.25 * noise3(cos(a) * 2, sin(a) * 2, q * 2 + 3) * q });
parts.push(role(PLATE, 'plate', { minTris: { near: 300, far: 60 } }));
for (let k = 0; k < 18; k++) { // roots: out of the rim and the face, bent, snapped, hanging
  const a = k / 18 * TAU + (R() - 0.5) * 0.4, onFace = k % 3 === 0, rr = PLATE.radius(a) * (onFace ? 0.4 + R() * 0.3 : 0.9), across = [PLATE.Y[0] * cos(a) + PLATE.Z[0] * sin(a), PLATE.Y[1] * cos(a) + PLATE.Z[1] * sin(a), PLATE.Y[2] * cos(a) + PLATE.Z[2] * sin(a)];
  const p0 = add3(add3(PLATE_C, across, rr * 0.8), PLATE.axis, onFace ? 0.3 : 0), out = norm(add3(across, PLATE.axis, onFace ? 1.2 : 0.35 + R() * 0.3)), L = 0.8 + R() * 1.6, r0 = 0.05 + R() * 0.09;
  const p1 = add3(add3(p0, out, L * 0.5), [(R() - 0.5) * 0.3, -0.12 * L, (R() - 0.5) * 0.3]), p2 = add3(add3(p0, out, L * 0.8), [(R() - 0.5) * 0.4, -0.6 * L, (R() - 0.5) * 0.4]);
  parts.push(role(tubePart({ name: `root ${k + 1}`, points: [p0, p1, p2], radius: t => r0 * (1 - 0.6 * t), ends: ['round', 0.3], split: ragged(k * 2.7 + 20, r0 * 0.4), seed: 20 + k, far: r0 > 0.11 }), 'root', { minTris: { near: 18, far: 10 } }));
}
// ---------------------------------------------------------------- branch stubs, and two dead branches fallen beside it
for (let k = 0; k < 8; k++) {
  const t = 0.2 + k / 8 * 0.72 + (R() - 0.5) * 0.06, F = TR.curve.at(t, {}), az = (k % 2 ? 1 : -1) * (0.7 + R() * 0.9); // round the log, from the top
  const dir = norm(add3(add3([0, cos(az), 0], [0, 0, sin(az)]), F.T, 0.25 + R() * 0.3)), L = (k % 3 === 0 ? 0.6 : 0.15) + R() * 0.8, r0 = 0.06 + R() * 0.09;
  const p0 = F.c, p2 = add3(p0, dir, TR.radius(t) + L);
  parts.push(role(tubePart({ name: `stub ${k + 1}`, points: [p0, add3(add3(p0, dir, TR.radius(t) * 0.8 + L * 0.5), [0, 0.04, 0]), p2], radius: q => r0 * (1 - 0.35 * q) + r0 * 0.4 * (1 - sst(0, 0.5, q)), ends: ['round', 0.25], split: ragged(k * 4.1 + 40, r0 * 0.5), seed: 40 + k, far: L > 0.8 }), 'stub', { minTris: { near: 24, far: 10 } }));
}
for (const [x, z, a, L] of [[1.2, 0.9, 0.5, 2.8], [-1.6, -0.9, 2.6, 2.3]]) {
  const d = [cos(a), 0, sin(a)], p0 = [x, 0.55, z], p1 = add3(p0, d, L * 0.5), p2 = add3(p0, d, L);
  parts.push(role(tubePart({ name: `branch ${x > 0 ? 1 : 2}`, points: [p0, [p1[0], 0.18, p1[2]], [p2[0], 0.06, p2[2]]], radius: q => 0.1 * (1 - 0.55 * q), ends: [0.3, 0.3], split: ragged(x * 3, 0.04), seed: 60 + (x > 0 ? 1 : 2), far: false }), 'stub', { minTris: { near: 30 } }));
}

// ---------------------------------------------------------------- shape
const W1 = {};
const peeled = (A, seed) => sst(0.18, 0.32, noise3(A.a * 0.8, A.s * 0.35, seed * 1.1)); // bark fallen away
function displace(p, n, level, part, u, v) {
  const A = part.at(u, v);
  if (part.role === 'plate') {
    if (A.face === 1 || (A.face === 0 && A.x > 0)) { // the torn face: earth in clods, stones, root ends
      worley3(p[0] / 0.35, p[1] / 0.35, p[2] / 0.35, W1, 3);
      worley3(p[0] / 0.7, p[1] / 0.7, p[2] / 0.7, W1, 3);
      let d = 0.3 * (0.5 - W1.f1) + 0.2 * fbm3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, 3);
      if (level === 'mid') return d;
      worley3(p[0] / 0.12, p[1] / 0.12, p[2] / 0.12, W1, 5); d += 0.04 * sst(0.75, 0.35, W1.f1) * (W1.id > 0.9 ? 1 : 0); // stones
      return d + 0.02 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3) + 0.03 * pow(1 - abs(noise3(p[0] * 3, p[1] * 3, p[2] * 3) * 2), 10); // root threads
    }
    // the back, toward the log: the roots' flare, earth caught in it
    const d = 0.22 * fbm3(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, 3);
    return level === 'mid' ? d : d + 0.025 * pow(1 - abs(noise3(A.a * 3, A.q * 4, 2) * 2), 6) + 0.008 * noise3(p[0] * 20, p[1] * 20, p[2] * 20);
  }
  // wood: pine bark in plates, gone in patches to grey cracked wood
  let d = 0.06 * A.r * noise3(A.s * 0.8, part.seed, 0.5);
  if (level === 'mid') return d;
  if (A.cap > 0.4) return d + 0.01 * noise3(p[0] * 20, p[1] * 20, p[2] * 20);
  const x = A.a * A.r, pe = peeled(A, part.seed), k = part.role === 'log' ? 1 : 0.5;
  d += k * (1 - pe) * (0.022 * barkRelief(x, A.s, 0.07, part.seed) + 0.01) - pe * 0.006;
  worley3(x / 0.12, A.s / 0.2, part.seed, W1, 8); d -= k * (1 - pe) * 0.012 * (1 - sst(0, 0.04, W1.f2 - W1.f1)); // between the plates
  d -= pe * 0.006 * pow(1 - abs(noise3(x * 20, A.s * 2, part.seed) * 2), 8); // cracks along the bare grain
  return d + 0.002 * noise3(x * 90, A.s * 30, part.seed + 2);
}

// ---------------------------------------------------------------- colour (set outright, linear: gain 1)
const BARK = [0.052, 0.04, 0.034], BARKL = [0.08, 0.066, 0.055], BARE = [0.12, 0.112, 0.1], EARTH = [0.034, 0.026, 0.02], STONE = [0.058, 0.056, 0.058], MOSSC = [0.03, 0.068, 0.034], MOSSL = [0.05, 0.095, 0.045];
const _c = [0, 0, 0], _m = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function mossOn(c, p, n, s, T, amount) {
  triplanar(T.moss, p, [0, 1, 0], 1.6, 4, _m); const ml = clamp(lum(_m) / lum(T.moss.mean), 0.4, 1.7);
  return mix3(c, mix3(MOSSC, MOSSL, sst(0.9, 1.4, ml)).map(x => x * ml), clamp(amount) * 0.92);
}
function paint(s, T) {
  const { p, n, part } = s, A = part.at(s.u, s.v);
  if (part.role === 'plate') {
    const front = A.face === 1 || (A.face === 0 && A.x > 0);
    triplanar(T.earth, p, n, 1.2, 3, _c); const l = clamp(lum(_c) / lum(T.earth.mean), 0.4, 1.8);
    worley3(p[0] / 0.12, p[1] / 0.12, p[2] / 0.12, W1, 5);
    let c = EARTH.map(x => x * l);
    if (front && W1.id > 0.9) c = mix3(c, STONE.map(x => x * (0.7 + 0.6 * hashi(W1.id * 1e6, 9))), sst(0.7, 0.45, W1.f1));
    if (!front) c = mix3(c, BARK, 0.4);
    c = c.map(x => x * (1 - 0.5 * s.cav) * (1 - 0.4 * s.crev));
    const mo = (front ? 0.3 : 0.6) * sst(0.3, 0.8, n[1]) * sst(-0.1, 0.3, fbm3(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7, 3));
    return { col: mossOn(c, p, n, s, T, mo), moss: 0 };
  }
  alongPhoto(T.bark, s.u, A.s, part.uLen, part.role === 'log' ? 0.7 : 0.35, _c);
  const l = clamp(lum(_c) / lum(T.bark.mean), 0.3, 2), pe = peeled(A, part.seed);
  let c = mix3(mix3(BARK, BARKL, sst(0.9, 1.5, l)).map(x => x * (0.6 + 0.45 * l)), BARE.map(x => x * (0.8 + 0.3 * l)), pe * 0.85);
  if (A.end === 1 && A.cap > 0.2 && part.role !== 'root') c = mix3(c, [0.14, 0.125, 0.105], sst(0.2, 0.7, A.cap)); // snapped ends: pale torn wood
  c = c.map(x => x * (1 - 0.5 * s.cav) * (1 - 0.35 * s.crev));
  // moss: thick over the top of the log, thinner down its sides, in patches; little on the stubs
  const mn = fbm3(p[0] * 0.45, p[1] * 0.45, p[2] * 0.45, 3);
  const mo = sst(-0.05, 0.6, n[1]) * sst(-0.35, 0.15, mn) * (part.role === 'log' ? 1 : 0.45) * (1 - pe * 0.6);
  return { col: mossOn(c, p, n, s, T, mo), moss: 0 };
}

export default {
  title: 'Deadfall',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 2400, far: 400 },
  minTris: { near: 12, far: 10 },
  maxEdge: { near: 1.4, far: 5 },
  uvTol: { near: 0.06, far: 0.25 },
  spacing: 0.01,
  voxel: 0.05, aoReach: 2.5, aoRays: 40,
  gain: 1,
  photos: { bark: 'shared_bark_pine', moss: 'thorn_moss_ground', earth: 'bogmire_bank_grass' },
  parts, displace, paint,
};
