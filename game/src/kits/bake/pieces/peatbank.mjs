// The peat bank (Bogmire Fen's kit, region 3): a cut bank of black peat at the water's edge, where the peat cutters
// worked before the fen went dark. About 4.4 m long, 2.4 m deep, standing 1.1 m out of the water: the front is the
// old cut, in two steps (spade-width benches), its face fibrous and layered (the bedding of a thousand years of moss,
// bands of paler fibre, the odd bog-oak root sticking out), the spade marks still in it; the top a turf of tussock
// grass and moss that overhangs the cut and breaks off in clods; the back slopes away into the fen. A few cut turves
// lie stacked on the lower step. Water up to about 0.25 m. Ground (and water) at y = 0; the cut face looks toward -z.
import { radialPart, noise3, fbm3, worley3, hashi, rng, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart, barkRelief, alongPhoto } from '../../../edges/bake/lib_wood.mjs';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;

const WATER = 0.25;
const R = rng(911), parts = [];
const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);

// the bank: a boxy body whose front (-z) is cut in two steps: the upper bench (cut back to z = -0.35, from 1.1 m down
// to 0.6 m) and the lower bench (z = -0.85, 0.6 m down to the water)
parts.push(role(radialPart({ name: 'bank low', at: [0, 0, 0.1], height: 0.6, sink: 0.6, half: [2.3, 0.95], round: 4.5, taper: [0.04, 0.08], warp: 0.1, seed: 1,
  cuts: [{ N: [0, 0, -1], c: [0, 0, -0.85] }, { N: [-0.97, 0, -0.24], c: [-2.1, 0, 0] }, { N: [0.97, 0, -0.24], c: [2.05, 0, 0] }] }), 'bank', { minTris: { near: 260, far: 60 } }));
parts.push(role(radialPart({ name: 'bank high', at: [0, 0, 0.45], height: 1.12, sink: 0.3, half: [2.2, 0.8], round: 4.5, taper: [0.05, 0.3], slant: -0.02, warp: 0.12, seed: 2,
  cuts: [{ N: [0, 0, -1], c: [0, 0, -0.35] }, { N: [-0.97, 0, -0.24], c: [-2.0, 0, 0] }, { N: [0.97, 0, -0.24], c: [1.95, 0, 0] }] }), 'bank', { minTris: { near: 300, far: 70 } }));
// the turf on top, overhanging the cut a hand's width; and two clods broken off it, lying on the lower step
parts.push(role(radialPart({ name: 'turf', at: [0, 1.0, 0.43], height: 0.2, sink: 0.08, half: [2.12, 0.86], round: 3.2, taper: [0.03, 0.03], warp: 0.08, seed: 2 }), 'turf', { minTris: { near: 160, far: 40 } }));
[[-1.1, -0.7, 0.32], [0.9, -0.62, 0.26]].forEach(([x, z, s], i) => parts.push(role(radialPart({ name: `clod ${i + 1}`, at: [x, 0.58, z], height: s * 0.7, sink: 0.05, half: [s, s * 0.8], round: 2.4, warp: 0.05, yaw: R() * TAU, lean: [(R() - 0.5) * 0.5, (R() - 0.5) * 0.5], seed: 10 + i }), 'clod', { minTris: { near: 40, far: 12 } })));
// cut turves stacked on the lower step to dry (as the cutters left them)
for (let k = 0; k < 4; k++) { const x = 1.5 + (k % 2) * 0.34 - 0.17, y = 0.6 + floorK(k) * 0.14, z = -0.62;
  parts.push(role(radialPart({ name: `turf brick ${k + 1}`, at: [x, y, z], height: 0.13, sink: 0.0, half: [0.16, 0.24], round: 5, taper: [0.02, 0.02], warp: 0.012, yaw: (k > 1 ? PI / 2 : 0) + (R() - 0.5) * 0.2, seed: 20 + k }), 'brick', { minTris: { near: 30, far: 12 } })); }
