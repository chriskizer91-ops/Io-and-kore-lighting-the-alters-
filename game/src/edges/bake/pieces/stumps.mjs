// The drowned stumps (wall kit piece `stumps`): Bogmire Fen (chapter III). Three trees that died standing in the
// fen and broke off: grey fluted trunks, their tops snapped into splinters round a rotted hollow, bark fallen away in
// patches, a broken branch stub, bracket fungi; black water to about 0.8 m up them (the fen's water stands there in
// the game), wet and slimed below it, a pale scum line at it. About 4 m across, the tallest 3.6 m above its foot.
// Ground at y = 0; the stumps go 2 m below it (on the fen's bottom they stand deeper).
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, TAU } from '../lib.mjs';
import { columnPart, tubePart, alongPhoto, barkRelief } from '../lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow } = Math;

const WATER = 0.8;
const R = rng(4242), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const angd = (a, b) => { let d = ((a - b) % TAU + TAU) % TAU; return d > PI ? d - TAU : d; };

// one stump: fluted, flared at the foot, a rot hollow in its side; the top broken into splinters round a hollow
function stump(name, at, r0, H, seed, o = {}) {
  // the break: a sloping tear, two or three tall splinters and many small ones of every width
  const a0 = hashi(seed, 3) * TAU, n = 18 + (seed % 5);
  const sp = Array.from({ length: n }, (_, k) => { const tall = k < 3; return { a: hashi(k, seed) * TAU, w: tall ? 0.18 + 0.3 * hashi(k, seed, 1) : 0.06 + 0.16 * hashi(k, seed, 1), h: (tall ? 0.8 + 1.4 * hashi(k, seed, 2) : 0.08 + 0.45 * hashi(k, seed, 2)) * r0 }; });
  const top = a => H + 0.45 * r0 * cos(a - a0) + sp.reduce((s2, q) => { const t = max(0, 1 - abs(angd(a, q.a)) / q.w); return max(s2, q.h * t * t * (1.3 - 0.3 * t)); }, 0) + 0.1 * r0 * noise3(cos(a) * 6, sin(a) * 6, seed);
  const hollow = H - r0 * (0.25 + 0.3 * hashi(seed, 7));
  const topIn = (a, q) => lerp1(top(a), hollow, sst(0.0, 0.7, q)) + (1 - q) * 0.05 * r0 * noise3(cos(a) * 5, sin(a) * 5, seed + 3);
  const rotA = hashi(seed, 8) * TAU, rotY = 0.6 + 0.8 * hashi(seed, 9);
  const radius = (a, y) => {
    const flare = 1 + 0.45 * pow(1 - sst(-1.5, 1.2, y), 1.5), flute = 1 + 0.07 * cos(a * 7 + 0.4 * noise3(y * 0.4, seed, 1)) + 0.06 * noise3(cos(a) * 2.2, sin(a) * 2.2, y * 0.3 + seed);
    const rot = o.rot ? 1 - 0.3 * pow(max(0, 1 - abs(angd(a, rotA)) / 0.55), 1.5) * sst(rotY - 0.5, rotY, y) * (1 - sst(rotY + 0.6, rotY + 1.1, y)) : 1;
    return r0 * (1 - 0.08 * sst(0, H, y)) * flare * flute * rot;
  };
  const lean = y => [o.lean?.[0] * max(0, y) ** 1.3 * 0.1 || 0, o.lean?.[1] * max(0, y) ** 1.3 * 0.1 || 0];
  return role(columnPart({ name, at, radius, top, topIn, lean, bottom: 2, seed, weight: (p) => p[1] < at[1] - 0.2 ? 0.33 : 1 }), 'stump', { r0, H, hollow, minTris: { near: 120, far: 30 } });
}
const lerp1 = (a, b, t) => a + (b - a) * t;
const S1 = stump('stump, tall', [-0.9, 0, 0.35], 0.62, 3.2, 11, { rot: true, lean: [0.25, -0.1] });
const S2 = stump('stump, broad', [1.05, 0, -0.45], 0.82, 1.7, 23, { lean: [-0.1, 0.15] });
const S3 = stump('stump, small', [0.35, 0, 1.45], 0.42, 2.3, 37, { rot: true, lean: [0.05, 0.3] });
parts.push(S1, S2, S3);
// a branch stub snapped off the tall one
{ const a = 2.2, y = 2.3, p0 = [-0.9 + cos(a) * 0.3, y, 0.35 - sin(a) * 0.3], d = [cos(a), 0.45, -sin(a)];
  parts.push(role(tubePart({ name: 'branch stub', points: [p0, [p0[0] + d[0] * 0.5, p0[1] + d[1] * 0.5, p0[2] + d[2] * 0.5], [p0[0] + d[0] * 0.85, p0[1] + d[1] * 0.85 - 0.02, p0[2] + d[2] * 0.85]], radius: t => 0.13 * (1 - 0.3 * t), ends: ['round', 0.3], split: a2 => 0.06 + 0.12 * max(0, noise3(cos(a2) * 2, sin(a2) * 2, 4)), seed: 61 }), 'wood', { minTris: { near: 30, far: 0 }, far: false })); }
