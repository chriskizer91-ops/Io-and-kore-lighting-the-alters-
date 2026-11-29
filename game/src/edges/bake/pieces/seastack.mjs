// The sea stack (wall kit piece `seastack`): a column of layered sea rock about 40 m tall standing in the surf off the
// Stormwall (ch. VII), with a lower shoulder fused to its side, a small outlier and two boulders in the surf. The sea
// has cut a notch round it at the waterline (the wall kit stands it in deep water with its foot 0.8 m under the
// surface); above the notch the rock is pitted by spray; the beds stand out as ledges; the top is grassy and pale with
// the streaks of the birds that nest on the ledges. Zoned like a real sea cliff: dark wet rock and weed at the water,
// pale barnacles just above, a band of black lichen, warm lichen patches higher up.
// Ground (sea bed) at y = 0, the rock goes 6 m below it. Turned like every piece: -z faces the region's middle.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex, TAU } from '../lib.mjs';
import { grainOf, grainAt } from '../lib_stone.mjs';

// the waterline notch: the rock's width by height (1 = as the shape is), cut in by the waves round y = 1.4
const notch = (depth) => (y) => 1 - depth * Math.exp(-(((y - 1.4) / 1.25) ** 2)) + 0.25 * depth * Math.exp(-(((y - 3.4) / 1.0) ** 2));
// fracture planes (as the rock face's): mostly upright splits, a few sloping cuts across the top
function fractures(o, seed, n = 9) {
  const C = [], a = o.half[0], t = o.half[1], H = o.height;
  for (let i = 0; i < n; i++) {
    const R = j => hashi(i, seed, 40 + j), az = R(0) * TAU, up = R(1) >= 0.68, el = up ? 0.3 + 0.5 * R(2) : (R(2) - 0.5) * 0.35;
    const N = [Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)], y = up ? H * (0.6 + 0.35 * R(3)) : H * (R(3) * 1.05 - 0.05);
    const ext = Math.abs(N[0]) * a + Math.abs(N[2]) * t + (up ? Math.abs(N[1]) * (H - y) : 0), depth = (0.06 + 0.12 * R(4)) * (a + t);
    C.push(up ? { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)] } : { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)], lo: y - H * 0.18, hi: y + H * 0.18 });
  }
  return C;
}
// the top: a few flat breaks across it at slightly different slopes, so it ends in a broken, near-flat table
const tops = (H, seed, n = 3) => Array.from({ length: n }, (_, i) => { const R = j => hashi(i, seed, 90 + j), az = R(0) * TAU, el = 1.25 + 0.25 * R(1);
  const N = [Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)]; return { N, c: [0, H * (0.9 - 0.06 * R(2)), 0] }; });
const rock = o => radialPart({ ...o, cuts: [...fractures(o, o.seed, o.nCuts), ...(o.flat ? tops(o.height, o.seed, o.flat) : [])], profile: o.notch ? notch(o.notch) : undefined });

const PARTS = [
  rock({ name: 'stack', at: [0, 0, 0], height: 42, sink: 6, half: [6.0, 5.0], round: 4.6, taper: [0.17, 0.14], slant: 0.12, warp: 1.6, lean: [0.025, -0.035], yaw: 0.2, seed: 11, notch: 0.17, nCuts: 13, flat: 3 }),
  rock({ name: 'shoulder', at: [6.6, 0, 1.6], height: 22, sink: 6, half: [3.6, 3.1], round: 4.2, taper: [0.2, 0.18], slant: -0.3, warp: 1.0, lean: [0.04, 0.07], yaw: -0.5, seed: 12, notch: 0.2, nCuts: 9, flat: 2 }),
  rock({ name: 'outlier', at: [-8.6, 0, -3.8], height: 8, sink: 4, half: [2.3, 1.9], round: 3.6, taper: [0.25, 0.25], slant: 0.4, warp: 0.4, lean: [-0.08, 0.1], yaw: 0.9, seed: 13, notch: 0.22, nCuts: 6, flat: 1 }),
  rock({ name: 'boulder', at: [-2.8, 0, -6.6], height: 2.0, sink: 2, half: [1.9, 1.5], round: 2.6, taper: [0.15, 0.15], slant: 0.2, warp: 0.2, lean: [0.2, 0.15], yaw: 0.4, seed: 14, nCuts: 3 }),
  rock({ name: 'small boulder', at: [4.4, 0, -5.6], height: 1.4, sink: 2, half: [1.4, 1.2], round: 2.5, taper: [0.12, 0.12], slant: -0.2, warp: 0.15, lean: [-0.15, 0.2], yaw: -0.7, seed: 15, nCuts: 3 }),
];