function floorK(k) { return k > 1 ? 1 : 0; }
// bog-oak roots sticking out of the cut face: black, hard, old
[[[-0.6, 0.45, -0.75], [-0.5, 0.42, -1.15], [-0.32, 0.36, -1.3]], [[1.2, 0.82, -0.25], [1.32, 0.86, -0.55]]].forEach((pts, i) =>
  parts.push(role(tubePart({ name: `bog oak ${i + 1}`, points: pts, radius: t => 0.06 - 0.03 * t, ends: [0.3, 0.3], seed: 40 + i }), 'oak', { minTris: { near: 24, far: 8 } })));

// ---------------------------------------------------------------- shape
const W1 = {}, W2 = {};
function onFace(p, n) { return n[2] < -0.55 && p[1] > -0.1; }  // the cut faces
function displace(p, n, level, part, u, v) {
  if (part.role === 'bank') {
    let d = 0.05 * fbm3(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, 3);
    if (level === 'mid') return d;
    if (onFace(p, n)) {
      // the bedding: thin layers, some standing proud, some eroded back; fibres along them; spade marks across
      const bed = p[1] * 22 + 1.5 * noise3(p[0] * 0.8, p[1] * 2, 0), lay = sin(bed) * 0.5 + 0.5;
      d += 0.012 * lay + 0.01 * sst(0.55, 0.8, noise3(p[0] * 0.6, p[1] * 9, 3)) - 0.008;
      d += 0.004 * fbm3(p[0] * 40, p[1] * 140, p[2] * 40, 3);                                  // fibres, flat
      const sp = (p[0] + 0.03 * noise3(p[1] * 3, 1, 2)) / 0.22, f = sp - Math.floor(sp);       // spade cuts, 22 cm wide
      d -= 0.01 * pow(1 - abs(f - 0.5) * 2, 6) * (1 - sst(0.4, 0.9, noise3(p[0] * 0.5, p[1], 9)));
      d -= 0.025 * sst(0.6, 0.85, noise3(p[0] * 3, p[1] * 3, 7));                               // crumbled hollows
    } else {
      d += 0.02 * fbm3(p[0] * 4, p[1] * 4, p[2] * 4, 3);
      worley3(p[0] / 0.25, p[1] / 0.25, p[2] / 0.25, W1, 3); d += 0.03 * (0.5 - W1.f1) * sst(0.3, 0.8, n[1]);
    }
    return d;
  }
  if (part.role === 'turf' || part.role === 'clod') {
    let d = 0.03 * fbm3(p[0] * 2, p[1] * 2, p[2] * 2, 3);
    if (level === 'mid') return d;
    // tussocks: knobbly clumps of grass on top, roots hanging below the lip
    worley3(p[0] / 0.18, p[1] / 0.18, p[2] / 0.18, W1, 9);
    d += 0.06 * sst(0.2, 0.8, n[1]) * pow(clamp(1 - W1.f1), 2);
    d += 0.012 * fbm3(p[0] * 60, p[1] * 60, p[2] * 60, 2) * (0.5 + 0.5 * sst(0, 0.7, n[1]));     // blades
    d += 0.01 * (1 - abs(noise3(p[0] * 30, p[1] * 8, p[2] * 30)) * 2) * sst(0.2, -0.5, n[1]);    // roots below
    return d;
  }
  if (part.role === 'brick') { if (level === 'mid') return 0; return 0.004 * fbm3(p[0] * 30, p[1] * 60, p[2] * 30, 3) - 0.006 * sst(0.6, 0.9, noise3(p[0] * 9, p[1] * 9, p[2] * 9)); }
  const A = part.at(u, v); if (level === 'mid') return 0.08 * A.r * noise3(A.s * 3, part.seed, 1);
  return 0.012 * barkRelief(A.a * A.r, A.s, 0.03, part.seed) - 0.004 * sst(0.5, 0.8, noise3(A.a * 3, A.s * 4, part.seed));
}

