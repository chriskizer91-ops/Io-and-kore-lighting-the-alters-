// Red sandstone for the Red Mesas' kit pieces (canyon wall, butte, cliff dwelling, sun temple): the beds and how they
// weather (hard beds standing out as ledges, soft beds worn back, cross-bedding in thin lines, honeycomb hollows),
// and its paint (the mesa and cliff photos from Coven's map textures for the light and dark, red to salmon by bed,
// desert varnish streaking down the faces, pale dust on the ledges).
import { noise3, fbm3, worley3, hashi, clamp, sst, triplanar, mix3 } from '../../edges/bake/lib.mjs';
const { floor, abs, min, max, sin } = Math;

// beds by height (metres): thickness 0.5 to 2.6 m, each hard or soft, each its own shade
const BEDS = (() => { const at = [-40]; for (let i = 0; at[i] < 80; i++) { const h = hashi(i, 77); at.push(at[i] + 0.5 + 2.1 * h * h); } return at; })();
export function bedAt(y) {
  let lo = 0, hi = BEDS.length - 1; if (y <= BEDS[0]) return { k: 0, f: 0, th: 1, below: 0, above: 1 };
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (BEDS[m] <= y) lo = m; else hi = m; }
  const th = BEDS[lo + 1] - BEDS[lo]; return { k: lo, f: (y - BEDS[lo]) / th, th, below: y - BEDS[lo], above: BEDS[lo + 1] - y, hard: hashi(lo, 78) > 0.45, shade: hashi(lo, 79) };
}
const W1 = {}, W2 = {};
// the relief of bedded sandstone at p on a face with direction n (metres out along n); `k` scales it
export function sandstoneRelief(p, n, k = 1) {
  const side = 1 - sst(0.55, 0.9, abs(n[1])), y = p[1] + 0.25 * fbm3(p[0] * 0.08, p[1] * 0.02, p[2] * 0.08, 2);
  const B = bedAt(y);
  let d = 0;
  // soft beds worn back, hard beds proud, a rounded nose on each ledge
  d += side * (B.hard ? 0.05 : -0.09) * sst(0, 0.12, min(B.below, B.above)) * k;
  d -= side * 0.03 * (1 - sst(0, 0.05, min(B.below, B.above))) * k;                       // the parting between beds
  // cross-bedding: thin slanting laminae inside each bed
  const lam = (p[0] * 0.35 + p[2] * 0.2) * (hashi(B.k, 80) - 0.5) + y * 9, lf = lam - floor(lam);
  d += side * 0.004 * sst(0.4, 0.5, lf) * (1 - sst(0.5, 0.6, lf)) * k;
  // honeycomb hollows (tafoni) in the soft beds
  if (!B.hard) { worley3(p[0] / 0.18, p[1] / 0.15, p[2] / 0.18, W1, 5); d -= side * 0.035 * max(0, 1 - W1.f1 / 0.6) * sst(0.45, 0.7, noise3(p[0] * 0.3, y * 0.5, p[2] * 0.3)) * k; }
  // upright joints, a few, and grain
  d -= 0.05 * (1 - sst(0, 0.03, abs(noise3(p[0] * 0.12, 3, p[2] * 0.12) - 0.5) * 0.4)) * side * k;
  worley3(p[0] / 0.04, p[1] / 0.04, p[2] / 0.04, W2, 7); d += 0.002 * (0.5 - W2.f1) * k;
  return d + 0.004 * fbm3(p[0] * 9, p[1] * 9, p[2] * 9, 2) * k;
}
const RED = [0.15, 0.045, 0.025], RED2 = [0.26, 0.1, 0.05], PALE = [0.27, 0.16, 0.1], VARN = [0.03, 0.018, 0.016], DUST = [0.24, 0.15, 0.09];
const _a = [0, 0, 0], _b = [0, 0, 0];
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
// the colour of red sandstone at a bake sample s ({ p, n, ao, cav, crev, conv }), from the photos T.mesa and T.cliff
export function sandstonePaint(s, T, o = {}) {
  const { p, n } = s, y = p[1] + 0.25 * fbm3(p[0] * 0.08, p[1] * 0.02, p[2] * 0.08, 2), B = bedAt(y), side = 1 - sst(0.55, 0.9, abs(n[1]));
  triplanar(T.mesa, p, n, 3.1, 4, _a); triplanar(T.cliff, p, n, 2.2, 4, _b);
  const l = 0.6 * clamp(lum(_a) / lum(T.mesa.mean), 0.4, 1.9) + 0.4 * clamp(lum(_b) / lum(T.cliff.mean), 0.4, 1.9);
  let c = mix3(RED, RED2, B.shade * 0.8 + 0.2 * noise3(p[0] * 0.3, y * 0.2, p[2] * 0.3));
  if (B.shade > 0.84) c = mix3(c, PALE, 0.7);                                               // a pale bed now and then
  c = c.map(x => x * (0.78 + 0.32 * l));
  // desert varnish: dark streaks running down the faces from the ledges
  const vs = sst(0.5, 0.72, noise3((p[0] + p[2]) * 0.6, y * 0.04, 3) * 0.7 + fbm3(p[0] * 0.15, y * 0.02, p[2] * 0.15, 2) * 0.4) * side * (o.varnish ?? 1);
  c = mix3(c, VARN, vs * 0.65);
  c = c.map(x => x * (1 - 0.5 * s.cav) * (1 + 0.25 * s.conv));
  // pale dust settled on ledges and tops
  const dust = sst(0.55, 0.85, n[1]) * sst(0.2, 0.5, s.ao) * (o.dust ?? 1);
  return mix3(c, DUST.map(x => x * (0.85 + 0.25 * l)), clamp(dust));
}
