// Harvest Downs' kit in the game (region 6): the fields' crops (wild wheat, old corn: kits/bake/pieces/wheat.mjs,
// corn.mjs), the hedgerows round them (hedgerow.mjs), and the ruined farms at the region's sites (regions.json
// "sites"): the windmill on its rise (windmill.mjs), the great barn with the strange light in its hayloft (barn.mjs),
// and the farmhouses (the Heartwood's ruined house and roof, as farmhouses) with their yard walls (the edges' ruin
// wall). The fields' layout is kits/farm/fields.js; the place file paints the ground to match it.
import { bakedKind } from '../fen/index.js';
import { noise, smooth } from '../../noise.js';
import { fieldsOf, fieldK } from './fields.js';
import { windowGlow } from '../ruins/glow.js';
import { ruinCollide } from '../ruins/index.js';
import { WALLS as BARN_WALLS, T as BT, LIGHTS } from './layout.mjs';
import WHEAT from '../bake/wheat.baked.js';
import CORN from '../bake/corn.baked.js';
import HEDGEROW from '../bake/hedgerow.baked.js';
import BARN from '../bake/barn.baked.js';
import WINDMILL from '../bake/windmill.baked.js';
import RUINHOUSE from '../bake/ruinhouse.baked.js';
import RUINROOF from '../bake/ruinroof.baked.js';
import RUINWALL from '../../edges/bake/ruinwall.baked.js';

