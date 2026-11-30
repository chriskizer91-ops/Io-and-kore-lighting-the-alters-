// Source models (slip creatures5), one horse body on the slip's four-legged kit (common/body5.src.js):
//   horse: the wild horse of Harvest Downs: a dun pony of the downs with the old wild marks (a black stripe down the
//          back, a dark mane and tail, faint bars on the legs, a pale muzzle)
//   mare:  the Chalk Mare, the great beast of Harvest Downs: the same body, chalk-white, dappled with flint-grey, a long
//          silver mane and tail (the hill figure on the highest down is cut in her shape; the game scales her up)
// One rounded hoof on each foot, the wall sloping, a band of hair over it. Horizontal pupils, as horses have.
// Brush strokes from Chris's Rot-Stag (short and long strokes).
import { makeBody, hex, cmix, cmul, sst, n3, fbm, cell2, loft, blob, table, add, sub, mul, norm } from '../common/body5.src.js';
import { cell3 } from '../common/noise.js';
const { sin, cos, PI, abs, max, min, pow } = Math;

const COATS = {
  horse: { back: '#8a6a44', side: '#a07c52', belly: '#c8b08a', leg: '#3a2a1e', legLo: '#1e1610', face: '#946e48', muzzle: '#d2bc98', mane: '#1e1610', maneLo: '#3a2a1e', stripe: '#2a1e14', hoof: '#2a2420', bars: '#4a3422' },
  mare: { back: '#e8e6de', side: '#eeece6', belly: '#f4f2ec', leg: '#d8d6ce', legLo: '#b0aea6', face: '#ecebe4', muzzle: '#7a7670', mane: '#e4e6ea', maneLo: '#b8bcc4', stripe: '#c8c6be', hoof: '#6a6660', bars: '#c8c6be', dapple: '#9a9890' },
};

