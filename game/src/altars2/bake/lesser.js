// The lesser altar's stone (node only): a little ten-sided stone table with the star carved in its top and, on its
// front face, the star inside a ten-sided outline; behind it a standing stone with a candle niche. After Chris's
// wayside art (docs/reference/art/wayside-altar-star-stone.png) and the lesser-altar flipbook (a grey slab with the
// star carved on its front, the star running gold when the altar is lit).
import * as THREE from 'three';
import { poly, grid, rotY, at, DEG, IDENT } from './charts.js';
import * as FX from './stonefx.js';
const { abs, min, max, hypot, cos, sin, PI, floor } = Math;
const C18 = cos(18 * DEG), S18 = sin(18 * DEG);

export const L = {
  plinth: { R: 0.6, y0: -0.08, y1: 0.1 }, body: { R: 0.5, y0: 0.1, y1: 0.58 }, slab: { R: 0.64, y0: 0.58, y1: 0.72 },
  niche: { z: -0.86, w: 0.72, d: 0.3, hl: 1.04, hr: 0.98, peak: [0.05, 1.3], y0: -0.1, hole: { w: 0.34, y0: 0.6, y1: 0.93, depth: 0.17 } },
};
export const LAYOUTS = [null], GROUND = 0, AO_FAR = 1.2, HI_STEP = 0.0025;
const ap = R => R * C18, hs = R => R * S18;
const deca = k => rotY(k * 36 * DEG);

