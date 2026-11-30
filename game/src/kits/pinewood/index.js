// Northwood's kit in the game: the pines planted too thick to pass along the wall (the valley's own pine, the edges'
// `pinewall` recipe), fallen pines lying across the needles (kits/bake/pieces/fallenpine.mjs), more ferns, and moss.
import { bakedKind } from '../fen/index.js';
import { noise, smooth } from '../../noise.js';
import FALLENPINE from '../bake/fallenpine.baked.js';

export function pineKinds(Q) {
  const T = Q.treeD;
  return [bakedKind('fallenpine', FALLENPINE, [T[0] * 1.2, T[1] * 0.9], { h: 2.2, solid: 0.9, cap: [160, 900] })];
}
// place: the edges' recipe (game/src/edges/places.js northwood): `pinewall` from..to (d) every metres
export function pineScatter(world, K, R, { add, clear }, place) {
  const PW = place.walls.find(L => L.piece === 'pinewall'), deep = world.deep, H0 = world.HALF;
  // the wall: pines too thick to pass, from the band's inner edge out past the border (the wind holds a witch, the trees
  // never snag her: region.js collide)
  if (PW) { const w0 = (1 - PW.to) * deep - 22, w1 = (1 - PW.from) * deep, S = PW.every;
    for (let z = -H0; z < H0; z += S) for (let x = -H0; x < H0; x += S) {
      const px = x + R() * S, pz = z + R() * S, wd = world.wallDist(px, pz); if (wd > w1 || wd < w0) continue;
      const k = smooth(w1, w1 - 25, wd); if (R() < 0.85 * k) add('pine', px, pz, 0.9 + R() * 0.6);
      else if (R() < 0.3) add('rock', px, pz, 0.8 + R() * 1.4);
    } }
  // fallen pines: one every so often across the forest floor, more near the ridges, none in the clearings
  if (K.fallenpine) for (let z = -H0; z < H0; z += 22) for (let x = -H0; x < H0; x += 22) {
    const px = x + R() * 22, pz = z + R() * 22, wd = world.wallDist(px, pz); if (wd < 15 || clear(px, pz, 14)) continue;
    if (world.slopeAt(px, pz) > 0.5 || R() > 0.32 + 0.3 * smooth(300, 60, wd)) continue;
    K.fallenpine.items.push([px, world.h(px, pz), pz, R() * 6.283, 0.85 + R() * 0.35]);
  }
  // more ferns where the canopy breaks
  for (let z = -H0; z < H0; z += 4) for (let x = -H0; x < H0; x += 4) {
    const px = x + R() * 4, pz = z + R() * 4; if (world.wallDist(px, pz) < 20 || clear(px, pz, 10)) continue;
    if (R() < 0.08 * smooth(0.5, 0.7, noise(px * 0.02 + 3, pz * 0.02))) add('fern', px, pz, 0.8 + R() * 0.7);
  }
}
