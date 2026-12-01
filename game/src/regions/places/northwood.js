// Northwood (region 5, Chapter V: Midnight): deep pine forest so thick it is night at noon, cut by the region kit's
// `ridge-walk` (as far as you could walk from the heart of the wood before the ridges). The wall from the edges' wall kit
// (game/src/edges/places.js): the ground rising into ridges, pines planted too thick to pass (the valley's own pine,
// placed here by the place's scatter), and fallen trunks with their root plates up. Inside: tall old pines shoulder to
// shoulder, fallen pines across the needles (kits/pinewood), ferns and moss, and the odd charcoal clearing.
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_northwood.js';
import DEADFALL from '../../edges/bake/deadfall.baked.js';
import { SHAPES } from '../../edges/wallkit.js';
import { fbm, noise, smooth } from '../../noise.js';
import { pineKinds, pineScatter } from '../../kits/pinewood/index.js';

const P = PLACES.northwood;
const LAND = P.walls.filter(L => L.shape && typeof SHAPES[L.shape](0.95, 0, 0, L) === 'number');
export default {
  ...P,
  farland: FARLAND,
  pieces: { deadfall: { tall: 3.2, solid: 1.2, wide: 12, baked: DEADFALL } },
  // the ridges of the wall (the kit's ridge shape, raised here: the region builder only reads its water shapes)
  ground(world, x, z, h) { const d = world.edgeD(x, z); for (const L of LAND) h += SHAPES[L.shape](d, x, z, L); return h; },
  // night at noon: pines everywhere, old and tall, crowded; a few birches in the clearings
  treeK: 1.3,
  treeScale(sp, R) { return sp === 'pine' ? 1.15 + R() * 0.45 : 1 + R() * 0.2; },
  species(world, x, z, sp, w, sd, R) { return R() < 0.95 ? 'pine' : 'birch'; },
  // the charcoal clearings: round glades where the burners worked, the trees kept back from them
  tree(world, x, z) { return !clearing(world, x, z); },
  grassK: (w, x, z) => 0.55,           // needles more than grass under the pines
  kinds: Q => pineKinds(Q),
  scatter: (world, K, R, f) => pineScatter(world, K, R, f, P),
  scatterLabel: 'the deep pines',
  where(world, p) {
    const wd = world.wallDist(p.x, p.z);
    return wd < 70 ? 'Where the pines grow too thick' : clearing(world, p.x, p.z) ? 'A charcoal clearing' : 'Under the pines';
  },
  bench: { spawn: 'Start, under the pines', forest: 'Deep pines', crest: 'Up on the ridge, looking in', lake: 'A charcoal clearing', shore: 'Across the wood, looking back', air: 'In the air over the pines' },
  stops: (world, list) => dryStops(world, list, (x, z) => clearing(world, x, z)),
};
// a few round clearings, 30 to 45 m across, where the charcoal burners worked
export function clearing(world, x, z) {
  if (!world._clear) { const c = world._clear = []; const m = world.middle; for (let k = 0; k < 7; k++) { const a = k * 2.4 + 0.7, r = world.deep * (0.25 + 0.4 * ((k * 0.618) % 1));
    c.push({ x: m.x + Math.cos(a) * r, z: m.z + Math.sin(a) * r, r: 15 + 8 * ((k * 0.37) % 1) }); } }
  for (const c of world._clear) if (Math.hypot(x - c.x, z - c.z) < c.r) return true;
  return false;
}
// the benchmark's stops for a dry place: the "lake" stop goes to a spot that wants(x, z), the "far shore" to the far side
// of the region from the start, looking back
export function dryStops(world, list, wants) {
  const W = world, sp = W.SPAWN, mid = W.middle, H = W.HALF; let best = null, far = null;
  for (let z = -H; z < H; z += 16) for (let x = -H; x < H; x += 16) {
    const wd = W.wallDist(x, z); if (wd < 120) continue;
    if (wants(x, z)) { const d = Math.hypot(x - sp.x, z - sp.z); if (d > 150 && (!best || d < best.d)) best = { x, z, d }; }
    const f = Math.hypot(x - sp.x, z - sp.z) - (wd < 160 ? 1e4 : 0); if (!far || f > far.f) far = { x, z, f };
  }
  const by = n => list.find(s => s.key === n);
  list[1] = { ...list[1], x: best ? best.x : mid.x, z: best ? best.z : mid.z, look: [sp.x, sp.z] };
  list[3] = { ...list[3], x: far.x, z: far.z, look: [sp.x, sp.z] };
  return list;
}
