// Source model: the pike of Mirrormere's shallows (olive with pale bean-shaped spots, a duck-bill snout, fins set far back).
import { B, loft, blob, table, add } from '../common/model.js';
import { scales, sst, n3, fbm, clamp, swk, cell2 } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, abs, max } = Math;
export function make() {
  const Lf = 0.8, y = 0.0, seg = 6;
  const bones = [B('root', null, [0, 0, 0]), B('head', 'root', [0, y, 0.28]), B('jaw', 'head', [0, y - 0.015, 0.36])];
  for (let k = 0; k < seg; k++) bones.push(B('s' + k, k ? 's' + (k - 1) : 'head', [0, y, 0.2 - k * 0.1]));
  bones.push(B('l_pec', 'head', [0.03, y - 0.03, 0.2]), B('r_pec', 'head', [-0.03, y - 0.03, 0.2]), B('dorsal', 's3', [0, y + 0.05, -0.15]));
  const back = hex('#3e4a26'), side = hex('#7a8a44'), bellyC = hex('#e8e2c4'), spot = hex('#d8d088'), fin = hex('#6e5a34');
  const parts = [];
  const bodyPaint = c => {
    const up = c.N[1]; let col = cmix(bellyC, side, sst(-0.6, -0.1, up)); col = cmix(col, back, sst(0.2, 0.85, up));
    const sp = cell2(c.a * 28, c.l * 14, 0.9); col = cmix(col, spot, sst(0.32, 0.18, sp.d1) * sst(-0.5, 0.0, up) * sst(0.7, 0.2, up) * (sp.id > 0.25 ? 1 : 0) * 0.8);
    return cmul(col, swk('fur3', c.a * 30, c.l * 30, 0.2) * (0.92 + 0.15 * clamp(c.cav, -1, 1)));
  };
  parts.push(loft({ name: 'body', path: [[0, y - 0.006, 0.46], [0, y, 0.38], [0, y + 0.004, 0.26], [0, y + 0.006, 0.05], [0, y + 0.002, -0.2], [0, y, -0.34]], mat: 'wet',
    rad: table([[0, 0.008, 0.004], [0.06, 0.022, 0.012], [0.18, 0.036, 0.034], [0.35, 0.045, 0.058], [0.6, 0.042, 0.055], [0.85, 0.022, 0.034], [1, 0.012, 0.024]]),
    shape: (v, th) => 1 - 0.3 * max(0, -sin(th)) * sst(0.15, 0.0, v), ends: [0.02, 0.02],
    bind: [['head', 0], ['s0', 0.3], ['s1', 0.42], ['s2', 0.54], ['s3', 0.66], ['s4', 0.78], ['s5', 0.9]], blend: 0.07,
    detail: c => c.v > 0.22 ? scales(c, 0.008, 0.0004) : 0.0002 * n3(c.x * 600, c.y * 600, c.z * 600) - 0.0006 * sst(0.003, 0, abs(c.v - 0.19)), paint: bodyPaint }));
  parts.push(loft({ name: 'jaw', path: [[0, y - 0.016, 0.3], [0, y - 0.017, 0.38], [0, y - 0.012, 0.462]], rad: table([[0, 0.03, 0.01], [0.7, 0.02, 0.007], [1, 0.006, 0.003]]), ends: [0.1, 0.05], bind: 'jaw', mat: 'wet',
    paint: c => cmix(bellyC, side, 0.25), veins: false }));
  for (const s of [1, -1]) parts.push(blob({ name: 'eye' + s, c: [s * 0.022, y + 0.016, 0.335], r: [0.009, 0.009, 0.009], axis: [s, 0.3, 0.2], mat: 'eye', bind: 'head', lo: [12, 8], flat: true, veins: false, paint: c => c.v > 0.88 ? hex('#050505') : cmix(hex('#d8b030'), hex('#8a6a20'), c.v) }));
  // fins keep most of their width at the root (they grow from the body along a line, not from a point)
  const finPart = (name, pts, w, bind, side = [0, 0, 1], o = {}) => loft({ name, path: pts, side, rad: o.rad || (v => [w * (1 - 0.7 * v) * (0.7 + 0.3 * Math.sqrt(sst(0, 0.15, v))), 0.0018]), off: o.off, bind, lo: o.lo || [8, 8], mat: 'wet',
    detail: c => 0.0004 * sin(c.a * 900), paint: c => cmul(cmix(fin, hex('#2a2014'), sst(0.45, 0.75, sin(c.a * 160) * 0.5 + 0.5) * 0.6), 0.9 + 0.2 * c.v), veins: false });
  parts.push(finPart('dorsal', [[0, y + 0.03, -0.1], [0, y + 0.09, -0.16], [0, y + 0.1, -0.22]], 0.04, 'dorsal'));
  parts.push(finPart('anal', [[0, y - 0.03, -0.1], [0, y - 0.08, -0.16], [0, y - 0.09, -0.22]], 0.035, 's3'));
  parts.push(finPart('caudal', [[0, y, -0.31], [0, y, -0.38], [0, y, -0.45]], 0.07, 's5', [0, 1, 0], { // widening to a forked tail
    rad: v => [0.07 * (0.4 + 0.75 * v), 0.0018], off: (v, th) => [0, 0, -0.045 * (1 - Math.abs(cos(th))) * sst(0.35, 1, v)], lo: [12, 10] }));
  for (const s of [1, -1]) { parts.push(finPart('pec' + s, [[s * 0.03, y - 0.03, 0.2], [s * 0.06, y - 0.04, 0.17], [s * 0.08, y - 0.045, 0.13]], 0.022, s > 0 ? 'l_pec' : 'r_pec', [0, 1, 0])); parts.push(finPart('pel' + s, [[s * 0.02, y - 0.03, 0.0], [s * 0.045, y - 0.06, -0.03], [s * 0.06, y - 0.065, -0.07]], 0.02, 's2', [0, 1, 0])); }
  return { name: 'Pike', bones, parts, atlas: [1024, 512], edge: 0.018, hiTris: 1.2e6, veinK: 20, aoDist: 0.08 };
}
