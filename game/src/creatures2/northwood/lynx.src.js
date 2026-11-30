// Source model: the lynx of Northwood (slip creatures5). A big grey-tawny cat of the dark pines: long legs (the hind
// ones longer), broad soft paws, a short black-tipped tail, black ear tufts, a pale ruff of cheek fur barred with black,
// dark spots. Built on the slip's four-legged kit (common/body5.src.js); brush strokes from Chris's Wickstoat.
import { makeBody, hex, cmix, cmul, sst, n3, fbm, cell2, loft, blob, table, add, mul, norm } from '../common/body5.src.js';
import { swk } from '../common/paint.js';
import { cell3 } from '../common/noise.js';
const { sin, cos, PI, abs, max } = Math;

export function make() {
  const coat = hex('#9c876a'), back = hex('#7c6a54'), pale = hex('#ece2d2'), spot = hex('#3a2c20'), black = hex('#16100c'), rose = hex('#b49a78'), grey = hex('#8a8478');
  const spots = (c, k = 1) => { const K = 26 * k, w = 0.08 * n3(c.x * 50, c.y * 50, c.z * 50), ce = cell3(c.x * K + 3 + w, c.y * K * 1.1, c.z * K * 0.85), r = 0.2 + 0.14 * ce.id; return sst(r + 0.07, r - 0.05, ce.d1 + w) * sst(0.25, 0.5, ce.id); };
  const S = {
    name: 'Lynx', atlas: [1024, 1024], edge: 0.0115, hiTris: 1.6e6, veinK: 14, aoDist: 0.22, cavK: 0.12,
    torso: { zs: [-0.38, -0.32, -0.22, -0.08, 0.06, 0.18, 0.28, 0.35, 0.40], top: [0.55, 0.61, 0.635, 0.625, 0.61, 0.615, 0.62, 0.59, 0.52], bot: [0.47, 0.43, 0.42, 0.43, 0.40, 0.355, 0.345, 0.37, 0.44],
      hw: [0.07, 0.10, 0.108, 0.1, 0.11, 0.118, 0.112, 0.092, 0.06], n: 2.2, keel: 0.05, belly: 0.03, haunch: 0.1, shoulder: 0.07, withers: 0.006 },
    neck: { pts: [[0.5, 0.29], [0.56, 0.37], [0.61, 0.43], [0.645, 0.47], [0.67, 0.5]], rad: [[0, 0.1, 0.12], [0.3, 0.088, 0.1], [0.7, 0.074, 0.08], [1, 0.066, 0.07]], hairK: 0.8, dewlap: 0.014 },
    head: { at: [0.69, 0.5], dir: [-0.22, 1], len: 0.15, rad: [[0, 0.058, 0.062], [0.12, 0.072, 0.07], [0.3, 0.08, 0.07], [0.48, 0.072, 0.06], [0.64, 0.056, 0.048], [0.8, 0.046, 0.04], [0.93, 0.038, 0.034], [1, 0.026, 0.026]],
      cheek: 0.16, bridge: 0.05, brow: 0.06, orbit: 0.05, whiskerPad: 0.14, lip: 0.004, jaw: 0.7, arch: 0.05, hairK: 0.7,
      eye: { v: 0.46, th: 0.55, r: 0.0158, fwd: 1.1, iris: '#b4902e', pupil: 'round' }, nose: 'cat' },
    ears: { at: [0.043, 0.738, 0.512], dir: [0.3, 1, -0.18], open: [0.3, 0.05, 1], L: 0.072, W: 0.034, tip: 0.9, cup: 0.5 },
    legF: { pts: [[0.045, 0.5, 0.25], [0.066, 0.46, 0.29], [0.078, 0.34, 0.25], [0.076, 0.12, 0.27], [0.075, 0.06, 0.285], [0.075, 0.04, 0.3]], joints: [1, 2, 3],
      r: [[0.035, 0.07], [0.042, 0.064], [0.045, 0.052], [0.03, 0.032], [0.03, 0.03], [0.032, 0.026]] },
    legB: { pts: [[0.05, 0.53, -0.25], [0.072, 0.49, -0.24], [0.088, 0.36, -0.15], [0.08, 0.165, -0.33], [0.075, 0.07, -0.29], [0.075, 0.04, -0.27]], joints: [1, 2, 3], hock: 0.012,
      r: [[0.045, 0.1], [0.052, 0.095], [0.046, 0.062], [0.025, 0.036], [0.027, 0.028], [0.029, 0.024]] },
    foot: { kind: 'paw', r: 0.038, L: 0.078, h: 0.7, lobes: 0.09, hairK: 1.6 },
    tail: { pts: [[0, 0.58, -0.33], [0, 0.585, -0.38], [0, 0.565, -0.44], [0, 0.525, -0.5], [0, 0.485, -0.54]], rad: [[0, 0.036, 0.036], [0.3, 0.033, 0.031], [0.8, 0.029, 0.027], [1, 0.015, 0.015]], kind: 'fur', hairK: 2.2, ends: [0, 0.25] },
    hair: { len: 0.0042, kind: 'soft', strokes: 'fur2', s: 9, k: 0.34 },
    paint: (c, part) => {
      if (part === 'nose') return cmix(hex('#4a3430'), hex('#7a5a50'), 0.3);
      if (part === 'lid') return black;
      if (part === 'claw') return hex('#d8ccb8');
      const up = c.N[1], g = fbm(c.x * 30, c.y * 30, c.z * 30, 3);
      let col = cmix(coat, back, sst(0.2, 0.9, up) * 0.7);
      col = cmix(col, grey, 0.3 * sst(0.0, 0.8, fbm(c.x * 6, c.y * 6, c.z * 6, 2)));
      col = cmix(col, pale, sst(-0.2, -0.75, up) * (part === 'torso' || part === 'neck' || part === 'jaw' ? 1 : 0.55));
      col = cmix(col, rose, 0.22 * sst(0.2, 0.8, g));
      if (part === 'torso' || part === 'legF' || part === 'legB' || part === 'neck') col = cmix(col, spot, spots(c, part.startsWith('leg') ? 1.6 : 1) * (part === 'neck' ? 0.45 : 0.8) * sst(-0.75, -0.15, up + 0.25));
      if (part === 'head') { // a pale muzzle and chin, a black line up from each eye, black dots on the whisker bed
        const v = c.v; col = cmix(col, pale, sst(0.68, 0.86, v) * sst(0.6, -0.2, c.sn) * 0.85 + sst(-0.3, -0.75, c.sn) * 0.6);
        col = cmix(col, pale, sst(0.3, 0.42, v) * sst(0.5, 0.42, v) * sst(0.2, 0.6, abs(c.cs)) * 0.5);
        col = cmix(col, black, sst(0.01, 0.003, abs(abs(c.x) - 0.022 - (c.y - 0.83) * 0.25)) * sst(0.15, 0.3, v) * sst(0.44, 0.34, v) * sst(0.2, 0.6, c.sn));
        col = cmix(col, black, sst(0.5, 0.9, spots(c, 5)) * sst(0.8, 0.88, v) * sst(0.3, -0.2, c.sn) * 0.6);
      }
      if (part === 'jaw') col = cmix(col, pale, 0.8);
      if (part === 'ear') col = cmix(cmix(col, black, sst(-0.2, 0.3, -c.sn) * 0.75 + sst(0.72, 0.92, c.v) * 0.95), pale, sst(0.2, 0.6, c.sn) * sst(0.3, 0.6, c.v) * 0.6);
      if (part === 'tail') col = cmix(cmix(cmix(coat, back, 0.4), pale, sst(-0.2, -0.8, c.N[1]) * 0.7), black, sst(0.62, 0.75, c.v));
      if (part === 'paw') col = cmix(cmix(coat, back, 0.3), spot, spots(c, 2.2) * 0.3);
      return col;
    },
    extra: ({ HJ, hp, hAx, hair }) => {
      const out = [];
      for (const s of [1, -1]) {
        // the ear tufts: a few long black hairs from each ear tip
        const et = add([s * 0.043, 0.738, 0.512], mul(norm([s * 0.3, 1, -0.18]), 0.072));
        for (let k = 0; k < 4; k++) out.push(loft({ name: `tuft${s}_${k}`, path: [add(et, [s * 0.002 * k, -0.012, 0.002 * (k - 1.5)]), add(et, [s * 0.003 * k, 0.016, 0.003 * (k - 1.5)]), add(et, [s * (0.005 * k + 0.002), 0.04 - 0.005 * k, -0.006 + 0.004 * (k - 1.5)])], rad: table([[0, 0.0024], [0.6, 0.0013], [1, 0.0003]]), lo: [5, 8], mat: 'horn', bind: s > 0 ? 'ear_l' : 'ear_r', noShadow: true, paint: () => black, veins: false }));
        // whiskers from the whisker bed
        const wb = hp(0.86);
        for (let k = 0; k < 5; k++) { const b0 = add(wb, [s * 0.022, -0.012 - k * 0.004, -0.004]), L2 = 0.07 * (0.75 + 0.25 * sin(k * 2.1)); out.push(loft({ name: `wh${s}_${k}`, path: [b0, add(b0, [s * L2 * 0.6, -L2 * 0.05 * k, L2 * 0.12]), add(b0, [s * L2, -L2 * (0.12 + 0.06 * k), -L2 * 0.12])], rad: table([[0, 0.0008], [1, 0.0002]]), lo: [4, 6], mat: 'horn', bind: 'head', noShadow: true, paint: () => hex('#eee6da'), veins: false })); }
      }
      // the ruff: a collar of long fur from cheek to cheek under the chin, tawny-grey with two black bars down it
      out.push(loft({ name: 'ruff', path: [[0.062, 0.7, 0.51], [0.07, 0.655, 0.53], [0.045, 0.612, 0.555], [0, 0.598, 0.565], [-0.045, 0.612, 0.555], [-0.07, 0.655, 0.53], [-0.062, 0.7, 0.51]], side: [0, 0, 1],
        rad: table([[0, 0.005, 0.008], [0.12, 0.012, 0.022], [0.35, 0.015, 0.03], [0.5, 0.013, 0.024], [0.65, 0.015, 0.03], [0.88, 0.012, 0.022], [1, 0.005, 0.008]]), ends: [0.06, 0.06],
        off: (v, th) => [0, -0.012 * max(0, -sin(th)), 0], bind: [['head', 0], ['neck1', 0.5], ['head', 1]], blend: 0.3, lo: [16, 30],
        detail: c => hair(c, 0.008) + 0.0022 * sin(c.a * 160 + 5 * n3(c.x * 40, c.y * 40, c.z * 40)) * sst(0.0, 0.6, -c.N[1] + 0.3),
        paint: c => { let col = cmix(hex('#b8a68a'), pale, 0.2 + 0.35 * sst(0.0, -0.8, c.N[1])); const d = abs(abs(c.x) - 0.05 - 0.15 * (0.68 - c.y)); col = cmix(col, black, sst(0.008, 0.002, d) * sst(0.0, 0.4, c.N[2] + 0.2) * 0.85); return cmul(col, swk('fur2', c.a * 9, c.l * 6, 0.4)); } }));
      return out;
    },
  };
  return makeBody(S);
}
