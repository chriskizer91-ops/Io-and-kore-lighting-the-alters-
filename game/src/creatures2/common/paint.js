// Painting helpers for the bake. The fine brush detail comes from images that already exist:
// Chris's Aethermoor M7 creature textures (the Wickstoat's, Thornhound's, Rot-Stag's and Glowcap's colour maps),
// cut into swatches by tools/swatches.py. sw(name, s, t) reads one as a 0..1 brightness, mirrored and repeating.
import { clamp, sst, fbm, n3, ridge, cell2, abs, floor } from './noise.js';

const SW = {};
export function setSwatches(map) { Object.assign(SW, map); }
export function sw(name, s, t) {
  const w = SW[name]; if (!w) return 0.5;
  const W = w.w, H = w.h;
  const m = (x, n) => { x = ((x % (2 * n)) + 2 * n) % (2 * n); return x < n ? x : 2 * n - 1 - x; };
  const fx = s * W, fy = t * H, x0 = floor(fx), y0 = floor(fy), a = fx - x0, b = fy - y0;
  const g = (x, y) => w.d[m(y, H) * W + m(x, W)];
  return ((g(x0, y0) * (1 - a) + g(x0 + 1, y0) * a) * (1 - b) + (g(x0, y0 + 1) * (1 - a) + g(x0 + 1, y0 + 1) * a) * b) / 255;
}
// swatch detail as a multiplier around 1 (contrast k), sampled in metres with a scale
export const swk = (name, s, t, k = 0.5, mean = 0.62) => 1 + k * (sw(name, s, t) - mean);

// ---- surface detail (heights in metres) ----
// fur: fine strands running along the part (v), clumped; c.a / c.l are metres round / along
export function fur(c, len = 0.004, clumpK = 1) {
  const a = c.a, l = c.l;
  const strands = n3(a * 900, l * 90, c.u * 3) * 0.5 + n3(a * 1900, l * 210, 7) * 0.3;
  const clump = cell2(a * 90 * clumpK, l * 34 * clumpK);
  const cl = sst(0.0, 0.55, clump.d2 - clump.d1);
  return len * (0.55 * strands + 0.7 * cl - 0.35);
}
// overlapping feathers: rows along v, staggered round u, each a little different in size and tilt. size in metres.
export function feathers(c, size = 0.03, depth = 0.0025, barbs = 1) {
  let best = -1;
  const fy0 = c.l / size;
  for (const dr of [0, 1]) {
    const row = floor(fy0) + dr, jit = cell2(row * 3.7, 11.3).id, x = c.a / (size * (0.58 + 0.1 * jit)) + (row % 2) * 0.5 + jit, cx = floor(x) + 0.5;
    const id = cell2(row * 1.7 + 0.5, cx * 2.3 + 0.5).id, sz = 0.85 + 0.3 * id;
    const lx = (x - cx) * 2 / sz + (id - 0.5) * 0.25, ly = (fy0 - row) / sz + (id - 0.5) * 0.15;
    const inside = 1 - sst(0.7, 1.0, Math.hypot(lx, Math.max(0, ly - 0.3) * 1.3));
    if (inside <= 0) continue;
    const h = (0.3 + 0.7 * sst(0, 1, ly)) * inside - dr * 0.4;
    const shaft = sst(0.1, 0.0, abs(lx)) * 0.18 * inside;
    const barb = barbs * 0.08 * Math.sin((ly * 16 + abs(lx) * 10) * 3.1) * inside * sst(0.0, 0.25, abs(lx));
    best = Math.max(best, h + shaft + barb);
  }
  return depth * (Math.max(0, best) + 0.25 * n3(c.x * 400, c.y * 400, c.z * 400));
}
// scales (fish, legs of birds): small overlapping round plates
export function scales(c, size = 0.01, depth = 0.0008) {
  const fy = c.l / size, row = floor(fy), x = c.a / size + (row % 2) * 0.5, cx = floor(x) + 0.5, lx = (x - cx) * 2, ly = fy - row;
  const d = Math.hypot(lx, (ly - 0.15) * 1.1);
  return depth * (sst(1.05, 0.2, d) * (0.4 + 0.6 * ly) - 0.2);
}
// warts and bumps (toad)
export function warts(c, size = 0.03, depth = 0.004) {
  const w = cell2(c.a / size, c.l / size), big = sst(0.42, 0.0, w.d1) * (0.4 + w.id);
  const small = sst(0.35, 0.0, cell2(c.a / size * 3.3 + 5, c.l / size * 3.3).d1) * 0.3;
  return depth * (big + small + 0.15 * fbm(c.x * 80, c.y * 80, c.z * 80, 3));
}
export function wrinkles(c, k = 120, depth = 0.001) { return depth * (ridge(c.x * k, c.y * k * 0.5, c.z * k, 3) - 0.6); }
// veins of the curse: thin lines where noise crosses zero (creature space, metres)
export function curseVeins(P, k = 9, w = 0.035) {
  const n = fbm(P[0] * k, P[1] * k, P[2] * k, 3) + 0.4 * n3(P[0] * k * 3.1, P[1] * k * 3.1, P[2] * k * 3.1);
  return sst(w, 0.0, abs(n)) * (0.55 + 0.45 * sst(-0.4, 0.6, n3(P[0] * 2.3, P[1] * 2.3, P[2] * 2.3)));
}
export { clamp, sst, fbm, n3, ridge, cell2 };
