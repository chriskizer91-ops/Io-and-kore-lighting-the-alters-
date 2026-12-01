// The ice wall (Frostcrown Peaks' kit, region 8): a stretch of a glacier's broken edge, the "ice walls" the witches
// need Ivyhold to climb. About 14 m wide, 9 m tall and 4 m deep: three great blocks of old glacier ice standing
// shoulder to shoulder, their front (-z) a near-sheer face of fracture planes, banded by the years' layers (white
// bubbly ice and clear blue), fluted where meltwater ran, cracked deep blue; a cap of snow on top overhanging the face,
// icicles hanging from its lip; fallen chunks and a drift at the foot. Ground at y = 0; the ice reaches 3 m below it.
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, TAU } from '../../../edges/bake/lib.mjs';
import { tubePart } from '../../../edges/bake/lib_wood.mjs';
import { grainOf, grainAt } from '../../../edges/bake/lib_stone.mjs';
const { sin, cos, abs, max, min, pow, floor } = Math;

const role = (p, r, extra = {}) => Object.assign(p, { role: r }, extra);
// fracture planes for a block: the front face held near-sheer (a cut across -z), steep sloping breaks on top, a few
// shallow upright splits so the face is faceted, not flat
function fractures(o, seed) {
  const C = [{ N: [0.04, 0.12, -0.99], c: [0, 0, -o.half[1] * 0.55] }], a = o.half[0], t = o.half[1], H = o.height;
  for (let i = 0; i < 11; i++) {
    const R = j => hashi(i, seed, 40 + j), az = (R(0) - 0.5) * 2.2 - Math.PI / 2, up = R(1) >= 0.6, el = up ? 0.4 + 0.5 * R(2) : (R(2) - 0.5) * 0.35;
    const N = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)], y = up ? H * (0.6 + 0.35 * R(3)) : H * (R(3) * 1.0);
    const ext = Math.abs(N[0]) * a + Math.abs(N[2]) * t * 0.55 + (up ? Math.abs(N[1]) * (H - y) : 0), depth = (0.08 + 0.2 * R(4)) * (a + t);
    C.push(up ? { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)] } : { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)], lo: y - H * 0.25, hi: y + H * 0.25 });
  }
  return C;
}
const block = o => role(radialPart({ round: 5, warp: 0.22, ...o, cuts: fractures(o, o.seed) }), 'ice', { minTris: { near: 520, far: 90 } });
const parts = [
  block({ name: 'left block', at: [-4.7, 0, 0.3], height: 7.4, sink: 3, half: [2.6, 2.2], taper: [0.18, 0.22], slant: 0.42, lean: [0.05, -0.07], yaw: 0.12, seed: 31 }),
  block({ name: 'middle block', at: [0.0, 0, 0], height: 9.2, sink: 3, half: [2.5, 2.3], taper: [0.2, 0.2], slant: -0.35, lean: [0.06, 0.03], yaw: -0.08, seed: 32 }),
  block({ name: 'right block', at: [4.6, 0, 0.45], height: 8.1, sink: 3, half: [2.4, 2.1], taper: [0.16, 0.2], slant: -0.5, lean: [0.03, 0.08], yaw: 0.16, seed: 33 }),
  block({ name: 'leaning block', at: [-1.9, 0, -0.9], height: 5.2, sink: 3, half: [1.5, 1.3], taper: [0.25, 0.25], slant: 0.6, lean: [0.12, -0.18], yaw: 0.5, seed: 36 }),
  role(radialPart({ name: 'foot drift', at: [0.5, 0, -1.7], height: 0.6, sink: 0.6, half: [7.2, 1.9], round: 2.0, taper: [0.1, 0.3], warp: 0.3, seed: 35 }), 'snow', { minTris: { near: 200, far: 40 } }),
];
// the snow lying on each block's top, overhanging the face a little
[[-4.7, 6.85, 0.25, 2.9, 0.12, 0.42], [0.0, 8.5, 0.1, 2.8, -0.08, -0.35], [4.6, 7.5, 0.45, 2.7, 0.16, -0.5]].forEach(([x, y, z, a, yaw, sl], i) =>
  parts.push(role(radialPart({ name: `snow cap ${i + 1}`, at: [x, y, z], height: 0.75, sink: 0.7, half: [a, 2.5], round: 2.6, taper: [0.12, 0.1], slant: sl * 0.9, warp: 0.28, yaw, seed: 34 + i * 7,
    cuts: [{ N: [0, -0.25, -0.97], c: [0, 0, -2.35] }] }), 'snow', { minTris: { near: 200, far: 36 } })));
