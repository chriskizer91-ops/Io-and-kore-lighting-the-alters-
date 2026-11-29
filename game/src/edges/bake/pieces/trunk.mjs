// The ancient trunk (wall kit piece `trunk`): the Heartwood's walls (chapter IV), trunks shoulder to shoulder. A
// colossal column about 7 m across and 44 m tall, fluted and leaning a little, flared at its foot into six plank
// buttress roots that run out 8 to 9 m and down into the ground; bark in deep ridges and plates (Chris's "Ancient
// elder bark" photo), moss over the roots and the foot, pale lichen higher up; four great limbs into a dark crown
// high above (kept simple: it is seen from far below, through mist).
// Ground at y = 0. Round, so any side faces the middle.
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, TAU } from '../lib.mjs';
import { columnPart, tubePart, alongPhoto, barkRelief, norm } from '../lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot } = Math;

const R = rng(777), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const angd = (a, b) => { let d = ((a - b) % TAU + TAU) % TAU; return d > PI ? d - TAU : d; };
const HIGH = 14; // above this the trunk gets less texture and less source detail (it is seen from far below)
const TOP = 44;

// ---------------------------------------------------------------- the roots' directions, shared with the trunk's flare
const ROOTS = Array.from({ length: 6 }, (_, k) => ({ a: k / 6 * TAU + (R() - 0.5) * 0.6, reach: 7.5 + R() * 2.2, h: 2.4 + R() * 1.4 }));
const lean = y => [0.012 * y + 0.0004 * y * y, -0.006 * y + 0.0002 * y * y];
const trunkR = (a, y) => {
  const base = 3.3 - 0.95 * sst(0, TOP, y) + 0.9 * pow(1 - sst(-1, 7, y), 2);
  const lobes = 1 + 0.07 * cos(a * 5 + 0.7 + 0.03 * y) + 0.05 * noise3(cos(a) * 2, sin(a) * 2, y * 0.08);
  let flare = 0; for (const r of ROOTS) flare += pow(max(0, cos(angd(a, r.a))), 10) * r.h * 0.55 * pow(1 - sst(-1, 7.5, y), 1.6); // the roots' flare grows out of the trunk
  return base * lobes + flare;
};
const TRUNK = columnPart({ name: 'trunk', radius: trunkR, lean, top: a => TOP, topIn: (a, q) => TOP + 1.2 * sin(q * PI / 2), bottom: 3, seed: 1, weight: p => p[1] < -0.3 ? 0.33 : p[1] > HIGH ? 0.42 : 1 });
parts.push(role(TRUNK, 'trunk', { minTris: { near: 600, far: 140 } }));

// ---------------------------------------------------------------- buttress roots: planks, tall at the trunk, running out and down
ROOTS.forEach((r, k) => {
  const d = [cos(r.a), 0, -sin(r.a)], side = [-d[2], 0, d[0]], wob = (R() - 0.5) * 1.2;
  const P = (dist, y, s = 0) => [d[0] * dist + side[0] * s, y, d[2] * dist + side[2] * s];
  const pts = [P(1.2, 2.6), P(3.4, 1.6, wob * 0.2), P(5.3, 0.55, wob * 0.6), P(r.reach * 0.88, -0.05, wob), P(r.reach, -0.5, wob * 1.1)];
  const hv = t => 0.3 + r.h * pow(1 - t, 1.25), hw = t => 0.22 + 0.55 * (1 - t);
  parts.push(role(tubePart({ name: `root ${k + 1}`, points: pts, radius: hw, section: (a, t) => { const c = abs(cos(a)) * hw(t) / hv(t), s2 = abs(sin(a)); return 1 / pow(pow(c, 2.4) + pow(s2, 2.4), 1 / 2.4); }, seed: 20 + k }), 'root', { minTris: { near: 140, far: 26 } }));
});

