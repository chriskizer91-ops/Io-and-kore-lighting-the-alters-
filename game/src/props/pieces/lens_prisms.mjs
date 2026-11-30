// The lighthouse lens with four prisms (the Stormwall, chapter VII: the Rite of the Lamp Room, docs/lore/3-places.md):
// turn the old lens's prisms so the beam goes out to sea and not back to land (a beam-routing puzzle).
// The lamp room's floor: a round dais of sea-worn granite with shells, barnacles and sea glass set in, the
// ten-pointed star in tarnished silver (the Stormwall's touch). On it the great lens: a beehive of glass rings (a
// Fresnel lens) in a brass cage, its lamp inside. Round it, on brass pedestals, four glass prisms, each free to turn.
// Moving parts: 'lens' (the glass, see-through), 'prism1'..'prism4' (each prism's brass mount: turns about y) and
// 'glass1'..'glass4' (each prism's glass, turned with its mount by the rig). Ground at y = 0; prism 1 sits toward +x,
// then round toward -z (prism 2), -x (3) and +z (4).
import { lathePart, loopPart, boxPart, blobPart, profile, tube, triplanar, noise3, fbm3, worley3, hashi, rng, clamp, sst, lerp, mix3, lin, lum, TAU } from '../bake/lib_props.mjs';
const { sin, cos, PI, abs, max, min, pow, hypot, atan2, floor, sqrt } = Math;

const parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
const DAIS = 0.16, DR = 1.9, PR = 1.3; // the dais's height and radius; the prisms' distance from the middle
export const LAMP = [0, DAIS + 0.95, 0];
export const PRISMS = [0, 1, 2, 3].map(k => [cos(k * PI / 2) * PR, DAIS, -sin(k * PI / 2) * PR]);

// ---------------------------------------------------------------- the dais
parts.push(role(lathePart({ name: 'dais', profile: profile([[0, -0.1], [DR + 0.05, -0.1], [DR + 0.06, 0.02], [DR, DAIS - 0.01], [DR - 0.04, DAIS], [0, DAIS + 0.001]], 2), wobble: (th, s) => 0.01 * noise3(cos(th) * 3, sin(th) * 3, s * 2), seed: 3, texScale: 0.75 }), 'granite', { minTris: { near: 900, far: 140 } }));
// ---------------------------------------------------------------- the lens: brass foot, cage, the glass beehive, the lamp
const LB = DAIS + 0.42; // the lens's foot
parts.push(role(lathePart({ name: 'lens pedestal', profile: profile([[0, DAIS - 0.01], [0.34, DAIS - 0.01], [0.35, DAIS + 0.04], [0.26, DAIS + 0.08], [0.18, DAIS + 0.12], [0.15, LB - 0.12], [0.24, LB - 0.06], [0.42, LB - 0.03], [0.43, LB], [0, LB + 0.001]], 2), seed: 4, texScale: 1.1 }), 'brass', { minTris: { near: 360, far: 60 } }));
// the beehive: a stack of glass prisms rings, each a step (the Fresnel lens's look), as one turned glass shape
const HIVE = [[0, LB]]; { const n = 11; for (let i = 0; i <= n; i++) { const t = i / n, y = LB + t * 1.06, r = 0.4 * sqrt(max(0, 1 - pow(t * 0.98, 2.2))) + 0.02; HIVE.push([r + 0.035, y, 'sharp'], [r, y + 0.06, 'sharp']); } HIVE.push([0, LB + 1.12]); }
parts.push(role(lathePart({ name: 'lens glass', profile: profile(HIVE, 1), seed: 5, texScale: 1.2 }), 'glass', { group: 'lens', minTris: { near: 900, far: 120 } }));
for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = LB - 0.01 + t * 1.08, r = 0.4 * sqrt(max(0, 1 - pow(t * 0.98, 2.2))) + 0.075; pts.push([cos(a) * r, y, -sin(a) * r]); }
  pts.push([0, LB + 1.15, 0]); parts.push(role(tube({ name: 'cage rib ' + (k + 1), points: pts.slice(0, 9).concat([[cos(a) * 0.05, LB + 1.15, -sin(a) * 0.05]]), radius: t => 0.011, seed: 6 + k }), 'brass', { minTris: { near: 60, far: 10 } })); }