// ---------------------------------------------------------------- colour (set outright, linear)
const PEAT = [0.035, 0.022, 0.014], PEAT_L = [0.07, 0.048, 0.03], FIBRE = [0.11, 0.08, 0.05], TURF = [0.06, 0.08, 0.035], DEADG = [0.13, 0.11, 0.06], BOGOAK = [0.018, 0.016, 0.016], SCUM = [0.12, 0.12, 0.095];
const _c = [0, 0, 0], _m = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function water(c, y, p) {
  const h = y - WATER - 0.02 * noise3(p[0] * 3, 0, p[2] * 3), wet = 1 - sst(-0.02, 0.15, h), damp = 1 - sst(0.1, 0.5, h), scum = sst(-0.05, -0.01, h) * (1 - sst(0, 0.03, h));
  c = mix3(c, [c[0] * 0.55, c[1] * 0.55, c[2] * 0.58], damp * 0.6); c = mix3(c, [c[0] * 0.35, c[1] * 0.38, c[2] * 0.4], wet); return mix3(c, SCUM, scum * 0.6);
}
function paint(s, T) {
  const { p, n, part } = s;
  if (part.role === 'oak') { alongPhoto(T.bark, s.u, part.at(s.u, s.v).s, part.uLen, 0.25, _c); const l = clamp(lum(_c) / lum(T.bark.mean), 0.5, 1.8); return { col: water(BOGOAK.map(x => x * l), p[1], p), moss: 0 }; }
  if (part.role === 'bank' || part.role === 'brick') {
    triplanar(T.peat, p, n, 0.9, 4, _c);
    const l = clamp(lum(_c) / lum(T.peat.mean), 0.4, 1.8);
    const face = onFace(p, n) || part.role === 'brick';
    // the cut face: dark peat in bands, some paler and fibrous (sphagnum layers), worn edges paler
    const bed = sin(p[1] * 22 + 1.5 * noise3(p[0] * 0.8, p[1] * 2, 0)) * 0.5 + 0.5, pale = sst(0.55, 0.8, noise3(p[0] * 0.6, p[1] * 9, 3));
    let c = mix3(PEAT, PEAT_L, face ? 0.3 * bed + 0.5 * pale : 0.2).map(x => x * (0.7 + 0.35 * l));
    triplanar(T.fibre, p, n, 0.35, 4, _m); const fl = clamp(lum(_m) / lum(T.fibre.mean), 0.4, 2);
    c = mix3(c, FIBRE.map(x => x * fl), face ? 0.25 * sst(1.0, 1.6, fl) : 0);
    c = c.map(x => x * (1 - 0.5 * s.cav) * (1 + 0.4 * s.conv));
    // the back and sides away from the cut: grown over with moss and grass
    const grown = (1 - (face ? 1 : 0)) * sst(0.1, 0.6, n[1]) * sst(0.2, 0.6, p[1]);
    triplanar(T.grass, p, n, 1.2, 4, _m); const gl = clamp(lum(_m) / lum(T.grass.mean), 0.5, 1.7);
    c = mix3(c, TURF.map(x => x * gl), grown);
    return { col: water(c, p[1], p), moss: 0 };
  }
  // the turf and clods: tussock grass, green and dead straw mixed, roots dark below
  triplanar(T.grass, p, n, 0.8, 4, _c);
  const l = clamp(lum(_c) / lum(T.grass.mean), 0.5, 1.7), deadg = sst(0.2, 0.7, fbm3(p[0] * 2.5, p[1] * 2.5, p[2] * 2.5, 2) + 0.2);
  let c = mix3(TURF, DEADG, deadg * 0.6).map(x => x * l);
  c = mix3(c, PEAT.map(x => x * 1.4), sst(0.1, -0.5, n[1]));                                          // roots and peat under the lip
  return { col: water(c.map(x => x * (1 - 0.45 * s.cav)), p[1], p), moss: 0 };
}

export default {
  title: 'Peat bank',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 1500, far: 240 },
  maxEdge: { near: 1.0, far: 3 },
  uvTol: { near: 0.06, far: 0.25 },
  spacing: 0.0075,
  voxel: 0.05, aoReach: 1.8, aoRays: 36,
  gain: 1,
  photos: { peat: 'thorn_bramble_ground', fibre: 'eldergrove_dead_bark', grass: 'bogmire_bank_grass', bark: 'eldergrove_elder_bark' },
  parts, displace, paint,
};
