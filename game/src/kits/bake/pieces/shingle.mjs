// Shingle (the Stormwall's kit, region 7): a bank of storm beach in a cove, about 7 m along and 4.5 m deep, piled by the
// waves into a low ridge with a step at its seaward foot: rounded grey and dark stones from fist-sized to head-sized,
// smaller and more tightly packed down the slope, bigger cobbles thrown up on the crest; a grey driftwood log bleached
// by the salt lying along the crest with a tangle of kelp and wrack along the strandline below it. Front (-z) faces the
// sea; ground y = 0 at the bank's landward foot.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex } from '../../../edges/bake/lib.mjs';
import { tubePart, alongPhoto, barkRelief } from '../../../edges/bake/lib_wood.mjs';
import { grainOf, grainAt } from '../../../edges/bake/lib_stone.mjs';
const { sin, cos, abs, max, min, pow, sqrt } = Math;

const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const PARTS = [
  role(radialPart({ name: 'bank', at: [0, 0, 0], height: 0.75, sink: 0.6, half: [3.6, 2.3], round: 2.4, taper: [0.15, 0.3], warp: 0.25, slant: -0.05, yaw: 0.05, seed: 3 }), 'bank', { minTris: { near: 500, far: 90 } }),
  role(radialPart({ name: 'crest stones', at: [0.4, 0.45, 0.4], height: 0.35, sink: 0.25, half: [2.8, 0.8], round: 2.2, taper: [0.2, 0.2], warp: 0.12, yaw: -0.05, seed: 4 }), 'crest', { minTris: { near: 160, far: 30 } }),
  role(tubePart({ name: 'driftwood', points: [[-2.4, 0.85, 0.75], [-0.6, 0.92, 0.55], [1.4, 0.86, 0.8], [2.6, 0.76, 1.05]], up: [0, 1, 0], radius: t => 0.17 - 0.06 * t, ends: [0.4, 0.3], seed: 5 }), 'wood', { minTris: { near: 120, far: 20 } }),
  role(radialPart({ name: 'wrack', at: [0, 0.1, -1.55], height: 0.08, sink: 0.12, half: [3.2, 0.32], round: 2.2, taper: [0.1, 0.1], warp: 0.22, yaw: 0.04, seed: 6 }), 'wrack', { minTris: { near: 60, far: 12 } }),
];
PARTS.forEach((p, i) => { p.index = i; });
const W1 = {}, W2 = {};
// the stones: cellular noise in 3-D; smaller down the seaward slope (z < 0), bigger on the crest
const size = p => (p[2] < 0 ? 0.07 + 0.05 * sst(-2.2, 0, p[2]) : 0.12) * (1 + 0.6 * sst(0.4, 0.9, p[1]));
function stones(p, out) { const r = size(p); return worley3(p[0] / r, p[1] / (r * 0.8), p[2] / r, out, 17); }
function displace(p, n, level, part, u, v) {
  if (part.role === 'wood') {
    if (level === 'mid') return 0; const A = part.at(u, v);
    return 0.01 * barkRelief(A.a * A.r, A.s, 0.06, 5) * 0.4 - 0.008 * pow(1 - abs(noise3(A.a * 4, A.s * 1.2, 5) * 2), 10) + 0.002 * noise3(A.s * 50, A.a * 5, 5);
  }
  if (part.role === 'wrack') return level === 'mid' ? 0 : 0.03 * pow(1 - abs(noise3(p[0] * 5, p[1] * 5, p[2] * 9) * 2), 3) + 0.01 * fbm3(p[0] * 15, p[1] * 15, p[2] * 15, 2);
  let d = 0.06 * fbm3(p[0] * 0.6, 0, p[2] * 0.6, 2) - 0.12 * sst(-1.3, -1.9, p[2]) * sst(0.4, 0.1, p[1]);   // the step at the foot
  if (level === 'mid') return d;
  stones(p, W1); const r = size(p), gap = W1.f2 - W1.f1;
  d += r * (0.55 * sqrt(clamp(1 - W1.f1 * W1.f1 * 1.6)) - 0.35) - r * 0.25 * (1 - sst(0, 0.15, gap));
  return d + 0.0015 * noise3(p[0] * 80, p[1] * 80, p[2] * 80);
}
const STONE = [0.11, 0.11, 0.11], DARK = [0.04, 0.042, 0.045], PALE = [0.22, 0.21, 0.2], WETS = [0.03, 0.032, 0.034], DRIFT = [0.2, 0.19, 0.17], WRACK = [0.03, 0.035, 0.012], WRACK2 = [0.06, 0.045, 0.012];
let GR = null; const _c = [0, 0, 0];
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  if (!GR) GR = grainOf(T.stone, 8);
  const { p, n, part } = s;
  if (part.role === 'wood') { const A = part.at(s.u, s.v); alongPhoto(T.wood, s.u, A.s, part.uLen, 0.5, _c); const l = clamp(lumOf(_c) / lumOf(T.wood.mean), 0.4, 1.8); return { col: DRIFT.map(x => x * (0.6 + 0.45 * l) * (1 - 0.6 * s.cav)), moss: 0 }; }
  if (part.role === 'wrack') return { col: mix3(WRACK, WRACK2, sst(0.3, 0.7, noise3(p[0] * 3, 1, p[2] * 3))).map(x => x * (1 - 0.4 * s.cav)), moss: 0 };
  stones(p, W1); const id = W1.id, g = 0.6 + 0.4 * min(1.8, grainAt(GR, p, n, 0.6));
  let c = hashi(id * 1e6, 1) < 0.25 ? DARK : hashi(id * 1e6, 2) < 0.2 ? PALE : STONE; c = c.map(x => x * (0.75 + 0.5 * hashi(id * 1e6, 3)) * g);
  if (hashi(id * 1e6, 4) > 0.9) c = mix3(c, [0.16, 0.12, 0.09], 0.6);                         // the odd warm stone
  c = mix3(c, WETS, (1 - sst(-1.8, -1.0, p[2])) * 0.7);                                         // wet below the strandline
  return { col: c.map(x => x * (1 - 0.7 * s.cav) * (1 - 0.4 * s.crev)), moss: 0 };
}
export default {
  title: 'Shingle bank',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1100, far: 160 },
  maxEdge: { near: 1.6, far: 5 },
  uvTol: { near: 0.08, far: 0.3 },
  spacing: 0.0065,
  voxel: 0.04, aoReach: 1.2, aoRays: 32,
  rockLuminance: 0.1,
  detail: { photo: 'wilds_boulder_stone', tile: 0.6, size: 256 },
  photos: { stone: 'wilds_boulder_stone', wood: 'eldergrove_dead_bark' },
  parts: PARTS, displace, paint,
};
