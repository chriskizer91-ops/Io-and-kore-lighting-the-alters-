// The Heartisle (region 11, Chapter XI: The Eleventh Altar): the island in the middle of the Hearthsea, open grass,
// and the ruin of Hearthstone Keep inside its ring wall of ten towers. The map's island is the cut's (the keep's end of
// it, made an island of its own by tools/regionkit/island.py: a strait of strong current between it and the rest).
// The wall on foot is the sea itself (game/src/edges/places.js: the shore drops away, currents too strong to swim, and
// low rocks in the race where the current breaks). The keep, its towers, the greatest altar and the drowned causeway
// are game/src/heartisle/ (keep.js), placed on the levelled site the cutter kept for them.
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_heartisle.js';
import SEASTACK from '../../edges/bake/seastack.baked.js';
import { fbm, noise, smooth } from '../../noise.js';
import { keepKinds, keepScatter, keepCollide, keepFloor, keepUpdate, keepWhere, keepBench, roadAt, keepSite, KEEP } from '../../heartisle/keep.js';

const P = PLACES.heartisle;
export default {
  ...P,
  farland: FARLAND,
  pieces: { seastack: { tall: 42, solid: 7, wide: 16, baked: SEASTACK } },
  // the Hearthsea: deep, dark blue-green, with a lot of the night sky in it
  water: { deep: [0.006, 0.03, 0.05], sky: 0.3, murk: 0.15 },
  // the sea round the island: shelving from the shingle, deep past the reef; along the drowned causeway its bed is the
  // sunken spit, a little over a metre down, so the causeway's stones lie awash
  bowl(world, x, z, d) {
    const r = roadAt(world, x, z);
    const open = Math.min(14, 0.4 + d * 0.07 + d * d * 0.0004) + fbm(x * 0.05, z * 0.05, 2) * 0.4 * smooth(2, 10, d);
    if (r && r.drowned) { const k = 1 - smooth(r.w * 0.5 + 4, r.w * 0.5 + 26, r.d); return open * (1 - k) + (1.15 + 0.25 * fbm(x * 0.2, z * 0.2, 2)) * k; }
    return open;
  },
  // the old road up from the shore to the gate: laid on the map's own slope (its detail smoothed out), a cut bench where
  // the slope is steep
  ground(world, x, z, h, L, sd, w) {
    const r = roadAt(world, x, z); if (!r || r.drowned) return h;
    const k = 1 - smooth(r.w * 0.5, r.w * 0.5 + 5, r.d);
    return k > 0 ? h * (1 - k) + (world.mapH(x, z) * 0.5 + r.y * 0.5 + 0.12) * k : h;
  },
  // the road's paving shows through as gravel and bare stone; no long grass on it
  grassK: (w, x, z) => 0.94,   // (a little thinner than the valley's: the island's whole count then sits at the valley's budget, keep included)
  paint(world, x, z, h, slope, sd, w, BM, BM2, o) {   // the region builder's call, as lands5 and lands8 use it
    // the great hall's floor: old flagstones, bare (no long grass), a little gravel
    const S = keepSite(world); if (S) { const d = Math.hypot(x - S.x, z - S.z); if (d < 21) { const k = 1 - smooth(18.5, 21, d); BM[o] *= 1 - k; BM[o + 2] *= 1 - k; BM[o + 3] = Math.max(BM[o + 3], 255 * k * 0.85); BM2[o + 1] = Math.max(BM2[o + 1], 255 * k * 0.5 * (0.5 + 0.5 * noise(x * 0.4, z * 0.4))); } }
    const r = roadAt(world, x, z); if (!r || r.drowned) return;
    const k = 1 - smooth(r.w * 0.5 - 0.5, r.w * 0.5 + 1.2, r.d);
    if (k > 0) { BM[o] *= 1 - k * 0.85; BM[o + 2] *= 1 - k; BM2[o + 1] = Math.max(BM2[o + 1], 255 * k * (0.6 + 0.4 * noise(x * 0.3, z * 0.3))); }
  },
  // open grass: a few wind-bent trees in the hollows, mostly oak and birch; no giant caps out here
  treeK: 0.28,
  tree(world, x, z, h, sd, R) { return !roadAt(world, x, z, 12) && h < 150; },
  species(world, x, z, sp, w, sd, R) { return sp === 'cap' || sp === 'willow' ? (R() < 0.7 ? 'oak' : 'birch') : sp === 'pine' && R() < 0.6 ? 'oak' : sp; },
  treeScale(sp, R) { return 0.7 + R() * 0.35; },
  lilyK: 0, reedK: 0.25,
  kinds: Q => keepKinds(Q),
  scatter: (world, K, R, f) => keepScatter(world, K, R, f),
  scatterLabel: 'Hearthstone Keep',
  collide: (world, p, r) => keepCollide(world, p, r),
  floor: (world, x, y, z) => keepFloor(world, x, y, z),
  update: (world, dt, t, cam) => keepUpdate(world, dt, t, cam),
  extraTris: () => KEEP.extraTris || 0,
  keep: KEEP,   // (the keep's own controls, for the chapter and the tests: KEEP.rite, KEEP.altar, KEEP.site)
  where(world, p) {
    const k = keepWhere(world, p); if (k) return k;
    const sd = world.shoreAt(p.x, p.z);
    return sd < -2 ? 'In the Hearthsea' : sd < 6 ? 'On the shingle' : 'On the open grass';
  },
  stops: (world, stops) => keepBench(world, stops),   // lands5's hook (the builder's list in, the place's out)
  bench: { spawn: 'Start, at the causeway\'s foot', lake: 'Swimming in the Hearthsea', forest: 'The open grass', shore: 'Across the island, looking back', crest: 'High ground, looking in', wall: 'The current, up close', air: 'In the air over the keep' },
};
