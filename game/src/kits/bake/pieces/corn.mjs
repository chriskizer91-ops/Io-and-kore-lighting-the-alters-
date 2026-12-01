// Old corn (Harvest Downs' kit, region 6): a stand of maize left standing so long it has gone to straw. About 2.8 m
// across: nine stalks 2.1 to 2.8 m tall (taller than a witch), jointed every 20 to 30 cm, each with long strap leaves
// curling out and hanging broken, a dry tassel at the top, and one or two ears in their papery husks hanging off the
// stalk, a few husks split to show the grey-gold kernels. Two stalks have snapped and lean on the others. The ground
// is a mat of fallen leaves. Grey-gold and bleached, darker at the joints, the husks paler. Ground at y = 0.
import { radialPart, noise3, fbm3, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, alongPhoto, norm, cross } from '../../../edges/bake/lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;

const R = rng(7272), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

parts.push(role(radialPart({ name: 'leaf mat', at: [0, 0, 0], height: 0.06, sink: 0.25, half: [1.45, 1.4], round: 2.4, taper: [0.1, 0.1], warp: 0.12, yaw: 0.9, seed: 4 }), 'mat', { minTris: { near: 40, far: 16 } }));
parts[0].uLen *= 0.35; parts[0].vLen *= 0.35;

const NS = 9;
for (let k = 0; k < NS; k++) {
  const a = k / NS * TAU + R() * 0.6, r = 0.25 + 0.95 * sqrt(R()), x = cos(a) * r, z = sin(a) * r;
  const snapped = k === 2 || k === 6, H = 2.1 + 0.7 * R(), az = R() * TAU, lean = snapped ? 0.5 + 0.25 * R() : 0.03 + 0.06 * R();
  const pts = []; for (let j = 0; j <= 5; j++) { const t = j / 5, y = -0.08 + (H + 0.08) * t * (snapped ? 1 - 0.15 * t : 1), o = sin(lean) * y * (snapped ? t : 1); pts.push([x + cos(az) * o, y * cos(lean * (snapped ? t : 0.3)), z + sin(az) * o]); }
  const rb = 0.014 + 0.005 * R(), joint = 0.2 + 0.1 * R();
  const st = role(tubePart({ name: `stalk ${k + 1}`, points: pts, radius: t => rb * (1 - 0.5 * t) + rb * 0.25 * (1 - sst(0, 0.08, t)), ends: [0.5, 0.35], seed: 100 + k, far: true }), 'stalk', { minTris: { near: 16, far: 8 }, joint, H });
  parts.push(st);
  // leaves: one at most joints, alternate, long and strap-like, arching out then hanging; the high ones shorter
  const nl = 5 + Math.floor(R() * 3);
  for (let f = 0; f < nl; f++) {
    const t = 0.12 + 0.72 * (f + 0.3 * R()) / nl, F = st.curve.at(t, {}), side = az + (f % 2 ? PI : 0) + (R() - 0.5) * 0.8, out = norm([cos(side), 0.1, sin(side)]);
    const L = (0.65 + 0.35 * R()) * (1 - 0.45 * t), broke = R() < 0.35, droop = 0.25 + 0.5 * R();
    const p1 = add3(add3(F.c, out, L * 0.25), [0, L * 0.22, 0]), p2 = add3(add3(F.c, out, L * 0.6), [0, L * 0.12, 0]), p3 = add3(add3(F.c, out, L * (broke ? 0.7 : 0.9)), [0, -L * droop, 0]);
    const w = 0.03 + 0.015 * R();
    parts.push(role(tubePart({ name: `leaf ${k + 1}.${f + 1}`, points: [F.c, p1, p2, p3], up: [0, 1, 0], radius: q => w * (0.35 + 0.65 * sin(PI * min(1, 0.2 + q * 0.85))) * (broke && q > 0.85 ? 0.6 : 1), section: a2 => 0.05 + 0.95 * abs(sin(a2)), ends: ['round', broke ? 0.3 : 'round'], seed: 300 + k * 10 + f, far: f % 2 === 0 }), 'leaf', { minTris: { near: 8, far: 4 }, curl: R() }));
  }
  // the tassel at the top: a few dry branches
  const T0 = st.curve.at(1, {});
  for (let b = 0; b < 4; b++) { const aa = b / 4 * TAU + R(), d = norm(add3([cos(aa), 0, sin(aa)], [0, 1.4, 0])), L = 0.18 + 0.1 * R();
    parts.push(role(tubePart({ name: `tassel ${k + 1}.${b + 1}`, points: [T0.c, add3(T0.c, d, L * 0.5), add3(add3(T0.c, d, L), [0, -0.06, 0])], radius: q => 0.0025 * (1 - 0.6 * q), ends: ['round', 'round'], seed: 600 + k * 4 + b, far: false }), 'tassel', { minTris: { near: 4 } })); }
  // ears in their husks, hanging off the stalk halfway up
  const ne = snapped ? 0 : 1 + (R() < 0.35 ? 1 : 0);
  for (let e = 0; e < ne; e++) {
    const t = 0.42 + 0.12 * e + 0.06 * R(), F = st.curve.at(t, {}), side = az + PI * 0.5 + e * PI, out = norm([cos(side), -0.9, sin(side)]), L = 0.18 + 0.05 * R();
    const q0 = add3(F.c, [cos(side), 0, sin(side)], rb * 1.2), q1 = add3(q0, out, L * 0.5), q2 = add3(q0, out, L);
    parts.push(role(tubePart({ name: `ear ${k + 1}.${e + 1}`, points: [q0, q1, q2], radius: q => 0.026 * pow(sin(PI * min(1, 0.12 + q * 0.92)), 0.6), ends: ['round', 'round'], seed: 800 + k * 2 + e, far: true }), 'ear', { minTris: { near: 20, far: 8 }, split: R() < 0.6 }));
  }
}

