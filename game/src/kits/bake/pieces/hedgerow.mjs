// A hedgerow (Harvest Downs' kit, region 6): 10 m of the old field hedge, hawthorn and blackthorn left uncut for two
// hundred and fifty years and grown out into a tall, lumpy bank of thorn, about 2.4 m high and 1.8 m through, with
// the old laid stems showing low down where the leaves have thinned, a few young shoots sticking out of the top, and
// red haws in the leaves. Lies along x (the hedge line), centred, ground at y = 0; pieces stand end to end along a
// field's side, so its ends are rounded off and overlap the next.
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, alongPhoto, barkRelief, norm } from '../../../edges/bake/lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;

const R = rng(8383), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);

// ---------------------------------------------------------------- the leafy masses, overlapping along the line
const NL = 9;
for (let k = 0; k < NL; k++) {
  const x = -5.2 + 10.4 * (k + 0.5) / NL + (R() - 0.5) * 0.4, H = 1.9 + 0.7 * R(), w = 0.75 + 0.25 * R();
  parts.push(role(radialPart({ name: `thorn ${k + 1}`, at: [x, 0.15, (R() - 0.5) * 0.25], height: H, sink: 0.35, half: [0.85 + 0.25 * R(), w], round: 2.3, taper: [0.15, 0.25], warp: 0.35, slant: (R() - 0.5) * 0.3, yaw: (R() - 0.5) * 0.3, lean: [(R() - 0.5) * 0.12, (R() - 0.5) * 0.1], seed: 10 + k }), 'leaves', { minTris: { near: 120, far: 24 }, H }));
}
// ---------------------------------------------------------------- the old laid stems, low down, and young shoots
for (let k = 0; k < 7; k++) {
  const x = -4.6 + 9.2 * k / 6 + (R() - 0.5) * 0.6, z = (R() < 0.5 ? -1 : 1) * (0.55 + 0.2 * R()), lay = (R() < 0.5 ? 1 : -1);
  const pts = [[x, -0.1, z * 0.6], [x + lay * 0.5, 0.45, z], [x + lay * 1.3, 0.75, z * 1.05], [x + lay * 2.0, 1.1, z * 0.9]];
  parts.push(role(tubePart({ name: `stem ${k + 1}`, points: pts, radius: t => 0.05 * (1 - 0.55 * t), ends: [0.4, 'round'], seed: 100 + k, far: false }), 'stem', { minTris: { near: 24 } }));
}
for (let k = 0; k < 6; k++) {
  const x = -4.3 + 8.6 * R(), a = (R() - 0.5) * 0.8, b = (R() - 0.5) * 0.8, y0 = 1.9 + 0.4 * R(), L = 0.6 + 0.5 * R();
  const pts = [[x, y0 - 0.4, (R() - 0.5) * 0.5], [x + a * L * 0.4, y0 + L * 0.5, b * L * 0.3], [x + a * L, y0 + L, b * L]];
  parts.push(role(tubePart({ name: `shoot ${k + 1}`, points: pts, radius: t => 0.012 * (1 - 0.7 * t), ends: [0.4, 'round'], seed: 200 + k, far: false }), 'shoot', { minTris: { near: 10 } }));
}

// ---------------------------------------------------------------- shape
const W1 = {}, W2 = {};
function displace(p, n, level, part, u, v) {
  if (part.role === 'leaves') {
    // lumps of growth, then sprays of leaves, then single leaves and the gaps between them
    let d = 0.22 * fbm3(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, 3) * sst(-0.2, 0.4, p[1]);
    worley3(p[0] / 0.38, p[1] / 0.38, p[2] / 0.38, W1, 21); d += 0.12 * (0.55 - W1.f1);
    if (level === 'mid') return d;
    worley3(p[0] / 0.09, p[1] / 0.09, p[2] / 0.09, W2, 31); d += 0.05 * (0.6 - W2.f1) - 0.06 * (1 - sst(0, 0.12, W2.f2 - W2.f1));
    return d + 0.012 * pow(1 - abs(noise3(p[0] * 30, p[1] * 30, p[2] * 30) * 2), 4) + 0.004 * noise3(p[0] * 90, p[1] * 90, p[2] * 90);
  }
  if (level === 'mid') return 0;
  const A = part.at(u, v), x = A.a * A.r;
  return 0.006 * barkRelief(x, A.s, 0.03, part.seed) + 0.0015 * noise3(x * 60, A.s * 20, part.seed);
}

// ---------------------------------------------------------------- colour (set outright, linear)
const LEAF = [0.035, 0.06, 0.03], LEAF_L = [0.06, 0.09, 0.04], LEAF_Y = [0.09, 0.085, 0.035], HAW = [0.3, 0.025, 0.02], BARK = [0.05, 0.045, 0.045], SHADE = [0.012, 0.016, 0.012];
const _c = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'leaves') {
    triplanar(T.leaf, p, n, 0.9, 4, _c); const l = clamp(lum(_c) / lum(T.leaf.mean), 0.3, 2);
    worley3(p[0] / 0.09, p[1] / 0.09, p[2] / 0.09, W2, 31);
    let c = mix3(mix3(LEAF, LEAF_L, sst(0.8, 1.5, l)), LEAF_Y, 0.35 * sst(0.3, 0.8, noise3(p[0] * 0.4, p[1] * 0.4, p[2] * 0.4 + 6))).map(x => x * (0.6 + 0.5 * l));
    c = mix3(c, SHADE, 0.75 * s.cav + 0.5 * s.crev + 0.4 * (1 - sst(0, 0.12, W2.f2 - W2.f1)));
    // red haws, in little clusters on the outside
    if (hashi(W2.id * 1e6, 7) > 0.93 && W2.f1 < 0.25 && s.ao > 0.5) c = mix3(c, HAW, sst(0.25, 0.1, W2.f1));
    return { col: c, moss: 0 };
  }
  const A = part.at(s.u, s.v); alongPhoto(T.bark, s.u, A.s, part.uLen, 0.2, _c); const l = clamp(lum(_c) / lum(T.bark.mean), 0.4, 1.8);
  let c = BARK.map(x => x * (0.7 + 0.35 * l) * (1 - 0.5 * s.cav));
  if (part.role === 'stem') c = mix3(c, [0.05, 0.075, 0.035], 0.6 * sst(0.1, 0.6, fbm3(p[0], p[1], p[2], 2) + 0.2) * sst(0, 0.5, n[1]));   // moss on the old stems
  return { col: c, moss: 0 };
}

export default {
  title: 'Hedgerow',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1800, far: 260 },
  minTris: { near: 10, far: 10 },
  maxEdge: { near: 1.4, far: 4 },
  uvTol: { near: 0.06, far: 0.25 },
  spacing: 0.009,
  voxel: 0.05, aoReach: 1.6, aoRays: 36,
  gain: 1,
  photos: { leaf: 'wick_leaf_canopy', bark: 'thorn_bark_black' },
  weight: p => p.role === 'leaves' ? 1 : 0.6,
  parts, displace, paint,
};
