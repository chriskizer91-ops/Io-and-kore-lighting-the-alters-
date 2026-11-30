// The moon-watchers' jetties (Mirrormere, docs/lore/3-places.md 2: "The lodge's jetties still reach out into the
// water"): fifty years without a fisher, the planks gone silver-grey, split along the grain, a few snapped or missing
// toward the far end; the stringers under them; round posts driven into the lake bed, black and green with algae under
// the waterline; cross braces between the post pairs; at the far end a lamp post with an iron arm and a lantern.
// Every piece is baked once and repeated along both jetties in the game (one group each, instanced): three planks (a
// sound one, a cupped and split one, a snapped one), a stringer, a post, a brace, the lamp post. They are laid out
// here as one bay of the jetty so each is shaded by the others where they touch. Deck top at y = 0; the jetty runs
// along +z (out over the water), x across it; the lake's surface at y = -0.55.
import { plank, tube, lathePart, woodRelief, knot, woodColour, lakeMarks, RUST, IRON, noise3, fbm3, hashi, clamp, sst, lerp, mix3, lin, lum, TAU } from './common.mjs';
const { sin, cos, abs, max, min, pow, PI, hypot, atan2, floor, sqrt } = Math;

export const WL = -0.55, POST = { x: 1.07, top: 0.3, bottom: -5.7, r: 0.105 };
const parts = [];
const add = (p, group, role, extra = {}) => { parts.push(Object.assign(p, { group, role }, extra)); return p; };

// ---- the three planks (2.2 m across the jetty, 0.48 wide, 9 cm thick), each its own group
const PL = { len: 2.2, w: 0.48, t: 0.09 };
add(plank({ name: 'plank, sound', along: 'x', len: PL.len, w: PL.w, t: PL.t, at: [0, -PL.t / 2, -0.55], round: 8, seed: 1 }), 'plank_a', 'plank', { minTris: { near: 140, far: 12 }, seed: 1 });
add(plank({ name: 'plank, cupped', along: 'x', len: PL.len - 0.04, w: PL.w - 0.03, t: PL.t, at: [0.02, -PL.t / 2 - 0.005, 0], round: 8, seed: 2,
  warp: q => { q[2] += 0.012 * pow(q[0] / (PL.w / 2), 2) - 0.006 * pow(q[1] / 1.1, 2); } }), 'plank_b', 'plank', { minTris: { near: 160, far: 12 }, seed: 2 });
// the snapped one: its far end broken off ragged (splinters standing out along the grain)
const SNAP = 1.5;
add(plank({ name: 'plank, snapped', along: 'x', len: SNAP, w: PL.w - 0.02, t: PL.t, at: [-(PL.len - SNAP) / 2, -PL.t / 2, 0.55], round: 8, seed: 3,
  warp: q => { const e = SNAP / 2; if (q[1] > e - 0.2) { const k = sst(e - 0.2, e, q[1]), x = q[0] / (PL.w / 2); q[1] -= k * (0.16 * (0.5 + 0.5 * sin(x * 7.3 + 1)) * (0.6 + 0.4 * noise3(x * 6, 1, 3)) + 0.05 * abs(sin(x * 23))); q[2] -= k * 0.012 * x; } } }),
  'plank_c', 'plank', { minTris: { near: 200, far: 14 }, seed: 3, snap: true });

// ---- the stringers: one beam (5.3 m along the jetty, 16 cm wide, 22 cm deep) under each side of the planks
add(plank({ name: 'stringer', along: 'z', len: 5.3, w: 0.16, t: 0.22, at: [-0.95, -PL.t - 0.11, 0], round: 7, seed: 4 }), 'stringer', 'beam', { minTris: { near: 120, far: 12 }, seed: 4 });

// ---- a post: a round pole of old pine driven into the lake bed, its top rotted round and split
add(tube({ name: 'post', points: [[-POST.x, POST.bottom, 0.0], [-POST.x + 0.01, -2.6, 0.005], [-POST.x, POST.top, 0.0]], up: [0, 0, 1],
  radius: t => POST.r * (1.06 - 0.08 * t) * (1 - 0.1 * sst(0.97, 1, t)), ends: [0.6, 0.22], seed: 5, weight: p => (p[1] < -1.4 ? 0.12 : 1),   // (deep under the water and in the bed: little texture)
 
  split: a => -0.025 * abs(sin(a * 2.5 + 0.4)) - 0.012 * abs(sin(a * 7)) }), 'post', 'post', { minTris: { near: 220, far: 16 }, seed: 5 });

// ---- a cross brace between a post pair, under the deck (seen from the water)
add(plank({ name: 'brace', along: 'x', len: 2.25, w: 0.14, t: 0.06, at: [0, -1.25, 0.16], tilt: [0, 0, -0.62], round: 7, seed: 6 }), 'brace', 'beam', { minTris: { near: 60, far: 8 }, seed: 6 });

