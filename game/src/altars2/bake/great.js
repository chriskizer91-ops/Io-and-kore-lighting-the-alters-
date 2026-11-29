// The great altar's stone (node only): a ten-sided dais of three steps with the ten-pointed star inlaid in its floor,
// a ten-sided centre stone where the pieces go, and a tall pointed arch over it. After Chris's ruined-observatory
// painting (docs/reference/art/observatory-great-star-floor.png): dark wet stone, the star in gold, a gold border,
// faint star-lit rings, slab joints, moss in the cracks.
// The same charts also make the greatest altar (the Heartisle): a bigger dais and ten arches meeting in one crown.
import * as THREE from 'three';
import { poly, grid, rotY, at, DEG, IDENT } from './charts.js';
import * as FX from './stonefx.js';
const { abs, min, max, hypot, cos, sin, acos, atan2, PI, floor } = Math;
const C18 = cos(18 * DEG), S18 = sin(18 * DEG), T18 = Math.tan(18 * DEG);

export const G = {
  tiers: [{ R: 4.7, y0: -0.3, y1: 0.24 }, { R: 4.25, y0: 0.24, y1: 0.48 }, { R: 3.8, y0: 0.48, y1: 0.72 }],
  star: { R: 3.42, r: 2.05 }, border: 0.15,
  centre: { plinth: { R: 0.95, y0: 0.72, y1: 0.92 }, body: { R: 0.76, y0: 0.92, y1: 1.52 }, slab: { R: 0.92, y0: 1.52, y1: 1.66 } },
  arch: { x: 2.3, z: -0.35, pw: 0.56, bw: 0.72, by: [0.72, 1.02], sy: [1.02, 3.82], cw: 0.74, cy: [3.82, 4.1], w: 0.56, a: 2.02, c: 1.11, d: 0.56 },
};
// the greatest altar: everything 1.6 times bigger, and ten half-arches from the corners meeting over the middle
const RIBPAL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; // rib k wears region k + 1's stone; the dais itself is palette 0 (the Heartisle's own)
export const GG = { k: 1.6, ribDist: 5.5, centreK: 1.15 };
GG.ribK = GG.ribDist / G.arch.x;

const ap = R => R * C18, hs = R => R * S18;
const deca = k => rotY(k * 36 * DEG);
const ten = (f = deca) => Array.from({ length: 10 }, (_, k) => f(k));
const alt = (list, odd) => list.filter((_, k) => (k % 2 === 1) === odd);
const mirZ = z => at(0, 0, z).multiply(new THREE.Matrix4().makeScale(1, 1, -1)).multiply(at(0, 0, -z));
const mirX = new THREE.Matrix4().makeScale(-1, 1, 1);
const sc = k => new THREE.Matrix4().makeScale(k, k, k);

// ------------------------------------------------------------------ the arch's shape (left half, in x-y)
const A = G.arch, rho = A.a + A.c, ySpring = A.cy[1];
const thEnd = t => acos(-A.c / (rho + t));
export function archPt(u, t) { const th = PI - u * (PI - thEnd(t)); return [A.c + (rho + t) * cos(th), ySpring + (rho + t) * sin(th)]; }
const S_mid = (rho + A.w / 2) * (PI - thEnd(A.w / 2)), S_in = rho * (PI - thEnd(0)), S_out = (rho + A.w) * (PI - thEnd(A.w));
export const ARCH_TOP = archPt(1, 0)[1];

