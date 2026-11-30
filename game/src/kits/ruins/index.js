// The Heartwood's ruins in the game: Coven's towns come back as ruined houses (kits/bake/pieces/ruinhouse.mjs), some
// with what is left of their roofs (ruinroof.mjs), old town walls (the edges' ruin wall), and the strange light in their
// windows (glow.js). Placed at the region's sites (tools/regionkit/regions.json "sites", levelled and cleared by the
// region builder): the walled town, the chapel, the fallen belfry and the lakeside houses. The houses' walls are solid
// (you walk in at the door, not through the stone), from their plan (layout.mjs).
import { bakedGeometry, bakedMaterial } from '../../edges/bake/baked.js';
import { bakedKind } from '../fen/index.js';
import { noise } from '../../noise.js';
import RUINHOUSE from '../bake/ruinhouse.baked.js';
import RUINROOF from '../bake/ruinroof.baked.js';
import RUINWALL from '../../edges/bake/ruinwall.baked.js';
import { WALLS, T } from './layout.mjs';
import { windowGlow } from './glow.js';

export function ruinKinds(Q) {
  const D = Q.treeD;
  return [
    bakedKind('ruinhouse', RUINHOUSE, [D[0] * 2.6, D[2] * 1.25], { h: 9, cap: [60, 400] }),
    bakedKind('ruinroof', RUINROOF, [D[0] * 2.6, D[2] * 1.0], { h: 9, cap: [60, 400] }),
    bakedKind('townwall', RUINWALL, [D[0] * 2.2, D[2] * 1.1], { h: 6, cap: [80, 500] }),
  ];
}
// how each site is laid out: houses (offsets in the site's own frame: x along its street, z across; turn; scale;
// roof; light: 0 amber .. 1 violet), and stretches of town wall
const PLANS = {
  'The walled town': { houses: [[-24, -12, 0, 1, 1, 0.1], [-10, -13, 0.05, 1.05, 0, 0.15], [5, -12, -0.04, 0.95, 1, 0.2], [20, -13, 0.03, 1, 0, 0.85],
    [-22, 13, Math.PI, 1, 0, 0.9], [-6, 14, Math.PI + 0.04, 1.1, 1, 0.1], [12, 13, Math.PI - 0.05, 1, 0, 0.75], [30, 6, -Math.PI / 2, 0.95, 1, 0.3]],
    walls: { r: 50, from: 0.25, to: 0.85, every: 10.5 } },                                     // the town wall round most of it, a gap for the road
  'The chapel': { houses: [[0, 0, 0.2, 1.35, 1, 1]] },
  'The fallen belfry': { houses: [[-14, 6, 0.6, 1.0, 0, 0.6]], walls: { r: 22, from: 0.55, to: 1.05, every: 9.5 } },
  'The lakeside houses': { houses: [[-12, -4, 0.3, 0.95, 1, 0.2], [2, 6, 0.1, 1, 0, 0.8], [15, -3, -0.25, 0.9, 0, 0.3]] },
};
export function ruinScatter(world, K, R) {
  const houses = [], walls = [];
  for (const site of world.sites) {
    const P = PLANS[site.name]; if (!P) continue;
    // the street runs across the slope the site was cut from (its direction from the map's own shape), so the houses
    // sit along the terrace
    const e = 30, gx = world.mapH(site.x + e, site.z) - world.mapH(site.x - e, site.z), gz = world.mapH(site.x, site.z + e) - world.mapH(site.x, site.z - e);
    const a0 = Math.atan2(-gx, gz) || 0, ca = Math.cos(a0), sa = Math.sin(a0);
    for (const [ox, oz, rot, s, roof, hue] of P.houses) {
      const x = site.x + ox * ca + oz * sa, z = site.z - ox * sa + oz * ca, r = rot + a0, y = world.h(x, z) - 0.05;
      K.ruinhouse.items.push([x, y, z, r, s]); if (roof) K.ruinroof.items.push([x, y, z, r, s]);
      houses.push({ x, y, z, rot: r, s, hue, lit: 0.85 + 0.15 * R() });
    }
    if (P.walls) { const W = P.walls; for (let a = W.from * Math.PI * 2; a < W.to * Math.PI * 2; a += W.every / W.r) {
      const x = site.x + Math.cos(a + a0) * W.r, z = site.z + Math.sin(a + a0) * W.r, rot = -(a + a0) + Math.PI / 2 + (R() - 0.5) * 0.15;
      if (R() < 0.18) continue;                                                                    // fallen gaps
      K.townwall.items.push([x, world.h(x, z) - 0.2, z, rot, 0.9 + R() * 0.2]); walls.push({ x, z, rot, s: 1 }); } }
  }
  world.ruins = { houses, walls };
  // the strange light in their windows
  if (houses.length) { const G = windowGlow(houses); world.scene.add(G.mesh); world.ruinGlow = G; }
}
// the houses' and town walls' stone is solid: each wall section is a box in the house's own frame (layout.mjs), the
// town wall a 10 m box; a witch is pushed back out of any she walks into (a door and the gaps let her in)
const BOXES = []; for (const W of WALLS) for (const [x0, x1, yb, yt] of W.sections) if (yt > 0.7) BOXES.push({ W, x0, x1, yt });
export function ruinCollide(world, p, r) {
  const R0 = world.ruins; if (!R0) return;
  for (const h of R0.houses) {
    const dx = p.x - h.x, dz = p.z - h.z; if (dx * dx + dz * dz > 100 * h.s * h.s) continue;
    if (p.y > h.y + 9 * h.s) continue;
    const c = Math.cos(h.rot), s = Math.sin(h.rot);
    let lx = (dx * c - dz * s) / h.s, lz = (dx * s + dz * c) / h.s;                              // into the house's frame
    for (const B of BOXES) {
      if (p.y > h.y + B.yt * h.s + 0.3) continue;                                                // over a low broken stretch
      const W = B.W, wc = Math.cos(W.yaw), ws = Math.sin(W.yaw);
      const qx = lx - W.at[0], qz = lz - W.at[2], ax = qx * wc - qz * ws, az = qx * ws + qz * wc;  // into the wall's frame
      const hx = (B.x1 - B.x0) / 2, mx = (B.x0 + B.x1) / 2, rr = r / h.s;
      const ex = hx + rr - Math.abs(ax - mx), ez = T + rr - Math.abs(az);
      if (ex <= 0 || ez <= 0) continue;
      let bx = ax, bz = az; if (ez < ex) bz += Math.sign(az || 1) * ez; else bx += Math.sign(ax - mx || 1) * ex;
      const nx = bx * wc + bz * ws + W.at[0], nz = -bx * ws + bz * wc + W.at[2];
      lx = nx; lz = nz;
    }
    p.x = h.x + (lx * c + lz * s) * h.s; p.z = h.z + (-lx * s + lz * c) * h.s;
  }
  for (const w of R0.walls) {
    const dx = p.x - w.x, dz = p.z - w.z; if (dx * dx + dz * dz > 64) continue;
    const c = Math.cos(w.rot), s = Math.sin(w.rot), ax = dx * c - dz * s, az = dx * s + dz * c;
    const ex = 5 + r - Math.abs(ax), ez = 0.7 + r - Math.abs(az); if (ex <= 0 || ez <= 0) continue;
    let bx = ax, bz = az; if (ez < ex) bz += Math.sign(az || 1) * ez; else bx += Math.sign(ax || 1) * ex;
    p.x = w.x + bx * c + bz * s; p.z = w.z - bx * s + bz * c;
  }
}
