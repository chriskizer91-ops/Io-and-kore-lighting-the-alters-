// Source model: Mirrormere's dragonfly, the size of a hand (glass wings with veins, a metallic blue-green body, great eyes).
import { B, loft, blob, table, add } from '../common/model.js';
import { sst, n3, fbm, clamp, cell2 } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, abs, max } = Math;
export function make(lantern = false) { return lantern ? moth() : fly(); }
function fly() {
  const y = 0;
  const bones = [B('root', null, [0, 0, 0]), B('body', 'root', [0, y, 0.02]), B('head', 'body', [0, y + 0.002, 0.045])];
  for (let k = 0; k < 4; k++) bones.push(B('abd' + k, k ? 'abd' + (k - 1) : 'body', [0, y, -0.005 - k * 0.025]));
  bones.push(B('l_fw', 'body', [0.004, y + 0.006, 0.025]), B('r_fw', 'body', [-0.004, y + 0.006, 0.025]), B('l_hw', 'body', [0.004, y + 0.006, 0.008]), B('r_hw', 'body', [-0.004, y + 0.006, 0.008]));
  const metal = hex('#1a7a8a'), metalD = hex('#0a3a4a'), stripe = hex('#e8d050');
  const parts = [];
  parts.push(blob({ name: 'thorax', c: [0, y, 0.018], r: [0.011, 0.012, 0.02], bind: 'body', mat: 'metal', lo: [14, 10], detail: c => 0.0002 * n3(c.x * 3000, c.y * 3000, c.z * 3000),
    paint: c => cmix(metal, stripe, sst(0.7, 0.9, sin(c.z * 900 + c.x * 300) * 0.5 + 0.5) * 0.7) }));
  const ab = [['body', 0]]; for (let k = 0; k < 4; k++) ab.push(['abd' + k, 0.05 + k * 0.24]);
  parts.push(loft({ name: 'abdomen', path: [[0, y, 0.004], [0, y, -0.03], [0, y + 0.001, -0.07], [0, y + 0.003, -0.105]], rad: table([[0, 0.0055], [0.15, 0.004], [0.9, 0.0035], [1, 0.0025]]), ends: [0.05, 0.05], bind: ab, mat: 'metal',
    detail: c => -0.0004 * sst(0.0006, 0.0, abs(((c.l * 110) % 1) - 0.5) * 0.01), paint: c => cmix(metal, metalD, sst(0.3, 0.9, (c.l * 110) % 1)) }));
  parts.push(blob({ name: 'headC', c: [0, y + 0.002, 0.044], r: [0.008, 0.007, 0.006], bind: 'head', mat: 'metal', lo: [12, 8], paint: () => metalD }));
  for (const s of [1, -1]) parts.push(blob({ name: 'eye' + s, c: [s * 0.0045, y + 0.004, 0.046], r: [0.005, 0.0055, 0.0052], axis: [s, 0.3, 0.5], bind: 'head', mat: 'eye', lo: [16, 10],
    detail: c => 0.00012 * (cell2(c.a * 6000, c.l * 6000).d1 - 0.4), paint: c => cmix(hex('#2ab8c0'), hex('#0a4a6a'), sst(0.3, 0.9, c.v)), veins: false }));
  const wing = (name, b0, L, w, bone, s, back) => loft({ name, path: [b0, add(b0, [s * L * 0.5, 0.001, -back * L * 0.06]), add(b0, [s * L, 0.002, -back * L * 0.12])], side: [0, 0, 1], mat: 'glass',
    rad: v => [w * Math.sqrt(sst(0, 0.12, v)) * (1 - 0.35 * v) * Math.sqrt(sst(1, 0.88, v)), 0.0003], bind: bone, lo: [10, 12], noShadow: true,
    detail: c => 0.00008 * (sst(0.05, 0.0, abs(cell2(c.a * 900, c.l * 300).d2 - cell2(c.a * 900, c.l * 300).d1))), paint: c => cmix(hex('#d8f0f0'), hex('#3a4a40'), sst(0.03, 0.0, abs(cell2(c.a * 600, c.l * 220).d2 - cell2(c.a * 600, c.l * 220).d1)) * 0.8 + sst(0.8, 0.83, c.v) * sst(0.92, 0.88, c.v) * sst(0.4, 0.8, cos(c.th)) * 0.9), veins: false });
  for (const s of [1, -1]) { const sd = s > 0 ? 'l_' : 'r_'; parts.push(wing('fw' + s, [s * 0.004, y + 0.006, 0.025], 0.075, 0.009, sd + 'fw', s, 1)); parts.push(wing('hw' + s, [s * 0.004, y + 0.006, 0.008], 0.07, 0.012, sd + 'hw', s, 1));
    for (let k = 0; k < 3; k++) { // legs folded forward under the thorax
      const b0 = [s * 0.004, y - 0.008, 0.026 - k * 0.007], kn = add(b0, [s * 0.008, -0.004, 0.004]), ft = add(kn, [s * 0.002, -0.003, 0.009 - k * 0.002]);
      parts.push(loft({ name: `leg${s}${k}`, path: [b0, kn, ft], rad: table([[0, 0.0009], [0.5, 0.0007], [1, 0.0004]]), bind: 'body', mat: 'metal', lo: [5, 6], noShadow: true, paint: () => hex('#141a1a'), veins: false }));
    } }
  return { name: 'Dragonfly', bones, parts, atlas: [512, 512], edge: 0.004, hiTris: 1.0e6, veinK: 90, aoDist: 0.02 };
}
// the marsh lantern of Bogmire Fen: Chris's Gloam Moth's shape, recoloured: dusky amber wings, a glowing lantern abdomen
function moth() {
  const y = 0, S = 1.0;
  const bones = [B('root', null, [0, 0, 0]), B('body', 'root', [0, y, 0.0]), B('head', 'body', [0, y + 0.01, 0.12 * S])];
  for (let k = 0; k < 4; k++) bones.push(B('abd' + k, k ? 'abd' + (k - 1) : 'body', [0, y - 0.005, -0.05 - k * 0.06]));
  bones.push(B('l_fw', 'body', [0.06, y + 0.03, 0.05]), B('r_fw', 'body', [-0.06, y + 0.03, 0.05]), B('l_hw', 'body', [0.045, y + 0.03, -0.02]), B('r_hw', 'body', [-0.045, y + 0.03, -0.02]));
  const fuzz = hex('#e8dcc0'), amber = hex('#8a5a26'), dusk = hex('#3a2a20'), lamp = hex('#ffd890');
  const furD = c => 0.003 * (0.6 * n3(c.a * 700, c.l * 120, 1) + 0.4 * n3(c.a * 1500, c.l * 300, 2));
  const parts = [];
  parts.push(blob({ name: 'thorax', c: [0, y, 0.04], r: [0.085, 0.08, 0.1], bind: 'body', lo: [16, 12], detail: furD, paint: c => cmix(fuzz, amber, 0.3 * n3(c.x * 60, c.y * 60, c.z * 60) + 0.15) }));
  const ab = [['body', 0]]; for (let k = 0; k < 4; k++) ab.push(['abd' + k, 0.1 + k * 0.22]);
  parts.push(loft({ name: 'abdomen', path: [[0, y, -0.02], [0, y - 0.01, -0.12], [0, y - 0.02, -0.22], [0, y - 0.03, -0.3]], rad: table([[0, 0.065], [0.4, 0.06], [0.8, 0.045], [1, 0.03]]), ends: [0.1, 0.2], bind: ab,
    shape: (v, th) => 1 + 0.12 * sin(v * 28), detail: furD, paint: c => cmix(fuzz, lamp, sst(0.45, 0.9, c.v)), glow: c => sst(0.5, 0.95, c.v) }));
  parts.push(blob({ name: 'headM', c: [0, y + 0.01, 0.13], r: [0.05, 0.048, 0.045], bind: 'head', lo: [14, 10], detail: furD, paint: () => fuzz }));
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'l_' : 'r_';
    parts.push(blob({ name: 'eye' + s, c: [s * 0.035, y + 0.02, 0.15], r: [0.02, 0.022, 0.02], axis: [s, 0.2, 0.5], bind: 'head', mat: 'eye', lo: [12, 8], paint: () => hex('#1a0e08'), glow: c => 0.15, veins: false }));
    parts.push(loft({ name: 'ant' + s, path: [[s * 0.02, y + 0.03, 0.15], [s * 0.07, y + 0.13, 0.22], [s * 0.13, y + 0.17, 0.25]], side: [0, 0, 1], rad: v => [0.022 * Math.sin(Math.PI * v) + 0.003, 0.0015], bind: 'head', lo: [6, 12], noShadow: true,
      detail: c => 0.0006 * sin(c.l * 900), paint: () => hex('#c8a870'), veins: false }));
    // forewing and the tailed hindwing, flat membranes with eye spots
    const fw = loft({ name: 'fw' + s, path: [[s * 0.06, y + 0.03, 0.05], [s * 0.3, y + 0.04, 0.08], [s * 0.55, y + 0.045, 0.06]], side: [0, 0, 1], noShadow: true,
      rad: v => [0.16 * Math.sqrt(sst(0, 0.2, v)) * (1 - 0.4 * v) * Math.sqrt(sst(1, 0.85, v)), 0.003], off: (v, th) => [-0.06 * v, 0, 0], bind: sd + 'fw', lo: [12, 14],
      detail: c => 0.0015 * (n3(c.a * 200, c.l * 200, 3) * 0.5) + 0.0008 * sin(c.a * 400 + c.l * 120),
      paint: c => { const sp = Math.hypot(c.a % 1 - 0.0, 0); void sp; const eyeD = Math.hypot((c.P[0] * s - 0.36), c.P[2] - 0.05); let col = cmix(dusk, amber, sst(0.0, 0.8, c.v) * 0.8 + 0.2 * n3(c.x * 50, c.y * 50, c.z * 50));
        col = cmix(col, hex('#2a1810'), sst(0.05, 0.04, eyeD)); col = cmix(col, lamp, sst(0.04, 0.03, eyeD)); col = cmix(col, hex('#1a1008'), sst(0.018, 0.012, eyeD)); return col; },
      glow: c => { const eyeD = Math.hypot((c.P[0] * s - 0.36), c.P[2] - 0.05); return sst(0.04, 0.025, eyeD) * 0.8; } });
    parts.push(fw);
    parts.push(loft({ name: 'hw' + s, path: [[s * 0.045, y + 0.025, -0.02], [s * 0.25, y + 0.02, -0.1], [s * 0.34, y + 0.01, -0.3], [s * 0.38, y, -0.5]], side: [0, 0, 1], noShadow: true,
      rad: v => [0.13 * Math.sqrt(sst(0, 0.15, v)) * (1 - 0.82 * sst(0.35, 0.9, v)) * Math.sqrt(sst(1, 0.92, v)), 0.003], bind: sd + 'hw', lo: [12, 16],
      detail: c => 0.0012 * n3(c.a * 200, c.l * 200, 5), paint: c => cmix(cmix(dusk, amber, 0.6), lamp, sst(0.85, 1.0, c.v) * 0.5), glow: c => sst(0.88, 1.0, c.v) * 0.5 }));
  }
  return { name: 'Marsh lantern', bones, parts, atlas: [1024, 1024], edge: 0.02, hiTris: 1.2e6, veinK: 10, aoDist: 0.1 };
}
