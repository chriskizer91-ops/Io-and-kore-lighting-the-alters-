// The windmill (Harvest Downs' kit, region 6): the vale's tower mill on its rise, its sails stopped for two hundred and
// fifty years. A round tower of coursed rough stone, 6 m across at the foot narrowing to 4.4 m at the top, 11 m high,
// its door on the sail side (-z) and three small windows climbing round it; the cap long gone but for three of its
// curved ribs; the windshaft still sticking out high on the sail side, carrying the stock (the long beam across) and
// two of the four sails, their lattice of bars half fallen out, one sail snapped short. Pieces of a fallen sail and
// stone lie at the foot. Ground y = 0, the sails face -z. (The great Gnaw of this place wears these sails.)
import { noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, hex, texAt } from '../../../edges/bake/lib.mjs';
import { coursed, grainOf, grainAt } from '../../../edges/bake/lib_stone.mjs';
import { tubePart, columnPart, alongPhoto, barkRelief, norm, cross } from '../../../edges/bake/lib_wood.mjs';
import { radialPart } from '../../../edges/bake/lib.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt, atan2 } = Math;

const C = coursed({ seed: 31, h0: 0.28, hv: 0.14, l0: 0.45, lv: 0.6, from: -2, to: 13, span: 20 });
const R = rng(5353), PARTS = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const HT = 11;
// the openings round the tower: [angle round (0 = +x; the sail side -z is -PI/2), height of the middle, width, height]
const OPEN = [[-PI / 2, 1.05, 1.0, 2.0], [-PI / 2 + 2.1, 4.2, 0.55, 0.8], [-PI / 2 - 2.0, 6.9, 0.55, 0.8], [-PI / 2 + 0.3, 9.3, 0.55, 0.75]];
export const MILL_OPEN = OPEN;
const rad = y => 3.0 - 0.07 * max(0, y);
// how far into an opening (0 outside, 1 well inside it) at angle a, height y
function inOpen(a, y) { let k = 0; for (const [a0, y0, w, h] of OPEN) { let da = a - a0; da = atan2(sin(da), cos(da)); const dx = abs(da) * rad(y0), dy = abs(y - y0); k = max(k, sst(w / 2 + 0.03, w / 2 - 0.06, dx) * sst(h / 2 + 0.03, h / 2 - 0.06, dy)); } return k; }
const tower = columnPart({ name: 'tower', at: [0, 0, 0], bottom: 1.0, seed: 1,
  radius: (a, y) => rad(y) * (1 + 0.006 * noise3(cos(a) * 3, y * 0.4, sin(a) * 3)),
  top: a => HT + 0.35 * noise3(cos(a) * 2.5, sin(a) * 2.5, 3) - 0.6 * max(0, cos(a - 0.8)) ** 3,
  topIn: (a, q) => HT - 0.25 - 0.6 * q });
PARTS.push(role(tower, 'tower', { minTris: { near: 1400, far: 300 } }));
// the windshaft, the stock across its end, and the sails' lattice
const SQ = a => 1 / max(abs(cos(a)), abs(sin(a))) ** 0.85;
const beam = (name, pts, r, seed, far = true, rl = 'wood') => role(tubePart({ name, points: pts, radius: typeof r === 'function' ? r : () => r, section: a => SQ(a), ends: [0.3, 0.3], seed, far }), rl, { minTris: { near: 12, far: 6 } });
const hub = [0, 10.6, -3.2];
PARTS.push(beam('windshaft', [[0, 10.1, -0.6], [0, 10.35, -1.9], hub], 0.22, 11));
const tilt = 0.5, sa = [cos(tilt), sin(tilt), 0], sb = [-sin(tilt), cos(tilt), 0];   // the stock's line and across it, in the sails' plane (z = hub)
const s0 = add3(hub, sa, -5.4), s1 = add3(hub, sa, 6.2);
PARTS.push(beam('stock', [s0, hub, s1], t => 0.16 - 0.06 * abs(t - 0.47), 12));
// a sail along one half of the stock: bars across it every 0.5 m, from the stock out to the hemlath on its side
function sail(dir, len, broken, seed) {
  const n = Math.floor(len / 0.5);
  for (let k = 2; k <= n; k++) { if (broken && hashi(k, seed) < 0.35) continue; if (hashi(k, seed + 1) < 0.15) continue;
    const c = add3(hub, sa, dir * k * 0.5), e = add3(add3(c, sb, 1.7 * dir), [0, 0, -0.05]);
    PARTS.push(beam(`sail bar ${seed}.${k}`, [c, add3(c, sb, 0.85 * dir), e], 0.05, 100 + seed * 40 + k, k % 2 === 0, 'lath')); }
  const h0 = add3(add3(hub, sa, dir * 1.0), sb, 1.7 * dir), h1 = add3(add3(hub, sa, dir * len), sb, 1.7 * dir);
  if (!broken) PARTS.push(beam(`hemlath ${seed}`, [h0, add3(add3(hub, sa, dir * len * 0.5), sb, 1.7 * dir), h1], 0.07, 90 + seed, true, 'lath'));
}
sail(1, 6.0, false, 1); sail(-1, 3.4, true, 2);
// what is left of the cap: three curved ribs over the top
for (let k = 0; k < 3; k++) { const a = -0.4 + k * 0.8; const p0 = [cos(a) * 2.2, HT - 0.1, sin(a) * 2.2], p2 = [-cos(a) * 2.2, HT - 0.1, -sin(a) * 2.2];
  PARTS.push(beam(`cap rib ${k + 1}`, [p0, [p0[0] * 0.4, HT + 1.4 - 0.2 * k, p0[2] * 0.4 + 0.2], [0, HT + 1.7 - 0.25 * k, 0.1]], 0.06, 30 + k, k < 2)); }
