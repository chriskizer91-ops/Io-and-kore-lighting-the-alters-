// The reed bed (Bogmire Fen's kit, region 3): a stand of common reed at the edge of the black water. About 2.6 m across
// and 2.9 m tall: some fifty stems of uneven height rising from a mound of last year's broken, drowned stems, each
// with two or three long leaves arching out and drooping, the tallest carrying a soft drooping plume (purple-brown,
// paler at the tips). The stems are jointed (a ring every 15 to 25 cm), straw-coloured above and olive low down; the
// leaves grey-green, dry and tan at their tips. It stands in water up to about 0.3 m: everything below is wet and
// dark, with a pale scum line. Ground at y = 0. Round, so any side faces anywhere.
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, alongPhoto, norm, cross } from '../../../edges/bake/lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;

const WATER = 0.3;
const R = rng(5150), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- the mound of old broken stems at the foot
[[0, 0, 0.34, 1.25, 1.05], [0.9, -0.6, 0.26, 0.7, 0.55], [-0.85, 0.55, 0.28, 0.75, 0.6]].forEach(([x, z, h, a, b], i) =>
  parts.push(role(radialPart({ name: `mound ${i + 1}`, at: [x, 0, z], height: h, sink: 0.45, half: [a, b], round: 2.2, taper: [0.25, 0.25], warp: 0.22, slant: (R() - 0.5) * 0.2, yaw: R() * TAU, seed: 20 + i }), 'mound', { minTris: { near: 50, far: 20 } })));
for (const m of parts) { const k = 0.33; m.uLen *= k; m.vLen *= k; } // a third of the detail per metre the stems get

// ---------------------------------------------------------------- stems, leaves, plumes
let si = 0, li = 0, pi = 0;
const N = 42;
for (let k = 0; k < N; k++) {
  // stems crowd toward the middle; the tallest stand in the middle too
  const a = R() * TAU, r = 1.15 * sqrt(R()) * (0.35 + 0.65 * R()), x = cos(a) * r, z = sin(a) * r;
  const H = (1.75 + 1.15 * R()) * (1 - 0.25 * r / 1.15);
  const lean = 0.03 + 0.14 * (r / 1.15) + 0.05 * R(), az = a + (R() - 0.5) * 0.9;     // outer stems lean out
  const bend = 0.06 + 0.1 * R(), baz = az + (R() - 0.5) * 1.2;
  const pts = [];
  for (let j = 0; j <= 4; j++) { const t = j / 4, y = -0.35 + (H + 0.35) * t, o = sin(lean) * (y + 0.35) + bend * t * t * (H * 0.4);
    pts.push([x + cos(az) * sin(lean) * (y + 0.35) + cos(baz) * bend * t * t * H * 0.4, y, z + sin(az) * sin(lean) * (y + 0.35) + sin(baz) * bend * t * t * H * 0.4]); }
  const rb = 0.0075 + 0.0035 * R(), rt = rb * 0.5, joints = 0.15 + 0.1 * R();
  const stem = role(tubePart({ name: `stem ${++si}`, points: pts, radius: t => rb + (rt - rb) * t, ends: ['round', 0.4], seed: 100 + si, far: H > 2.15 }), 'stem', { minTris: { near: 8, far: 6 }, joints, H });
  parts.push(stem);
  // leaves: two or three, alternate, from 0.5 to 1.7 m up, arching out from the stem and drooping at the end
  const nl = 1 + (R() < 0.55 ? 1 : 0);
  for (let f = 0; f < nl; f++) {
    const t = clamp((0.5 + 0.45 * f + 0.25 * R()) / H, 0.15, 0.75), F = stem.curve.at(t, {}), side = (f % 2 ? 1 : -1) * (0.8 + 0.4 * R()) + a;
    const out = norm([cos(side), 0, sin(side)]), L = 0.45 + 0.3 * R(), up = 0.22 + 0.18 * R();
    const p0 = F.c, p1 = add3(add3(p0, out, L * 0.3), [0, up * L, 0]), p2 = add3(add3(p0, out, L * 0.65), [0, up * L * 0.9, 0]), p3 = add3(add3(p0, out, L), [0, up * L * 0.25 - 0.1, 0]);
    const w = 0.0065 + 0.003 * R();
    parts.push(role(tubePart({ name: `leaf ${++li}`, points: [p0, p1, p2, p3], up: [0, 1, 0], radius: q => w * (0.35 + 0.65 * sin(PI * min(1, 0.12 + q * 0.95))) , section: a2 => 0.1 + 0.9 * abs(sin(a2)), ends: ['round', 'round'], seed: 300 + li, far: false }), 'leaf', { minTris: { near: 8 } }));
  }
  // the plume: on most of the tall stems, a soft, silky head drooping to one side
  if (H > 1.9 && R() < 0.92) {
    const F = stem.curve.at(1, {}), droop = norm([cos(baz), 0, sin(baz)]), L = 0.3 + 0.12 * R(), rr = 0.038 + 0.014 * R();
    const q0 = F.c, q1 = add3(add3(q0, F.T, L * 0.35), droop, L * 0.12), q2 = add3(add3(q0, F.T, L * 0.55), droop, L * 0.45), q3 = add3(add3(q2, droop, L * 0.3), [0, -L * 0.3, 0]);
    parts.push(role(tubePart({ name: `plume ${++pi}`, points: [q0, q1, q2, q3], radius: q => rr * pow(sin(PI * min(1, 0.08 + q * 0.95)), 0.7) * (0.75 + 0.25 * (1 - q)), ends: ['round', 'round'], seed: 500 + pi, far: true }), 'plume', { minTris: { near: 10, far: 6 } }));
  }
}