export function make(kind = 'horse') {
  const C = Object.fromEntries(Object.entries(COATS[kind]).map(([k, v]) => [k, hex(v)]));
  const mare = kind === 'mare';
  const S = {
    name: mare ? 'The Chalk Mare' : 'Wild horse',
    atlas: mare ? [2048, 2048] : [1024, 1024], edge: mare ? 0.0185 : 0.0215, hiTris: mare ? 3.4e6 : 1.8e6, veinK: 6, aoDist: 0.6, cavK: 0.1,
    torso: { zs: [-0.78, -0.70, -0.55, -0.35, -0.10, 0.15, 0.38, 0.55, 0.68, 0.76], top: [1.28, 1.39, 1.43, 1.41, 1.38, 1.39, 1.43, 1.46, 1.37, 1.2], bot: [1.06, 0.98, 0.9, 0.86, 0.82, 0.8, 0.81, 0.86, 0.96, 1.06],
      hw: [0.15, 0.21, 0.245, 0.25, 0.27, 0.27, 0.25, 0.215, 0.17, 0.1], n: 2.4, keel: 0.18, belly: 0.06, haunch: 0.16, shoulder: 0.1, withers: 0.03, zHip: -0.5, zChest: 0.45 },
    neck: { pts: [[1.12, 0.6], [1.28, 0.74], [1.46, 0.86], [1.62, 0.96], [1.74, 1.04]], rad: [[0, 0.19, 0.3], [0.25, 0.15, 0.26], [0.55, 0.115, 0.2], [0.85, 0.09, 0.15], [1, 0.08, 0.13]], hairK: 0.3, dewlap: 0.01, lo: [40, 34] },
    head: { at: [1.8, 1.08], dir: [-0.86, 0.52], len: 0.6, rad: [[0, 0.075, 0.09], [0.12, 0.095, 0.115], [0.28, 0.1, 0.125], [0.45, 0.078, 0.095], [0.62, 0.064, 0.078], [0.8, 0.06, 0.072], [0.93, 0.064, 0.074], [1, 0.05, 0.055]],
      cheek: 0.22, bridge: 0.04, brow: 0.04, orbit: 0.08, lip: 0.012, jaw: 0.7, arch: 0.02, hairK: 0.5, ends: [0.08, 0.12],
      eye: { v: 0.22, th: 0.32, r: 0.025, fwd: 0.25, iris: '#2a1a10', pupil: 'bar' }, nose: 'horse' },
    ears: { at: [0.065, 1.885, 1.07], dir: [0.22, 1, 0.08], open: [0.3, 0.0, 1], L: 0.15, W: 0.048, tip: 0.85, cup: 0.6 },
    legF: { pts: [[0.09, 1.12, 0.52], [0.13, 1.03, 0.6], [0.15, 0.84, 0.48], [0.168, 0.66, 0.5], [0.165, 0.48, 0.52], [0.165, 0.42, 0.52], [0.165, 0.27, 0.525], [0.165, 0.2, 0.53], [0.165, 0.13, 0.555], [0.165, 0.085, 0.57]], joints: [1, 2, 4],
      r: [[0.07, 0.14], [0.075, 0.12], [0.075, 0.095], [0.062, 0.072], [0.05, 0.06], [0.04, 0.048], [0.032, 0.043], [0.04, 0.054], [0.035, 0.041], [0.042, 0.042]] },
    legB: { pts: [[0.09, 1.22, -0.5], [0.13, 1.13, -0.48], [0.16, 0.9, -0.31], [0.17, 0.72, -0.48], [0.17, 0.55, -0.6], [0.165, 0.46, -0.58], [0.165, 0.3, -0.56], [0.165, 0.2, -0.54], [0.165, 0.13, -0.515], [0.165, 0.085, -0.5]], joints: [1, 2, 4], hock: 0.035,
      r: [[0.08, 0.2], [0.09, 0.19], [0.08, 0.14], [0.065, 0.105], [0.05, 0.075], [0.04, 0.05], [0.033, 0.045], [0.04, 0.054], [0.035, 0.041], [0.042, 0.042]] },
    foot: { kind: 'hoof1', r: 0.05, L: 0.08 },
    tail: { pts: [[0, 1.33, -0.73], [0, 1.31, -0.81], [0, 1.18, -0.88], [0, 0.98, -0.91], [0, 0.72, -0.9]], rad: [[0, 0.06, 0.06], [0.15, 0.075, 0.06], [0.4, 0.095, 0.06], [0.8, 0.1, 0.05], [1, 0.03, 0.02]], kind: 'plume', hair: 1, ends: [0, 0.12], lo: [28, 30] },
    hair: { len: 0.0028, kind: 'sleek', strokes: 'fur3', s: 5, k: 0.3 },
    paint: (c, part) => {
      if (part === 'nose') return C.muzzle;
      if (part === 'lid') return hex('#1a1410');
      if (part === 'hoof' || part === 'claw') return C.hoof;
      const up = c.N[1], g = fbm(c.x * 8, c.y * 8, c.z * 8, 3);
      let col = cmix(C.side, C.back, sst(0.2, 0.95, up));
      col = cmix(col, C.belly, sst(-0.2, -0.8, up) * (part === 'torso' ? 0.9 : 0.5));
      if (part === 'torso' || part === 'neck') col = cmix(col, C.stripe, sst(0.9, 0.98, up) * sst(0.035, 0.0, abs(c.x)) * (mare ? 0.25 : 0.85)); // the dorsal stripe
      if (part === 'legF' || part === 'legB' || part === 'coronet') { col = cmix(col, C.leg, sst(0.75, 0.5, c.y)); col = cmix(col, C.legLo, sst(0.4, 0.18, c.y));
        if (!mare) col = cmix(col, C.bars, sst(0.6, 0.9, sin(c.y * 70 + n3(c.x * 20, c.y * 20, c.z * 20)) * 0.5 + 0.5) * sst(0.55, 0.75, c.y) * sst(0.95, 0.8, c.y) * 0.3); }
      if (part === 'head' || part === 'jaw') { col = cmix(C.face, C.muzzle, sst(0.78, 0.92, c.v)); if (mare) col = cmix(col, C.muzzle, sst(0.88, 0.98, c.v) * 0.8); }
      if (part === 'ear') col = cmix(cmix(C.face, C.mane, sst(0.75, 1.0, c.v) * (mare ? 0.2 : 0.8)), C.belly, sst(0.1, 0.6, c.sn) * 0.5);
      if (part === 'tail') col = cmix(C.mane, C.maneLo, sst(0.2, 0.9, c.v) * 0.6);
      if (mare && part !== 'tail') { // the dapples: soft grey rings on the body and haunches, fading down the legs
        const w = 0.25 * n3(c.x * 5, c.y * 5, c.z * 5), ce = cell3(c.x * 7 + w, c.y * 7, c.z * 7 - w), ring = sst(0.3, 0.05, abs(ce.d1 - 0.45 - 0.08 * ce.id)) * (0.6 + 0.4 * n3(c.x * 20, c.y * 20, c.z * 20));
        col = cmix(col, C.dapple, ring * (part === 'torso' ? 0.34 : part === 'neck' ? 0.24 : part.startsWith('leg') ? 0.18 * sst(0.5, 0.9, c.y) : 0.08));
      }
      col = cmix(col, cmul(col, mare ? 0.94 : 0.85), sst(0.1, 0.8, g) * 0.4);
      return col;
    },
    extra: ({ hp, hAx, hair, longStrokes }) => {
      const out = [];
      // the mane: a curtain of long hair down the left side of the crest, from the poll to the withers (the Mare's longer)
      const crest = [[0.0, 1.9, 1.03], [0.02, 1.82, 0.97], [0.03, 1.72, 0.89], [0.035, 1.6, 0.8], [0.035, 1.5, 0.71], [0.03, 1.44, 0.6], [0.02, 1.42, 0.52]];
      const hang = mare ? 0.17 : 0.11;
      out.push(loft({ name: 'mane', path: crest, side: [1, 0, 0], mir: 1, lo: [12, 44],
        rad: v => { const r = table([[0, 0.022, 0.04], [0.15, 0.028, hang * 0.7], [0.5, 0.03, hang], [0.85, 0.026, hang * 0.85], [1, 0.012, 0.04]])(v); return r; }, ends: [0.05, 0.08],
        off: (v, th) => [0.05 + 0.025 * max(0, cos(th)) * sst(0.0, 0.6, -sin(th)), hang * 0.75 * sst(0.0, 0.15, v) * sst(1.0, 0.85, v), 0],
        shape: (v, th) => 1 + 0.1 * sin(v * 60 + 2 * sin(v * 13)) * max(0, sin(th)) ** 2,
        bind: [['head', 0], ['neck1', 0.2], ['neck0', 0.55], ['chest', 0.95]], blend: 0.12,
        detail: c => 0.0025 * sin(c.l * 700 + 8 * n3(c.x * 14, c.y * 30, c.z * 14)) + 0.003 * n3(c.l * 160, c.a * 8, 3) + 0.003 * (longStrokes(c, 3, 1) - 1),
        paint: c => cmul(cmix(C.mane, C.maneLo, sst(-0.6, 0.6, c.sn) * 0.5 + 0.2 * n3(c.x * 30, c.y * 30, c.z * 30)), longStrokes(c, 3, 0.5)) }));
      // the forelock between the ears, down the forehead
      const fl0 = add(hp(0.0), [0, 0.06, 0.02]);
      out.push(loft({ name: 'forelock', path: [fl0, add(fl0, mul(hAx, 0.08)), add(fl0, add(mul(hAx, 0.17), [0, 0, 0.02]))], side: [1, 0, 0], rad: table([[0, 0.03, 0.012], [0.5, 0.035, 0.014], [1, 0.012, 0.006]]), ends: [0.1, 0.2], bind: 'head', lo: [10, 10],
        detail: c => 0.003 * sin(c.a * 260 + 4 * n3(c.x * 40, c.y * 40, c.z * 40)), paint: c => cmul(C.mane, longStrokes(c, 3, 0.5)) }));
      return out;
    },
  };
  return makeBody(S);
}