// ---------------------------------------------------------------- shape
function displace(p, n, level, part, u, v) {
  if (part.role === 'mat') {
    if (level === 'mid') return 0.02 * fbm3(p[0] * 2, 0, p[2] * 2, 2);
    const r1 = 1 - abs(noise3(p[0] * 5 + p[2] * 2, 0, p[2] * 4) * 2), r2 = 1 - abs(noise3(p[2] * 5 - p[0] * 2, 5, p[0] * 4) * 2);
    return 0.015 * max(pow(r1, 5), pow(r2, 5)) + 0.004 * fbm3(p[0] * 20, p[1] * 20, p[2] * 20, 2);
  }
  const A = part.at(u, v);
  if (part.role === 'stalk') {
    if (level === 'mid') return 0;
    const s = A.s / part.joint, f = s - Math.floor(s), ring = pow(max(0, 1 - abs(f - 0.03) / 0.05), 2);
    return A.r * (0.18 * ring + 0.03 * cos(A.a * 12) - 0.05 * sst(0.85, 1, f)) + 0.0003 * noise3(A.s * 30, A.a * 3, part.seed);
  }
  if (part.role === 'leaf') {
    if (level === 'mid') return A.r * 0.25 * sin(A.a) * part.curl;                                  // curled along its length
    const across = abs(sin(A.a));
    return A.r * (-0.05 * (1 - sst(0, 0.2, abs(cos(A.a)))) + 0.03 * cos(A.a * 22) * across + 0.08 * sst(0.6, 1, A.t) * noise3(A.s * 20, A.a * 3, part.seed)) + 0.0006 * noise3(A.s * 50, A.a, part.seed);
  }
  if (part.role === 'ear') {
    if (level === 'mid') return 0;
    // husk leaves wrapped round it, ribbed; where split, the kernels in rows
    const hk = 0.5 + 0.5 * cos(A.a * 3 + A.s * 6), open = part.split && cos(A.a) > 0.5 && A.t > 0.25;
    if (open) { const row = (A.a * 16 / TAU) % 1, col = (A.s / 0.009) % 1; return A.r * (-0.12 + 0.12 * sin(PI * row) * sin(PI * col)); }
    return A.r * (0.08 * hk + 0.02 * cos(A.a * 40)) + 0.0006 * noise3(A.s * 80, A.a * 4, part.seed);
  }
  return 0;
}

// ---------------------------------------------------------------- colour (set outright, linear)
const STALK = [0.15, 0.125, 0.07], STALK_D = [0.08, 0.065, 0.04], LEAF = [0.16, 0.14, 0.09], LEAF_G = [0.11, 0.1, 0.06], HUSK = [0.24, 0.21, 0.14], KERNEL = [0.2, 0.15, 0.06], MAT = [0.08, 0.065, 0.04];
const _c = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'mat') { triplanar(T.straw, p, n, 0.6, 3, _c); const l = clamp(lum(_c) / lum(T.straw.mean), 0.4, 1.8); return { col: MAT.map(x => x * l * (1 - 0.5 * s.cav)), moss: 0 }; }
  const A = part.at(s.u, s.v); alongPhoto(T.straw, s.u, A.s, part.uLen, 0.25, _c);
  const l = clamp(lum(_c) / lum(T.straw.mean), 0.5, 1.6), dk = 1 - 0.45 * s.cav;
  if (part.role === 'stalk') {
    const f = (A.s / part.joint) % 1; let c = mix3(STALK, STALK_D, pow(max(0, 1 - abs(f - 0.03) / 0.04), 2) * 0.8 + 0.25 * (1 - sst(0, 0.3, p[1])));
    return { col: c.map(x => x * (0.8 + 0.25 * l) * dk), moss: 0 };
  }
  if (part.role === 'leaf') { const c = mix3(LEAF_G, LEAF, sst(0.1, 0.6, A.t) * 0.7 + 0.3 * (0.5 + 0.5 * noise3(part.seed, 2, 3))); return { col: c.map(x => x * (0.75 + 0.3 * l) * dk), moss: 0 }; }
  if (part.role === 'ear') { const open = part.split && cos(A.a) > 0.5 && A.t > 0.25; return { col: (open ? KERNEL : HUSK).map(x => x * (0.8 + 0.25 * l) * dk), moss: 0 }; }
  return { col: STALK.map(x => x * 1.2 * dk), moss: 0 };
}

export default {
  title: 'Old corn',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1500, far: 300 },
  minTris: { near: 4, far: 4 },
  maxEdge: { near: 1.2, far: 3 },
  uvTol: { near: 0.05, far: 0.2 },
  spacing: 0.0035,
  voxel: 0.03, aoReach: 1.8, aoRays: 32,
  gain: 1,
  photos: { straw: 'bogmire_bank_grass' },
  weight: p => p.role === 'mat' ? 0.25 : 1,
  parts, displace, paint,
};
