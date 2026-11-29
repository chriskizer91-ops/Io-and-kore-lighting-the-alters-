// Source model: the wild boar of the Heartwood (bristled mane, a long wedge head, tusks, hooves).
import { makeQuad, hex, cmix, sst, n3, fbm, fur } from '../common/quad.src.js';
export function make() {
  const coat = hex('#3a3026'), grizz = hex('#7a6a56'), snout = hex('#4a3a36'), mane = hex('#221a14');
  return makeQuad({
    name: 'Wild boar', len: 0.78, sh: 0.6, hip: 0.54, w: 0.13, chestUp: 0.1,
    body: [[0, 0.1, 0.1], [0.15, 0.18, 0.19], [0.45, 0.21, 0.24], [0.72, 0.22, 0.29], [1, 0.16, 0.25]],
    bodyShape: (v, th) => 1 + 0.22 * Math.max(0, Math.sin(th)) ** 4 * Math.sin(Math.PI * v) - 0.04 * Math.abs(Math.cos(th)) ** 2,
    neck: { len: 0.14, r0: 0.2, r1: 0.15, up: -0.12 }, head: { len: 0.52, r: 0.12, snout: 0.28, flat: 1.35, wide: 0.85, drop: 0.45, eye: 0.065, eyeY: 0.55, eyeZ: 0.3, cheek: 0.12, noseW: 0.36, noseH: 0.32 },
    ears: { r: 0.045, h: 0.075, x: 0.085, out: 0.45, back: 0.35 }, tail: { len: 0.24, r0: 0.018, r1: 0.008, droop: 0.9, furK: 0.4 }, tuft: true,
    legF: { r: 0.062, paw: 0.07, knee: 0.48, ankle: 0.12, plant: 0.4 }, legB: { r: 0.064, paw: 0.07, knee: 0.52, ankle: 0.16, plant: 0.4 }, hoof: true, tusks: 0.11,
    furKind: 'bristle', furLen: 0.007, bristleK: 0.25, swatch: 'fur3', swS: 3, swK: 0.35, bristleL: 16, edge: 0.04, atlas: [1024, 1024], hiTris: 1.6e6, veinK: 8,
    paint: (c, part) => {
      if (part === 'nose') return cmix(snout, hex('#2a201c'), 0.4);
      const up = c.N[1], g = sst(0.3, 0.85, fbm(c.x * 50, c.y * 50, c.z * 50, 3) * 0.5 + 0.5);
      let col = cmix(coat, grizz, g * 0.6);
      if ((part === 'torso' || part === 'neck') && up > 0.75) col = cmix(col, mane, 0.7);
      if (part.startsWith('leg') && c.v > 0.5) col = cmix(col, hex('#1e1814'), 0.6);
      if (part === 'head' && c.v > 0.75) col = cmix(col, snout, sst(0.75, 0.95, c.v));
      return col;
    },
  });
}
