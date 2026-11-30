// A lookout cairn on Mirrormere's crater rim (docs/lore/3-places.md 2: "the crater rim's lookout cairns"): flat rim
// stones stacked by hand into a pillar the height of a tall man, each a little smaller than the one under it and set
// a little askew, a pointed cap stone stood on end at the top, a few stones fallen at its foot. Old and weathered:
// crusts of pale lichen on the upper stones, moss on the lower, dark gaps where the stones bear on each other.
// Ground at y = 0, the stack round the y axis. The same model stands at all three lookouts, turned differently.
import { blobPart, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, L, stoneColour } from './common.mjs';
const { sin, cos, abs, max, min, pow, PI, hypot, atan2, floor, sqrt } = Math;

const parts = [];
// a flat stone: a squashed, rounded slab with an uneven outline (its radius round the y axis wanders), flat-ish faces
function slab(name, at, rx, rz, th, rot, seed, role = 'stone') {
  const p = blobPart({ name, at, rot, seed,
    radius: d => { const a = atan2(d[2], d[0]), wob = 1 + 0.16 * noise3(cos(a) * 1.3 + seed, sin(a) * 1.3, seed * 0.3) + 0.06 * noise3(cos(a) * 4, sin(a) * 4, seed);
      const e = 1 / pow(pow(abs(d[0]) / (rx * wob), 3.2) + pow(abs(d[1]) / (th / 2), 3.6) + pow(abs(d[2]) / (rz * wob), 3.2), 1 / 3.4); return e; } });
  p.role = role; p.seed = seed; p.minTris = { near: 120, far: 16 }; parts.push(p); return p;
}
// the stack
const STACK = [[1.0, 0.82, 0.44], [0.84, 0.78, 0.3], [0.8, 0.62, 0.38], [0.64, 0.66, 0.26], [0.62, 0.5, 0.33], [0.5, 0.48, 0.22], [0.46, 0.36, 0.28], [0.34, 0.3, 0.19]];
let y = -0.12;
STACK.forEach(([rx, rz, th], k) => {
  const off = [0.1 * sin(k * 2.3 + 1), 0, 0.09 * cos(k * 1.7 + 2)], tilt = [0.1 * sin(k * 3.1), k * 1.3 + 0.3, 0.09 * cos(k * 2.2)];
  slab('stone ' + (k + 1), [off[0], y + th / 2, off[2]], rx, rz, th, tilt, 10 + k);
  y += th * 0.9;
});
export const TOP = y;
// the cap stone: a slab stood on end, its top broken to a point, leaning a touch
parts.push(Object.assign(blobPart({ name: 'cap stone', at: [0.03, y + 0.27, 0.01], rot: [0.07, 0.5, -0.06], seed: 30,
  radius: d => { const up = d[1], k = 1 - 0.6 * sst(-0.1, 1, up) * (0.7 + 0.3 * sst(-1, 1, d[0])), w = 0.21 * k, t = 0.085, h = 0.34;
    return 1 / pow(pow(abs(d[0]) / w, 3) + pow(abs(d[1]) / h, 3) + pow(abs(d[2]) / t, 3), 1 / 3) * (1 + 0.08 * noise3(d[0] * 3, d[1] * 3, d[2] * 3)); } }), { role: 'stone', seed: 30, minTris: { near: 160, far: 16 } }));
// stones fallen at its foot, and a couple set round it as a kerb
[[1.25, 0.2, 0.24, 0.18], [0.9, 1.1, 0.2, 0.16], [-1.15, 0.55, 0.26, 0.2], [-0.4, -1.2, 0.3, 0.2], [0.7, -1.05, 0.18, 0.14]].forEach(([x, z, r, th], i) =>
  slab('foot stone ' + (i + 1), [x, th * 0.3, z], r * 1.3, r, th, [0.25 * sin(i * 2), i * 1.3, 0.3 * cos(i * 3)], 40 + i, 'foot'));

