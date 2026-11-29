// The ice blocks (wall kit piece `iceblock`): a cluster of seracs from Frostcrown Peaks (ch. VIII), leaning blocks of
// blue glacier ice 5 to 9.2 m tall, broken off along flat, sharp fracture faces, scalloped where the wind and sun
// have worn them, fluted down their sides, banded by the years' layers (white bubbly ice and clear blue ice), cracked
// deep blue, capped and drifted with snow; two broken chunks lie at their foot.
// The face toward the region's middle is -z; ground at y = 0; the ice goes 3 m below it (for slopes).
import { radialPart, noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3, hex, TAU } from '../lib.mjs';
import { grainOf, grainAt } from '../lib_stone.mjs';

// fracture planes: many flat upright splits and steep sloping breaks, 0.15 to 0.6 of the block's width deep, so the
// block is all sharp faces
function fractures(o, seed, n) {
  const C = [], a = o.half[0], t = o.half[1], H = o.height;
  for (let i = 0; i < n; i++) {
    const R = j => hashi(i, seed, 40 + j), az = R(0) * TAU, up = R(1) >= 0.55, el = up ? 0.35 + 0.6 * R(2) : (R(2) - 0.5) * 0.45;
    const N = [Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)], y = up ? H * (0.55 + 0.4 * R(3)) : H * (R(3) * 1.1 - 0.05);
    const ext = Math.abs(N[0]) * a + Math.abs(N[2]) * t + (up ? Math.abs(N[1]) * (H - y) : 0), depth = (0.1 + 0.32 * R(4)) * (a + t);
    C.push(up ? { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)] } : { N, c: [N[0] * (ext - depth), y, N[2] * (ext - depth)], lo: y - H * 0.3, hi: y + H * 0.3 });
  }
  return C;
}
const block = o => { const part = radialPart({ round: 4.4, warp: 0.25, ...o, cuts: fractures(o, o.seed, o.nCuts) }); part.cracks = cracksOf(o); return part; };
// straight cracks through a block: planes, mostly upright, each running only part of the way (in the part's frame)
function cracksOf(o) { return Array.from({ length: o.height > 2 ? 6 : 2 }, (_, i) => { const R = j => hashi(i, o.seed, 70 + j), az = R(0) * TAU, el = (R(1) - 0.5) * 0.7;
  return { N: [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)], c: [(R(2) - 0.5) * o.half[0], o.height * (0.15 + 0.7 * R(3)), (R(4) - 0.5) * o.half[1]], reach: o.height * (0.2 + 0.35 * R(5)), w: 0.006 + 0.012 * R(6) }; }); }
function crackAt(p, part) { const L = part.local(p[0], p[1], p[2]); let m = 0;
  for (const C of part.cracks) { const dx = L[0] - C.c[0], dy = L[1] - C.c[1], dz = L[2] - C.c[2], d = Math.abs(dx * C.N[0] + dy * C.N[1] + dz * C.N[2]), r = Math.hypot(dx, dy, dz);
    const wob = 0.02 * noise3(L[0] * 3, L[1] * 3, L[2] * 3 + C.w * 100); m = Math.max(m, (1 - sst(C.w * 0.5, C.w * 1.6, d + wob)) * (1 - sst(C.reach * 0.6, C.reach, r))); }
  return m; }

const PARTS = [
  block({ name: 'tall serac', at: [0, 0, 0], height: 9.6, sink: 3, half: [2.1, 1.7], taper: [0.36, 0.28], slant: 0.95, lean: [0.1, -0.17], yaw: 0.3, seed: 21, nCuts: 17 }),
  block({ name: 'leaning serac', at: [4.0, 0, 1.1], height: 7.6, sink: 3, half: [1.8, 1.45], taper: [0.34, 0.3], slant: -1.0, lean: [-0.08, -0.3], yaw: -0.4, seed: 22, nCuts: 15 }),
  block({ name: 'low serac', at: [-3.3, 0, 0.7], height: 5.6, sink: 3, half: [1.9, 1.6], taper: [0.3, 0.25], slant: 0.8, lean: [0.18, 0.24], yaw: 1.0, seed: 23, nCuts: 14 }),
  block({ name: 'back serac', at: [1.0, 0, 3.0], height: 6.6, sink: 3, half: [2.3, 1.4], taper: [0.34, 0.2], slant: -0.7, lean: [-0.16, 0.08], yaw: 0.6, seed: 24, nCuts: 14 }),
  block({ name: 'chunk', at: [-1.3, 0, -2.7], height: 1.3, sink: 0.6, half: [1.1, 0.9], round: 4, taper: [0.15, 0.15], slant: 0.3, warp: 0.08, lean: [0.35, 0.2], yaw: 0.5, seed: 25, nCuts: 6 }),
  block({ name: 'small chunk', at: [2.3, 0, -2.4], height: 0.9, sink: 0.5, half: [0.8, 0.65], round: 4, taper: [0.15, 0.15], slant: -0.4, warp: 0.06, lean: [-0.3, 0.3], yaw: -0.8, seed: 26, nCuts: 5 }),
];

