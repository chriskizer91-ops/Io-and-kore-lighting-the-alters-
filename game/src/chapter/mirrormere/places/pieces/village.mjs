// The drowned village under Mirrormere's east shore (docs/lore/3-places.md 2; walked with Reedbreath): the fishing
// village that moved away when the lake froze early every year, its houses' fieldstone walls still standing on the lake
// bed, roofless, the doorways dark, silt drifted on every ledge and weed on the wall tops, fish where the hearths were.
// Two kinds of house, each its own group (the game sets them round the village, turned this way and that): a long
// house with its chimney stack and hearth, a doorway in its front and its roof beams fallen in; a small house with a
// gable end still standing. And the chest the Mist-Silk Robe was folded in, at the village's middle (its own group).
// Lake bed at y = 0 (the walls go 0.7 m into it); each house round its own middle.
import path from 'path';
import { fileURLToPath } from 'url';
import { plank, boxPart, blobPart, wallPart, line2, woodRelief, woodColour, rubbleAt, stoneColour, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, L, RUST, IRON } from './common.mjs';
import { blurTex } from '../../bake/lib_stone.mjs';
const { sin, cos, abs, max, min, pow, PI, hypot, atan2, floor, sqrt } = Math;

const TEXD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.cache', 'tex');
const PH = {}; const ph = n => PH[n] || (PH[n] = L.loadTex(TEXD, n));
const blur = n => PH[n + ':b'] || (PH[n + ':b'] = blurTex(ph(n), 10));
const T = 0.225, YB = -0.7;
export const HOUSE_A = [-5.5, 0, 0], HOUSE_B = [5.0, 0, 0], CHEST = [0, 0, 4.5];
const parts = [];
const add = (p, group, role, extra = {}) => { parts.push(Object.assign(p, { group, role }, extra)); return p; };
const buried = p => (p[1] < -0.1 ? 0.2 : 1);
const ragged = (seed, amp, slope = 0) => t => { const n = noise3(t * 4.5 + seed, seed, 1.3) * 0.5 + 0.5; return max(0, floor((amp * n + slope * t) / 0.2) * 0.2 + 0.05 * noise3(t * 19, seed, 2)); };
const gable = (seed, h, amp) => t => h * abs(2 * t - 1) + ragged(seed, amp)(t);
const at = (o, x, z) => [o[0] + x, o[2] + z];
const wall = (g, o, name, a, b, yt, seed, top, extra = {}) => add(wallPart({ name, len: hypot(b[0] - a[0], b[1] - a[1]), path: line2(at(o, ...a), at(o, ...b)), t: T, batter: 0.03, yb: YB, yt, seed, top, weight: buried, weightU: buried, ...extra }), g, 'wall', { minTris: { near: 160, far: 20 } });