// a fallen sail's pieces and stone at the foot
PARTS.push(beam('fallen whip', [[1.5, 0.12, -4.3], [3.5, 0.15, -5.0], [5.6, 0.2, -5.3]], 0.12, 41, true));
for (let k = 0; k < 5; k++) { const x = 2.4 + k * 0.6, z = -4.0 - k * 0.15; PARTS.push(beam(`fallen bar ${k + 1}`, [[x, 0.06, z - 0.8], [x + 0.1, 0.07, z - 0.1], [x + 0.3, 0.06, z + 0.6]], 0.026, 50 + k, false, 'lath')); }
const heap = role(radialPart({ name: 'stone heap', at: [-3.1, 0, 1.6], height: 0.6, sink: 0.3, half: [1.4, 1.0], round: 2.0, taper: [0.3, 0.3], warp: 0.2, yaw: 0.6, seed: 61 }), 'heap', { minTris: { near: 60, far: 16 } });
PARTS.push(heap);
PARTS.forEach((p, i) => { p.index = i; });

// ------------------------------------------------------------------ the sculpting
const W1 = {}, W2 = {}, B0 = {};
function blockAt(a, y, out) { return C.at(a * 2.8, y, 3, out); }   // courses round the tower (2.8 m of wall a radian)
function displace(p, n, level, part, u, v) {
  if (part.role === 'tower') {
    const A = part.at(u, v);
    if (!A.side) { worley3(p[0] / 0.2, p[1] / 0.18, p[2] / 0.2, W1, 7); return level === 'mid' ? 0 : 0.04 * (W1.id - 0.5) - 0.04 * (1 - sst(0, 0.08, W1.f2 - W1.f1)); }
    const op = inOpen(A.a, A.y); let d = -0.34 * op;                                          // the openings: deep recesses
    d += 0.015 * fbm3(p[0] * 0.3, p[1] * 0.3, p[2] * 0.3, 2);
    if (level === 'mid') return d;
    const B = blockAt(A.a, A.y, B0), jw = 0.012 + 0.008 * sst(0.3, 0.7, noise3(p[0] * 0.6, p[1] * 0.8, p[2] * 0.6));
    const r = clamp((B.e - jw) / 0.06), bd = (B.id - 0.5) * 0.02 - 0.025 * (1 - r) * (1 - r) + 0.008 * hashi(B.i, B.k, 5) * (1 - (2 * B.fx - 1) ** 6) * (1 - (2 * B.fy - 1) ** 6);
    const md = -0.03 - 0.02 * sst(-0.2, 0.6, noise3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8 + 5));
    return d + (1 - op) * (B.e > jw ? bd : max(md, bd - 0.04)) + 0.004 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3);
  }
  if (part.role === 'heap') { worley3(p[0] / 0.2, p[1] / 0.18, p[2] / 0.2, W1, 55); return 0.08 * fbm3(p[0], p[1], p[2], 2) + (level === 'mid' ? 0 : 0.05 * (0.55 - W1.f1) - 0.04 * (1 - sst(0, 0.08, W1.f2 - W1.f1))); }
  if (level === 'mid') return 0;
  const A = part.at(u, v), x = A.a * A.r * 2;
  return 0.006 * barkRelief(x, A.s, 0.04, part.seed) - 0.006 * pow(1 - abs(noise3(A.a * 2, A.s * 2, part.seed) * 2), 14) + 0.0015 * noise3(A.s * 40, A.a * 4, part.seed);
}