// ---------------------------------------------------------------- shape
function sticks(p) { // old stems lying every way in the mound
  const r1 = 1 - abs(noise3(p[0] * 7 + p[1] * 2, p[1] * 3, p[2] * 7) * 2), r2 = 1 - abs(noise3(p[2] * 6 + 5, p[1] * 4 - p[0] * 2, p[0] * 3) * 2), r3 = 1 - abs(noise3(p[0] * 4 - p[2] * 3, p[1] * 8 + 2, p[2] * 5 + 9) * 2);
  return max(pow(r1, 6), pow(r2, 6), pow(r3, 6));
}
function displace(p, n, level, part, u, v) {
  if (part.role === 'mound') {
    let d = 0.06 * fbm3(p[0] * 1.2, p[1] * 1.2, p[2] * 1.2, 3) * sst(-0.3, 0.2, p[1]);
    if (level === 'mid') return d;
    return d + 0.035 * sticks(p) - 0.012 + 0.004 * fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 2);
  }
  const A = part.at(u, v);
  if (part.role === 'stem') {
    if (level === 'mid') return 0;
    // the joints: a ring every 15 to 25 cm, slightly swollen, with a dry sheath below it; fine ribs along the stem
    const s = A.s / part.joints, f = s - Math.floor(s), ring = pow(max(0, 1 - abs(f - 0.02) / 0.035), 2), sheath = sst(0.75, 0.98, f) * 0.3;
    return A.r * (0.22 * ring + 0.06 * sheath + 0.03 * cos(A.a * 14)) + 0.0002 * noise3(A.s * 40, A.a * 3, part.seed);
  }
  if (part.role === 'leaf') {
    if (level === 'mid') return 0;
    // a midrib down the middle, fine veins along it, the edge rippled
    const across = abs(sin(A.a));
    return A.r * (-0.06 * (1 - sst(0.0, 0.25, abs(cos(A.a)))) + 0.025 * cos(A.a * 18) * across) + 0.0005 * noise3(A.s * 25, A.a, part.seed);
  }
  // the plume: a silky, feathery mass of tiny spikelets, tufted and wispy
  if (level === 'mid') return A.r * 0.15 * noise3(A.s * 8, A.a, part.seed);
  const W = worley3(p[0] / 0.008, p[1] / 0.008, p[2] / 0.008, {}, 7);
  return A.r * (0.25 * fbm3(p[0] * 60, p[1] * 60, p[2] * 60, 3) + 0.35 * (1 - sst(0, 0.5, W.f1)) - 0.1 + 0.15 * noise3(A.s * 20, A.a * 2, part.seed));
}

