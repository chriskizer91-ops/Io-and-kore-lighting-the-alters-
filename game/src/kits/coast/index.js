// The Stormwall's kit in the game (region 7): sea cliffs of granite where the headlands drop into the water (kits/bake/
// pieces/seacliff.mjs), shingle banks in the coves (shingle.mjs), and a few of the edges' sea stacks standing in the
// coves (the wall kit's own baked stack, game/src/edges/bake/seastack.baked.js). The land side's cliffs and the stacks
// along the sea side are the wall's (game/src/edges/places.js stormwall).
import { bakedKind } from '../fen/index.js';
import { noise, smooth } from '../../noise.js';
import SEACLIFF from '../bake/seacliff.baked.js';
import SHINGLE from '../bake/shingle.baked.js';
import SEASTACK from '../../edges/bake/seastack.baked.js';

export function coastKinds(Q) {
  const S = Q.smallD, D = Q.treeD;
  return [
    bakedKind('seacliff', SEACLIFF, [D[0] * 3.2, D[2] * 1.8], { h: 30, cap: [60, 400] }),
    bakedKind('shingle', SHINGLE, [S * 1.4, D[1] * 1.3], { h: 1.2, cap: [300, 1600] }),
    bakedKind('stack', SEASTACK, [D[0] * 4, D[2] * 2.4], { h: 42, cap: [12, 30] }),
  ];
}
// which way is the water from (x, z): a unit vector down the shore distance
function toWater(world, x, z) { const e = 3, gx = world.shoreAt(x + e, z) - world.shoreAt(x - e, z), gz = world.shoreAt(x, z + e) - world.shoreAt(x, z - e), l = Math.hypot(gx, gz) || 1; return [-gx / l, -gz / l]; }
export function coastScatter(world, K, R, { clear }, side) {
  const H0 = world.HALF, put = (k, x, y, z, rot, s) => K[k].items.push([x, y, z, rot, s]), taken = [];
  const free = (x, z, r) => !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < r + t[2]);
  // sea cliffs: on the steep faces at the water's edge, their faces to the sea, standing in the shallows
  for (let z = -H0; z < H0; z += 11) for (let x = -H0; x < H0; x += 11) {
    const px = x + R() * 11, pz = z + R() * 11, sd = world.shoreAt(px, pz); if (sd < 1 || sd > 14 || world.wallDist(px, pz) < 25) continue;
    if (world.slopeAt(px, pz) < 0.75 || clear(px, pz, 30) || !free(px, pz, 12)) continue;
    // walk down the face to its foot (where the ground meets the water), and stand the cliff there, its back to the face
    const [wx, wz] = toWater(world, px, pz), s = 0.55 + 0.45 * R(); if (world.h(px, pz) < world.WL + 8) continue;
    let fx = px, fz = pz; for (let k = 0; k < 30 && world.h(fx, fz) > world.WL + 1.5; k++) { fx += wx * 2; fz += wz * 2; }
    if (world.h(fx, fz) > world.WL + 1.5 || !free(fx, fz, 12)) continue;
    fx -= wx * 3 * s; fz -= wz * 3 * s;
    put('seacliff', fx, Math.min(world.h(fx, fz), world.WL + 0.5) - 0.8, fz, Math.atan2(-wx, -wz) + (R() - 0.5) * 0.3, s); taken.push([fx, fz, 10 * s]);
  }
  // shingle: the coves' gentle shores, end to end along the strandline, the banks' fronts to the sea
  for (let z = -H0; z < H0; z += 5.5) for (let x = -H0; x < H0; x += 5.5) {
    const px = x + R() * 5.5, pz = z + R() * 5.5, sd = world.shoreAt(px, pz); if (sd < 2 || sd > 9 || world.wallDist(px, pz) < 18) continue;
    if (world.slopeAt(px, pz) > 0.3 || clear(px, pz, 6) || !free(px, pz, 2)) continue;
    if (R() > 0.65 * smooth(0.3, 0.55, noise(px * 0.01 + 4, pz * 0.01))) continue;
    const [wx, wz] = toWater(world, px, pz); put('shingle', px, world.h(px, pz) - 0.45, pz, Math.atan2(-wx, -wz) + (R() - 0.5) * 0.25, 0.8 + R() * 0.45); taken.push([px, pz, 3]);
  }
  // a few sea stacks out in the coves (not on the sea side's wall: those are the edge's)
  let n = 0;
  for (let k = 0; k < 4000 && n < 7; k++) {
    const px = (R() - 0.5) * 2 * H0, pz = (R() - 0.5) * 2 * H0, sd = world.shoreAt(px, pz);
    if (sd > -28 || sd < -90 || world.wallDist(px, pz) < 70 || !free(px, pz, 40)) continue;
    put('stack', px, world.h(px, pz) - 0.5, pz, R() * 6.283, 0.35 + 0.3 * R()); taken.push([px, pz, 30]); n++;
  }
}
