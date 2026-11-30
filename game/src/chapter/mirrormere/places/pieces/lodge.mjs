// The moon-watchers' lodge (Mirrormere, docs/lore/3-places.md 2: "the moon-watchers' lodge (ruin, straylight in its
// round window)"): a round-ended hall of rubble stone on a stone terrace above the lake, roofless for fifty years.
// Its lake wall keeps the round window the watchers kept the moon in: a ring of dressed stones round the opening, its
// reveal splayed wide on the inside, a little straylight still pooled in it. The east end has fallen (the way in);
// one roof beam still spans the hall, the other has come down at a slant; the watchers' bench stands under the window
// and their brass telescope lies on the flags with its tripod scattered. Rubble at the fallen end.
// Lodge frame: x along the hall (the round end at -x), +z toward the lake, the floor's top at y = 0. The footprint is
// the first pass's (9.6 by 7.2 m); the terrace under it reaches 5.4 m along and 4.3 m across, and 2.6 m down into the
// bank (the game levels the ground to it).
import path from 'path';
import { fileURLToPath } from 'url';
import { plank, tube, lathePart, blobPart, boxPart, wallPart, windowPart, line2, arc2, woodRelief, knot, woodColour, rubbleAt, stoneColour, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU, L } from './common.mjs';
import { blurTex } from '../../bake/lib_stone.mjs';
import { alignY } from '../bake/lib_props.mjs';
const { sin, cos, abs, max, min, pow, PI, hypot, atan2, floor, sqrt } = Math;

const TEXD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.cache', 'tex');
const PH = {}; const ph = n => PH[n] || (PH[n] = L.loadTex(TEXD, n));
const blur = n => PH[n + ':b'] || (PH[n + ':b'] = blurTex(ph(n), 10));

export const WIN = { cx: 1.4, cy: 2.6, rin: 0.6, ring: 0.36, z: 3.3 };   // the round window: its middle in the lake wall, opening radius, the dressed ring's width
const T = 0.3, YB = -0.45, GROUND = -0.3, BAT = 0;                                  // wall half thickness, foot, where the floor's buried part begins
const parts = [];
const add = (p, role, extra = {}) => { parts.push(Object.assign(p, { role }, extra)); return p; };
const buried = p => (p[1] < GROUND ? 0.22 : 1);
// a broken top: courses lost unevenly (stepped where the stones came away), metres taken off
const ragged = (seed, amp, slope = 0, at = 0.5) => (t) => { const n = noise3(t * 5.5 + seed, seed, 1.3) * 0.5 + 0.5, step = floor((amp * n + slope * sst(at, 1, t)) / 0.17) * 0.17; return max(0, step + 0.06 * noise3(t * 23, seed, 2)); };
const stepped = (seed, k) => y => max(0, (floor(max(0, y) / 0.34) * 0.11 + 0.08 * (hashi(floor(y / 0.34), seed) - 0.5)) * k);

// ---- the terrace: flags on top, big blocks round its sides, going down into the bank
add(wallPart({ name: 'terrace', len: 10.8, path: line2([-5.4, 0], [5.4, 0]), t: 4.3, yb: -2.6, yt: 0.0, rt: 0.06, rb: 0.2, batter: 0.004, warp: 0.02, seed: 1,
  top: t => 0.03 * noise3(t * 3, 1, 1), weight: buried, weightU: buried, texScale: 0.8 }), 'terrace', { minTris: { near: 900, far: 120 } });
// ---- the walls
add(wallPart({ name: 'back wall', len: 6.0, path: line2([-1.25, -3.3], [4.8, -3.3]), t: T, batter: BAT, yb: YB, yt: 4.25, seed: 2, top: ragged(2, 0.5, 1.5, 0.45), weight: buried, weightU: buried,
  ends: [null, stepped(2, 1)] }), 'wall', { minTris: { near: 700, far: 90 } });
add(wallPart({ name: 'east stub', len: 2.75, path: line2([4.5, -3.6], [4.5, -0.85]), t: T, batter: BAT, yb: YB, yt: 2.75, seed: 3, top: ragged(3, 0.35, 1.1, 0.3), weight: buried, weightU: buried,
  ends: [null, stepped(3, 1.6)] }), 'wall', { minTris: { near: 300, far: 40 } });