// ---- the long house (5 by 4 m)
{ const o = HOUSE_A, g = 'houseA';
  wall(g, o, 'A back', [-2.5, -2], [2.5, -2], 2.25, 1, ragged(1, 0.5, 0.6));
  wall(g, o, 'A front left', [-2.5, 2], [-0.5, 2], 1.75, 2, ragged(2, 0.35));
  wall(g, o, 'A front right', [0.5, 2], [2.5, 2], 1.35, 3, ragged(3, 0.4, 0.4));
  wall(g, o, 'A gable end', [-2.5, -2], [-2.5, 2], 2.9, 4, gable(4, 0.9, 0.3));
  wall(g, o, 'A fallen end', [2.5, -2], [2.5, 2], 0.95, 5, ragged(5, 0.4));
  add(boxPart({ name: 'A chimney', half: [0.42, 1.55, 0.4], round: 7, at: [o[0] - 1.95, 0.85, o[2] - 1.5], rot: [0.02, 0.05, -0.02], seed: 6 }), g, 'chimney', { minTris: { near: 140, far: 16 } });
  add(boxPart({ name: 'A hearth', half: [0.5, 0.07, 0.36], round: 6, at: [o[0] - 1.85, 0.03, o[2] - 0.75], seed: 7 }), g, 'block', { minTris: { near: 60, far: 8 } });
  add(plank({ name: 'A roof beam', along: 'z', len: 4.6, w: 0.2, t: 0.22, at: [o[0] + 1.0, 0.8, o[2] - 0.2], tilt: [0.33, 0.38, 0.04], round: 6, seed: 8 }), g, 'beam', { minTris: { near: 120, far: 12 }, seed: 8 });
  add(plank({ name: 'A broken beam', along: 'x', len: 2.4, w: 0.18, t: 0.2, at: [o[0] - 0.3, 0.1, o[2] + 0.6], tilt: [0, 0.5, 0.04], round: 6, seed: 9 }), g, 'beam', { minTris: { near: 80, far: 10 }, seed: 9 });
  [[1.9, 2.8, 0.26], [3.1, 0.7, 0.3], [2.9, -1.2, 0.22], [-0.9, 2.6, 0.2]].forEach(([x, z, r], i) => add(blobPart({ name: 'A stone ' + i, at: [o[0] + x, r * 0.35, o[2] + z], rot: [0.3 * sin(i), i * 1.7, 0.2 * cos(i)], seed: 10 + i,
    radius: d => r / pow(pow(abs(d[0]), 4) + pow(abs(d[1]) / 0.6, 4) + pow(abs(d[2]) / 0.8, 4), 0.25) * (1 + 0.1 * noise3(d[0] * 2 + i, d[1] * 2, d[2] * 2)) }), g, 'block', { minTris: { near: 60, far: 8 } }));
}
// ---- the small house (4 by 3.5 m), its gable end standing
{ const o = HOUSE_B, g = 'houseB';
  wall(g, o, 'B gable', [-2, -1.75], [2, -1.75], 3.1, 21, gable(21, 1.35, 0.25));
  wall(g, o, 'B left', [-2, -1.75], [-2, 1.75], 1.65, 22, ragged(22, 0.35));
  wall(g, o, 'B right', [2, -1.75], [2, 1.75], 1.15, 23, ragged(23, 0.5, 0.3));
  wall(g, o, 'B front', [-2, 1.75], [0.85, 1.75], 0.95, 24, ragged(24, 0.3));
  add(boxPart({ name: 'B lintel', half: [0.7, 0.13, 0.16], round: 6, at: [o[0] + 1.6, 0.12, o[2] + 2.5], rot: [0.05, 0.4, 0.12], seed: 25 }), g, 'block', { minTris: { near: 60, far: 8 } });
  [[-1.0, 2.6, 0.24], [2.7, -0.4, 0.26], [0.4, -0.6, 0.18]].forEach(([x, z, r], i) => add(blobPart({ name: 'B stone ' + i, at: [o[0] + x, r * 0.35, o[2] + z], rot: [0.3 * cos(i), i * 2.1, 0.2 * sin(i)], seed: 26 + i,
    radius: d => r / pow(pow(abs(d[0]), 4) + pow(abs(d[1]) / 0.6, 4) + pow(abs(d[2]) / 0.8, 4), 0.25) * (1 + 0.1 * noise3(d[0] * 2 + i, d[1] * 2, d[2] * 2)) }), g, 'block', { minTris: { near: 60, far: 8 } }));
}
// ---- the chest: oak gone black in the water, its lid shut tight, two iron bands
{ const o = CHEST, g = 'chest';
  add(boxPart({ name: 'chest', half: [0.46, 0.24, 0.29], round: 9, at: [o[0], 0.24, o[2]], rot: [0, 0.3, 0.03], seed: 30 }), g, 'chest', { minTris: { near: 120, far: 12 } });
  add(boxPart({ name: 'chest lid', half: [0.48, 0.07, 0.31], round: 7, at: [o[0], 0.53, o[2]], rot: [0, 0.3, 0.03], seed: 31, warp: q => { q[1] += 0.035 * (1 - (q[2] / 0.31) ** 2); } }), g, 'chest', { minTris: { near: 120, far: 12 } });
  for (const k of [-1, 1]) add(boxPart({ name: 'chest band ' + k, half: [0.03, 0.31, 0.305], round: 10, at: [o[0] + cos(0.3) * k * 0.3, 0.31, o[2] - sin(0.3) * k * 0.3], rot: [0, 0.3, 0.03], seed: 32 + k }), g, 'iron', { minTris: { near: 60, far: 0 }, far: false });
}

