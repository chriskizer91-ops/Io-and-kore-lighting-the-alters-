// The cliff dwelling (the Red Mesas' kit, region 9): rooms built of sandstone blocks under an overhang in a canyon
// wall, left by the dwellers when the nights turned bitter; about 16 m wide, 9 m tall, 6 m deep. The alcove: a
// great hollow worn into the soft beds, its roof the hard bed above; inside it, a row of rooms of coursed stone (two
// storeys in the middle), T-shaped doorways and small square windows, roof beams (vigas) poking out, a round tower at
// one end, walls broken down at the other, and a ladder of two poles leaning on the lower roof. The cliff's face is -z.
// Ground (the alcove's floor) at y = 0; the cliff round it reaches 3 m below that and 12 m up.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3 } from '../../../edges/bake/lib.mjs';
import { tubePart, columnPart } from '../../../edges/bake/lib_wood.mjs';
import { boxPart, coursed } from '../../../edges/bake/lib_stone.mjs';
import { sandstoneRelief, sandstonePaint } from '../lib_sandstone.mjs';
const { abs, floor, min, max, sin, cos } = Math;
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const parts = [];
// the cliff: below the alcove (its floor and the drop beneath), the back wall, and the overhanging roof
parts.push(role(radialPart({ name: 'ledge', at: [0, -3, 2.0], height: 3.0, sink: 0.5, half: [8.6, 4.4], round: 6, taper: [0.02, 0.02], warp: 0.4, seed: 101,
  cuts: [{ N: [0, 0.2, -0.98], c: [0, 0, -3.6] }] }), 'cliff', { minTris: { near: 300, far: 50 } }));
parts.push(role(radialPart({ name: 'back', at: [0, 0, 4.4], height: 6.4, sink: 0.5, half: [8.4, 1.6], round: 6, taper: [0.02, 0.02], warp: 0.35, seed: 102 }), 'cliff', { minTris: { near: 260, far: 40 } }));
parts.push(role(radialPart({ name: 'overhang', at: [0, 5.6, 2.1], height: 6.5, sink: 0.4, half: [8.7, 4.5], round: 6, taper: [0.04, 0.04], slant: 0.03, warp: 0.5, seed: 103,
  cuts: [{ N: [0, -0.35, -0.94], c: [0, 0.6, -3.3] }, { N: [0, 0.15, -0.99], c: [0, 3, -3.9] }] }), 'cliff', { minTris: { near: 420, far: 70 } }));
// the rooms: boxes of coursed stone with flat tops (broken where a roof fell in)
const ROOMS = [ // x, z, half w, half d, height, broken top?
  [-6.2, 0.6, 1.4, 1.5, 2.1, 0.7], [-3.6, 0.4, 1.3, 1.6, 2.6, 0], [-1.0, 0.8, 1.4, 1.7, 4.9, 0], [1.8, 0.7, 1.5, 1.6, 4.6, 0], [4.4, 0.9, 1.2, 1.5, 2.4, 0.4],
];
ROOMS.forEach(([x, z, a, t, h, br], i) => parts.push(role(boxPart({ name: `room ${i + 1}`, at: [x, 0, z], height: h, sink: 0.3, half: [a, t], warp: 0.03, seed: 110 + i, tops: br ? [[-a * 0.2, h - br, 0.35, 0.1]] : [] }), 'room', { minTris: { near: 120, far: 24 }, room: { x, z, a, t, h } })));
// the round tower at the east end
parts.push(role(columnPart({ name: 'tower', at: [6.7, 0, 0.6], bottom: 0.3, radius: (a, y) => 1.25 - 0.03 * y / 5 + 0.02 * Math.sin(a * 7), top: a => 5.2 - 0.9 * Math.max(0, Math.sin(a - 0.6)) ** 3, topIn: (a, q) => 5.0 - 0.9 * Math.max(0, Math.sin(a - 0.6)) ** 3 - 0.2 * q, seed: 120 }), 'room', { minTris: { near: 160, far: 30 }, tower: true }));
// broken-down walls at the west end, and rubble
parts.push(role(boxPart({ name: 'low wall', at: [-7.8, 0, -0.3], height: 1.1, sink: 0.2, half: [0.9, 0.25], warp: 0.03, seed: 121, tops: [[0.3, 0.8, 0.5, 0]] }), 'room', { minTris: { near: 30, far: 8 } }));
for (let i = 0; i < 7; i++) { const R = j => hashi(i, 123, j), q = 0.18 + 0.22 * R(0); parts.push(role(radialPart({ name: `rubble ${i + 1}`, at: [-7.4 + 3.2 * R(1), 0, -1.2 - 1.6 * R(2)], height: q, sink: 0.08, half: [q * 1.5, q * 1.1], round: 6, taper: [0.05, 0.05], warp: 0.02, yaw: R(3) * 6.28, lean: [(R(4) - 0.5) * 0.6, (R(5) - 0.5) * 0.6], seed: 124 + i }), 'room', { minTris: { near: 24, far: 8 } })); }
// roof beams poking out of the walls (vigas), and the ladder
for (let i = 0; i < 9; i++) { const R = hashi(i, 130), x = -1.9 + i * 0.5, y = 4.75 - (i > 5 ? 0.3 : 0), z = -1.0 + 0.05 * R;
  parts.push(role(tubePart({ name: `viga ${i + 1}`, points: [[x, y, z + 0.6], [x + 0.02, y, z - 0.45 - 0.3 * R]], radius: () => 0.075 + 0.02 * R, ends: [0.4, 0.5], seed: 131 + i }), 'wood', { minTris: { near: 12, far: 0 }, far: false })); }
