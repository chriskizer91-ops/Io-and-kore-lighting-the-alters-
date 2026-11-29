// The drowned thicket (wall kit piece `thicket`, kind 'drowned'): Bogmire Fen's walls (chapter III). Dead scrub
// standing in black water: grey stems in clumps, leaning, forked, their tops snapped off, a heap of drowned brash
// round their feet, and long strands of moss hanging from the branches. About 5.6 m across and 3.5 m tall as built
// (Bogmire stands it 1.8 times bigger: about 10 m across and 6 m tall). The fen's deep water reaches about 0.45 m up
// it (0.8 m in the game), so everything below that is wet and dark, with a pale scum line and green slime at the water.
// Ground at y = 0. Round, so any side faces the middle.
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, texAt, triplanar, mix3, TAU } from '../lib.mjs';
import { tubePart, alongPhoto, barkRelief, norm, cross } from '../lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow } = Math;

const WATER = 0.45; // the water line, in the model's own metres
const R = rng(31337), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------------------------------------------------------------- the heap of drowned brash round the feet
[[0, 0, 0.62, 2.1, 1.8], [1.8, -1.2, 0.55, 1.2, 1.0], [-1.7, 1.3, 0.58, 1.3, 1.1], [-1.3, -1.6, 0.5, 1.0, 0.85], [1.4, 1.6, 0.5, 0.9, 0.8]].forEach(([x, z, h, a, b], i) =>
  parts.push(role(radialPart({ name: `brash ${i + 1}`, at: [x, 0, z], height: h, sink: 0.4, half: [a, b], round: 2.0, taper: [0.2, 0.2], warp: 0.35, slant: (R() - 0.5) * 0.3, yaw: R() * TAU, seed: 40 + i }), 'brash', { minTris: { near: 60, far: 24 } })));
for (const m of parts) { const k = 0.6; m.uLen *= k; m.vLen *= k; } // brash: 0.6 of the texture per metre the wood gets

