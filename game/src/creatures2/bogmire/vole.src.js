// Source model: the water vole of Bogmire Fen (round, chestnut, blunt-faced, ears lost in its fur).
import { makeQuad, hex, cmix, sst, n3 } from '../common/quad.src.js';
export function make() {
  const back = hex('#5a3e26'), side = hex('#7a5638'), belly = hex('#a6906c');
  return makeQuad({
    name: 'Water vole', len: 0.085, sh: 0.045, hip: 0.05, w: 0.026, chestUp: 0.25,
    body: [[0, 0.02, 0.02], [0.15, 0.042, 0.04], [0.45, 0.048, 0.046], [0.75, 0.042, 0.042], [1, 0.026, 0.028]],
    neck: { len: 0.02, r0: 0.032, r1: 0.028, up: 0.1 }, head: { len: 0.045, r: 0.027, snout: 0.62, flat: 0.88, wide: 1.05, drop: 0.12, eye: 0.15, eyeY: 0.35, eyeZ: 0.38, cheek: 0.2, noseW: 0.36 },
    ears: { r: 0.008, h: 0.005, x: 0.02, out: 0.6 }, tail: { len: 0.1, r0: 0.007, r1: 0.004, droop: 0.4, furK: 0.4 },
    legF: { r: 0.0065, paw: 0.013, knee: 0.5, ankle: 0.15 }, legB: { r: 0.008, paw: 0.02, knee: 0.5, ankle: 0.18 }, whiskers: 0.025, claw: 0.004, clawCol: hex('#c8b8a0'),
    furKind: 'fur', furLen: 0.0016, swatch: 'fur2', swS: 12, swK: 0.22, edge: 0.008, atlas: [1024, 512], hiTris: 1.2e6, veinK: 70, aoDist: 0.05,
    paint: (c, part) => {
      if (part === 'nose') return hex('#3a2622');
      const up = c.N[1]; let col = cmix(belly, side, sst(-0.6, -0.1, up)); col = cmix(col, back, sst(0.2, 0.8, up));
      if (part === 'tail') col = cmix(back, hex('#2e2218'), 0.4);
      return cmix(col, back, 0.2 * n3(c.x * 300, c.y * 300, c.z * 300));
    },
  });
}
