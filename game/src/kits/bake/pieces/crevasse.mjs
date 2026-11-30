// The crevasse (Frostcrown Peaks' kit, region 8): a stretch of a crack in the glacier, set over the crevasses the land
// itself is cut with (the wall's band, and the crevasse field inside). About 16 m along the crack (x), its gap 5 m
// wide: on each side a lip of old ice whose inner face drops sheer into the blue dark (layered, fluted, cracked), the
// snow on top curling out over the gap in a cornice, icicles hanging from it; and a snow bridge sagging across the gap
// (the "crevasse bridges" of the lore: whether it holds is another matter). Ground (the lips' tops) at y = 0.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart } from '../../../edges/bake/lib_wood.mjs';
import { grainOf, grainAt } from '../../../edges/bake/lib_stone.mjs';
const { sin, cos, abs, max, min, pow, floor } = Math;
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const GAP = 2.5, DEPTH = 9;
const parts = [];
// the two lips: each a long block whose inner face is the crack's wall (a cut facing the gap), wavering along
for (const s of [-1, 1]) {
  parts.push(role(radialPart({ name: `lip ${s < 0 ? 'south' : 'north'}`, at: [0, -DEPTH, s * (GAP + 1.4)], height: DEPTH + 0.25, sink: 0.5, half: [8.4, 1.9], round: 5, taper: [0.05, 0.0], warp: 0.3, seed: s < 0 ? 41 : 42,
    cuts: [{ N: [0.05 * s, -0.02, -s], c: [0, 0, -s * 1.25] }, { N: [-0.96, 0.25, 0], c: [-8.0, 0, 0] }, { N: [0.96, 0.25, 0], c: [8.0, 0, 0] }] }), 'ice', { minTris: { near: 620, far: 100 } }));
  // the cornice: the snow's lip curling out over the gap
  parts.push(role(radialPart({ name: `cornice ${s < 0 ? 'south' : 'north'}`, at: [0.2 * s, -0.05, s * (GAP + 0.15)], height: 0.42, sink: 0.25, half: [7.6, 0.85], round: 2.6, taper: [0.2, 0.25], warp: 0.22, lean: [0.22 * s, 0], seed: s < 0 ? 43 : 44 }), 'snow', { minTris: { near: 240, far: 40 } }));
  // the snow beside it (the top of the lip, blending into the snowfield)
  parts.push(role(radialPart({ name: `snow ${s < 0 ? 'south' : 'north'}`, at: [0, -0.35, s * (GAP + 2.3)], height: 0.55, sink: 0.3, half: [8.6, 2.0], round: 2.2, taper: [0.1, 0.1], warp: 0.3, seed: s < 0 ? 45 : 46 }), 'snow', { minTris: { near: 200, far: 36 } }));
  // icicles under the cornice
  for (let i = 0; i < 10; i++) { const x = -6.5 + i * 1.45 + (hashi(i, s + 3) - 0.5) * 0.6, L = 0.5 + 1.8 * pow(hashi(i, s + 9), 1.5), z = s * (GAP - 0.45 + 0.15 * hashi(i, 4)), y = -0.25, r = 0.06 + 0.06 * hashi(i, 5);
    parts.push(role(tubePart({ name: `icicle ${s}${i}`, points: [[x, y, z], [x, y - L * 0.5, z + 0.02 * s], [x + 0.02, y - L, z + 0.03 * s]], radius: t => r * (1 - t) + 0.005, ends: [0.3, 'round'], seed: 80 + i + (s + 1) * 20 }), 'icicle', { minTris: { near: 16, far: 0 }, far: false })); }
}
// the snow bridge: a sagging arch of wind-packed snow across the gap
parts.push(role(tubePart({ name: 'snow bridge', points: [[2.0, -0.25, -GAP - 0.6], [2.25, -0.95, -1.2], [2.4, -1.15, 0.2], [2.55, -0.85, 1.5], [2.8, -0.25, GAP + 0.6]], radius: t => 0.75 + 0.35 * abs(t - 0.5) * 2, section: (a, t) => 1 + 0.9 * abs(sin(a)) - 0.45 * abs(cos(a)), ends: [0.4, 0.4], seed: 90 }), 'bridge', { minTris: { near: 220, far: 40 } }));