const ragged = (seed, r) => a => r * (0.35 + 1.6 * max(0, noise3(cos(a) * 1.7 + seed, sin(a) * 1.7, seed * 0.3)) + 0.9 * pow(max(0, noise3(cos(a) * 4 + seed, sin(a) * 4, 2)), 2));
// fallen sticks lying across the heap at the water, half drowned
for (let k = 0; k < 11; k++) {
  const a = R() * TAU, r = R() * 2.2, c = [cos(a) * r, WATER + 0.02 + R() * 0.2, sin(a) * r], az = R() * TAU, L = 0.9 + R() * 1.6, d = [cos(az), (R() - 0.5) * 0.35, sin(az)];
  const e0 = add3(c, d, -L / 2), e1 = add3(c, d, L / 2), m = add3(c, [(R() - 0.5) * 0.15, 0.06 + R() * 0.1, (R() - 0.5) * 0.15]), rr = 0.035 + R() * 0.04;
  parts.push(role(tubePart({ name: `stick ${k + 1}`, points: [e0, m, e1], radius: t => rr * (1 - 0.35 * t), ends: [0.3, 0.25], split: ragged(k * 5.1 + 90, rr * 0.7), seed: 200 + k, far: L > 1.8 }), 'wood', { minTris: { near: 18, far: 12 } }));
}
// ---------------------------------------------------------------- stems, forks, hanging moss
const anchors = []; let si = 0, fi = 0;
for (let c = 0; c < 7; c++) {
  const ca = c / 7 * TAU + R() * 0.6, cr = c === 0 ? 0 : 0.9 + R() * 0.9, cx = cos(ca) * cr, cz = sin(ca) * cr, n = 2 + (R() < 0.7 ? 1 : 0) + (c === 0 ? 1 : 0);
  for (let k = 0; k < n; k++) {
    // a crooked stem: each stretch bends off the last by up to about 25 degrees
    const az = R() * TAU, lean = 0.08 + R() * 0.4, L = 2.0 + R() * 1.6; let d = [cos(az) * sin(lean), cos(lean), sin(az) * sin(lean)];
    let q = [cx + (R() - 0.5) * 0.3, -0.5, cz + (R() - 0.5) * 0.3]; const pts = [q];
    for (let j = 0; j < 5; j++) { d = norm(add3(d, [(R() - 0.5) * 0.5, (R() - 0.5) * 0.15, (R() - 0.5) * 0.5])); if (d[1] < 0.45) d = norm([d[0], 0.6, d[2]]); q = add3(q, d, L / 5 * (j === 0 ? 1.1 : 1)); pts.push(q); }
    const rb = 0.06 + R() * 0.05, rt = rb * (0.35 + R() * 0.2);
    const stem = role(tubePart({ name: `stem ${++si}`, points: pts, radius: t => rb + (rt - rb) * pow(t, 0.8) + rb * 0.3 * (1 - sst(0, 0.12, t)), ends: ['round', 0.25], split: ragged(si * 7.3, rt), seed: 100 + si }), 'wood', { minTris: { near: 44, far: 16 } });
    parts.push(stem);
    const nf = 2 + (R() < 0.45 ? 1 : 0);
    for (let f = 0; f < nf; f++) { // forks: off at 30 to 60 degrees, crooked, snapped off; some with a twig
      const t = 0.3 + (f + R()) / nf * 0.55, F = stem.curve.at(t, {}), side = norm(cross(F.T, [R() - 0.5, 0, R() - 0.5])), ang = 0.5 + R() * 0.55;
      const dir = norm(add3(F.T.map(x => x * cos(ang)), side, sin(ang))), fl = 0.6 + R() * 1.1, r0 = stem.radius(t) * (0.5 + R() * 0.15), r1 = r0 * (0.4 + R() * 0.2);
      const kink = [(R() - 0.5) * 0.25 * fl, (R() - 0.3) * 0.2 * fl, (R() - 0.5) * 0.25 * fl];
      const q0 = F.c, q1 = add3(add3(q0, dir, fl * 0.5), kink), q2 = add3(add3(q0, dir, fl), [(R() - 0.5) * 0.2, -0.1 * fl, (R() - 0.5) * 0.2]);
      const fork = role(tubePart({ name: `fork ${++fi}`, points: [q0, q1, q2], radius: q => r0 + (r1 - r0) * q, ends: ['round', 0.25], split: ragged(fi * 3.1 + 50, r1), seed: 300 + fi, far: fl > 1.1 }), 'wood', { minTris: { near: 18, far: 12 } });
      parts.push(fork);
      if (R() < 0.5) { const G = fork.curve.at(0.55, {}), td = norm(add3(G.T, [R() - 0.5, 0.6, R() - 0.5])), tl = 0.3 + R() * 0.45, tr = fork.radius(0.55) * 0.45;
        parts.push(role(tubePart({ name: `twig ${fi}`, points: [G.c, add3(add3(G.c, td, tl * 0.5), [(R() - 0.5) * 0.08, 0, (R() - 0.5) * 0.08]), add3(G.c, td, tl)], radius: q => tr * (1 - 0.6 * q), ends: ['round', 0.3], seed: 400 + fi, far: false }), 'wood', { minTris: { near: 10 } })); }
      for (const q of [0.4, 0.8]) if (R() < 0.7) anchors.push(fork.curve.at(q, {}).c.slice());
    }
    for (const q of [0.55, 0.85]) if (R() < 0.5) anchors.push(stem.curve.at(q, {}).c.slice());
  }
}
let mi = 0;
for (const a of anchors) { // hanging moss: a beard from the branch, broad and flat-ish, tapering, fraying at the end
  const L = 0.4 + R() * 0.8, dx = (R() - 0.5) * 0.22, dz = (R() - 0.5) * 0.22, r0 = 0.035 + R() * 0.025, ph = R() * 6;
  if (a[1] - L < WATER + 0.1) continue; // beards that would trail in the water are left off
  const pts = [add3(a, [0, 0.03, 0]), add3(a, [dx * 0.3, -L * 0.3, dz * 0.3]), add3(a, [dx * 0.8, -L * 0.7, dz * 0.8]), add3(a, [dx, -L, dz])];
  parts.push(role(tubePart({ name: `moss ${++mi}`, points: pts, up: [cos(ph), 0, sin(ph)], radius: t => r0 * (1 - 0.7 * pow(t, 1.3)) * (1 + 0.3 * sin(t * 9 + mi)), section: a2 => 0.45 + 0.55 * abs(cos(a2)), seed: 600 + mi, far: false }), 'moss', { minTris: { near: 22 } }));
}

