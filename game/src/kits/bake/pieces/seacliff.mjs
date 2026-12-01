// The sea cliff (the Stormwall's kit, region 7): a stretch of the granite headlands' face, about 26 m along and 30 m
// high, standing out of the sea. Granite, not bedded rock: it breaks along joints into great blocks, the upright joints
// opened into clefts, the flat-lying sheeting joints into ledges where sea thrift and birds' white streaks gather; the
// blocks' edges rounded by the weather. At the foot the waves have cut a notch and left fallen blocks. Zoned like a real
// sea cliff: dark wet rock with weed at the water, a black lichen band, pale grey granite with yellow and white lichen
// above, a little turf and thrift on the ledges and the top. Front (-z) faces the sea; ground (the shore) at y = 0, the
// rock goes 5 m below it. Set along the coast (kits/coast) and on the land side's cliffs, turned to face out.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex, TAU } from '../../../edges/bake/lib.mjs';
import { grainOf, grainAt } from '../../../edges/bake/lib_stone.mjs';
const { sin, cos, abs, max, min, pow, exp } = Math;

// fracture planes: upright joints (the clefts) and a few sloping breaks; flat-ish tops
function joints(o, seed, n) {
  const C = [], a = o.half[0], t = o.half[1], H = o.height;
  for (let i = 0; i < n; i++) {
    const R = j => hashi(i, seed, 40 + j), az = R(0) * TAU, up = R(1) > 0.6, el = up ? 0.35 + 0.45 * R(2) : (R(2) - 0.5) * 0.25;
    const N = [cos(az) * cos(el), Math.sin(el), -sin(az) * cos(el)], y = up ? H * (0.55 + 0.4 * R(3)) : H * (R(3) * 1.05 - 0.05);
    const ext = abs(N[0]) * a + abs(N[2]) * t + (up ? abs(N[1]) * (H - y) : 0), depth = (0.05 + 0.1 * R(4)) * (a + t);
    C.push(up ? { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)] } : { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)], lo: y - H * 0.2, hi: y + H * 0.2 });
  }
  return C;
}
const notch = y => 1 - 0.12 * exp(-(((y - 1.2) / 1.1) ** 2));
const rock = o => radialPart({ round: 5.0, taper: [0.12, 0.1], ...o, cuts: [...joints(o, o.seed, o.nCuts || 8), { N: [0.08, 1, 0.12], c: [0, o.height * 0.93, 0] }], profile: o.notch ? notch : undefined });
// the face: five great blocks side by side (their fronts at z ~ -2), a buttress, and fallen blocks at the foot
const PARTS = [
  rock({ name: 'block 1', at: [-9.5, 0, 1.0], height: 26, sink: 5, half: [4.0, 4.2], slant: 0.15, warp: 0.9, lean: [0.03, 0.02], yaw: 0.06, seed: 21, notch: 1, nCuts: 9 }),
  rock({ name: 'block 2', at: [-3.6, 0, 0.6], height: 30, sink: 5, half: [3.6, 4.0], slant: -0.1, warp: 1.0, lean: [0.05, -0.02], yaw: -0.04, seed: 22, notch: 1, nCuts: 10 }),
  rock({ name: 'block 3', at: [2.2, 0, 1.2], height: 28, sink: 5, half: [3.8, 4.4], slant: 0.2, warp: 0.9, lean: [0.02, 0.03], yaw: 0.08, seed: 23, notch: 1, nCuts: 9 }),
  rock({ name: 'block 4', at: [8.4, 0, 0.8], height: 24, sink: 5, half: [3.7, 4.1], slant: -0.2, warp: 0.9, lean: [0.04, -0.03], yaw: -0.07, seed: 24, notch: 1, nCuts: 8 }),
  rock({ name: 'buttress', at: [5.0, 0, -3.0], height: 12, sink: 4, half: [2.2, 1.8], slant: 0.4, warp: 0.5, lean: [-0.06, 0.04], yaw: 0.5, seed: 25, notch: 1, nCuts: 6 }),
  rock({ name: 'fallen block 1', at: [-6.0, 0, -4.6], height: 2.6, sink: 1.5, half: [1.8, 1.4], round: 3.0, slant: 0.3, warp: 0.25, lean: [0.2, 0.15], yaw: 0.4, seed: 26, nCuts: 3 }),
  rock({ name: 'fallen block 2', at: [0.8, 0, -4.4], height: 1.8, sink: 1.5, half: [1.4, 1.1], round: 3.0, slant: -0.3, warp: 0.2, lean: [-0.15, 0.2], yaw: -0.7, seed: 27, nCuts: 3 }),
  rock({ name: 'fallen block 3', at: [10.5, 0, -3.8], height: 2.2, sink: 1.5, half: [1.6, 1.3], round: 3.0, slant: 0.1, warp: 0.2, lean: [0.1, -0.2], yaw: 1.2, seed: 28, nCuts: 3 }),
];
PARTS.forEach((p, i) => { p.index = i; });