// fallen chunks at the foot
[[-2.6, -2.7, 0.9], [2.2, -2.9, 0.7], [5.8, -2.4, 0.55], [-5.4, -2.5, 0.5]].forEach(([x, z, s], i) => parts.push(role(radialPart({ name: `chunk ${i + 1}`, at: [x, 0, z], height: s * 1.1, sink: 0.3, half: [s, s * 0.8], round: 4.2, taper: [0.2, 0.2], slant: 0.4, warp: 0.05, yaw: i * 1.3, lean: [0.3 * (i % 2 ? 1 : -1), 0.2], seed: 50 + i,
  cuts: [{ N: [0.6, 0.6, -0.5], c: [0.2 * s, 0.6 * s, -0.2 * s] }, { N: [-0.5, 0.7, 0.4], c: [-0.2 * s, 0.7 * s, 0.1 * s] }] }), 'ice', { minTris: { near: 40, far: 12 } })));
// icicles off the cap's lip
for (let i = 0; i < 16; i++) { const x = -6.6 + i * 0.86 + (hashi(i, 7) - 0.5) * 0.4, L = 0.6 + 2.2 * pow(hashi(i, 8), 1.6), y = (x < -2.3 ? 6.8 + 0.42 * (x + 4.7) / 2.6 : x < 2.2 ? 8.45 - 0.35 * x / 2.5 : 7.45 - 0.5 * (x - 4.6) / 2.4) + 0.2 * (hashi(i, 9) - 0.5), z = -2.05 - 0.15 * hashi(i, 10), r = 0.07 + 0.08 * hashi(i, 11);
  parts.push(role(tubePart({ name: `icicle ${i + 1}`, points: [[x, y, z], [x + 0.03, y - L * 0.5, z - 0.02], [x + 0.05, y - L, z - 0.03]], radius: t => r * (1 - t) + 0.006, ends: [0.3, 'round'], seed: 70 + i }), 'icicle', { minTris: { near: 18, far: 0 }, far: false })); }

// ------------------------------------------------------------------ shape (iceblock's, for a long face)
const W1 = {}, W2 = {};
function layer(p, part) { const L = part.local(p[0], p[1], p[2]), s = L[1] * 0.95 + 0.16 * L[0] + 0.5 * fbm3(L[0] * 0.12, L[1] * 0.1, L[2] * 0.2, 2), w = 0.45 + 0.5 * hashi(floor(s / 0.7), part.seed, 5), k = floor(s / w); return { k, f: s / w - k, white: hashi(k, part.seed, 3) }; }
function displace(p, n, level, part) {
  if (part.role === 'icicle') { if (level === 'mid') return 0; return 0.006 * sin(p[1] * 60 + 3 * noise3(p[0] * 9, p[1] * 3, p[2] * 9)); }
  if (part.role === 'snow') {
    const top = sst(0.2, 0.75, n[1]); let d = 0.08 * fbm3(p[0] * 0.4, p[1] * 0.4, p[2] * 0.4, 2);
    if (level === 'mid') return d;
    const s = p[0] * 1.8 + 1.2 * noise3(p[2] * 0.6, p[1], 3), f = s - floor(s);
    d += 0.05 * (f < 0.25 ? f / 0.25 : 1 - (f - 0.25) / 0.75) * top * sst(0.3, 0.6, noise3(p[0] * 0.5, p[2] * 1.2, 1));
    d -= 0.02 * sst(0.2, -0.4, n[1]) * (0.5 + 0.5 * noise3(p[0] * 6, p[1] * 10, p[2] * 6));
    worley3(p[0] / 0.05, p[1] / 0.05, p[2] / 0.05, W1, 9); return d + 0.002 * (0.5 - W1.f1);
  }
  const side = 1 - sst(0.5, 0.85, abs(n[1]));
  let d = 0.1 * fbm3(p[0] * 0.25, p[1] * 0.2, p[2] * 0.25, 2);
  if (level === 'mid') return d;
  worley3(p[0] / 0.34, p[1] / 0.3, p[2] / 0.34, W1, (part.seed || 1) * 7); d -= side * 0.03 * max(0, 1 - (W1.f1 / 0.75) ** 2);   // scallops
  const az = Math.atan2(p[2], p[0]); d -= side * 0.014 * (0.5 + 0.5 * sin(p[0] * 9 + 4 * noise3(p[0] * 0.4, p[1] * 0.15, p[2] * 0.4))) * sst(0.0, 0.5, noise3(p[0] * 0.3, p[1] * 0.3 + 4, p[2] * 0.3)); // flutes
  const Y = layer(p, part); d += side * (Y.white < 0.45 ? -0.014 : 0.008) * sst(0, 0.08, min(Y.f, 1 - Y.f));
  d -= 0.05 * (1 - sst(0, 0.012, abs(noise3(p[0] * 0.5, p[1] * 0.35, p[2] * 0.5 + 9) - 0.5) * 0.2)) * sst(0.4, 0.7, noise3(p[0] * 0.3 + 3, p[1] * 0.2, p[2] * 0.3)); // a few deep cracks
  d -= 0.01 * (1 - sst(0, 0.006, abs(noise3(p[0] * 2.2, p[1] * 1.4, p[2] * 2.2 + 9))));
  worley3(p[0] / 0.12, p[1] / 0.12, p[2] / 0.12, W2, 61);
  { const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5; d += side * 0.01 * clamp((p[0] / 0.12 - W2.cx) * gx + (p[1] / 0.12 - W2.cy) * gy + (p[2] / 0.12 - W2.cz) * gz, -0.8, 0.8); }
  return d + 0.003 * fbm3(p[0] * 12, p[1] * 12, p[2] * 12, 2);
}

