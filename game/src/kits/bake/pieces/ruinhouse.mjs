// The ruined town house (the Heartwood's kit, region 4): the shell of one of Coven's town houses, a hundred and fifty
// years after the forest closed over the town. 8 m by 6 m, two storeys: the front still stands to the eaves at its
// left end (5.4 m) and breaks down to 3 m at its right, with its door and three windows; the left gable stands whole
// to 8.6 m with its upper window; the right end wall is broken to 2.4 to 3.6 m; the back wall has fallen to a line of
// rubble and one stub. Dressed stone in courses, mortar washed out of the joints, blocks fallen from the broken tops,
// rain streaks, moss on every top and creeping up from the ground, ivy climbing it, soot inside. A heap of fallen
// stone inside at the back, and three blocks at its foot. The plan (walls, openings) is kits/ruins/layout.mjs, which
// the game also reads to put the strange light in its windows. Ground y = 0; walls go 1.2 m below for slopes.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex, texAt } from '../../../edges/bake/lib.mjs';
import { coursed, blurTex, grainOf, grainAt, sectionPart } from '../../../edges/bake/lib_stone.mjs';
import { WALLS, T } from '../../ruins/layout.mjs';

const C = coursed({ seed: 11, h0: 0.32, hv: 0.2, l0: 0.5, lv: 0.7, from: -2, to: 10, span: 6 });
const PARTS = [];
WALLS.forEach((W, wi) => W.sections.forEach(([x0, x1, yb, yt, breaks], si) => {
  const p = sectionPart({ name: `${W.id} ${si + 1}`, x0: x0 - 0.01, x1: x1 + 0.01, yb, yt, t: T, rt: 0.035, rb: 0.08, batter: 0.015, warp: 0.025, seed: wi * 10 + si + 1, at: W.at, yaw: W.yaw, tops: breaks });
  p.wall = { kind: 'section', wall: wi }; PARTS.push(p);
}));
// fallen blocks at the foot, and the heap of stone inside where the back wall and the roof came down
function fallen(name, at, len, h, t, lean, yaw, seed) {
  const part = sectionPart({ name, x0: -len / 2, x1: len / 2, yb: -0.25, yt: h - 0.25, t, rt: 0.05, rb: 0.05, batter: 0, warp: 0.015, seed, at, lean, yaw, tops: [[len * 0.25, h - 0.28, 0.5, 0.2]] });
  part.wall = { kind: 'block', len, h, t }; return part;
}
PARTS.push(fallen('fallen block 1', [3.0, 0, -3.9], 0.9, 0.45, 0.26, [0.12, 0.2], 0.4, 31), fallen('fallen block 2', [-4.8, 0, -1.4], 0.8, 0.4, 0.25, [-0.2, 0.1], 1.3, 32), fallen('fallen block 3', [1.6, 0, 3.7], 1.0, 0.42, 0.28, [0.25, -0.1], -0.7, 33));
const heap = radialPart({ name: 'rubble heap', at: [1.4, 0, 1.4], height: 1.0, sink: 0.4, half: [2.1, 1.3], round: 2.0, taper: [0.3, 0.3], warp: 0.25, slant: 0.1, yaw: 0.3, seed: 41 });
heap.wall = { kind: 'heap' }; PARTS.push(heap);
PARTS.forEach((p, i) => { p.index = i; });

