// The three singing stones (Red Mesas, chapter IX: the Rite of Echoes, docs/lore/3-places.md): sing three notes so
// that the canyon's echo answers with the song carved on the dais (a bell rite, with the echo's delay).
// Three standing stones of red sandstone, low, middle and high (1.3, 1.75 and 2.2 m), on a slab of the same stone.
// Each has its note carved into it as rings of grooves inlaid with turquoise (one, two and three rings), a bronze
// collar at its foot, and the wind-worn layers of the mesa in it. The slab carries the song itself: the three notes'
// signs in turquoise, and the ten-pointed star in copper (the Red Mesas' touch: red sandstone, turquoise, bronze).
// Moving parts: 'stone1', 'stone2', 'stone3' (each shivers when it sings; the rig lights its turquoise).
// Ground at y = 0; the stones stand in a row along x, their faces toward +z.
import { lathePart, loopPart, boxPart, blobPart, profile, tube, triplanar, noise3, fbm3, worley3, hashi, rng, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const SLAB = 0.14;
export const STONES = [{ x: -1.05, h: 1.3, w: 0.36, n: 1 }, { x: 0.0, h: 1.75, w: 0.42, n: 2 }, { x: 1.1, h: 2.2, w: 0.46, n: 3 }];

// ---------------------------------------------------------------- the slab
parts.push(role(boxPart({ name: 'slab', half: [1.75, SLAB / 2 + 0.05, 0.85], round: 6, at: [0, SLAB / 2 - 0.05, 0], warp: q => { q[1] += 0.015 * noise3(q[0] * 2, 0, q[2] * 2); }, texScale: 0.7 }), 'slab', { minTris: { near: 800, far: 120 } }));
// ---------------------------------------------------------------- the stones: tapered, warped menhirs; a bronze collar at each foot
STONES.forEach((S, i) => {
  const group = 'stone' + (i + 1), base = [S.x, SLAB - 0.05, 0], hh = S.h / 2 + 0.05;
  parts.push(role(boxPart({ name: 'stone ' + (i + 1), half: [S.w, hh, S.w * 0.5], round: 4.6, at: [base[0], base[1] + hh, base[2]],
    warp: q => { const t = (q[1] + hh) / (2 * hh); q[0] *= 1 - 0.3 * t * t; q[2] *= 1 - 0.22 * t; q[0] += 0.05 * S.w * noise3(q[1] * 1.5, i, 1) * t; q[1] += 0.08 * S.w * noise3(q[0] * 3, q[2] * 3, i) * sst(0.6, 1, t);
      q[0] += 0.07 * noise3(q[0] * 2.2, q[1] * 2.2, q[2] * 2.2 + i); q[2] += 0.05 * noise3(q[0] * 2.2 + 5, q[1] * 2.2, q[2] * 2.2); q[1] -= 0.1 * S.w * sst(0.75, 1, t) * (0.5 + 0.5 * noise3(q[0] * 4, i, q[2] * 4)); }, seed: 10 + i, texScale: 1.0 }), 'sandstone', { group, stone: i, minTris: { near: 900, far: 140 } }));
  parts.push(role(loopPart({ name: 'collar ' + (i + 1), R: S.w * 0.86, w: 0.018, h: 0.05, round: 4, at: [base[0], SLAB + 0.07, 0], rot: [0, 0, 0], seed: 20 + i, bump: (phi, a) => 0.004 * sin(phi * 20) }), 'bronze', { group, minTris: { near: 160, far: 24 } }));
});

// ---------------------------------------------------------------- carving
const STONE_C = STONES.map(S => [S.x, 0, 0]);
// the note's rings: horizontal grooves round the stone, a third of the way down from its top, n of them
function noteRings(p, i) { const S = STONES[i], y0 = SLAB + S.h * 0.68; let d = 0; for (let k = 0; k < S.n; k++) { const y = y0 - k * 0.07; d = max(d, sst(0.016, 0.009, abs(p[1] - y))); } return d; }
// the song's signs on the slab, in front of each stone: one, two, three crescents
function songSign(x, z) { let d = 0; STONES.forEach((S, i) => { for (let k = 0; k < S.n; k++) { const cx = S.x + (k - (S.n - 1) / 2) * 0.13, cz = 0.58, r = hypot(x - cx, z - cz), r2 = hypot(x - cx - 0.022, z - cz + 0.012); d = max(d, sst(0.05, 0.04, r) * sst(0.034, 0.044, r2)); } }); return d; }
const STAR = (x, z, R0) => { const r = hypot(x, z), a = atan2(-z, x), q = ((a / TAU * 10) % 1 + 1) % 1, tip = abs(q - 0.5) * 2, R = R0 * lerp(0.42, 1, pow(tip, 1.2)); return sst(R + 0.003, R - 0.003, r); };
const starAt = (x, z) => STAR(x - 0.0, z + 0.55, 0.16);
const strata = (y, x, z) => sin(y * 21 + 3 * noise3(x * 1.5, y * 0.5, z * 1.5) + 1.5 * noise3(x * 0.4, y * 3, z * 0.4)); // the mesa's layers
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return part.role === 'sandstone' ? 0.02 * fbm3(p[0] * 4, p[1] * 4, p[2] * 4, 2) : 0;
  switch (part.role) {
    case 'sandstone': { let d = -0.006 * pow(abs(strata(p[1], p[0], p[2])), 4) - 0.01 * sst(0.55, 0.9, abs(noise3(p[0] * 1.6, p[1] * 3.5, p[2] * 1.6))) + 0.003 * fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 3) - 0.006 * sst(0.5, 0.8, abs(noise3(p[0] * 5, p[1] * 2, p[2] * 5)));
      d -= 0.008 * noteRings(p, part.stone); return d; }
    case 'slab': { if (n[1] < 0.7) return 0.004 * fbm3(p[0] * 20, p[1] * 20, p[2] * 20, 3); return 0.002 * fbm3(p[0] * 20, 0, p[2] * 20, 3) - 0.004 * songSign(p[0], p[2]) - 0.003 * starAt(p[0], p[2]); }
    case 'bronze': return 0.0005 * noise3(p[0] * 300, p[1] * 300, p[2] * 300) - 0.0008 * sst(0.6, 0.9, noise3(p[0] * 60, p[1] * 60, p[2] * 60));
  }
  return 0;
}
const RED = lin('#8a4632'), REDL = lin('#b0704e'), REDD = lin('#4a2018'), VARN = lin('#2a1410'), TURQ = lin('#3ab0a8'), TURQL = lin('#8ee0d2'), BRONZE = lin('#8a5a30'), BRONZED = lin('#3a2414'), COPPER = lin('#b06a3a');
const _c = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'sandstone': case 'slab': { triplanar(T.rock, p, n, 0.9, 4, _c); const l = clamp(lum(_c) / lum(T.rock.mean), 0.4, 1.8), st = strata(p[1], p[0], p[2]);
      let c = mix3(REDD, mix3(RED, REDL, 0.5 + 0.3 * st), 0.4 + 0.35 * l + 0.25 * s.conv).map(x => x * 0.3 * (1 - 0.45 * s.cav) * (1 - 0.35 * s.crev));
      c = mix3(c, VARN.map(x => x * 0.5), 0.35 * sst(0.3, 0.8, noise3(p[0] * 12, p[1] * 1.5, p[2] * 12)) * (1 - abs(n[1]))); // desert varnish streaks
      let glow = 0, metal = 0;
      const inlay = part.role === 'sandstone' ? noteRings(p, part.stone) : (n[1] > 0.7 ? songSign(p[0], p[2]) : 0);
      if (inlay > 0.05) { c = mix3(c, mix3(TURQ, TURQL, 0.3).map(x => x * 0.4), inlay); glow = inlay; metal = 0.25 * inlay; }
      if (part.role === 'slab' && n[1] > 0.7) { const sa = starAt(p[0], p[2]); if (sa > 0.05) { c = mix3(c, COPPER.map(x => x * 0.55), sa); metal = max(metal, 0.85 * sa); } }
      return { col: c, glow, metal }; }
    case 'bronze': { const g = sst(0.1, 0.7, fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 3) + 0.5 * s.cav); return { col: mix3(BRONZE, BRONZED, g).map(x => x * 0.55 * (1 + 0.5 * s.conv)), metal: 0.85 * (1 - 0.5 * g) }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'Three singing stones',
  scale: 0.3, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 256 },
  budget: { near: 6400, far: 1100 },
  uvTol: { near: 0.008, far: 0.03 }, maxEdge: { near: 0.4, far: 1.0 },
  source: 2.0e6, voxel: 0.01, aoReach: 0.9,
  photos: { rock: 'shared_rock_cliff' },
  groups: Object.fromEntries(STONES.map((S, i) => ['stone' + (i + 1), { pivot: [S.x, SLAB, 0] }])),
  parts, displace, paint,
};