// ------------------------------------------------------------------ charts
export function charts() {
  const list = [];
  const add = (c, layouts) => { c.layouts = layouts; list.push(c); return c; };
  const T = G.tiers, kk = GG.k;

  // ---- the star floor: one half of a wedge, two ways (A and B), sharing one rectangle
  {
    const R = T[2].R, a = ap(R), h = hs(R), y = T[2].y1, frame = { o: [0, y, 0], U: [0, 0, 1], V: [1, 0, 0] };
    const outer = [[0, 0], [a, 0], [a, h]];
    const field = seed => (f, ctx) => {
      const { s, t } = ctx, r = hypot(s, t);
      FX.stone(f, ctx, { seed, tone: 0.3, var: 0.6, grain: 0.35, rough: 0.00035, pits: 26, cracks: 0.8, wear: 1, joint: 0.0035, moss: 0.55, mossOpen: 0.25 * FX.sst(3.0, 3.5, s) });
      for (const rr of [1.08, 2.02, 2.9]) FX.joint(f, abs(s - rr), 0.0035, 0.5, ctx.p);
      { const ring = s < 1.08 ? 0 : s < 2.02 ? 1 : s < 2.9 ? 2 : 3; f.tone += 0.07 * (FX.noise(ring * 3.1 + seed * 1.7, 0.5, 0.5) * 2); } // each slab a shade of its own
      // star-lit rings and a scatter of little engraved stars
      FX.engrave(f, abs(r - 1.34), 0.008, 0.0014, 1); FX.engrave(f, abs(r - 2.97), 0.008, 0.0014, 1);
      { const cs = 0.42, i = floor(s / cs), j = floor(t / cs), hsh = FX.noise(i * 1.7 + seed, j * 2.3, 0.5); if (hsh > 0.25 && r > 1.15 && r < 3.3) { const cx = (i + 0.3 + 0.4 * (hsh - 0.25)) * cs, cy = (j + 0.5) * cs; FX.carve(f, FX.starD(t - cy, s - cx, 0.026, 0.011, 5, hsh * 3), 0.0015, 0.3, 0.9); } }
      // the star: a gold outline, a thin engraved line inside it, and gold rays from the inner ring to its points
      const sd = FX.starD(t, s, G.star.R, G.star.r, 10, 18 * DEG);
      FX.engrave(f, abs(sd + 0.075), 0.006, 0.0014, 0.6);
      FX.inlay(f, abs(sd), 0.055);
      if (sd < 0 && r > 1.36) FX.inlay(f, ctx.ed.seam, 0.022 * (1 - 0.4 * FX.sst(1.4, 3.3, r)) * (atan2(t, s) > 9 * DEG ? 1 : 0), 0.8);
      // the border band
      FX.inlay(f, abs(s - (a - G.border)), 0.08);
      FX.engrave(f, abs(s - (a - G.border - 0.07)), 0.005, 0.0012);
      if (r < 0.98) { f.tone -= 0.05; f.glow = 0; f.metal = 0; } // under the centre stone
    };
    const big = layout => (layout === 'greatest' ? sc(kk) : IDENT);
    const inst = (odd, layout) => ten(k => [deca(k).clone().premultiply(big(layout)), deca(k).clone().multiply(mirX).premultiply(big(layout))]).filter((_, k) => (k % 2 === 1) === odd).flat();
    const fa = add(poly({ id: 'floorA', tag: 'floor', outer, edges: ['seam', 'edge', 'seam'], frame, field: field(1), sub: 4, rough: 0.42, dens: 1.0 }), { great: inst(false, 'great'), greatest: inst(false, 'greatest') });
    add(poly({ id: 'floorB', tag: 'floor', outer, edges: ['seam', 'edge', 'seam'], frame, field: field(2), sub: 4, rough: 0.42, pairOf: fa }), { great: inst(true, 'great'), greatest: inst(true, 'greatest') });
  }

  // ---- the steps: treads and risers of each tier
  for (let ti = 0; ti < 3; ti++) {
    const t0 = T[ti], R = t0.R, a = ap(R), h = hs(R), H = t0.y1 - t0.y0;
    const big = layout => (layout === 'greatest' ? sc(kk) : IDENT);
    for (const v of [0, 1]) {
      const seed = 10 + ti * 3 + v, frieze = ti === 2;
      const field = (f, ctx) => {
        const { s, t } = ctx, y = ctx.p[1];
        FX.stone(f, ctx, { seed, tone: 0.42 + 0.04 * ti, var: 0.8, grain: 0.5, rough: 0.0006, pits: frieze ? 30 : 60, tool: frieze ? null : { a: 0.9, pitch: 0.011, depth: 0.0007 }, margin: 0.032, cracks: 0.7, wear: 1.1, moss: 0.8, mossOpen: 0 });
        if (frieze) FX.frieze(f, s + v * 0.12, t, H, seed);
        // two stones to a side, each its own shade
        { const cut = 2 * h * (0.36 + 0.28 * (0.5 + 0.5 * FX.noise(seed * 2.3, ti, 0.5))); FX.joint(f, abs(s - cut), 0.004, 0.5, ctx.p); f.tone += 0.06 * FX.noise(s < cut ? seed : seed + 9.7, 0.3, 0.7) * 2; }
        // earth and moss where it meets the ground
        if (ti === 0) { const g = FX.sst(0.12, -0.05, y); f.moss = max(f.moss, g * FX.sst(-0.3, 0.3, FX.fbm(s * 4, t * 4, seed, 3))); f.tone -= 0.12 * g; f.ink *= 1 - 0.3 * g; }
      };
      const insts = layout => alt(ten(k => deca(k).clone().premultiply(big(layout))), v === 1);
      add(poly({ id: `riser${ti}${v}`, tag: 'steps', outer: [[0, 0], [2 * h, 0], [2 * h, H], [0, H]], edges: ['inner', 'edge', 'edge', 'edge'], frame: { o: [-h, t0.y0, a], U: [1, 0, 0], V: [0, 1, 0] }, field, sub: 2, dens: 0.85 }),
        { great: insts('great'), greatest: insts('greatest') });
    }
    if (ti < 2) {
      const Ri = T[ti + 1].R, ai = ap(Ri), hi = hs(Ri), dep = a - ai, L = 2 * h, dx = h - hi;
      for (const v of [0, 1]) {
        const seed = 20 + ti * 3 + v;
        const field = (f, ctx) => { FX.stone(f, ctx, { seed, tone: 0.45, var: 0.8, grain: 0.5, rough: 0.0006, pits: 50, tool: { a: 0, pitch: 0.012, depth: 0.0008 }, margin: 0.03, cracks: 0.9, wear: 1.2, joint: 0.0035, moss: 0.9, mossOpen: 0.3 }); };
        const insts = layout => alt(ten(k => deca(k).clone().premultiply(big(layout))), v === 1);
        add(poly({ id: `tread${ti}${v}`, tag: 'steps', outer: [[0, 0], [L, 0], [L - dx, dep], [dx, dep]], edges: ['edge', 'seam', 'inner', 'seam'], frame: { o: [-h, t0.y1, a], U: [1, 0, 0], V: [0, 0, -1] }, field, sub: 2, dens: 0.8 }),
          { great: insts('great'), greatest: insts('greatest') });
      }
    }
  }

  // ---- the centre stone (where the pieces go)
  {
    // greatest: the same stone a little bigger, standing on the bigger floor
    const C = G.centre, big = layout => (layout === 'greatest' ? at(0, G.tiers[2].y1 * kk, 0).multiply(sc(GG.centreK)).multiply(at(0, -G.tiers[2].y1, 0)) : IDENT);
    const side = (id, blk, field, dens = 0.9, variants = 1) => {
      const a = ap(blk.R), h = hs(blk.R), H = blk.y1 - blk.y0;
      for (let v = 0; v < variants; v++) {
        const insts = layout => (variants === 1 ? ten(k => deca(k).clone().premultiply(big(layout))) : alt(ten(k => deca(k).clone().premultiply(big(layout))), v === 1));
        add(poly({ id: id + v, tag: 'centre', outer: [[0, 0], [2 * h, 0], [2 * h, H], [0, H]], edges: ['inner', 'edge', 'edge', 'edge'], frame: { o: [-h, blk.y0, a], U: [1, 0, 0], V: [0, 1, 0] }, field: field(v), sub: 1, dens }), { great: insts('great'), greatest: insts('greatest') });
      }
    };
    const plain = (seed, tone = 0.4) => v => (f, ctx) => FX.stone(f, ctx, { seed: seed + v, tone, var: 0.6, grain: 0.4, rough: 0.0005, pits: 40, margin: 0.025, cracks: 0.5, wear: 0.9, moss: 0.6 });
    side('cPlinth', C.plinth, plain(30));
    side('cBody', C.body, v => (f, ctx) => { plain(32, 0.36)(v)(f, ctx); FX.runes(f, ctx.s, ctx.t, 0.22, 0.13, 5 + v * 3); FX.engrave(f, abs(ctx.t - 0.16), 0.005, 0.0012); FX.engrave(f, abs(ctx.t - 0.41), 0.005, 0.0012); }, 1.0, 2);
    side('cSlab', C.slab, v => (f, ctx) => { plain(35, 0.42)(v)(f, ctx); FX.inlay(f, abs(ctx.t - 0.07), 0.012, 0.6); });
    // the plinth's top ring and the slab's underside ring
    const ring = (id, Ro, Ri, y, down, field, dens) => {
      const a = ap(Ro), h = hs(Ro), ai = ap(Ri), hi = hs(Ri), dep = a - ai, L = 2 * h, dx = h - hi;
      const outer = down ? [[dx, 0], [L - dx, 0], [L, dep], [0, dep]] : [[0, 0], [L, 0], [L - dx, dep], [dx, dep]];
      const frame = down ? { o: [-h, y, ai], U: [1, 0, 0], V: [0, 0, 1] } : { o: [-h, y, a], U: [1, 0, 0], V: [0, 0, -1] };
      const insts = layout => ten(k => deca(k).clone().premultiply(big(layout)));
      add(poly({ id, tag: 'centre', outer, edges: down ? ['inner', 'seam', 'edge', 'seam'] : ['edge', 'seam', 'inner', 'seam'], frame, field, sub: 1, dens }), { great: insts('great'), greatest: insts('greatest') });
    };
    ring('cPlinthTop', C.plinth.R, C.body.R, C.plinth.y1, false, (f, ctx) => FX.stone(f, ctx, { seed: 40, tone: 0.42, grain: 0.4, pits: 40, margin: 0.02, wear: 0.9, joint: 0.003, moss: 0.8, mossOpen: 0.2 }), 0.9);
    ring('cSlabUnder', C.slab.R, C.body.R, C.slab.y0, true, (f, ctx) => FX.stone(f, ctx, { seed: 41, tone: 0.3, grain: 0.3, pits: 20, wear: 0.6, joint: 0.003 }), 0.35);
    // the top: polished, a small gold star, a gold border, a lit ring in the middle
    const R = C.slab.R, outer = Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG; return [sin(an) * R, cos(an) * R]; }).reverse();
    // (s, t) = (x, -z) seen from above; the list above runs clockwise in (x, z), so reversed it is counter-clockwise in (s, t)
    const topField = (f, ctx) => {
      const { s, t } = ctx, r = hypot(s, t), sa = ap(R);
      FX.stone(f, ctx, { seed: 45, tone: 0.34, var: 0.5, grain: 0.35, rough: 0.0003, pits: 22, cracks: 0.45, wear: 1.0, moss: 0.3 });
      const sd = FX.starD(s, -t, 0.74, 0.44, 10, 18 * DEG);
      FX.inlay(f, abs(sd), 0.03); FX.engrave(f, abs(sd + 0.04), 0.005, 0.0012, 0.6);
      // decagonal border, measured to the nearest side
      let dside = 9; for (let k = 0; k < 10; k++) { const an = k * 36 * DEG; dside = min(dside, sa - (s * sin(an) + (-t) * cos(an))); }
      FX.inlay(f, abs(dside - 0.05), 0.022);
      FX.engrave(f, abs(r - 0.2), 0.006, 0.0014, 1); FX.engrave(f, abs(r - 0.3), 0.004, 0.001, 0.8);
    };
    const insts = layout => [big(layout)];
    add(poly({ id: 'cTop', tag: 'centre', outer, edges: outer.map(() => 'edge'), frame: { o: [0, C.slab.y1, 0], U: [1, 0, 0], V: [0, 0, -1] }, field: topField, sub: 3, rough: 0.5, dens: 1.35 }), { great: insts('great'), greatest: insts('greatest') });
  }

  // ---- the arch: pillars and the pointed band
  {
    const pillarsGreat = [at(-A.x, 0, A.z), at(A.x, 0, A.z)];
    const box = (id, w, y0, y1, field, dens, variants = 1) => {
      for (let v = 0; v < variants; v++) {
        // each pillar's four faces; on the greatest altar each rib's pillar wears its own region's stone (palette k + 1)
        const per = (list, pals) => list.flatMap((P, i) => [0, 1, 2, 3].map(q => ({ m: P.clone().multiply(rotY(q * 90 * DEG)), pal: pals ? pals[i] : 0 }))).filter((_, i) => variants === 1 || (i % 2 === 1) === (v === 1));
        add(poly({ id: id + v, tag: 'arch', outer: [[0, 0], [w, 0], [w, y1 - y0], [0, y1 - y0]], edges: ['inner', 'edge', 'edge', 'edge'], frame: { o: [-w / 2, y0, w / 2], U: [1, 0, 0], V: [0, 1, 0] }, field: field(v), sub: 1, dens }),
          { great: per(pillarsGreat), greatest: per(ribPillars(), RIBPAL) });
      }
    };
    const annulus = (id, wo, wi, y, down, field, dens) => {
      const o2 = wo / 2, i2 = wi / 2, outer = [[-o2, -o2], [o2, -o2], [o2, o2], [-o2, o2]], hole = [[-i2, -i2], [-i2, i2], [i2, i2], [i2, -i2]];
      const frame = down ? { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, 1] } : { o: [0, y, 0], U: [1, 0, 0], V: [0, 0, -1] };
      add(poly({ id, tag: 'arch', outer, holes: [hole], edges: ['edge', 'edge', 'edge', 'edge'], holeEdges: 'inner', frame, field, sub: 1, dens }), { great: pillarsGreat, greatest: ribPillars().map((m, k) => ({ m, pal: RIBPAL[k] })) });
    };
    const ashlar = (seed, course = 0.7) => v => (f, ctx) => {
      FX.stone(f, ctx, { seed: seed + v, tone: 0.5, var: 0.8, grain: 0.5, rough: 0.0006, pits: 45, tool: { a: 0.7 + v, pitch: 0.012, depth: 0.0007 }, margin: 0.028, cracks: 0.8, wear: 1.0, moss: 0.7 });
      if (course) { const yy = ctx.t + v * 0.35, j = abs(yy - Math.round(yy / course) * course); FX.joint(f, j, 0.004, 0.6, ctx.p); }
    };
    box('pBase', A.bw, A.by[0], A.by[1], v => (f, ctx) => { ashlar(50, 0)(v)(f, ctx); FX.engrave(f, abs(ctx.t - 0.21), 0.018, 0.004); FX.engrave(f, abs(ctx.t - 0.25), 0.006, 0.0015); }, 0.7);
    box('pShaft', A.pw, A.sy[0], A.sy[1], ashlar(52), 0.7, 2);
    box('pCap', A.cw, A.cy[0], A.cy[1], v => (f, ctx) => { ashlar(55, 0)(v)(f, ctx); FX.frieze(f, ctx.s, ctx.t, A.cy[1] - A.cy[0], 3, 0.185); }, 0.7);
    annulus('pBaseTop', A.bw, A.pw, A.by[1], false, (f, ctx) => FX.stone(f, ctx, { seed: 57, tone: 0.48, grain: 0.4, pits: 40, wear: 1, moss: 0.8, mossOpen: 0.3 }), 0.6);
    annulus('pCapUnder', A.cw, A.pw, A.cy[0], true, (f, ctx) => FX.stone(f, ctx, { seed: 58, tone: 0.4, grain: 0.3, pits: 30, wear: 0.8 }), 0.35);
    annulus('pCapTop', A.cw, A.pw, A.cy[1], false, (f, ctx) => FX.stone(f, ctx, { seed: 59, tone: 0.48, grain: 0.3, pits: 30, wear: 1, moss: 0.9, mossOpen: 0.6 }), 0.3);

    // the band: front face (and the back, mirrored), the underside, the top
    const vous = 7, jointAt = (u, f, ctx) => { const q = u * vous, j = abs(q - Math.round(q)) * S_mid / vous; FX.joint(f, j, 0.0045, 0.5, ctx.p); return q; };
    const z0 = A.z + A.d / 2;
    const front = (f, ctx) => {
      const u = ctx.s / S_mid, t = ctx.t;
      FX.stone(f, ctx, { seed: 60, tone: 0.52, var: 0.8, grain: 0.5, rough: 0.0006, pits: 40, margin: 0.03, cracks: 0.8, wear: 1.1, moss: 0.6 });
      const q = jointAt(u, f, ctx);
      // a carved star in the middle of each stone, a ruled line round the inside and outside of the band
      const cu = (floor(q) + 0.5) / vous, du = (u - cu) * S_mid, dv = t - A.w / 2;
      if (floor(q) < vous) FX.carve(f, FX.starD(du, dv, 0.13, 0.055, 10, 0), 0.004, 0.5, 0.75);
      FX.engrave(f, abs(t - 0.05), 0.006, 0.0014, 0.4); FX.engrave(f, abs(t - (A.w - 0.05)), 0.006, 0.0014, 0.4);
    };
    const under = (f, ctx) => { const u = ctx.s / S_in; FX.stone(f, ctx, { seed: 62, tone: 0.44, var: 0.7, grain: 0.4, pits: 40, margin: 0.025, wear: 1.0, moss: 0.4 }); jointAt(u, f, ctx);
      const q = u * vous, cu = (floor(q) + 0.5) / vous; FX.carve(f, FX.starD((u - cu) * S_in, ctx.t - A.d / 2, 0.06, 0.025, 5, 0), 0.0025, 0.4, 1); };
    const over = (f, ctx) => { const u = ctx.s / S_out; FX.stone(f, ctx, { seed: 64, tone: 0.5, var: 0.8, grain: 0.4, pits: 40, margin: 0.02, wear: 1.0, cracks: 0.8, moss: 1, mossOpen: 0.7 }); jointAt(u, f, ctx); };
    const fP = (s, t) => { const [x, y] = archPt(s / S_mid, t); return [x, y, z0]; };
    const iP = (s, t) => { const [x, y] = archPt(s / S_in, 0); return [x, y, z0 - t]; };
    const oP = (s, t) => { const [x, y] = archPt(s / S_out, A.w); return [x, y, z0 - t]; };
    const greatFront = [IDENT, mirX, mirZ(A.z), mirZ(A.z).clone().multiply(mirX)], greatSide = [IDENT, mirX];
    // greatest: each rib is one half arch, front and back faces, from its corner pillar to the crown over the middle
    const ribs = list => ten(k => { const an = (18 + 36 * k) * DEG; return list.map(m => ({ m: ribBase(an).clone().multiply(m), pal: RIBPAL[k] })); }).flat();
    add(grid({ id: 'aFront', tag: 'arch', S: S_mid, T: A.w, nu: 28, nv: 2, P: fP, field: front, edges: { s0: 'inner', s1: 'seam', t0: 'edge', t1: 'edge' }, dens: 0.8 }), { great: greatFront, greatest: ribs([IDENT, mirZ(A.z)]) });
    add(grid({ id: 'aUnder', tag: 'arch', S: S_in, T: A.d, nu: 28, nv: 2, P: iP, flip: true, field: under, edges: { s0: 'inner', s1: 'seam', t0: 'edge', t1: 'edge' }, dens: 0.6 }), { great: greatSide, greatest: ribs([IDENT]) });
    add(grid({ id: 'aOver', tag: 'arch', S: S_out, T: A.d, nu: 28, nv: 2, P: oP, field: over, edges: { s0: 'inner', s1: 'seam', t0: 'edge', t1: 'edge' }, dens: 0.5 }), { great: greatSide, greatest: ribs([IDENT]) });
  }
  return list;
}
// greatest: a rib (left half arch, built at x = -A.x) moved so its pillar stands at the corner `an` and its apex
// (x = 0 in the arch's own space) sits over the middle. The arch's own z = A.z plane becomes the rib's plane.
export function ribBase(an) {
  // move the arch's floor to 0 and its plane to z = 0, make it ribK bigger (its apex, at x = 0, stays over the
  // middle), turn it so its pillar (at -x) points at the corner, and stand it on the bigger floor
  return at(0, G.tiers[2].y1 * GG.k, 0).multiply(rotY(an + PI / 2)).multiply(sc(GG.ribK)).multiply(at(0, -G.tiers[2].y1, -A.z));
}
function ribPillars() { return Array.from({ length: 10 }, (_, k) => ribBase((18 + 36 * k) * DEG).clone().multiply(at(-A.x, 0, A.z))); }

