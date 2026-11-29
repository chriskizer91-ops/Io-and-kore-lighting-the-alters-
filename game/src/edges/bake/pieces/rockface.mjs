// The rock face (wall kit piece `rockface`): a tall craggy face of banded rock, four slabs leaning together with two
// fallen blocks at their foot, about 10 m wide and 15 m tall. Used along ridges and cliffs (Mirrormere's crater rim,
// the Stormwall); Red Mesas tints the same bake red in the game's shader.
// The face toward the region's middle is -z (wallkit.js turns every piece so). Ground at y = 0; the slabs go 9 m
// below it, so on slopes and cliff tops they reach on down (wallkit.js stands them on the lowest ground under them).
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex, TAU } from '../lib.mjs';

// fracture planes for a slab (its upright frame): mostly upright splits running a few metres, a few sloping cuts
// across the top, each 0.2 to 1 m deep, so the outline is angular, not round (radialPart pushes what lies past them
// back onto them)
function fractures(o, seed) {
  const C = [], a = o.half[0], t = o.half[1], H = o.height, small = H < 3, n = small ? 3 : 9;
  for (let i = 0; i < n; i++) {
    const R = j => hashi(i, seed, 40 + j), az = R(0) * TAU, up = R(1) >= 0.7, el = up ? 0.35 + 0.5 * R(2) : (R(2) - 0.5) * 0.5;
    const N = [Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)], y = up ? H * (0.55 + 0.4 * R(3)) : H * (R(3) * 1.1 - 0.1);
    const ext = Math.abs(N[0]) * a + Math.abs(N[2]) * t + (up ? Math.abs(N[1]) * (H - y) : 0), depth = (small ? 0.1 : 0.2) + (small ? 0.25 : 0.8) * R(4);
    C.push(up ? { N, c: [N[0] * (ext - depth), y + N[1] * 0, N[2] * (ext - depth)] } : { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)], lo: y - 3, hi: y + 3 });
  }
  return C;
}
const slab = o => radialPart({ ...o, cuts: fractures(o, o.seed) });

export default {
  title: 'Rock face',
  atlas: 1024,                                    // every map is baked at this size ...
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 512 }, // ... and packed at these
  budget: { near: 3900, far: 560 },               // triangles
  maxEdge: { near: 1.5, far: 7 },                 // metres
  spacing: 0.015,                                 // source model: metres between its points
  rockLuminance: 0.11,                            // bare rock's mean brightness (linear): the valley's rocks are about 0.10
  detail: { photo: 'shared_rock_cliff', tile: 1.4, size: 256 }, // a small tiling grain for when you stand close (shader)
  photos: { cliff: 'shared_rock_cliff', mossy: 'thorn_rock_mossy', stone: 'wilds_boulder_stone', moss: 'thorn_moss_ground' },
  parts: [
    slab({ name: 'middle slab', sink: 9, at: [0.2, 0, 0.3], height: 15.2, half: [2.15, 1.35], round: 4.2, taper: [0.24, 0.2], slant: 0.32, warp: 0.75, lean: [0.1, 0.02], yaw: 0.08, seed: 1 }),
    slab({ name: 'left slab', sink: 9, at: [-3.3, 0, 0.05], height: 12.0, half: [1.9, 1.25], round: 4.0, taper: [0.26, 0.2], slant: -0.42, warp: 0.75, lean: [0.06, -0.12], yaw: -0.15, seed: 2 }),
    slab({ name: 'right slab', sink: 9, at: [3.15, 0, 0.2], height: 13.4, half: [1.8, 1.3], round: 4.0, taper: [0.22, 0.2], slant: 0.45, warp: 0.75, lean: [0.08, 0.11], yaw: 0.2, seed: 3 }),
    slab({ name: 'back slab', sink: 9, at: [0.7, 0, 2.1], height: 10.6, half: [2.7, 1.3], round: 3.8, taper: [0.28, 0.2], slant: -0.25, warp: 0.8, lean: [0.13, -0.03], yaw: 0.35, seed: 4 }),
    slab({ name: 'fallen block', at: [-1.75, 0, -2.05], height: 1.45, sink: 0.6, half: [1.2, 0.95], round: 2.7, taper: [0.12, 0.12], slant: 0.2, warp: 0.15, lean: [0.28, 0.18], yaw: 0.7, seed: 5 }),
    slab({ name: 'small block', at: [2.55, 0, -1.95], height: 1.0, sink: 0.5, half: [0.85, 0.7], round: 2.6, taper: [0.1, 0.1], slant: -0.15, warp: 0.12, lean: [-0.2, 0.3], yaw: -0.4, seed: 6 }),
  ],
  displace, paint,
};

