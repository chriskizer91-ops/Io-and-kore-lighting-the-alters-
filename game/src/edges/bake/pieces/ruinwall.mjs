// The ruin wall (wall kit piece `ruinwall`): about 10 m of old town wall from the Heartwood (ch. IV), 1.3 m thick,
// standing 3 to 6.3 m, of dressed stone blocks in courses with mortar between, broken unevenly along the top and at
// the ends, chipped and weathered, ivy climbing it from the ground and hanging from its top, moss on everything that
// faces up. Three fallen blocks lie at its foot.
// Built from six straight sections (lib_stone.mjs sectionPart: even texture on long faces), each set back a little
// from the one below at a course line (old walls get thinner as they go up), so the broken top steps course by course:
// the low body (3 m, the whole length), the middle (4.3 m), the high left end (5.7 m), a tooth on the right (5.1 m),
// and two stubs of single courses still standing (6.3 m on the high end, 3.5 m on the body's right end). Each
// section's top is broken by flat sloping breaks, stepped where they cross the courses. The face toward the region's
// middle is -z; ground at y = 0; the wall's foot goes 1.4 m below it (for slopes).
import { noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex, texAt } from '../lib.mjs';
import { coursed, blurTex, grainOf, grainAt, sectionPart } from '../lib_stone.mjs';

const C = coursed({ seed: 5, h0: 0.38, hv: 0.24, l0: 0.55, lv: 0.8, from: -3, to: 8, span: 9 });
// course lines: ... 0.16 0.55 1.07 1.60 2.04 2.58 3.00 3.48 3.86 4.31 4.75 5.14 5.69 6.27 ...
const snap = y => C.ys.reduce((b, v) => (Math.abs(v - y) < Math.abs(b - y) ? v : b), C.ys[0]);
// a wall section: x0..x1 along the wall, from yb up to top (snapped to a course line), half thickness t; its breaks
// [x, y, slope along x, slope across] (flat breaks across the top: y = y0 - sx (x - x0) - sz z); its ends' slopes
function section(name, x0, x1, yb, top, t, breaks, tilt, seed) {
  const part = sectionPart({ name, x0, x1, yb, yt: snap(top), t, rt: 0.045, rb: 0.1, batter: 0.02, warp: 0.035, seed, tilt, tops: breaks });
  part.wall = { kind: 'section', t }; return part;
}
// a fallen block: a short section of its own, tipped and turned, lying at the wall's foot
function fallen(name, at, len, h, t, lean, yaw, seed) {
  const part = sectionPart({ name, x0: -len / 2, x1: len / 2, yb: -0.28, yt: h - 0.28, t, rt: 0.06, rb: 0.06, batter: 0, warp: 0.02, seed, at, lean, yaw,
    tops: [[len * 0.25, h - 0.3, 0.5, 0.2]] }); // one corner broken off
  part.wall = { kind: 'block', len, h, t }; return part;
}

