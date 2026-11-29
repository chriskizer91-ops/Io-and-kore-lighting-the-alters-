// Source model: the eel of Bogmire Fen (a metre long, slimy olive-brown, a fin fold running round its tail).
import { B, loft, blob, table } from '../common/model.js';
import { sst, n3, fbm, clamp, swk, wrinkles } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, abs, max } = Math;
export function make() {
  const seg = 10, y = 0;
  const bones = [B('root', null, [0, 0, 0]), B('head', 'root', [0, y, 0.42]), B('jaw', 'head', [0, y - 0.006, 0.46])];
  for (let k = 0; k < seg; k++) bones.push(B('s' + k, k ? 's' + (k - 1) : 'head', [0, y, 0.38 - k * 0.09]));
  bones.push(B('l_pec', 'head', [0.012, y - 0.004, 0.38]), B('r_pec', 'head', [-0.012, y - 0.004, 0.38]), B('dorsal', 's4', [0, y + 0.02, 0]));
  const back = hex('#2e2c1a'), side = hex('#5a5226'), belly = hex('#d8cc94');
  const bind = [['head', 0]]; for (let k = 0; k < seg; k++) bind.push(['s' + k, 0.08 + k * 0.092]);
  const parts = [loft({ name: 'body', path: [[0, y - 0.003, 0.5], [0, y, 0.42], [0, y, 0.2], [0, y, -0.1], [0, y, -0.35], [0, y, -0.5]], mat: 'wet',
    rad: table([[0, 0.006, 0.004], [0.05, 0.016, 0.014], [0.15, 0.024, 0.024], [0.5, 0.026, 0.028], [0.75, 0.02, 0.026], [0.95, 0.005, 0.016], [1, 0.002, 0.004]]),
    shape: (v, th) => 1 + 0.35 * sst(0.4, 0.8, v) * abs(sin(th)) ** 6, ends: [0.02, 0.02], bind, blend: 0.05,
    detail: c => wrinkles(c, 300, 0.00025) + 0.0002 * n3(c.x * 900, c.y * 900, c.z * 900),
    paint: c => { const up = c.N[1]; let col = cmix(belly, side, sst(-0.5, 0.05, up)); col = cmix(col, back, sst(0.0, 0.7, up)); col = cmix(col, back, 0.3 * sst(0.2, 0.7, fbm(c.x * 40, c.y * 40, c.z * 40, 2))); return cmul(col, swk('skin', c.a * 10, c.l * 3, 0.2)); } })];
  for (const s of [1, -1]) {
    parts.push(blob({ name: 'eye' + s, c: [s * 0.012, y + 0.008, 0.466], r: [0.004, 0.004, 0.004], axis: [s, 0.3, 0.3], mat: 'eye', bind: 'head', lo: [10, 6], flat: true, veins: false, paint: c => c.v > 0.85 ? hex('#050505') : hex('#c8b040') }));
    parts.push(loft({ name: 'pec' + s, path: [[s * 0.016, y - 0.003, 0.39], [s * 0.03, y - 0.004, 0.375], [s * 0.04, y - 0.005, 0.36]], side: [0, 1, 0], rad: v => [0.008 * (1 - 0.6 * v), 0.0012], bind: s > 0 ? 'l_pec' : 'r_pec', lo: [6, 6], mat: 'wet', paint: () => hex('#6a5a30'), veins: false }));
  }
  // the fin fold: along the back from a third of the way down, round the tail tip, and under the tail
  const finPaint = c => cmix(cmix(side, back, 0.5), hex('#141208'), sst(0.6, 1, abs(Math.cos(c.th))) * 0.5);
  const finBind = [['s3', 0], ['s4', 0.12], ['s5', 0.27], ['s6', 0.42], ['s7', 0.57], ['s8', 0.72], ['s9', 0.88]];
  parts.push(loft({ name: 'dorsalFin', path: [[0, y + 0.022, 0.12], [0, y + 0.028, -0.1], [0, y + 0.03, -0.25], [0, y + 0.02, -0.4], [0, y + 0.004, -0.5], [0, y - 0.002, -0.515]], side: [0, 1, 0],
    rad: v => [0.011 * Math.sqrt(sst(0, 0.18, v)) * (1 - 0.3 * sst(0.85, 1, v)) + 0.001, 0.0012], bind: finBind, lo: [8, 24], mat: 'wet', paint: finPaint, veins: false }));
  parts.push(loft({ name: 'analFin', path: [[0, y - 0.02, -0.05], [0, y - 0.026, -0.25], [0, y - 0.018, -0.4], [0, y - 0.006, -0.5], [0, y - 0.002, -0.515]], side: [0, 1, 0],
    rad: v => [0.009 * Math.sqrt(sst(0, 0.2, v)) * (1 - 0.3 * sst(0.85, 1, v)) + 0.001, 0.0012], bind: finBind.slice(1).map(([b, k], i) => [b, i ? 0.05 + i * 0.17 : 0]), lo: [8, 20], mat: 'wet', paint: finPaint, veins: false }));
  parts.push(loft({ name: 'jaw', path: [[0, y - 0.01, 0.43], [0, y - 0.011, 0.47], [0, y - 0.008, 0.5]], rad: table([[0, 0.013, 0.005], [1, 0.004, 0.002]]), ends: [0.1, 0.05], bind: 'jaw', mat: 'wet', paint: () => belly, veins: false }));
  return { name: 'Eel', bones, parts, atlas: [1024, 256], edge: 0.012, hiTris: 1.1e6, veinK: 20, aoDist: 0.06 };
}
