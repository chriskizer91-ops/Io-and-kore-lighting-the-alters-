// Source model: the fennec fox of the Glass Desert (a cream coat, ears as long as its head is wide, a narrow muzzle,
// big dark eyes, a bushy black-tipped tail, furred soles). The four-legged kit (common/quad.src.js).
import { quietNeck } from '../common/reshape8.src.js';
import { makeQuad, hex, cmix, sst, n3, fbm, clamp, fur } from '../common/quad.src.js';
export function make() {
  const cream = hex('#e8d2a8'), back = hex('#d4b07c'), belly = hex('#f8f0e0'), earIn = hex('#f2dcc8'), tip = hex('#2a1c12'), mask = hex('#a07448');
  return quietNeck(makeQuad({
    name: 'Fennec fox', len: 0.2, sh: 0.17, hip: 0.175, w: 0.038, chestUp: 0.28,
    body: [[0, 0.045, 0.05], [0.15, 0.062, 0.068], [0.45, 0.064, 0.07], [0.75, 0.06, 0.068], [1, 0.045, 0.052]],
    neck: { len: 0.07, r0: 0.042, r1: 0.032, up: 0.55 }, head: { len: 0.085, r: 0.034, snout: 0.38, flat: 0.86, wide: 1.15, drop: 0.12, eye: 0.27, eyeX: 0.6, eyeY: 0.34, eyeZ: 0.36, cheek: 0.22, noseW: 0.22, noseH: 0.18 },
    ears: { r: 0.034, h: 0.105, x: 0.024, out: 0.38, back: 0.12 }, tail: { len: 0.22, r0: 0.026, r1: 0.03, droop: 1.5, furK: 2.2 },
    legF: { r: 0.0095, paw: 0.026, knee: 0.5, ankle: 0.1 }, legB: { r: 0.013, paw: 0.034, knee: 0.48, ankle: 0.16 }, whiskers: 0.05, claw: 0.006, clawCol: hex('#3a3028'),
    iris: hex('#2a1a0c'), furKind: 'fur', furLen: 0.003, swatch: 'fur2', swS: 13, swK: 0.32, edge: 0.0052, atlas: [1024, 1024], hiTris: 1.3e6, veinK: 34, aoDist: 0.05,
    paint: (c, part) => {
      if (part === 'nose') return hex('#1a1210');
      const up = c.N[1];
      let col = cmix(cream, back, sst(0.2, 0.85, up));
      col = cmix(col, belly, sst(-0.2, -0.7, up) * (part === 'torso' || part === 'neck' || part === 'jaw' ? 1 : 0.6));
      if (part === 'ear') { col = cmix(col, earIn, sst(0.2, -0.7, Math.cos(c.th)) * sst(0.08, 0.3, c.v)); col = cmix(col, back, sst(0.5, 0.95, Math.cos(c.th)) * 0.5); }
      if (part === 'head') { col = cmix(col, belly, sst(0.55, 0.9, c.v) * sst(0.2, -0.4, up)); col = cmix(col, mask, sst(0.012, 0.003, Math.abs(Math.abs(c.x) - 0.016 - 0.18 * (c.z - 0.33))) * sst(0.5, 0.65, c.v) * sst(0.9, 0.75, c.v) * 0.8); }
      if (part === 'tail' || part === 'tuft') col = cmix(cmix(col, back, 0.4), tip, sst(0.78, 0.92, c.v) + (part === 'tuft' ? 1 : 0));
      if (part === 'paw') col = cmix(col, hex('#f0e2c8'), 0.5);
      return cmix(col, back, 0.1 * n3(c.x * 60, c.y * 60, c.z * 60));
    },
    tuft: false,
  }));
}
