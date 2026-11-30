// Bogmire Fen (region 3, Chapter III: Lamps of the Black Fen): what the region builder needs beyond the map's cut.
// The wall from the edges' wall kit (game/src/edges/places.js: deep black water, drowned thickets and stumps, a current),
// the black water's look, the fen's ground (low peat banks and tussocks just above the water), and its kits.
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_bogmire.js';
import THICKET_DROWNED from '../../edges/bake/thicket_drowned.baked.js';
import STUMPS from '../../edges/bake/stumps.baked.js';
import { fbm, noise, smooth } from '../../noise.js';
import { fenKinds, fenScatter } from '../../kits/fen/index.js';

const P = PLACES.bogmire;
export default {
  ...P,
  farland: FARLAND,
  // the wall kit's pieces this place uses (numbers as in game/src/edges/wallkit.js)
  pieces: {
    thicket: { tall: 5, solid: 3.6, wide: 8, bakes: { drowned: THICKET_DROWNED } },
    stumps: { tall: 3.6, solid: 1.0, wide: 4, baked: STUMPS },
  },
  // black water: peat-stained, very dark, little sky in it except at a glancing look, darker patches drifting
  water: { deep: [0.006, 0.012, 0.010], sky: 0.06, murk: 0.7, fres: 0.45 },
  // the channels and pools: shallow at the edges (wade), deep enough to swim in the middle; past the wall's band the
  // deep black water (the kit's deepwater: 7 m and more)
  bowl(world, x, z, d) {
    const ch = Math.min(3.4, 0.25 + d * 0.16 + d * d * 0.004);
    const e = world.edgeD(x, z), band = smooth(0.9, 0.95, e);
    return Math.max(ch, band * (7 + 4 * smooth(0.95, 1.05, e))) + fbm(x * 0.06, z * 0.06, 2) * 0.25 * smooth(2, 10, d);
  },
  // the fen is low and almost flat: peat banks a little above the water, tussocks, the odd low hummock of drier ground
  ground(world, x, z, h, L, sd, w) {
    const f = Math.min(1, w.fen + w.lake + w.river);
    if (f <= 0) return h;
    const tus = Math.max(0, noise(x * 0.55, z * 0.55) - 0.55) * 0.9;                       // tussocks: knee-high clumps
    const hum = smooth(0.45, 0.75, fbm(x * 0.012 + 9, z * 0.012 - 4, 3)) * 1.6;           // drier hummocks, here and there
    const bank = L + 0.35 + 0.9 * smooth(0, 45, sd) + hum + tus + fbm(x * 0.09, z * 0.09, 2) * 0.18;
    return h * (1 - f) + Math.min(h, bank) * f;
  },
  // the fen's ground is reed and sedge more than grass: less of the valley's grass, the reed beds stand in for it
  grassK: (w, x, z) => 1 - 0.5 * Math.min(1, w.fen + w.lake + w.river),
  treeK: 0.22,                       // the fen is open: a few birches on the hummocks, the odd willow by the water
  species(world, x, z, sp, w, sd, R) { return sd < 25 && R() < 0.25 ? 'willow' : 'birch'; },
  lilyK: 1.2, reedK: 0.7,                // the valley's small reeds and lilies, between the fen's own stands
  kinds: Q => fenKinds(Q),
  scatter: (world, K, R, f) => fenScatter(world, K, R, f),
  scatterLabel: 'the reed beds',
  where(world, p) {
    const sd = world.shoreAt(p.x, p.z);
    return sd < -2 ? 'In the black water' : sd < 4 ? 'At the water\'s edge' : 'On the peat';
  },
  bench: { spawn: 'Start, on the peat', air: 'In the air over the fen', forest: 'Reed beds', crest: 'A peat hummock, looking in', lake: 'Wading the channels', shore: 'Across the channels, looking back' },
};