// bracket fungi: half shelves standing out of the bark
[[S1, 1.6, 1.4], [S1, 1.9, 1.7], [S1, 1.3, 2.0], [S3, 1.4, -0.6], [S2, 1.15, 3.6]].forEach(([S, y, a], i) => {
  const r = S.radius(a, y) * 0.92, f = S.foot, c = [f[0] + cos(a) * r, y, f[2] - sin(a) * r];
  parts.push(role(radialPart({ name: `fungus ${i + 1}`, at: c, height: 0.07 + 0.03 * hashi(i, 5), sink: 0.03, half: [0.2 + 0.08 * hashi(i, 6), 0.13], round: 2.2, taper: [0.25, 0.25], warp: 0.02, yaw: a, seed: 70 + i }), 'fungus', { minTris: { near: 16 }, far: false }));
});

// ---------------------------------------------------------------- shape
const W1 = {};
const peeled = (x, y, seed) => sst(0.05, 0.2, noise3(x * 0.8, y * 0.45, seed * 1.3)); // bark fallen away (x round, y up, metres)
function displace(p, n, level, part, u, v) {
  if (part.role === 'fungus') { if (level === 'mid') return 0; return 0.004 * sin(part.local(p[0], p[1], p[2])[0] * 90) + 0.002 * noise3(p[0] * 60, p[1] * 60, p[2] * 60); } // growth rings
  if (part.role === 'wood') { const A = part.at(u, v); if (level === 'mid') return 0; return 0.008 * barkRelief(A.a * A.r, A.s, 0.025, 5) * (1 - A.cap); }
  const A = part.at(u, v), x = A.a * part.r0;
  if (A.bottom) return 0;
  let d = 0.025 * fbm3(cos(A.a) * 2, sin(A.a) * 2, A.y * 0.7 + part.seed, 2);
  if (A.side) { const sk = pow(1 - abs(noise3(cos(A.a) * 3.2 + part.seed, sin(A.a) * 3.2, A.y * 0.18) * 2), 14); d -= 0.06 * sk * sst(-0.5, 0.5, A.y); } // long splits down the trunk
  if (!A.side) { // the broken top: splinters along the grain, the hollow's punky wood
    d += 0.05 * part.r0 * fbm3(p[0] * 4, p[1] * 2, p[2] * 4, 3);
    if (level === 'mid') return d;
    return d + 0.02 * pow(1 - abs(noise3(cos(A.a) * 14, A.q * 3, part.seed) * 2), 4) - 0.012 * sst(0.3, 0.8, A.q) * worleyPits(p);
  }
  if (level === 'mid') return d;
  const pe = peeled(x, A.y, part.seed);
  d += (1 - pe) * (0.016 * barkRelief(x, A.y, 0.045, part.seed) + 0.006) - pe * 0.004;
  d -= pe * 0.004 * pow(1 - abs(noise3(x * 30, A.y * 3, part.seed) * 2), 8); // cracks along the bare grain
  d += 0.0015 * noise3(x * 120, A.y * 30, part.seed + 2);
  return d;
}
function worleyPits(p) { worley3(p[0] / 0.05, p[1] / 0.05, p[2] / 0.05, W1, 9); return sst(0.6, 0.2, W1.f1); }

