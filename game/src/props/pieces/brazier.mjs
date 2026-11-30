// A tower brazier (the Heartisle, chapter XI: the Rite of Ten Roots, docs/lore/3-places.md): light the ten towers so
// the beams meet on the star. One stands at the top of each of Hearthstone Keep's ten towers, each tower facing one of
// the ten great altars. One brazier, baked once, set ten times by the rig.
// A bronze bowl on three legs with lion's-paw feet, its rim cut with the ten-pointed star round it, coals in it that
// glow when it burns; behind the fire a polished bronze mirror on a turning collar throws the light out as a beam (the
// moving part: group 'mirror', turning about y). A ring of ten small stones round its feet, one for each region.
// Ground (the tower's top) at y = 0; the mirror faces +x at rest.
import { lathePart, loopPart, boxPart, blobPart, profile, tube, triplanar, noise3, fbm3, worley3, hashi, rng, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const BOWL = 0.86, BR = 0.36; // the bowl's foot height; its radius
export const FIRE = [0, BOWL + 0.2, 0], MIRROR_AXIS = [0, 0, 0];

// ---------------------------------------------------------------- the bowl, its rim, the coals
parts.push(role(lathePart({ name: 'bowl', profile: profile([[0, BOWL], [0.12, BOWL], [0.26, BOWL + 0.05], [BR, BOWL + 0.16], [BR + 0.02, BOWL + 0.22, 'sharp'], [BR + 0.005, BOWL + 0.225, 'sharp'], [BR - 0.02, BOWL + 0.17], [0.24, BOWL + 0.08], [0, BOWL + 0.06]], 2), seed: 3, texScale: 1.2 }), 'bronze', { rim: true, minTris: { near: 700, far: 110 } }));
parts.push(role(lathePart({ name: 'bowl foot', profile: profile([[0, BOWL - 0.1], [0.1, BOWL - 0.1], [0.12, BOWL - 0.06], [0.07, BOWL - 0.03], [0.13, BOWL + 0.01], [0, BOWL + 0.015]], 2), seed: 4 }), 'bronze', { minTris: { near: 140, far: 24 } }));
parts.push(role(blobPart({ name: 'coals', radius: d => { const r = 0.3 / sqrt(d[0] ** 2 + (d[1] * (d[1] > 0 ? 3.6 : 4)) ** 2 + d[2] ** 2); return r * (1 + 0.12 * worley3(d[0] * 5, d[1] * 5, d[2] * 5, {}, 1).f1); }, at: [0, BOWL + 0.135, 0], seed: 5, texScale: 1.3 }), 'coals', { minTris: { near: 400, far: 60 } }));
// ---------------------------------------------------------------- three legs with paw feet, a ring tying them
for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + PI / 6, c = cos(a), s = -sin(a);
  parts.push(role(tube({ name: 'leg ' + (k + 1), points: [[c * 0.1, BOWL - 0.02, s * 0.1], [c * 0.26, BOWL - 0.3, s * 0.26], [c * 0.34, 0.25, s * 0.34], [c * 0.38, 0.07, s * 0.38]], radius: t => 0.03 - 0.008 * sin(t * PI), ends: ['round', 0.5], seed: 6 + k }), 'bronze', { minTris: { near: 140, far: 20 } }));
  parts.push(role(blobPart({ name: 'paw ' + (k + 1), radius: d => { const r = 1 / sqrt((d[0] / 0.06) ** 2 + (d[1] / (d[1] > 0 ? 0.05 : 0.035)) ** 2 + (d[2] / 0.06) ** 2); return r * (1 + 0.15 * max(0, cos(atan2(d[2], d[0]) * 4)) * (d[1] < 0.2 ? 1 : 0)); }, rot: [0, -a, 0], at: [c * 0.4, 0.035, s * 0.4], seed: 9 + k }), 'bronze', { minTris: { near: 80, far: 12 } }));
}
parts.push(role(loopPart({ name: 'leg ring', R: 0.335, w: 0.01, h: 0.014, round: 4, at: [0, 0.34, 0], seed: 12 }), 'bronze', { minTris: { near: 120, far: 20 } }));

// ---------------------------------------------------------------- the mirror: a collar round the bowl's foot, an arm, a dished bronze mirror behind the fire
const mir = (p, e = {}) => Object.assign(p, { group: 'mirror' }, e);
parts.push(mir(role(loopPart({ name: 'mirror collar', R: 0.075, w: 0.014, h: 0.025, round: 4, at: [0, BOWL - 0.065, 0], seed: 13 }), 'bronze', { minTris: { near: 100, far: 16 } })));
parts.push(mir(role(tube({ name: 'mirror arm', points: [[-0.08, BOWL - 0.065, 0], [-0.3, BOWL - 0.02, 0], [-0.44, BOWL + 0.2, 0], [-0.45, BOWL + 0.34, 0]], radius: t => 0.016, ends: ['round', 'round'], seed: 14 }), 'bronze', { minTris: { near: 100, far: 16 } })));
// the mirror: a shallow dish standing on edge, facing +x (toward the fire and on out)
parts.push(mir(role(lathePart({ name: 'mirror', profile: profile([[0, -0.012], [0.2, 0.0], [0.27, 0.035], [0.28, 0.045, 'sharp'], [0.27, 0.05, 'sharp'], [0.2, 0.018], [0, 0.006]], 2), rot: [0, 0, -PI / 2], at: [-0.47, FIRE[1] + 0.12, 0], seed: 15, texScale: 1.4 }), 'mirror', { minTris: { near: 300, far: 40 } })));

