// The keep tower (layout.mjs KEEP_TOWER): the tall ten-sided tower standing against the great hall's south wall, the
// map's tallest spire, broken off now at 30 to 35 m and open to the sky. Ten faces of pale dressed stone, quoins at the
// corners, battered at its foot, slit windows climbing it, a tall window on the side that looks into the hall (+z
// here), the stubs of its floors' corbels inside. Its own frame: the ground at y = 0, the axis at x = z = 0.
import { columnPart } from '../../../edges/bake/lib_wood.mjs';
import { sectionPart } from '../../../edges/bake/lib_stone.mjs';
import { displace, paint, fallen, heap, COMMON } from '../masonry.mjs';
import { noise3, sst } from '../../../edges/bake/lib.mjs';

const PI = Math.PI, R = 6.2, C18 = Math.cos(PI / 10);
const angDiff = (a, b) => ((a - b) % (2 * PI) + 3 * PI) % (2 * PI) - PI;
// a decagon (corners at 0, 36, 72...), the corners a little rounded, and the quoins standing proud of the faces
function deca(a) { const f = ((a % (PI / 5)) + PI / 5) % (PI / 5) - PI / 10, r = R * C18 / Math.cos(f); return Math.min(r, R * 0.985 + 0.05 * Math.cos(f * 10)); }
const rag = a => 32.2 + 1.8 * noise3(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 4.1) + 1.2 * noise3(Math.cos(a) * 4, Math.sin(a) * 4, 2.3) + 0.8 * Math.max(0, noise3(Math.cos(a) * 9, Math.sin(a) * 9, 6.3) * 2.4 - 1);
const SLITS = []; for (let lvl = 0; lvl < 5; lvl++) for (let k = 0; k < 10; k++) if ((k + lvl) % 3 === 0) SLITS.push([k * PI / 5 + PI / 10, 4 + lvl * 5.6, 5.8 + lvl * 5.6]);
const WIN = { a: -PI / 2, w: 0.8, y0: 16.5, y1: 21.2, apex: 22.6 };   // the face toward the hall (+z), between two corners
function radius(a, y) {
  let r = deca(a) + 1.1 * sst(5.0, 0.0, y) * (0.85 + 0.15 * noise3(Math.cos(a) * 2, Math.sin(a) * 2, 0.5));
  const f = ((a % (PI / 5)) + PI / 5) % (PI / 5) - PI / 10; r += 0.12 * sst(0.07, 0.02, Math.abs(Math.abs(f) - PI / 10) * R);   // quoins
  const dw = angDiff(a, WIN.a) * R;
  if (Math.abs(dw) < WIN.w && y > WIN.y0 && y < WIN.apex) { const head = y < WIN.y1 ? 1 : 1 - (y - WIN.y1) / (WIN.apex - WIN.y1); if (Math.abs(dw) < WIN.w * Math.sqrt(Math.max(0, head))) r -= 0.8 * sst(WIN.w, WIN.w - 0.06, Math.abs(dw)) * sst(WIN.y0, WIN.y0 + 0.06, y); }
  for (const [sa, y0, y1] of SLITS) { const ds = Math.abs(angDiff(a, sa) * R); if (ds < 0.15 && y > y0 && y < y1) r -= 0.4 * sst(0.15, 0.11, ds) * sst(y0, y0 + 0.05, y) * sst(y1, y1 - 0.05, y); }
  return r;
}
const topIn = (a, q) => { const h = rag(a); return q < 0.22 ? h - 0.5 * q / 0.22 + 0.3 * noise3(Math.cos(a) * 6, q * 9, 2) : q < 0.32 ? h - 0.5 - (h - 21) * sst(0.22, 0.32, q) : 21 + 1.2 * (1 - q) * noise3(Math.cos(a) * 3, Math.sin(a) * 3, q * 4); };
const body = columnPart({ name: 'keep tower', at: [0, 0, 0], bottom: 3.2, radius, top: rag, topIn, seed: 13, topShare: 0.26 });
body.mason = { kind: 'tower', R, broken: true, face: 1, ivy: 12, ivySide: (p, n) => (n[2] < 0.2 ? 1 : 0.3), weather: (p, n) => (n[0] < -0.2 ? 1 : 0.4), rim: 2.6, dressed: true, topAt: p => rag(Math.atan2(-p[2], p[0])), inside: (p, n) => Math.hypot(p[0], p[2]) < R - 1.0 && p[1] > 20 };
const PARTS = [body];
[[[8.8, 0, -3.2], 1.2, 0.52, 0.34, [0.15, 0.2], 0.4], [[-8.2, 0, -5.4], 1.0, 0.46, 0.3, [-0.2, 0.1], 1.3], [[2.6, 0, -9.6], 1.1, 0.44, 0.32, [0.25, -0.1], -0.7], [[-6.6, 0, -8.4], 0.9, 0.44, 0.3, [0.1, 0.25], 2.0], [[9.6, 0, 1.4], 0.8, 0.4, 0.28, [-0.15, 0.1], 0.2]]
  .forEach(([at, len, h, t, lean, yaw], i) => PARTS.push(fallen(sectionPart, 'fallen block ' + (i + 1), at, len, h, t, lean, yaw, 81 + i)));
PARTS.push(heap('rubble', [6.8, 0, -6.6], 1.8, [3.6, 2.4], 91, 0.7), heap('rubble 2', [-7.6, 0, -2.0], 1.1, [2.4, 1.8], 92, -0.4));
PARTS.forEach((p, i) => { p.index = i; });
export default {
  title: 'The keep tower',
  atlas: 2048,
  maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
  budget: { near: 6400, far: 1000 },
  maxEdge: { near: 1.8, far: 7 },
  uvTol: { near: 0.06, far: 0.28 },
  spacing: 0.032,
  ...COMMON,
  voxel: 0.12,
  weight: p => (p.mason.kind === 'heap' ? 0.4 : p.mason.kind === 'block' ? 0.6 : 1),
  parts: PARTS,
  displace, paint,
};