// layers of the rock (they lean with each slab): beds of uneven thickness, mostly thin, a few thick. Which bed a
// point is in (k), how far it is from the bed's bottom and top (metres), and its group (beds between the deeper partings,
// which the upright joints run through)
const BEDS = new Map();
function bedsOf(part) {
  let B = BEDS.get(part); if (B) return B;
  const R = (i, j) => hashi(i, part.seed, j), at = [-11]; let g = 0; const grp = [0], deep = [1];
  for (let i = 0; at[i] < 24; i++) { const h = R(i, 1); at.push(at[i] + 0.22 + 1.9 * h * h * h + 0.25 * R(i, 2)); const d = R(i, 3); deep.push(d); if (d > 0.72) g++; grp.push(g); }
  BEDS.set(part, B = { at, grp, deep }); return B;
}
function strata(p, part) {
  const L = part.local(p[0], p[1], p[2]), B = bedsOf(part);
  const s = L[1] + 0.1 * L[0] - 0.05 * L[2] + 0.35 * fbm3(L[0] * 0.11 + part.seed * 5, L[1] * 0.05, L[2] * 0.11, 2);
  let lo = 0, hi = B.at.length - 1; if (s <= B.at[0]) return { k: 0, below: 0, above: 1, g: 0, L, deep: 1 };
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B.at[m] <= s) lo = m; else hi = m; }
  return { k: lo, below: s - B.at[lo], above: B.at[lo + 1] - s, g: B.grp[lo], L, deepB: B.deep[lo], deepA: B.deep[lo + 1] };
}
const W1 = {}, W2 = {}, W3 = {};
// how far to push the surface out (metres) at p, whose smooth direction is n. 'mid' is the large shape the in-game
// model follows; 'hi' adds everything finer, which only the maps carry.
function displace(p, n, level, part) {
  const S = strata(p, part), { k, L } = S, small = part.o.height < 3;
  const side = 1 - sst(0.5, 0.85, Math.abs(n[1])), top = sst(0.35, 0.8, n[1]);
  const hk = hashi(k, part.seed), hk2 = hashi(k, part.seed, 7);
  let d = 0;
  // 1. beds: hard ones stand out as ledges (sharp top edge, a little undercut below), soft ones are worn back
  if (!small) {
    let prot = hk < 0.4 ? -0.06 - 0.1 * hk2 : 0.03 + 0.2 * hk2;
    prot *= Math.max(0, 0.2 + 1.5 * (0.5 + 0.5 * noise3(L[0] * 0.35 + k * 3.1, L[1] * 0.2, L[2] * 0.35))); // ledges come and go along their length
    const edge = sst(0, 0.04, S.above) * sst(0, 0.07, S.below);
    // partings: most are hairlines, the deep ones open grooves
    const gA = S.deepA > 0.8 ? 0.07 * S.deepA : 0.012, gB = S.deepB > 0.8 ? 0.07 * S.deepB : 0.012;
    d += side * (prot * (0.25 + 0.75 * edge) - gA * (1 - sst(0, 0.03, S.above)) - gB * (1 - sst(0, 0.03, S.below)));
  }
  // 2. joints: a few upright cracks, a few metres apart, running through a group of beds; blocks stand out unevenly
  worley3(L[0] / 2.9 + S.g * 0.43, L[1] / (small ? 1.5 : 9), L[2] / 2.9, W1, part.seed * 13);
  const open = sst(-0.25, 0.25, noise3(L[0] * 0.4, L[1] * 0.25, L[2] * 0.4 + 3)); // some joints are shut
  const jc = (1 - sst(0, 0.018, W1.f2 - W1.f1)) * (0.35 + 0.65 * open);
  d += -0.17 * jc * (0.4 + 0.6 * side) + side * 0.3 * (W1.id - 0.5);
  // 3. the tops: broken into blocks at different heights, a crag
  worley3(L[0] / 1.1, L[1] / 2.5, L[2] / 1.1, W3, part.seed * 29);
  d += top * (small ? 0.12 : 0.8) * (W3.id - 0.4) * sst(0.45, 0.85, n[1]);
  // 4. big lumps
  d += 0.22 * fbm3(p[0] * 0.3, p[1] * 0.2, p[2] * 0.3, 3);
  if (level === 'mid') return d;
  // 5. chips: angular facets, each cell of rock flaked off at its own slant (two sizes)
  worley3(p[0] / 0.9, p[1] / 0.7, p[2] / 0.9, W2, 77);
  { const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
    d += 0.07 * clamp((p[0] / 0.9 - W2.cx) * gx + (p[1] / 0.7 - W2.cy) * gy + (p[2] / 0.9 - W2.cz) * gz, -0.8, 0.8); }
  worley3(p[0] / 0.22, p[1] / 0.18, p[2] / 0.22, W3, 91);
  { const gx = hashi(W3.id * 1e6, 4) - 0.5, gy = hashi(W3.id * 1e6, 5) - 0.5, gz = hashi(W3.id * 1e6, 6) - 0.5;
    d += 0.02 * clamp((p[0] / 0.22 - W3.cx) * gx + (p[1] / 0.18 - W3.cy) * gy + (p[2] / 0.22 - W3.cz) * gz, -0.8, 0.8); }
  // 6. hairline cracks wandering across the faces, and grain
  d -= 0.02 * (1 - sst(0, 0.01, Math.abs(noise3(L[0] * 0.7, L[1] * 1.1, L[2] * 0.7)))) * side;
  d += 0.008 * fbm3(p[0] * 7, p[1] * 7, p[2] * 7, 3) + 0.003 * noise3(p[0] * 31, p[1] * 31, p[2] * 31);
  return d;
}