// ------------------------------------------------------------------ which kind of surface a point is on
function where(p, n, part) {
  const W = part.wall; if (W.kind === 'block') return 'block'; if (W.kind === 'heap') return 'heap';
  if (n[1] > 0.6) return n[1] > 0.86 ? 'top' : 'broken';
  const ln = part.localDir(n[0], n[1], n[2]);
  return Math.abs(ln[2]) >= Math.abs(ln[0]) ? 'face' : 'end';
}
const _B = {};
function blockAt(p, cls, part, out = _B) {
  const L = part.local(p[0], p[1], p[2]), w = part.wall.wall;
  if (cls === 'face') return C.at(L[0], p[1], w * 2 + (L[2] < 0 ? 0 : 1), out);
  return C.at(((L[2] * 1.3 + part.index * 1.9) % 4) - 2, p[1], 20 + part.index, out);   // (kept inside the coursing's span)
}
function topOf(part) { return part.box.yt; }
function missingBlock(B, part, p) { if (B.k < 6) return false; return hashi(B.i, B.k, 77 + part.wall.wall) < 0.012 + 0.2 * sst(1.0, 0.2, topOf(part) - (B.y0 + B.h)); }
// inside the house (soot, shade): the side of a wall that faces the middle
function inside(p, n) { return n[0] * -p[0] / 4 + n[2] * -p[2] / 3 > 0.35 && Math.abs(p[0]) < 3.45 && Math.abs(p[2]) < 2.45; }
function ivyAt(p, n, cls) {
  if (cls !== 'face' && cls !== 'end') return 0; if (inside(p, n)) return 0;
  const reach = 2.2 + 2.2 * (0.5 + 0.5 * noise3(p[0] * 0.35, 7, p[2] * 0.35)), rag = 0.4 * fbm3(p[0] * 1.5, p[1] * 1.5, p[2] * 1.5, 3);
  return clamp(sst(0.15, 0.45, noise3(p[0] * 0.45 + 3, p[1] * 0.18, p[2] * 0.45) + rag * 0.5) * sst(reach + 0.2, reach - 0.6, p[1] + rag) * sst(-0.6, -0.1, p[1]));
}
const W1 = {}, W2 = {}, W3 = {}, IV = {};
const lostMortar = p => sst(0.25, 0.55, noise3(p[0] * 0.6 + 2, p[1] * 0.9, p[2] * 0.6));
const jointW = p => 0.01 + 0.006 * (0.5 + 0.5 * noise3(p[0] * 2.1, p[1] * 2.1, p[2] * 2.1)) + 0.008 * lostMortar(p);
function ivyLeaves(p, out) { worley3(p[0] / 0.055, p[1] / 0.055, p[2] / 0.055, out, 401); return Math.sqrt(clamp(1 - out.f1 / 0.6)); }

