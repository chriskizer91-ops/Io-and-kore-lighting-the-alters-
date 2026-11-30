// The greatest altar's canopy (the Heartisle, Chapter XI; docs/lore/3-places.md 11, docs/assets.md 2a): the grandest
// version of the great altars' shared design. Round the shared dais (the altars session's star floor, its greatest
// size, from game/src/altars2/), ten piers stand on the great hall's floor and ten pointed arches spring between them,
// each arch opening toward one of the ten towers, and so toward one of the ten great altars; from the top of every
// pier a rib climbs inward, and the ten ribs meet overhead in one gold crown. Every arch wears its own region's stone
// (the game tints it with that region's colours: game/src/altars2/regions.js) and its region's touch at its foot.
// Baked once as one bay (a pier, the arch to its right, the wall over it, the rib) and the crown; the game sets the bay
// ten times round the circle, 36 degrees apart.
// Groups: 'pier' (the pier, its base, capital, shafts and pinnacle: the Heartisle's own pale stone), 'arch' (the arch,
// its spandrel, keystone, roundels, cornice and the rib: the region's stone, its gold), 'crown' (the gold crown).
// Frame: the hall floor at y = 0, the altar's middle at x = z = 0; this bay's arch faces +z.
import { lathePart, loopPart, boxPart, blobPart, profile, tube, triplanar, noise3, fbm3, worley3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU } from '../../../props/bake/lib_props.mjs';
import { sectionPart } from '../../../edges/bake/lib_stone.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