// ---------------------------------------------------------------- shape
const W1 = {}, W2 = {};
// the brash: sticks lying every way (sharp ridges of noise in three slants)
function sticks(p) {
  const r1 = 1 - abs(noise3(p[0] * 2.3 + p[1] * 0.6, p[1] * 1.1, p[2] * 2.3) * 2), r2 = 1 - abs(noise3(p[2] * 2.1 + 5, p[1] * 1.4 - p[0] * 0.5, p[0] * 0.9) * 2), r3 = 1 - abs(noise3(p[0] * 1.3 - p[2], p[1] * 2.6 + 2, p[2] * 1.6 + 9) * 2);
  return max(pow(r1, 5), pow(r2, 5), pow(r3, 5));
}
const peeled = (A, seed) => sst(0.15, 0.3, noise3(A.a * 0.9, A.s * 0.9, seed * 1.1)); // where the bark has fallen away
function displace(p, n, level, part, u, v) {
  if (part.role === 'brash') {
    worley3(p[0] / 0.8, p[1] / 0.6, p[2] / 0.8, W1, part.seed);
    let d = 0.22 * (0.5 - W1.f1) + 0.2 * fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 3) - 0.18 * sst(0.25, 0.6, noise3(p[0] * 0.9 + 2, p[1] * 0.9, p[2] * 0.9));
    d *= sst(-0.3, 0.3, p[1]);
    if (level === 'mid') return d;
    d += 0.1 * sticks(p) - 0.04;
    worley3(p[0] / 0.11, p[1] / 0.11, p[2] / 0.11, W2, 19);
    const g0 = hashi(W2.id * 1e6, 1) - 0.5, g1 = hashi(W2.id * 1e6, 2) - 0.5, g2 = hashi(W2.id * 1e6, 3) - 0.5;
    d += 0.05 * clamp((p[0] / 0.11 - W2.cx) * g0 + (p[1] / 0.11 - W2.cy) * g1 + (p[2] / 0.11 - W2.cz) * g2, -0.6, 0.6) + 0.006 * fbm3(p[0] * 20, p[1] * 20, p[2] * 20, 2);
    return d;
  }
  const A = part.at(u, v);
  if (part.role === 'moss') { // fraying, lumpy
    if (level === 'mid') return 0;
    return A.r * (0.4 * fbm3(p[0] * 30, p[1] * 12, p[2] * 30, 3) + 0.3 * pow(abs(noise3(p[0] * 70, p[1] * 25, p[2] * 70)), 0.5) - 0.1);
  }
  // dead wood: a slight wander; then bark in ridges and plates, fallen away in patches to bare cracked wood
  let d = 0.1 * A.r * noise3(A.s * 1.6, part.seed, 0.5);
  if (level === 'mid') return d;
  const x = A.a * A.r, pe = peeled(A, part.seed);
  d += (1 - pe) * (0.006 * barkRelief(x, A.s, 0.018, part.seed) + 0.002) - pe * 0.003;
  d -= pe * 0.0025 * pow(1 - abs(noise3(x * 55, A.s * 6, part.seed) * 2), 8); // cracks along the bare grain
  d += 0.0012 * noise3(x * 140, A.s * 40, part.seed + 2);
  return d;
}