// ---------------------------------------------------------------- great limbs into the crown
const crownAt = [lean(TOP)[0], 0, lean(TOP)[1]];
for (let k = 0; k < 4; k++) {
  const a = k / 4 * TAU + 0.4 + (R() - 0.5) * 0.5, y0 = 31 + R() * 6, d = [cos(a), 0, -sin(a)], L = 9 + R() * 3, r0 = 0.95 + R() * 0.3;
  const c0 = [crownAt[0] * y0 / TOP + d[0] * 1.2, y0, crownAt[2] * y0 / TOP + d[2] * 1.2];
  const pts = [c0, [c0[0] + d[0] * L * 0.35, y0 + L * 0.45, c0[2] + d[2] * L * 0.35], [c0[0] + d[0] * L * 0.7, y0 + L * 0.75, c0[2] + d[2] * L * 0.7], [c0[0] + d[0] * L, y0 + L * 0.85, c0[2] + d[2] * L]];
  parts.push(role(tubePart({ name: `limb ${k + 1}`, points: pts, radius: t => r0 * (1 - 0.55 * t), ends: ['round', 'round'], seed: 40 + k, texScale: 0.6 }), 'limb', { minTris: { near: 60, far: 14 } }));
}
// ---------------------------------------------------------------- the crown: dark masses of leaves (a third of the texture per metre)
[[0, 47, 0, 7, 11, 9.5], [6, 44, 3, 5, 8, 7], [-5, 45, -4, 5, 8, 7], [2, 43, -7, 4, 7, 6]].forEach(([x, y, z, h, a, b], i) => {
  const p = radialPart({ name: `crown ${i + 1}`, at: [x + crownAt[0], y, z + crownAt[2]], height: h, sink: h * 0.6, half: [a, b], round: 2.0, taper: [0.1, 0.1], warp: 1.2, yaw: R() * TAU, seed: 60 + i });
  p.uLen *= 0.32; p.vLen *= 0.32;
  parts.push(role(p, 'crown', { minTris: { near: 90, far: 24 } }));
});

// ---------------------------------------------------------------- shape
const W1 = {}, W2 = {};
// bark: deep ridges that wander up the trunk and part round the roots, broken across into plates; finer plates and
// grain on them (x round, y along, metres)
function bark(x, y, level, seed) {
  let d = 0.17 * barkRelief(x, y, 0.42, seed) + 0.05 * barkRelief(x * 1.9 + 3, y * 1.7, 0.42, seed + 3);
  if (level === 'mid') return d;
  d += 0.035 * barkRelief(x * 4.2 + 7, y * 3.5, 0.42, seed + 5);
  worley3(x / 0.3, y / 0.7, seed, W1, 5); d -= 0.03 * (1 - sst(0, 0.06, W1.f2 - W1.f1)); // cross-breaks between the plates
  d += 0.006 * noise3(x * 30, y * 12, seed) + 0.003 * noise3(x * 80, y * 40, seed + 1);
  return d;
}
function displace(p, n, level, part, u, v) {
  if (part.role === 'crown') {
    worley3(p[0] / 2.6, p[1] / 2.2, p[2] / 2.6, W1, part.seed);
    let d = 0.9 * (0.5 - W1.f1) + 0.5 * fbm3(p[0] * 0.15, p[1] * 0.15, p[2] * 0.15, 3);
    if (level === 'mid') return d;
    worley3(p[0] / 0.5, p[1] / 0.5, p[2] / 0.5, W2, 7);
    const g0 = hashi(W2.id * 1e6, 1) - 0.5, g1 = hashi(W2.id * 1e6, 2) - 0.5, g2 = hashi(W2.id * 1e6, 3) - 0.5;
    return d + 0.3 * clamp((p[0] / 0.5 - W2.cx) * g0 + (p[1] / 0.5 - W2.cy) * g1 + (p[2] / 0.5 - W2.cz) * g2, -0.6, 0.6);
  }
  const A = part.at(u, v);
  if (part.role === 'trunk') {
    if (A.bottom) return 0;
    if (!A.side) return 0; // the top: hidden in the crown
    return bark(A.a * 3.1, A.y, level, 1) * (A.y > HIGH ? 0.8 : 1);
  }
  // roots and limbs: the bark runs along them
  if (A.cap > 0.5) return 0;
  const k = part.role === 'root' ? 0.8 : 0.6;
  return k * bark(A.a * (part.role === 'root' ? 1.4 : A.r), A.s, level, part.seed);
}

