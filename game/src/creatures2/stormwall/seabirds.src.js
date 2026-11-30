// Source models (slip creatures5): the Stormwall's birds on the slip's bird kit (common/bird5.src.js).
//   gull:   a herring gull: white, a pale grey mantle, black wing tips with white spots, a yellow bill with a red spot,
//           pink webbed feet, a pale eye with an orange ring
//   puffin: stout, black above and white below, a grey face, the deep striped bill (red, yellow, blue-grey), orange feet
//   eagle:  a white-tailed sea eagle: broad fingered wings, brown with pale-edged feathers, a pale head, a white wedge tail,
//           a great yellow hooked bill, yellow feet and black talons, feathered thighs
import { makeBird, hex, cmix, cmul, sst, n3, fbm } from '../common/bird5.src.js';
const { sin, abs, max } = Math;

export function make(kind = 'gull') {
  if (kind === 'puffin') return makeBird({
    name: 'Puffin', L: 0.3, standH: 0.07, atlas: [1024, 1024], edge: 0.0032, hiTris: 1.3e6,
    body: { rx: 0.055, ry: 0.066, len: 0.15, pot: 0.12, back: 0.03 },
    neck: { len: 0.02, r: 0.032, up: 1.3 }, head: { r: 0.038, flat: 0.95, wide: 0.92, eyeX: 0.62, eyeY: 0.18, eyeZ: 0.45 },
    bill: { len: 0.04, depth: 0.038, width: 0.012, hook: 0.08, kind: 'puffin' },
    wing: { half: 0.25, chord: 0.07, tip: 0.8, arm: 0.36, tipChord: 0.3 }, tail: { len: 0.05, w: 0.032, kind: 'fan' },
    leg: { tibia: 0.03, tarsus: 0.028, r: 0.0045, feet: 'webbed', toe: 0.034, claw: 0.006 },
    eye: { r: 0.0048, iris: '#2a1e18', ring: '#c8402a', fwd: 0.3 },
    paint: (c, part) => {
      if (part === 'bill') { if (c.lower) return cmix(hex('#d84a20'), hex('#e8c040'), sst(0.0, 0.25, 1 - c.v) * 0.6); const v = c.v; return v > 0.42 ? cmix(hex('#d8401c'), hex('#e85a2a'), n3((c.x || 0) * 300, (c.y || 0) * 300, 0) * 0.5 + 0.5) : v > 0.3 ? hex('#e8c040') : hex('#6a7a8a'); }
      if (part === 'foot' || part === 'leg' && !c.upper) return hex('#e86a28');
      if (part === 'claw') return hex('#2a2420');
      const N = c.N || [0, 1, 0], ink = hex('#121216'), white = hex('#f2f0ea'), faceG = hex('#d8d6d0');
      let col = cmix(white, ink, sst(-0.15, 0.25, N[1] - 0.5 * N[2] * (part === 'body' ? 1 : 0)));
      if (part === 'head') { col = cmix(faceG, ink, sst(0.2, 0.55, N[1]) + sst(0.4, 0.1, c.v)); col = cmix(col, ink, sst(-0.4, -0.7, N[1]) * 0.8); }
      if (part === 'neck') col = cmix(ink, white, sst(0.3, 0.8, N[2] - N[1]) * 0.0);
      if (part === 'wing' || part === 'tail') col = ink;
      if (part === 'leg' && c.upper) col = white;
      return col;
    },
  });
  if (kind === 'eagle') return makeBird({
    name: 'Sea eagle', L: 0.86, standH: 0.24, atlas: [1024, 1024], edge: 0.0105, hiTris: 1.6e6,
    body: { rx: 0.1, ry: 0.11, len: 0.36, pot: 0.06, back: 0.06 },
    neck: { len: 0.07, r: 0.05, up: 0.85 }, hackles: true, head: { r: 0.058, flat: 0.84, wide: 0.88, eyeX: 0.62, eyeY: 0.22, eyeZ: 0.46 },
    bill: { len: 0.072, depth: 0.04, width: 0.026, hook: 0.9, kind: 'eagle', cere: true },
    wing: { half: 1.05, chord: 0.34, tip: 0.25, fingers: true, arm: 0.38, tipChord: 0.42 }, tail: { len: 0.27, w: 0.12, kind: 'wedge' },
    leg: { tibia: 0.11, tarsus: 0.09, r: 0.013, feet: 'talon', toe: 0.06, claw: 0.042, feather: false },
    eye: { r: 0.0095, iris: '#e8c03a', fwd: 0.55 },
    paint: (c, part) => {
      if (part === 'bill' || part === 'cere') return cmix(hex('#e8c040'), hex('#c89a28'), sst(0.6, 1, c.v || 0) * 0.5);
      if (part === 'foot' || part === 'leg' && !c.upper) return hex('#e0b830');
      if (part === 'claw') return hex('#141210');
      const N = c.N || [0, 1, 0], brown = hex('#5a4230'), dark = hex('#3a2a1e'), pale = hex('#c8b08a'), white = hex('#f0ece4');
      const edge = sst(0.45, 0.9, abs(sin(c.l * 70 + n3(c.x * 30, c.y * 30, c.z * 30) * 2))) * 0.5; // pale-edged feathers
      let col = cmix(brown, pale, edge * 0.6); col = cmix(col, dark, sst(-0.2, -0.8, N[1]) * 0.4);
      if (part === 'head' || part === 'neck') col = cmix(pale, cmix(pale, brown, 0.5), sst(0.3, 0.0, c.v) * (part === 'neck' ? 1 : 0.5));
      if (part === 'wing') col = cmix(col, dark, sst(0.55, 0.85, c.v) * 0.85 + (c.trail || 0) * 0.3);
      if (part === 'tail') col = white;
      if (part === 'leg' && c.upper) col = cmix(brown, dark, 0.4);
      return col;
    },
  });
  return makeBird({
    name: 'Gull', L: 0.6, standH: 0.15, atlas: [1024, 1024], edge: 0.0064, hiTris: 1.4e6,
    body: { rx: 0.068, ry: 0.074, len: 0.26, pot: 0.08, back: 0.05 },
    neck: { len: 0.06, r: 0.033, up: 0.95 }, head: { r: 0.042, flat: 0.86, wide: 0.84, eyeX: 0.66, eyeY: 0.22, eyeZ: 0.42 },
    bill: { len: 0.058, depth: 0.018, width: 0.012, hook: 0.25, kind: 'gull' },
    wing: { half: 0.66, chord: 0.16, tip: 0.95, arm: 0.38, tipChord: 0.2 }, tail: { len: 0.15, w: 0.065, kind: 'square' },
    leg: { tibia: 0.07, tarsus: 0.062, r: 0.0042, feet: 'webbed', toe: 0.046, claw: 0.007 },
    eye: { r: 0.0062, iris: '#e8dc90', ring: '#e8962a', fwd: 0.35 },
    paint: (c, part) => {
      if (part === 'bill') { const spot = c.lower ? sst(0.0, 0.08, 1 - abs(c.v - 0.78) * 6) : 0; return cmix(cmix(hex('#e8c030'), hex('#f0d860'), 0.3), hex('#d02018'), spot); }
      if (part === 'foot' || part === 'leg' && !c.upper) return hex('#d8a098');
      if (part === 'claw') return hex('#2a2626');
      const N = c.N || [0, 1, 0], white = hex('#f4f4f0'), mantle = hex('#a4b0ba'), ink = hex('#16161a');
      let col = white;
      if (part === 'body') col = cmix(white, mantle, sst(0.45, 0.8, N[1]) * sst(-0.25, 0.05, -c.v + 0.5 + 0.0));
      if (part === 'wing') { col = cmix(mantle, white, (c.trail || 0) * 0.5 * sst(0.75, 0.6, c.v)); const tipB = sst(0.72, 0.8, c.v); col = cmix(col, ink, tipB); col = cmix(col, white, tipB * (sst(0.95, 0.97, c.v) + sst(0.05, 0.0, abs(c.v - 0.88)) * sst(-0.3, -0.7, cos2(c)))); }
      if (part === 'tail') col = white;
      return col;
    },
  });
}
const cos2 = c => Math.cos(c.th || 0);