for (const [y, r] of [[LB + 0.02, 0.44], [LB + 0.5, 0.405], [LB + 0.85, 0.31]]) parts.push(role(loopPart({ name: 'cage band ' + y.toFixed(2), R: r, w: 0.008, h: 0.016, round: 4, at: [0, y, 0], seed: 20 }), 'brass', { minTris: { near: 120, far: 20 } }));
parts.push(role(lathePart({ name: 'lens crown', profile: profile([[0, LB + 1.1], [0.09, LB + 1.1], [0.07, LB + 1.16], [0.03, LB + 1.2], [0.04, LB + 1.24], [0, LB + 1.28]], 2), seed: 21 }), 'brass', { minTris: { near: 120, far: 20 } }));
parts.push(role(lathePart({ name: 'lamp stand', profile: profile([[0, LB - 0.01], [0.03, LB - 0.01], [0.014, LB + 0.04], [0.011, LAMP[1] - 0.12], [0.05, LAMP[1] - 0.085], [0.055, LAMP[1] - 0.075], [0.02, LAMP[1] - 0.07], [0, LAMP[1] - 0.06]], 2), seed: 23 }), 'brass', { minTris: { near: 120, far: 20 } }));
parts.push(role(blobPart({ name: 'lamp', radius: d => 0.1 / sqrt(d[0] ** 2 + (d[1] * 0.8) ** 2 + d[2] ** 2), at: LAMP, seed: 22 }), 'lamp', { minTris: { near: 120, far: 20 } }));

// ---------------------------------------------------------------- the four prisms: pedestal (fixed), mount and glass (turn)
PRISMS.forEach((P, k) => {
  const mount = 'prism' + (k + 1), glass = 'glass' + (k + 1), y0 = P[1], top = y0 + 0.92;
  parts.push(role(lathePart({ name: `pedestal ${k + 1}`, profile: profile([[0, y0 - 0.005], [0.2, y0 - 0.005], [0.2, y0 + 0.04], [0.13, y0 + 0.08], [0.07, y0 + 0.14], [0.05, top - 0.2], [0.075, top - 0.16], [0.075, top - 0.13], [0.05, top - 0.11], [0, top - 0.1]], 2), at: [P[0], 0, P[2]], seed: 30 + k }), 'brass', { minTris: { near: 260, far: 40 } }));
  // the mount: a turned collar and a three-armed cradle that holds the prism's foot (it turns)
  parts.push(role(lathePart({ name: `mount ${k + 1}`, profile: profile([[0, top - 0.12], [0.06, top - 0.12], [0.065, top - 0.07], [0.15, top - 0.04], [0.16, top - 0.01], [0, top]], 2), at: [P[0], 0, P[2]], seed: 40 + k }), 'brass', { group: mount, minTris: { near: 160, far: 30 } }));
  for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + PI / 3; parts.push(role(boxPart({ name: `clip ${k + 1}.${j + 1}`, half: [0.012, 0.03, 0.02], round: 4, rot: [0, a, 0], at: [P[0] + cos(a) * 0.108, top + 0.02, P[2] - sin(a) * 0.108] }), 'brass', { group: mount, minTris: { near: 30, far: 0 }, far: false })); }
  // the glass prism: a triangle 0.36 m across its points, 0.42 m tall, its edges ground soft
  const tri = th => { const kk = TAU / 3, a = ((th % kk) + kk) % kk - kk / 2; return min(0.9, 0.5 / cos(a)); };
  parts.push(role(lathePart({ name: `prism ${k + 1}`, profile: profile([[0, top], [0.2, top + 0.002], [0.21, top + 0.02], [0.21, top + 0.4], [0.2, top + 0.418], [0, top + 0.42]], 1),
    wobble: (th) => tri(th) / 0.9 - 1, at: [P[0], 0, P[2]], seed: 50 + k }), 'glass', { group: glass, minTris: { near: 140, far: 24 } }));
});