// ------------------------------------------------------------------ shape
const W1 = {}, W2 = {};
function displace(p, n, level, part) {
  if (part.role === 'icicle') return level === 'mid' ? 0 : 0.005 * sin(p[1] * 60 + 3 * noise3(p[0] * 9, p[1] * 3, p[2] * 9));
  if (part.role === 'snow' || part.role === 'bridge') {
    const top = sst(0.2, 0.75, n[1]); let d = 0.06 * fbm3(p[0] * 0.4, p[1] * 0.4, p[2] * 0.4, 2);
    if (level === 'mid') return d;
    const q = p[0] * 2.2 + 1.3 * noise3(p[2] * 0.6, p[1], 3), f = q - floor(q);
    d += 0.04 * (f < 0.25 ? f / 0.25 : 1 - (f - 0.25) / 0.75) * top * sst(0.3, 0.6, noise3(p[0] * 0.5, p[2] * 1.2, 1));
    d -= 0.02 * sst(0.1, -0.5, n[1]) * (0.5 + 0.5 * noise3(p[0] * 6, p[1] * 10, p[2] * 6));                   // the undersides: hollowed, fluted
    worley3(p[0] / 0.05, p[1] / 0.05, p[2] / 0.05, W1, 9); return d + 0.002 * (0.5 - W1.f1);
  }
  const wall = 1 - sst(0.5, 0.85, abs(n[1]));
  let d = 0.12 * fbm3(p[0] * 0.25, p[1] * 0.3, p[2] * 0.25, 2);
  if (level === 'mid') return d;
  worley3(p[0] / 0.4, p[1] / 0.32, p[2] / 0.4, W1, part.seed * 7); d -= wall * 0.035 * max(0, 1 - (W1.f1 / 0.75) ** 2);   // scallops
  d -= wall * 0.016 * (0.5 + 0.5 * sin(p[0] * 7 + 4 * noise3(p[0] * 0.4, p[1] * 0.15, p[2] * 0.4)));                   // flutes, down the wall
  const b = p[1] * 1.6 + 0.12 * p[0] + 0.4 * fbm3(p[0] * 0.15, p[1] * 0.1, p[2] * 0.2, 2), f = b - floor(b); d += wall * 0.012 * sst(0, 0.08, min(f, 1 - f)) * (hashi(floor(b), part.seed) < 0.5 ? -1 : 1);
  d -= 0.012 * (1 - sst(0, 0.006, abs(noise3(p[0] * 2.2, p[1] * 1.4, p[2] * 2.2 + 9))));
  worley3(p[0] / 0.12, p[1] / 0.12, p[2] / 0.12, W2, 61);
  { const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5; d += wall * 0.01 * clamp((p[0] / 0.12 - W2.cx) * gx + (p[1] / 0.12 - W2.cy) * gy + (p[2] / 0.12 - W2.cz) * gz, -0.8, 0.8); }
  return d + 0.003 * fbm3(p[0] * 12, p[1] * 12, p[2] * 12, 2);
}
// ------------------------------------------------------------------ the painting: snow on top, blue ice going dark with depth
const ICE = [0.16, 0.38, 0.6], DEEP = [0.004, 0.025, 0.08], WHITE = [0.34, 0.42, 0.5], SNOW = [0.3, 0.33, 0.41], BLUE = [0.12, 0.18, 0.3];
let GR = null; const _a = [0, 0, 0], _b = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  if (!GR) GR = grainOf(T.ice, 8);
  const { p, n, part } = s, down = sst(-0.5, -7, p[1]);
  if (part.role !== 'ice' && part.role !== 'icicle') { triplanar(T.snow, p, n, 2.2, 4, _a); const l = clamp(lum(_a) / lum(T.snow.mean), 0.6, 1.5);
    return { col: mix3(SNOW.map(x => x * (0.88 + 0.12 * l)), BLUE, clamp(0.6 * s.crev + 0.5 * s.cav + 0.5 * (1 - s.ao) + 0.45 * sst(0.2, -0.6, n[1]))), moss: 0 }; }
  triplanar(T.fall, p, n, 3.2, 4, _a); triplanar(T.ice, p, n, 2.6, 4, _b);
  const l = 0.6 * lum(_a) / lum(T.fall.mean) + 0.4 * lum(_b) / lum(T.ice.mean), g = grainAt(GR, p, n, 1.1), t = (0.6 + 0.4 * l) * (0.85 + 0.15 * g);
  let c = ICE.map(x => x * t);
  if (part.role === 'icicle') return { col: mix3(c, WHITE, 0.4), moss: 0 };
  c = mix3(c, WHITE.map(x => x * t), 0.3 * sst(0.55, 0.75, hashi(floor(p[1] * 1.6 + 0.12 * p[0]), part.seed)));
  c = mix3(c, DEEP, clamp(0.85 * s.cav + 0.55 * s.crev + 0.3 * (1 - s.ao)) * 0.7);
  c = mix3(c, DEEP, down * 0.92);                                         // into the dark
  const snow = sst(0.5, 0.8, n[1]) * sst(0.2, 0.5, s.ao) * (1 - down);
  return { col: mix3(c, SNOW, clamp(snow)), moss: 0 };
}
export default {
  title: 'Crevasse',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 2400, far: 380 },
  maxEdge: { near: 1.6, far: 6 },
  uvTol: { near: 0.12, far: 0.35 },
  spacing: 0.016,
  voxel: 0.08, aoReach: 3, aoRays: 36, ground: -DEPTH - 2,
  gain: 1,
  detail: { photo: 'shared_ice', tile: 1.3, size: 256 },
  photos: { fall: 'frozen_waterfall_ice', ice: 'shared_ice', snow: 'map_snow' },
  parts, displace, paint,
};
