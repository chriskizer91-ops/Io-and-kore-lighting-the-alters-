// The Pearl Spring (Mirrormere, docs/lore/3-places.md 2; "The water shines like the inside of a shell"): a still pool in
// a forest glade, welling up through pale gravel in a shallow round basin, ringed by twelve pale stones worn smooth,
// with freshwater mussels lying round its edge, their worn backs showing the pearl under the dark skin. The water's
// shimmering face is the game's own (it moves); this is the stone, the basin and the shells under and round it.
// Ground at y = 0, the pool round the y axis; the water's face at y = 0.02, the basin 0.42 m deep in the middle.
import { blobPart, lathePart, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, L, stoneColour } from './common.mjs';
import { profile } from '../bake/lib_props.mjs';
const { sin, cos, abs, max, min, pow, PI, hypot, atan2, floor, sqrt } = Math;

export const POOL = { r: 2.3, water: 0.02, depth: 0.42 };
const parts = [];
// the basin: a shallow bowl of pale gravel, its lip just above the water
parts.push(Object.assign(lathePart({ name: 'basin', profile: profile([[0, -0.8], [2.4, -0.55], [2.72, -0.1], [2.62, 0.05], [2.36, 0.07], [2.1, -0.08], [1.2, -0.34], [0.3, -POOL.depth], [0, -POOL.depth - 0.02]], 3),
  seed: 1, weight: p => (p[1] < -0.2 && hypot(p[0], p[2]) > 2.45 ? 0.25 : 1) }), { role: 'basin', minTris: { near: 900, far: 90 } }));
// the twelve ring stones (and four small ones between), pale, rounded by water and hands
const RING = []; for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2 + 0.13 * sin(k * 3.1), s = 0.42 + 0.22 * ((k * 7) % 5) / 4 + 0.08 * sin(k * 1.7); RING.push([a, 2.62 + 0.18 * sin(k * 2.3), s]); }
for (let k = 0; k < 4; k++) { const a = (k * 3 + 1.5) / 12 * PI * 2, s = 0.24 + 0.05 * k; RING.push([a, 2.95, s]); }
RING.forEach(([a, r, s], i) => parts.push(Object.assign(blobPart({ name: 'stone ' + (i + 1), at: [cos(a) * r, s * 0.32, sin(a) * r], rot: [0.12 * sin(i * 2.1), a + 0.5 * sin(i), 0.1 * cos(i * 1.3)], seed: 10 + i,
  radius: d => { const e = 1 / pow(pow(abs(d[0]) / 1.0, 2.6) + pow(abs(d[1]) / (0.68 + 0.08 * sin(i)), 2.6) + pow(abs(d[2]) / 0.82, 2.6), 1 / 2.6); return s * e * (1 + 0.07 * noise3(d[0] * 1.6 + i, d[1] * 1.6, d[2] * 1.6)); } }),
  { role: 'stone', seed: 10 + i, minTris: { near: 150, far: 16 } })));
// mussels: closed shells lying on the lip and in the shallows, one on a stone
const MUS = [[0.4, 2.32, 0.07, 0.4], [1.9, 2.25, 0.05, 2.2], [3.3, 2.38, 0.08, 1.0], [4.4, 2.1, -0.02, 3.7], [5.5, 2.3, 0.06, 0.2], [2.7, 1.55, -0.22, 2.9]];
MUS.forEach(([a, r, y, yaw], i) => parts.push(Object.assign(blobPart({ name: 'mussel ' + (i + 1), at: [cos(a) * r, y + 0.025, sin(a) * r], rot: [0.15 * sin(i), yaw, 0.25 * cos(i * 2)], seed: 40 + i,
  radius: d => { const along = d[0], k = 1 - 0.35 * sst(-1, 1, along); return 1 / sqrt((d[0] / 0.075) ** 2 + (d[1] / (0.028 * k)) ** 2 + (d[2] / (0.036 * k)) ** 2); } }),
  { role: 'mussel', seed: 40 + i, minTris: { near: 60, far: 0 }, far: false })));

