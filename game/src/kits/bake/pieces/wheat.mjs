// Wild wheat (Harvest Downs' kit, region 6): a patch of the harvest nobody brought in, self-sown for two hundred and
// fifty years. About 3.4 m across: some ninety stalks 0.85 to 1.25 m tall on a mat of last year's fallen straw, each
// stalk jointed (two or three swollen nodes) with a dry leaf hanging from a node, an ear at its top (spikelets in two
// rows up the ear, the beard of awns drawn in the colour), a few stalks lodged (bent over by the rain); poppies and
// cornflowers standing through it. Gold going grey, the ears paler than the straw, the stalks greener low down.
// Ground at y = 0. Round, so patches can stand touching in any turn and the field reads as one.
import { radialPart, noise3, fbm3, worley3, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, alongPhoto, norm } from '../../../edges/bake/lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;

const R = rng(6161), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- the straw mat underfoot
parts.push(role(radialPart({ name: 'straw mat', at: [0, 0, 0], height: 0.02, sink: 0.3, half: [1.75, 1.7], round: 2.6, taper: [0.1, 0.1], warp: 0.12, yaw: 0.4, seed: 3 }), 'mat', { minTris: { near: 40, far: 16 } }));
parts[0].uLen *= 0.3; parts[0].vLen *= 0.3;

// ---------------------------------------------------------------- stalks, ears, leaves
const N = 150;
for (let k = 0; k < N; k++) {
  const a = R() * TAU, r = 1.6 * sqrt(R()), x = cos(a) * r, z = sin(a) * r;
  const lodged = R() < 0.1, H = (0.85 + 0.4 * R()) * (lodged ? 0.8 : 1);
  const lean = 0.04 + 0.1 * R(), az = R() * TAU, bend = lodged ? 0.55 + 0.3 * R() : 0.04 + 0.08 * R();
  const pts = [];
  for (let j = 0; j <= 4; j++) { const t = j / 4, y = -0.05 + (H + 0.05) * t * (1 - (lodged ? 0.45 * t * t : 0)), o = sin(lean) * y + bend * t * t * H * 0.5;
    pts.push([x + cos(az) * o, y, z + sin(az) * o]); }
  const rb = 0.0042 + 0.0015 * R();
  const st = role(tubePart({ name: `stalk ${k + 1}`, points: pts, radius: t => rb * (1 - 0.3 * t), ends: ['round', 0.5], seed: 100 + k, far: k % 3 === 0 }), 'stalk', { minTris: { near: 3, far: 3 }, H, nodes: [0.25 + 0.08 * R(), 0.5 + 0.08 * R(), 0.72 + 0.05 * R()] });
  parts.push(st);
  // the ear: straight on from the stalk's top, a little nodding
  const F = st.curve.at(1, {}), nod = norm(add3(F.T, [cos(az), -0.6, sin(az)], 0.35 * R())), L = 0.11 + 0.04 * R(), rr = 0.011 + 0.003 * R();
  const e0 = add3(F.c, F.T, -0.004), e1 = add3(e0, nod, L * 0.5), e2 = add3(e0, nod, L);
  parts.push(role(tubePart({ name: `ear ${k + 1}`, points: [e0, e1, e2], radius: q => rr * pow(sin(PI * min(1, 0.1 + q * 0.95)), 0.45), ends: ['round', 'round'], seed: 300 + k, far: k % 2 === 0 }), 'ear', { minTris: { near: 6, far: 4 }, L }));
  // one dry leaf from the lowest node, hanging
  if (R() < 0.4) {
    const n0 = st.curve.at(st.nodes[0], {}), side = R() * TAU, out = norm([cos(side), 0, sin(side)]), LL = 0.16 + 0.1 * R();
    const p1 = add3(add3(n0.c, out, LL * 0.4), [0, 0.04, 0]), p2 = add3(add3(n0.c, out, LL * 0.75), [0, -0.02, 0]), p3 = add3(add3(n0.c, out, LL), [0, -0.12, 0]);
    const w = 0.0045 + 0.002 * R();
    parts.push(role(tubePart({ name: `leaf ${k + 1}`, points: [n0.c, p1, p2, p3], up: [0, 1, 0], radius: q => w * (0.3 + 0.7 * sin(PI * min(1, 0.15 + q * 0.9))), section: a2 => 0.12 + 0.88 * abs(sin(a2)), ends: ['round', 'round'], seed: 500 + k, far: false }), 'leaf', { minTris: { near: 4 } }));
  }
}
// ---------------------------------------------------------------- poppies and cornflowers
const FLOW = [];
for (let k = 0; k < 11; k++) {
  const poppy = k < 6, a = R() * TAU, r = 1.45 * sqrt(R()), x = cos(a) * r, z = sin(a) * r, H = poppy ? 0.55 + 0.3 * R() : 0.5 + 0.25 * R(), az = R() * TAU;
  const pts = [[x, -0.04, z], [x + cos(az) * 0.03, H * 0.5, z + sin(az) * 0.03], [x + cos(az) * 0.07, H, z + sin(az) * 0.07]];
  const sm = role(tubePart({ name: `${poppy ? 'poppy' : 'cornflower'} stem ${k + 1}`, points: pts, radius: t => 0.0018 * (1 - 0.3 * t), ends: ['round', 0.5], seed: 700 + k, far: false }), 'fstem', { minTris: { near: 4 } });
  parts.push(sm);
  const top = pts[2], fr = poppy ? 0.034 + 0.01 * R() : 0.017 + 0.005 * R();
  const head = role(radialPart({ name: `${poppy ? 'poppy' : 'cornflower'} ${k + 1}`, at: [top[0], top[1] - 0.006, top[2]], height: poppy ? 0.03 : 0.022, sink: 0.012, half: [fr, fr * 0.95], round: 2.2, taper: [poppy ? -0.6 : -0.3, poppy ? -0.6 : -0.3], warp: 0.004, yaw: R() * TAU, lean: [(R() - 0.5) * 0.5, (R() - 0.5) * 0.5], seed: 800 + k }), poppy ? 'poppy' : 'cornflower', { minTris: { near: 8, far: 6 }, top: top[1], fr });
  parts.push(head); FLOW.push(head);
}