export default {
  title: 'Sea stack',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 512 },
  budget: { near: 4000, far: 600 },
  maxEdge: { near: 3.2, far: 14 },
  uvTol: { near: 0.22, far: 0.6 },
  spacing: 0.036,
  voxel: 0.12, aoReach: 6,
  rockLuminance: 0.1,
  detail: { photo: 'shared_rock_cliff', tile: 1.6, size: 256 },
  photos: { cliff: 'shared_rock_cliff', mossy: 'thorn_rock_mossy', stone: 'wilds_boulder_stone', moss: 'thorn_moss_ground' },
  parts: PARTS,
  displace, paint,
};

// beds of the rock, flat-lying with a slight dip (the same beds run through every part): which bed a point is in,
// how far from its bottom and top, and whether the bed is hard (stands out as a ledge) or soft (worn back)
const BED = (() => { const at = [-8]; for (let i = 0; at[i] < 50; i++) { const h = hashi(i, 3, 1); at.push(at[i] + 0.22 + 1.6 * h * h * h + 0.3 * hashi(i, 3, 2)); } return at; })();
function bedOf(p) {
  const s = p[1] + 0.05 * p[0] - 0.03 * p[2] + 0.4 * fbm3(p[0] * 0.05, p[1] * 0.02, p[2] * 0.05, 2);
  let lo = 0, hi = BED.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (BED[m] <= s) lo = m; else hi = m; }
  return { k: lo, below: s - BED[lo], above: BED[lo + 1] - s, hard: hashi(lo, 3, 5), thick: BED[lo + 1] - BED[lo] };
}
const W1 = {}, W2 = {}, W3 = {};
const partTop = part => part.o.height * 0.92;
function displace(p, n, level, part) {
  const B = bedOf(p), side = 1 - sst(0.5, 0.85, Math.abs(n[1])), top = sst(0.35, 0.8, n[1]), big = part.o.height > 5;
  const sea = 1 - sst(2.6, 4.5, p[1]); // the wave-worn foot: smoother
  let d = 0;
  // 1. beds: hard ones stand out as ledges (a sharp top edge, undercut below), soft ones worn back; partings
  if (big) {
    let prot = B.hard < 0.42 ? -0.08 - 0.14 * hashi(B.k, 3, 6) : 0.03 + 0.3 * hashi(B.k, 3, 7) ** 2;
    prot *= Math.max(0, -0.1 + 1.6 * (0.5 + 0.5 * noise3(p[0] * 0.16 + B.k * 3.1, p[1] * 0.05, p[2] * 0.16))) * (1 - 0.6 * sea); // ledges come and go round the stack
    const edge = sst(0, 0.06, B.above) * sst(0, 0.12, B.below);
    d += side * (prot * (0.3 + 0.7 * edge) - 0.06 * (1 - sst(0, 0.05, B.above)) - 0.06 * (1 - sst(0, 0.05, B.below)));
  }
  // 2. joints: upright cracks a few metres apart; the blocks between stand out unevenly
  worley3(p[0] / 4.2, p[1] / 14, p[2] / 4.2, W1, part.seed * 13);
  const jc = (1 - sst(0, 0.02, W1.f2 - W1.f1)) * (0.4 + 0.6 * sst(-0.2, 0.3, noise3(p[0] * 0.2, p[1] * 0.1, p[2] * 0.2 + 3)));
  d += -0.3 * jc * (0.4 + 0.6 * side) + side * 0.35 * (W1.id - 0.5);
  // 3. the tops broken into blocks; big lumps
  worley3(p[0] / 2.2, p[1] / 3, p[2] / 2.2, W3, part.seed * 29);
  d += top * (big ? 0.6 : 0.15) * (W3.id - 0.4) * sst(0.45, 0.85, n[1]);
  d += 0.4 * fbm3(p[0] * 0.12, p[1] * 0.08, p[2] * 0.12, 3);
  if (level === 'mid') return d;
  // 4. above the notch the spray pits the rock (honeycomb hollows); the foot is worn smooth
  const pit = sst(1.8, 3.0, p[1]) * (1 - sst(7, 11, p[1])) * sst(-0.1, 0.3, noise3(p[0] * 0.3, p[1] * 0.3, p[2] * 0.3 + 5));
  if (pit > 0.01) { worley3(p[0] / 0.18, p[1] / 0.15, p[2] / 0.18, W2, 71); d -= pit * side * 0.06 * sst(0.0, 0.5, 1 - W2.f1 / 0.75); }
  // 5. chips: angular facets at two sizes (fewer on the worn foot)
  worley3(p[0] / 1.2, p[1] / 0.9, p[2] / 1.2, W2, 77);
  { const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
    d += (0.09 - 0.05 * sea) * clamp((p[0] / 1.2 - W2.cx) * gx + (p[1] / 0.9 - W2.cy) * gy + (p[2] / 1.2 - W2.cz) * gz, -0.8, 0.8); }
  worley3(p[0] / 0.3, p[1] / 0.24, p[2] / 0.3, W3, 91);
  { const gx = hashi(W3.id * 1e6, 4) - 0.5, gy = hashi(W3.id * 1e6, 5) - 0.5, gz = hashi(W3.id * 1e6, 6) - 0.5;
    d += (0.03 - 0.02 * sea) * clamp((p[0] / 0.3 - W3.cx) * gx + (p[1] / 0.24 - W3.cy) * gy + (p[2] / 0.3 - W3.cz) * gz, -0.8, 0.8); }
  // 6. hairline cracks, fine bedding lines, grain
  d -= 0.025 * (1 - sst(0, 0.012, Math.abs(noise3(p[0] * 0.45, p[1] * 0.8, p[2] * 0.45)))) * side;
  d -= 0.008 * side * (0.5 + 0.5 * Math.sin((p[1] + 0.05 * p[0]) * 26 + 3 * noise3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5)));
  d += 0.01 * fbm3(p[0] * 5, p[1] * 5, p[2] * 5, 3) + 0.004 * noise3(p[0] * 22, p[1] * 22, p[2] * 22);
  return d;
}