// ---- the lamp post at the far end: a squared post, an iron arm, a lantern hanging from it
const LP = { x: 0.98, z: 1.9, top: 1.85 };
add(plank({ name: 'lamp post', along: 'y', len: LP.top + 0.6, w: 0.15, t: 0.15, at: [LP.x, (LP.top - 0.6) / 2, LP.z], round: 6, seed: 7 }), 'lamp', 'post2', { minTris: { near: 140, far: 12 }, seed: 7 });
add(tube({ name: 'lamp arm', points: [[LP.x, LP.top - 0.12, LP.z], [LP.x - 0.22, LP.top - 0.04, LP.z], [LP.x - 0.42, LP.top - 0.1, LP.z]], radius: t => 0.013, ends: [0.5, 'round'], seed: 8 }), 'lamp', 'iron', { minTris: { near: 60, far: 0 }, far: false });
export const LANTERN = [LP.x - 0.42, LP.top - 0.42, LP.z];
add(tube({ name: 'lantern hook', points: [[LP.x - 0.42, LP.top - 0.1, LP.z], [LP.x - 0.42, LP.top - 0.2, LP.z + 0.01]], radius: t => 0.006, seed: 9 }), 'lamp', 'iron', { minTris: { near: 24, far: 0 }, far: false });
// the lantern: a cap, a frame of four ribs round its glass (the glass is the game's own light), a base
add(lathePart({ name: 'lantern cap', profile: s => { const P = [[0, 0.11], [0.03, 0.1], [0.075, 0.05], [0.085, 0.035], [0.07, 0.03], [0, 0.04]]; const i = min(P.length - 2, floor(s * (P.length - 1))), f = s * (P.length - 1) - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; },
  at: [LANTERN[0], LANTERN[1] + 0.12, LANTERN[2]], seed: 10 }), 'lamp', 'iron', { minTris: { near: 80, far: 8 } });
add(lathePart({ name: 'lantern base', profile: s => { const P = [[0, -0.02], [0.07, -0.015], [0.075, 0.005], [0.06, 0.012], [0, 0.01]]; const i = min(P.length - 2, floor(s * (P.length - 1))), f = s * (P.length - 1) - i; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; },
  at: [LANTERN[0], LANTERN[1] - 0.1, LANTERN[2]], seed: 11 }), 'lamp', 'iron', { minTris: { near: 60, far: 8 } });
for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, x = LANTERN[0] + cos(a) * 0.066, z = LANTERN[2] + sin(a) * 0.066;
  add(tube({ name: 'lantern rib ' + k, points: [[x, LANTERN[1] - 0.1, z], [x * 1, LANTERN[1] + 0.02, z], [LANTERN[0] + cos(a) * 0.06, LANTERN[1] + 0.13, LANTERN[2] + sin(a) * 0.06]], radius: t => 0.006, seed: 12 + k }), 'lamp', 'iron', { minTris: { near: 24, far: 0 }, far: false }); }

// ---------------------------------------------------------------- relief
function displace(p, n, level, part, u, v) {
  if (level === 'mid') {
    if (part.role === 'post') { const A = part.at(u, v); return 0.012 * noise3(A.s * 0.8, cos(A.a) * 0.6, sin(A.a) * 0.6 + part.seed); }
    return 0;
  }
  const sd = part.seed;
  switch (part.role) {
    case 'plank': case 'beam': case 'post2': {
      const q = part.at(u, v).p, along = q[1], across = q[0] + q[2] * 0.6, face = abs(q[2]) / (part.half[2]);
      let d = woodRelief(along, across, sd);
      d -= 0.004 * knot(along, q[0], sd, 0.75, part.half[0] * 1.6) * sst(0.4, 0.9, face);
      // end grain on the ends: rings, and the end checked
      const endK = sst(part.half[1] - 0.012, part.half[1], abs(along));
      if (endK > 0) { const r = hypot(q[0] + 0.3, q[2] - 0.4) * 60; d += endK * 0.0008 * sin(r * PI); }
      // the snapped end: splinters along the grain
      if (part.snap && along > 0.45) d += 0.006 * sst(0.45, 0.75, along) * pow(abs(noise3(q[0] * 60, along * 4, 3)), 0.6);
      // nails where the plank crosses the stringers: domed heads, the wood dented round them
      if (part.role === 'plank') for (const sx of [-0.95, 0.95]) for (const sz of [-0.12, 0.12]) { const r = hypot(along - sx * (part.snap ? 1 : 1) + (part.snap ? -0.33 : 0) * 0, q[0] - sz);
        d += 0.004 * sst(0.009, 0.0, r) * sst(0.5, 0.9, q[2] / part.half[2]) - 0.0015 * sst(0.022, 0.01, r) * sst(0.009, 0.012, r); }
      // worn: the middle of the top worn down where feet went (planks only)
      if (part.role === 'plank') d -= 0.002 * sst(0.4, 0.95, q[2] / part.half[2]) * (1 - pow(abs(along) / part.half[1], 2));
      return d;
    }
    case 'post': {
      const A = part.at(u, v), around = A.a * POST.r;
      let d = woodRelief(A.s, around, sd, { scale: 1.3 }) * 1.2 - 0.003 * pow(abs(noise3(A.s * 3, cos(A.a) * 2, sin(A.a) * 2 + 7)), 0.5);
      // the rotted top: soft and stringy
      if (A.t > 0.96) d -= 0.008 * pow(abs(noise3(cos(A.a) * 8, A.s * 30, sin(A.a) * 8)), 0.5) * sst(0.96, 1, A.t);
      // under the water: the wood swollen and furred with weed
      const y = p[1] - WL; if (y < 0) d += 0.0025 * sst(0, -0.4, y) * (0.5 + 0.5 * noise3(p[0] * 40, p[1] * 25, p[2] * 40));
      return d;
    }
    case 'iron': return 0.0006 * noise3(p[0] * 300, p[1] * 300, p[2] * 300) - 0.0008 * pow(abs(noise3(p[0] * 90, p[1] * 90, p[2] * 90)), 3);
  }
  return 0;
}