export default {
  title: 'Ice blocks',
  atlas: 1024,
  maps: { col: 1024, nx: 1024, ny: 1024, ao: 512, moss: 512 },
  budget: { near: 2500, far: 400 },
  maxEdge: { near: 1.6, far: 7 },
  uvTol: { near: 0.12, far: 0.35 },
  spacing: 0.016,
  rockLuminance: 0.22,                 // bare ice's mean brightness: darker and bluer than the snow round it (about 0.6)
  aoReach: 3,
  detail: { photo: 'shared_ice', tile: 1.3, size: 256 },
  photos: { fall: 'frozen_waterfall_ice', ice: 'shared_ice', snow: 'shared_snow' },
  parts: PARTS,
  displace, paint,
};

const W1 = {}, W2 = {}, W3 = {};
const up = n => sst(0.5, 0.8, n[1]);
// the years' layers, tilted with each block: which layer, and whether it is white bubbly ice or clear blue ice
function layer(p, part) { const L = part.local(p[0], p[1], p[2]), s = L[1] * 1.0 + 0.12 * L[0] + 0.25 * fbm3(L[0] * 0.2, L[1] * 0.1, L[2] * 0.2, 2), k = Math.floor(s / 0.55); return { k, f: s / 0.55 - k, white: hashi(k, part.seed, 3) }; }
function displace(p, n, level, part) {
  const side = 1 - sst(0.5, 0.85, Math.abs(n[1])), top = up(n), big = part.o.height > 2;
  let d = 0.12 * fbm3(p[0] * 0.25, p[1] * 0.2, p[2] * 0.25, 2);
  // the snow lying on the tops: a soft cushion, thicker in the middle of a flat top, wind-rippled
  d += top * (0.12 + 0.12 * (0.5 + 0.5 * noise3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5))) * (big ? 1 : 0.5);
  if (level === 'mid') return d;
  // scallops: shallow cupped hollows the sun and wind wear into ice faces (sharp ridges between)
  worley3(p[0] / 0.32, p[1] / 0.28, p[2] / 0.32, W1, part.seed * 7);
  d -= side * 0.03 * Math.max(0, 1 - (W1.f1 / 0.75) ** 2);
  // flutes running down the sides, where meltwater ran
  const L = part.local(p[0], p[1], p[2]), az = Math.atan2(L[2], L[0]);
  d -= side * 0.012 * (0.5 + 0.5 * Math.sin(az * 38 + 4 * noise3(p[0] * 0.4, p[1] * 0.15, p[2] * 0.4))) * sst(0.0, 0.5, noise3(p[0] * 0.3, p[1] * 0.3 + 4, p[2] * 0.3));
  // the layers: the clear blue ones worn back a little, a step at each
  const Y = layer(p, part); d += side * (Y.white < 0.45 ? -0.012 : 0.008) * sst(0, 0.08, Math.min(Y.f, 1 - Y.f));
  // cracks: a few deep, thin, mostly upright splits; hairlines everywhere
  d -= 0.07 * crackAt(p, part);
  d -= 0.012 * (1 - sst(0, 0.006, Math.abs(noise3(p[0] * 2.2, p[1] * 1.4, p[2] * 2.2 + 9))));
  // fresh fracture: small conchoidal chips along the faces; fine grain; snow grains on the tops
  worley3(p[0] / 0.12, p[1] / 0.12, p[2] / 0.12, W2, 61);
  { const gx = hashi(W2.id * 1e6, 1) - 0.5, gy = hashi(W2.id * 1e6, 2) - 0.5, gz = hashi(W2.id * 1e6, 3) - 0.5;
    d += (1 - top) * 0.012 * clamp((p[0] / 0.12 - W2.cx) * gx + (p[1] / 0.12 - W2.cy) * gy + (p[2] / 0.12 - W2.cz) * gz, -0.8, 0.8); }
  d += 0.003 * fbm3(p[0] * 12, p[1] * 12, p[2] * 12, 2) + top * 0.008 * Math.sin((p[0] * 0.8 + p[2] * 0.6) * 9 + 2 * noise3(p[0], p[1], p[2]));
  return d;
}

