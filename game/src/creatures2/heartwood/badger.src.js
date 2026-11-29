// Source model: the badger of the Heartwood, and the old grey one (as big as a cart, scaled up in the game).
import { makeQuad, hex, cmix, sst, n3, fbm } from '../common/quad.src.js';
export function make(old = false) {
  const grey = old ? hex('#b4b2aa') : hex('#8c8a82'), dark = old ? hex('#3a3834') : hex('#161412'), white = hex('#ece8e0');
  return makeQuad({
    name: old ? 'The old grey badger' : 'Badger', len: 0.42, sh: 0.2, hip: 0.215, w: 0.1, chestUp: 0.15,
    body: [[0, 0.06, 0.05], [0.15, 0.14, 0.11], [0.45, 0.16, 0.13], [0.75, 0.14, 0.12], [1, 0.09, 0.09]].map(([v, a, b]) => [v, a * (old ? 1.12 : 1), b * (old ? 1.12 : 1)]), tornEar: old,
    bodyShape: (v, th) => 1 - 0.1 * Math.max(0, Math.sin(th)) ** 2 * 0 + 0.06 * Math.abs(Math.cos(th)) ** 3,
    neck: { len: 0.08, r0: 0.1, r1: 0.075, up: 0.05 }, head: { len: 0.19, r: 0.07, snout: 0.3, flat: 0.78, wide: 1.1, drop: 0.25, eye: 0.11, eyeY: 0.32, eyeZ: 0.46, cheek: 0.06, noseW: 0.42, noseH: 0.3 },
    ears: { r: 0.022, h: 0.018, x: 0.058, out: 0.7, back: 0.3 }, tail: { len: 0.14, r0: 0.04, r1: 0.02, droop: 0.5 },
    legF: { r: 0.034, paw: 0.07, knee: 0.5, ankle: 0.14 }, legB: { r: 0.034, paw: 0.08, knee: 0.5, ankle: 0.16 }, claw: old ? 0.055 : 0.04, clawCol: hex('#d8cfbf'),
    furKind: 'bristle', furLen: old ? 0.008 : 0.006, swatch: 'fur3', swS: 6, swK: 0.5, edge: 0.024, atlas: [1024, 1024], hiTris: 1.5e6, veinK: 14,
    paint: (c, part) => {
      if (part === 'nose') return hex('#141010');
      const up = c.N[1], grizzle = sst(0.2, 0.8, fbm(c.x * 140, c.y * 140, c.z * 140, 2) * 0.5 + 0.5);
      let col = cmix(dark, grey, sst(-0.2, 0.3, up)); col = cmix(col, cmix(grey, white, 0.6), grizzle * sst(0, 0.6, up) * 0.6);
      if (part.startsWith('leg') || part === 'paw') col = dark;
      if (part === 'head' || part === 'jaw' || part === 'ear') { // white face and cheeks, two black stripes over the top of the head through each eye to the ear
        const sideK = Math.abs(c.N[0]), stripe = sst(0.28, 0.48, sideK) * sst(-0.02, 0.16, up) * sst(0.78, 0.6, up) * (part === 'head' ? sst(0.96, 0.7, c.v) : 1);
        col = cmix(white, dark, stripe); if (part === 'jaw') col = dark; if (part === 'ear') col = cmix(dark, white, sst(0.6, 0.9, c.v));
        if (old && part === 'head') col = cmix(col, hex('#c8c4ba'), 0.55 * sst(0.7, 0.95, c.v)); // a grey muzzle
      }
      if (part === 'neck' && up < -0.2) col = dark;
      if (old) col = cmix(col, hex('#d8d4cc'), 0.25 * sst(0.4, 0.9, n3(c.x * 30, c.y * 30, c.z * 30)));
      return col;
    },
    extra: old ? (({ P }) => []) : undefined,
  });
}
