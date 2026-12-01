// Harvest Downs (region 6, Chapter VI: The Reaping): a wide vale of farmland in rolling chalk downs, a river round it,
// the richest farms in the north, left standing the year the harvest altar went out. Cut by the region kit as the map's
// farmland (`kind-patch`), with a river ring (`ring`: its water follows the land just inside the border). The wall from
// the edges' wall kit (game/src/edges/places.js): the river carries you back to your own bank, the high chalk downs rise
// behind it. Inside: a patchwork of fields (kits/farm/fields.js) of wild wheat, old corn, fallow meadow and stubble,
// hedgerows round them, the ruined farms, the great barn and the windmill (kits/farm).
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_harvest.js';
import { SHAPES } from '../../edges/wallkit.js';
import { fbm, noise, smooth } from '../../noise.js';
import { fieldsOf, fieldK } from '../../kits/farm/fields.js';
import { farmKinds, farmScatter, farmCollide } from '../../kits/farm/index.js';
import { dryStops } from './northwood.js';

const P = PLACES.harvest;
const LAND = P.walls.filter(L => L.shape && typeof SHAPES[L.shape](0.95, 0, 0, L) === 'number');
export default {
  ...P,
  farland: FARLAND,
  pieces: {},
  // the bare earth and straw of the fields: a warm gold-brown under the moon
  sandColor: [0.24, 0.16, 0.07],
  // the river: its own water (the cut's ring level); a little deeper than a lake's edge, so it must be swum
  bowl(world, x, z, d) { return Math.min(4.2, 0.6 + d * 0.22); },
  // the downs beyond the river (the kit's downs shape, raised here); soft lynchets (old field terraces) on the slopes
  ground(world, x, z, h, L, sd, w) {
    const d = world.edgeD(x, z); for (const L2 of LAND) h += SHAPES[L2.shape](d, x, z, L2);
    return h + fbm(x * 0.05, z * 0.05, 2) * 0.25 * w.farm;
  },
  // the ground's colours: each field its own (the sand channel is the bare earth and straw; poppies are the flowers)
  paint(world, x, z, h, slope, sd, w, BM, BM2, o) {
    const k = fieldK(world, x, z, w, slope); if (k <= 0.01) return;
    const f = fieldsOf(world).at(x, z), hedge = 1 - smooth(1.5, 4, f.edge), v = 0.85 + 0.3 * noise(x * 0.05 + f.id, z * 0.05);
    const C = { wheat: [0.1, 0.85, 0.5, 0], corn: [0.08, 0.65, 0.15, 0.25], fallow: [0.85, 0.05, 0.95, 0], stubble: [0.12, 1, 0.1, 0] }[f.crop];   // (grass, earth, flowers, litter): under the crops, little grass
    const g = BM[o] / 255, fl = BM[o + 2] / 255, fo = BM[o + 1] / 255, sa = BM2[o + 3] / 255;
    const m = k * (1 - hedge);
    BM[o] = 255 * (g * (1 - m) + Math.min(1, C[0] * v) * m * (g > 0.05 ? 1 : 0.3));
    BM[o + 2] = 255 * (fl * (1 - m) + C[2] * m * smooth(0.35, 0.6, noise(x * 0.03 + f.id * 7, z * 0.03)));
    BM[o + 1] = 255 * Math.min(1, fo * (1 - m) + C[3] * m + hedge * k * 0.5);
    BM2[o + 3] = 255 * Math.max(sa * (1 - m), C[1] * v * m * 0.8);
  },
  treeK: 0.3,                          // open farmland: trees stand in the hedgerows and along the river
  tree(world, x, z, h, sd, R) { for (const t of world.sites) if (Math.hypot(x - t.x, z - t.z) < t.r + 40) return false; const w = world.weights(x, z, ['farm']); if (w.farm < 0.3) return true; const f = fieldsOf(world).at(x, z); return f.edge < 3 && R() < 0.25; },
  species(world, x, z, sp, w, sd, R) { return sd < 30 && R() < 0.5 ? 'willow' : R() < 0.75 ? 'oak' : 'birch'; },
  kinds: Q => farmKinds(Q),
  scatter: (world, K, R, f) => farmScatter(world, K, R, f),
  scatterLabel: 'the fields and farms',
  collide: (world, p, r) => farmCollide(world, p, r),
  where(world, p) {
    const sd = world.shoreAt(p.x, p.z); if (sd < -1.5) return 'In the river';
    for (const t of world.sites) if (Math.hypot(p.x - t.x, p.z - t.z) < t.r + 8) return t.name;
    if (sd < 25) return 'On the river bank';
    const f = fieldsOf(world).at(p.x, p.z);
    return { wheat: 'In the uncut wheat', corn: 'In the old corn', fallow: 'In a fallow meadow', stubble: 'In the stubble' }[f.crop];
  },
  bench: { spawn: 'Start, in the fields', forest: 'The windmill', crest: 'Up on the downs, looking in', lake: 'The great barn', shore: 'Across the vale, looking back', air: 'In the air over the vale', wall: 'The river, up close' },
  stops(world, list) {
    const S = dryStops(world, list, () => false), mill = world.sites[0], barn = world.sites[1];
    S[2] = { ...S[2], x: mill.x + 30, z: mill.z + 22, look: [mill.x, mill.z] };
    S[1] = { ...S[1], x: barn.x - 40, z: barn.z - 30, look: [barn.x, barn.z] };
    return S;
  },
};