// the colour of the surface at a point, painted from the photos
const MOSS = hex('#3d5f3a'), LICHEN = [0.2, 0.21, 0.17], SOOT = [0.035, 0.032, 0.045];
const _c = [0, 0, 0], _s = [0, 0, 0], _m = [0, 0, 0];
function paint(s, T) {
  const { p, n, part } = s, { k } = strata(p, part);
  const side = 1 - sst(0.5, 0.85, Math.abs(n[1]));
  // the grey cliff photo on the sides, the mossy boulder photo looking down; the rounded boulder stone in patches
  triplanar([T.cliff, T.mossy], p, n, 5.5, 4, _c);
  triplanar(T.stone, p, n, 3.1, 4, _s);
  const patch = sst(-0.15, 0.35, fbm3(p[0] * 0.18 + 9, p[1] * 0.12, p[2] * 0.18, 3)) * 0.55;
  let c = mix3(_c, [_s[0] * 0.85, _s[1] * 0.85, _s[2] * 0.85], patch);
  { const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; c = mix3(c, [l * 0.97, l * 0.97, l * 1.1], 0.55); } // the photos' violet halved
  // banded: every bed its own tone, some dark shaly bands
  const hk = hashi(k, part.seed, 3), hk2 = hashi(k, part.seed, 5);
  const tone = hk < 0.18 ? 0.6 : 0.82 + 0.36 * hk2;
  c = [c[0] * tone * (1 + 0.07 * (hk2 - 0.5)), c[1] * tone, c[2] * tone * (1 - 0.1 * (hk2 - 0.5))];
  // cracks dark, worn edges pale
  const dk = (1 - 0.5 * s.cav) * (1 - 0.35 * s.crev) * (1 + 0.6 * s.conv);
  c = [c[0] * dk, c[1] * dk, c[2] * dk];
  // dark rain streaks running down the faces, pale lichen in spots
  const streak = side * sst(0.1, 0.55, noise3(p[0] * 1.4, p[1] * 0.06, p[2] * 1.4)) * (0.6 + 0.4 * sst(0, 6, p[1]));
  c = mix3(c, [c[0] * 0.62, c[1] * 0.62, c[2] * 0.64], streak);
  const lich = sst(0.42, 0.6, noise3(p[0] * 2.3 + 40, p[1] * 2.3, p[2] * 2.3)) * sst(0.1, 0.5, noise3(p[0] * 0.3, p[1] * 0.3, p[2] * 0.3 + 7)) * (1 - s.cav);
  c = mix3(c, [LICHEN[0] * 1.6, LICHEN[1] * 1.6, LICHEN[2] * 1.6], 0.45 * lich);
  // the foot: darker, damp, where the soil splashes up
  c = mix3(c, SOOT, 0.45 * (1 - sst(-0.2, 1.4, p[1])) * sst(-2.5, -1, p[1])); // (below that the rock goes on down, for cliff tops)
  // moss: on what faces up and is open to the sky, in the cracks low down, and creeping up from the ground
  const mn = 0.5 + 0.5 * fbm3(p[0] * 0.6, p[1] * 0.6, p[2] * 0.6, 3);
  let moss = sst(0.4, 0.78, n[1]) * sst(0.25, 0.6, s.ao) * sst(0.25, 0.55, mn);
  moss = Math.max(moss, side * s.crev * sst(0.4, 0.7, mn) * (1 - sst(1, 5, p[1])) * 0.9);
  moss = Math.max(moss, (1 - sst(0.0, 0.9, p[1])) * sst(-2, -0.8, p[1]) * sst(0.35, 0.6, mn) * 0.85);
  // the moss's own colour is set outright (the valley's moss green, its light and dark from the moss photo)
  triplanar(T.moss, p, [0, 1, 0], 2.2, 4, _m);
  const ml = (0.2126 * _m[0] + 0.7152 * _m[1] + 0.0722 * _m[2]) / ((0.2126 * T.moss.mean[0] + 0.7152 * T.moss.mean[1] + 0.0722 * T.moss.mean[2]) || 1);
  return { col: c, moss: clamp(moss), over: [MOSS[0] * ml, MOSS[1] * ml, MOSS[2] * ml] };
}