export function charts() {
  const list = [], add = c => { list.push(c); return c; };
  // ---- the table
  const rough = (seed, tone = 0.5, extra = {}) => (f, ctx) => FX.stone(f, ctx, { seed, tone, var: 1.0, grain: 0.9, rough: 0.0009, pits: 70, cracks: 1.0, wear: 1.3, joint: 0.003, moss: 1.0, ...extra });
  const side = (id, blk, field, which, dens = 1) => {
    const a = ap(blk.R), h = hs(blk.R), H = blk.y1 - blk.y0;
    add(poly({ id, tag: 'table', outer: [[0, 0], [2 * h, 0], [2 * h, H], [0, H]], edges: ['inner', 'edge', 'edge', 'edge'], frame: { o: [-h, blk.y0, a], U: [1, 0, 0], V: [0, 1, 0] }, field, sub: 1, dens, inst: which.map(deca) }));
  };
  const all = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  side('tPlinth', L.plinth, (f, ctx) => { rough(1, 0.42, { mossOpen: 0.2 })(f, ctx); const g = FX.sst(0.06, -0.06, ctx.p[1]); f.tone -= 0.15 * g; f.moss = max(f.moss, 0.7 * g); }, all, 0.8);
  // the body's front carries the star in a ten-sided outline; the other nine are plain
  const H = L.body.y1 - L.body.y0, hb = hs(L.body.R);
  side('tFront', L.body, (f, ctx) => {
    rough(3, 0.48)(f, ctx);
    const u = ctx.s - hb, v = ctx.t - H * 0.5, R = H * 0.42;
    let dside = 9; for (let k = 0; k < 10; k++) { const an = k * 36 * DEG + 18 * DEG; dside = min(dside, R * C18 - (u * sin(an) + v * cos(an))); }
    FX.engrave(f, abs(dside), 0.009, 0.003, 0.9, 0.55);
    const sd = FX.starD(u, v, R * 0.86, R * 0.5, 10, 0);
    FX.engrave(f, abs(sd), 0.009, 0.003, 1, 0.55);
  }, [0], 1.6);
  side('tBodyA', L.body, rough(4, 0.46), [1, 3, 5, 7, 9], 0.9);
  side('tBodyB', L.body, rough(5, 0.46), [2, 4, 6, 8], 0.9);
  side('tSlab', L.slab, rough(6, 0.5), all, 1.0);
  // the plinth's top ring and the slab's underside
  const ring = (id, Ro, Ri, y, down, field, dens) => {
    const a = ap(Ro), h = hs(Ro), ai = ap(Ri), hi = hs(Ri), dep = a - ai, Lw = 2 * h, dx = h - hi;
    const outer = down ? [[dx, 0], [Lw - dx, 0], [Lw, dep], [0, dep]] : [[0, 0], [Lw, 0], [Lw - dx, dep], [dx, dep]];
    const frame = down ? { o: [-h, y, ai], U: [1, 0, 0], V: [0, 0, 1] } : { o: [-h, y, a], U: [1, 0, 0], V: [0, 0, -1] };
    add(poly({ id, tag: 'table', outer, edges: down ? ['inner', 'seam', 'edge', 'seam'] : ['edge', 'seam', 'inner', 'seam'], frame, field, sub: 1, dens, inst: all.map(deca) }));
  };
  ring('tPlinthTop', L.plinth.R, L.body.R, L.plinth.y1, false, rough(7, 0.45, { mossOpen: 0.5 }), 0.9);
  ring('tSlabUnder', L.slab.R, L.body.R, L.slab.y0, true, rough(8, 0.34), 0.4);
  // the top: the star carved into it (the flipbook: it runs gold when the altar is lit), worn smooth in the middle
  {
    const R = L.slab.R, outer = Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG; return [sin(an) * R, cos(an) * R]; }).reverse();
    add(poly({ id: 'tTop', tag: 'table', outer, edges: outer.map(() => 'edge'), frame: { o: [0, L.slab.y1, 0], U: [1, 0, 0], V: [0, 0, -1] }, sub: 3, dens: 1.5, rough: 0.6, field: (f, ctx) => {
      const { s, t } = ctx, r = hypot(s, t);
      FX.stone(f, ctx, { seed: 9, tone: 0.52, var: 0.9, grain: 0.8, rough: 0.0007 * (0.5 + 0.5 * FX.sst(0.2, 0.55, r)), pits: 60, cracks: 0.9 * FX.sst(0.32, 0.5, r), wear: 1.3, moss: 0.8, mossOpen: 0.25 * FX.sst(0.45, 0.6, r) });
      const sd = FX.starD(s, -t, R * 0.84, R * 0.5, 10, 18 * DEG);
      FX.engrave(f, abs(sd), 0.014, 0.004, 1, 0.6);
      let dside = 9; for (let k = 0; k < 10; k++) { const an = k * 36 * DEG; dside = min(dside, ap(R) - (s * sin(an) + (-t) * cos(an))); }
      FX.engrave(f, abs(dside - 0.045), 0.008, 0.0022, 0.7, 0.5);
    } }));
  }

  // ---- the standing stone with the candle niche
  {
    const N = L.niche, z0 = N.z + N.d / 2, z1 = N.z - N.d / 2, w2 = N.w / 2, hl = N.hole;
    const outline = [[-w2, N.y0], [w2, N.y0], [w2, N.hr], [N.peak[0], N.peak[1]], [-w2, N.hl]];
    const arch = []; { const r = hl.w / 2; arch.push([-r, hl.y0], [r, hl.y0], [r, hl.y1]); for (let k = 1; k < 12; k++) { const a = k / 12 * PI; arch.push([cos(a) * r, hl.y1 + sin(a) * r]); } arch.push([-r, hl.y1]); }
    const hewn = (seed, tone = 0.5, extra = {}) => (f, ctx) => {
      FX.stone(f, ctx, { seed, tone, var: 1.1, grain: 0.9, rough: 0.0016, pits: 50, cracks: 1.2, wear: 1.6, moss: 1.2, mossOpen: 0.15, ...extra });
      // hewn: broad shallow scoops from the mason's pick
      const [x, y, z] = ctx.p, c = FX.cells(x * 9 + seed, y * 9, z * 9); f.d += 0.004 * FX.sst(0.25, 0.9, c[0]);
      const g = FX.sst(0.12, -0.08, y); f.tone -= 0.15 * g; f.moss = max(f.moss, 0.8 * g * FX.sst(-0.3, 0.3, FX.fbm(x * 5, y * 5, z * 5 + seed, 2)));
    };
    add(poly({ id: 'nFront', tag: 'niche', outer: outline, holes: [arch], edges: outline.map((_, i) => (i === 0 ? 'inner' : 'edge')), holeEdges: 'edge', frame: { o: [0, 0, z0], U: [1, 0, 0], V: [0, 1, 0] }, field: hewn(11, 0.5), sub: 2, dens: 1.1 }));
    // the back looks along -z: its s runs along -x, so its outline is the front's, mirrored
    const backOutline = outline.map(([x, y]) => [-x, y]).reverse();
    add(poly({ id: 'nBack', tag: 'niche', outer: backOutline, edges: backOutline.map((_, i) => (i === backOutline.length - 1 ? 'inner' : 'edge')), frame: { o: [0, 0, z1], U: [-1, 0, 0], V: [0, 1, 0] }, field: hewn(12, 0.46, { mossOpen: 0.5 }), sub: 2, dens: 0.6 }));
    // sides: the right side looks along +x, the left along -x
    add(poly({ id: 'nRight', tag: 'niche', outer: [[0, N.y0], [N.d, N.y0], [N.d, N.hr], [0, N.hr]], edges: ['inner', 'edge', 'edge', 'edge'], frame: { o: [w2, 0, z0], U: [0, 0, -1], V: [0, 1, 0] }, field: hewn(13, 0.48), sub: 1, dens: 0.7 }));
    add(poly({ id: 'nLeft', tag: 'niche', outer: [[0, N.y0], [N.d, N.y0], [N.d, N.hl], [0, N.hl]], edges: ['inner', 'edge', 'edge', 'edge'], frame: { o: [-w2, 0, z1], U: [0, 0, 1], V: [0, 1, 0] }, field: hewn(14, 0.48), sub: 1, dens: 0.7 }));
    // the two sloping tops
    const slope = (id, a, b, seed) => { const dx = b[0] - a[0], dy = b[1] - a[1], Ls = hypot(dx, dy); add(poly({ id, tag: 'niche', outer: [[0, 0], [Ls, 0], [Ls, N.d], [0, N.d]], edges: ['edge', 'edge', 'edge', 'edge'], frame: { o: [a[0], a[1], z0], U: [dx / Ls, dy / Ls, 0], V: [0, 0, -1] }, field: hewn(seed, 0.5, { mossOpen: 0.9 }), sub: 1, dens: 0.8 })); };
    slope('nTopL', [-w2, N.hl], N.peak, 15); slope('nTopR', N.peak, [w2, N.hr], 16);
    // inside the niche: the back wall, the floor, the two sides and the vault
    const zb = z0 - hl.depth, r = hl.w / 2;
    const soot = (seed, tone) => (f, ctx) => { hewn(seed, tone, { mossOpen: 0, moss: 0.2, cracks: 0.5 })(f, ctx); const y = ctx.p[1]; f.tone -= 0.18 * FX.sst(hl.y0 + 0.1, hl.y1 + r, y); f.ink *= 0.85; }; // candle soot
    add(poly({ id: 'nWall', tag: 'niche', outer: arch, edges: arch.map(() => 'inner'), frame: { o: [0, 0, zb], U: [1, 0, 0], V: [0, 1, 0] }, field: soot(17, 0.4), sub: 2, dens: 1.0 }));
    add(poly({ id: 'nFloor', tag: 'niche', outer: [[-r, 0], [r, 0], [r, hl.depth], [-r, hl.depth]], edges: ['edge', 'inner', 'inner', 'inner'], frame: { o: [0, hl.y0, z0], U: [1, 0, 0], V: [0, 0, -1] }, field: (f, ctx) => { soot(18, 0.44)(f, ctx); f.moss = 0; }, sub: 1, dens: 1.0 }));
    const H2 = hl.y1 - hl.y0;
    // the right side looks along -x (into the niche): its s runs from the back wall to the front
    add(poly({ id: 'nSideR', tag: 'niche', outer: [[0, 0], [hl.depth, 0], [hl.depth, H2], [0, H2]], edges: ['inner', 'edge', 'inner', 'inner'], frame: { o: [r, hl.y0, zb], U: [0, 0, 1], V: [0, 1, 0] }, field: soot(19, 0.42), sub: 1, dens: 0.9 }));
    add(poly({ id: 'nSideL', tag: 'niche', outer: [[0, 0], [hl.depth, 0], [hl.depth, H2], [0, H2]], edges: ['inner', 'edge', 'inner', 'inner'], frame: { o: [-r, hl.y0, z0], U: [0, 0, -1], V: [0, 1, 0] }, field: soot(20, 0.42), sub: 1, dens: 0.9 }));
    add(grid({ id: 'nVault', tag: 'niche', S: PI * r, T: hl.depth, nu: 10, nv: 1, P: (s, t) => { const a = s / r; return [cos(a) * r, hl.y1 + sin(a) * r, z0 - t]; }, flip: false, field: soot(21, 0.36), edges: { s0: 'inner', s1: 'inner', t0: 'edge', t1: 'inner' }, dens: 0.9 }));
  }
  return list;
}
export const META = { topY: L.slab.y1, topR: ap(L.slab.R) - 0.05, niche: { z: L.niche.z + L.niche.d / 2 - L.niche.hole.depth / 2, y: L.niche.hole.y0, w: L.niche.hole.w }, standing: { z: L.niche.z, h: L.niche.peak[1], w: L.niche.w } };
