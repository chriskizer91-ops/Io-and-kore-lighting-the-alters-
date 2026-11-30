// Bulrushes (Bogmire Fen's kit, region 3): a clump of reedmace standing in the black water. About 1.4 m across and
// 2.1 m tall: some twenty long flat strap leaves, twisting a little as they rise and the outer ones arching over, and
// seven stalks each carrying the brown velvet head (a fat cigar of seed, 15 to 22 cm) with the thin dry spike above
// it. One head has burst and gone to fluff. The water reaches about 0.35 m up it: wet and dark below, a scum line.
// Ground at y = 0. Round.
import { radialPart, noise3, fbm3, worley3, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, alongPhoto, norm } from '../../../edges/bake/lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;

const WATER = 0.35;
const R = rng(2207), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// the crown under the water: a low mound of rhizomes and old leaf bases
parts.push(role(radialPart({ name: 'crown', at: [0, 0, 0], height: 0.22, sink: 0.4, half: [0.55, 0.48], round: 2.3, taper: [0.2, 0.2], warp: 0.12, seed: 3 }), 'crown', { minTris: { near: 50, far: 20 } }));
parts[0].uLen *= 0.4; parts[0].vLen *= 0.4;

// leaves: flat straps from the crown, rising, twisting a quarter turn, the outer ones arching out and over
let li = 0;
for (let k = 0; k < 20; k++) {
  const a = R() * TAU, r0 = 0.08 + 0.3 * sqrt(R()), x = cos(a) * r0, z = sin(a) * r0, H = 1.2 + 0.75 * R(), out = 0.15 + 0.5 * (r0 / 0.38) * R();
  const dir = [cos(a), 0, sin(a)], pts = [];
  for (let j = 0; j <= 5; j++) { const t = j / 5, y = -0.3 + (H + 0.3) * (t - out * 0.35 * t * t * t), o = out * H * pow(t, 2.2) * 0.75; pts.push([x + dir[0] * o, y, z + dir[2] * o]); }
  const w = 0.009 + 0.004 * R(), tw = (R() - 0.5) * 1.6;
  parts.push(role(tubePart({ name: `leaf ${++li}`, points: pts, up: [-sin(a), 0, cos(a)], radius: t => w * (1 - 0.75 * pow(t, 3)), section: (th, t) => 0.12 + 0.88 * abs(sin(th + tw * t)), ends: ['round', 'round'], seed: 100 + li, far: H > 1.5 }), 'leaf', { minTris: { near: 14, far: 6 }, H }));
}
// stalks and heads
let hi = 0;
for (let k = 0; k < 7; k++) {
  const a = R() * TAU, r0 = 0.05 + 0.18 * R(), x = cos(a) * r0, z = sin(a) * r0, H = 1.65 + 0.45 * R(), lean = 0.04 + 0.06 * R();
  const top = [x + cos(a) * lean * H, H, z + sin(a) * lean * H];
  const stalk = role(tubePart({ name: `stalk ${k + 1}`, points: [[x, -0.3, z], [x + cos(a) * lean * H * 0.4, H * 0.45, z + sin(a) * lean * H * 0.4], top], radius: t => 0.006 - 0.002 * t, ends: ['round', 0.5], seed: 300 + k }), 'stalk', { minTris: { near: 10, far: 6 } });
  parts.push(stalk);
  // the head sits on the stalk a little below its top: 15 to 22 cm, 1.4 to 1.8 cm round; one gone to fluff
  const F0 = stalk.curve.at(0.82, {}), F1 = stalk.curve.at(0.93, {}), L = 0.15 + 0.07 * R(), rr = 0.014 + 0.004 * R(), burst = k === 3;
  const h0 = F0.c, h1 = add3(F0.c, F0.T, L * 0.5), h2 = add3(F0.c, F0.T, L);
  parts.push(role(tubePart({ name: `head ${++hi}`, points: [h0, h1, h2], radius: t => rr * (burst ? 1.8 + 0.6 * sin(t * 9) : 1) * (0.85 + 0.15 * sin(PI * t)), ends: [0.55, 0.55], seed: 500 + hi }), burst ? 'fluff' : 'head', { minTris: { near: 16, far: 8 } }));
  // the spike above it
  const s0 = add3(h2, F1.T, 0.005), s1 = add3(h2, F1.T, 0.12 + 0.05 * R());
  parts.push(role(tubePart({ name: `spike ${hi}`, points: [s0, add3(s0, F1.T, 0.06), s1], radius: t => 0.0025 * (1 - 0.7 * t), ends: ['round', 'round'], seed: 600 + hi, far: false }), 'spike', { minTris: { near: 6 } }));
}