// where things go, for the game side (metres, in the model's own space)
export const LAYOUTS = ["great", "greatest"], GROUND = 0, AO_FAR = 3.0, HI_STEP = 0.004, HI_LAYOUT = "great";
export const META = {
  floorY: G.tiers[2].y1, topY: G.centre.slab.y1, topR: G.centre.slab.R * C18 - 0.08, floorR: ap(G.tiers[2].R) - 0.3,
  arch: { x: A.x, z: A.z, top: ARCH_TOP, spring: ySpring, a: A.a, c: A.c, rho, w: A.w, d: A.d },
  corners: Array.from({ length: 10 }, (_, k) => { const an = (18 + 36 * k) * DEG, R = G.tiers[2].R - 0.32; return [sin(an) * R, G.tiers[2].y1, cos(an) * R]; }),
  steps: G.tiers.map(t => ({ R: t.R, y: t.y1 })),
  greatest: { k: GG.k, ribDist: GG.ribDist, ribK: GG.ribK, centreK: GG.centreK, floorY: G.tiers[2].y1 * GG.k, topY: G.tiers[2].y1 * GG.k + (G.centre.slab.y1 - G.tiers[2].y1) * GG.centreK, crownY: G.tiers[2].y1 * GG.k + (ARCH_TOP - G.tiers[2].y1) * GG.ribK },
};