const T1 = snap(3.0), T2 = snap(4.3), T3 = snap(5.7);
const PARTS = [
  section('low body', -5.0, 5.0, -1.4, 3.0, 0.66, [[-3.9, 3.0, -0.95, 0.06], [4.0, 3.0, 1.0, -0.08]], [[0.12, 0.03], [-0.08, -0.05]], 1),
  section('middle', -4.35, 3.3, T1 - 1.0, 4.31, 0.625, [[-3.3, 4.31, -0.78, -0.07], [1.9, 4.31, 0.93, 0.05], [-0.2, 4.31, 0.07, 0.06]], [[0.1, 0.04], [0.15, -0.1]], 2),
  section('high end', -3.95, -0.6, T2 - 1.1, 5.69, 0.59, [[-1.7, 5.69, 1.08, -0.06], [-3.4, 5.69, -0.7, 0.05]], [[-0.1, 0.05], [0.12, 0.08]], 3),
  section('tooth', 0.5, 2.3, T2 - 1.0, 5.14, 0.59, [[0.95, 5.14, -0.75, -0.05], [1.75, 5.14, 0.98, 0.08]], [[0.08, -0.06], [-0.1, 0.05]], 4),
  section('high stub', -3.55, -2.55, T3 - 0.7, 6.27, 0.56, [[-2.85, 6.27, 0.9, 0.1]], [[0.06, 0.1], [-0.05, 0.12]], 5),
  section('low stub', 3.25, 4.0, T1 - 0.7, 3.48, 0.61, [[3.75, 3.48, 0.8, -0.1]], [[0.0, 0.0], [0.1, 0.1]], 6),
  fallen('fallen block', [-2.4, 0, -1.6], 1.15, 0.6, 0.32, [0.1, 0.16], 0.35, 7),
  fallen('fallen pair', [1.35, 0, -1.8], 0.95, 0.5, 0.3, [-0.22, -0.1], -0.6, 8),
  fallen('back block', [3.2, 0, 1.5], 1.05, 0.55, 0.31, [0.28, 0.08], 1.1, 9),
];
PARTS.forEach((p, i) => { p.index = i; });
const SECTIONS = PARTS.filter(p => p.wall.kind === 'section');
// the wall's top at (x, z): the highest section top standing there (its flat top or a break below it)
function wallTop(x, z) {
  let top = -1.4;
  for (const P of SECTIONS) { const B = P.box; if (x < B.x0 - 0.05 || x > B.x1 + 0.05) continue; let y = B.yt;
    for (const c of P.cuts) if (c.N[1] > 0.3) y = Math.min(y, c.c[1] - (c.N[0] * (x - c.c[0]) + c.N[2] * (z - c.c[2])) / c.N[1]);
    top = Math.max(top, y); }
  return top;
}

export default {
  title: 'Ruin wall',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 512 },
  budget: { near: 3000, far: 500 },
  maxEdge: { near: 1.6, far: 7 },
  uvTol: { near: 0.08, far: 0.3 },
  spacing: 0.0145,
  rockLuminance: 0.1,
  aoReach: 2.5,
  detail: { photo: 'shared_rock_cliff', tile: 1.1, size: 256 },
  photos: { boulder: 'wilds_boulder_stone', ruin: 'eldergrove_ruin_stone', ashlar: 'shared_stone_ashlar', rough: 'shared_stone_wall_rough', cliff: 'shared_rock_cliff', moss: 'thorn_moss_ground', ivy: 'wick_leaf_canopy' },
  parts: PARTS,
  displace, paint,
};