// ---------------------------------------------------------------- relief: split faces, pits, grain
const C1 = {}, C2 = {};
function displace(p, n, level, part) {
  const s = part.seed;
  if (level === 'mid') return 0.018 * fbm3(p[0] * 2.2 + s, p[1] * 2.2, p[2] * 2.2, 2);
  worley3(p[0] * 4.5 + s, p[1] * 4.5, p[2] * 4.5, C1, s); worley3(p[0] * 13 + s, p[1] * 13, p[2] * 13, C2, s + 3);
  let d = -0.009 * sst(0.22, 0.02, C1.f2 - C1.f1) - 0.0035 * sst(0.18, 0.02, C2.f2 - C2.f1);   // the stone's split facets, big and small
  d += 0.004 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3) + 0.0012 * noise3(p[0] * 60, p[1] * 60, p[2] * 60);
  d -= 0.0025 * sst(0.25, 0.05, C2.f1) * sst(0.5, 0.8, noise3(p[0] * 7, p[1] * 7, p[2] * 7));    // pits
  // the thin bedding layers on the slabs' edges
  d += 0.0018 * sin(p[1] * 140 + noise3(p[0] * 3, p[1] * 3, p[2] * 3) * 5) * sst(0.7, 0.2, abs(n[1]));
  return d;
}
// ---------------------------------------------------------------- colour
const _c = [0, 0, 0], _m = [0, 0, 0], CRUST = lin('#b4b49a'), CRUSTY = lin('#c2a85a'), CRUSTO = lin('#b07a3a');
function paint(s, T) {
  const { p, n, part } = s;
  L.triplanar(T.stone, p, n, 1.1, 4, _c); L.triplanar(T.cliff, p, n, 1.8, 4, _m);
  const ph = mix3(_c, _m, 0.55 + 0.3 * noise3(p[0] * 2, p[1] * 2, p[2] * 2));
  const height = clamp(p[1] / 2.4), foot = part.role === 'foot';
  let col = stoneColour(ph, s, n, p, { toward: 0.74, tint: lin('#777c77'), lichen: 0.15, moss: foot ? 1.0 : 0.6, mossLow: foot ? 0.35 * sst(0.0, 0.7, n[1]) : sst(0.6, 0.0, p[1]) * 0.6 });
  // lichen crusts: rosettes of pale grey-green, some yellow, a few orange, more high up and on what faces the weather
  worley3(p[0] * 7 + 3, p[1] * 7, p[2] * 7, C1, 5);
  const ros = sst(0.36, 0.18, C1.f1) * sst(0.35, 0.65, noise3(p[0] * 1.6, p[1] * 1.6 + 4, p[2] * 1.6) * 0.5 + 0.5 + 0.35 * height + 0.2 * n[1]);
  const kind = C1.id, lc = kind < 0.6 ? CRUST : kind < 0.88 ? CRUSTY : CRUSTO;
  col = mix3(col, lc.map(x => x * 0.42 * (0.85 + 0.3 * noise3(p[0] * 30, p[1] * 30, p[2] * 30))), clamp(ros) * (foot ? 0.4 : 0.85) * (1 - s.cav));
  // where the stones bear on each other: dark, damp
  return { col: col.map(x => x * (0.75 + 0.25 * s.ao)) };
}

export default {
  title: 'A lookout cairn',
  scale: 0.6, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 128, glow: 128 },
  budget: { near: 2400, far: 320 },
  uvTol: { near: 0.02, far: 0.08 }, maxEdge: { near: 0.6, far: 2 },
  source: 2.4e6, voxel: 0.02, aoReach: 1.0, ground: 0,
  detail: { photo: 'wilds_boulder_stone', tile: 0.8, size: 256 },
  photos: { stone: 'wilds_boulder_stone', cliff: 'shared_rock_cliff' },
  parts, displace, paint,
};