// ---------------------------------------------------------------- shape
function displace(p, n, level, part, u, v) {
  if (part.role === 'mat') {
    if (level === 'mid') return 0.02 * fbm3(p[0] * 2, 0, p[2] * 2, 2);
    // fallen straws lying every way
    const r1 = 1 - abs(noise3(p[0] * 14 + p[2] * 3, 0, p[2] * 9) * 2), r2 = 1 - abs(noise3(p[2] * 13 - p[0] * 4, 5, p[0] * 8) * 2);
    return 0.012 * max(pow(r1, 8), pow(r2, 8)) + 0.006 * fbm3(p[0] * 20, p[1] * 20, p[2] * 20, 2);
  }
  if (level === 'mid') return 0;
  if (part.role === 'stalk') {
    const A = part.at(u, v); let d = 0;
    for (const t0 of part.nodes) d += 0.35 * pow(max(0, 1 - abs(A.t - t0) / 0.02), 2);             // the swollen nodes
    return A.r * (d + 0.04 * cos(A.a * 10)) + 0.00008 * noise3(A.s * 60, A.a * 3, part.seed);
  }
  if (part.role === 'ear') {
    // spikelets in two rows up the ear, alternating, each a plump grain under its glume
    const A = part.at(u, v), n_ = 11, f = A.s / (part.L / n_), k = Math.floor(f), row = k % 2 ? 1 : -1, w = f - k;
    const face = pow(max(0, cos(A.a - row * PI / 2)), 1.5), bump = sin(PI * clamp(w)) * face;
    return A.r * (0.45 * bump - 0.15 * (1 - face) + 0.05 * noise3(A.s * 200, A.a * 4, part.seed));
  }
  if (part.role === 'leaf') { const A = part.at(u, v); return A.r * (0.03 * cos(A.a * 14)) + 0.0002 * noise3(A.s * 40, A.a, part.seed); }
  if (part.role === 'fstem') return 0;
  // flower heads: the poppy's four crumpled petals round a dark boss; the cornflower's ragged ring of florets
  const L = part.local(p[0], p[1], p[2]), ang = Math.atan2(L[2], L[0]);
  if (part.role === 'poppy') return part.fr * (0.18 * cos(ang * 4) + 0.12 * fbm3(p[0] * 120, p[1] * 120, p[2] * 120, 2));
  return part.fr * (0.3 * pow(abs(cos(ang * 6)), 3) + 0.1 * noise3(p[0] * 300, p[1] * 300, p[2] * 300));
}

