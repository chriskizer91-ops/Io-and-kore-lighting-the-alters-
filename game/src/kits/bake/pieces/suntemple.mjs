// The sun temple ruin (the Red Mesas' kit, region 9): what is left of the temple on the highest mesa, where the sun
// altar kept the Cresset's warmth in the stone at night. About 22 m across: a stepped platform of dressed sandstone
// (three steps, worn and broken at the corners), a ring of ten columns round it (four still standing to full height,
// the rest broken off at different heights, one fallen in drums across the steps), lintel blocks fallen among them, and
// the great bronze sun disc, tarnished green, fallen and leaning against the tallest column. The middle of the
// platform is left clear (the great altar stands there; the chapter brings it). Ground at y = 0.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { columnPart, tubePart, discPart } from '../../../edges/bake/lib_wood.mjs';
import { boxPart } from '../../../edges/bake/lib_stone.mjs';
import { sandstonePaint } from '../lib_sandstone.mjs';
const { abs, floor, min, max, sin, cos, PI } = Math;
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const parts = [];
// the platform: three steps, square, their corners broken
[[10.6, 0.55], [9.2, 1.1], [7.8, 1.6]].forEach(([a, h], i) => parts.push(role(boxPart({ name: `step ${i + 1}`, at: [0, 0, 0], height: h, sink: 0.6 + i * 0.2, half: [a, a], warp: 0.06, seed: 200 + i,
  tops: [[a * 0.8, h - 0.25, 0.4, 0.35], [-a * 0.85, h - 0.3, -0.35, 0.3]], cuts: [{ N: [0.7, 0.2, -0.7], c: [a * 0.78, 0, -a * 0.78] }, { N: [-0.7, 0.25, 0.7], c: [-a * 0.8, 0, a * 0.8] }] }), 'step', { minTris: { near: 140, far: 24 } })));
// the columns: drums of sandstone, ten round the ring, some broken off
const RING = 6.4, COLS = [];
for (let i = 0; i < 10; i++) {
  const a = i / 10 * TAU + 0.31, x = cos(a) * RING, z = sin(a) * RING, full = [0, 3, 5, 8].includes(i), h = full ? 7.2 : 1.2 + 3.8 * hashi(i, 210), fallen = i === 6;
  if (fallen) continue;
  COLS.push({ x, z, h, a });
  parts.push(role(columnPart({ name: `column ${i + 1}`, at: [x, 1.6, z], bottom: 0.4, radius: (t, y) => 0.62 - 0.04 * y / 7 + 0.015 * sin(t * 16), top: t => h - (full ? 0 : 0.5 * max(0, sin(t * 2 + i)) ** 2), topIn: (t, q) => h - (full ? 0.05 * q : 0.25 + 0.3 * noise3(t, q * 3, i)), seed: 220 + i }), 'column', { minTris: { near: 110, far: 22 } }));
  if (full) parts.push(role(boxPart({ name: `capital ${i + 1}`, at: [x, 1.6 + h, z], height: 0.55, sink: 0.05, half: [0.95, 0.95], yaw: -a, warp: 0.03, seed: 240 + i }), 'step', { minTris: { near: 40, far: 10 } }));
}
// the fallen column: drums lying across the steps, rolled apart
for (let k = 0; k < 4; k++) { const a = 6 / 10 * TAU + 0.31, x0 = cos(a) * RING, z0 = sin(a) * RING, dx = -sin(a), dz = cos(a), t = k * 1.35 + 0.8 + 0.15 * hashi(k, 7), x = x0 + dx * t + 0.2 * hashi(k, 8), z = z0 + dz * t, y = k < 1 ? 1.6 : k < 2 ? 1.1 : 0.55;
  parts.push(role(tubePart({ name: `drum ${k + 1}`, points: [[x - dx * 0.55, y + 0.6, z - dz * 0.55], [x + dx * 0.55, y + 0.6, z + dz * 0.55]], radius: () => 0.6, ends: [0.15, 0.15], seed: 250 + k }), 'column', { minTris: { near: 50, far: 12 } })); }
