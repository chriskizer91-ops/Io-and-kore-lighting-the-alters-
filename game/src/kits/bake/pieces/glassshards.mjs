// The glass shards (the Glass Desert's kit, region 10): "the glass fields that ring in the wind": a cluster of blades
// of fused glass standing up out of the sand where the fire's heat burst through it, 0.6 to 3.2 m tall, thin, leaning
// every way, their faces sheer fracture planes and their edges knife-sharp; bubbled and streaked inside, dark green
// to amber to smoke; fallen splinters round their feet and the sand drifted up against them. Ground at y = 0.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
const { abs, floor, min, max, sin, cos, PI, pow } = Math;
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const parts = [];
for (let i = 0; i < 9; i++) {
  const R = j => hashi(i, 401, j), h = 0.6 + 2.6 * pow(R(0), 1.3), a = R(1) * TAU, r = i ? 0.6 + 1.6 * R(2) : 0, w = 0.25 + 0.35 * h * (0.6 + 0.4 * R(3));
  const cuts = []; for (let k = 0; k < 5; k++) { const az = hashi(i, k, 9) * TAU, el = 0.2 + 0.6 * hashi(i, k, 10); cuts.push({ N: [cos(az) * cos(el), sin(el), sin(az) * cos(el)], c: [cos(az) * w * 0.5, h * (0.55 + 0.4 * hashi(i, k, 11)), sin(az) * w * 0.12] }); }
  cuts.push({ N: [0, 0, 1], c: [0, 0, 0.06 + 0.04 * R(4)] }, { N: [0, 0, -1], c: [0, 0, -0.06 - 0.04 * R(5)] });
  parts.push(role(radialPart({ name: `shard ${i + 1}`, at: [cos(a) * r, 0, sin(a) * r], height: h, sink: 0.5, half: [w, 0.22], round: 3, taper: [0.55, 0.3], slant: (R(6) - 0.5) * 1.2, warp: 0.04, yaw: R(7) * TAU, lean: [(R(8) - 0.5) * 0.7, (R(9) - 0.5) * 0.7], seed: 410 + i, cuts }), 'glass', { minTris: { near: 90, far: 16 } }));
}
parts.push(role(radialPart({ name: 'sand', at: [0, 0, 0], height: 0.35, sink: 0.3, half: [2.8, 2.5], round: 2, taper: [0.4, 0.4], warp: 0.3, seed: 420 }), 'sand', { minTris: { near: 200, far: 30 } }));
for (let i = 0; i < 10; i++) { const R = j => hashi(i, 430, j), q = 0.12 + 0.3 * R(0), a = R(1) * TAU, r = 0.8 + 1.8 * R(2);
  parts.push(role(radialPart({ name: `splinter ${i + 1}`, at: [cos(a) * r, 0.03, sin(a) * r], height: 0.06, sink: 0.03, half: [q, q * 0.4], round: 6, taper: [0.3, 0.1], warp: 0.01, yaw: R(3) * TAU, lean: [(R(4) - 0.5) * 0.6, (R(5) - 0.5) * 0.6], seed: 440 + i }), 'glass', { minTris: { near: 12, far: 0 }, far: false })); }
const W1 = {};
function displace(p, n, level, part) {
  if (part.role === 'sand') { let d = 0.04 * fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 2); return level === 'mid' ? d : d + 0.01 * sin(p[0] * 9 + 2 * noise3(p[0], 0, p[2])) * sst(0.3, 0.8, n[1]) + 0.002 * fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 2); }
  if (level === 'mid') return 0;
  // conchoidal fracture: shallow shell-shaped ripples on the faces; bubbles broken open; a hairline crack or two
  worley3(p[0] / 0.09, p[1] / 0.09, p[2] / 0.09, W1, 3);
  let d = 0.004 * sin(W1.f1 * 30) * (1 - W1.f1);
  worley3(p[0] / 0.04, p[1] / 0.04, p[2] / 0.04, W1, 5); d -= 0.002 * max(0, 1 - W1.f1 / 0.35) * sst(0.6, 0.8, noise3(p[0] * 4, p[1] * 4, p[2] * 4));
  return d;
}
const SAND = [0.21, 0.16, 0.095], G1 = [0.014, 0.06, 0.04], G2 = [0.085, 0.048, 0.014], G3 = [0.022, 0.022, 0.03], EDGE = [0.2, 0.24, 0.2];
const _a = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'sand') { triplanar(T.sand, p, n, 1.6, 4, _a); const l = clamp(lum(_a) / lum(T.sand.mean), 0.5, 1.6); const c = SAND.map(x => x * (0.85 + 0.25 * l) * (1 - 0.45 * s.cav)); return { col: c, moss: 1, over: c }; }   // moss = 1: the sand (no glint)
  triplanar(T.ice, p, n, 0.9, 4, _a); const l = clamp(lum(_a) / lum(T.ice.mean), 0.5, 1.7);
  const hue = hashi(part.seed, 1) * 0.6 + 0.4 * noise3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8);
  let c = mix3(mix3(G1, G2, sst(0.35, 0.6, hue)), G3, sst(0.65, 0.8, hue)).map(x => x * (0.7 + 0.5 * l));
  c = mix3(c, EDGE, clamp(0.7 * s.conv));
  c = mix3(c, SAND, 0.6 * (1 - sst(0.0, 0.25, p[1])));                                 // sand-scoured at the foot
  return { col: c, moss: 0 };
}
export default {
  title: 'Glass shards',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1300, far: 200 },
  maxEdge: { near: 0.9, far: 3 },
  uvTol: { near: 0.06, far: 0.2 },
  spacing: 0.006,
  voxel: 0.04, aoReach: 1.6, aoRays: 36,
  gain: 1,
  detail: { photo: 'frozen_waterfall_ice', tile: 0.8, size: 256 },
  photos: { sand: 'map_sand', ice: 'frozen_waterfall_ice' },
  parts, displace, paint,
};
