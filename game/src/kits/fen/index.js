// Bogmire Fen's kit in the game: reed beds, bulrushes, peat banks and lily pads (baked models: kits/bake/pieces/), and
// where they grow. The region builder (regions/region.js) calls fenKinds(Q) for the kinds and fenScatter() to place
// them; each kind's near model is drawn close by and its far model further off (kind.dist, by the setting).
import { bakedGeometry, bakedMaterial } from '../../edges/bake/baked.js';
import { noise, fbm, smooth } from '../../noise.js';
import REEDBED from '../bake/reedbed.baked.js';
import BULRUSH from '../bake/bulrush.baked.js';
import PEATBANK from '../bake/peatbank.baked.js';
import LILYPADS from '../bake/lilypads.baked.js';

// a baked kit piece as a kind for the region builder: near and far models, its own material
export function bakedKind(name, D, dist, o = {}) {
  return { name, lods: [{ build: () => bakedGeometry(D, 0) }, { build: () => bakedGeometry(D, 1) }], dist, material: () => bakedMaterial(D), sink: o.sink ?? 0, h: o.h ?? 2, solid: o.solid, cap: o.cap };
}
export function fenKinds(Q) {
  const S = Q.smallD, T = Q.treeD;
  return [
    bakedKind('reedbed', REEDBED, [S * 1.0, T[1] * 1.1], { h: 3, cap: [900, 5000] }),
    bakedKind('bulrush', BULRUSH, [S * 0.8, S * 2.2], { h: 2.1, cap: [700, 4000] }),
    bakedKind('peatbank', PEATBANK, [T[0] * 1.3, T[1] * 1.4], { h: 1.3, solid: 1.6, cap: [120, 600] }),
    bakedKind('lilypads', LILYPADS, [S * 0.9, S * 2.4], { h: 0.2, cap: [700, 4000] }),
  ];
}
// where each grows: reed beds in thick stands along the water's edge and out over the wet peat; bulrushes in the
// shallows; peat banks along a few channels (their cut faces to the water, where the cutters worked); lily pads on the
// still water of the pools and the wider channels
export function fenScatter(world, K, R, { clear }) {
  const H0 = world.HALF, put = (k, x, y, z, rot, s) => K[k].items.push([x, y, z, rot, s]);
  const inside = (x, z, m = 0) => world.wallDist(x, z) > m;
  // reed beds
  for (let z = -H0; z < H0; z += 2.6) for (let x = -H0; x < H0; x += 2.6) {
    const px = x + R() * 2.6, pz = z + R() * 2.6; if (!inside(px, pz, 60) || clear(px, pz, 10)) continue;
    const sd = world.shoreAt(px, pz), wl = world.wlAt(px, pz), h = world.h(px, pz);
    const stand = smooth(0.38, 0.6, fbm(px * 0.012 + 31, pz * 0.012 - 7, 3) * 0.5 + 0.5);              // big stands, gaps between
    const edge = sd > -5 && sd < 3 ? 0.6 : 0, wet = sd >= 3 && sd < 40 && h < wl + 1.2 ? 0.28 : 0;
    if (R() < Math.max(edge * (0.35 + 0.6 * stand), wet * stand)) put('reedbed', px, Math.max(h, wl - 0.3), pz, R() * 6.283, 0.75 + R() * 0.55);
  }
  // bulrushes
  for (let z = -H0; z < H0; z += 3.4) for (let x = -H0; x < H0; x += 3.4) {
    const px = x + R() * 3.4, pz = z + R() * 3.4; if (!inside(px, pz, 60) || clear(px, pz, 8)) continue;
    const sd = world.shoreAt(px, pz); if (sd < -6 || sd > 0.5) continue;
    if (R() < 0.3 * smooth(0.45, 0.65, noise(px * 0.03 + 5, pz * 0.03))) put('bulrush', px, Math.max(world.h(px, pz), world.wlAt(px, pz) - 0.35), pz, R() * 6.283, 0.8 + R() * 0.4);
  }
  // peat banks: their cut faces (-z) turned to the water
  const banks = [];
  for (let z = -H0; z < H0; z += 9) for (let x = -H0; x < H0; x += 9) {
    const px = x + R() * 9, pz = z + R() * 9; if (!inside(px, pz, 90) || clear(px, pz, 20)) continue;
    const sd = world.shoreAt(px, pz); if (sd < 1 || sd > 4) continue;
    if (noise(px * 0.004 + 70, pz * 0.004) < 0.52 || R() > 0.5 || banks.some(b => Math.hypot(b[0] - px, b[1] - pz) < 14)) continue;
    const e = 3, gx = world.shoreAt(px + e, pz) - world.shoreAt(px - e, pz), gz = world.shoreAt(px, pz + e) - world.shoreAt(px, pz - e), l = Math.hypot(gx, gz) || 1;
    const wx = -gx / l, wz = -gz / l;                                                                  // toward the water
    banks.push([px, pz]); put('peatbank', px, world.wlAt(px, pz) - 0.2, pz, Math.atan2(-wx, -wz), 0.85 + R() * 0.35);
  }
  // lily pads
  for (let z = -H0; z < H0; z += 3) for (let x = -H0; x < H0; x += 3) {
    const px = x + R() * 3, pz = z + R() * 3; if (!inside(px, pz, 100)) continue;
    const sd = world.shoreAt(px, pz); if (sd > -2.5 || sd < -40) continue;
    if (R() < 0.22 * smooth(0.5, 0.68, noise(px * 0.02 - 40, pz * 0.02 + 8))) put('lilypads', px, world.wlAt(px, pz), pz, R() * 6.283, 0.8 + R() * 0.6);
  }
}
