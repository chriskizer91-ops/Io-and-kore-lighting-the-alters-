// Source model: the tawny owl of the Heartwood (rufous, streaked, a round head with a facial disc, black eyes).
// Wings are modelled open (for flight); the moves fold them along the body when it perches.
import { B, mirrorBones, loft, blob, table, add, mul } from '../common/model.js';
import { feathers, fur, sst, n3, fbm, clamp, swk, cell2 } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, PI, abs, max } = Math;
export function make() {
  const rufous = hex('#8a5630'), dark = hex('#3a2214'), pale = hex('#dcc49a'), disc = hex('#b48a5a'), rim = hex('#4a2c18');
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]), B('hips', 'root', [0, 0.12, -0.02]), B('chest', 'hips', [0, 0.22, 0.02]), B('neck', 'chest', [0, 0.29, 0.02]), B('head', 'neck', [0, 0.33, 0.03]), B('tail', 'hips', [0, 0.1, -0.07]),
    B('l_leg', 'hips', [0.035, 0.1, 0.03]), B('l_foot', 'l_leg', [0.035, 0.025, 0.05]),
    B('l_wing0', 'chest', [0.06, 0.255, 0.0]), B('l_wing1', 'l_wing0', [0.17, 0.264, -0.005]), B('l_wing2', 'l_wing1', [0.28, 0.267, -0.018]),
  ]);
  const parts = [];
  const fp = (c, base, k = 1) => cmul(base, swk('fur2', c.a * 10, c.l * 7, 0.5 * k) * (0.92 + 0.14 * clamp(c.h / 0.001, -1, 1)));
  const streak = c => sst(0.55, 0.8, sin(c.x * 260 + n3(c.x * 40, c.y * 40, c.z * 40) * 3) * 0.5 + 0.5) * sst(0.3, 0.7, n3(c.x * 30, c.y * 90, c.z * 30) * 0.5 + 0.5);
  parts.push(loft({ name: 'body', path: [[0, 0.045, -0.06], [0, 0.11, -0.03], [0, 0.2, 0.005], [0, 0.29, 0.015], [0, 0.33, 0.02]], rad: table([[0, 0.02, 0.02], [0.15, 0.08, 0.07], [0.45, 0.105, 0.095], [0.75, 0.098, 0.093], [1, 0.085, 0.08]]), ends: [0.05, 0],
    bind: { near: ['hips', 'chest', 'neck'], pow: 3 }, detail: c => feathers(c, 0.012, 0.0009),
    paint: c => { const front = -c.U[2] * 0 + c.N[2]; let col = cmix(rufous, cmix(rufous, pale, 0.45), sst(0.0, 0.8, front)); col = cmix(col, dark, streak(c) * 0.7); return fp(c, col); } }));
  parts.push(blob({ name: 'headB', c: [0, 0.335, 0.03], r: [0.095, 0.078, 0.08], axis: [0, 0, 1], bind: 'head', lo: [28, 20],
    shape: (v, th) => 1 - 0.1 * sst(0.7, 0.95, v), // the flat facial disc
    detail: c => { const front = sst(0.6, 0.9, c.v); const d1 = Math.hypot(c.x - 0.03, c.y - 0.352), d2 = Math.hypot(c.x + 0.03, c.y - 0.352); const dsc = sst(0.045, 0.0, Math.min(d1, d2)) * front; return feathers(c, 0.008, 0.0006) * (1 - 0.6 * front) - 0.006 * dsc + 0.0008 * front * sin(Math.atan2(c.y - 0.352, c.x - 0.03 * Math.sign(c.x)) * 30); },
    paint: c => { const front = sst(0.62, 0.85, c.v); const d1 = Math.hypot(c.x - 0.03, c.y - 0.352), d2 = Math.hypot(c.x + 0.03, c.y - 0.352), dm = Math.min(d1, d2);
      let col = cmix(rufous, dark, streak(c) * 0.6); col = cmix(col, disc, front); col = cmix(col, rim, front * sst(0.05, 0.06, dm) * sst(0.075, 0.065, dm)); col = cmix(col, pale, front * sst(0.02, 0.0, abs(c.x)) * sst(0.33, 0.37, c.y) * 0.6); return fp(c, col, 0.6); } }));
  for (const s of [1, -1]) parts.push(blob({ name: 'eye' + s, c: [s * 0.03, 0.352, 0.09], r: [0.018, 0.018, 0.008], axis: [s * 0.25, 0, 1], bind: 'head', mat: 'eye', lo: [14, 10], flat: true, veins: false, paint: c => c.v > 0.6 ? hex('#0a0604') : hex('#1a1008') }));
  parts.push(loft({ name: 'beak', path: [[0, 0.348, 0.092], [0, 0.342, 0.108], [0, 0.33, 0.112], [0, 0.322, 0.106]], rad: table([[0, 0.008, 0.01], [0.6, 0.004, 0.005], [1, 0.0005, 0.0005]]), ends: [0.1, 0], bind: 'head', mat: 'horn', lo: [8, 10], paint: c => cmix(hex('#d0c090'), hex('#6a5a3a'), c.v * 0.6), veins: false }));
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'l_' : 'r_', X = (x, y, z) => [s * x, y, z];
    parts.push(loft({ name: 'wing' + s, path: [X(0.05, 0.258, 0.0), X(0.17, 0.264, -0.005), X(0.28, 0.267, -0.018), X(0.4, 0.27, -0.05)], side: [0, 0, 1], mir: s,
      rad: v => [(0.13 - 0.05 * v) * Math.sqrt(sst(0, 0.08, v)) * Math.sqrt(sst(1, 0.86, v)), 0.009 * (1 - 0.6 * v)], off: (v, th) => [-0.05 + 0.02 * v, 0, 0],
      shape: (v, th) => 1 + 0.08 * sin(v * 50) * sst(0.5, 1, -cos(th)) * sst(0.55, 0.95, v), bind: [[sd + 'wing0', 0], [sd + 'wing1', 0.33], [sd + 'wing2', 0.62]], blend: 0.08,
      detail: c => -cos(c.th) > 0.2 ? feathers({ ...c, a: c.a * 0.4 }, 0.05, 0.0014, 1.2) : feathers(c, 0.014, 0.001),
      paint: c => { const trail = sst(-0.2, -0.8, cos(c.th)); let col = cmix(rufous, dark, 0.3 + streak(c) * 0.4); col = cmix(col, pale, sst(0.6, 0.85, sin(c.a * 140) * sin(c.l * 70)) * 0.6 * (1 - trail));
        col = cmix(col, cmix(dark, rufous, sst(0.4, 0.9, sin(c.a * 90) * 0.5 + 0.5)), trail * 0.8); return fp(c, col); } }));
    parts.push(loft({ name: 'leg' + s, path: [X(0.032, 0.11, 0.02), X(0.035, 0.07, 0.035), X(0.035, 0.03, 0.05)], rad: table([[0, 0.022], [0.6, 0.016], [1, 0.012]]), ends: [0.1, 0.1], bind: [['hips', 0], [sd + 'leg', 0.2], [sd + 'foot', 0.9]], lo: [10, 8],
      detail: c => fur(c, 0.0015), paint: c => fp(c, cmix(pale, rufous, 0.3)) }));
    for (const [k, ang] of [[0, 0.3], [1, -0.25], [2, 2.6], [3, -2.4]]) { const b0 = X(0.035, 0.022, 0.052), tip = add(b0, [s * sin(ang) * 0.03, -0.014, cos(ang) * 0.03]);
      parts.push(loft({ name: `talon${s}${k}`, path: [b0, add(b0, mul(add(tip, mul(b0, -1)), 0.6)), tip, add(tip, [0, -0.008, 0.004 * cos(ang)])], rad: table([[0, 0.005], [0.6, 0.004], [0.75, 0.0025], [1, 0.0003]]), ends: [0.1, 0], bind: sd + 'foot', mat: 'horn', lo: [6, 8],
        paint: c => cmix(hex('#9a8a6a'), hex('#141010'), sst(0.65, 0.8, c.v)), veins: false })); }
  }
  parts.push(loft({ name: 'tail', path: [[0, 0.1, -0.06], [0, 0.06, -0.11], [0, 0.03, -0.15]], side: [1, 0, 0], rad: table([[0, 0.04, 0.01], [0.6, 0.055, 0.007], [1, 0.05, 0.003]]), ends: [0.05, 0.05], bind: 'tail', lo: [12, 8],
    detail: c => feathers({ ...c, a: c.a * 0.4 }, 0.04, 0.001), paint: c => fp(c, cmix(rufous, dark, sst(0.5, 0.8, sin(c.l * 120) * 0.5 + 0.5) * 0.6)) }));
  return { name: 'Tawny owl', bones, parts, atlas: [1024, 1024], edge: 0.015, hiTris: 1.4e6, veinK: 30, aoDist: 0.1 };
}
