// Source model: the snow lynx of Frostcrown Peaks (a pale grey winter coat with faint spots, long legs on great furred
// paws, black-tufted ears, a cheek ruff, a short black-tipped tail). The four-legged kit (common/quad.src.js).
import { makeQuad, hex, cmix, sst, n3, fbm, clamp, fur } from '../common/quad.src.js';
import { loft, blob, table, add } from '../common/model.js';
import { cell2 } from '../common/paint.js';
import { quietNeck } from '../common/reshape8.src.js';
export function make() {
  const coat = hex('#cfcac2'), back = hex('#aaa49a'), belly = hex('#f2efe8'), spot = hex('#6e665c'), black = hex('#141210'), earBack = hex('#5a5650');
  const spots = c => { const s = cell2(c.x * 38 + c.z * 9, c.y * 38 + c.z * 31); return sst(0.32, 0.18, s.d1) * (0.4 + 0.6 * s.id); };
  return quietNeck(makeQuad({
    name: 'Snow lynx', len: 0.4, sh: 0.48, hip: 0.5, w: 0.085, chestUp: 0.24,
    body: [[0, 0.08, 0.09], [0.15, 0.108, 0.12], [0.4, 0.1, 0.118], [0.72, 0.112, 0.15], [1, 0.09, 0.12]],
    bodyShape: (v, th) => 1 + 0.16 * Math.max(0, -Math.sin(th)) ** 2 * sst(0.45, 0.85, v) - 0.06 * Math.max(0, -Math.sin(th)) * sst(0.55, 0.25, v), // a deep chest, a tucked waist
    neck: { len: 0.11, r0: 0.09, r1: 0.07, up: 0.42 }, head: { len: 0.1, r: 0.074, snout: 0.8, flat: 0.82, wide: 1.2, drop: 0.05, eye: 0.19, eyeX: 0.52, eyeY: 0.3, eyeZ: 0.64, cheek: 0.3, noseW: 0.16, noseH: 0.11 },
    ears: { r: 0.03, h: 0.065, x: 0.05, out: 0.25, back: 0.15 }, tail: { len: 0.13, r0: 0.034, r1: 0.03, droop: 0.35, furK: 1.4 },
    legF: { r: 0.029, paw: 0.075, knee: 0.47, ankle: 0.1, plant: 0.85 }, legB: { r: 0.034, paw: 0.08, knee: 0.5, ankle: 0.18, plant: 0.75 }, whiskers: 0.09, claw: 0.012, clawCol: hex('#d8d0c4'),
    iris: hex('#8a7a3a'), furKind: 'sleek', furLen: 0.0034, swatch: 'fur', swS: 6, swK: 0.35, edge: 0.0104, atlas: [1024, 1024], hiTris: 1.5e6, veinK: 12, aoDist: 0.16,
    paint: (c, part) => {
      if (part === 'nose') return hex('#6a4a44');
      const up = c.N[1];
      let col = cmix(coat, back, sst(0.2, 0.85, up));
      col = cmix(col, belly, sst(-0.25, -0.75, up) * (part === 'torso' || part === 'neck' || part === 'jaw' ? 1 : 0.5));
      if (part === 'torso' || part.startsWith('leg')) col = cmix(col, spot, spots(c) * (part === 'torso' ? 0.35 : 0.55));
      if (part === 'ear') { col = cmix(col, earBack, sst(-0.2, 0.5, Math.cos(c.th)) * 0.85); col = cmix(col, black, sst(0.72, 0.92, c.v)); }
      if (part === 'tail') col = cmix(col, black, sst(0.55, 0.75, c.v));
      if (part === 'tuft') col = black;
      if (part === 'head') { col = cmix(col, belly, sst(0.6, 0.85, c.v) * sst(0.1, -0.5, up)); col = cmix(col, black, sst(0.012, 0.004, Math.abs(Math.abs(c.x) - 0.045 - 0.25 * (c.z - 0.3))) * sst(0.4, 0.55, c.v) * sst(0.75, 0.6, c.v) * 0.5); }
      if (part === 'paw') col = cmix(col, hex('#e2ddd4'), 0.5);
      return cmix(col, back, 0.12 * n3(c.x * 30, c.y * 30, c.z * 30));
    },
    extra: ({ bones, headJ, P, furH }) => {
      const out = [];
      const hd = { len: 0.1, r: 0.074 }, ears = { r: 0.03, h: 0.065, x: 0.05, out: 0.25, back: 0.15 };
      for (const s of [1, -1]) {
        // the black ear tufts, standing up from the tips
        const eb = add(headJ, [s * ears.x, hd.r * 0.72, hd.len * 0.1]), et = add(eb, [s * ears.h * ears.out, ears.h, -ears.h * ears.back]);
        out.push(loft({ name: 'tuft_e' + s, path: [add(et, [0, -0.008, 0]), add(et, [s * 0.004, 0.02, -0.003]), add(et, [s * 0.008, 0.045, -0.008])], rad: table([[0, 0.006], [0.5, 0.004], [1, 0.0008]]), lo: [6, 8],
          bind: s > 0 ? 'ear_l' : 'ear_r', detail: c => 0.0006 * n3(c.a * 4000, c.l * 300, 1), paint: () => black, veins: false }));
        // the cheek ruff, long pale fur flaring down and back from the jaw
        out.push(blob({ name: 'ruff' + s, c: add(headJ, [s * hd.r * 0.78, -hd.r * 0.42, -hd.len * 0.05]), r: [0.016, 0.034, 0.03], axis: [s * 0.25, -0.8, -0.5], bind: 'head', lo: [18, 14],
          detail: c => fur(c, 0.008, 0.7), paint: c => cmix(belly, black, sst(0.6, 0.95, c.v) * sst(0.0, -0.6, c.N[1]) * 0.35) }));
      }
      return out;
    },
    tuft: false,
  }));
}