// ---------------------------------------------------------------- colour (set outright, linear)
const STRAW = [0.26, 0.18, 0.06], STRAW_G = [0.1, 0.105, 0.045], GREY = [0.15, 0.14, 0.11], EAR = [0.32, 0.22, 0.07], AWN = [0.38, 0.28, 0.12];
const LEAF = [0.13, 0.11, 0.06], MAT = [0.1, 0.08, 0.042], POPPY = [0.42, 0.03, 0.02], POPPY_D = [0.03, 0.015, 0.02], CORN = [0.07, 0.11, 0.4];
const _c = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const age = (seed) => 0.08 + 0.3 * (0.5 + 0.5 * noise3(seed * 0.37, 1.1, 2.3));    // how far each stalk has greyed
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'mat') {
    triplanar(T.straw, p, n, 0.5, 3, _c); const l = clamp(lum(_c) / lum(T.straw.mean), 0.4, 1.8);
    return { col: mix3(MAT, [0.03, 0.025, 0.018], 0.5 * s.cav).map(x => x * l), moss: 0 };
  }
  if (part.role === 'stalk' || part.role === 'fstem') {
    const A = part.at(s.u, s.v); alongPhoto(T.straw, s.u, A.s, part.uLen, 0.2, _c);
    const l = clamp(lum(_c) / lum(T.straw.mean), 0.5, 1.6), up = sst(0.05, 0.45, p[1]);
    let c = part.role === 'fstem' ? [0.05, 0.08, 0.035] : mix3(mix3(STRAW_G, STRAW, up), GREY, age(part.seed) * up);
    if (part.nodes) for (const t0 of part.nodes) c = mix3(c, c.map(x => x * 0.6), pow(max(0, 1 - abs(A.t - t0) / 0.015), 2));
    return { col: c.map(x => x * (0.75 + 0.25 * l) * (1 - 0.4 * s.cav)), moss: 0 };
  }
  if (part.role === 'ear') {
    const A = part.at(s.u, s.v), awn = 0.5 + 0.5 * noise3(p[0] * 400, p[1] * 400, p[2] * 400);
    let c = mix3(mix3(EAR, AWN, awn * 0.6), GREY, age(part.seed) * 0.6).map(x => x * (1 - 0.55 * s.cav));
    return { col: c, moss: 0 };
  }
  if (part.role === 'leaf') { triplanar(T.straw, p, n, 0.3, 3, _c); const l = clamp(lum(_c) / lum(T.straw.mean), 0.5, 1.6); return { col: LEAF.map(x => x * (0.8 + 0.25 * l)), moss: 0 }; }
  const L = part.local(p[0], p[1], p[2]), rr = Math.hypot(L[0], L[2]) / part.fr;
  if (part.role === 'poppy') return { col: mix3(POPPY_D, mix3(POPPY, [0.5, 0.08, 0.04], 0.4 * noise3(p[0] * 200, p[1] * 200, 1)), sst(0.18, 0.4, rr)).map(x => x * (1 - 0.3 * s.cav)), moss: 0 };
  return { col: mix3([0.04, 0.03, 0.05], CORN, sst(0.15, 0.35, rr)), moss: 0 };
}

export default {
  title: 'Wild wheat',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 2200, far: 400 },
  minTris: { near: 4, far: 4 },
  maxEdge: { near: 1.2, far: 3 },
  uvTol: { near: 0.05, far: 0.2 },
  spacing: 0.0026,
  voxel: 0.02, aoReach: 1.2, aoRays: 32,
  gain: 1,
  photos: { straw: 'bogmire_bank_grass' },
  weight: p => p.role === 'mat' ? 0.25 : p.role === 'ear' ? 1.6 : 1,
  parts, displace, paint,
};