function displace(p, n, level, part, u, v) {
  if (part.role === 'crown') { const d = 0.04 * fbm3(p[0] * 3, p[1] * 3, p[2] * 3, 3); if (level === 'mid') return d; return d + 0.01 * fbm3(p[0] * 25, p[1] * 25, p[2] * 25, 2) + 0.012 * (1 - abs(noise3(p[0] * 6, p[1] * 2, p[2] * 6) * 2)); }
  const A = part.at(u, v);
  if (level === 'mid') return 0;
  if (part.role === 'leaf') return A.r * (0.05 * cos(A.a * 24) - 0.08 * (1 - sst(0, 0.3, abs(cos(A.a))))) + 0.0003 * noise3(A.s * 30, A.a, part.seed);
  if (part.role === 'head') { // velvet: a dense pile, faint bands, worn patches
    const W = worley3(p[0] / 0.003, p[1] / 0.003, p[2] / 0.003, {}, 11);
    return A.r * (0.06 * (1 - W.f1) + 0.04 * sin(A.s * 120 + noise3(A.a, A.s * 9, 2) * 3) * 0.3 + 0.05 * fbm3(p[0] * 90, p[1] * 90, p[2] * 90, 2));
  }
  if (part.role === 'fluff') return A.r * (0.35 * fbm3(p[0] * 70, p[1] * 70, p[2] * 70, 3) + 0.25 * (1 - sst(0, 0.5, worley3(p[0] / 0.006, p[1] / 0.006, p[2] / 0.006, {}, 4).f1)) - 0.1);
  return A.r * 0.04 * cos(A.a * 10);
}

const GREEN = [0.06, 0.085, 0.038], DRY = [0.15, 0.125, 0.07], HEAD = [0.075, 0.042, 0.022], HEAD_L = [0.11, 0.065, 0.035], FLUFF = [0.2, 0.18, 0.16], SPIKE = [0.13, 0.1, 0.06], SCUM = [0.12, 0.12, 0.095];
const _c = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function water(c, y, p) {
  const h = y - WATER - 0.02 * noise3(p[0] * 3, 0, p[2] * 3), wet = 1 - sst(-0.02, 0.12, h), scum = sst(-0.05, -0.01, h) * (1 - sst(0, 0.03, h));
  c = mix3(c, [c[0] * 0.35, c[1] * 0.38, c[2] * 0.4], wet); return mix3(c, SCUM, scum * 0.6);
}
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'crown') { triplanar(T.litter, p, n, 0.5, 3, _c); const l = clamp(lum(_c) / lum(T.litter.mean), 0.4, 1.7); return { col: water([0.04 * l, 0.035 * l, 0.022 * l], p[1], p), moss: 0 }; }
  const A = part.at(s.u, s.v);
  if (part.role === 'leaf') {
    alongPhoto(T.grass, s.u, A.s, part.uLen, 0.3, _c);
    const l = clamp(lum(_c) / lum(T.grass.mean), 0.5, 1.6), dry = sst(0.7, 1.0, A.t) * (0.4 + 0.6 * abs(noise3(part.seed, 3, 1)));
    let c = mix3(GREEN, DRY, dry).map(x => x * (0.75 + 0.3 * l));
    c = c.map(x => x * (0.9 + 0.12 * cos(A.a * 24)));                                           // the long veins
    return { col: water(c, p[1], p), moss: 0 };
  }
  if (part.role === 'head') { const f = 0.8 + 0.35 * noise3(p[0] * 60, p[1] * 60, p[2] * 60); return { col: mix3(HEAD, HEAD_L, sst(0.3, 0.9, 1 - s.cav) * 0.6).map(x => x * f * (1 - 0.4 * s.cav)), moss: 0 }; }
  if (part.role === 'fluff') { const f = 0.75 + 0.4 * noise3(p[0] * 90, p[1] * 90, p[2] * 90); return { col: mix3(HEAD_L, FLUFF, sst(0.2, 0.8, 1 - s.cav)).map(x => x * f), moss: 0 }; }
  if (part.role === 'spike') return { col: SPIKE, moss: 0 };
  alongPhoto(T.grass, s.u, A.s, part.uLen, 0.3, _c);
  const l = clamp(lum(_c) / lum(T.grass.mean), 0.5, 1.6);
  return { col: water(mix3(GREEN, DRY, sst(0.5, 1.0, p[1] / 2.1) * 0.6).map(x => x * (0.8 + 0.25 * l)), p[1], p), moss: 0 };
}

export default {
  title: 'Bulrushes',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1100, far: 200 },
  minTris: { near: 6, far: 6 },
  maxEdge: { near: 0.5, far: 1.2 },
  uvTol: { near: 0.04, far: 0.18 },
  spacing: 0.0025,
  voxel: 0.02, aoReach: 1.2, aoRays: 36,
  gain: 1,
  photos: { grass: 'bogmire_bank_grass', litter: 'eldergrove_dead_bark' },
  weight: p => p.role === 'crown' ? 0.3 : p.role === 'head' || p.role === 'fluff' ? 1.6 : 1,
  parts, displace, paint,
};