// ------------------------------------------------------------------ the painting
const STONE = [0.12, 0.115, 0.1], STONE_W = [0.17, 0.16, 0.14], MORTAR = [0.2, 0.19, 0.17], DARK = [0.01, 0.01, 0.012], TAR = [0.035, 0.03, 0.028], WOOD = [0.09, 0.08, 0.07], LICHEN = [0.24, 0.24, 0.19], MOSS = hex('#3d5f3a');
let GR = null; const _c = [0, 0, 0], _m = [0, 0, 0];
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  if (!GR) GR = grainOf(T.cliff, 10);
  const { p, n, part } = s; let c, mossM = 0;
  if (part.role === 'tower' || part.role === 'heap') {
    const g = 0.6 + 0.4 * min(1.8, grainAt(GR, p, n, 1.4));
    triplanar(T.stone, p, n, 1.6, 4, _c); const l = clamp(lumOf(_c) / lumOf(T.stone.mean), 0.4, 1.8);
    if (part.role === 'heap') { c = STONE.map(x => x * l * g * (1 - 0.6 * s.cav)); mossM = sst(0.3, 0.8, n[1]) * 0.6; }
    else {
      const A = part.at(s.u, s.v);
      if (!A.side) { c = STONE.map(x => x * l * g * 0.8); mossM = 0.8 * sst(0.3, 0.6, fbm3(p[0], p[1], p[2], 2) + 0.5); }
      else {
        const B = blockAt(A.a, A.y, B0), tone = 0.8 + 0.35 * hashi(B.i, B.k, 9), op = inOpen(A.a, A.y);
        c = mix3(MORTAR.map(x => x * g), mix3(STONE, STONE_W, hashi(B.i, B.k, 8)).map(x => x * tone * l * g), sst(0.01, 0.02, B.e));
        c = mix3(c, DARK, op * 0.9);                                                          // the openings: dark inside
        const side = 1 - sst(0.5, 0.85, abs(n[1]));
        const streak = side * sst(0.0, 0.45, noise3(atan2(p[2], p[0]) * 9, p[1] * 0.08, 3)) * (0.3 + 0.7 * sst(3, 10, p[1]));
        c = mix3(c, c.map(x => x * 0.5), streak * 0.65);
        c = mix3(c, LICHEN, 0.35 * sst(0.45, 0.62, noise3(p[0] * 2.6 + 40, p[1] * 2.6, p[2] * 2.6)) * (1 - op));
        mossM = (1 - sst(0.0, 1.2, p[1])) * sst(0.3, 0.6, fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 3) + 0.5) * 0.8;
      }
    }
    c = c.map(x => x * (1 - 0.5 * s.cav) * (1 - 0.35 * s.crev));
  } else {
    const A = part.at(s.u, s.v); alongPhoto(T.wood, s.u, A.s, part.uLen, 0.4, _c); const l = clamp(lumOf(_c) / lumOf(T.wood.mean), 0.4, 1.8);
    c = mix3(TAR, WOOD, 0.4 + 0.5 * sst(-0.2, 0.5, noise3(A.s * 0.6, part.seed, A.a))).map(x => x * (0.7 + 0.35 * l) * (1 - 0.5 * s.cav));
    mossM = part.role === 'wood' && p[1] < 1 ? sst(0.4, 0.9, n[1]) * 0.7 : 0;
  }
  triplanar(T.moss, p, [0, 1, 0], 2.2, 4, _m); const ml = lumOf(_m) / (lumOf(T.moss.mean) || 1);
  return { col: c, moss: clamp(mossM), over: [MOSS[0] * ml, MOSS[1] * ml, MOSS[2] * ml] };
}

export default {
  title: 'Windmill',
  atlas: 2048,
  maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 512 },
  budget: { near: 3600, far: 600 },
  minTris: { near: 12, far: 6 },
  maxEdge: { near: 1.8, far: 7 },
  uvTol: { near: 0.08, far: 0.3 },
  spacing: 0.018,
  rockLuminance: 0.1,
  aoReach: 3,
  detail: { photo: 'shared_stone_wall_rough', tile: 1.0, size: 256 },
  photos: { stone: 'shared_stone_wall_rough', cliff: 'shared_rock_cliff', wood: 'eldergrove_dead_bark', moss: 'thorn_moss_ground' },
  weight: p => p.role === 'tower' ? 1 : p.role === 'heap' ? 0.4 : 0.7,
  parts: PARTS,
  displace, paint,
};
