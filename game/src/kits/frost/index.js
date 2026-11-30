// Frostcrown Peaks' kit in the game: snow drifts, ice walls and crevasses (baked models: kits/bake/pieces/), the
// whiteout seen at the wall (kits/dry/storm.js), and where they all go. The region builder (regions/region.js) calls
// frostKinds(Q) for the kinds and frostScatter() to place them.
import { noise, fbm, smooth } from '../../noise.js';
import { dryKind, faceTo, alongTo, downhill } from '../dry/index.js';
import { stormCurtain } from '../dry/storm.js';
import SNOWDRIFT from '../bake/snowdrift.baked.js';
import ICEWALL from '../bake/icewall.baked.js';
import CREVASSE from '../bake/crevasse.baked.js';

export const WIND = { a: 0.62 };                       // the prevailing wind (the drifts lie along it); as the place file
// the crevasse field inside the snowfield: cracks across the glacier's flow in one stretch of it (see the place file)
export function frostKinds(Q) {
  const S = Q.smallD, T = Q.treeD;
  return [
    dryKind('snowdrift', SNOWDRIFT, [T[0] * 1.6, T[2] * 0.9], { h: 1.2, cap: [900, 6000] }),
    dryKind('icewall', ICEWALL, [T[0] * 2.4, T[2] * 1.4], { h: 9, solid: 4.5, cap: [200, 2000], shine: true }),
    dryKind('crevasse', CREVASSE, [T[0] * 2.2, T[2] * 1.2], { h: 2, cap: [200, 1600], shine: true }),
  ];
}
export function frostScatter(world, K, R, { clear }) {
  const H0 = world.HALF, P = world.place, put = (k, x, y, z, rot, s) => K[k].items.push([x, y, z, rot, s]);
  const wa = WIND.a, wx = Math.cos(wa), wz = Math.sin(wa);
  // snow drifts: everywhere the snow lies open and gentle, their long axis down the wind, in loose fields
  for (let z = -H0; z < H0; z += 11) for (let x = -H0; x < H0; x += 11) {
    const px = x + R() * 11, pz = z + R() * 11; if (world.wallDist(px, pz) < 30 || clear(px, pz, 16)) continue;
    const sn = world.b2(px, pz, 3), dh = downhill(world, px, pz);
    if (sn < 0.6 || dh.s > 0.32 || world.b(px, pz, 3) > 0.3 || (P.crevAt && P.crevAt(px, pz) > 0.02)) continue;
    const field = smooth(0.2, 0.55, noise(px * 0.006 + 21, pz * 0.006 - 3) * 0.7 + fbm(px * 0.02, pz * 0.02, 2) * 0.4);
    if (R() < 0.38 * field) put('snowdrift', px, world.h(px, pz) - 0.12, pz, alongTo(wx, wz) + (R() - 0.5) * 0.5, 0.45 + R() * R() * 1.1);
  }
  // ice walls: where the snow lies steep (the glacier's broken edges), facing down the slope, shoulder to shoulder
  const walls = [];
  for (let z = -H0; z < H0; z += 9) for (let x = -H0; x < H0; x += 9) {
    const px = x + R() * 9, pz = z + R() * 9; if (world.wallDist(px, pz) < 50 || clear(px, pz, 25)) continue;
    const dh = downhill(world, px, pz, 4); if (dh.s < 0.75 || dh.s > 1.8 || world.b2(px, pz, 3) < 0.45 || world.b(px, pz, 3) > 0.75) continue;
    // in bands along the glacier's broken edges, not everywhere it is steep
    if (noise(px * 0.006 + 7, pz * 0.006) < 0.55 || walls.some(w => Math.abs(w[0] - px) < 14 && Math.abs(w[1] - pz) < 14) || R() > 0.3) continue;
    // stand it at the foot of the steep step: down the slope until it eases
    let fx = px, fz = pz; for (let i = 0; i < 8; i++) { const d2 = downhill(world, fx, fz, 4); if (d2.s < 0.45) break; fx += d2.x * 2.5; fz += d2.z * 2.5; }
    walls.push([fx, fz]); put('icewall', fx - dh.x * 2.0, world.h(fx, fz) - 0.6, fz - dh.z * 2.0, faceTo(dh.x, dh.z) + (R() - 0.5) * 0.2, 0.8 + R() * 0.45);
  }
  // crevasses: a piece every 15 m along each crack (the wall band's, from the wall kit, and the crevasse field's),
  // laid along it, its lips at the snow's height either side
  const cracks = [];
  const crackAt = (x, z) => Math.max(P.crevAt ? P.crevAt(x, z) : 0, P.crevWall ? P.crevWall(world, x, z) : 0);
  for (let z = -H0; z < H0; z += 4) for (let x = -H0; x < H0; x += 4) {
    const c = crackAt(x, z); if (c < 0.6 || world.wallDist(x, z) < -20) continue;
    if (cracks.some(q => Math.abs(q[0] - x) < 15 && Math.abs(q[1] - z) < 15)) continue;
    // along the crack: across the way its depth changes fastest
    const e = 3, gx = crackAt(x + e, z) - crackAt(x - e, z), gz = crackAt(x, z + e) - crackAt(x, z - e), l = Math.hypot(gx, gz) || 1;
    // slide to its middle (the deepest point across it)
    let bx = x, bz = z, best = c; for (let t = -4; t <= 4; t += 1) { const qx = x + gx / l * t, qz = z + gz / l * t, cc = crackAt(qx, qz); if (cc > best) { best = cc; bx = qx; bz = qz; } }
    const tx = -gz / l, tz = gx / l, lip = Math.max(world.h(bx + gx / l * 5, bz + gz / l * 5), world.h(bx - gx / l * 5, bz - gz / l * 5));
    cracks.push([bx, bz]); put('crevasse', bx, lip - 0.15, bz, alongTo(tx, tz), 0.9 + R() * 0.2);
  }
  // the whiteout, seen at the wall: a curtain of driving snow
  world.stormFx = stormCurtain(world, { col: [0.55, 0.6, 0.72], alpha: 0.75, height: 170, speed: 11 });
}
