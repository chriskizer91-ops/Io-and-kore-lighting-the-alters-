// The fallen pine (Northwood's kit, region 5): an old pine down across the needles for longer than anyone can say,
// snapped at the foot, its stump still standing (splintered, about 1.4 m), the trunk lying away from it in two lengths
// where it broke again when it hit the ground, the second length lying a little askew; its bark sloughed off in sheets
// to grey wood along the top, the underside sunk into the needles, thick moss over the top, bracket fungi on the side,
// and two dead branches still on it. About 14 m long. Ground at y = 0; lies along x, the stump at -x.
import { noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, columnPart, alongPhoto, barkRelief, norm } from '../../../edges/bake/lib_wood.mjs';
import { radialPart } from '../../../edges/bake/lib.mjs';
const { sin, cos, PI, abs, max, min, pow } = Math;

const R = rng(1515), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const ragged = (seed, r) => a => r * (0.3 + 1.7 * max(0, noise3(cos(a) * 1.7 + seed, sin(a) * 1.7, seed * 0.3)) + 1.2 * pow(max(0, noise3(cos(a) * 5 + seed, sin(a) * 5, 2)), 2));
// the stump, splintered at the top
parts.push(role(columnPart({ name: 'stump', at: [-6.6, 0, 0], bottom: 0.8, seed: 1, radius: (a, y) => (0.52 + 0.35 * pow(max(0, 1 - y / 0.9), 2) * (1 + 0.4 * max(0, cos(a * 5 + 1)))) * (1 + 0.05 * noise3(cos(a) * 3, y, sin(a) * 3)),
  top: a => 1.0 + 0.5 * max(0, noise3(cos(a) * 2, sin(a) * 2, 1)) + 0.6 * pow(max(0, cos(a - 0.4)), 8), topIn: (a, q) => 1.0 + 0.3 * (1 - q) }), 'stump', { minTris: { near: 260, far: 50 } }));
// the two lengths of trunk
const L1 = tubePart({ name: 'trunk 1', points: [[-5.9, 0.45, 0.25], [-3.2, 0.42, 0.35], [-0.4, 0.38, 0.4]], up: [0, 1, 0], radius: t => 0.5 - 0.05 * t, ends: [0.35, 0.3], split: ragged(2.1, 0.35), seed: 2 });
const L2 = tubePart({ name: 'trunk 2', points: [[0.1, 0.34, 0.75], [3.4, 0.3, 1.25], [7.2, 0.24, 1.9]], up: [0, 1, 0], radius: t => 0.44 - 0.16 * t, ends: [0.3, 0.2], split: ragged(3.7, 0.4), seed: 3 });
parts.push(role(L1, 'log', { minTris: { near: 420, far: 70 } }), role(L2, 'log', { minTris: { near: 420, far: 70 } }));
// dead branches, and bracket fungi on the side
for (let k = 0; k < 4; k++) { const T = k < 2 ? L1 : L2, t = 0.3 + 0.4 * R(), F = T.curve.at(t, {}), az = (k % 2 ? 1 : -1) * (0.5 + R() * 0.8);
  const dir = norm(add3([0, cos(az), sin(az)], F.T, 0.3)), L = 0.5 + R() * (k === 1 ? 1.8 : 0.7), r0 = 0.05 + R() * 0.04;
  parts.push(role(tubePart({ name: `branch ${k + 1}`, points: [F.c, add3(F.c, dir, T.radius(t) + L * 0.5), add3(add3(F.c, dir, T.radius(t) + L), [0, -0.1, 0])], radius: q => r0 * (1 - 0.5 * q), ends: ['round', 0.3], split: ragged(k * 4 + 9, r0 * 0.5), seed: 10 + k, far: L > 1 }), 'stub', { minTris: { near: 20, far: 8 } })); }
for (let k = 0; k < 5; k++) { const T = k < 2 ? L1 : L2, t = 0.25 + 0.5 * R(), F = T.curve.at(t, {}), side = R() < 0.5 ? -1 : 1, c = add3(F.c, [0, -0.05 + 0.1 * R(), side * T.radius(t) * 0.95]);
  parts.push(role(radialPart({ name: `bracket ${k + 1}`, at: c, height: 0.05, sink: 0.03, half: [0.12 + 0.06 * R(), 0.09], round: 2.2, taper: [0.2, 0.4], warp: 0.01, lean: [side * 0.15, 0], yaw: R() * 0.4, seed: 30 + k }), 'fungus', { minTris: { near: 12, far: 4 } })); }