add(wallPart({ name: 'lake wall, west', len: 1.65, path: line2([-1.25, 3.3], [0.4, 3.3]), t: T, batter: BAT, yb: YB, yt: 3.75, seed: 4, top: ragged(4, 0.35), weight: buried, weightU: buried }), 'wall', { minTris: { near: 240, far: 30 } });
add(windowPart({ name: 'round window', cx: WIN.cx, cy: WIN.cy, rin: WIN.rin, x0: 0.35, x1: 2.45, y0: 1.45, y1: 3.72, t: T, splay: 0.14, place: (x, y, z) => [x, y, WIN.z + z], seed: 5 }), 'window', { minTris: { near: 900, far: 120 } });
add(wallPart({ name: 'under the window', len: 2.1, path: line2([0.35, 3.3], [2.45, 3.3]), t: T, batter: BAT, yb: YB, yt: 1.52, seed: 6, weight: buried, weightU: buried }), 'wall', { minTris: { near: 200, far: 24 } });
add(wallPart({ name: 'lake wall, east', len: 2.0, path: line2([2.4, 3.3], [4.4, 3.3]), t: T, batter: BAT, yb: YB, yt: 3.05, seed: 7, top: ragged(7, 0.4, 1.2, 0.35), weight: buried, weightU: buried,
  ends: [null, stepped(7, 1.8)] }), 'wall', { minTris: { near: 300, far: 40 } });
add(wallPart({ name: 'round end', len: PI * 3.3, path: arc2([-1.25, 0], 3.3, -PI / 2, -3 * PI / 2), t: T, batter: BAT, yb: YB, yt: 3.95, seed: 8, top: ragged(8, 0.75), weight: buried, weightU: buried }), 'wall', { arc: true, minTris: { near: 1100, far: 140 } });

// ---- the roof beams: one still across the hall, one come down at a slant
add(plank({ name: 'beam', along: 'z', len: 7.7, w: 0.26, t: 0.3, at: [-0.55, 3.82, 0.0], tilt: [0.035, 0, 0.02], round: 6, seed: 9 }), 'beam', { minTris: { near: 260, far: 24 }, seed: 9 });
add(plank({ name: 'fallen beam', along: 'z', len: 6.4, w: 0.24, t: 0.28, at: [3.05, 1.76, -0.55], tilt: [0.505, 0.05, 0.03], round: 6, seed: 10,
  warp: q => { if (q[1] < -2.9) q[1] += 0.12 * sst(-2.9, -3.2, q[1]) * (0.5 + 0.5 * sin(q[0] * 30)); } }), 'beam', { minTris: { near: 260, far: 24 }, seed: 10 });
// ---- the watchers' bench under the window: a plank on two stone blocks
add(plank({ name: 'bench', along: 'x', len: 2.5, w: 0.4, t: 0.08, at: [WIN.cx, 0.5, 2.45], round: 7, seed: 11 }), 'bench', { minTris: { near: 120, far: 12 }, seed: 11 });
for (const k of [-1, 1]) add(boxPart({ name: 'bench stone ' + k, half: [0.17, 0.23, 0.2], round: 5, at: [WIN.cx + k * 0.95, 0.23, 2.45], rot: [0, 0.08 * k, 0], seed: 12 + k }), 'block', { minTris: { near: 80, far: 12 } });
// ---- the brass telescope on the flags, and its tripod scattered
const TD = [0.82, 0.04, -0.57], TC = [2.75, 0.085, 1.05];
add(lathePart({ name: 'telescope', profile: s => { const P = [[0, -0.72], [0.05, -0.72], [0.056, -0.66], [0.05, -0.62], [0.05, 0.1], [0.06, 0.12], [0.06, 0.18], [0.068, 0.2], [0.068, 0.6], [0.08, 0.62], [0.08, 0.72], [0.06, 0.73], [0, 0.73]];
  const f = s * (P.length - 1), i = min(P.length - 2, floor(f)), k = f - i; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; }, rotM: alignY(TD, 0.3), at: TC, seed: 14 }), 'brass', { minTris: { near: 420, far: 30 } });
