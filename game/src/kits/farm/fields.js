// Harvest Downs' patchwork of fields (region 6): one layout shared by the ground's colours (places/harvest.js paint),
// the crops standing in them and the hedgerows round them (kits/farm/index.js). The fields lie in rows across the vale,
// turned to the vale's own long axis, each row split into fields of uneven width (the old farms' strips and closes),
// so from the air the vale reads as a quilt. Each field has a crop, chosen once from a hash of its place:
//   wheat   self-sown wheat gone wild, gold, with poppies and cornflowers through it ("the uncut field")
//   corn    old maize stalks standing dry and grey-gold, taller than a witch
//   fallow  long meadow grass and wild flowers where the plough stopped
//   stubble bare earth and short dry stalks, a field that was cut the last year anyone cut
import { noise, smooth } from '../../noise.js';

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const CROPS = ['wheat', 'corn', 'fallow', 'stubble'];
const SHARE = [0.36, 0.2, 0.3, 0.14];

export class Fields {
  // angle: the rows' direction (radians, from +x toward +z); half: half the frame's size (metres)
  constructor(angle = 0.35, half = 2000, seed = 6) {
    this.a = angle; this.c = Math.cos(angle); this.s = Math.sin(angle); this.seed = seed;
    // rows 70 to 115 m deep, each split into fields 70 to 170 m wide, each row's splits offset from the next
    const R = (i, j) => hash(i * 31 + seed, j * 17 - seed * 3);
    this.rows = []; let v = -half * 1.5, j = 0;
    while (v < half * 1.5) { const d = 70 + 45 * R(j, 1); const splits = []; let u = -half * 1.5 - 170 * R(j, 2), i = 0;
      while (u < half * 1.5) { const w = 70 + 100 * R(j, 10 + i); splits.push(u); u += w; i++; } splits.push(u);
      this.rows.push({ v0: v, v1: v + d, splits }); v += d; j++; }
  }
  // the field at (x, z): { id, crop, edge (metres to its nearest side), side (0 along a row line, 1 across), u, v }
  at(x, z) {
    // a slight wobble so the hedge lines are not ruled straight
    const wx = x + (noise(x * 0.006, z * 0.006) - 0.5) * 18, wz = z + (noise(x * 0.006 + 40, z * 0.006 - 9) - 0.5) * 18;
    const u = wx * this.c + wz * this.s, v = -wx * this.s + wz * this.c;
    const rows = this.rows; let lo = 0, hi = rows.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (rows[m].v0 <= v) lo = m; else hi = m - 1; }
    const r = rows[lo], sp = r.splits; let a = 0, b = sp.length - 2;
    while (a < b) { const m = (a + b + 1) >> 1; if (sp[m] <= u) a = m; else b = m - 1; }
    const ev = Math.min(v - r.v0, r.v1 - v), eu = Math.min(u - sp[a], sp[a + 1] - u);
    const h = hash(lo * 97 + this.seed, a * 13 + 5); let k = 0, acc = SHARE[0]; while (h > acc && k < 3) acc += SHARE[++k];
    return { id: lo * 1000 + a, crop: CROPS[k], edge: Math.min(ev, eu), side: ev < eu ? 0 : 1, u, v, row: lo, col: a, h };
  }
  // the hedge lines, as segments in world metres (row lines along u, field splits across), each about `seg` m long,
  // with gaps for gates and the odd stretch grubbed out; only where keep(x, z) says yes
  hedges(keep, seg = 10) {
    const out = [], c = this.c, s = this.s, W = (u, v) => [u * c - v * s, u * s + v * c];
    const put = (u0, v0, u1, v1, a) => { const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / seg));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, [x, z] = W(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t);
        if (hash(Math.round(x), Math.round(z)) < 0.12) continue;                             // a gate or a gap
        if (keep(x, z)) out.push([x, z, a, L / n]); } };
    this.rows.forEach((r, j) => {
      const sp = r.splits;
      // the row's lower line, field by field (some fields share no hedge with the next row: open strips)
      for (let i = 0; i < sp.length - 1; i++) if (hash(j * 5 + 1, i * 7 + 2) > 0.2) put(sp[i], r.v0, sp[i + 1], r.v0, this.a);
      for (let i = 1; i < sp.length - 1; i++) if (hash(j * 3 + 9, i * 11 + 4) > 0.3) put(sp[i], r.v0, sp[i], r.v1, this.a + Math.PI / 2);
    });
    return out;
  }
}

// the region's one layout (rows turned to the vale's long axis), and how much of a spot is field: the map's farmland,
// inside the river, not too steep, off the farm sites
// Each farm of the vale laid its fields its own way: the vale is shared out between the farms (the sites, and a few
// more farmsteads long gone), each farm's rows turned to its own angle; where two farms meet, a field ends.
export class Farms {
  constructor(world) {
    const M = world.middle, D = world.deep, seeds = world.sites.map(t => [t.x, t.z]);
    for (let k = 0; k < 5; k++) { const a = k * 2.39 + 0.4, r = D * (0.35 + 0.25 * ((k * 0.618) % 1)); seeds.push([M.x + Math.cos(a) * r, M.z + Math.sin(a) * r]); }
    this.seeds = seeds; this.L = seeds.map((_, i) => new Fields(0.22 + (i % 2 ? 0.55 : -0.35) * ((i * 0.37) % 1) + (i % 3) * 0.3, world.HALF, 6 + i * 11));
  }
  zone(x, z) { let a = 1e18, b = 1e18, ia = 0; this.seeds.forEach(([sx, sz], i) => { const d = Math.hypot(x - sx, z - sz) + 40 * Math.sin(i * 7.1 + x * 0.004 - z * 0.003); if (d < a) { b = a; a = d; ia = i; } else if (d < b) b = d; }); return { i: ia, edge: (b - a) / 2 }; }
  at(x, z) { const Z = this.zone(x, z), f = this.L[Z.i].at(x, z); f.id += Z.i * 1e6; f.edge = Math.min(f.edge, Z.edge); return f; }
  hedges(keep, seg) { const out = []; this.L.forEach((L, i) => { for (const h of L.hedges((x, z) => keep(x, z) && this.zone(x, z).i === i && this.zone(x, z).edge > 4, seg)) out.push(h); }); return out; }
}
export const fieldsOf = world => world._fields || (world._fields = new Farms(world));
// how much of a spot is field (the map's farmland, inside the river, not too steep, off the farm sites)
export function fieldK(world, x, z, w, slope) {
  let k = smooth(0.3, 0.75, w.farm) * (1 - smooth(0.35, 0.7, slope)) * smooth(world.deep * 0.13 + 10, world.deep * 0.13 + 35, world.wallDist(x, z));
  for (const t of world.sites) k *= smooth(t.r * 0.9, t.r + 12, Math.hypot(x - t.x, z - t.z));
  return k;
}
