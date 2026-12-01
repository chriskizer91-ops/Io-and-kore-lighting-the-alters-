// The butte (the Red Mesas' kit, region 9): a red rock mesa in small, a tower of bedded sandstone left standing when
// the land round it wore away; about 15 m tall, 7 m across at the foot. Soft beds worn into a waist, hard beds in
// ledges, a caprock of harder pale stone on top, slightly wider than the column under it, desert varnish down its
// sides, and an apron of fallen blocks. Stood alone on the mesa tops and in the canyons, at many sizes (scaled in the
// game: a hoodoo at 0.4, a small butte at 1.6). Ground at y = 0; the rock reaches 4 m below it.
import { radialPart, noise3, fbm3, hashi, clamp, sst, mix3 } from '../../../edges/bake/lib.mjs';
import { sandstoneRelief, sandstonePaint, bedAt } from '../lib_sandstone.mjs';
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const parts = [
  role(radialPart({ name: 'column', at: [0, 0, 0], height: 13.2, sink: 4, half: [3.4, 2.9], round: 3.2, taper: [0.42, 0.38], slant: 0.08, warp: 0.55, seed: 71,
    profile: (y, s) => 1 - 0.16 * Math.exp(-(((y - 8.5) / 2.2) ** 2)) - 0.08 * Math.exp(-(((y - 4.2) / 1.4) ** 2)) }), 'rock', { minTris: { near: 900, far: 140 } }),
  role(radialPart({ name: 'caprock', at: [0.15, 12.25, 0.1], height: 2.3, sink: 0.6, half: [2.85, 2.55], round: 4.0, taper: [0.1, 0.1], slant: -0.08, warp: 0.5, seed: 72,
    cuts: [{ N: [0.1, 0.99, 0.05], c: [0, 1.75, 0] }, { N: [-0.7, 0.4, -0.6], c: [-1.9, 0.9, -1.6] }] }), 'cap', { minTris: { near: 300, far: 50 } }),
  role(radialPart({ name: 'apron', at: [0.2, 0, -0.2], height: 1.4, sink: 0.8, half: [5.4, 4.9], round: 2.2, taper: [0.5, 0.5], warp: 0.5, seed: 73 }), 'apron', { minTris: { near: 220, far: 40 } }),
];
for (let i = 0; i < 8; i++) { const R = j => hashi(i, 75, j), a = R(0) * 6.28, r = 3.6 + 2.2 * R(1), s = 0.35 + 0.9 * R(2) * R(2);
  parts.push(role(radialPart({ name: `block ${i + 1}`, at: [Math.cos(a) * r, 0, Math.sin(a) * r], height: s, sink: 0.2, half: [s * 1.2, s], round: 5, taper: [0.08, 0.08], slant: (R(3) - 0.5) * 0.8, warp: 0.05, yaw: R(4) * 6.28, lean: [(R(5) - 0.5) * 0.5, (R(6) - 0.5) * 0.5], seed: 80 + i }), 'block', { minTris: { near: 36, far: 10 } })); }
const _d = [0, 0, 0];
function displace(p, n, level, part) {
  let d = 0.22 * fbm3(p[0] * 0.15, p[1] * 0.1, p[2] * 0.15, 2);
  if (part.role === 'apron') return d * 0.5 + (level === 'mid' ? 0 : 0.03 * fbm3(p[0] * 2, p[1] * 2, p[2] * 2, 3));
  if (level === 'mid') return d + sandstoneRelief(p, n, 0.6);
  return d + sandstoneRelief(p, n, 1);
}
function paint(s, T) {
  const { p, n, part } = s;
  let c = sandstonePaint(s, T, { varnish: part.role === 'rock' ? 1 : 0.4, dust: part.role === 'apron' ? 1.6 : 1 });
  if (part.role === 'cap') c = mix3(c, [0.24, 0.15, 0.095], 0.55);                    // the caprock: a harder, paler bed
  if (part.role === 'apron') c = mix3(c, [0.22, 0.13, 0.075], 0.6 * sst(0.4, 0.8, n[1]));
  return { col: c, moss: 0 };
}
export default {
  title: 'Butte',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 2400, far: 380 },
  maxEdge: { near: 1.6, far: 6 },
  uvTol: { near: 0.14, far: 0.4 },
  spacing: 0.016,
  voxel: 0.08, aoReach: 3, aoRays: 36,
  gain: 1,
  detail: { photo: 'map_mesa', tile: 1.6, size: 256 },
  photos: { mesa: 'map_mesa', cliff: 'map_cliff' },
  parts, displace, paint,
};