for (const [a, b, s] of [[[2.05, 0.03, 0.25], [3.4, 0.035, 0.95], 15], [[3.62, 0.02, 2.25], [3.92, 1.48, 2.94], 16], [[2.15, 0.03, 1.62], [3.25, 0.03, 1.42], 17]])
  add(tube({ name: 'tripod leg ' + (s - 14), points: [a, [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5) + 0.01, lerp(a[2], b[2], 0.5)], b], radius: t => 0.024 * (1 - 0.25 * t), ends: [0.4, 0.4], seed: s }), 'tripod', { minTris: { near: 70, far: 0 }, far: false, seed: s });
// ---- rubble at the fallen end, and a few stones inside
// (a lane kept clear through the fallen end, z 0.1 to 2.3: the way in)
const RUB = [[4.8, -0.6, 0.38], [5.25, -1.3, 0.3], [4.45, 2.85, 0.32], [5.05, 2.65, 0.27], [5.15, 3.25, 0.22], [3.85, -1.95, 0.24], [3.9, -2.6, 0.26], [-3.4, 1.6, 0.22]];
RUB.forEach(([x, z, r], i) => add(blobPart({ name: 'rubble ' + i, at: [x, r * 0.45 - 0.05, z], rot: [0.3 * hashi(i, 1), hashi(i, 2) * 6, 0.25 * hashi(i, 3)], seed: 20 + i,
  radius: d => { const e = 1 / pow(pow(abs(d[0]) / 1.0, 4) + pow(abs(d[1]) / 0.62, 4) + pow(abs(d[2]) / 0.85, 4), 0.25); return r * e * (1 + 0.12 * noise3(d[0] * 2 + i, d[1] * 2, d[2] * 2)); } }), 'rubble', { minTris: { near: 90, far: 12 } }));

// ---------------------------------------------------------------- where on the photo a point of a wall is
// straight walls by the lodge's own axes (so the lake wall's pieces carry one pattern across), the round end by its arc
function faceUV(part, p, n) {
  if (part.arc) { const [s, y, d] = part.wall.along(p); if (n[1] > 0.7) return [s, d * 1.4 + 3.3]; return [s + (d > 0 ? 0 : 9.1), y]; }
  if (abs(n[1]) > 0.7) return [p[0], p[2] + 4.4];
  if (abs(n[2]) >= abs(n[0])) return [p[0] + (n[2] > 0 ? 0 : 13.7), p[1]];
  return [p[2] + (n[0] > 0 ? 6.1 : 17.9), p[1]];
}
// the dressed ring round the window: how far round (angle) and out (0 at the opening, 1 at the ring's edge)
function ringAt(p) { const x = p[0] - WIN.cx, y = p[1] - WIN.cy, r = hypot(x, y); return { a: atan2(y, x), r, q: (r - WIN.rin) / WIN.ring, inReveal: abs(p[2] - WIN.z) < T - 0.01 && r < WIN.rin + 0.16 }; }
const VOUS = 13;
function vous(p) { // 0..1 joint between the ring's stones, and the stone's id
  const R = ringAt(p), a = (R.a / TAU + 1) * VOUS, i = floor(a), f = a - i, jr = sst(0.035, 0.0, min(f, 1 - f) * TAU * WIN.rin / VOUS);
  const out = sst(0.03, 0.0, abs(R.r - (WIN.rin + WIN.ring)));
  return { joint: max(jr * (R.q < 1.05 ? 1 : 0), out), id: hashi(i, 77), R };
}
// flags on the terrace: irregular slabs (cells), each a little proud or sunk, the joints full of moss
const FL = {};
function flag(p) { worley3(p[0] * 1.35, 0.37, p[2] * 1.35, FL, 5); const e = FL.f2 - FL.f1; return { joint: sst(0.075, 0.015, e), id: FL.id, e }; }