const W1 = {};
const peeled = (A, seed) => sst(0.05, 0.22, noise3(A.a * 0.8, A.s * 0.3, seed * 1.1) + 0.25 * cos(A.a));  // bark gone mostly along the top
function displace(p, n, level, part, u, v) {
  if (part.role === 'fungus') return level === 'mid' ? 0 : 0.006 * sin(Math.hypot(...part.local(p[0], p[1], p[2])) * 90) + 0.002 * noise3(p[0] * 60, p[1] * 60, p[2] * 60);
  const A = part.at(u, v);
  if (part.role === 'stump') {
    let d = 0.03 * noise3(A.a * 3, A.y * 2, 1); if (level === 'mid') return d;
    if (!A.side) return d + 0.05 * pow(1 - abs(noise3(A.a * 8, A.q * 3, 2) * 2), 4) + 0.01 * noise3(p[0] * 20, p[1] * 20, p[2] * 20);
    return d + 0.022 * barkRelief(A.a * A.r, A.y, 0.07, 1) + 0.003 * noise3(p[0] * 50, p[1] * 50, p[2] * 50);
  }
  let d = 0.05 * A.r * noise3(A.s * 0.6, part.seed, 0.5) - 0.12 * A.r * sst(-0.2, -0.7, cos(A.a));   // the underside sunk flat into the needles
  if (level === 'mid') return d;
  if (A.cap > 0.4) return d + 0.015 * pow(1 - abs(noise3(p[0] * 9, p[1] * 9, p[2] * 9) * 2), 6);
  const x = A.a * A.r, pe = peeled(A, part.seed), k = part.role === 'log' ? 1 : 0.5;
  d += k * (1 - pe) * (0.024 * barkRelief(x, A.s, 0.07, part.seed) + 0.012) - pe * 0.008;
  worley3(x / 0.12, A.s / 0.2, part.seed, W1, 8); d -= k * (1 - pe) * 0.012 * (1 - sst(0, 0.04, W1.f2 - W1.f1));
  d -= pe * 0.01 * pow(1 - abs(noise3(x * 18, A.s * 1.5, part.seed) * 2), 8);                     // the grey wood's deep cracks
  return d + 0.002 * noise3(x * 90, A.s * 30, part.seed + 2);
}
const BARK = [0.05, 0.035, 0.03], BARKL = [0.08, 0.06, 0.05], BARE = [0.12, 0.112, 0.1], ROT = [0.07, 0.05, 0.035], MOSSC = [0.028, 0.07, 0.032], MOSSL = [0.055, 0.1, 0.045], FUNG = [0.17, 0.11, 0.06], FUNG2 = [0.26, 0.22, 0.16];
const _c = [0, 0, 0], _m = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'fungus') { const L = part.local(p[0], p[1], p[2]), r = Math.hypot(L[0], L[2]); return { col: mix3(FUNG, FUNG2, sst(0.06, 0.16, r) * 0.7 + 0.3 * (0.5 + 0.5 * sin(r * 90))).map(x => x * (1 - 0.4 * s.cav)), moss: 0 }; }
  const A = part.at(s.u, s.v), s_ = part.role === 'stump' ? A.y : A.s;
  alongPhoto(T.bark, s.u, s_, part.uLen, 0.7, _c);
  const l = clamp(lum(_c) / lum(T.bark.mean), 0.3, 2), pe = part.role === 'stump' ? (A.side ? 0.1 : 1) : peeled(A, part.seed);
  let c = mix3(mix3(BARK, BARKL, sst(0.9, 1.5, l)).map(x => x * (0.6 + 0.45 * l)), BARE.map(x => x * (0.75 + 0.3 * l)), pe * 0.9);
  if ((A.cap > 0.2 && part.role !== 'stub') || (part.role === 'stump' && !A.side)) c = mix3(c, ROT, 0.7);   // broken ends: old rotten wood
  c = c.map(x => x * (1 - 0.5 * s.cav) * (1 - 0.35 * s.crev));
  const mn = fbm3(p[0] * 0.4, p[1] * 0.4, p[2] * 0.4, 3);
  const mo = clamp(sst(-0.25, 0.5, n[1]) * sst(-0.45, 0.1, mn) * (part.role === 'stub' ? 0.4 : 1) * (1 - pe * 0.3) + (1 - sst(0, 0.3, p[1])) * 0.5);
  triplanar(T.moss, p, [0, 1, 0], 1.6, 4, _m); const ml = clamp(lum(_m) / lum(T.moss.mean), 0.4, 1.7);
  return { col: mix3(c, mix3(MOSSC, MOSSL, sst(0.9, 1.4, ml)).map(x => x * ml), mo * 0.93), moss: 0 };
}
export default {
  title: 'Fallen pine',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1800, far: 300 },
  minTris: { near: 12, far: 8 },
  maxEdge: { near: 1.4, far: 5 },
  uvTol: { near: 0.06, far: 0.25 },
  spacing: 0.011,
  voxel: 0.05, aoReach: 2.5, aoRays: 40,
  gain: 1,
  photos: { bark: 'shared_bark_pine', moss: 'thorn_moss_ground' },
  parts, displace, paint,
};
