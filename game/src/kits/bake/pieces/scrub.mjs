// The desert scrub (the Red Mesas' and the Glass Desert's kit, regions 9 and 10): a creosote-like bush of the dry
// country, about 1.9 m across and 1.3 m tall: some twenty grey, crooked woody stems fanning up and out from a low
// mound of drifted sand, forking near their tips, each carrying clusters of small dark olive leaves (a few dead and
// bare); dead twigs and a fallen stem in the sand round its foot. Round, so any side faces anywhere. Ground at y = 0.
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, barkRelief, alongPhoto } from '../../../edges/bake/lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;
const R = rng(7070), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
// the sand mound
parts.push(role(radialPart({ name: 'mound', at: [0, 0, 0], height: 0.2, sink: 0.3, half: [0.8, 0.72], round: 2, taper: [0.3, 0.3], warp: 0.15, seed: 1 }), 'sand', { minTris: { near: 120, far: 24 } }));
// stems, forking; leaf clusters at the ends
const tips = [];
for (let k = 0; k < 19; k++) {
  const a = k / 19 * TAU + (R() - 0.5) * 0.5, r0 = 0.08 + 0.18 * R(), lean = 0.35 + 0.45 * R(), H = 0.75 + 0.55 * R();
  const p0 = [cos(a) * r0, -0.15, sin(a) * r0], p1 = [cos(a) * (r0 + lean * 0.35 * H), H * 0.45, sin(a) * (r0 + lean * 0.35 * H)], b = a + (R() - 0.5) * 0.6;
  const p2 = [cos(b) * (r0 + lean * 0.75 * H) + (R() - 0.5) * 0.1, H * 0.85, sin(b) * (r0 + lean * 0.75 * H) + (R() - 0.5) * 0.1];
  const rb = 0.018 + 0.012 * R();
  parts.push(role(tubePart({ name: `stem ${k + 1}`, points: [p0, [p0[0] * 0.5 + p1[0] * 0.5 + (R() - 0.5) * 0.06, p1[1] * 0.5, p0[2] * 0.5 + p1[2] * 0.5], p1, p2], radius: t => rb * (1 - 0.6 * t), ends: ['round', 0.5], seed: 10 + k }), 'wood', { minTris: { near: 14, far: 4 }, far: k % 2 === 0 }));
  tips.push(p2);
  if (R() < 0.7) { const c = a + (R() - 0.5) * 1.4, p3 = [p1[0] + cos(c) * 0.3 * H, p1[1] + 0.3 * H, p1[2] + sin(c) * 0.3 * H];
    parts.push(role(tubePart({ name: `fork ${k + 1}`, points: [p1, [p1[0] * 0.5 + p3[0] * 0.5, p1[1] * 0.5 + p3[1] * 0.5 + 0.04, p1[2] * 0.5 + p3[2] * 0.5], p3], radius: t => rb * 0.5 * (1 - 0.5 * t), ends: [0.5, 0.5], seed: 40 + k }), 'wood', { minTris: { near: 8, far: 0 }, far: false }));
    tips.push(p3); }
}
// leaf clusters: knobbly little clumps at the tips (a few left bare: dead)
tips.forEach((p, i) => { if (hashi(i, 3) < 0.12) return; const s = 0.1 + 0.09 * hashi(i, 4);
  parts.push(role(radialPart({ name: `leaves ${i + 1}`, at: [p[0], p[1] - s * 0.6, p[2]], height: s * 1.5, sink: 0.0, half: [s * 1.2, s * 1.05], round: 2, taper: [0.1, 0.1], warp: s * 0.3, yaw: hashi(i, 5) * TAU, seed: 60 + i }), 'leaf', { minTris: { near: 30, far: 6 } })); });
// dead twigs and a fallen stem round the foot
for (let i = 0; i < 4; i++) { const a = R() * TAU, r = 0.7 + 0.5 * R(), l = 0.4 + 0.4 * R(), c = a + 1.4 + (R() - 0.5);
  const p = [cos(a) * r, 0.03, sin(a) * r]; parts.push(role(tubePart({ name: `twig ${i + 1}`, points: [p, [p[0] + cos(c) * l * 0.5, 0.05, p[2] + sin(c) * l * 0.5], [p[0] + cos(c + 0.3) * l, 0.03, p[2] + sin(c + 0.3) * l]], radius: () => 0.012, ends: [0.5, 0.5], seed: 90 + i }), 'wood', { minTris: { near: 8, far: 0 }, far: false })); }
const W1 = {};
function displace(p, n, level, part, u, v) {
  if (part.role === 'sand') { const d = 0.03 * fbm3(p[0] * 1.2, p[1], p[2] * 1.2, 2); return level === 'mid' ? d : d + 0.006 * sin(p[0] * 13 + 2 * noise3(p[0] * 2, 0, p[2] * 2)) + 0.002 * fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 2); }
  if (part.role === 'leaf') { if (level === 'mid') return 0; worley3(p[0] / 0.035, p[1] / 0.035, p[2] / 0.035, W1, 2); return 0.022 * (1 - W1.f1) - 0.011 + 0.006 * noise3(p[0] * 40, p[1] * 40, p[2] * 40); }
  if (level === 'mid') return 0; const A = part.at(u, v); return 0.003 * barkRelief(A.a * A.r, A.s, 0.012, part.seed);
}
const SAND = [0.21, 0.155, 0.09], BARK = [0.1, 0.09, 0.08], LEAF = [0.085, 0.09, 0.05], LEAF2 = [0.14, 0.135, 0.08], DEAD = [0.11, 0.09, 0.06];
const _a = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'sand') { triplanar(T.sand, p, n, 1.4, 4, _a); const l = clamp(lum(_a) / lum(T.sand.mean), 0.5, 1.6); return { col: SAND.map(x => x * (0.85 + 0.25 * l) * (1 - 0.5 * s.cav) * (0.7 + 0.3 * s.ao)), moss: 0 }; }
  if (part.role === 'wood') { alongPhoto(T.bark, s.u, part.at(s.u, s.v).s, 0.08, 0.2, _a); const l = clamp(lum(_a) / lum(T.bark.mean), 0.5, 1.7); return { col: BARK.map(x => x * l), moss: 0 }; }
  triplanar(T.leaf, p, n, 0.5, 4, _a); const l = clamp(lum(_a) / lum(T.leaf.mean), 0.4, 1.8), dead = hashi(part.seed, 9) < 0.15 ? 1 : 0;
  return { col: mix3(mix3(LEAF, LEAF2, sst(0.9, 1.3, l)), DEAD, dead * 0.8).map(x => x * (0.7 + 0.3 * s.ao) * (0.85 + 0.3 * l)), moss: 0 };
}
export default {
  title: 'Desert scrub',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1300, far: 220 },
  maxEdge: { near: 0.5, far: 1.5 },
  uvTol: { near: 0.05, far: 0.15 },
  spacing: 0.004,
  voxel: 0.03, aoReach: 1.2, aoRays: 36,
  gain: 1,
  photos: { sand: 'map_sand', bark: 'eldergrove_dead_bark', leaf: 'wick_leaf_canopy' },
  parts, displace, paint,
};