// ---------------------------------------------------------------- relief
const RB = {};
function displace(p, n, level, part, u, v) {
  if (level === 'mid') {
    if (part.role === 'wall' || part.role === 'window') return 0.02 * noise3(p[0] * 0.7, p[1] * 0.6, p[2] * 0.7);
    if (part.role === 'rubble') return 0.03 * noise3(p[0] * 3, p[1] * 3, p[2] * 3);
    return 0;
  }
  switch (part.role) {
    case 'terrace': {
      if (n[1] > 0.7) { const F = flag(p); return -0.012 * F.joint + (F.id - 0.5) * 0.008 + 0.0015 * noise3(p[0] * 9, 1, p[2] * 9) - 0.002 * pow(abs(noise3(p[0] * 3, 2, p[2] * 3)), 3); }
      const [a, b] = faceUV(part, p, n); rubbleAt(ph('shared_stone_wall_rough'), blur('shared_stone_wall_rough'), a, b, 2.6, RB); return RB.h * 1.4 + 0.0012 * noise3(p[0] * 30, p[1] * 30, p[2] * 30);
    }
    case 'wall': case 'window': {
      if (part.role === 'window') { const V = vous(p); if (V.R.q < 1.05 || V.R.r < WIN.rin + 0.2) return -0.009 * V.joint + (V.id - 0.5) * 0.004 + 0.0008 * noise3(p[0] * 40, p[1] * 40, p[2] * 40) - 0.004 * sst(0.7, 1.0, V.R.q) * 0; }
      const [a, b] = faceUV(part, p, n); rubbleAt(ph('shared_stone_wall_rough'), blur('shared_stone_wall_rough'), a, b, 1.7, RB);
      return RB.h + 0.0012 * noise3(p[0] * 30, p[1] * 30, p[2] * 30);
    }
    case 'beam': case 'bench': { const q = part.at(u, v).p; return woodRelief(q[1], q[0] + q[2] * 0.6, part.seed, { scale: 1.4 }) - 0.006 * knot(q[1], q[0], part.seed, 1.1, 0.2) - 0.004 * pow(abs(noise3(q[1] * 0.8, q[0] * 3, part.seed)), 2); }
    case 'tripod': { const A = part.at(u, v); return woodRelief(A.s, A.a * 0.03, part.seed, { scale: 0.6 }); }
    case 'block': case 'rubble': { const C = {}; worley3(p[0] * 5, p[1] * 5, p[2] * 5, C, 9); return -0.006 * sst(0.25, 0.05, C.f2 - C.f1) + 0.004 * fbm3(p[0] * 12, p[1] * 12, p[2] * 12, 3); }
    case 'brass': { const A = part.at(u, v); return -0.0006 * pow(abs(noise3(p[0] * 60, p[1] * 60, p[2] * 60)), 2) - 0.0015 * sst(0.003, 0, abs(((A.y + 0.72) * 9) % 1 - 0.5) * 0.11); }
  }
  return 0;
}