// fallen lintels
[[3.0, -6.9, 0.4, 0.55], [-5.8, 3.6, 1.2, 1.1], [7.4, 1.0, -0.6, 0.55]].forEach(([x, z, yaw, y], i) => parts.push(role(boxPart({ name: `lintel ${i + 1}`, at: [x, y, z], height: 0.7, sink: 0.2, half: [1.9, 0.5], yaw, lean: [0.12 * (i - 1), 0.08], warp: 0.05, seed: 260 + i, tops: [[1.2, 0.5, 0.5, 0]] }), 'step', { minTris: { near: 50, far: 12 } })));
// the sun disc: bronze, 4.4 m across, its rays round the rim, fallen and leaning on the tallest column
{ const C = COLS[1], ax = [-cos(C.a), 0.25, -sin(C.a)], L = Math.hypot(...ax), A = ax.map(v => v / L), at = [C.x * 0.78, 1.6 + 2.05, C.z * 0.78];
  parts.push(role(discPart({ name: 'sun disc', at, axis: A, up: [0, 1, 0], radius: a => 2.2 + 0.28 * max(0, cos(a * 12)) ** 6, thick: (a, q) => 0.14 + 0.06 * (1 - q * q) + 0.04 * sst(0.9, 1, q), seed: 270 }), 'bronze', { minTris: { near: 320, far: 60 } })); }

const W1 = {};
function displace(p, n, level, part) {
  if (part.role === 'bronze') { if (level === 'mid') return 0; const r = Math.hypot(p[0], p[2]); return 0.006 * sin(r * 14) + 0.004 * fbm3(p[0] * 8, p[1] * 8, p[2] * 8, 2) - 0.01 * sst(0.6, 0.8, noise3(p[0] * 2, p[1] * 2, p[2] * 2)); }
  let d = 0.03 * fbm3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5, 2);
  if (level === 'mid') return d;
  // dressed stone, worn: block joints on the steps, flutes on the columns, chips at every edge, the grain of the stone
  if (part.role === 'step') { const bx = p[0] / 1.1 + 0.5 * (floor(p[1] / 0.55) % 2), bz = p[2] / 1.1, fx = bx - floor(bx), fz = bz - floor(bz); d -= 0.012 * (1 - sst(0, 0.04, min(fx, 1 - fx))) + 0.012 * (1 - sst(0, 0.04, min(fz, 1 - fz))); }
  if (part.role === 'column') { const A = part.at ? null : null; d -= 0.012 * (0.5 + 0.5 * cos(Math.atan2(p[2] - (part.foot ? part.foot[2] : 0), p[0] - (part.foot ? part.foot[0] : 0)) * 16)) * sst(0.4, 0.2, abs(n[1])); d -= 0.015 * (1 - sst(0, 0.03, abs(((p[1] - 1.6) / 1.2) - floor((p[1] - 1.6) / 1.2 + 0.5)))); }
  worley3(p[0] / 0.15, p[1] / 0.15, p[2] / 0.15, W1, 3); d -= 0.015 * sst(0.65, 0.95, noise3(p[0] * 1.5, p[1] * 1.5, p[2] * 1.5)) * (1 - W1.f1);
  return d + 0.003 * fbm3(p[0] * 14, p[1] * 14, p[2] * 14, 2);
}
const BRONZE = [0.11, 0.06, 0.025], VERD = [0.03, 0.085, 0.06];
const _a = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'bronze') { triplanar(T.cliff, p, n, 1.0, 4, _a); const l = clamp(lum(_a) / lum(T.cliff.mean), 0.5, 1.7);
    const v = sst(0.35, 0.7, fbm3(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3, 3) * 0.6 + 0.5 * s.cav + 0.3 * (1 - s.ao));    // verdigris in the hollows, bronze on the worn high spots
    return { col: mix3(BRONZE, VERD, v).map(x => x * (0.75 + 0.35 * l) * (1 + 0.6 * s.conv)), moss: 0 }; }
  // dressed sandstone: paler than the cliffs (picked beds), the sandstone's own beds and varnish, worn
  const c = sandstonePaint(s, T, { varnish: 0.35, dust: 1.3 });
  return { col: mix3(c, [0.25, 0.15, 0.09].map(x => x * (0.9 + 0.2 * noise3(p[0], p[1], p[2]))), 0.4), moss: 0 };
}
export default {
  title: 'Sun temple ruin',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 4200, far: 700 },
  maxEdge: { near: 1.4, far: 6 },
  uvTol: { near: 0.1, far: 0.35 },
  spacing: 0.016,
  voxel: 0.08, aoReach: 3.5, aoRays: 36,
  gain: 1,
  detail: { photo: 'map_mesa', tile: 1.4, size: 256 },
  photos: { mesa: 'map_mesa', cliff: 'map_cliff' },
  parts, displace, paint,
};