export const C = { RP: 10.2, half: Math.PI / 10, pier: 0.62, spring: 9.0, ring: 0.9, depth: 0.6, band: 14.2, cornice: 14.8, crownY: 24.6, crownR: 1.9 };
const A = -C.half, PX = sin(A) * C.RP, PZ = cos(A) * C.RP, ZC = cos(C.half) * C.RP;            // the left pier; the arch's plane
const OPEN = sin(C.half) * C.RP - C.pier, SPAN = OPEN * 2, RISE = SPAN * sin(PI / 3), APEX = C.spring + RISE;
const parts = [];
const role = (p, r, g, extra = {}) => Object.assign(p, { role: r, group: g }, extra);
const rotA = [0, A, 0];
// ------------------------------------------------------------------ the pier: base, shaft with four shafts at its corners, capital, abacus
parts.push(role(boxPart({ name: 'pier base', half: [0.92, 0.42, 0.92], round: 7, at: [PX, 0.42, PZ], rot: rotA, texScale: 1 }), 'stone', 'pier', { minTris: { near: 300, far: 40 } }));
parts.push(role(boxPart({ name: 'pier plinth', half: [0.8, 0.12, 0.8], round: 6, at: [PX, 0.92, PZ], rot: rotA }), 'stone', 'pier', { minTris: { near: 160, far: 24 } }));
parts.push(role(boxPart({ name: 'pier', half: [C.pier, (C.spring - 1.9) / 2, C.pier], round: 9, at: [PX, 1.0 + (C.spring - 1.9) / 2, PZ], rot: rotA }), 'stone', 'pier', { pier: true, minTris: { near: 500, far: 60 } }));
for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
  const lx = sx * (C.pier + 0.02), lz = sz * (C.pier + 0.02), wx = PX + cos(A) * lx + sin(A) * lz, wz = PZ - sin(A) * lx + cos(A) * lz;
  parts.push(role(lathePart({ name: 'shaft ' + sx + sz, profile: profile([[0, 1.02], [0.2, 1.02], [0.21, 1.2, 'sharp'], [0.15, 1.32], [0.15, C.spring - 1.25], [0.21, C.spring - 1.12, 'sharp'], [0.2, C.spring - 0.98], [0, C.spring - 0.98]], 2), at: [wx, 0, wz], seed: 5 }), 'stone', 'pier', { shaft: true, minTris: { near: 200, far: 24 } }));
}
parts.push(role(lathePart({ name: 'capital', profile: profile([[0, C.spring - 1.0], [0.74, C.spring - 1.0], [0.8, C.spring - 0.88], [1.04, C.spring - 0.32], [1.08, C.spring - 0.2, 'sharp'], [1.06, C.spring - 0.12, 'sharp'], [0, C.spring - 0.12]], 2), at: [PX, 0, PZ], sx: 1, sz: 1, seed: 6, wobble: (th) => 0.06 * pow(abs(cos(th * 2)), 4) }), 'stone', 'pier', { capital: true, minTris: { near: 420, far: 50 } }));
parts.push(role(boxPart({ name: 'abacus', half: [1.12, 0.07, 1.12], round: 8, at: [PX, C.spring - 0.06, PZ], rot: rotA }), 'stone', 'pier', { minTris: { near: 120, far: 20 } }));
// the pier carried on up behind the spandrels to the cornice, and a pinnacle over it
parts.push(role(boxPart({ name: 'pier upper', half: [C.pier * 0.92, (C.cornice - C.spring) / 2, C.pier * 0.92], round: 9, at: [PX, C.spring + (C.cornice - C.spring) / 2, PZ], rot: rotA }), 'stone', 'pier', { minTris: { near: 260, far: 30 } }));
parts.push(role(lathePart({ name: 'pinnacle', profile: profile([[0, C.cornice + 0.4], [0.62, C.cornice + 0.4], [0.62, C.cornice + 1.1, 'sharp'], [0.48, C.cornice + 1.2], [0.08, C.cornice + 3.4], [0.16, C.cornice + 3.55], [0.12, C.cornice + 3.75], [0, C.cornice + 3.8]], 2), at: [PX * 1.02, 0, PZ * 1.02], seed: 7, wobble: (th) => 0.12 * pow(abs(cos(th * 4)), 6) }), 'stone', 'pier', { pinnacle: true, minTris: { near: 300, far: 30 } }));
// ------------------------------------------------------------------ the arch: two arcs, each centred on the other springing
const ringSec = a => { const B = C.ring / 2 / C.depth, c = abs(cos(a)), d = abs(sin(a)) / B; return 1 / pow(pow(c, 6) + pow(d, 6), 1 / 6); };
for (const s of [-1, 1]) {
  const cx = -s * OPEN, r = SPAN + C.ring / 2, a0 = s < 0 ? PI : 0, a1 = Math.acos(clamp(-cx / r, -1, 1)), pts = [];
  for (let i = 0; i <= 14; i++) { const a = a0 + (a1 - a0) * i / 14; pts.push([cx + cos(a) * r, C.spring + sin(a) * r, ZC]); }
  pts[0][1] -= 0.2;
  parts.push(role(tube({ name: 'arch ' + (s < 0 ? 'left' : 'right'), points: pts, up: [0, 0, 1], radius: () => C.depth, ends: [0.2, 0.2], seed: 11 + s, section: ringSec }), 'stone', 'arch', { arch: s, minTris: { near: 700, far: 70 } }));
}
// the spandrel wall over the arch, its underside cut along the arch, up to the cornice
for (const s of [-1, 1]) {
  const yb = C.spring + RISE * 0.42, k = (APEX - yb) / OPEN;
  const p = sectionPart({ name: 'spandrel ' + (s < 0 ? 'left' : 'right'), x0: s < 0 ? -OPEN - 0.5 : 0, x1: s < 0 ? 0 : OPEN + 0.5, yb, yt: C.band, t: C.depth - 0.08, rt: 0.02, rb: 0.02, batter: 0, warp: 0.004, seed: 21 + s, at: [0, 0, ZC],
    cuts: [{ N: nrm([s < 0 ? -k : k, -1, 0]), c: [s < 0 ? -OPEN : OPEN, yb + 0.06, 0] }] });
  parts.push(role(p, 'stone', 'arch', { spandrel: s, minTris: { near: 260, far: 30 } }));
  // a roundel on each spandrel: the left a ten-pointed star, the right the crescent moon, in gold
  parts.push(role(lathePart({ name: 'roundel ' + (s < 0 ? 'star' : 'moon'), profile: profile([[0, -0.08], [0.62, -0.08], [0.66, 0.0, 'sharp'], [0.62, 0.07], [0.5, 0.09], [0, 0.1]], 2), rot: [PI / 2, 0, 0], at: [s * 2.05, C.spring + RISE * 0.86, ZC + C.depth - 0.06], seed: 31 + s }), 'roundel', 'arch', { emblem: s < 0 ? 'star' : 'moon', minTris: { near: 240, far: 20 } }));
}
// the keystone: a boss at the crown of the arch, the ten-pointed star cut in it (it glows when the altar is lit)
parts.push(role(blobPart({ name: 'keystone', radius: d => 1 / sqrt((d[0] / 0.46) ** 2 + (d[1] / 0.6) ** 2 + (d[2] / 0.66) ** 2), at: [0, APEX + 0.22, ZC + 0.12], seed: 41 }), 'keystone', 'arch', { minTris: { near: 360, far: 30 } }));
// the cornice: a moulded band over the spandrels with the moon's phases cut along it
parts.push(role(sectionPart({ name: 'cornice', x0: -OPEN - C.pier - 0.6, x1: OPEN + C.pier + 0.6, yb: C.band - 0.05, yt: C.cornice, t: C.depth + 0.08, rt: 0.08, rb: 0.05, batter: -0.15, warp: 0.003, seed: 51, at: [0, 0, ZC],
  tilt: [[-0.32, 0], [0.32, 0]] }), 'cornice', 'arch', { minTris: { near: 300, far: 30 } }));