// ---------------------------------------------------------------- colour (set outright, linear: gain 1)
// the bark about 0.045 (luminance): above the valley's oak bark (0.02), as it is the biggest thing in the wood and in mist
const BARK = [0.064, 0.047, 0.036], BARKL = [0.095, 0.078, 0.064], MOSSC = [0.03, 0.068, 0.034], MOSSL = [0.05, 0.09, 0.045], LICH = [0.09, 0.094, 0.078], LEAF = [0.016, 0.042, 0.03];
const _c = [0, 0, 0], _m = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'crown') {
    triplanar(T.leaves, p, n, 4, 3, _m); const l = clamp(lum(_m) / lum(T.leaves.mean), 0.3, 1.8);
    worley3(p[0] / 0.5, p[1] / 0.5, p[2] / 0.5, W2, 7);
    return { col: LEAF.map(x => x * l * (0.7 + 0.6 * W2.id) * (1 - 0.6 * s.crev)), moss: 0 };
  }
  const A = part.at(s.u, s.v);
  const along = part.role === 'trunk' ? A.y : A.s, around = part.role === 'trunk' ? part.uLen : part.uLen;
  alongPhoto(T.bark, s.u, along, around, part.role === 'trunk' ? 1.9 : 1.2, _c);
  const l = clamp(lum(_c) / lum(T.bark.mean), 0.3, 2);
  let c = mix3(BARK, BARKL, sst(0.8, 1.5, l) * 0.6 + 0.4 * s.conv).map(x => x * (0.6 + 0.45 * l));
  c = c.map(x => x * (1 - 0.55 * s.cav) * (1 - 0.5 * s.crev)); // the furrows dark
  const y = p[1];
  // lichen in pale patches up the trunk; moss over the roots and the foot, on what faces up and in the furrows
  const li = sst(0.5, 0.65, noise3(p[0] * 0.8, p[1] * 0.4, p[2] * 0.8)) * sst(3, 8, y) * (1 - s.cav) * 0.7;
  c = mix3(c, LICH, li);
  const mn = fbm3(p[0] * 0.35, p[1] * 0.35, p[2] * 0.35, 3);
  let mo = (1 - sst(1.2, 4.5 + 2 * mn, y)) * sst(-0.25, 0.25, mn + 0.1) * (0.55 + 0.45 * sst(-0.2, 0.6, n[1]));
  mo = max(mo, sst(0.35, 0.8, n[1]) * sst(-0.3, 0.2, mn) * (1 - sst(6, 12, y)));
  mo = max(mo, s.crev * (1 - sst(2, 7, y)) * 0.8);
  triplanar(T.moss, p, [0, 1, 0], 1.8, 4, _m); const ml = clamp(lum(_m) / lum(T.moss.mean), 0.4, 1.7);
  c = mix3(c, mix3(MOSSC, MOSSL, sst(0.9, 1.4, ml)).map(x => x * ml), clamp(mo) * 0.9);
  if (part.role === 'limb') c = c.map(x => x * 0.85);
  return { col: c, moss: 0 };
}

export default {
  title: 'Ancient trunk',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 5400, far: 860 },
  maxEdge: { near: 5.0, far: 14 },
  uvTol: { near: 0.25, far: 0.6 },
  spacing: 0.03,                  // source model: 3 cm between points (the bark's ridges are 30 to 60 cm apart)
  detail: { photo: 'eldergrove_elder_bark', tile: 1.8, size: 256 }, // a fine grain for when you stand at its foot
  voxel: 0.15, aoReach: 7, aoRays: 40,
  gain: 1,
  photos: { bark: 'eldergrove_elder_bark', moss: 'thorn_moss_ground', leaves: 'wick_leaf_canopy' },
  weight: p => p.role === 'crown' ? 0.12 : p.role === 'limb' ? 0.5 : 1,
  parts, displace, paint,
};
