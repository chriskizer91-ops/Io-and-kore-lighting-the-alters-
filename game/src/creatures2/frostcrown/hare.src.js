// Source model: the snow hare of Frostcrown Peaks (white winter coat, black ear tips, long hind feet), and its recolour,
// the jackrabbit of the Red Mesas (agouti grey-brown, the long black-tipped ears of the desert, a black-topped tail).
// The four-legged kit (common/quad.src.js); bones follow the quad plan in common/anim.js.
import { quietNeck } from '../common/reshape8.src.js';
import { makeQuad, hex, cmix, sst, n3, fbm, clamp } from '../common/quad.src.js';
export function make(kind = 'snow') {
  const J = kind === 'jack';
  const C = J ? { back: hex('#8a7458'), side: hex('#a89070'), belly: hex('#e8dcc4'), tip: hex('#1a1410'), earIn: hex('#d8b8a0'), eyeRing: hex('#d8c8a8'), tail: hex('#e8e0d0'), tailTop: hex('#1e1812') }
    : { back: hex('#f2f0ea'), side: hex('#ece8e0'), belly: hex('#f8f6f2'), tip: hex('#16120e'), earIn: hex('#e8d0c8'), eyeRing: hex('#fbfaf6'), tail: hex('#ffffff'), tailTop: hex('#f4f2ee') };
  return quietNeck(makeQuad({
    name: J ? 'Jackrabbit' : 'Snow hare', len: 0.21, sh: 0.15, hip: 0.19, w: 0.045, chestUp: 0.3,
    body: [[0, 0.055, 0.06], [0.15, 0.085, 0.09], [0.4, 0.088, 0.1], [0.7, 0.07, 0.085], [1, 0.05, 0.06]],
    bodyShape: (v, th) => 1 + 0.12 * Math.max(0, Math.sin(th)) ** 2 * sst(0.4, 0.0, v), // the round rump
    neck: { len: 0.06, r0: 0.045, r1: 0.036, up: 0.75 }, head: { len: 0.088, r: 0.037, snout: 0.74, flat: 1.05, wide: 0.92, drop: 0.2, eye: 0.3, eyeX: 0.78, eyeY: 0.36, eyeZ: 0.24, cheek: 0.16, noseW: 0.3, noseH: 0.22 },
    ears: J ? { r: 0.03, h: 0.15, x: 0.02, out: 0.2, back: 0.45 } : { r: 0.022, h: 0.095, x: 0.02, out: 0.2, back: 0.6 },
    tail: { len: 0.045, r0: 0.018, r1: 0.016, droop: -0.6, furK: 1.6 },
    legF: { r: 0.012, paw: 0.035, knee: 0.5, ankle: 0.12 }, legB: { r: 0.022, paw: 0.08, knee: 0.42, ankle: 0.2, plant: 1.1 }, whiskers: 0.055, claw: 0.008, clawCol: hex('#3a3430'),
    iris: J ? hex('#4a2a10') : hex('#3a2410'),
    furKind: 'sleek', furLen: J ? 0.0022 : 0.0032, swatch: 'fur2', swS: 14, swK: J ? 0.45 : 0.22, edge: 0.0058, atlas: [1024, 1024], hiTris: 1.3e6, veinK: 30, aoDist: 0.06,
    paint: (c, part) => {
      if (part === 'nose') return J ? hex('#6a4a3a') : hex('#b89088');
      const up = c.N[1];
      let col = cmix(C.side, C.back, sst(-0.1, 0.7, up));
      if (J) col = cmix(col, cmix(C.back, hex('#3a3026'), 0.5), sst(0.35, 0.85, fbm(c.x * 120, c.y * 120, c.z * 120, 3) * 0.5 + 0.5) * 0.55 * sst(0.0, 0.6, up)); // agouti ticking
      col = cmix(col, C.belly, sst(-0.2, -0.75, up) * (part === 'torso' || part === 'neck' || part === 'jaw' ? 1 : 0.6));
      if (part === 'ear') { col = cmix(col, C.earIn, sst(0.3, -0.6, Math.cos(c.th)) * sst(0.1, 0.4, c.v) * 0.7); col = cmix(col, C.tip, sst(J ? 0.78 : 0.8, J ? 0.9 : 0.9, c.v)); }
      if (part === 'head') { const ex = Math.hypot(Math.abs(c.x) - 0.026, c.y - 0.0) ; void ex; col = cmix(col, C.eyeRing, 0.3 * sst(0.25, 0.45, c.v) * sst(0.65, 0.4, c.v)); }
      if (part === 'tail' || part === 'tuft') col = cmix(C.tail, C.tailTop, sst(0.2, 0.8, up));
      if (part === 'paw' || part.startsWith('leg') && c.v > 0.7) col = cmix(col, J ? hex('#c8b498') : hex('#f6f2ea'), 0.6);
      return cmix(col, J ? C.back : hex('#d8d6d4'), 0.1 * n3(c.x * 50, c.y * 50, c.z * 50));
    },
    tuft: true,
  }));
}