// the rib: from the top of the left pier, in and up to the crown
{ const d = [sin(A), cos(A)], R0 = C.RP - 0.1, pts = [[d[0] * R0, C.cornice - 0.3, d[1] * R0], [d[0] * R0 * 0.93, C.cornice + 2.6, d[1] * R0 * 0.93], [d[0] * R0 * 0.74, C.cornice + 6.0, d[1] * R0 * 0.74], [d[0] * R0 * 0.48, C.crownY - 1.6, d[1] * R0 * 0.48], [d[0] * (C.crownR + 0.25), C.crownY - 0.1, d[1] * (C.crownR + 0.25)]];
  parts.push(role(tube({ name: 'rib', points: pts, up: [d[0], 0, d[1]], radius: t => 0.46 - 0.12 * t, ends: [0.3, 0.4], seed: 61, section: a => { const c = abs(cos(a)), e = abs(sin(a)) / 0.62; return 1 / pow(pow(c, 5) + pow(e, 5), 1 / 5); } }), 'rib', 'pier', { minTris: { near: 600, far: 60 } })); }   // (the ribs in the Heartisle's own pale stone: they gather the ten regions into one crown)
// ------------------------------------------------------------------ the crown: a gold ring, ten points, a finial above and a pendant below
parts.push(role(loopPart({ name: 'crown ring', R: C.crownR, w: 0.3, h: 0.46, round: 5, at: [0, C.crownY, 0], seed: 71 }), 'gold', 'crown', { minTris: { near: 600, far: 60 } }));
for (let k = 0; k < 10; k++) { const a = (k + 0.5) * TAU / 10; parts.push(role(lathePart({ name: 'crown point ' + (k + 1), profile: profile([[0, 0], [0.16, 0], [0.12, 0.25], [0.03, 0.95], [0, 1.0]], 1), at: [sin(a) * C.crownR, C.crownY + 0.4, cos(a) * C.crownR], seed: 72 + k }), 'gold', 'crown', { minTris: { near: 60, far: 8 } })); }
parts.push(role(lathePart({ name: 'finial', profile: profile([[0, C.crownY - 0.2], [0.5, C.crownY - 0.2], [0.42, C.crownY + 0.5], [0.2, C.crownY + 0.9], [0.34, C.crownY + 1.3, 'sharp'], [0.16, C.crownY + 1.55], [0.1, C.crownY + 3.6], [0.26, C.crownY + 3.85], [0.1, C.crownY + 4.1], [0.02, C.crownY + 5.0], [0, C.crownY + 5.05]], 2), at: [0, 0, 0], seed: 82 }), 'gold', 'crown', { minTris: { near: 500, far: 40 } }));
parts.push(role(lathePart({ name: 'pendant', profile: profile([[0, C.crownY - 2.6], [0.12, C.crownY - 2.5], [0.42, C.crownY - 1.9], [0.5, C.crownY - 1.4, 'sharp'], [0.3, C.crownY - 1.1], [0.5, C.crownY - 0.6], [0.56, C.crownY - 0.25], [0, C.crownY - 0.2]], 2), at: [0, 0, 0], seed: 83, wobble: th => 0.18 * pow(abs(cos(th * 5)), 8) }), 'gold', 'crown', { minTris: { near: 400, far: 40 } }));
parts.forEach((p, i) => { p.index = i; });
function nrm(v) { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

// ------------------------------------------------------------------ carving and paint
const W1 = {}, W2 = {};
const STAR = (a) => { const q = ((a / TAU * 10) % 1 + 1) % 1; return abs(q - 0.5) * 2; };
function starMask(x, y, R) { const r = hypot(x, y), a = atan2(y, x), e = R * lerp(0.45, 1, pow(STAR(a + PI / 10), 1.3)); return sst(e + 0.012, e - 0.012, r); }
function moonMask(x, y, R) { const a = hypot(x, y), b = hypot(x - R * 0.42, y + R * 0.12); return sst(R + 0.01, R - 0.01, a) * sst(R * 0.78 - 0.01, R * 0.78 + 0.01, b); }
// courses on the pier and the walls; voussoirs round the arch; along the rib, joints every 0.9 m
function joints(p, part, u, v) {
  if (part.role === 'gold' || part.role === 'roundel' || part.role === 'keystone') return 1;
  if (part.curve) { const at = part.at(u, v), s = at.s; return min(1, abs(((s / (part.role === 'rib' ? 0.92 : 0.58)) % 1 + 1) % 1 - 0.5) * 2 / 0.06); }
  const y = p[1], c = ((y / 0.62) % 1 + 1) % 1, ln = (Math.floor(y / 0.62) % 2 ? 0.45 : 0) + (p[0] * cos(A) - p[2] * sin(A) + p[2] * 0.3) / 0.95, d = ((ln % 1) + 1) % 1;
  return min(abs(c - 0.5) * 2 / 0.05, abs(d - 0.5) * 2 / 0.045 + (part.shaft ? 9 : 0), 1);
}
// the inlays in gold: a line round the arch's face, a line under the rib, the cornice's moons, the roundels and keystone
function gold(p, n, part, u, v) {
  if (part.role === 'gold') return 1;
  if (part.role === 'roundel') { const L = part.local(p[0], p[1], p[2]); if (L[1] < 0.06) return 0; const r = hypot(L[0], L[2]); return max(sst(0.6, 0.57, r) * sst(0.54, 0.57, r), part.emblem === 'star' ? starMask(L[0], L[2], 0.42) : moonMask(L[0], L[2], 0.4)); }
  if (part.role === 'keystone') { const x = p[0], y = p[1] - (APEX + 0.22); return n[2] > 0.5 ? starMask(x, y, 0.34) : 0; }
  if (part.curve && part.role === 'stone') { if (n[2] < 0.5) return 0; const at = part.at(u, v), q = [p[0] - at.c[0], p[1] - at.c[1], p[2] - at.c[2]], off = abs(q[0] * at.B[0] + q[1] * at.B[1] + q[2] * at.B[2]), h = C.ring / 2;
    return sst(h - 0.13, h - 0.1, off) * sst(h - 0.02, h - 0.05, off); }   // a gold line just inside each edge of the arch's face
  if (part.role === 'cornice' && n[2] > 0.5 && p[1] > C.band + 0.12 && p[1] < C.cornice - 0.1) { const s = p[0], k = Math.round(s / 0.82), cx = k * 0.82, cy = (C.band + C.cornice) / 2, ph = ((k % 8) + 8) % 8;
    const r = hypot(s - cx, p[1] - cy), disc = sst(0.2, 0.18, r), sh = hypot(s - cx - 0.2 * cos(ph * PI / 4), p[1] - cy) ; return disc * (ph === 0 ? 1 : sst(0.17, 0.2, sh)); }
  return 0;
}
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return 0;
  let d = 0.0012 * fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 3) + 0.0006 * noise3(p[0] * 120, p[1] * 120, p[2] * 120);
  if (part.role !== 'gold') { const j = joints(p, part, u, v); d -= 0.006 * (1 - sst(0.0, 1.0, j)); }
  const g = gold(p, n, part, u, v); d -= 0.0035 * g * (part.role === 'gold' ? 0 : 1);
  if (part.role === 'keystone') { const x = p[0], y = p[1] - (APEX + 0.22); d += 0.03 * starMask(x, y, 0.34) * (n[2] > 0.5 ? 1 : 0); }
  if (part.role === 'roundel') { const L = part.local(p[0], p[1], p[2]); if (L[1] > 0.06) d += 0.012 * (part.emblem === 'star' ? starMask(L[0], L[2], 0.42) : moonMask(L[0], L[2], 0.4)); }
  if (part.role === 'gold') d += 0.0015 * sst(0.55, 0.8, noise3(p[0] * 60, p[1] * 60, p[2] * 60));
  // wear on every edge and a few old chips (the stone is as old as the keep, kept by the First Coven: less ruined)
  worley3(p[0] / 0.35, p[1] / 0.35, p[2] / 0.35, W1, 3 + part.index);
  if (part.role !== 'gold' && W1.f1 < 0.14 && hashi(W1.id * 1e6, 7) < 0.2) d -= 0.01 * sst(0.14, 0.0, W1.f1);
  return d;
}
const STONE = lin('#c9c4cc'), STONED = lin('#7a7480'), GOLD = lin('#d8aa48'), GOLDD = lin('#6a4a14'), MOSS = lin('#4a6a3a');
function paint(s, T) {
  const { p, n, part } = s, u = s.u, v = s.v;
  if (part.role === 'gold') { const g = sst(0.1, 0.7, fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 3) + s.cav * 0.8); return { col: mix3(GOLD, GOLDD, g * 0.6).map(x => x * 0.62), metal: 0.95, glow: 0.35 * (1 - g) }; }
  const grain = 0.86 + 0.28 * (triplanar(T.ashlar, p, n, 1.6)[1] / (T.ashlar.mean[1] || 0.2) - 1) * 0.5 + 0.1 * fbm3(p[0] * 2, p[1] * 2, p[2] * 2, 3);
  let c = mix3(STONE, STONED, sst(0.2, 0.9, s.cav * 0.9 + s.crev * 0.6 + 0.25 * (1 - s.ao))).map(x => x * grain);
  const j = joints(p, part, u, v); c = c.map(x => x * (0.55 + 0.45 * sst(0.0, 1.0, j)));
  // rain and age: darker down the sheltered faces, lighter on the tops; a little moss low on the piers
  c = c.map(x => x * (0.82 + 0.18 * sst(-0.3, 0.8, n[1])) * (1 - 0.25 * sst(0.5, 0.8, noise3(p[0] * 0.8, p[1] * 0.25, p[2] * 0.8))));
  if (part.group === 'pier' && p[1] < 1.6) c = mix3(c, MOSS.map(x => x * 0.4), 0.5 * sst(1.6, 0.2, p[1]) * sst(0.45, 0.7, fbm3(p[0] * 3, p[1] * 3, p[2] * 3, 3) + 0.4));
  const g = gold(p, n, part, u, v);
  if (g > 0.01) { c = mix3(c, mix3(GOLD, GOLDD, 0.3 * s.cav).map(x => x * 0.6), g); }
  return { col: c.map(x => x * 0.5), metal: g * 0.95, glow: g * (part.role === 'keystone' ? 1 : 0.65) };
}

export default {
  title: 'The greatest altar\'s canopy (one bay and the crown)',
  scale: 0.6, atlas: 2048,
  maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, metal: 1024, glow: 1024 },
  budget: { near: 7200, far: 1100 },
  uvTol: { near: 0.03, far: 0.12 }, maxEdge: { near: 1.2, far: 4 },
  source: 3.2e6, voxel: 0.05, aoReach: 2.5,
  photos: { ashlar: 'shared_stone_ashlar' },
  groups: { pier: { pivot: [0, 0, 0] }, arch: { pivot: [0, 0, 0] }, crown: { pivot: [0, 0, 0] } },
  parts, displace, paint,
};
export const BAY = { OPEN, SPAN, RISE, APEX, ZC, PX, PZ };
