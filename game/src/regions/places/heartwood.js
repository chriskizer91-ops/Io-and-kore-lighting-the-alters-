// The Heartwood (region 4, Chapter IV: The Tolling): the mixed old forest round its small lakes, each at its own level,
// with the ruins of Coven's towns. The wall from the edges' wall kit (game/src/edges/places.js: ancient trunks shoulder
// to shoulder, briar between them, the old town walls half swallowed), green lakes, enormous trees, and its kits.
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_heartwood.js';
import THICKET_BRIAR from '../../edges/bake/thicket_briar.baked.js';
import TRUNK from '../../edges/bake/trunk.baked.js';
import RUINWALL from '../../edges/bake/ruinwall.baked.js';
import { ruinKinds, ruinScatter, ruinCollide } from '../../kits/ruins/index.js';

const P = PLACES.heartwood;
export default {
  ...P,
  farland: FARLAND,
  pieces: {
    trunk: { tall: 50, solid: 4.2, wide: 18, baked: TRUNK },
    thicket: { tall: 5, solid: 3.6, wide: 8, bakes: { briar: THICKET_BRIAR } },
    ruinwall: { tall: 6, solid: 2.0, wide: 10, low: 3, sink: 1.3, baked: RUINWALL },
  },
  // the green lakes: a deep moss-green under the trees
  water: { deep: [0.008, 0.035, 0.02], sky: 0.2, murk: 0.3 },
  // the richest land on Aethermoor while its altar burned: the trees grew enormous (oaks most of all)
  treeK: 1.15,
  treeScale(sp, R) { return sp === 'oak' ? 1.35 + R() * 0.5 : sp === 'pine' ? 1.15 + R() * 0.3 : 1.1 + R() * 0.25; },
  species(world, x, z, sp, w, sd, R) { if (sp === 'pine' && w.leafy > 0.35 && R() < 0.5) return R() < 0.6 ? 'oak' : 'birch'; return sp; },
  kinds: Q => ruinKinds(Q),
  scatter: (world, K, R, f) => ruinScatter(world, K, R, f),
  scatterLabel: 'the old towns',
  collide: (world, p, r) => ruinCollide(world, p, r),
  lilyK: 1.5,
  where(world, p) {
    const sd = world.shoreAt(p.x, p.z);
    if (sd < -2) return 'In a green lake';
    for (const t of world.sites) if (Math.hypot(p.x - t.x, p.z - t.z) < t.r + 10) return t.name;
    return sd < 18 ? 'On a lake shore' : 'Under the old trees';
  },
  bench: { air: 'In the air over the lakes', forest: 'Deep old forest', crest: 'High ground, looking in', lake: 'Swimming in a green lake', shore: 'Across the lake, looking back' },
};
