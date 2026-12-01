// The Stormwall (region 7, Chapter VII: Cliffs of the Wrecklight): a slim band of high ground standing straight out of
// the sea on the east coast, its headlands over 400 m within half a kilometre of the water, coves between them. Cut by
// the region kit's `coast-band` (the land within 550 m of the sea along 4.2 km of coast, and the sea 220 m out). The map
// paints this coast as mesa and desert; here (regions.json `remap`) it is granite and sea heath. The wall from the
// edges' wall kit (game/src/edges/places.js), by side: on the land side sheer cliffs rise to the headlands' height
// with rock faces along them; on the sea side the sea stacks stand in the surf and the surf throws you back to the
// shingle. Inside: sea cliffs on the headlands, shingle beaches in the coves, sea stacks (kits/coast).
import { PLACES } from '../../edges/places.js';
import { FARLAND } from '../../edges/farland_stormwall.js';
import ROCKFACE from '../../edges/bake/rockface.baked.js';
import SEASTACK from '../../edges/bake/seastack.baked.js';
import { fbm, noise, smooth } from '../../noise.js';
import { coastKinds, coastScatter } from '../../kits/coast/index.js';

const P = PLACES.stormwall;
// which side of the border a spot is nearest: 1 the land side, 0 the sea side (from the cut's ground kinds along the
// border, smoothed along it), on an 16 m grid over the frame
export function side(world, x, z, want) {
  if (!world._side) {
    const B = world.D.border, n = B.length, C = world.D.coarse, raw = B.map(([bx, bz]) => {
      let s = 0, c = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const i = Math.round((bx + a * 30 - C.x0) / C.step), j = Math.round((C.z0 - (bz + b * 30)) / C.step); if (i < 0 || j < 0 || i >= C.n || j >= C.n) continue; s += C.k[j * C.n + i] === '2' ? 0 : 1; c++; }
      return c ? s / c : 1; });
    const sm = raw.map((_, i) => { let s = 0; for (let k = -2; k <= 2; k++) s += raw[(i + k + n) % n]; return s / 5; });
    const G = 16, N = Math.ceil(world.SIZE / G) + 1, F = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const px = -world.HALF + i * G, pz = -world.HALF + j * G; let bd = 1e18, bs = 1;
      for (let k = 0; k < n; k++) { const [ax, az] = B[k], [cx, cz] = B[(k + 1) % n], vx = cx - ax, vz = cz - az, t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1))), dx = px - ax - vx * t, dz = pz - az - vz * t, d2 = dx * dx + dz * dz;
        if (d2 < bd) { bd = d2; bs = sm[k] * (1 - t) + sm[(k + 1) % n] * t; } }
      F[j * N + i] = bs; }
    world._side = { G, N, F };
  }
  const { G, N, F } = world._side, gx = Math.min(N - 1.001, Math.max(0, (x + world.HALF) / G)), gz = Math.min(N - 1.001, Math.max(0, (z + world.HALF) / G)), i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j;
  const v = (F[j * N + i] * (1 - fx) + F[j * N + i + 1] * fx) * (1 - fz) + (F[(j + 1) * N + i] * (1 - fx) + F[(j + 1) * N + i + 1] * fx) * fz;
  return want === 'sea' ? 1 - v : v;
}
const CLIFF = P.walls.find(L => L.shape === 'cliff');
export default {
  ...P,
  walls: P.walls.filter(L => !L.shape),       // the cliff is raised by ground() below, by side; the rest by edge.js
  farland: FARLAND,
  side,
  pieces: {
    rockface: { tall: 16, solid: 4.5, wide: 10, low: 4, sink: 8.5, baked: ROCKFACE },
    seastack: { tall: 42, solid: 7, wide: 16, baked: SEASTACK },
  },
  // the sea: green-grey and cold, the sky in it at a glancing look
  water: { deep: [0.012, 0.045, 0.055], sky: 0.3 },
  // the land side's cliffs: from where they start (the kit's `from`) the ground climbs sheer to the headlands' height
  // (a little above the highest ground near the border), banded like the granite; where the land is already that high,
  // nothing is added. Sea-cut notches at the foot of the coast's steep faces.
  ground(world, x, z, h, L) {
    const s = side(world, x, z, 'land'); if (s < 0.02) return h;
    // the cliff's foot wanders in and out (buttresses and bays), its top breaks into peaks and notches
    const d = world.edgeD(x, z), wob = 0.035 * (fbm(x * 0.007, z * 0.007, 3) - 0.1) + 0.012 * (noise(x * 0.03, z * 0.03) - 0.5);
    const k = smooth(CLIFF.from, CLIFF.from + (CLIFF.to - CLIFF.from) * 0.45, d + wob);
    if (k <= 0) return h;
    const top = world.yTop || (world.yTop = world.D.yOffset + CLIFF.height + 140);
    const peak = Math.pow(1 - Math.abs(noise(x * 0.006 + 3, z * 0.006) * 2 - 1), 3), notch = smooth(0.62, 0.8, noise(x * 0.011 - 5, z * 0.011));
    const T = top + 160 * peak - 90 * notch + 50 * fbm(x * 0.004, z * 0.004, 3);
    // ribs down the face (gullies and buttresses, seen as the face's height steps) and ledges of the sheeting joints
    const rib = (1 - Math.abs(noise(x * 0.045, z * 0.045) * 2 - 1)) * 14, ledge = (Math.floor(h / 23) - h / 23) * 6;
    return Math.max(h, h + (T - h) * k * s + (rib + ledge) * k * (1 - k) * 4 * s);
  },
  paint(world, x, z, h, slope, sd, w, BM, BM2, o) {
    // shingle: the coves' beaches, grey stones from the waterline up the gentle shore
    if (sd >= 0 && sd < 22 && slope < 0.35) { const g = (1 - smooth(10, 22, sd)) * (1 - smooth(0.2, 0.35, slope)); BM2[o + 1] = Math.max(BM2[o + 1], 255 * g); BM[o] *= 1 - g; BM[o + 2] *= 1 - g; }
    // sea heath on the tops: short grass, thrift and heather (flowers), wind-bared rock on the high ground
    const hi = smooth(world.D.yOffset + 420, world.D.yOffset + 620, h), bare = hi * 0.6 * smooth(0.45, 0.7, noise(x * 0.02, z * 0.02));
    BM[o + 3] = Math.max(BM[o + 3], 255 * bare); BM[o] *= 1 - bare;
  },
  treeK: 0.25,                       // wind-shorn: the odd pine and birch in the coves' shelter
  species(world, x, z, sp, w, sd, R) { return R() < 0.7 ? 'pine' : 'birch'; },
  tree(world, x, z, h) { return h < world.D.yOffset + 260; },
  kinds: Q => coastKinds(Q),
  scatter: (world, K, R, f) => coastScatter(world, K, R, f, side),
  scatterLabel: 'the cliffs and coves',
  where(world, p) {
    const sd = world.shoreAt(p.x, p.z), h = world.h(p.x, p.z);
    return sd < -2 ? 'In the sea' : sd < 22 ? 'On the shingle' : h > world.D.yOffset + 300 ? 'High on the Stormwall' : 'On the cliffs';
  },
  bench: { spawn: 'Start, on the shingle', lake: 'Swimming in the cove', forest: 'On the headland', shore: 'Across the cove, looking back', crest: 'High on the cliffs, looking in', air: 'In the air over the coast' },
};