// ---------------------------------------------------------------- relief
const C1 = {};
function displace(p, n, level, part) {
  if (level === 'mid') return part.role === 'stone' ? 0.01 * fbm3(p[0] * 2 + part.seed, p[1] * 2, p[2] * 2, 2) : 0;
  switch (part.role) {
    case 'basin': { // gravel: small rounded pebbles packed together, finer toward the middle where the water wells up
      const r = hypot(p[0], p[2]), sz = lerp(13, 22, sst(2.2, 0.3, r)); worley3(p[0] * sz, p[1] * sz, p[2] * sz, C1, 3);
      return 0.006 * (1 - sst(0.0, 0.5, C1.f1)) * (24 / sz) - 0.003 * sst(0.12, 0.02, C1.f2 - C1.f1) + 0.002 * noise3(p[0] * 4, p[1] * 4, p[2] * 4); }
    case 'stone': return 0.0025 * fbm3(p[0] * 8, p[1] * 8, p[2] * 8, 3) + 0.0006 * noise3(p[0] * 50, p[1] * 50, p[2] * 50) - 0.0015 * pow(abs(noise3(p[0] * 15, p[1] * 15, p[2] * 15)), 3);
    case 'mussel': { const q = part.local(p[0], p[1], p[2]); return 0.0009 * sin(hypot(q[0] + 0.075, q[2]) * 520) * sst(0.0, 0.01, abs(q[1])); } // growth rings
  }
  return 0;
}
// ---------------------------------------------------------------- colour
const PALE = lin('#8d908a'), NACRE = [lin('#d8d0e8'), lin('#c8e4e8'), lin('#e8d8d0'), lin('#d0e0d0')], SHELL = lin('#2a2620'), GRAVEL = lin('#8e8a80');
const _c = [0, 0, 0];
const nacre = (p, k) => { const t = (noise3(p[0] * 6, p[1] * 6, p[2] * 6) * 0.5 + 0.5 + k) * 3.99, i = floor(t) % 4, f = t - floor(t); return mix3(NACRE[i], NACRE[(i + 1) % 4], f); };
function paint(s, T) {
  const { p, n, part } = s, r = hypot(p[0], p[2]);
  switch (part.role) {
    case 'basin': {
      L.triplanar(T.stone, p, n, 0.7, 4, _c); const l = clamp(lum(_c) / lum(T.stone.mean), 0.5, 1.7);
      worley3(p[0] * 15, p[1] * 15, p[2] * 15, C1, 3);
      let col = GRAVEL.map(x => x * 0.55 * l * (0.75 + 0.5 * C1.id) * (1 - 0.5 * s.cav));
      const under = sst(POOL.water + 0.01, POOL.water - 0.1, p[1]);
      // under the water: pale and a little pearly (the spring's own shine), a darker eye where it wells up
      col = mix3(col, mix3(col, nacre(p, C1.id).map(x => x * 0.42), 0.45), under);
      col = col.map(x => x * (1 - 0.55 * sst(0.45, 0.05, r) * under));
      // the lip: moss and leaf litter where it meets the glade
      col = mix3(col, lin('#33482a').map(x => x * 0.5), sst(2.3, 2.6, r) * sst(0.0, 0.4, noise3(p[0] * 3, 1, p[2] * 3) * 0.5 + 0.5) * 0.8);
      return { col, metal: 0.25 * under * sst(2.2, 0.8, r), glow: 0.06 * under * sst(2.3, 0.5, r) };
    }
    case 'stone': {
      L.triplanar(T.stone, p, n, 0.9, 4, _c); const soft = mix3(_c, T.stone.mean, 0.7);                       // water-worn: the photo's marbling softened
      let col = stoneColour(soft, s, n, p, { toward: 0.88, tint: PALE, lichen: 0.25, moss: 0.7, mossLow: sst(0.25, 0.0, p[1]) * 0.6 }).map(x => x * (0.92 + 0.16 * noise3(p[0] * 1.3 + part.seed, p[1], p[2] * 1.3)));
      // the faces toward the pool shine a little, like the inside of a shell
      const toPool = clamp(-(n[0] * p[0] + n[2] * p[2]) / (r || 1)), sheen = toPool * sst(0.5, 0.05, p[1]) * 0.5;
      col = mix3(col, nacre(p, 0.3).map(x => x * 0.5), sheen * 0.6);
      return { col, metal: sheen * 0.4 };
    }
    case 'mussel': { const q = part.local(p[0], p[1], p[2]), worn = sst(0.3, 0.9, q[1] / 0.028) * sst(-0.02, 0.03, q[0]);
      return { col: mix3(SHELL.map(x => x * 0.8), nacre(p, 0.1).map(x => x * 0.6), worn), metal: 0.7 * worn }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'The Pearl Spring',
  scale: 0.5, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 256 },
  budget: { near: 3600, far: 460 },
  uvTol: { near: 0.02, far: 0.08 }, maxEdge: { near: 0.7, far: 2.4 },
  source: 2.4e6, voxel: 0.02, aoReach: 0.9, ground: -0.6,
  detail: { photo: 'wilds_boulder_stone', tile: 0.7, size: 256 },
  photos: { stone: 'wilds_boulder_stone' },
  parts, displace, paint,
};
