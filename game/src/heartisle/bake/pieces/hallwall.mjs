// One of the great hall's ten walls (layout.mjs HALL): the hall is ten-sided, 22 m to its corners, and its walls stand
// apart at the corners, each pair of buttresses leaving a slot open from the ground to the sky, so the ten towers look
// in on the star (the beams of the Rite of Ten Roots pass through the slots). Each wall: 11.2 m of pale stone 2.4 m
// thick, a buttress at each end, a tall pointed window in the middle (sill 3.2 m, its arch springing at 10.4 m), the
// roof long fallen in. Three of them:
//   hallwall (whole to 16.6 m)   hallwall_ruin (broken down to 9 to 12 m, the window's head fallen)
//   halldoor (the north wall: the great door, 5 m wide, its arch springing at 6 m)
// Its own frame: x along the wall, the hall floor at y = 0, the outside toward -z, the inside toward +z.
import { sectionPart } from '../../../edges/bake/lib_stone.mjs';
import { tubePart } from '../../../edges/bake/lib_wood.mjs';
import { displace, paint, fallen, heap, COMMON } from '../masonry.mjs';
import { noise3 } from '../../../edges/bake/lib.mjs';

export function hallwall(o = {}) {
  const L = 5.6, T = 1.2, GND = -2.2, TOP = o.top ?? 16.6, PARTS = [];
  const op = o.door ? { w: 2.5, sill: 0, spring: 6.0 } : { w: 1.5, sill: 3.2, spring: 10.4 };
  const span = op.w * 2, rise = span * Math.sin(Math.PI / 3), apex = op.spring + rise, ring = o.door ? 0.95 : 0.82, headY = apex + ring - 0.08;
  const inside = (p, n) => n[2] > 0.4 || (Math.abs(p[0]) < op.w + 0.05 && p[1] > op.sill - 0.1 && p[1] < headY && Math.abs(p[2]) < T);
  const mason = (face, top, extra = {}) => ({ kind: 'wall', face, ivy: o.door ? 6 : 7.5, ivySide: (p, n) => (n[2] < -0.4 ? 1 : 0.15), weather: (p, n) => (n[2] < -0.3 ? 1 : 0.4), rim: 1.2, dressed: true, inside, topAt: () => top, ...extra });
  const brokenTop = (x0, x1, h, seed) => { const out = []; const k = (x1 - x0) / 2; out.push([(x0 + x1) / 2 + k * 0.3 * noise3(seed, 1, 2), h, 0.35 * noise3(seed, 3, 1), 0.04 * noise3(seed, 5, 5)]); return out; };
  // the two sides of the opening, up to the top (or broken down)
  const hL = o.ruin ? 11.6 : TOP, hR = o.ruin ? 9.4 : TOP - 0.4;
  const side = (name, x0, x1, h, seed, face, tops) => { const p = sectionPart({ name, x0, x1, yb: GND, yt: h, t: T, rt: 0.05, rb: 0.3, batter: 0.06, warp: 0.03, seed, tops }); p.mason = mason(face, h); PARTS.push(p); return p; };
  side('left', -L, -op.w, hL, 2, 0, o.ruin ? [[-3.4, hL, 0.5, 0.05], [-1.9, hL - 0.8, -0.6, 0.02]] : [[-2.2, TOP, 0.45, 0.04]]);
  side('right', op.w, L, hR, 3, 1, o.ruin ? [[3.0, hR, -0.45, 0.05], [4.6, hR + 0.6, 0.7, -0.03]] : [[4.4, TOP - 0.4, -0.3, 0.05]]);
  if (!o.door) side('sill', -op.w - 0.05, op.w + 0.05, op.sill, 4, 2, []);
  if (!o.ruin) {
    // the pointed arch over the opening: two arcs (each centred on the other side's springing), stones across them
    for (const s of [-1, 1]) {
      const cx = -s * op.w, r = span + ring / 2, pts = [];
      const a0 = s < 0 ? Math.PI : 0, a1 = Math.acos(Math.max(-1, Math.min(1, (0 - cx) / r)));
      for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12; pts.push([cx + Math.cos(a) * r, op.spring + Math.sin(a) * r, 0]); }
      pts[0][1] -= 0.25;
      const arc = tubePart({ name: 'arch ' + (s < 0 ? 'left' : 'right'), points: pts, up: [0, 0, 1], radius: () => T + 0.02, ends: [0.25, 0.25], seed: 11 + s,
        section: a => { const A = 1, B = ring / 2 / (T + 0.02), c = Math.abs(Math.cos(a)) / A, d = Math.abs(Math.sin(a)) / B; return 1 / Math.pow(Math.pow(c, 6) + Math.pow(d, 6), 1 / 6); } });
      arc.mason = { kind: 'arch', face: 20 + (s < 0 ? 0 : 1), dressed: true, inside };
      PARTS.push(arc);
      // the spandrel over each half of the arch, its underside cut along the arch
      const sx0 = s < 0 ? -op.w - 0.4 : 0, sx1 = s < 0 ? 0 : op.w + 0.4, yb = op.spring + rise * 0.4, k = (apex - yb) / op.w;
      const sp = sectionPart({ name: 'spandrel ' + (s < 0 ? 'left' : 'right'), x0: sx0, x1: sx1, yb, yt: headY + 0.4, t: T - 0.02, rt: 0.03, rb: 0.03, batter: 0.05, warp: 0.02, seed: 31 + s,
        cuts: [{ N: norm([s < 0 ? -k : k, -1, 0]), c: [s < 0 ? -op.w : op.w, yb + 0.05, 0] }] });
      sp.mason = mason(24 + (s < 0 ? 0 : 1), headY + 0.4); PARTS.push(sp);
    }
    // the wall over the arch, its foot on the arch's crown
    const ov = sectionPart({ name: 'over the arch', x0: -op.w - 0.05, x1: op.w + 0.05, yb: headY, yt: TOP - 0.2, t: T, rt: 0.05, rb: 0.04, batter: 0.03, warp: 0.03, seed: 5, tops: [[0.6, TOP - 0.2, -0.35, 0.03]] });
    ov.mason = mason(3, TOP - 0.2); PARTS.push(ov);
  } else {
    PARTS.push(heap('fallen head', [0.4, 0, 2.6], 1.6, [3.0, 1.6], 41, 0.1), heap('fallen head out', [-0.6, 0, -3.0], 1.1, [2.4, 1.3], 42, -0.2));
  }
  // the buttresses at the two ends, standing out from the outside face, stepped back twice
  for (const s of [-1, 1]) {
    const bx = s * (L - 0.85), bh = o.ruin && s > 0 ? 8.6 : TOP - 2.8;
    const b = sectionPart({ name: 'buttress ' + (s < 0 ? 'left' : 'right'), x0: -0.2, x1: 1.9, yb: GND, yt: bh, t: 0.85, rt: 0.05, rb: 0.3, batter: 0.22, warp: 0.03, seed: 51 + s,
      at: [bx, 0, -T - 0.2], yaw: Math.PI / 2, tilt: [[0, 0], [0, -0.16]], tops: [[1.0, bh, 0, 0.0], [1.6, bh - 2.2, 0.0, 0]] });
    b.mason = mason(40 + (s < 0 ? 0 : 1), bh); PARTS.push(b);
  }
  // a few fallen blocks
  [[[2.6, 0, -3.6], 1.0, 0.48, 0.32, [0.15, 0.2], 0.4], [[-3.2, 0, 2.8], 0.9, 0.44, 0.3, [-0.2, 0.1], 1.1]].forEach(([at, len, h, t, lean, yaw], i) => PARTS.push(fallen(sectionPart, 'fallen block ' + (i + 1), at, len, h, t, lean, yaw, 61 + i + (o.door ? 10 : 0))));
  PARTS.forEach((p, i) => { p.index = i; });
  return {
    title: o.door ? 'Great hall, the north wall and its door' : o.ruin ? 'Great hall, a broken wall' : 'Great hall, a wall and its window',
    atlas: 2048,
    maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
    budget: { near: 2600, far: 480 },
    maxEdge: { near: 2.2, far: 8 },
    uvTol: { near: 0.08, far: 0.3 },
    spacing: o.spacing || 0.024,
    ...COMMON,
    voxel: 0.07,
    weight: p => (p.mason.kind === 'heap' ? 0.4 : p.mason.kind === 'block' ? 0.6 : 1),
    parts: PARTS,
    displace, paint,
  };
}
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export default hallwall();
