// Source models (slip creatures5): the corvids, one bird recoloured, on the slip's bird kit (common/bird5.src.js).
//   raven: Northwood's raven: big, a heavy arched bill, shaggy throat hackles, a wedge tail, black with a violet sheen
//   crow:  Harvest Downs' crow: smaller, a slimmer bill, a square-ended tail, a green-blue sheen
//   rook:  Harvest Downs' rook: the crow's size, a pointed bill with the bare grey-white face at its base, baggy thighs
import { makeBird, hex, cmix, cmul, sst, n3, fbm } from '../common/bird5.src.js';

export function make(kind = 'raven') {
  const k = { raven: 1, crow: 0.78, rook: 0.74 }[kind], raven = kind === 'raven', rook = kind === 'rook';
  const ink = hex('#121018'), sheen = raven ? hex('#3a2a5a') : rook ? hex('#3a2a52') : hex('#1e3446'), face = hex('#b8b2a8');
  return makeBird({
    name: { raven: 'Raven', crow: 'Crow', rook: 'Rook' }[kind], L: 0.62 * k, standH: 0.145 * k, atlas: [1024, 1024], edge: 0.0062 * k, hiTris: 1.4e6,
    body: { rx: 0.058 * k, ry: 0.066 * k, len: 0.24 * k, pot: 0.06, back: 0.06 },
    neck: { len: 0.05 * k, r: 0.03 * k, up: 1.0 }, hackles: raven,
    head: { r: 0.041 * k, flat: 0.86, wide: 0.84, eyeX: 0.66, eyeY: 0.2, eyeZ: 0.45 },
    bill: { len: (raven ? 0.078 : rook ? 0.062 : 0.056) * k, depth: (raven ? 0.028 : rook ? 0.018 : 0.02) * k, width: (raven ? 0.018 : 0.014) * k, hook: raven ? 0.25 : rook ? 0.02 : 0.12, kind: 'corvid' },
    wing: { half: (raven ? 0.6 : 0.52) * k, chord: 0.19 * k, tip: 0.45, fingers: true, arm: 0.36, tipChord: 0.38 },
    tail: { len: (raven ? 0.23 : 0.18) * k, w: 0.06 * k, kind: raven ? 'wedge' : 'square' },
    leg: { tibia: 0.07 * k, tarsus: 0.058 * k, r: 0.0062 * k, feet: 'perch', toe: 0.042 * k, claw: 0.012 * k, feather: rook },
    eye: { r: 0.0068 * k, iris: '#1c1612', fwd: 0.4 },
    paint: (c, part) => {
      if (part === 'bill') return rook && !c.lower && c.v < 0.45 ? cmix(face, hex('#3a3632'), sst(0.25, 0.45, c.v)) : cmix(hex('#0e0c10'), hex('#2a2830'), 0.3 + 0.3 * n3((c.x || 0) * 400, (c.y || 0) * 400, (c.z || 0) * 400));
      if (part === 'claw' || part === 'foot') return hex('#16141a');
      if (part === 'leg') return c.upper ? ink : hex('#18161c');
      const N = c.N || [0, 1, 0], g = sst(0.2, 0.95, N[1] * 0.6 + N[2] * 0.3 + 0.2 * n3(c.x * 60, c.y * 60, c.z * 60));
      let col = cmix(ink, sheen, g * 0.55);
      if (part === 'wing') col = cmix(col, cmul(ink, 1.3), (c.trail || 0) * 0.3);
      if (rook && part === 'head') col = cmix(col, face, sst(0.86, 0.96, c.v) * sst(-0.2, 0.3, N[2]) * 0.9); // the bare face at the bill's base
      return col;
    },
  });
}