// ------------------------------------------------------------------ the sculpting
const W1 = {}, W2 = {};
// the sheeting joints: flat-lying partings every 1.5 to 4 m, a little wavy (where ledges form)
const sheet = p => { const s = p[1] + 0.6 * fbm3(p[0] * 0.04, p[1] * 0.02, p[2] * 0.04, 2), k = Math.floor(s / 2.6), f = s / 2.6 - k; return { k, f }; };
function displace(p, n, level, part) {
  // the great blocks: rounded lumps between the joints (cellular noise, big), weathered back along the sheeting joints
  worley3(p[0] / 3.2, p[1] / 2.6, p[2] / 3.2, W1, 7 + part.index);
  let d = 0.35 * (0.5 - W1.f1) - 0.5 * (1 - sst(0, 0.18, W1.f2 - W1.f1)) + 0.25 * fbm3(p[0] * 0.15, p[1] * 0.15, p[2] * 0.15, 3);
  const S = sheet(p); d -= 0.22 * pow(max(0, 1 - abs(S.f - 0.5) * 2), 14) * (1 - sst(0.6, 0.9, abs(n[1])));
  if (level === 'mid') return d;
  // grain: granite's crystals, small pits, and flaking skins
  worley3(p[0] / 0.35, p[1] / 0.35, p[2] / 0.35, W2, 13);
  d += 0.035 * (0.5 - W2.f1) - 0.03 * (1 - sst(0, 0.06, W2.f2 - W2.f1)) * sst(0.4, 0.7, noise3(p[0] * 0.3, p[1] * 0.3, p[2] * 0.3));
  return d + 0.01 * fbm3(p[0] * 6, p[1] * 6, p[2] * 6, 3) + 0.003 * noise3(p[0] * 40, p[1] * 40, p[2] * 40);
}

// ------------------------------------------------------------------ the painting
const GRAN = [0.15, 0.145, 0.14], GRAN_P = [0.21, 0.19, 0.17], WET = [0.025, 0.026, 0.028], WEED = [0.03, 0.04, 0.018], BLACK = [0.02, 0.02, 0.022];
const YEL = [0.3, 0.24, 0.05], WHITE = [0.36, 0.36, 0.34], TURF = hex('#3e5a34'), THRIFT = [0.38, 0.12, 0.2];
let GR = null; const _c = [0, 0, 0], _m = [0, 0, 0];
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  if (!GR) GR = grainOf(T.cliff, 10);
  const { p, n } = s, g = 0.55 + 0.45 * min(1.8, grainAt(GR, p, n, 1.2));
  triplanar(T.cliff, p, n, 4.5, 4, _c); const l = clamp(lumOf(_c) / lumOf(T.cliff.mean), 0.4, 1.8);
  let c = mix3(GRAN, GRAN_P, sst(0.3, 0.7, noise3(p[0] * 0.08, p[1] * 0.06, p[2] * 0.08))).map(x => x * l * g);
  // salt-and-pepper crystals
  worley3(p[0] / 0.012, p[1] / 0.012, p[2] / 0.012, W2, 77); const cr = hashi(W2.id * 1e6, 3); c = c.map(x => x * (cr < 0.15 ? 0.45 : cr > 0.85 ? 1.35 : 1));
  // the zones, by height above the water (the sea at y ~ 0.4)
  const y = p[1] + 0.4 * fbm3(p[0] * 0.2, 0, p[2] * 0.2, 2);
  c = mix3(c, WEED, 1 - sst(-0.2, 0.6, y));
  c = mix3(c, WET, (1 - sst(0.6, 1.8, y)) * sst(-0.2, 0.6, y));
  c = mix3(c, BLACK, sst(1.4, 2.0, y) * (1 - sst(2.8, 4.0, y)) * 0.85);
  const up = sst(3.5, 6, y);
  c = mix3(c, YEL, up * 0.55 * sst(0.55, 0.7, noise3(p[0] * 1.1 + 20, p[1] * 1.1, p[2] * 1.1)) * (1 - s.cav));
  c = mix3(c, WHITE, up * 0.45 * sst(0.58, 0.72, noise3(p[0] * 0.9 - 7, p[1] * 0.9, p[2] * 0.9)) * (1 - s.cav));
  // birds' white streaks below the ledges
  const ledge = sst(0.55, 0.85, n[1]), S = sheet(p);
  c = mix3(c, WHITE, up * (1 - sst(0.5, 0.85, abs(n[1]))) * sst(0.8, 0.97, S.f) * sst(0.55, 0.8, noise3(p[0] * 3, p[1] * 0.3, p[2] * 3)) * 0.55);
  c = c.map(x => x * (1 - 0.55 * s.cav) * (1 - 0.45 * s.crev) * (1 + 0.3 * s.conv));
  // turf and thrift on the ledges and the top
  const turf = up * ledge * sst(0.3, 0.6, s.ao) * sst(0.35, 0.55, fbm3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5, 3) + 0.4);
  triplanar(T.moss, p, [0, 1, 0], 2.2, 4, _m); const ml = lumOf(_m) / (lumOf(T.moss.mean) || 1);
  const thr = sst(0.72, 0.82, noise3(p[0] * 2.5, p[1] * 2.5, p[2] * 2.5));
  const over = mix3([TURF[0] * ml, TURF[1] * ml, TURF[2] * ml], THRIFT, thr * 0.8);
  return { col: c, moss: clamp(turf), over };
}

export default {
  title: 'Sea cliff',
  atlas: 2048,
  maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
  budget: { near: 3600, far: 600 },
  maxEdge: { near: 3.2, far: 14 },
  uvTol: { near: 0.22, far: 0.6 },
  spacing: 0.04,
  voxel: 0.14, aoReach: 7,
  rockLuminance: 0.11,
  detail: { photo: 'shared_rock_cliff', tile: 1.6, size: 256 },
  photos: { cliff: 'shared_rock_cliff', moss: 'thorn_moss_ground' },
  parts: PARTS,
  displace, paint,
};