// ------------------------------------------------------------------ the painting
const GRASS = hex('#4c5e3c'), WEED = hex('#2c3022'), GUANO = [0.36, 0.35, 0.32], BLACK = [0.02, 0.02, 0.024], WARM = [1.25, 1.0, 0.7];
let GR = null; const _c = [0, 0, 0], _s = [0, 0, 0], _m = [0, 0, 0];
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  if (!GR) GR = grainOf(T.cliff, 10);
  const { p, n, part } = s, B = bedOf(p), side = 1 - sst(0.5, 0.85, Math.abs(n[1])), y = p[1];
  // the grey cliff photo on the sides, the mossy rock photo looking down, the boulder stone in patches
  triplanar([T.cliff, T.mossy], p, n, 7, 4, _c); triplanar(T.stone, p, n, 4.5, 4, _s);
  const patch = sst(-0.1, 0.4, fbm3(p[0] * 0.08 + 9, p[1] * 0.05, p[2] * 0.08, 3)) * 0.5;
  let c = mix3(_c, [_s[0] * 0.85, _s[1] * 0.85, _s[2] * 0.85], patch);
  { const l = lumOf(c); c = mix3(c, [l * 0.98, l * 0.97, l * 1.05], 0.6); } // the photos' violet mostly taken out: sea rock is grey-brown
  const g = grainAt(GR, p, n, 2.4); c = [c[0] * (0.7 + 0.3 * g), c[1] * (0.7 + 0.3 * g), c[2] * (0.7 + 0.3 * g)];
  // banded: pale hard beds, dark shaly soft ones
  const tone = B.hard < 0.25 ? 0.7 : B.hard < 0.42 ? 0.85 : 0.95 + 0.22 * hashi(B.k, 3, 8);
  c = [c[0] * tone * (1.02 + 0.06 * (hashi(B.k, 3, 9) - 0.5)), c[1] * tone, c[2] * tone * 0.97];
  // cracks dark, worn edges pale
  const dk = (1 - 0.5 * s.cav) * (1 - 0.35 * s.crev) * (1 + 0.5 * s.conv); c = [c[0] * dk, c[1] * dk, c[2] * dk];
  // zones up from the sea: wet dark rock to 2.5 m (splashed higher in streaks), pale barnacles, black lichen, warm
  // lichen patches higher; dark streaks of rain and spray down the faces
  const splash = 2.4 + 1.2 * fbm3(p[0] * 0.3, 0.5, p[2] * 0.3, 2), wet = 1 - sst(splash - 0.6, splash + 0.4, y);
  c = mix3(c, [c[0] * 0.45, c[1] * 0.46, c[2] * 0.5], 0.85 * wet);
  worley3(p[0] / 0.05, p[1] / 0.05, p[2] / 0.05, _W, 5);
  const barn = (1 - sst(0.25, 0.45, _W.f1)) * sst(0.2, 0.6, y) * (1 - sst(1.8, 2.8, y)) * sst(0.0, 0.3, noise3(p[0] * 1.5, y * 1.5, p[2] * 1.5)) * side;
  { const bl = lumOf(c); c = mix3(c, [bl * 2.0 + 0.01, bl * 1.95 + 0.01, bl * 1.85 + 0.01], 0.6 * barn); }
  const blackBand = sst(splash - 0.3, splash + 0.4, y) * (1 - sst(splash + 2.0, splash + 3.5, y)) * sst(-0.3, 0.2, noise3(p[0] * 0.8, y * 0.5, p[2] * 0.8));
  c = mix3(c, BLACK, 0.55 * blackBand * side);
  const warm = sst(5, 7, y) * (1 - sst(16, 22, y)) * sst(0.35, 0.6, noise3(p[0] * 0.9 + 20, y * 0.9, p[2] * 0.9)) * (1 - s.cav);
  c = mix3(c, [c[0] * WARM[0], c[1] * WARM[1], c[2] * WARM[2]], 0.5 * warm);
  const streak = side * sst(0.1, 0.55, noise3(p[0] * 0.9 + p[2] * 0.3, y * 0.035, p[2] * 0.9)) * (0.5 + 0.5 * sst(4, 20, y));
  c = mix3(c, [c[0] * 0.6, c[1] * 0.6, c[2] * 0.63], streak * 0.8);
  // laid over: weed at the waterline, grass on the top, the birds' pale streaks running down from the ledges high up
  const H = partTop(part), hi = sst(H * 0.45, H * 0.8, y), mn = 0.5 + 0.5 * fbm3(p[0] * 0.4, y * 0.4, p[2] * 0.4, 3);
  const weed = (1 - sst(0.4, 1.3, y + 0.5 * noise3(p[0] * 0.6, 2, p[2] * 0.6))) * sst(-1.6, -0.6, y) * sst(0.25, 0.5, mn);
  const grass = sst(0.55, 0.85, n[1]) * sst(0.25, 0.6, s.ao) * sst(H * 0.7, H * 0.9, y) * sst(0.2, 0.45, mn);
  const ledge = sst(0.35, 0.7, n[1]) * hi;
  const run = 1 - sst(0, 9 + 6 * (0.5 + 0.5 * noise3(p[0] * 0.7, 1, p[2] * 0.7)), H - y); // streaks from the top ledges, of uneven length
  const drip = side * Math.max(hi, run) * sst(0.0, 0.4, noise3(p[0] * 2.4 + p[2] * 0.7, y * 0.05 + 3, p[2] * 2.4)) * (0.55 + 0.45 * sst(-0.3, 0.4, noise3(p[0] * 0.3, y * 0.3, p[2] * 0.3)));
  const guano = clamp(Math.max(ledge * (1 - grass) * 0.9, drip * 0.85));
  triplanar(T.moss, p, [0, 1, 0], 3, 4, _m); const ml = lumOf(_m) / (lumOf(T.moss.mean) || 1);
  const m = Math.max(weed, grass, guano), wsum = weed + grass + guano + 1e-6;
  const gl = 0.85 + 0.3 * (0.5 + 0.5 * noise3(p[0] * 3, y * 3, p[2] * 3));
  const over = [0, 1, 2].map(k => (WEED[k] * ml * weed + GRASS[k] * ml * grass + GUANO[k] * gl * guano) / wsum);
  return { col: c, moss: clamp(m), over };
}
const _W = {};