// ------------------------------------------------------------------ which kind of surface a point is on
// 'face' (the long sides: blocks by x and y), 'end' (the ends: blocks by z and y), 'top' (flat tops: the rubble core),
// 'broken' (the sloping breaks: stepped courses, rubble), 'block' (a fallen block)
const _B = {};
function where(p, n, part) {
  const W = part.wall; if (W.kind === 'block') return 'block';
  if (n[1] > 0.6) return n[1] > 0.86 ? 'top' : 'broken';
  const B = part.box, f = clamp((p[1] - B.yb) / (B.yt - B.yb)), dz = Math.abs(p[2]) - W.t * (1 - B.bat * f);
  const e0 = B.x0 + B.tilt[0][0] * p[2] + B.tilt[0][1] * (p[1] - B.yb), e1 = B.x1 + B.tilt[1][0] * p[2] + B.tilt[1][1] * (p[1] - B.yb), de = -Math.min(p[0] - e0, e1 - p[0]);
  if (dz > -0.26 && dz >= de) return 'face';
  return 'end';
}
// the block under a point: face blocks by (x, y), end blocks by (z, y); each face its own coursing
function blockAt(p, cls, part, out = _B) {
  if (cls === 'face') return C.at(p[0], p[1], p[2] < 0 ? 0 : 1, out);
  return C.at(p[2] + (3.1 * part.index) % 6 - 3, p[1], 2 + (p[0] > (part.box.x0 + part.box.x1) / 2 ? 1 : 0) + part.index * 2, out);
}
// a block falls out: rarely low down, often in the top course or two below the broken top
function missingBlock(B, p) {
  if (B.k < 8) return false; // (course 8 starts 0.16 m up)
  const below = wallTop(p[0], p[2]) - (B.y0 + B.h);
  return hashi(B.i, B.k, 77) < 0.012 + 0.22 * sst(1.0, 0.15, below);
}
// ivy (0..1): climbing patches from the ground up to 1.5..4.5 m, and curtains hanging from the broken top
const IVY_UP = [[-3.2, 1.3, 3.6, 0], [0.4, 0.9, 2.2, 0], [3.6, 1.1, 2.9, 0], [-1.6, 1.6, 4.6, 1], [2.3, 1.2, 3.3, 1], [-4.6, 0.8, 2.0, 1], [4.7, 0.6, 1.6, 0]];
const IVY_DOWN = [[-2.5, 1.0, 1.4, 0], [1.3, 0.7, 1.1, 0], [-0.3, 1.4, 2.0, 1], [3.6, 0.7, 0.9, 1]];
function ivyAt(p, n, cls) {
  if (cls === 'top' || cls === 'block' || n[1] > 0.5) return 0;
  const side = p[2] < 0 ? 0 : 1, x = p[0], y = p[1];
  const rag = 0.45 * fbm3(x * 1.4, y * 1.4, side * 5 + p[2], 3) + 0.3 * fbm3(x * 4.5, y * 3.5, side * 9, 2), top = wallTop(x, p[2]);
  let m = 0;
  for (const [xc, w, R, sd] of IVY_UP) { if (sd !== side) continue;
    const reach = Math.min(R, top - 0.15) * (0.75 + 0.25 * noise3(x * 1.3, 3, xc)), half = w * (1 - 0.55 * sst(0, reach, y)); // narrower as it climbs
    m = Math.max(m, sst(half + 0.1, half - 0.3, Math.abs(x - xc) + rag) * sst(reach + 0.1, reach - 0.5, y + rag * 1.4) * sst(-0.7, -0.2, y)); }
  for (const [xc, w, D, sd] of IVY_DOWN) { if (sd !== side) continue;
    const below = top - y, drop = D * (0.6 + 0.4 * noise3(x * 2.2, 7, xc)); // hanging strands of uneven length
    m = Math.max(m, sst(w + 0.1, w - 0.3, Math.abs(x - xc) + rag) * sst(drop + 0.05, drop - 0.45, below + rag * 0.6) * sst(-0.1, 0.1, below)); }
  m *= sst(-0.3, 0.15, noise3(x * 1.1 + 4, y * 0.9, side * 2 + 1) + 0.3); // gaps in it
  return clamp(m);
}
const W1 = {}, W2 = {}, W3 = {}, IV = {};
// joints: half their width (wider where the mortar has gone), and where the mortar has washed out (0..1)
const lostMortar = p => sst(0.25, 0.55, noise3(p[0] * 0.6 + 2, p[1] * 0.9, p[2] * 0.6));
const jointW = p => 0.011 + 0.006 * (0.5 + 0.5 * noise3(p[0] * 2.1, p[1] * 2.1, p[2] * 2.1)) + 0.008 * lostMortar(p);
function ivyLeaves(p, out) { worley3(p[0] / 0.055, p[1] / 0.055, p[2] / 0.055, out, 401); return Math.sqrt(clamp(1 - out.f1 / 0.6)); }
// a fallen block's own frame: how far a point is from the block's nearest edge (metres)
function blockEdge(p, part) {
  const L = part.local(p[0], p[1], p[2]), W = part.wall, h = W.h / 2;
  const d = [W.len / 2 - Math.abs(L[0]), h - Math.abs(L[1] - (h - 0.28)), W.t - Math.abs(L[2])].sort((a, b) => a - b);
  return d[1];
}

