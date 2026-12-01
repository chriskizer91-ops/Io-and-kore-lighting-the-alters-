// One of Hearthstone Keep's ten towers (layout.mjs TOWERS): a round tower 12.4 m across, battered out at its foot, a
// corbelled band under its parapet, crenellations round its top, a roof platform inside them where the brazier stands
// (the Rite of Ten Roots); arrow slits all round, and one tall pointed window high on the side that looks toward its
// great altar (the +z side here: the game turns each tower so that side faces its altar's bearing).
// `broken: true` (tower_broken.mjs): the same tower broken off at 14 to 19 m, ragged, open to the sky, a heap of its
// own fallen stone inside. Its own frame: the ground at y = 0, the axis at x = z = 0.
import { columnPart } from '../../../edges/bake/lib_wood.mjs';
import { sectionPart } from '../../../edges/bake/lib_stone.mjs';
import { displace, paint, fallen, heap, COMMON } from '../masonry.mjs';
import { noise3, sst } from '../../../edges/bake/lib.mjs';

export function tower(o = {}) {
  const R = 6.2, TOP = 23.4, ROOF = 22.2, MER = 1.3, BAND = [20.6, 21.5], OUT = 0.5;
  const PI = Math.PI, WIN = { a: -PI / 2, w: 0.72, y0: 12.6, y1: 16.6, apex: 17.9 };
  // arrow slits: [angle, bottom, top]
  const SLITS = [];
  for (let k = 0; k < 7; k++) SLITS.push([k * 0.9 + 0.35, 3.0 + (k % 3) * 0.4, 4.7 + (k % 3) * 0.4]);
  for (let k = 0; k < 6; k++) SLITS.push([k * 1.05 + 0.9, 8.2 + (k % 2) * 0.5, 9.9 + (k % 2) * 0.5]);
  for (let k = 0; k < 5; k++) { const a = k * 1.25 + 0.2; if (Math.abs(((a - WIN.a + PI * 3) % (2 * PI)) - PI) > 0.5) SLITS.push([a, 13.6, 15.5]); }
  const angDiff = (a, b) => { const d = ((a - b) % (2 * PI) + 3 * PI) % (2 * PI) - PI; return d; };
  // the broken tower's ragged top, by angle
  const rag = a => 16.2 + 2.2 * noise3(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 3.1) + 1.4 * noise3(Math.cos(a) * 4, Math.sin(a) * 4, 7.7) + 0.6 * Math.max(0, noise3(Math.cos(a) * 9, Math.sin(a) * 9, 1.3) * 2.4 - 1);
  function radius(a, y) {
    let r = R + 0.9 * sst(4.2, 0.0, y) * (0.85 + 0.15 * noise3(Math.cos(a) * 2, Math.sin(a) * 2, 0.5));
    if (!o.broken) r += OUT * sst(BAND[0], BAND[1], y);
    // the window and the slits: recesses in the wall's face (dark inside), cut into the part's own shape
    const dw = angDiff(a, WIN.a) * R;
    if (Math.abs(dw) < WIN.w && y > WIN.y0 && y < WIN.apex && (!o.broken || y < rag(a) - 0.4)) {
      const head = y < WIN.y1 ? 1 : 1 - (y - WIN.y1) / (WIN.apex - WIN.y1), ok = Math.abs(dw) < WIN.w * Math.sqrt(Math.max(0, head)) * (y < WIN.y1 ? 1 : 1);
      if (ok) r -= 0.75 * sst(WIN.w, WIN.w - 0.06, Math.abs(dw)) * sst(WIN.y0, WIN.y0 + 0.06, y);
    }
    for (const [sa, y0, y1] of SLITS) { const ds = Math.abs(angDiff(a, sa) * R); if (ds < 0.14 && y > y0 && y < y1) r -= 0.38 * sst(0.14, 0.1, ds) * sst(y0, y0 + 0.05, y) * sst(y1, y1 - 0.05, y); }
    return r;
  }
  // the whole tower's top: crenellations (merlons 1.6 m, crenels 1.1 m round the rim, a few lost)
  const merlonAt = a => { const s = ((a / (2 * PI)) % 1 + 1) % 1 * (2 * PI * (R + OUT)), k = Math.floor(s / 2.7), f = s - k * 2.7, lost = ((k * 2654435761) >>> 0) % 100 < 18; return !lost && f > 0.55 && f < 2.15 ? sst(0.55, 0.62, f) * sst(2.15, 2.08, f) : 0; };
  const top = o.broken ? rag : a => TOP + MER * merlonAt(a);
  // in from the rim: the parapet's thickness, then down to the roof (whole) or the hollow and its fallen floor (broken)
  const topIn = o.broken
    ? (a, q) => { const h = rag(a); return q < 0.22 ? h - 0.4 * q / 0.22 + 0.25 * noise3(Math.cos(a) * 6, q * 9, 2) : q < 0.33 ? h - 0.4 - (h - 8.6) * sst(0.22, 0.33, q) : 8.6 + 1.6 * (1 - q) * noise3(Math.cos(a) * 3, Math.sin(a) * 3, q * 4) + 0.5 * sst(0.9, 1.0, q); }
    : (a, q) => { const h = top(a); return q < 0.07 ? h : q < 0.1 ? h - (h - ROOF + 0.35) * sst(0.07, 0.1, q) : ROOF - 0.35; };   // (under the roof slab)
  const body = columnPart({ name: o.broken ? 'broken tower' : 'tower', at: [0, 0, 0], bottom: 3.2, radius, top, topIn, seed: o.broken ? 7 : 5, topShare: o.broken ? 0.3 : 0.22 });
  body.mason = { kind: 'tower', R, broken: !!o.broken, face: 1, ivy: o.broken ? 9 : 6, ivySide: (p, n) => (n[0] + n[2] > 0.2 ? 1 : 0.2), weather: (p, n) => (n[0] < -0.2 ? 1 : 0.4), rim: o.broken ? 2.2 : 1.0, dressed: true, rimQ: 0.22,
    topAt: p => (o.broken ? rag(Math.atan2(-p[2], p[0])) : TOP), inside: (p, n) => o.broken && Math.hypot(p[0], p[2]) < R - 0.9 && p[1] > 7 };
  const PARTS = [body];
  if (!o.broken) {
    // the roof inside the parapet: a slab cut ten-sided (so its flat top has no pole in it: the column's own top is hidden under it)
    const rr = R + OUT - 0.62, cuts = Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 + 0.13; return { N: [Math.cos(a), 0, Math.sin(a)], c: [Math.cos(a) * rr, 0, Math.sin(a) * rr] }; });
    const roof = sectionPart({ name: 'roof', x0: -rr - 0.4, x1: rr + 0.4, yb: ROOF - 0.9, yt: ROOF, t: rr + 0.4, rt: 0.02, rb: 0.02, batter: 0, warp: 0.01, seed: 9, cuts });
    roof.mason = { kind: 'paving', face: 7, topAt: () => ROOF }; PARTS.push(roof);
  }
  if (o.broken) {
    // what fell: blocks round the foot, and rubble banked against it
    [[[8.6, 0, 2.2], 1.1, 0.5, 0.33, [0.15, 0.2], 0.4], [[-7.8, 0, -4.2], 0.9, 0.45, 0.3, [-0.2, 0.1], 1.3], [[3.6, 0, -8.4], 1.0, 0.42, 0.3, [0.25, -0.1], -0.7], [[-5.2, 0, 7.2], 0.8, 0.42, 0.3, [0.1, 0.25], 2.0]]
      .forEach(([at, len, h, t, lean, yaw], i) => PARTS.push(fallen(sectionPart, 'fallen block ' + (i + 1), at, len, h, t, lean, yaw, 61 + i)));
    PARTS.push(heap('rubble', [7.4, 0, -2.4], 1.4, [2.8, 2.0], 71, 0.9));
  }
  PARTS.forEach((p, i) => { p.index = i; });
  return {
    title: o.broken ? 'Broken tower' : 'Tower',
    atlas: 2048,
    maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
    budget: o.broken ? { near: 5600, far: 900 } : { near: 6000, far: 900 },
    maxEdge: { near: 1.5, far: 6 },
    uvTol: { near: 0.05, far: 0.25 },
    spacing: o.spacing || 0.03,
    ...COMMON,
    voxel: 0.1,
    weight: p => (p.mason.kind === 'heap' ? 0.4 : p.mason.kind === 'block' ? 0.6 : 1),
    parts: PARTS,
    displace, paint,
  };
}
export default tower();