// ---------------------------------------------------------------- colour (set outright, linear: gain 1)
const GREY = [0.08, 0.079, 0.073], BARE = [0.15, 0.145, 0.132], PUNK = [0.07, 0.042, 0.03], SPLINT = [0.15, 0.142, 0.125], SLIME = [0.028, 0.042, 0.02], SCUM = [0.13, 0.13, 0.105];
const MOSSC = [0.035, 0.07, 0.035], FUNG = [0.11, 0.075, 0.045], FUNGE = [0.19, 0.16, 0.12];
const _c = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function water(c, y, p) {
  const wob = 0.025 * noise3(p[0] * 3, 0, p[2] * 3), h = y - WATER - wob;
  const wet = 1 - sst(-0.02, 0.3, h), scum = sst(-0.06, -0.015, h) * (1 - sst(0.0, 0.04, h)), slime = sst(-0.35, -0.06, h) * (1 - sst(-0.03, 0.02, h)) * sst(-0.25, 0.3, noise3(p[0] * 3, p[1] * 3, p[2] * 3));
  c = mix3(c, [c[0] * 0.34, c[1] * 0.36, c[2] * 0.38], wet);
  c = mix3(c, SLIME, slime * 0.85);
  return mix3(c, SCUM, scum * 0.75);
}
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'fungus') { const L = part.local(p[0], p[1], p[2]), e = sst(0.6, 0.95, Math.hypot(L[0] / part.o.half[0], L[2] / part.o.half[1])); return { col: mix3(FUNG, FUNGE, e).map(x => x * (n[1] < -0.3 ? 0.6 : 1)), moss: 0 }; }
  if (part.role === 'wood') { const A = part.at(s.u, s.v); alongPhoto(T.bark, s.u, A.s, part.uLen, 0.3, _c); const l = clamp(lum(_c) / lum(T.bark.mean), 0.3, 1.8);
    return { col: mix3(GREY.map(x => x * (0.6 + 0.4 * l)), SPLINT, A.end === 1 ? sst(0.2, 0.7, A.cap) : 0), moss: 0 }; }
  const A = part.at(s.u, s.v), x = A.a * part.r0;
  if (!A.side) { // the top: pale splinters at the rim, red-brown punky rot in the hollow, a little moss
    const q = A.q, l = 0.8 + 0.4 * noise3(p[0] * 20, p[1] * 8, p[2] * 20);
    let c = mix3(SPLINT, PUNK, sst(0.15, 0.55, q)).map(x2 => x2 * l * (1 - 0.5 * s.cav));
    c = mix3(c, MOSSC, sst(0.5, 0.8, n[1]) * sst(0.1, 0.3, fbm3(p[0] * 3, p[1] * 3, p[2] * 3, 2)) * 0.8 * (1 - q));
    return { col: c, moss: 0 };
  }
  // the side: the bare-tree bark photo laid round the stump (its grain upright), greyed; bare wood paler and silvery
  alongPhoto(T.bark, s.u, A.y, part.uLen, 0.5, _c);
  const l = clamp(lum(_c) / lum(T.bark.mean), 0.3, 1.8), pe = peeled(x, A.y, part.seed);
  let c = mix3(GREY, BARE, pe * 0.85).map(x2 => x2 * (0.55 + 0.45 * l * (1 - 0.5 * pe) + 0.25 * pe));
  c = c.map(x2 => x2 * (1 - 0.5 * s.cav) * (1 - 0.3 * s.crev));
  const mo = sst(0.15, 0.35, fbm3(p[0] * 1.5, p[1] * 1.5, p[2] * 1.5, 3)) * sst(WATER + 0.2, WATER + 0.5, p[1]) * (1 - sst(WATER + 0.9, WATER + 1.6, p[1])) * (1 - pe);
  c = mix3(c, MOSSC, mo * 0.7); // a band of moss above the wet
  return { col: water(c, p[1], p), moss: 0 };
}

export default {
  title: 'Drowned stumps',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1500, far: 300 },
  minTris: { near: 12, far: 12 },
  maxEdge: { near: 1.0, far: 3 },
  uvTol: { near: 0.06, far: 0.25 },
  spacing: 0.008,
  voxel: 0.05, aoReach: 2.5, aoRays: 36,
  gain: 1,
  photos: { bark: 'eldergrove_dead_bark' },
  parts, displace, paint,
};
