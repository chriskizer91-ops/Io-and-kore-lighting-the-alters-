// Source model: the otter of Mirrormere (sleek dark brown, a cream throat, a thick tapering tail, whiskers).
import { makeQuad, hex, cmix, sst, n3 } from '../common/quad.src.js';
export function make() {
  const back = hex('#3e2a1c'), side = hex('#5e4230'), throat = hex('#cdb48e'), paw = hex('#2a1c14');
  return makeQuad({
    name: 'Otter', len: 0.34, sh: 0.13, hip: 0.145, w: 0.065, chestUp: 0.2,
    body: [[0, 0.055, 0.05], [0.15, 0.08, 0.075], [0.45, 0.092, 0.088], [0.75, 0.084, 0.082], [1, 0.058, 0.062]],
    neck: { len: 0.11, r0: 0.068, r1: 0.054, up: 0.22 }, head: { len: 0.12, r: 0.052, snout: 0.62, flat: 0.72, wide: 1.2, drop: 0.08, eye: 0.13, eyeY: 0.38, eyeZ: 0.42, cheek: 0.15, noseW: 0.4 },
    ears: { r: 0.011, h: 0.01, x: 0.042, out: 0.8 }, tail: { len: 0.4, r0: 0.062, r1: 0.012, droop: 0.12, flatY: 0.75 },
    legF: { r: 0.02, paw: 0.05, knee: 0.5, ankle: 0.13 }, legB: { r: 0.024, paw: 0.07, knee: 0.5, ankle: 0.16 }, whiskers: 0.06, claw: 0.012,
    furKind: 'sleek', furLen: 0.0022, swatch: 'fur', swS: 7, swK: 0.35, edge: 0.016, atlas: [1024, 1024], hiTris: 1.4e6, veinK: 22,
    paint: (c, part) => {
      if (part === 'nose') return hex('#1a1410');
      const up = c.N[1];
      let col = cmix(side, back, sst(-0.1, 0.7, up));
      if (part === 'neck' || part === 'jaw' || part === 'head') col = cmix(col, throat, sst(-0.1, -0.6, up) * (part === 'head' ? sst(0.5, 0.8, c.v) : 1));
      if (part === 'torso') col = cmix(col, throat, sst(-0.5, -0.9, up) * sst(0.7, 0.95, c.v) * 0.7);
      if (part === 'paw' || part.startsWith('leg') && c.v > 0.6) col = cmix(col, paw, 0.6);
      return cmix(col, back, 0.15 * n3(c.x * 60, c.y * 60, c.z * 60));
    },
  });
}