// ---------------------------------------------------------------- colour (set outright, linear: gain 1)
const STRAW = [0.17, 0.135, 0.07], OLIVE = [0.075, 0.09, 0.035], LEAF = [0.06, 0.085, 0.045], TIP = [0.15, 0.12, 0.07];
const PLUME = [0.11, 0.06, 0.085], PLUME_T = [0.19, 0.14, 0.15], LITTER = [0.06, 0.05, 0.032], SCUM = [0.12, 0.12, 0.095];
const _c = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function water(c, y, p) {
  const h = y - WATER - 0.02 * noise3(p[0] * 3, 0, p[2] * 3);
  const wet = 1 - sst(-0.02, 0.12, h), scum = sst(-0.05, -0.01, h) * (1 - sst(0, 0.03, h));
  c = mix3(c, [c[0] * 0.35, c[1] * 0.38, c[2] * 0.4], wet);
  return mix3(c, SCUM, scum * 0.6);
}
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'mound') {
    triplanar(T.litter, p, n, 0.7, 3, _c);
    const l = clamp(lum(_c) / lum(T.litter.mean), 0.4, 1.7), st = sst(0.3, 0.8, sticks(p));
    let c = mix3([0.025, 0.022, 0.016], mix3(LITTER, STRAW, 0.35), st).map(x => x * l);
    c = c.map(x => x * (1 - 0.5 * s.cav));
    return { col: water(c, p[1], p), moss: 0 };
  }
  const A = part.at(s.u, s.v);
  if (part.role === 'stem') {
    alongPhoto(T.grass, s.u, A.s, part.uLen, 0.25, _c);
    const l = clamp(lum(_c) / lum(T.grass.mean), 0.5, 1.6), up = sst(0.2, 0.75, p[1] / part.H);
    let c = mix3(OLIVE, STRAW, up).map(x => x * (0.75 + 0.25 * l));
    const s2 = A.s / part.joints, f = s2 - Math.floor(s2);
    c = mix3(c, [c[0] * 0.55, c[1] * 0.5, c[2] * 0.45], pow(max(0, 1 - abs(f - 0.02) / 0.03), 2) * 0.8);  // dark joints
    c = mix3(c, [0.2, 0.17, 0.1], sst(0.75, 0.98, f) * 0.35 * up);                                          // the dry sheath
    return { col: water(c, p[1], p), moss: 0 };
  }
  if (part.role === 'leaf') {
    triplanar(T.grass, p, n, 0.4, 3, _c);
    const l = clamp(lum(_c) / lum(T.grass.mean), 0.5, 1.6), dry = sst(0.55, 0.95, A.t) * (0.6 + 0.4 * noise3(part.seed, 1, 2));
    let c = mix3(LEAF, TIP, dry).map(x => x * (0.8 + 0.2 * l));
    c = mix3(c, [c[0] * 1.25, c[1] * 1.2, c[2] * 1.1], 1 - sst(0, 0.2, abs(cos(A.a)))); // the paler midrib
    return { col: water(c, p[1], p), moss: 0 };
  }
  const f = 0.7 + 0.5 * noise3(p[0] * 80, p[1] * 80, p[2] * 80);
  const c = mix3(PLUME, PLUME_T, sst(0.35, 1.0, A.t) * 0.8 + 0.2 * (1 - s.cav)).map(x => x * f * (1 - 0.45 * s.cav));
  return { col: c, moss: 0 };
}

export default {
  title: 'Reed bed',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1000, far: 260 },
  minTris: { near: 6, far: 6 },
  maxEdge: { near: 1.3, far: 3 },
  uvTol: { near: 0.05, far: 0.2 },
  spacing: 0.003,                 // source model: 3 mm between points
  voxel: 0.025, aoReach: 1.6, aoRays: 36,
  gain: 1,
  photos: { grass: 'bogmire_bank_grass', litter: 'eldergrove_dead_bark' },
  weight: p => p.role === 'mound' ? 0.3 : p.role === 'stem' ? 0.8 : 1,
  parts, displace, paint,
};