for (const dx of [-0.3, 0.3]) parts.push(role(tubePart({ name: `ladder pole ${dx}`, points: [[-3.2 + dx, 0, -2.4], [-3.2 + dx, 1.6, -1.95], [-3.25 + dx, 3.4, -1.45]], radius: () => 0.05, ends: [0.5, 0.5], seed: 140 }), 'wood', { minTris: { near: 16, far: 4 } }));
for (let k = 0; k < 5; k++) { const t = (k + 0.5) / 5, y = t * 3.2, z = -2.4 + t * 0.95;
  parts.push(role(tubePart({ name: `rung ${k}`, points: [[-3.55, y, z], [-2.85, y + 0.02, z]], radius: () => 0.03, ends: [0.5, 0.5], seed: 150 + k }), 'wood', { minTris: { near: 8, far: 0 }, far: false })); }

// doorways (T-shaped) and windows on the rooms' fronts: [x, y bottom, width, height, T?]
const OPEN = [[-6.4, 0.25, 0.7, 1.3, 1], [-3.5, 0.3, 0.75, 1.5, 1], [-0.9, 0.3, 0.8, 1.6, 1], [-0.7, 2.9, 0.45, 0.45, 0], [1.6, 2.7, 0.8, 1.5, 1], [2.3, 0.9, 0.4, 0.4, 0], [4.3, 0.3, 0.7, 1.4, 1], [6.6, 3.0, 0.35, 0.35, 0], [6.4, 1.3, 0.3, 0.3, 0]];
function inOpening(p) { for (const [x, y, w, h, T] of OPEN) { const dx = abs(p[0] - x), dy = p[1] - y; if (dy < 0 || dy > h) continue; const ww = T && dy > h * 0.55 ? w * 0.85 : w * 0.45; if (dx < ww) return 1 - sst(ww - 0.05, ww, dx); } return 0; }
const W1 = {};
function displace(p, n, level, part) {
  if (part.role === 'cliff') { const d = 0.2 * fbm3(p[0] * 0.15, p[1] * 0.12, p[2] * 0.15, 2); return d + sandstoneRelief(p, n, level === 'mid' ? 0.5 : 1); }
  if (part.role === 'wood') return level === 'mid' ? 0 : 0.006 * noise3(p[0] * 30, p[1] * 30, p[2] * 30);
  if (part.role === 'rubble') { worley3(p[0] / 0.3, p[1] / 0.3, p[2] / 0.3, W1, 4); return 0.12 * (1 - W1.f1) * (level === 'mid' ? 0.5 : 1); }
  // coursed stone: blocks 25 to 40 cm, mortar lines worn in; the openings cut 25 cm deep into the front faces
  if (level === 'mid') return n[2] < -0.6 ? -0.25 * inOpening(p) : 0;
  const row = floor(p[1] / 0.22), off = hashi(row, 3) * 0.4, col = (p[0] + p[2] + off) / (0.28 + 0.12 * hashi(row, 4)), cf = col - floor(col), rf = p[1] / 0.22 - row;
  let d = -0.02 * (1 - sst(0, 0.12, min(rf, 1 - rf))) - 0.02 * (1 - sst(0, 0.08, min(cf, 1 - cf)));
  d += 0.012 * (hashi(row, floor(col)) - 0.5) + 0.004 * fbm3(p[0] * 12, p[1] * 12, p[2] * 12, 2);
  if (n[2] < -0.6) d -= 0.25 * inOpening(p);
  return d;
}
const _a = [0, 0, 0], STONE = [0.2, 0.1, 0.06], PLASTER = [0.24, 0.14, 0.085], WOOD = [0.07, 0.05, 0.035], DARK = [0.008, 0.005, 0.004];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'cliff') { const sooty = sst(3.5, 6, p[1]) * sst(-0.2, -0.8, n[1]) * sst(-3, 2, p[2]); return { col: mix3(sandstonePaint(s, T, { varnish: 0.8 }), [0.02, 0.012, 0.01], 0.6 * sooty), moss: 0 }; } // the alcove's roof blackened by old fires
  if (part.role === 'wood') { triplanar(T.wood, p, n, 0.8, 4, _a); return { col: WOOD.map(x => x * clamp(lum(_a) / lum(T.wood.mean), 0.5, 1.6)), moss: 0 }; }
  triplanar(T.mesa, p, n, 1.6, 4, _a); const l = clamp(lum(_a) / lum(T.mesa.mean), 0.5, 1.7);
  const row = floor(p[1] / 0.22), col = (p[0] + p[2] + hashi(row, 3) * 0.4) / (0.28 + 0.12 * hashi(row, 4));
  let c = mix3(STONE, PLASTER, 0.5 * hashi(row, floor(col), 2) + 0.4 * sst(0.4, 0.7, noise3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5))).map(x => x * (0.8 + 0.3 * l));
  c = c.map(x => x * (1 - 0.55 * s.cav));
  if (n[2] < -0.6) c = mix3(c, DARK, inOpening(p) * 0.95);                                   // the dark inside the doorways
  return { col: c, moss: 0 };
}
export default {
  title: 'Cliff dwelling',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 3800, far: 600 },
  maxEdge: { near: 1.4, far: 6 },
  uvTol: { near: 0.1, far: 0.35 },
  spacing: 0.016,
  voxel: 0.08, aoReach: 3.5, aoRays: 36,
  gain: 1,
  detail: { photo: 'map_mesa', tile: 1.4, size: 256 },
  photos: { mesa: 'map_mesa', cliff: 'map_cliff', wood: 'eldergrove_dead_bark' },
  parts, displace, paint,
};