// ---------------------------------------------------------------- colour (linear, set outright)
const BRASS = lin('#7a5c2a'), BRASSL = lin('#b08a48'), VERD = lin('#4a7a6a'), DIRT = lin('#2e2620'), LEAF = lin('#4a3826');
const _c = [0, 0, 0];
function paint(s, Tx) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'terrace': {
      if (n[1] > 0.7) {
        const F = flag(p); triplanar0(Tx.flag, p, n, 1.3); const inside = p[0] > -4.5 && p[0] < 4.5 && abs(p[2]) < 3.0;
        let col = stoneColour(_c, s, n, p, { joint: F.joint, toward: 0.6, tint: lin('#80847e'), lichen: 0.25, moss: 0.7, mossLow: 0 });
        col = col.map(x => x * (0.86 + 0.28 * F.id));
        // moss in the joints (more outside the walls), dirt and old leaves drifted in against the walls inside
        const mo = F.joint * (inside ? 0.6 : 0.95) + (inside ? 0 : 0.35 * sst(0.2, 0.7, noise3(p[0] * 0.9, 3, p[2] * 0.9) * 0.5 + 0.5));
        col = mix3(col, mix3(lin('#2d4222'), lin('#4c6a32'), sst(-0.3, 0.6, noise3(p[0] * 5, 1, p[2] * 5))).map(x => x * 0.5), clamp(mo));
        const wallNear = inside ? sst(0.7, 0.15, min(3.0 - abs(p[2]), p[0] < -1.2 ? 3.0 - hypot(p[0] + 1.25, p[2]) : 9)) : 0;
        col = mix3(col, mix3(DIRT, LEAF, sst(-0.2, 0.5, noise3(p[0] * 7, 5, p[2] * 7))).map(x => x * 0.55), clamp(wallNear * (0.6 + 0.4 * noise3(p[0] * 3, 7, p[2] * 3))));
        // under the window, the straylight pooled on the flags
        const g = sst(1.4, 0.2, hypot(p[0] - WIN.cx, (p[2] - 2.1) * 1.3)) * 0.18;
        return { col, glow: g };
      }
      const [a, b] = faceUV(part, p, n); rubbleAt(Tx.rough, blur('shared_stone_wall_rough'), a, b, 2.6, RB);
      return { col: stoneColour(RB.stone, s, n, p, { joint: RB.joint, toward: 0.55, lichen: 0.35, mossLow: sst(-0.4, -1.4, p[1]) * 0.5 + sst(-0.2, -0.05, p[1]) * 0.4 }) };
    }
    case 'wall': case 'window': {
      let glow = 0;
      if (part.role === 'window') { const V = vous(p);
        if (V.R.q < 1.05 || V.R.r < WIN.rin + 0.2) { // the dressed ring: paler, smoother stone, the joints fine
          triplanar0(Tx.ashlar, p, n, 0.9); let col = stoneColour(_c, s, n, p, { joint: V.joint, toward: 0.7, tint: lin('#8e9188'), lichen: 0.3, moss: 0.4 }).map(x => x * (0.8 + 0.16 * V.id));
          if (V.R.inReveal || V.R.r < WIN.rin + 0.03) glow = 0.16 * sst(WIN.rin + 0.16, WIN.rin, V.R.r);           // straylight held in the reveal
          return { col, glow }; } }
      const [a, b] = faceUV(part, p, n); rubbleAt(Tx.rough, blur('shared_stone_wall_rough'), a, b, 1.7, RB);
      const top = sst(0.6, 0.9, n[1]), lake = n[2] > 0.5 ? 1 : 0;
      let col = stoneColour(RB.stone, s, n, p, { joint: RB.joint, toward: 0.5, lichen: 0.35 + 0.2 * lake, mossLow: sst(0.7, 0.0, p[1]) * 0.55 + top * 0.7 });
      return { col, glow };
    }
    case 'beam': case 'bench': { const q = part.at(s.u, s.v).p; let col = woodColour(Tx.wood, q[1], q[0] + q[2], s, { tone: part.role === 'beam' ? 0.7 : 0.9, warm: 0.35, contrast: 0.7 });
      col = mix3(col, lin('#2a221c'), knot(q[1], q[0], part.seed, 1.1, 0.2) * 0.7);
      if (part.role === 'beam' && n[1] > 0.6) col = mix3(col, lin('#3a5028').map(x => x * 0.6), sst(0.3, 0.7, noise3(p[0] * 2, p[1] * 2, p[2] * 2) * 0.5 + 0.5) * 0.7); // moss along its top
      return { col }; }
    case 'tripod': { const A = part.at(s.u, s.v); return { col: woodColour(Tx.wood, A.s, A.a * 0.03, s, { tone: 0.55, warm: 0.6 }) }; }
    case 'block': case 'rubble': { triplanar0(Tx.rough, p, n, 1.1); return { col: stoneColour(_c, s, n, p, { toward: 0.6, lichen: 0.5, mossLow: part.role === 'rubble' ? 0.25 : 0, moss: 0.8 }) }; }
    case 'brass': { const v = noise3(p[0] * 9, p[1] * 9, p[2] * 9) * 0.5 + 0.5, verd = sst(0.55, 0.8, v) * 0.8 + s.cav * 0.5;
      const col = mix3(mix3(BRASS, BRASSL, s.conv).map(x => x * 0.5), VERD.map(x => x * 0.35), clamp(verd));
      return { col, metal: 0.85 * (1 - clamp(verd)) }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}
function triplanar0(Tx, p, n, tile) { L.triplanar(Tx, p, n, tile, 4, _c); return _c; }

export default {
  title: "The moon-watchers' lodge",
  scale: 1, atlas: 2048,
  maps: { col: 1536, nx: 1024, ny: 1024, ao: 1024, metal: 256, glow: 256 },
  budget: { near: 8800, far: 1300 },
  uvTol: { near: 0.03, far: 0.12 }, maxEdge: { near: 1.4, far: 5 },
  source: 5.2e6, voxel: 0.04, aoReach: 2.6, ground: -0.02,
  detail: { photo: 'shared_stone_wall_rough', tile: 1.1, size: 256 },
  photos: { rough: 'shared_stone_wall_rough', ashlar: 'shared_stone_ashlar', flag: 'shared_stone_ashlar', wood: 'eldergrove_dead_bark' },
  parts, displace, paint,
};