// ------------------------------------------------------------------ the painting (the iceblock's palette; snow as the snowfield's)
const ICE = [0.2, 0.42, 0.62], DEEP = [0.01, 0.07, 0.2], WHITE = [0.36, 0.44, 0.52], SNOW = [0.3, 0.33, 0.41];
let GR = null; const _a = [0, 0, 0], _b = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  if (!GR) GR = grainOf(T.ice, 8);
  const { p, n, part } = s;
  if (part.role === 'snow') { triplanar(T.snow, p, n, 2.2, 4, _a); const l = clamp(lum(_a) / lum(T.snow.mean), 0.6, 1.5);
    return { col: mix3(SNOW.map(x => x * (0.88 + 0.12 * l)), [0.12, 0.18, 0.3], clamp(0.6 * s.crev + 0.5 * s.cav + 0.5 * (1 - s.ao) + 0.3 * sst(0.2, -0.5, n[1]))), moss: 0 }; }
  triplanar(T.fall, p, n, 3.2, 4, _a); triplanar(T.ice, p, n, 2.6, 4, _b);
  const l = 0.6 * lum(_a) / lum(T.fall.mean) + 0.4 * lum(_b) / lum(T.ice.mean), g = grainAt(GR, p, n, 1.1), t = (0.6 + 0.4 * l) * (0.85 + 0.15 * g);
  let c = ICE.map(x => x * t);
  if (part.role === 'icicle') return { col: mix3(c, WHITE, 0.4), moss: 0 };
  const Y = layer(p, part), edge = sst(0, 0.1, min(Y.f, 1 - Y.f));
  if (Y.white > 0.62) c = mix3(c, WHITE.map(x => x * t), 0.38 * edge);
  if (Y.white < 0.22) c = mix3(c, [c[0] * 0.6, c[1] * 0.74, c[2] * 0.9], 0.42 * edge);
  if (hashi(Y.k, 4, 9) < 0.07) c = mix3(c, [0.16, 0.17, 0.2], 0.5 * (1 - sst(0.03, 0.12, abs(Y.f - 0.5))));    // a dirt band
  c = mix3(c, DEEP, clamp(0.85 * s.cav + 0.6 * s.crev + 0.35 * (1 - s.ao)) * 0.75);
  c = mix3(c, WHITE, 0.4 * s.conv);
  // snow on the ledges and plastered in patches; drifted at the foot
  const mn = 0.5 + 0.5 * fbm3(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7, 3);
  let snow = sst(0.5, 0.8, n[1]) * sst(0.15, 0.45, s.ao) * sst(0.2, 0.4, mn + 0.2);
  snow = max(snow, (1 - sst(0.1, 0.6 + 0.5 * mn, p[1])) * sst(-1.5, -0.5, p[1]));
  return { col: mix3(c, SNOW, clamp(snow)), moss: 0 };
}

export default {
  title: 'Ice wall',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 256 },
  budget: { near: 2600, far: 420 },
  maxEdge: { near: 1.6, far: 6 },
  uvTol: { near: 0.12, far: 0.35 },
  spacing: 0.016,
  voxel: 0.08, aoReach: 3, aoRays: 36,
  gain: 1,
  detail: { photo: 'shared_ice', tile: 1.3, size: 256 },
  photos: { fall: 'frozen_waterfall_ice', ice: 'shared_ice', snow: 'map_snow' },
  parts, displace, paint,
};
