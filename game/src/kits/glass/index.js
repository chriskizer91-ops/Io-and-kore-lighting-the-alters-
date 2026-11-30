// The Glass Desert's kit in the game: glass dunes and glass shards (baked models: kits/bake/pieces/), the wall of
// sandstorm seen at the edge (kits/dry/storm.js), and where they go. The region builder calls glassKinds(Q) for the
// kinds and glassScatter() to place them.
import { noise, fbm, smooth } from '../../noise.js';
import SCRUB from '../bake/scrub.baked.js';
import { dryKind, alongTo } from '../dry/index.js';
import { stormCurtain } from '../dry/storm.js';
import { scrubField } from '../mesa/index.js';
import GLASSDUNE from '../bake/glassdune.baked.js';
import GLASSSHARDS from '../bake/glassshards.baked.js';

export function glassKinds(Q) {
  const T = Q.treeD, S = Q.smallD;
  return [
    dryKind('glassdune', GLASSDUNE, [T[0] * 2.0, T[2] * 1.2], { h: 2.2, cap: [400, 3000], shine: true }),
    dryKind('glassshards', GLASSSHARDS, [S * 1.4, T[2] * 0.8], { h: 3, solid: 1.0, cap: [600, 5000], shine: true }),
    dryKind('scrub', SCRUB, [S * 1.2, T[1] * 1.1], { h: 1.4, cap: [700, 5000] }),
  ];
}
// o: { glassAt(x, z), duneAt(x, z), wind: [cos, sin] } from the place file
export function glassScatter(world, K, R, { clear }, o) {
  const H0 = world.HALF, put = (k, x, y, z, rot, s) => K[k].items.push([x, y, z, rot, s]), [wc, ws] = o.wind;
  // glass dunes: along the dune crests where the dunes are glass, the slip face (the piece's +z) down the wind
  for (let z = -H0; z < H0; z += 9) for (let x = -H0; x < H0; x += 9) {
    const px = x + R() * 9, pz = z + R() * 9; if (world.wallDist(px, pz) < 40 || clear(px, pz, 20)) continue;
    const g = o.glassAt(px, pz); if (g < 0.55) continue;
    // near a crest: higher than the dune a few metres either way along the wind
    const d0 = o.duneAt(px, pz), up = Math.max(o.duneAt(px + wc * 6, pz + ws * 6), o.duneAt(px - wc * 6, pz - ws * 6));
    if (d0 < up - 0.3 || d0 < 0) continue;
    if (R() < 0.55) put('glassdune', px, world.h(px, pz) - 0.35, pz, alongTo(-ws, wc) + (R() - 0.5) * 0.3, 0.7 + R() * 0.6);
  }
  // glass shards: the glass fields that ring in the wind, scattered over the glass and thickest round the Old Burn
  for (let z = -H0; z < H0; z += 6) for (let x = -H0; x < H0; x += 6) {
    const px = x + R() * 6, pz = z + R() * 6; if (world.wallDist(px, pz) < 30 || clear(px, pz, 12)) continue;
    const g = o.glassAt(px, pz); if (g < 0.4) continue;
    const field = smooth(0.0, 0.35, noise(px * 0.012 + 5, pz * 0.012 - 9) * 0.8 + fbm(px * 0.05, pz * 0.05, 2) * 0.3) + (o.burn ? o.burn(px, pz) : 0);
    if (R() < 0.38 * field * g) put('glassshards', px, world.h(px, pz) - 0.1, pz, R() * 6.283, 0.6 + R() * 0.9);
  }
  // desert scrub on the sand between the dunes (not on the glass, not on the dunes' steep slip faces)
  scrubField(world, K, R, clear, (x, z) => { const w = world.weights(x, z, ['desert', 'mesa']); return (w.desert + w.mesa * 0.4) * (1 - o.glassAt(x, z)) * (1 - smooth(0.25, 0.45, world.slopeAt(x, z))); }, o.scrubK ?? 0.8);
  // the wall of sandstorm, seen
  world.stormFx = stormCurtain(world, { col: [0.44, 0.34, 0.2], alpha: 0.8, height: 190, speed: 14 });
}
