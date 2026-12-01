// The canyon wall (the Red Mesas' kit, region 9): a stretch of bedded red sandstone cliff, the walls of the canyons
// that cut the tablelands. About 15 m wide and 18 m tall: a near-sheer face (-z) of beds, hard ones standing out as
// ledges and soft ones worn back into honeycomb, an overhanging rim of caprock along the top, a shallow alcove eaten
// into its foot, two slabs split off along upright joints, desert varnish streaking down from every ledge, and a
// talus of fallen blocks at the foot. Ground at y = 0; the rock reaches 6 m below it (for slopes).
import { radialPart, noise3, fbm3, hashi, clamp, sst, mix3 } from '../../../edges/bake/lib.mjs';
import { sandstoneRelief, sandstonePaint } from '../lib_sandstone.mjs';
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const parts = [
  // the face: the cliff's front cut near-sheer, wavering a little; an alcove eaten into the foot (a cut sloping in)
  role(radialPart({ name: 'face', at: [0, 0, 1.2], height: 16.5, sink: 6, half: [7.4, 3.0], round: 6, taper: [0.03, 0.05], slant: 0.06, warp: 0.6, seed: 51,
    cuts: [{ N: [0.03, 0.02, -1], c: [0, 0, -1.4] }, { N: [0, -0.55, -0.83], c: [-1.5, 2.5, -1.0], lo: 0, hi: 4.5 }, { N: [-0.97, 0.1, -0.2], c: [-7.0, 0, 0] }, { N: [0.97, 0.1, -0.2], c: [7.0, 0, 0] }] }), 'rock', { minTris: { near: 900, far: 140 } }),
  // the caprock: a harder bed along the top, standing out over the face
  role(radialPart({ name: 'caprock', at: [0.2, 15.2, 1.0], height: 2.6, sink: 0.5, half: [7.6, 3.1], round: 7, taper: [0.02, 0.02], slant: 0.04, warp: 0.35, seed: 52,
    cuts: [{ N: [0.02, 0, -1], c: [0, 0, -2.25] }, { N: [-0.96, 0.15, -0.2], c: [-7.3, 0, 0] }, { N: [0.96, 0.15, -0.2], c: [7.25, 0, 0] }, { N: [0.2, 0.97, -0.1], c: [0, 1.9, 0] }] }), 'rock', { minTris: { near: 380, far: 60 } }),
  // two slabs split off the face along upright joints
  role(radialPart({ name: 'left slab', at: [-5.2, 0, -1.6], height: 12.5, sink: 6, half: [1.4, 0.8], round: 6, taper: [0.1, 0.1], slant: 0.6, warp: 0.3, lean: [-0.05, 0.03], yaw: 0.1, seed: 53,
    cuts: [{ N: [0, 0.6, -0.8], c: [0, 11.5, -0.2] }] }), 'rock', { minTris: { near: 260, far: 40 } }),
  role(radialPart({ name: 'right slab', at: [4.6, 0, -1.7], height: 9.0, sink: 6, half: [1.7, 0.9], round: 6, taper: [0.12, 0.1], slant: -0.5, warp: 0.3, lean: [-0.08, -0.04], yaw: -0.15, seed: 54 }), 'rock', { minTris: { near: 220, far: 36 } }),
];
// the talus: blocks fallen from the beds above, piled at the foot
for (let i = 0; i < 9; i++) { const R = j => hashi(i, 55, j), s = 0.4 + 1.3 * R(0) * R(0), x = -6.5 + 13 * R(1), z = -2.4 - 2.6 * R(2);
  parts.push(role(radialPart({ name: `block ${i + 1}`, at: [x, 0, z], height: s * 1.1, sink: 0.25, half: [s * 1.3, s], round: 5, taper: [0.08, 0.08], slant: (R(3) - 0.5) * 0.8, warp: 0.06, yaw: R(4) * 6.28, lean: [(R(5) - 0.5) * 0.6, (R(6) - 0.5) * 0.6], seed: 60 + i,
    cuts: [{ N: [0.4, 0.8, -0.4], c: [0.1 * s, 0.85 * s, 0] }] }), 'block', { minTris: { near: 40, far: 10 } })); }
function displace(p, n, level, part) {
  let d = 0.25 * fbm3(p[0] * 0.12, p[1] * 0.08, p[2] * 0.12, 2);
  if (level === 'mid') return d + sandstoneRelief(p, n, 0.6) * (part.role === 'rock' ? 1 : 0);
  return d + sandstoneRelief(p, n, part.role === 'rock' ? 1 : 0.6);
}
function paint(s, T) { return { col: sandstonePaint(s, T, { varnish: s.part.role === 'rock' ? 1 : 0.3 }), moss: 0 }; }
export default {
  title: 'Canyon wall',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 3200, far: 500 },
  maxEdge: { near: 1.8, far: 7 },
  uvTol: { near: 0.15, far: 0.4 },
  spacing: 0.02,
  voxel: 0.1, aoReach: 3.5, aoRays: 36,
  gain: 1,
  detail: { photo: 'map_mesa', tile: 1.6, size: 256 },
  photos: { mesa: 'map_mesa', cliff: 'map_cliff' },
  parts, displace, paint,
};
