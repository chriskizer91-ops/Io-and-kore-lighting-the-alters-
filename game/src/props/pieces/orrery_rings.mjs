// The three ice-sheathed orrery rings (Frostcrown Peaks, chapter VIII: the Rite of the Frozen Rings,
// docs/lore/3-places.md): thaw the orrery's three rings in the right order; each one thawed lets the next turn (like
// the Star Orrery, with ice). It stands in the ruined observatory's dome, open to the sky.
// A ten-sided granite plinth under snow and rime, a frosted silver column, and three nested rings: the outer one
// stands upright and turns about the column's axis; the middle one, pinned inside it, tips about x; the inner one,
// pinned inside that, rolls about z, carrying a small silver moon with the star on it. Every ring is cased in a
// sheath of blue ice with icicles hanging from it (Frostcrown's touch: blue ice, frosted silver, rime, white
// heather). The ice is its own group, so the rig can melt it away.
// Moving parts: 'outer', 'middle', 'inner' (the rings, all turning about the orrery's middle: the rig nests their
// turns), 'ice1', 'ice2', 'ice3' (the sheaths, see-through: the rig thaws them). Ground at y = 0.
import { lathePart, loopPart, boxPart, blobPart, profile, tube, triplanar, noise3, fbm3, worley3, hashi, rng, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
export const C = [0, 1.62, 0]; // the orrery's middle
const RO = 0.76, RM = 0.62, RI = 0.48, PT = 0.32; // ring radii; the plinth's top

// ---------------------------------------------------------------- plinth (ten-sided), snow on it, the column
const dec = th => { const k = TAU / 10, a = ((th % k) + k) % k - k / 2; return 1 / cos(a) * 0.985 + 0.015; };
parts.push(role(lathePart({ name: 'plinth', profile: profile([[0, -0.1], [0.82, -0.1], [0.84, 0.02], [0.8, PT - 0.04], [0.76, PT], [0, PT + 0.001]], 2), wobble: (th) => dec(th) - 1, seed: 3, texScale: 0.8 }), 'granite', { minTris: { near: 600, far: 100 } }));
parts.push(role(lathePart({ name: 'snow cap', profile: profile([[0, PT - 0.02], [0.7, PT - 0.02], [0.74, PT + 0.02], [0.6, PT + 0.05], [0.2, PT + 0.07], [0, PT + 0.075]], 2), wobble: (th, s) => (dec(th) - 1) + 0.06 * noise3(cos(th) * 2, sin(th) * 2, 1) * s, seed: 4, texScale: 0.8 }), 'snow', { minTris: { near: 300, far: 50 } }));
const COLTOP = C[1] - RO - 0.035;
parts.push(role(lathePart({ name: 'column', profile: profile([[0, PT], [0.17, PT], [0.17, PT + 0.05], [0.11, PT + 0.1], [0.07, PT + 0.18], [0.055, COLTOP - 0.16], [0.08, COLTOP - 0.12], [0.08, COLTOP - 0.09], [0.055, COLTOP - 0.07], [0.05, COLTOP], [0, COLTOP + 0.001]], 2), seed: 5, texScale: 1.2 }), 'silver', { minTris: { near: 380, far: 60 } }));
parts.push(role(lathePart({ name: 'bearing', profile: profile([[0, COLTOP - 0.005], [0.035, COLTOP - 0.005], [0.03, COLTOP + 0.04], [0, COLTOP + 0.045]], 1), seed: 6 }), 'silver', { minTris: { near: 60, far: 12 } }));

// ---------------------------------------------------------------- the rings: section 3 cm deep, 2 cm wide, engraved with ten stars
const ring = (name, R, rot, group) => role(loopPart({ name, R, w: 0.012, h: 0.022, round: 5, rot, at: C, seed: 10 + R * 10 }), 'silver', { group, R, texScale: 1.3, minTris: { near: 360, far: 60 } });
parts.push(ring('outer ring', RO, [PI / 2, 0, 0], 'outer'));   // upright, in the x-y plane: turns about y
parts.push(ring('middle ring', RM, [0, 0, 0], 'middle'));       // level, in the x-z plane: tips about x
parts.push(ring('inner ring', RI, [0, 0, PI / 2], 'inner'));    // upright, in the y-z plane: rolls about z
// the pins: outer to the column (below) and a finial (above); outer to middle (along x); middle to inner (along z)
parts.push(role(lathePart({ name: 'outer foot', profile: profile([[0, -0.02], [0.022, -0.02], [0.018, 0.04], [0, 0.045]], 1), at: [0, C[1] - RO - 0.035, 0], seed: 20 }), 'silver', { group: 'outer', minTris: { near: 50, far: 10 } }));
parts.push(role(lathePart({ name: 'outer finial', profile: profile([[0, 0], [0.02, 0], [0.028, 0.03], [0.012, 0.06], [0.018, 0.08], [0, 0.11]], 2), at: [0, C[1] + RO + 0.015, 0], seed: 21 }), 'silver', { group: 'outer', minTris: { near: 60, far: 10 } }));
for (const s of [-1, 1]) parts.push(role(lathePart({ name: 'pin x ' + s, profile: profile([[0, RM + 0.005], [0.011, RM + 0.005], [0.011, RO - 0.005], [0.016, RO - 0.004], [0.016, RO + 0.02], [0, RO + 0.022]], 1), rot: [0, 0, -s * PI / 2], at: C, seed: 22 + s }), 'silver', { group: 'outer', minTris: { near: 60, far: 10 } }));
for (const s of [-1, 1]) parts.push(role(lathePart({ name: 'pin z ' + s, profile: profile([[0, RI + 0.005], [0.01, RI + 0.005], [0.01, RM - 0.005], [0.014, RM - 0.004], [0.014, RM + 0.018], [0, RM + 0.02]], 1), rot: [s * PI / 2, 0, 0], at: C, seed: 25 + s }), 'silver', { group: 'middle', minTris: { near: 60, far: 10 } }));
// the moon, held in the inner ring by two rods along y
parts.push(role(blobPart({ name: 'moon', radius: () => 0.1, at: C, seed: 30, texScale: 2 }), 'moon', { group: 'inner', minTris: { near: 200, far: 30 } }));
for (const s of [-1, 1]) parts.push(role(tube({ name: 'moon rod ' + s, points: [[0, C[1] + s * 0.09, 0], [0, C[1] + s * (RI + 0.1) / 2, 0], [0, C[1] + s * (RI - 0.005), 0]], radius: () => 0.008, seed: 31 + s }), 'silver', { group: 'inner', minTris: { near: 40, far: 8 } }));

// ---------------------------------------------------------------- the ice: a lumpy sheath on each ring, icicles hanging from its lower side
const R0 = rng(5);
function ice(ringName, R, rot, group, seed) {
  const sheath = loopPart({ name: ringName + ' ice', R, w: 0.032, h: 0.045, round: 2.6, rot, at: C, seed, bump: (phi, a) => 0.012 * fbm3(cos(phi) * 4, sin(phi) * 4, a + seed, 3) + 0.008 * noise3(phi * 9, a * 2, seed) });
  parts.push(role(sheath, 'ice', { group, minTris: { near: 520, far: 80 } }));
  // icicles: from the ring's points that face down, hanging straight down (in the rest pose)
  const P = (phi) => sheath.place(cos(phi) * R, 0, sin(phi) * R);
  let made = 0;
  for (let k = 0; k < 40 && made < 9; k++) { const phi = R0() * TAU, p = P(phi); if (p[1] > C[1] - R * 0.25 && ringName !== 'middle ring') continue; const L = 0.06 + 0.16 * pow(R0(), 1.5);
    parts.push(role(tube({ name: `${ringName} icicle ${made + 1}`, points: [[p[0], p[1] - 0.02, p[2]], [p[0] + 0.004, p[1] - 0.02 - L * 0.5, p[2]], [p[0] + 0.006, p[1] - 0.02 - L, p[2] + 0.003]], radius: t => 0.016 * pow(1 - t, 1.2) + 0.0015, ends: ['round', 'round'], seed: seed + k }), 'ice', { group, minTris: { near: 30, far: 0 }, far: false })); made++; }
}
ice('outer ring', RO, [PI / 2, 0, 0], 'ice1', 40); ice('middle ring', RM, [0, 0, 0], 'ice2', 50); ice('inner ring', RI, [0, 0, PI / 2], 'ice3', 60);
// rime crystals standing on the plinth's rim
for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + R0() * 0.3, r = 0.66 + R0() * 0.08, sz = 0.03 + 0.02 * R0(); parts.push(role(blobPart({ name: 'rime ' + k, radius: d => sz / sqrt(d[0] ** 2 * 6 + d[1] ** 2 * 0.7 + d[2] ** 2 * 6), rot: [R0() * 0.5 - 0.25, R0() * 3, R0() * 0.5 - 0.25], at: [cos(a) * r, PT + 0.045, -sin(a) * r], seed: 70 + k }), 'rime', { minTris: { near: 16, far: 0 }, far: false })); }

