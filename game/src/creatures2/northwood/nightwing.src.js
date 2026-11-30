// Source model (slip creatures5): Nightwing, the great owl of Northwood (the great beast), on the slip's bird kit
// (common/bird5.src.js). A great grey owl: a huge round head with a grey facial disc of dark rings round small yellow
// eyes, a white bow under the bill, grey barred and streaked plumage, broad round wings, feathered legs, black talons.
// Built at owl size (about 0.7 m long); the game scales her up until her wings are wider than the great altar's arch.
import { makeBird, hex, cmix, cmul, sst, n3, fbm, loft, blob, table, add, sub, mul, norm, feathers } from '../common/bird5.src.js';
const { sin, cos, PI, abs, max, hypot, atan2 } = Math;

export function make() {
  const grey = hex('#8c8c88'), dark = hex('#3e3e3c'), pale = hex('#cfcdc6'), white = hex('#f2f0ea');
  const streak = c => sst(0.55, 0.85, sin(c.x * 160 + n3(c.x * 30, c.y * 30, c.z * 30) * 3) * 0.5 + 0.5) * sst(0.35, 0.75, n3(c.x * 20, c.y * 70, c.z * 20) * 0.5 + 0.5);
  const bars = c => sst(0.6, 0.85, sin(c.l * 90 + n3(c.x * 20, c.y * 20, c.z * 20) * 2) * 0.5 + 0.5);
  let face = null; // the eye centres, to paint the rings of the disc round them
  return makeBird({
    name: 'Nightwing, the great owl', L: 0.68, standH: 0.11, atlas: [2048, 2048], edge: 0.0075, hiTris: 3.4e6, veinK: 20,
    body: { rx: 0.11, ry: 0.125, len: 0.28, pot: 0.1, back: 0.04 },
    neck: { len: 0.025, r: 0.075, up: 1.4 }, head: { r: 0.092, flat: 0.92, wide: 1.06, eyeX: 0.36, eyeY: 0.12, eyeZ: 0.95 },
    bill: { len: 0.028, depth: 0.022, width: 0.016, hook: 0.85, kind: 'eagle' },
    wing: { half: 0.76, chord: 0.3, tip: 0.15, arm: 0.38, tipChord: 0.55 }, tail: { len: 0.22, w: 0.115, kind: 'wedge' },
    leg: { tibia: 0.06, tarsus: 0.05, r: 0.014, feet: 'talon', toe: 0.04, claw: 0.026, feather: true },
    eye: { r: 0.0105, iris: '#e8c83a', fwd: 3.2 }, feather: 0.024,
    paint: (c, part) => {
      if (part === 'bill') return cmix(hex('#d8c050'), hex('#a88a30'), sst(0.5, 1, c.v || 0) * 0.5);
      if (part === 'foot') return cmix(pale, grey, 0.4);
      if (part === 'claw') return hex('#141210');
      const N = c.N || [0, 1, 0];
      let col = cmix(grey, pale, 0.25 * sst(-0.2, 0.6, n3(c.x * 15, c.y * 15, c.z * 15)));
      col = cmix(col, dark, streak(c) * 0.55);
      if (part === 'body') col = cmix(col, pale, sst(0.2, 0.8, N[2]) * sst(0.3, -0.3, N[1]) * 0.3);
      if (part === 'wing' || part === 'tail') col = cmix(cmix(grey, dark, 0.25), dark, bars(c) * 0.55 + (c.trail || 0) * 0.1);
      if (part === 'head' && face) { // the facial disc: concentric dark rings round each eye, a pale rim, the white bow under the bill
        const d = Math.min(hypot(c.x - face[0][0], c.y - face[0][1]), hypot(c.x - face[1][0], c.y - face[1][1])), front = sst(0.45, 0.75, N[2]);
        col = cmix(col, cmix(pale, grey, 0.4), front * 0.8);
        col = cmix(col, dark, front * sst(0.55, 0.9, sin(d * 330) * 0.5 + 0.5) * sst(0.075, 0.03, d) * 0.65);
        col = cmix(col, dark, front * sst(0.016, 0.008, d) * 0.6);
        col = cmix(col, white, front * sst(0.012, 0.0, abs(abs(c.x) - 0.022) - 0.0) * sst(0.012, 0.0, abs(c.y - face[0][1] + 0.045 + 0.4 * abs(c.x))) * 0.9);
        col = cmix(col, dark, sst(0.1, 0.4, N[2]) * sst(0.095, 0.08, d) * sst(0.062, 0.078, d) * 0.75); // the dark rim of the disc
      }
      return col;
    },
    extra: ({ hc }) => {
      face = [[0.092 * 0.36 * 1.0, hc[1] + 0.092 * 0.12], [-0.092 * 0.36, hc[1] + 0.092 * 0.12]];
      const out = [];
      return out;
    },
  });
}