// ---------------------------------------------------------------- ten stones round the feet, one for each region (their colours)
const REGION = ['#6a5a78', '#9cc0c8', '#3a3228', '#4a6a3a', '#2a2a30', '#d8d2c4', '#5a6a70', '#c8d8f0', '#9a4a30', '#c8b080'];
for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.15, r = 0.6; parts.push(role(blobPart({ name: 'region stone ' + (k + 1), radius: d => (0.05 + 0.01 * hashi(k, 3)) / sqrt(d[0] ** 2 + (d[1] * 1.6) ** 2 + d[2] ** 2) * (1 + 0.1 * noise3(d[0] * 3, d[1] * 3, d[2] * 3 + k)), at: [cos(a) * r, 0.02, -sin(a) * r], seed: 20 + k }), 'regionstone', { k, minTris: { near: 40, far: 0 }, far: false })); }

// ---------------------------------------------------------------- fine shape and colour
const STAR = (a) => { const q = ((a / TAU * 10) % 1 + 1) % 1; return abs(q - 0.5) * 2; }; // 1 at the star's points, 0 between
function rimCut(p) { const r = hypot(p[0], p[2]), y = p[1] - BOWL, a = atan2(-p[2], p[0]); if (y < 0.11 || y > 0.205) return 0; // a band of ten-pointed stars pierced round the rim
  const k = (a / TAU * 20 % 1 + 1) % 1, cx = (k - 0.5) * TAU / 20 * r, cy = y - 0.158, rr = hypot(cx, cy), aa = atan2(cy, cx); const R = 0.03 * lerp(0.42, 1, pow(STAR(aa), 1.2)); return sst(R + 0.003, R - 0.003, rr); }
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return part.role === 'coals' ? 0.012 * worley3(p[0] * 20, p[1] * 20, p[2] * 20, {}, 2).f1 : 0;
  switch (part.role) {
    case 'bronze': { let d = 0.0005 * noise3(p[0] * 300, p[1] * 300, p[2] * 300) - 0.001 * sst(0.55, 0.85, noise3(p[0] * 40, p[1] * 40, p[2] * 40)); if (part.rim) d -= 0.006 * rimCut(p); return d; }
    case 'coals': { const W = worley3(p[0] * 26, p[1] * 26, p[2] * 26, {}, 3); return 0.01 * (W.f1 - 0.4) - 0.004 * sst(0.06, 0.0, W.f2 - W.f1); }
    case 'mirror': return 0.0002 * noise3(p[0] * 200, p[1] * 200, p[2] * 200) - 0.0006 * sst(0.7, 0.95, noise3(p[0] * 30, p[1] * 30, p[2] * 30));
    case 'regionstone': return 0.002 * fbm3(p[0] * 40, p[1] * 40, p[2] * 40, 3);
  }
  return 0;
}
const BRONZE = lin('#8a5a30'), BRONZEL = lin('#c8904c'), BRONZED = lin('#3a2414'), PATINA = lin('#3f7a6a'), COAL = lin('#141010'), EMBER = lin('#ff7a2a'), EMBERL = lin('#ffd070');
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'bronze': { const g = sst(0.0, 0.6, fbm3(p[0] * 20, p[1] * 20, p[2] * 20, 3) + 0.6 * s.cav); let c = mix3(mix3(BRONZE, BRONZED, 0.3), PATINA, g * 0.5).map(x => x * 0.55); c = mix3(c, BRONZEL.map(x => x * 0.7), sst(0.3, 0.9, s.conv) * 0.6);
      let glow = 0; if (part.rim) { const rc = rimCut(p); c = mix3(c, EMBER.map(x => x * 0.25), rc); glow = rc; } // the pierced stars show the fire through them
      if (part.name === 'bowl' && n[1] > 0.3 && hypot(p[0], p[2]) < BR - 0.01) { c = c.map(x => x * 0.4); } // soot inside
      return { col: c, metal: 0.85 * (1 - 0.6 * g), glow }; }
    case 'coals': { const W = worley3(p[0] * 26, p[1] * 26, p[2] * 26, {}, 3), crack = sst(0.08, 0.0, W.f2 - W.f1), hot = sst(0.3, 0.9, noise3(p[0] * 8, p[1] * 8, p[2] * 8) * 0.5 + 0.5);
      const c = mix3(COAL, mix3(EMBER, EMBERL, hot).map(x => x * 0.3), crack * 0.9 + 0.1 * hot); return { col: c, glow: 0.2 + 0.8 * crack }; }
    case 'mirror': { const front = n[0] > 0.6; const c = front ? BRONZEL.map(x => x * 0.55) : mix3(BRONZE, PATINA, 0.4).map(x => x * 0.45); return { col: c, metal: front ? 1 : 0.7 }; }
    case 'regionstone': { const c = lin(REGION[part.k]).map(x => x * 0.35 * (1 - 0.4 * s.cav)); return { col: c, metal: 0.1 }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}

export default {
  title: 'Tower brazier',
  scale: 0.2, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 256 },
  budget: { near: 4200, far: 700 },
  uvTol: { near: 0.004, far: 0.016 }, maxEdge: { near: 0.25, far: 0.6 },
  source: 1.6e6, voxel: 0.006, aoReach: 0.5,
  photos: {},
  groups: { mirror: { pivot: MIRROR_AXIS } },
  parts, displace, paint,
};