// ---------------------------------------------------------------- fine shape
const STAR = (x, y, R0s) => { const r = hypot(x, y), a = atan2(y, x), q = ((a / TAU * 10) % 1 + 1) % 1, tip = abs(q - 0.5) * 2, R = R0s * lerp(0.42, 1, pow(tip, 1.2)); return sst(R + 0.002, R - 0.002, r); };
function ringMarks(part, u, v) { const A = part.at(u, v); if (abs(cos(A.a)) > 0.5) return 0; // on the ring's two flat faces
  const k = (A.phi / TAU * 10) % 1, d = abs(k - 0.5) * TAU / 10 * part.R; return max(sst(0.012, 0.009, d) * sst(0.004, 0.006, d), sst(0.003, 0.001, abs(((A.phi / TAU * 60) % 1) - 0.5) * TAU / 60 * part.R) * 0.6); }
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return part.role === 'snow' ? 0.01 * fbm3(p[0] * 6, p[1] * 6, p[2] * 6, 2) : 0;
  switch (part.role) {
    case 'granite': return 0.004 * fbm3(p[0] * 14, p[1] * 14, p[2] * 14, 3) - 0.003 * sst(0.4, 0.9, abs(noise3(p[0] * 3, p[1] * 3, p[2] * 3)) * 2);
    case 'snow': return 0.006 * fbm3(p[0] * 20, p[1] * 20, p[2] * 20, 3);
    case 'silver': { let d = 0.0003 * noise3(p[0] * 400, p[1] * 400, p[2] * 400) + 0.0006 * sst(0.55, 0.85, noise3(p[0] * 50, p[1] * 50, p[2] * 50)); if (part.R) d -= 0.0012 * ringMarks(part, u, v); return d; }
    case 'moon': { const q = [p[0] - C[0], p[1] - C[1], p[2] - C[2]], W = worley3(q[0] * 40, q[1] * 40, q[2] * 40, {}, 3); return -0.003 * sst(0.4, 0.2, W.f1) * (W.id > 0.6 ? 1 : 0) + (q[2] > 0.05 ? 0.0012 * STAR(q[0], q[1], 0.06) : 0); }
    case 'ice': return 0.002 * fbm3(p[0] * 60, p[1] * 60, p[2] * 60, 3);
    case 'rime': return 0.002 * abs(sin((p[0] + p[2]) * 300));
  }
  return 0;
}
const GRAN = lin('#5a5866'), GRAND = lin('#2c2a34'), SNOW = lin('#dfe6f2'), SILVER = lin('#b8bcc6'), SILVERD = lin('#5a5e6a'), FROST = lin('#e8f0ff'), ICE = lin('#9cc8f0'), ICEL = lin('#e0f2ff'), MOON = lin('#d0d4dc');
const _c = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'granite': { triplanar(T.stone, p, n, 0.8, 4, _c); const l = clamp(lum(_c) / lum(T.stone.mean), 0.4, 1.8);
      let c = mix3(GRAND, GRAN, 0.3 + 0.5 * l + 0.2 * s.conv).map(x => x * 0.32 * (1 - 0.5 * s.cav)); c = mix3(c, FROST.map(x => x * 0.25), s.cav * 0.6 + sst(0.6, 0.95, n[1]) * 0.5); return { col: c }; }
    case 'snow': case 'rime': { triplanar(T.snow, p, n, 0.6, 4, _c); const l = clamp(lum(_c) / lum(T.snow.mean), 0.6, 1.4); return { col: SNOW.map(x => x * 0.42 * l * (0.75 + 0.25 * s.ao)), glow: part.role === 'rime' ? 0.15 : 0 }; }
    case 'silver': { let c = mix3(SILVERD, SILVER, 0.55 + 0.45 * s.conv).map(x => x * 0.55); const fr = sst(0.3, 0.8, s.cav + 0.4 * noise3(p[0] * 80, p[1] * 80, p[2] * 80));
      if (part.R) { const m = ringMarks(part, s.u, s.v); c = mix3(c, lin('#3a3e4a').map(x => x * 0.4), m); }
      c = mix3(c, FROST.map(x => x * 0.5), fr * 0.7); return { col: c, metal: 0.9 * (1 - 0.7 * fr) }; }
    case 'moon': { const q = [p[0] - C[0], p[1] - C[1], p[2] - C[2]], st = q[2] > 0.05 ? STAR(q[0], q[1], 0.06) : 0; const c = mix3(MOON.map(x => x * 0.5), lin('#d8a64c').map(x => x * 0.7), st); return { col: c, metal: 0.8, glow: 0.12 + st * 0.5 }; }
    case 'ice': { triplanar(T.ice, p, n, 0.35, 4, _c); const l = clamp(lum(_c) / lum(T.ice.mean), 0.5, 1.6); return { col: mix3(ICE, ICEL, sst(0.9, 1.4, l)).map(x => x * 0.14 * l), glow: 0.15 }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'Three ice-sheathed orrery rings',
  scale: 0.22, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 256 },
  budget: { near: 9000, far: 1500 },
  uvTol: { near: 0.005, far: 0.018 }, maxEdge: { near: 0.3, far: 0.7 },
  source: 2.4e6, voxel: 0.007, aoReach: 0.6,
  photos: { stone: 'shared_rock_cliff', snow: 'shared_snow', ice: 'shared_ice' },
  groups: { outer: { pivot: C }, middle: { pivot: C }, inner: { pivot: C }, ice1: { pivot: C, glass: true }, ice2: { pivot: C, glass: true }, ice3: { pivot: C, glass: true } },
  parts, displace, paint,
};