export function farmKinds(Q) {
  const S = Q.smallD, D = Q.treeD;
  return [
    bakedKind('wheat', WHEAT, [S * 0.65, S * 1.5], { h: 1.3, cap: [500, 2600] }),
    bakedKind('corn', CORN, [S * 0.7, S * 1.9], { h: 2.8, cap: [400, 2200] }),
    bakedKind('hedgerow', HEDGEROW, [D[0] * 1.5, D[2] * 0.9], { h: 2.6, cap: [400, 2600] }),
    bakedKind('barn', BARN, [D[0] * 3, D[2] * 1.4], { h: 9, cap: [8, 20] }),
    bakedKind('windmill', WINDMILL, [D[0] * 3.5, D[2] * 2.2], { h: 14, cap: [4, 8] }),
    bakedKind('farmhouse', RUINHOUSE, [D[0] * 2.6, D[2] * 1.25], { h: 9, cap: [20, 60] }),
    bakedKind('farmroof', RUINROOF, [D[0] * 2.6, D[2] * 1.0], { h: 9, cap: [20, 60] }),
    bakedKind('yardwall', RUINWALL, [D[0] * 2.2, D[2] * 1.1], { h: 6, cap: [80, 300] }),
  ];
}
// the farmsteads at the sites: [x, z (site's frame), turn, scale] for each building; the yard wall's arc
const PLANS = {
  'The windmill': { windmill: [[0, 0, 0.4, 1]] },
  'The great barn': { barn: [[0, 6, 0, 1]], farmhouse: [[-22, -16, 0.08, 1, 1]], yard: { r: 34, from: 0.55, to: 1.15, every: 10.5 } },
  'The north farm': { barn: [[8, 4, 1.5, 0.75]], farmhouse: [[-12, -6, 0.2, 0.95, 0]], yard: { r: 26, from: 0.1, to: 0.6, every: 10 } },
  'The east farm': { farmhouse: [[-4, 0, -0.3, 1, 1], [12, 10, 1.3, 0.85, 0]], yard: { r: 22, from: 0.3, to: 0.9, every: 10 } },
};
export function farmScatter(world, K, R, { clear }) {
  const H0 = world.HALF, F = fieldsOf(world), put = (k, x, z, rot, s, y) => K[k].items.push([x, y ?? world.h(x, z), z, rot, s]);
  // the farmsteads
  const barns = [], mills = [], houses = [], walls = [];
  for (const site of world.sites) {
    const P = PLANS[site.name]; if (!P) continue;
    const e = 30, gx = world.mapH(site.x + e, site.z) - world.mapH(site.x - e, site.z), gz = world.mapH(site.x, site.z + e) - world.mapH(site.x, site.z - e);
    const a0 = Math.atan2(-gx, gz) || 0, ca = Math.cos(a0), sa = Math.sin(a0), at = (ox, oz) => [site.x + ox * ca + oz * sa, site.z - ox * sa + oz * ca];
    for (const [ox, oz, rot, s] of P.windmill || []) { const [x, z] = at(ox, oz); put('windmill', x, z, rot + a0, s, world.h(x, z) - 0.1); mills.push({ x, z, s }); }
    for (const [ox, oz, rot, s] of P.barn || []) { const [x, z] = at(ox, oz), y = world.h(x, z) - 0.05; put('barn', x, z, rot + a0, s, y); barns.push({ x, y, z, rot: rot + a0, s, hue: 1, lit: 1 }); }
    for (const [ox, oz, rot, s, roof] of P.farmhouse || []) { const [x, z] = at(ox, oz), y = world.h(x, z) - 0.05; put('farmhouse', x, z, rot + a0, s, y); if (roof) put('farmroof', x, z, rot + a0, s, y); houses.push({ x, y, z, rot: rot + a0, s, hue: 0.15 + 0.2 * R(), lit: 0.8 + 0.2 * R() }); }
    if (P.yard) { const W = P.yard; for (let a = W.from * Math.PI * 2; a < W.to * Math.PI * 2; a += W.every / W.r) {
      if (R() < 0.15) continue; const x = site.x + Math.cos(a + a0) * W.r, z = site.z + Math.sin(a + a0) * W.r, rot = -(a + a0) + Math.PI / 2 + (R() - 0.5) * 0.15;
      put('yardwall', x, z, rot, 0.8 + R() * 0.2, world.h(x, z) - 0.25); walls.push({ x, z, rot, s: 1 }); } }
  }
  world.ruins = { houses, walls }; world.farm = { barns, mills };
  // the strange light: amber in the farmhouses' windows, violet in the great barn's hayloft
  const G1 = houses.length ? windowGlow(houses) : null, G2 = barns.length ? windowGlow(barns, LIGHTS) : null;
  for (const G of [G1, G2]) if (G) world.scene.add(G.mesh);
  world.ruinGlow = G1; world.barnGlow = G2;
  const nearFarm = (x, z, r) => [...barns, ...houses, ...mills].some(b => Math.hypot(x - b.x, z - b.z) < r);
  // the crops: a patch every few metres in each wheat and corn field, kept off the hedge lines and the farm yards
  const cropAt = (step, crop, kind, s0, s1) => { for (let z = -H0; z < H0; z += step) for (let x = -H0; x < H0; x += step) {
    const px = x + (R() - 0.5) * step * 0.7, pz = z + (R() - 0.5) * step * 0.7, f = F.at(px, pz); if (f.crop !== crop || f.edge < 2.4) continue;
    const w = world.weights(px, pz, ['farm']), k = fieldK(world, px, pz, w, world.slopeAt(px, pz)); if (k < 0.55 || clear(px, pz, 5)) continue;
    // a ragged edge where the field meets the margin, and thin patches here and there (the field gone half wild)
    if (R() > Math.min(1, (k - 0.45) * 2) * (0.75 + 0.25 * smooth(0.3, 0.6, noise(px * 0.04 + f.id, pz * 0.04)))) continue;
    put(kind, px, pz, R() * 6.283, s0 + R() * (s1 - s0));
  } };
  if (K.wheat) cropAt(4.2, 'wheat', 'wheat', 0.85, 1.15);
  if (K.corn) cropAt(4.3, 'corn', 'corn', 0.85, 1.2);
  // the hedgerows, along the field lines in the farmland, end to end (a little overlap so they read as one hedge)
  if (K.hedgerow) for (const [x, z, a, L] of F.hedges((x, z) => world.wallDist(x, z) > world.deep * 0.13 + 25 && world.weights(x, z, ['farm']).farm > 0.45 && !nearFarm(x, z, 26) && world.slopeAt(x, z) < 0.45 && !clear(x, z, 10))) {
    put('hedgerow', x, z, -a + (R() - 0.5) * 0.06, (L / 10) * (1.04 + R() * 0.1), world.h(x, z) - 0.1);
  }
}
// the solid things: the farmhouses' walls and the yard walls (the Heartwood's ruins' own), the barn's walls (its plan),
// the windmill's tower
const BOXES = []; for (const W of BARN_WALLS) for (const [x0, x1, yb, yt] of W.sections) if (yt > 0.7) BOXES.push({ W, x0, x1, yt });
export function farmCollide(world, p, r) {
  ruinCollide(world, p, r);
  const Fm = world.farm; if (!Fm) return;
  for (const m of Fm.mills) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz), rr = 3.05 * m.s + r; if (d < rr && d > 1e-6 && p.y < world.h(m.x, m.z) + 11 * m.s) { p.x = m.x + dx / d * rr; p.z = m.z + dz / d * rr; } }
  for (const h of Fm.barns) {
    const dx = p.x - h.x, dz = p.z - h.z; if (dx * dx + dz * dz > 120 * h.s * h.s) continue;
    const c = Math.cos(h.rot), s = Math.sin(h.rot); let lx = (dx * c - dz * s) / h.s, lz = (dx * s + dz * c) / h.s;
    for (const B of BOXES) {
      if (p.y > h.y + B.yt * h.s + 0.3) continue;
      const W = B.W, wc = Math.cos(W.yaw), ws = Math.sin(W.yaw), qx = lx - W.at[0], qz = lz - W.at[2], ax = qx * wc - qz * ws, az = qx * ws + qz * wc;
      const hx = (B.x1 - B.x0) / 2, mx = (B.x0 + B.x1) / 2, rr = r / h.s, ex = hx + rr - Math.abs(ax - mx), ez = BT + rr - Math.abs(az);
      if (ex <= 0 || ez <= 0) continue;
      let bx = ax, bz = az; if (ez < ex) bz += Math.sign(az || 1) * ez; else bx += Math.sign(ax - mx || 1) * ex;
      lx = bx * wc + bz * ws + W.at[0]; lz = -bx * ws + bz * wc + W.at[2];
    }
    p.x = h.x + (lx * c + lz * s) * h.s; p.z = h.z + (-lx * s + lz * c) * h.s;
  }
}