// ------------------------------------------------------------------ the painting
const ICE = [0.42, 0.8, 1.0], DEEP = [0.01, 0.12, 0.3], WHITE = [0.8, 0.94, 1.0], SNOW = [0.58, 0.66, 0.74];
let GR = null; const _a = [0, 0, 0], _b = [0, 0, 0], _s = [0, 0, 0];
const lumOf = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
function paint(s, T) {
  if (!GR) GR = grainOf(T.ice, 8);
  const { p, n, part } = s, side = 1 - sst(0.5, 0.85, Math.abs(n[1])), Y = layer(p, part);
  // the photos for the ice's light and dark: frozen waterfall on the sides (its streaks run down), cracked river ice
  // in patches; their hue set to glacier blue (the brightness kept, about 1)
  triplanar(T.fall, p, n, 3.2, 4, _a); triplanar(T.ice, p, n, 2.6, 4, _b);
  const pa = sst(-0.1, 0.4, fbm3(p[0] * 0.3 + 5, p[1] * 0.25, p[2] * 0.3, 3)) * 0.55;
  const l = (lumOf(_a) / lumOf(T.fall.mean)) * (1 - pa) + (lumOf(_b) / lumOf(T.ice.mean)) * pa, g = grainAt(GR, p, n, 1.1);
  const t = (0.6 + 0.4 * l) * (0.85 + 0.15 * g);
  let c = [ICE[0] * t, ICE[1] * t, ICE[2] * t];
  // layers: white bubbly bands paler and greyer, clear bands deeper blue, now and then a thin grey dirt band
  const band = Y.white > 0.55 ? 1 : Y.white < 0.25 ? -1 : 0, edge = sst(0, 0.1, Math.min(Y.f, 1 - Y.f));
  if (band > 0) c = mix3(c, [WHITE[0] * t, WHITE[1] * t, WHITE[2] * t], 0.55 * edge);
  if (band < 0) c = mix3(c, [c[0] * 0.55, c[1] * 0.72, c[2] * 0.9], 0.6 * edge);
  if (hashi(Y.k, part.seed, 9) < 0.06) c = mix3(c, [0.35, 0.36, 0.4], 0.5 * (1 - sst(0.03, 0.12, Math.abs(Y.f - 0.5))));
  // blue in the cracks and hollows (light coming through the ice), white on the sharp edges (frosted, shattered)
  const deep = clamp(0.85 * s.cav + 0.6 * s.crev + 0.35 * (1 - s.ao) + 0.9 * crackAt(p, part));
  c = mix3(c, DEEP, 0.75 * deep);
  c = mix3(c, WHITE, 0.45 * s.conv);
  // frost and wind-blown snow plastered on the faces in patches; the foot drifted
  const mn = 0.5 + 0.5 * fbm3(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7, 3);
  let snow = up(n) * sst(0.15, 0.45, s.ao) * sst(0.2, 0.4, mn + 0.2);
  snow = Math.max(snow, side * sst(0.62, 0.8, mn) * sst(0.3, 0.6, s.ao) * 0.8);            // plastered patches
  snow = Math.max(snow, (1 - sst(0.1, 0.7 + 0.5 * mn, p[1])) * sst(-1.5, -0.5, p[1]));      // drifted round the foot
  snow = Math.max(snow, sst(0.25, 0.55, n[1]) * sst(0.3, 0.6, mn) * 0.9);                   // on every ledge
  triplanar(T.snow, p, [0, 1, 0], 2.4, 4, _s); const sl = lumOf(_s) / (lumOf(T.snow.mean) || 1), sk = 0.85 + 0.15 * sl;
  return { col: c, moss: clamp(snow), over: [SNOW[0] * sk, SNOW[1] * sk, SNOW[2] * sk] };
}