// ------------------------------------------------------------------ the sculpting
function displace(p, n, level, part) {
  const cls = where(p, n, part); let d = 0;
  if (cls === 'heap') {
    worley3(p[0] / 0.28, p[1] / 0.24, p[2] / 0.28, W1, 55); d = 0.12 * (W1.id - 0.5) * sst(-0.2, 0.3, p[1]) + 0.1 * fbm3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, 2);
    if (level === 'mid') return d;
    const gap = W1.f2 - W1.f1; d += 0.05 * sst(0.02, 0.25, gap) - 0.06 * (1 - sst(0, 0.08, gap));
    worley3(p[0] / 0.07, p[1] / 0.07, p[2] / 0.07, W2, 66); d += 0.015 * (W2.id - 0.5) + 0.005 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3);
    return d;
  }
  if (cls !== 'block') d += 0.02 * fbm3(p[0] * 0.35, p[1] * 0.3, p[2] * 0.35 + part.index, 2);
  if (cls === 'face' || cls === 'end') {
    if (level === 'mid') return d;
    const B = blockAt(p, cls, part), id = B.id, id2 = hashi(B.i, B.k, 78), hiUp = sst(1.5, 5.5, p[1]), jw = jointW(p), missing = missingBlock(B, part, p);
    let bd = (id - 0.5) * 0.022 + (id2 > 0.88 ? 0.018 : 0);
    if (missing) { bd -= 0.17 * sst(jw, jw + 0.07, B.e); worley3(p[0] / 0.12, p[1] / 0.12, p[2] / 0.12, W2, 91); bd += (0.05 * (W2.id - 0.5) + 0.03 * W2.f1) * sst(jw, jw + 0.07, B.e); }
    const wear = (0.35 + 0.65 * hashi(B.i, B.k, 13) + 0.5 * hiUp) * (0.7 + 0.6 * (0.5 + 0.5 * noise3(p[0] * 3.3, p[1] * 3.3, p[2] * 3.3)));
    const ew = 0.025 + 0.055 * wear, r = clamp((B.e - jw) / ew); bd -= 0.03 * wear * (1 - r) * (1 - r);
    if (!missing) {
      const px = 2 * B.fx - 1, py = 2 * B.fy - 1; bd += 0.011 * hashi(B.i, B.k, 5) * (1 - px ** 6) * (1 - py ** 6);
      worley3(p[0] / 0.11, p[1] / 0.09, p[2] / 0.11, W2, 77);
      const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
      bd += 0.03 * (1 - sst(0.02, 0.13, B.e - jw)) * clamp((p[0] / 0.11 - W2.cx) * gx + (p[1] / 0.09 - W2.cy) * gy + (p[2] / 0.11 - W2.cz) * gz - 0.15, -0.8, 0.2);
      if (hashi(B.i, B.k, 31) < 0.16) bd -= 0.011 * (1 - sst(0, 0.006, Math.abs(noise3(p[0] * 3, p[1] * 3, p[2] * 3 + B.id * 9))));
    }
    bd += 0.004 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3) + 0.002 * noise3(p[0] * 40, p[1] * 40, p[2] * 40);
    worley3(p[0] / 0.035, p[1] / 0.035, p[2] / 0.035, W3, 31); bd -= 0.005 * (1 - sst(0, 0.25, W3.f1)) * hashi(W3.id * 1e6, 9) * (0.5 + hiUp);
    const md = -0.028 - 0.035 * sst(-0.2, 0.6, noise3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8 + 5)) * (0.6 + 0.6 * hiUp) - 0.035 * lostMortar(p) + 0.005 * noise3(p[0] * 30, p[1] * 30, p[2] * 30);
    const inJoint = 1 - sst(jw - 0.003, jw + 0.006, B.e);
    d += bd > md ? bd + (md - bd) * inJoint : bd;
  } else if (cls === 'top' || cls === 'broken') {
    const k = C.courseAt(p[1]), y0 = C.ys[k], h = C.ys[k + 1] - y0, fy = (p[1] - y0) / h;
    if (cls === 'broken') d += 0.14 * (0.5 - (fy < 0.75 ? fy / 0.75 : 1 - (fy - 0.75) / 0.25)) - 0.03 * (1 - sst(0, 0.05, Math.min(p[1] - y0, y0 + h - p[1])));
    if (level === 'mid') return d;
    worley3(p[0] / 0.2, p[1] / 0.17, p[2] / 0.2, W1, 55);
    const gap = W1.f2 - W1.f1; d += 0.04 * (W1.id - 0.5) + 0.03 * sst(0.02, 0.25, gap) - 0.04 * (1 - sst(0.0, 0.08, gap));
    worley3(p[0] / 0.06, p[1] / 0.06, p[2] / 0.06, W2, 66); d += 0.012 * (W2.id - 0.5) + 0.005 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3);
  } else {
    if (level === 'mid') return d;
    worley3(p[0] / 0.13, p[1] / 0.11, p[2] / 0.13, W2, 81 + part.index);
    const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
    d += 0.03 * clamp((p[0] / 0.13 - W2.cx) * gx + (p[1] / 0.11 - W2.cy) * gy + (p[2] / 0.13 - W2.cz) * gz - 0.15, -0.8, 0.2) * 0.6;
    d -= 0.015 * (1 - sst(0, 0.008, Math.abs(noise3(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3 + part.index))));
    d += 0.005 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3);
  }
  const iv = ivyAt(p, n, cls);
  if (iv > 0.02) { const lf = ivyLeaves(p, IV), lift = (0.02 + 0.035 * iv) * sst(0.1, 0.5, iv) + 0.03 * lf * sst(0.2, 0.5, iv); d = Math.max(d, d * (1 - sst(0.25, 0.6, iv)) + lift); }
  return d;
}

