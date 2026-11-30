// Source model (slip heartisle): the Heartfire's root, under Hearthstone Keep (docs/lore/3-places.md 11: "the eleventh
// altar sits over the Heartfire's own root under the keep"). Not a stolen thing: the world's own fire, the one thing the
// Gnaw's Cold Heart is trying to wear. A great root of living ember coming down out of the rock overhead (the keep's
// floor), thick as a tower where it enters, splitting into five roots that plunge into the ground and run out over it;
// its bark is cracked plates of cooling black, the fire showing in every crack (glow), brightest where the root is
// whole, dull and grey where the Cold Heart has gnawed it (the bites: bare grey wood, frost). Painted with Chris's
// Thornhound bark strokes. 4.4 m tall here; the game sets it larger (the catalog's scale).
import { B, loft, blob, table, add, sub, mul, norm } from '../common/model.js';
import { sst, n3, fbm, ridge, clamp, swk, sw, cell2 } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, PI, abs, max, min, pow, sqrt, atan2 } = Math;

const CHAR = hex('#140e0c'), CHAR2 = hex('#2a1c16'), EMBER = hex('#ff6a1a'), EMBERL = hex('#ffd070'), COOL = hex('#3a120a'), GNAWED = hex('#6a6a78'), FROST = hex('#c8d8f0');
// the bark: plates of char with fire in the cracks (cell noise round the root and along it)
function plates(c, s = 1) {
  // plates longer along the root than across it; cracks of every width (some hairlines, some wide molten seams), and
  // the fire not in all of them: whole stretches have cooled to dull red-black, others burn
  const e = cell2(c.a * 6 * s + 0.35 * n3(c.x * 3, c.y * 3, c.z * 3), c.l * 2.7 * s + 0.2 * n3(c.x * 5 + 2, c.y * 5, c.z * 5));
  const w = 0.022 + 0.095 * sst(-0.45, 0.65, n3(c.x * 1.4 + 7, c.y * 1.1, c.z * 1.4)), crack = sst(w, w * 0.22, e.d2 - e.d1);
  const hot = crack * sst(-0.55, 0.35, n3(c.x * 2.1, c.y * 1.6 + 3, c.z * 2.1) + 0.25 * (e.id - 0.5));
  return { crack, hot, id: e.id };
}
// where the Cold Heart has gnawed: bites taken out of the root (bare, grey, frosted), on the trunk's upper part and the roots' tops
const gnawed = c => sst(0.55, 0.75, n3(c.x * 1.3 + 4, c.y * 0.9, c.z * 1.3)) * sst(0.6, 2.0, c.y);
export function make() {
  const P = [];
  // the trunk: down out of the rock overhead (y 4.4) to where it splits (y 1.0)
  const top = [0, 4.6, 0], split = [0.05, 1.05, -0.02];
  const trunk = loft({ name: 'trunk', path: [top, [0.08, 3.6, 0.04], [0.02, 2.4, -0.05], split], rad: table([[0, 1.15, 1.05], [0.25, 0.92, 0.88], [0.7, 0.8, 0.76], [1, 0.95, 0.9]]), ends: [0.2, 0.3],
    shape: (v, th) => 1 + 0.12 * sin(th * 5 + v * 3) + 0.06 * sin(th * 11 - v * 5), bind: 'root', lo: [40, 36],
    detail: c => { const p = plates(c); return -0.035 * p.crack + 0.012 * (p.id - 0.5) + 0.01 * ridge(c.a * 18, c.l * 2, 0.4, 3) - 0.06 * gnawed(c) * (0.6 + 0.4 * n3(c.x * 9, c.y * 9, c.z * 9)); },
    paint: c => { const p = plates(c), g = gnawed(c); let col = cmul(cmix(CHAR, CHAR2, p.id * 0.6), swk('bark', c.a * 4, c.l * 2, 0.4)); col = cmix(col, COOL, p.crack * 0.8); col = cmix(col, cmix(EMBER, EMBERL, 0.45 * p.hot), p.hot * (1 - g)); col = cmix(col, cmix(GNAWED, FROST, sst(0.5, 0.9, n3(c.x * 20, c.y * 20, c.z * 20) * 0.5 + 0.5) * 0.5), g * 0.85); return col; },
    glow: c => { const p = plates(c); return (p.hot * (0.75 + 0.25 * n3(c.x * 4, c.y * 4, c.z * 4)) + 0.12 * p.crack) * (1 - gnawed(c)); } });
  P.push(trunk);
  // five roots from the split, down and out over the ground, each ending in thinner rootlets
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * PI * 2 + 0.4, d = [cos(a), sin(a)], L = 2.6 + 0.6 * sin(k * 2.3), r0 = 0.5 + 0.08 * cos(k * 1.7);
    const pts = [add(split, [d[0] * 0.2, 0.2, d[1] * 0.2]), [split[0] + d[0] * 0.8, 0.55, split[2] + d[1] * 0.8], [split[0] + d[0] * L * 0.6, 0.12, split[2] + d[1] * L * 0.6], [split[0] + d[0] * L + 0.3 * sin(k), -0.05, split[2] + d[1] * L + 0.3 * cos(k)], [split[0] + d[0] * (L + 1.1), -0.25, split[2] + d[1] * (L + 1.1)]];
    P.push(loft({ name: 'root' + k, path: pts, rad: table([[0, r0, r0 * 0.9], [0.3, r0 * 0.7, r0 * 0.62], [0.7, r0 * 0.38, r0 * 0.32], [1, r0 * 0.08, r0 * 0.07]]), ends: [0, 0.4], bind: 'root', lo: [22, 30],
      shape: (v, th) => 1 + 0.1 * sin(th * 4 + v * 7 + k),
      detail: c => { const p = plates(c, 1.6); return -0.02 * p.crack + 0.008 * (p.id - 0.5) - 0.04 * gnawed(c); },
      paint: c => { const p = plates(c, 1.6), g = gnawed(c); let col = cmul(cmix(CHAR, CHAR2, p.id * 0.6), swk('bark', c.a * 4, c.l * 3, 0.4)); col = cmix(col, COOL, p.crack * 0.8); col = cmix(col, cmix(EMBER, EMBERL, 0.35 * p.hot), p.hot * (1 - g)); return cmix(col, GNAWED, g * 0.8); },
      glow: c => { const p = plates(c, 1.6); return (p.hot * 0.85 + 0.1 * p.crack) * (1 - gnawed(c)); } }));
  }
  // the rock it comes out of overhead: a ragged mass of the undercroft's ceiling, lumps and hanging knuckles of stone
  const stone = c => cmul(cmix(hex('#24212a'), hex('#5a5462'), sst(-0.35, 0.6, fbm(c.x * 2.2, c.y * 2.2, c.z * 2.2, 3))), swk('stone', c.a * 3, c.l * 3, 0.4));
  const rough = (k = 1) => c => k * (0.34 * fbm(c.x * 0.9, c.y * 0.9, c.z * 0.9, 4) + 0.07 * ridge(c.x * 3.5, c.z * 3.5 + c.y * 2, 0.35, 3) + 0.02 * fbm(c.x * 9, c.y * 9, c.z * 9, 2));
  P.push(blob({ name: 'rock', c: [0, 5.35, 0], r: [2.9, 1.05, 2.6], pow: 0.35, bind: 'root', lo: [34, 20], detail: rough(1), paint: stone }));
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + 0.6, R = 1.7 + 0.3 * sin(k * 3);
    P.push(blob({ name: 'rock' + k, c: [cos(a) * R, 4.85 + 0.15 * sin(k * 2), sin(a) * R], r: [0.8 + 0.2 * cos(k), 0.55, 0.95], axis: [cos(a + 1), 0.25, sin(a + 1)], bind: 'root', lo: [18, 12], detail: rough(0.6), paint: stone })); }
  for (let k = 0; k < 3; k++) { const a = k * 2.3 + 1.1, R = 1.35 + 0.35 * k;
    P.push(blob({ name: 'knuckle' + k, c: [cos(a) * R, 4.45 - 0.1 * k, sin(a) * R], r: [0.32, 0.3, 0.55 - 0.08 * k], axis: [0.15, 1, 0.1], pow: 0.7, bind: 'root', lo: [12, 10], detail: rough(0.35), paint: stone })); }
  return { name: 'The Heartfire\'s root', bones: [B('root', null, [0, 0, 0])], parts: P, atlas: [2048, 2048], hiTris: 3.0e6, edge: 0.05, veinK: 3, aoDist: 0.9 };
}