// ------------------------------------------------------------------ the sculpting
function displace(p, n, level, part) {
  const cls = where(p, n, part); let d = 0;
  if (cls !== 'block') d += 0.025 * fbm3(p[0] * 0.35, p[1] * 0.3, p[2] * 0.35 + part.index, 2); // old walls belly out a little
  if (cls === 'face' || cls === 'end') {
    if (level === 'mid') return d; // the in-game model keeps the flat faces: blocks, joints and holes are in the maps
    const B = blockAt(p, cls, part), id = B.id, id2 = hashi(B.i, B.k, 78), hiUp = sst(1.5, 5.5, p[1]);
    const jw = jointW(p);      // half the joint's width
    const missing = missingBlock(B, p);
    // the block's face: some stand proud, some sit back; missing ones leave a hole with the rubble core behind
    let bd = (id - 0.5) * 0.024 + (id2 > 0.88 ? 0.02 : 0);
    if (missing) { bd -= 0.19 * sst(jw, jw + 0.07, B.e); worley3(p[0] / 0.12, p[1] / 0.12, p[2] / 0.12, W2, 91); bd += (0.05 * (W2.id - 0.5) + 0.03 * W2.f1) * sst(jw, jw + 0.07, B.e); }
    // worn edges (arrises): weathered blocks and the higher courses more, unevenly along the edge
    const wear = (0.35 + 0.65 * hashi(B.i, B.k, 13) + 0.5 * hiUp) * (0.7 + 0.6 * (0.5 + 0.5 * noise3(p[0] * 3.3, p[1] * 3.3, p[2] * 3.3)));
    const ew = 0.025 + 0.06 * wear, r = clamp((B.e - jw) / ew); bd -= 0.032 * wear * (1 - r) * (1 - r);
    if (!missing) {
      // pillowed faces; spalls (a flake off one corner); chips along the edges
      const px = 2 * B.fx - 1, py = 2 * B.fy - 1; bd += 0.012 * hashi(B.i, B.k, 5) * (1 - px ** 6) * (1 - py ** 6);
      if (id2 > 0.7) { const cx = hashi(B.i, B.k, 21) < 0.5, cy = hashi(B.i, B.k, 22) < 0.5, q = ((cx ? B.fx : 1 - B.fx) * B.w + (cy ? B.fy : 1 - B.fy) * B.h) / (B.w + B.h), lim = 0.22 + 0.3 * hashi(B.i, B.k, 23);
        bd -= 0.05 * sst(lim, lim - 0.1, q) * (0.5 + 0.5 * (lim - q) / lim); }
      worley3(p[0] / 0.11, p[1] / 0.09, p[2] / 0.11, W2, 77);
      const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
      bd += 0.035 * (1 - sst(0.02, 0.13, B.e - jw)) * clamp((p[0] / 0.11 - W2.cx) * gx + (p[1] / 0.09 - W2.cy) * gy + (p[2] / 0.11 - W2.cz) * gz - 0.15, -0.8, 0.2);
      // a hairline crack across some blocks
      if (hashi(B.i, B.k, 31) < 0.18) bd -= 0.012 * (1 - sst(0, 0.006, Math.abs(noise3(p[0] * 3, p[1] * 3, p[2] * 3 + B.id * 9))));
    }
    // grain and pitting
    bd += 0.004 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3) + 0.002 * noise3(p[0] * 40, p[1] * 40, p[2] * 40);
    worley3(p[0] / 0.035, p[1] / 0.035, p[2] / 0.035, W3, 31); bd -= 0.005 * (1 - sst(0, 0.25, W3.f1)) * hashi(W3.id * 1e6, 9) * (0.5 + hiUp);
    // the mortar: sunk back, eroded deeper in places and higher up, rough
    const md = -0.03 - 0.04 * sst(-0.2, 0.6, noise3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8 + 5)) * (0.6 + 0.6 * hiUp) - 0.04 * lostMortar(p) + 0.005 * noise3(p[0] * 30, p[1] * 30, p[2] * 30);
    const inJoint = 1 - sst(jw - 0.003, jw + 0.006, B.e);
    d += bd > md ? bd + (md - bd) * inJoint : bd;
  } else if (cls === 'top' || cls === 'broken') {
    // broken courses: the break steps down course by course (a slow rise, a quick drop), the bed joints still in it
    const k = C.courseAt(p[1]), y0 = C.ys[k], h = C.ys[k + 1] - y0, fy = (p[1] - y0) / h;
    if (cls === 'broken') d += 0.16 * (0.5 - (fy < 0.75 ? fy / 0.75 : 1 - (fy - 0.75) / 0.25)) - 0.03 * (1 - sst(0, 0.05, Math.min(p[1] - y0, y0 + h - p[1])));
    if (level === 'mid') return d;
    // the rubble core: rough stones set in mortar, at their own heights
    worley3(p[0] / 0.2, p[1] / 0.17, p[2] / 0.2, W1, 55);
    const gap = W1.f2 - W1.f1; d += 0.045 * (W1.id - 0.5) + 0.03 * sst(0.02, 0.25, gap) - 0.04 * (1 - sst(0.0, 0.08, gap));
    worley3(p[0] / 0.06, p[1] / 0.06, p[2] / 0.06, W2, 66); d += 0.012 * (W2.id - 0.5);
    d += 0.005 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3);
  } else { // a fallen block: its edges worn and chipped, a crack across it, grain
    if (level === 'mid') return d;
    const e = blockEdge(p, part), r = clamp(e / 0.09); d -= 0.035 * (1 - r) * (1 - r);
    worley3(p[0] / 0.13, p[1] / 0.11, p[2] / 0.13, W2, 81 + part.index);
    const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
    d += 0.035 * (1 - sst(0.03, 0.15, e)) * clamp((p[0] / 0.13 - W2.cx) * gx + (p[1] / 0.11 - W2.cy) * gy + (p[2] / 0.13 - W2.cz) * gz - 0.15, -0.8, 0.2);
    d -= 0.016 * (1 - sst(0, 0.008, Math.abs(noise3(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3 + part.index))));
    d += 0.005 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3) + 0.002 * noise3(p[0] * 40, p[1] * 40, p[2] * 40);
  }
  // ivy over it all: clumps of leaves standing a few centimetres off the stone
  const iv = ivyAt(p, n, cls);
  if (iv > 0.02) { const lf = ivyLeaves(p, IV), lift = (0.02 + 0.035 * iv) * sst(0.1, 0.5, iv) + 0.03 * lf * sst(0.2, 0.5, iv); d = Math.max(d, d * (1 - sst(0.25, 0.6, iv)) + lift); }
  return d;
}