// ---------------------------------------------------------------- shells, barnacles and sea glass in the granite
const R = rng(11), BITS = Array.from({ length: 70 }, () => { const a = R() * TAU, r = 0.5 + R() * (DR - 0.6); return { x: cos(a) * r, z: -sin(a) * r, s: 0.012 + R() * 0.025, kind: R() < 0.45 ? 'barnacle' : R() < 0.7 ? 'shell' : 'glass', c: R() }; });
const bitAt = (x, z) => { let best = null, bd = 1; for (const b of BITS) { const d = hypot(x - b.x, z - b.z) / b.s; if (d < bd) { bd = d; best = b; } } return best ? [best, bd] : null; };
const STAR = (x, z) => { const r = hypot(x, z), a = atan2(-z, x), q = ((a / TAU * 10) % 1 + 1) % 1, tip = abs(q - 0.5) * 2, Rr = 1.65 * lerp(0.4, 1, pow(tip, 1.25)); return sst(0.035, 0.015, abs(r - Rr)) ; }; // the star's outline, inlaid
function displace(p, n, level, part, u, v) {
  if (level === 'mid') return 0;
  switch (part.role) {
    case 'granite': { if (n[1] < 0.7) return 0.006 * fbm3(p[0] * 12, p[1] * 12, p[2] * 12, 3);
      const W = worley3(p[0] * 2.2, 0, p[2] * 2.2, {}, 4), joint = sst(0.05, 0.0, W.f2 - W.f1); // the floor's slabs
      let d = -0.006 * joint + 0.002 * fbm3(p[0] * 20, 0, p[2] * 20, 3) - 0.0015 * STAR(p[0], p[2]);
      const b = bitAt(p[0], p[2]); if (b) { const [B, q] = b; d += B.kind === 'barnacle' ? 0.012 * B.s / 0.03 * (q > 0.45 ? 1 - (q - 0.45) / 0.55 : 0.5 + q) : B.kind === 'shell' ? 0.006 * (1 - q * q) * (1 + 0.3 * sin(atan2(p[2] - B.z, p[0] - B.x) * 9)) : 0.003 * (1 - q * q); }
      return d; }
    case 'brass': return 0.0004 * noise3(p[0] * 300, p[1] * 300, p[2] * 300) - 0.0008 * sst(0.55, 0.85, noise3(p[0] * 60, p[1] * 60, p[2] * 60));
    case 'glass': return 0.0004 * noise3(p[0] * 200, p[1] * 200, p[2] * 200);
  }
  return 0;
}
const GRAN = lin('#6a6670'), GRAND = lin('#34323a'), SILVER = lin('#9aa0a8'), BRASS = lin('#a08a48'), BRASSD = lin('#4e4024'), VERD = lin('#3f7a6a'), SEAGL = [lin('#5fae9a'), lin('#8ec8c0'), lin('#4a7ea8')], SHELL = lin('#d8cfc0'), BARN = lin('#8a8478'), GLASS = lin('#cfe6ee');
const _c = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'granite': { triplanar(T.stone, p, n, 0.9, 4, _c); const l = clamp(lum(_c) / lum(T.stone.mean), 0.4, 1.8);
      let c = mix3(GRAND, GRAN, 0.3 + 0.5 * l + 0.2 * s.conv).map(x => x * 0.34 * (1 - 0.5 * s.cav));
      let metal = 0;
      if (n[1] > 0.7) { const st = STAR(p[0], p[2]); if (st > 0.05) { c = mix3(c, SILVER.map(x => x * 0.35), st); metal = st * 0.8; }
        const b = bitAt(p[0], p[2]); if (b) { const [B, q] = b; const k = sst(1, 0.85, q);
          if (B.kind === 'glass') { c = mix3(c, SEAGL[floor(B.c * 3)].map(x => x * 0.4), k); return { col: c, metal: 0.2 * k, glow: 0.25 * k }; }
          c = mix3(c, (B.kind === 'shell' ? SHELL : BARN).map(x => x * 0.4 * (B.kind === 'barnacle' && q < 0.4 ? 0.3 : 1)), k); } }
      return { col: c, metal }; }
    case 'brass': { const g = sst(-0.1, 0.5, fbm3(p[0] * 30, p[1] * 30, p[2] * 30, 3) + 0.6 * s.cav); let c = mix3(mix3(BRASS, BRASSD, 0.3), VERD, g * 0.55).map(x => x * 0.6); c = mix3(c, BRASS.map(x => x * 1.2), sst(0.3, 0.9, s.conv) * 0.5);
      return { col: c, metal: 0.85 * (1 - 0.6 * g) }; }
    case 'glass': return { col: GLASS.map(x => x * 0.05 * (1 + 0.5 * noise3(p[0] * 20, p[1] * 20, p[2] * 20))), glow: 0.05 };
    case 'lamp': return { col: lin('#ffd59a').map(x => x * 0.3), glow: 1 };
  }
  return { col: [0.05, 0.05, 0.05] };
}

const groups = { lens: { pivot: [0, 0, 0], glass: true } };
PRISMS.forEach((P, k) => { groups['prism' + (k + 1)] = { pivot: [P[0], 0, P[2]] }; groups['glass' + (k + 1)] = { pivot: [P[0], 0, P[2]], glass: true }; });
export default {
  title: 'Lighthouse lens with four prisms',
  scale: 0.3, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 256 },
  budget: { near: 9800, far: 1700 },
  uvTol: { near: 0.006, far: 0.02 }, maxEdge: { near: 0.35, far: 0.8 },
  source: 2.4e6, voxel: 0.009, aoReach: 0.8,
  photos: { stone: 'shared_rock_cliff' },
  groups, parts, displace, paint,
};