// ---------------------------------------------------------------- relief
function faceUV(part, p, n) { const [s, y, d] = part.wall.along(p); if (n[1] > 0.7) return [s, d * 1.4 + 3.3]; const end = s < 0.03 || s > part.wall.len - 0.03; if (end && abs(d) < T - 0.02) return [d + 7.3, y]; return [s + (d > 0 ? 0 : 9.1), y]; }
const RB = {}, C1 = {};
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return part.role === 'wall' ? 0.02 * noise3(p[0] * 0.8, p[1] * 0.7, p[2] * 0.8 + part.o.seed) : 0;
  switch (part.role) {
    case 'wall': { const [a, b] = faceUV(part, p, n); rubbleAt(ph('shared_stone_wall_rough'), blur('shared_stone_wall_rough'), a, b, 1.5, RB);
      return RB.h * 1.15 + 0.0015 * noise3(p[0] * 25, p[1] * 25, p[2] * 25) + 0.004 * sst(0.75, 0.95, n[1]) * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 2); }  // silt lumped on the tops
    case 'chimney': case 'block': { worley3(p[0] * 4.5, p[1] * 4.5, p[2] * 4.5, C1, part.o.seed); return -0.009 * sst(0.2, 0.03, C1.f2 - C1.f1) + 0.004 * fbm3(p[0] * 10, p[1] * 10, p[2] * 10, 3); }
    case 'beam': case 'chest': { const q = part.at(u, v).p; return woodRelief(q[1], q[0] + q[2] * 0.6, part.o.seed, { scale: 1.6 }) - 0.004 * pow(abs(noise3(q[1] * 1.2, q[0] * 3, part.o.seed)), 2); }
    case 'iron': return 0.0012 * fbm3(p[0] * 40, p[1] * 40, p[2] * 40, 2);
  }
  return 0;
}
// ---------------------------------------------------------------- colour: under the water, silt on what faces up, weed on the tops
const SILT = lin('#5e5a4c'), WEED = lin('#26361e'), WEEDL = lin('#3e5228');
const _c = [0, 0, 0];
function underwater(col, s, n, p) {
  const up = sst(0.35, 0.85, n[1]), silt = clamp(up * (0.55 + 0.45 * noise3(p[0] * 2.5, p[1] * 2.5, p[2] * 2.5)) + s.crev * 0.4);
  col = mix3(col, SILT.map(x => x * (0.45 + 0.15 * noise3(p[0] * 12, p[1] * 12, p[2] * 12))), silt * 0.75);
  const weed = sst(0.5, 0.75, noise3(p[0] * 1.8 + 5, p[1] * 1.8, p[2] * 1.8) * 0.5 + 0.5) * (0.4 + 0.6 * up) * sst(0.2, 1.2, p[1]);
  col = mix3(col, mix3(WEED, WEEDL, noise3(p[0] * 8, p[1] * 8, p[2] * 8) * 0.5 + 0.5).map(x => x * 0.55), weed * 0.8);
  return col.map(x => x * 0.82);
}
function paint(s, Tx) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'wall': { const [a, b] = faceUV(part, p, n); rubbleAt(Tx.rough, blur('shared_stone_wall_rough'), a, b, 1.5, RB);
      return { col: underwater(stoneColour(RB.stone, s, n, p, { joint: RB.joint, toward: 0.6, tint: lin('#6f7470'), lichen: 0, moss: 0.3 }), s, n, p) }; }
    case 'chimney': case 'block': { L.triplanar(Tx.rough, p, n, 1.2, 4, _c); const soot = part.role === 'chimney' ? sst(0.2, 0.6, noise3(p[0] * 2, p[1] * 2, p[2] * 2) * 0.5 + 0.5) * 0.5 : 0;
      return { col: underwater(stoneColour(_c, s, n, p, { toward: 0.6, tint: lin('#6a6e6a'), lichen: 0, moss: 0.3 }).map(x => x * (1 - soot)), s, n, p) }; }
    case 'beam': case 'chest': { const q = part.at(s.u, s.v).p; return { col: underwater(woodColour(Tx.wood, q[1], q[0] + q[2], s, { tone: 0.38, warm: 0.5, contrast: 0.6 }), s, n, p) }; }
    case 'iron': { const r = sst(0.2, 0.7, noise3(p[0] * 30, p[1] * 30, p[2] * 30) * 0.5 + 0.5); return { col: underwater(mix3(IRON.map(x => x * 0.7), RUST.map(x => x * 0.5), r * 0.8), s, n, p), metal: 0.3 * (1 - r) }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'The drowned village',
  scale: 0.8, atlas: 1024,
  maps: { col: 1024, nx: 512, ny: 512, ao: 512, metal: 128, glow: 128 },   // (seen only under the water, through its haze)
  budget: { near: 6200, far: 900 },
  uvTol: { near: 0.03, far: 0.12 }, maxEdge: { near: 1.2, far: 4 },
  source: 3.2e6, voxel: 0.035, aoReach: 2.0, ground: -0.01,
  detail: { photo: 'shared_stone_wall_rough', tile: 1.0, size: 256 },
  photos: { rough: 'shared_stone_wall_rough', wood: 'eldergrove_dead_bark' },
  groups: { houseA: { pivot: HOUSE_A }, houseB: { pivot: HOUSE_B }, chest: { pivot: CHEST } },
  parts, displace, paint,
};