// ------------------------------------------------------------------ the painting
const MOSS = hex('#3d5f3a'), IVY = hex('#3b6a40'), MORTAR = [1.1, 1.06, 0.97], SOOT = [0.03, 0.03, 0.035], LICHEN = [0.2, 0.21, 0.17], ALGAE = [0.7, 0.85, 0.62];
let BL = null, GR = null, GB = null;
const _c = [0, 0, 0], _m = [0, 0, 0], _i = [0, 0, 0], _q = {};
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function stoneOf(idA, idB) {
  const P = BL[idA < 0.55 ? 'ruin' : idA < 0.87 ? 'ashlar' : 'rough'];
  for (let k = 0; k < 4; k++) { texAt(P, hashi(idB * 1e6, k, 1), hashi(idB * 1e6, k, 2), _c); if (lumOf(_c) > 0.7 * P.ml) break; }
  const l = lumOf(_c) / P.ml, k = (0.5 + 0.5 * l) / (l || 1);
  return [_c[0] / P.ml * k, _c[1] / P.ml * k, _c[2] / P.ml * k];
}
function paint(s, T) {
  if (!BL) { BL = {}; for (const k of ['ruin', 'ashlar', 'rough']) { BL[k] = blurTex(T[k], 7); BL[k].ml = lumOf(T[k].mean); } GR = grainOf(T.cliff, 10); GB = grainOf(T.boulder, 8); }
  const { p, n, part } = s, cls = where(p, n, part);
  let c, mossM = 0;
  const g = grainAt(GR, p, n, 1.7) * (0.55 + 0.45 * grainAt(GB, p, n, 1.3)), gk = 0.5 + 0.5 * Math.min(1.8, g);
  if (cls === 'face' || cls === 'end') {
    const B = blockAt(p, cls, part, _q), missing = missingBlock(B, part, p), jw = jointW(p);
    let st = stoneOf(B.id, hashi(B.i, B.k, cls === 'face' ? 3 : 4, part.wall.wall));
    const tone = 0.88 + 0.24 * hashi(B.i, B.k, 41) - (hashi(B.i, B.k, 42) < 0.08 ? 0.2 : 0);
    st = [st[0] * tone * gk, st[1] * tone * gk, st[2] * tone * gk];
    const edge = 1 - sst(jw, jw + 0.07, B.e); st = mix3(st, [st[0] * 1.22, st[1] * 1.2, st[2] * 1.14], 0.6 * edge * (1 - s.cav));
    if (missing) st = mix3(st, [st[0] * 0.6, st[1] * 0.6, st[2] * 0.62], sst(jw, jw + 0.09, B.e));
    const lm = 1 - 0.6 * lostMortar(p), mort = [MORTAR[0] * 0.9 * gk * lm, MORTAR[1] * 0.9 * gk * lm, MORTAR[2] * 0.9 * gk * lm];
    c = mix3(st, mort, 1 - sst(jw - 0.002, jw + 0.004, B.e));
    const mn = 0.5 + 0.5 * fbm3(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, 3);
    mossM = Math.max(mossM, (1 - sst(jw, jw + 0.03, B.ey)) * (1 - sst(0.6, 2.8, p[1])) * sst(0.3, 0.6, mn) * 0.9);
    mossM = Math.max(mossM, (1 - sst(jw, jw + 0.025, B.e)) * sst(0.5, 0.72, mn) * 0.75);
  } else if (cls === 'top' || cls === 'broken' || cls === 'heap') {
    worley3(p[0] / 0.2, p[1] / 0.17, p[2] / 0.2, W1, 55);
    const st = stoneOf(W1.id, W1.id * 3.7 + 0.1), gap = 1 - sst(0.0, 0.07, W1.f2 - W1.f1), tone = 0.78 + 0.28 * hashi(W1.id * 1e6, 3);
    c = mix3([st[0] * tone * gk, st[1] * tone * gk, st[2] * tone * gk], [MORTAR[0] * 0.7 * gk, MORTAR[1] * 0.7 * gk, MORTAR[2] * 0.7 * gk], gap * (cls === 'heap' ? 0.4 : 1));
    if (cls === 'heap') c = mix3(c, [0.05, 0.045, 0.035], gap * 0.7);
  } else { const st = stoneOf(hashi(part.index, 3), hashi(part.index, 4)); c = [st[0] * gk, st[1] * gk, st[2] * gk]; }
  const dk = (1 - 0.55 * s.cav) * (1 - 0.4 * s.crev) * (1 + 0.45 * s.conv); c = [c[0] * dk, c[1] * dk, c[2] * dk];
  const side = 1 - sst(0.5, 0.85, Math.abs(n[1]));
  const stain = 0.82 + 0.3 * fbm3(p[0] * 0.45 + 3, p[1] * 0.35, p[2] * 0.45, 3); c = [c[0] * stain, c[1] * stain, c[2] * stain];
  const streak = side * sst(0.0, 0.45, noise3(p[0] * 2.2 + p[2] * 0.5, p[1] * 0.08, p[2] * 2.2)) * (0.35 + 0.65 * sst(1.5, 5, p[1]));
  c = mix3(c, [c[0] * 0.55, c[1] * 0.56, c[2] * 0.6], streak * 0.7);
  // inside: soot from the old hearths and the light that burns there now, darker and warmer
  if (inside(p, n)) c = mix3(c, SOOT, 0.45 * sst(0.0, 0.6, fbm3(p[0] * 0.5, p[1] * 0.7, p[2] * 0.5, 2) + 0.35));
  const algae = side * (1 - sst(0.3, 2.2, p[1])) * sst(0.0, 0.4, fbm3(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7 + 9, 2));
  c = mix3(c, [c[0] * ALGAE[0], c[1] * ALGAE[1], c[2] * ALGAE[2]], 0.55 * algae);
  const lich = sst(0.45, 0.62, noise3(p[0] * 2.6 + 40, p[1] * 2.6, p[2] * 2.6)) * sst(0.0, 0.5, noise3(p[0] * 0.35, p[1] * 0.35, p[2] * 0.35 + 7)) * (1 - s.cav);
  c = mix3(c, [LICHEN[0] * 1.7, LICHEN[1] * 1.7, LICHEN[2] * 1.7], 0.4 * lich);
  c = mix3(c, SOOT, 0.5 * (1 - sst(-0.1, 1.0, p[1])) * sst(-1.2, -0.5, p[1]));
  const mn = 0.5 + 0.5 * fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 3);
  mossM = Math.max(mossM, sst(0.45, 0.8, n[1]) * sst(0.2, 0.55, s.ao) * sst(0.2, 0.5, mn));
  if (cls === 'top') mossM = Math.max(mossM, sst(0.25, 0.5, mn) * 0.95);
  if (cls === 'broken' || cls === 'heap') mossM = Math.max(mossM, sst(0.35, 0.6, mn) * 0.8 * sst(0.3, 0.7, s.ao));
  mossM = Math.max(mossM, (1 - sst(0.0, 0.8, p[1])) * sst(-1.2, -0.5, p[1]) * sst(0.3, 0.6, mn) * 0.85);
  const iv = ivyAt(p, n, cls); let ivyM = 0, lf = 0;
  if (iv > 0.02) { lf = ivyLeaves(p, IV); ivyM = sst(0.1, 0.45, iv) * (0.6 + 0.4 * sst(0.05, 0.45, lf)); }
  triplanar(T.moss, p, [0, 1, 0], 2.2, 4, _m);
  const ml = lumOf(_m) / (lumOf(T.moss.mean) || 1), mo = [MOSS[0] * ml, MOSS[1] * ml, MOSS[2] * ml];
  let over = mo, m = clamp(mossM);
  if (ivyM > 0.01) {
    triplanar(T.ivy, p, n, 1.3, 4, _i); const il = lumOf(_i) / (lumOf(T.ivy.mean) || 1), h = hashi(IV.id * 1e6, 5), lt = (0.5 + 1.0 * h) * (0.25 + 0.75 * lf) * (0.7 + 0.3 * il);
    const iv3 = [IVY[0] * lt * (0.85 + 0.35 * hashi(IV.id * 1e6, 6)), IVY[1] * lt, IVY[2] * lt * (0.9 + 0.2 * h)];
    over = mix3(mo, iv3, ivyM / Math.max(m, ivyM)); m = Math.max(m, ivyM);
  }
  return { col: c, moss: m, over };
}

export default {
  title: 'Ruined house',
  atlas: 2048,
  maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
  budget: { near: 4200, far: 700 },
  minTris: { near: 40, far: 16 },
  maxEdge: { near: 1.8, far: 7 },
  uvTol: { near: 0.08, far: 0.3 },
  spacing: 0.026,
  rockLuminance: 0.1,
  aoReach: 2.5,
  detail: { photo: 'shared_rock_cliff', tile: 1.1, size: 256 },
  photos: { boulder: 'wilds_boulder_stone', ruin: 'eldergrove_ruin_stone', ashlar: 'shared_stone_ashlar', rough: 'shared_stone_wall_rough', cliff: 'shared_rock_cliff', moss: 'thorn_moss_ground', ivy: 'wick_leaf_canopy' },
  weight: p => p.wall.kind === 'heap' ? 0.4 : 1,
  parts: PARTS,
  displace, paint,
};
