// Bake-time helpers for the stolen things of Frostcrown, the Red Mesas and the Glass Desert (slip creatures8): the same
// ways of making things as common/props.src.js (kept unchanged there; these are copies, so that file stays the creatures
// session's), plus the looks these three places need: ice, frosted silver, painted clay, polished and tarnished bronze,
// desert glass, brass.
import { B, loft, blob, table, add, mul } from './model.js';
import { sst, n3, fbm, ridge, clamp, swk, cell2, sw } from './paint.js';
import { hex, cmix, cmul } from './noise.js';
const { sin, cos, PI, abs, max, min, pow } = Math;
// a turned shape round the y axis: prof = [[y, r], ...]
export const turned = (o) => { const ys = o.prof.map(p => p[0]), y0 = ys[0], y1 = ys[ys.length - 1]; const c = o.at || [0, 0, 0];
  return loft({ ...o, path: [[c[0], y0 + c[1], c[2]], [c[0], (y0 + y1) / 2 + c[1], c[2]], [c[0], y1 + c[1], c[2]]], side: [1, 0, 0], rad: v => { const y = y0 + (y1 - y0) * v, r = profAt(o.prof, y); return [r, r]; } }); };
export function profAt(p, y) { for (let i = 1; i < p.length; i++) if (y <= p[i][0]) { const t = (y - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t; } return p[p.length - 1][1]; }
export const square = n => (v, th) => pow(pow(abs(cos(th)), n) + pow(abs(sin(th)), n), -1 / n);
export const one = (name, parts, atlas, hi, edge, extraBones = [], o = {}) => ({ name, bones: [B('root', null, [0, 0, 0]), ...extraBones], parts, atlas, hiTris: hi, edge, veinK: o.veinK || 8, aoDist: o.aoDist || 0.2 });
// looks
export const ice = c => cmul(cmix(hex('#cfe8f2'), hex('#8ec4dc'), 0.4 * sst(0.3, 0.8, fbm(c.x * 20, c.y * 20, c.z * 20, 3) * 0.5 + 0.5)), swk('ice', c.a * 6, c.l * 6, 0.35));
export const iceD = c => 0.0012 * (sw('icefall', c.a * 4, c.l * 2) - 0.6) + 0.0006 * n3(c.x * 300, c.y * 300, c.z * 300);
export const rime = c => cmix(hex('#eef4f8'), hex('#b8d0e0'), 0.5 * sst(0.3, 0.8, fbm(c.x * 30, c.y * 30, c.z * 30, 3) * 0.5 + 0.5));
export const rimeD = (c, k = 1) => k * (0.004 * sst(0.25, 0.0, cell2(c.a * 60, c.l * 60).d1) + 0.002 * n3(c.x * 200, c.y * 200, c.z * 200));
export const silver = c => cmix(hex('#9aa4ac'), hex('#d8e0e8'), 0.5 + 0.4 * n3(c.x * 80, c.y * 80, c.z * 80));
export const bronzeG = c => { const pat = sst(-0.2, 1.5, -(c.cav || 0)) * 0.8 + 0.4 * sst(0.3, 0.8, fbm(c.x * 6, c.y * 6, c.z * 6, 3) * 0.5 + 0.5); return cmix(hex('#8a6430'), hex('#4e8a72'), clamp(pat)); }; // tarnished bronze
export const bronzeP = c => cmix(hex('#c89a4a'), hex('#f0d090'), 0.4 + 0.3 * n3(c.x * 40, c.y * 40, c.z * 40)); // polished bronze
export const brass = c => cmix(hex('#a07a34'), hex('#d8b060'), 0.5 + 0.35 * n3(c.x * 60, c.y * 60, c.z * 60));
export const clay = c => cmul(cmix(hex('#d8b48a'), hex('#c49868'), 0.4 * sst(0.3, 0.8, fbm(c.x * 40, c.y * 40, c.z * 40, 3) * 0.5 + 0.5)), swk('stone', c.a * 6, c.l * 6, 0.2));
export const glassC = (a, b) => c => cmix(hex(a), hex(b), 0.4 * sst(0.3, 0.8, fbm(c.x * 30, c.y * 30, c.z * 30, 3) * 0.5 + 0.5) + 0.2 * n3(c.x * 90, c.y * 90, c.z * 90));
export { B, loft, blob, table, add, mul, sst, n3, fbm, ridge, clamp, swk, cell2, sw, hex, cmix, cmul };