// ------------------------------------------------------------------ the painting
const MOSS = hex('#3d5f3a'), IVY = hex('#3b6a40'), MORTAR = [1.1, 1.06, 0.97], SOOT = [0.03, 0.03, 0.035], LICHEN = [0.2, 0.21, 0.17], ALGAE = [0.7, 0.85, 0.62];
let BL = null, GR = null, GB = null;
const _c = [0, 0, 0], _m = [0, 0, 0], _i = [0, 0, 0], _q = {};
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// a block's own stone colour: a stone picked from one of Chris's wall photos (softened, so it is that stone's colour,
// not its detail), as a tone about 1. Mostly the ruin stonework, some dressed ashlar, a few warm rough stones.
function stoneOf(idA, idB) {
  const P = BL[idA < 0.55 ? 'ruin' : idA < 0.87 ? 'ashlar' : 'rough'];
  for (let k = 0; k < 4; k++) { texAt(P, hashi(idB * 1e6, k, 1), hashi(idB * 1e6, k, 2), _c); if (lumOf(_c) > 0.7 * P.ml) break; }
  const l = lumOf(_c) / P.ml, k = (0.5 + 0.5 * l) / (l || 1); // the stone's hue, its brightness only half as varied
  return [_c[0] / P.ml * k, _c[1] / P.ml * k, _c[2] / P.ml * k];
}
function paint(s, T) {
  if (!BL) { BL = {}; for (const k of ['ruin', 'ashlar', 'rough']) { BL[k] = blurTex(T[k], 7); BL[k].ml = lumOf(T[k].mean); } GR = grainOf(T.cliff, 10); GB = grainOf(T.boulder, 8); }
  const { p, n, part } = s, cls = where(p, n, part);
  let c, mossM = 0;
  const g = grainAt(GR, p, n, 1.7) * (0.55 + 0.45 * grainAt(GB, p, n, 1.3)), gk = 0.5 + 0.5 * Math.min(1.8, g);
  const hiUp = sst(1.5, 5.5, p[1]), top = cls === 'block' ? 1 : wallTop(p[0], p[2]), below = top - p[1];
  if (cls === 'face' || cls === 'end') {
    const B = blockAt(p, cls, part, _q), missing = missingBlock(B, p);
    const jw = jointW(p);
    let st = stoneOf(B.id, hashi(B.i, B.k, cls === 'face' ? 3 : 4, part.index));
    const tone = 0.88 + 0.24 * hashi(B.i, B.k, 41) - (hashi(B.i, B.k, 42) < 0.08 ? 0.2 : 0); // a few dark replacement stones
    st = [st[0] * tone * gk, st[1] * tone * gk, st[2] * tone * gk];
    // worn edges paler; the face's middle a little darker
    const edge = 1 - sst(jw, jw + 0.07, B.e);
    st = mix3(st, [st[0] * 1.22, st[1] * 1.2, st[2] * 1.14], 0.6 * edge * (1 - s.cav));
    if (missing) st = mix3(st, [st[0] * 0.6, st[1] * 0.6, st[2] * 0.62], sst(jw, jw + 0.09, B.e));
    const lm = 1 - 0.6 * lostMortar(p), mort = [MORTAR[0] * 0.9 * gk * lm, MORTAR[1] * 0.9 * gk * lm, MORTAR[2] * 0.9 * gk * lm];
    c = mix3(st, mort, 1 - sst(jw - 0.002, jw + 0.004, B.e));
    // moss in the bed joints low down and in eroded joints anywhere
    const mn = 0.5 + 0.5 * fbm3(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, 3);
    mossM = Math.max(mossM, (1 - sst(jw, jw + 0.03, B.ey)) * (1 - sst(0.6, 2.8, p[1])) * sst(0.3, 0.6, mn) * 0.9);
    mossM = Math.max(mossM, (1 - sst(jw, jw + 0.025, B.e)) * sst(0.5, 0.72, mn) * 0.75);
    if (missing) mossM = Math.max(mossM, sst(jw + 0.03, jw + 0.1, B.e) * sst(0.4, 0.6, mn) * 0.6);
  } else if (cls === 'top' || cls === 'broken') {
    worley3(p[0] / 0.2, p[1] / 0.17, p[2] / 0.2, W1, 55);
    const st = stoneOf(W1.id, W1.id * 3.7 + 0.1), gap = 1 - sst(0.0, 0.07, W1.f2 - W1.f1), tone = 0.78 + 0.28 * hashi(W1.id * 1e6, 3);
    c = mix3([st[0] * tone * gk, st[1] * tone * gk, st[2] * tone * gk], [MORTAR[0] * 0.8 * gk, MORTAR[1] * 0.8 * gk, MORTAR[2] * 0.8 * gk], gap);
  } else {
    const st = stoneOf(hashi(part.index, 3), hashi(part.index, 4)); c = [st[0] * gk, st[1] * gk, st[2] * gk];
  }
  // cracks dark, worn edges pale
  const dk = (1 - 0.55 * s.cav) * (1 - 0.4 * s.crev) * (1 + 0.45 * s.conv); c = [c[0] * dk, c[1] * dk, c[2] * dk];
  // weathering over many blocks: broad stains, dark rain streaks running down from the broken top, green algae low
  // down on the shaded back, pale lichen in spots
  const side = 1 - sst(0.5, 0.85, Math.abs(n[1]));
  const stain = 0.82 + 0.3 * fbm3(p[0] * 0.45 + 3, p[1] * 0.35, p[2] * 0.45, 3); c = [c[0] * stain, c[1] * stain, c[2] * stain];
  const streak = side * sst(0.0, 0.45, noise3(p[0] * 2.2 + p[2] * 0.5, p[1] * 0.08, p[2] * 2.2)) * (0.35 + 0.65 * (1 - sst(0.2, 2.8, below)));
  c = mix3(c, [c[0] * 0.55, c[1] * 0.56, c[2] * 0.6], streak * 0.75);
  const algae = side * (p[2] > 0 ? 1 : 0.4) * (1 - sst(0.3, 2.2, p[1])) * sst(0.0, 0.4, fbm3(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7 + 9, 2));
  c = mix3(c, [c[0] * ALGAE[0], c[1] * ALGAE[1], c[2] * ALGAE[2]], 0.6 * algae);
  const lich = sst(0.45, 0.62, noise3(p[0] * 2.6 + 40, p[1] * 2.6, p[2] * 2.6)) * sst(0.0, 0.5, noise3(p[0] * 0.35, p[1] * 0.35, p[2] * 0.35 + 7)) * (1 - s.cav);
  c = mix3(c, [LICHEN[0] * 1.7, LICHEN[1] * 1.7, LICHEN[2] * 1.7], 0.4 * lich);
  // the foot: damp and dark where the soil splashes up (below the ground it goes on, for slopes)
  c = mix3(c, SOOT, 0.5 * (1 - sst(-0.1, 1.0, p[1])) * sst(-1.5, -0.6, p[1]));
  // moss: on what faces up and is open to the sky, thick on the broken tops, creeping up from the ground
  const mn = 0.5 + 0.5 * fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 3);
  mossM = Math.max(mossM, sst(0.45, 0.8, n[1]) * sst(0.2, 0.55, s.ao) * sst(0.2, 0.5, mn));
  if (cls === 'top') mossM = Math.max(mossM, sst(0.25, 0.5, mn) * 0.95);
  if (cls === 'broken') mossM = Math.max(mossM, sst(0.35, 0.6, mn) * 0.8 * sst(0.3, 0.7, s.ao));
  mossM = Math.max(mossM, (1 - sst(0.0, 0.7, p[1])) * sst(-1.2, -0.5, p[1]) * sst(0.3, 0.6, mn) * 0.85);
  // ivy over it: leaves of the canopy photo, each its own shade, dark between them
  const iv = ivyAt(p, n, cls); let ivyM = 0, lf = 0;
  if (iv > 0.02) { lf = ivyLeaves(p, IV); ivyM = sst(0.1, 0.45, iv) * (0.6 + 0.4 * sst(0.05, 0.45, lf)); }
  triplanar(T.moss, p, [0, 1, 0], 2.2, 4, _m);
  const ml = lumOf(_m) / (lumOf(T.moss.mean) || 1), mo = [MOSS[0] * ml, MOSS[1] * ml, MOSS[2] * ml];
  let over = mo, m = clamp(mossM);
  if (ivyM > 0.01) {
    triplanar(T.ivy, p, n, 1.3, 4, _i); const il = lumOf(_i) / (lumOf(T.ivy.mean) || 1), h = hashi(IV.id * 1e6, 5), lt = (0.5 + 1.0 * h) * (0.25 + 0.75 * lf) * (0.7 + 0.3 * il);
    const iv3 = [IVY[0] * lt * (0.85 + 0.35 * hashi(IV.id * 1e6, 6)), IVY[1] * lt, IVY[2] * lt * (0.9 + 0.2 * h)];
    over = mix3(mo, iv3, ivyM / Math.max(m, ivyM)); m = Math.max(m, ivyM); // ivy over moss where both are
  }
  return { col: c, moss: m, over };
}