// ---------------------------------------------------------------- colour (set outright, linear: gain 1)
// dry dead wood about 0.08 (luminance), a little under the valley's rocks (0.10); wet wood less than half that
const GREY = [0.11, 0.11, 0.102], BARE = [0.16, 0.157, 0.147], SLIME = [0.03, 0.045, 0.022], SCUM = [0.12, 0.125, 0.1], MOSSC = [0.1, 0.118, 0.082], MOSSP = [0.15, 0.162, 0.125];
const _c = [0, 0, 0], _m = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// wet below the water line (and a hand's width above it, where the wood drinks it up), a pale scum line, slime
function water(c, y, p) {
  const wob = 0.03 * noise3(p[0] * 3, 0, p[2] * 3), h = y - WATER - wob;
  const wet = 1 - sst(-0.02, 0.14, h), scum = sst(-0.05, -0.01, h) * (1 - sst(0.0, 0.035, h)), slime = sst(-0.22, -0.05, h) * (1 - sst(-0.02, 0.02, h)) * sst(-0.2, 0.3, noise3(p[0] * 4, p[1] * 4, p[2] * 4));
  c = mix3(c, [c[0] * 0.38, c[1] * 0.4, c[2] * 0.42], wet);
  c = mix3(c, SLIME, slime * 0.8);
  return mix3(c, SCUM, scum * 0.7);
}
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'brash') { // sticks pale grey over dark gaps, moss on what faces up
    triplanar(T.bark, p, n, 0.6, 3, _c);
    const l = clamp(lum(_c) / lum(T.bark.mean), 0.4, 1.6), st = sst(0.3, 0.8, sticks(p));
    let c = mix3([0.03, 0.032, 0.03], GREY.map(x => x * 0.95), st).map(x => x * l);
    c = mix3(c, [c[0] * 0.4, c[1] * 0.4, c[2] * 0.42], clamp(s.cav * 0.7 + s.crev * 0.6));
    const mo = sst(0.45, 0.8, n[1]) * sst(0.1, 0.4, fbm3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, 3)) * sst(WATER + 0.05, WATER + 0.25, p[1]);
    c = mix3(c, MOSSC.map(x => x * 0.8), mo * 0.8);
    return { col: water(c, p[1], p), moss: 0 };
  }
  const A = part.at(s.u, s.v);
  if (part.role === 'moss') {
    const t = A.t, f = 0.75 + 0.5 * noise3(p[0] * 30, p[1] * 12, p[2] * 30);
    const c = mix3(MOSSC, MOSSP, sst(0.4, 1, t) * 0.7).map(x => x * f * (1 - 0.35 * s.cav));
    return { col: c, moss: 0 };
  }
  // the bare-tree bark photo laid along the stem, greyed; bare wood paler and silvery where the bark has gone; the
  // snapped ends pale and splintered; lichen in spots; dark and slick at the water
  alongPhoto(T.bark, s.u, A.s, part.uLen, 0.3, _c);
  const l = clamp(lum(_c) / lum(T.bark.mean), 0.3, 1.8), pe = peeled(A, part.seed);
  let c = mix3(GREY, BARE, pe * 0.85).map(x => x * (0.55 + 0.45 * l * (1 - 0.5 * pe) + 0.25 * pe));
  c = mix3(c, [0.15, 0.145, 0.13], A.end === 1 ? sst(0.2, 0.7, A.cap) : 0); // the broken end
  const li = sst(0.55, 0.7, noise3(p[0] * 9, p[1] * 9, p[2] * 9)) * (1 - pe) * sst(WATER + 0.3, WATER + 0.8, p[1]);
  c = mix3(c, [0.11, 0.125, 0.095], li * 0.6);
  c = c.map(x => x * (1 - 0.5 * s.cav));
  return { col: water(c, p[1], p), moss: 0 };
}

export default {
  title: 'Thicket (drowned)',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 512 },
  budget: { near: 3800, far: 640 },
  minTris: { near: 12, far: 12 },
  maxEdge: { near: 0.8, far: 1.6 },
  uvTol: { near: 0.05, far: 0.2 },
  spacing: 0.006,                 // source model: 6 mm between points
  voxel: 0.04, aoReach: 2.2, aoRays: 36,
  gain: 1,                        // paint() sets the colours outright
  photos: { bark: 'eldergrove_dead_bark' },
  weight: p => p.role === 'brash' ? 0.3 : 1,
  parts, displace, paint,
};