// ---------------------------------------------------------------- colour (linear, set outright)
const _c = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s;
  switch (part.role) {
    case 'plank': case 'beam': case 'post2': {
      const q = part.at(s.u, s.v).p, along = q[1], across = q[0] + q[2];
      let col = woodColour(T.wood, along, across, s, { tone: part.role === 'beam' ? 0.75 : 1, warm: part.role === 'beam' ? 0.35 : 0.15 });
      const kn = knot(along, q[0], part.seed, 0.75, part.half[0] * 1.6); col = mix3(col, lin('#2c241e'), kn * 0.7);
      // under the planks and on the beams: darker, damp, a little green
      if (n[1] < -0.3) col = mix3(col, col.map((x, i) => x * 0.6 + [0.004, 0.008, 0.003][i]), sst(-0.3, -0.8, n[1]));
      if (part.role === 'beam') col = lakeMarks(col, p, WL, { algae: 0.7 });
      // rust round the nails, running down the grain a little
      let metal = 0;
      if (part.role === 'plank') for (const sx of [-0.95, 0.95]) for (const sz of [-0.12, 0.12]) { const r = hypot(along - sx, q[0] - sz);
        if (r < 0.06) { col = mix3(col, RUST.map(x => x * 0.45), sst(0.05, 0.012, r) * 0.7); if (r < 0.01) { col = mix3(col, IRON.map(x => x * 0.7), sst(0.01, 0.007, r)); metal = 0.35 * sst(0.01, 0.006, r); } } }
      // the snapped end: fresh-looking pale wood where it broke
      if (part.snap && along > 0.5) col = mix3(col, lin('#8c7a62').map(x => x * 0.8), sst(0.55, 0.75, along) * 0.6);
      return { col, metal };
    }
    case 'post': {
      const A = part.at(s.u, s.v);
      let col = woodColour(T.wood, A.s, A.a * POST.r * 1.4, s, { tone: 0.8, warm: 0.3 });
      col = lakeMarks(col, p, WL);
      if (A.t > 0.97) col = mix3(col, lin('#3a2e26'), 0.6);
      return { col };
    }
    case 'iron': { const r = sst(0.2, 0.7, noise3(p[0] * 40, p[1] * 40, p[2] * 40) * 0.5 + 0.5);
      return { col: mix3(IRON.map(x => x * 0.8), RUST.map(x => x * 0.55), r * 0.6).map(x => x * (1 - 0.5 * s.cav)), metal: 0.55 * (1 - r) }; }
  }
  return { col: [0.05, 0.05, 0.05] };
}

const piv = n => { const P = parts.filter(p => p.group === n); return P.length ? P[0].o.at || [0, 0, 0] : [0, 0, 0]; };
export default {
  title: "The moon-watchers' jetties",
  scale: 0.5, atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, metal: 256, glow: 128 },
  budget: { near: 1500, far: 160 },
  uvTol: { near: 0.01, far: 0.04 }, maxEdge: { near: 0.6, far: 2.5 },
  source: 3.0e6, voxel: 0.012, aoReach: 0.8, ground: -50,
  detail: { photo: 'eldergrove_dead_bark', tile: 0.6, size: 256 },
  photos: { wood: 'eldergrove_dead_bark' },
  groups: { plank_a: { pivot: [0, 0, -0.55] }, plank_b: { pivot: [0, 0, 0] }, plank_c: { pivot: [0, 0, 0.55] }, stringer: { pivot: [-0.95, 0, 0] },
    post: { pivot: [-POST.x, 0, 0] }, brace: { pivot: [0, 0, 0.16] }, lamp: { pivot: [LP.x, 0, LP.z] } },
  parts, displace, paint,
};
