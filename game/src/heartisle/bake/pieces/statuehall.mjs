// One bay of the First Coven's hall of hats and veils (layout.mjs STATUE_HALL): the long roofless hall from the gate to
// the great hall's north door. Each bay is 12 m of the hall: its two side walls 11 m apart (9.5 m high, broken in
// places), and in each wall, facing in, a tall niche with a pointed head where a statue of the First Coven stands
// (the props session's statues, hooded or veiled: never a face). Pilasters between the bays. The game lays five bays
// end to end. Its own frame: x along the hall, the floor at y = 0, the walls at z = +-5.5 (their niches open inward).
import { sectionPart } from '../../../edges/bake/lib_stone.mjs';
import { tubePart } from '../../../edges/bake/lib_wood.mjs';
import { displace, paint, fallen, heap, COMMON } from '../masonry.mjs';

const L = 6.0, Z = 5.5, T = 0.6, GND = -1.8, H = 9.5, PARTS = [];
const N = { w: 1.15, sill: 0.5, spring: 3.6, depth: 0.85 }, span = N.w * 2, rise = span * Math.sin(Math.PI / 3), apex = N.spring + rise, ring = 0.32, headY = apex + ring - 0.04;
for (const side of [-1, 1]) {
  // the wall's inner face toward the hall's middle: side -1 is the wall at z = -5.5 (its inside is +z)
  const zc = side * Z, inward = -side, face0 = side < 0 ? 0 : 10;
  const inside = (p, n) => n[2] * inward > 0.4;
  const mason = (face, top, extra = {}) => ({ kind: 'wall', face: face0 + face, ivy: 5, ivySide: (p, n) => (n[2] * inward < -0.4 ? 1 : 0.35), weather: (p, n) => (n[2] * inward < -0.3 ? 1 : 0.4), rim: 1.0, dressed: true, inside, topAt: () => top, ...extra });
  const tops = side < 0 ? [[[-3.6, H, 0.25, 0.03]], [[3.8, H - 1.4, -0.4, 0.05], [5.4, H - 0.2, 0.6, 0.02]]] : [[[-4.2, H - 0.6, 0.45, 0.04], [-2.0, H, -0.3, 0.0]], [[3.0, H, -0.22, 0.04]]];
  const hl = side < 0 ? H : H - 0.6, hr = side < 0 ? H - 1.4 : H;
  const sec = (name, x0, x1, yb, yt, face, tp, at = [0, 0, zc], t = T) => { const p = sectionPart({ name: name + (side < 0 ? ' (south)' : ' (north)'), x0, x1, yb, yt, t, rt: 0.04, rb: 0.2, batter: 0.04, warp: 0.025, seed: 3 + face + face0, at, tops: tp }); p.mason = mason(face, yt); PARTS.push(p); return p; };
  sec('wall left', -L, -N.w, GND, hl, 0, tops[0]);
  sec('wall right', N.w, L, GND, hr, 1, tops[1]);
  sec('niche sill', -N.w - 0.05, N.w + 0.05, GND, N.sill, 2, []);
  // the niche: its back wall set back, its head a pointed arch, the wall carried on over it
  sec('niche back', -N.w - 0.1, N.w + 0.1, GND, headY + 0.3, 3, [], [0, 0, zc - inward * N.depth], 0.32);
  for (const s of [-1, 1]) {
    const cx = -s * N.w, r = span + ring / 2, pts = [], a0 = s < 0 ? Math.PI : 0, a1 = Math.acos(Math.max(-1, Math.min(1, -cx / r)));
    for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; pts.push([cx + Math.cos(a) * r, N.spring + Math.sin(a) * r, zc]); }
    pts[0][1] -= 0.2;
    const arc = tubePart({ name: 'niche head ' + (s < 0 ? 'left' : 'right') + (side < 0 ? ' (south)' : ' (north)'), points: pts, up: [0, 0, 1], radius: () => T + 0.01, ends: [0.25, 0.25], seed: 41 + s + face0,
      section: a => { const B = ring / 2 / (T + 0.01), c = Math.abs(Math.cos(a)), d = Math.abs(Math.sin(a)) / B; return 1 / Math.pow(Math.pow(c, 6) + Math.pow(d, 6), 1 / 6); } });
    arc.mason = { kind: 'arch', face: face0 + 20 + (s < 0 ? 0 : 1), dressed: true, inside };
    PARTS.push(arc);
    const yb = N.spring + rise * 0.5, k = (apex - yb) / N.w;
    const sp = sectionPart({ name: 'spandrel ' + (s < 0 ? 'left' : 'right') + (side < 0 ? ' (south)' : ' (north)'), x0: s < 0 ? -N.w - 0.3 : 0, x1: s < 0 ? 0 : N.w + 0.3, yb, yt: headY + 0.3, t: T - 0.01, rt: 0.03, rb: 0.03, batter: 0.03, warp: 0.015, seed: 51 + s + face0, at: [0, 0, zc],
      cuts: [{ N: norm([s < 0 ? -k : k, -1, 0]), c: [s < 0 ? -N.w : N.w, yb + 0.04, 0] }] });
    sp.mason = mason(24 + (s < 0 ? 0 : 1), headY + 0.3); PARTS.push(sp);
  }
  sec('over the niche', -N.w - 0.05, N.w + 0.05, headY, side < 0 ? H - 0.3 : H - 0.9, 4, [[0.4, side < 0 ? H - 0.3 : H - 0.9, -0.3, 0.03]]);
  // the pilasters at the bay's two ends, on the inner face (each bay carries half of each, so bays laid end to end meet in whole ones)
  for (const e of [-1, 1]) sec('pilaster ' + (e < 0 ? 'left' : 'right'), e < 0 ? -L : L - 0.55, e < 0 ? -L + 0.55 : L, GND, H - (e * side > 0 ? 1.2 : 0.2), 30 + (e < 0 ? 0 : 1), [], [0, 0, zc + inward * 0.35], 0.32);
}
// fallen stone along the hall
[[[2.2, 0, 3.4], 1.0, 0.46, 0.32, [0.15, 0.2], 0.4], [[-3.8, 0, -3.0], 0.9, 0.44, 0.3, [-0.2, 0.1], 1.1], [[4.4, 0, -6.8], 1.1, 0.5, 0.34, [0.25, -0.1], -0.7]].forEach(([at, len, h, t, lean, yaw], i) => PARTS.push(fallen(sectionPart, 'fallen block ' + (i + 1), at, len, h, t, lean, yaw, 71 + i)));
PARTS.push(heap('rubble', [4.6, 0, 4.2], 0.9, [1.6, 0.9], 81, 0.2));
PARTS.forEach((p, i) => { p.index = i; });
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
export default {
  title: 'The hall of hats and veils, one bay',
  atlas: 2048,
  maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
  budget: { near: 3400, far: 600 },
  maxEdge: { near: 2.0, far: 7 },
  uvTol: { near: 0.07, far: 0.28 },
  spacing: 0.024,
  ...COMMON,
  voxel: 0.07,
  weight: p => (p.mason.kind === 'heap' ? 0.4 : p.mason.kind === 'block' ? 0.6 : 1),
  parts: PARTS,
  displace, paint,
};
