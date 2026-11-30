// Source models (slip creatures5) on the slip's four-legged kit (common/body5.src.js):
//   hare:  the brown hare of Harvest Downs: high hips, long hind feet flat on the ground, long black-tipped ears, big
//          amber eyes set on the sides, a split lip, a tail black above and white below; a ticked brown coat
//   mouse: the harvest mouse (they come in swarms): tiny, russet above, white below, round ears, a long gripping tail
// Brush strokes from Chris's Wickstoat (fur2).
import { makeBody, hex, cmix, cmul, sst, n3, fbm, cell2, loft, blob, table, add, mul, norm } from '../common/body5.src.js';
const { sin, cos, PI, abs, max } = Math;

export function make(kind = 'hare') {
  return kind === 'mouse' ? mouse() : hare();
}

function hare() {
  const coat = hex('#8a6a46'), tick = hex('#4a3624'), pale = hex('#ece4d6'), rust = hex('#a8784a'), black = hex('#141010'), grey = hex('#9a8a74');
  return makeBody({
    name: 'Brown hare', atlas: [1024, 1024], edge: 0.0056, hiTris: 1.4e6, veinK: 22, aoDist: 0.1, cavK: 0.12,
    torso: { zs: [-0.24, -0.2, -0.13, -0.04, 0.05, 0.13, 0.19, 0.23], top: [0.24, 0.3, 0.33, 0.335, 0.32, 0.305, 0.29, 0.255], bot: [0.165, 0.145, 0.135, 0.145, 0.15, 0.155, 0.165, 0.185],
      hw: [0.05, 0.075, 0.085, 0.08, 0.075, 0.07, 0.06, 0.04], n: 2.1, keel: 0.08, belly: 0.06, haunch: 0.12, shoulder: 0.05, withers: 0.0, zHip: -0.14, zChest: 0.14 },
    neck: { pts: [[0.22, 0.18], [0.26, 0.215], [0.298, 0.245], [0.328, 0.265], [0.348, 0.282]], rad: [[0, 0.045, 0.055], [0.4, 0.04, 0.045], [1, 0.036, 0.038]], hairK: 0.6, dewlap: 0.006 },
    head: { at: [0.365, 0.29], dir: [-0.6, 1], len: 0.11, rad: [[0, 0.032, 0.034], [0.12, 0.04, 0.042], [0.3, 0.045, 0.042], [0.48, 0.039, 0.036], [0.64, 0.031, 0.03], [0.8, 0.025, 0.025], [0.93, 0.021, 0.021], [1, 0.015, 0.015]],
      cheek: 0.1, bridge: 0.02, brow: 0.04, orbit: 0.12, lip: 0.003, jaw: 0.7, arch: 0.07, hairK: 0.6, whiskerPad: 0.08,
      eye: { v: 0.36, th: 0.3, r: 0.0108, fwd: 0.1, iris: '#c8902a', pupil: 'round' }, nose: 'hare' },
    ears: { at: [0.018, 0.392, 0.283], dir: [0.18, 1, -0.5], open: [0.35, 0.05, 1], L: 0.125, W: 0.024, tip: 0.35, cup: 0.65, lo: [14, 16] },
    legF: { pts: [[0.03, 0.22, 0.15], [0.042, 0.2, 0.175], [0.047, 0.13, 0.15], [0.043, 0.045, 0.168], [0.043, 0.017, 0.185]], joints: [1, 2, 3], r: [[0.024, 0.04], [0.025, 0.035], [0.018, 0.022], [0.012, 0.013], [0.013, 0.011]] },
    legB: { pts: [[0.04, 0.25, -0.15], [0.058, 0.225, -0.14], [0.07, 0.14, -0.065], [0.062, 0.05, -0.2], [0.06, 0.017, -0.145], [0.06, 0.013, -0.085]], joints: [1, 2, 3], hock: 0.004,
      r: [[0.03, 0.065], [0.042, 0.062], [0.03, 0.04], [0.012, 0.018], [0.013, 0.011], [0.012, 0.009]] },
    foot: { kind: 'paw', r: 0.0135, L: 0.03, backL: 1.5, backK: 1.1, h: 0.62, lobes: 0.05, claws: 0.007, hairK: 1.4 },
    tail: { pts: [[0, 0.235, -0.215], [0, 0.25, -0.24], [0, 0.265, -0.252], [0, 0.278, -0.258]], rad: [[0, 0.02, 0.02], [0.5, 0.022, 0.024], [1, 0.01, 0.012]], kind: 'fur', hairK: 2, ends: [0, 0.35] },
    hair: { len: 0.0026, kind: 'soft', strokes: 'fur2', s: 14, k: 0.38 },
    paint: (c, part) => {
      if (part === 'nose') return hex('#5a3a34');
      if (part === 'lid') return hex('#b8a080');
      if (part === 'claw') return hex('#3a3028');
      const up = c.N[1], g = fbm(c.x * 60, c.y * 60, c.z * 60, 3), tk = sst(0.2, 0.8, n3(c.x * 900, c.y * 900, c.z * 900) * 0.5 + 0.5);
      let col = cmix(coat, tick, tk * 0.45); col = cmix(col, grey, 0.25 * sst(0.2, 0.9, fbm(c.x * 10, c.y * 10, c.z * 10, 2)));
      col = cmix(col, pale, sst(-0.25, -0.8, up) * (part === 'torso' || part === 'jaw' ? 1 : 0.7));
      if (part === 'neck') col = cmix(col, rust, sst(0.1, 0.8, up) * 0.6);
      if (part === 'legF' || part === 'legB' || part === 'paw') col = cmix(col, rust, 0.35);
      if (part === 'head') { col = cmix(col, pale, sst(0.85, 0.98, c.v) * 0.7 + sst(-0.3, -0.8, c.sn) * 0.6); col = cmix(col, rust, 0.25); }
      if (part === 'ear') col = cmix(cmix(col, pale, sst(0.2, 0.7, c.sn) * 0.5), black, sst(0.8, 0.92, c.v) * 0.95);
      if (part === 'tail') col = cmix(pale, black, sst(-0.1, 0.4, c.N[1]) * 0.9);
      return cmul(col, 0.9 + 0.2 * g);
    },
    extra: ({ hp }) => {
      const out = [];
      for (const s of [1, -1]) { const wb = hp(0.86); for (let k = 0; k < 5; k++) { const b0 = add(wb, [s * 0.014, -0.006 - k * 0.0025, -0.003]), L2 = 0.05 * (0.75 + 0.25 * sin(k * 2.1)); out.push(loft({ name: `wh${s}_${k}`, path: [b0, add(b0, [s * L2 * 0.6, -L2 * 0.04 * k, L2 * 0.1]), add(b0, [s * L2, -L2 * (0.1 + 0.05 * k), -L2 * 0.12])], rad: table([[0, 0.0006], [1, 0.00015]]), lo: [4, 6], mat: 'horn', bind: 'head', noShadow: true, paint: () => hex('#e8e0d0'), veins: false })); } }
      return out;
    },
  });
}

function mouse() {
  const coat = hex('#b8703a'), back = hex('#9a5a2c'), pale = hex('#f2ece2'), pink = hex('#d8a090');
  return makeBody({
    name: 'Harvest mouse', atlas: [512, 512], edge: 0.0009, hiTris: 1.0e6, veinK: 140, aoDist: 0.014, cavK: 0.1, scaleRef: 0.12,
    torso: { zs: [-0.03, -0.025, -0.015, 0.0, 0.012, 0.022, 0.03], top: [0.022, 0.03, 0.034, 0.033, 0.03, 0.026, 0.021], bot: [0.014, 0.01, 0.008, 0.008, 0.009, 0.011, 0.014],
      hw: [0.008, 0.012, 0.014, 0.014, 0.012, 0.01, 0.007], n: 2.0, keel: 0.02, belly: 0.08, haunch: 0.1, shoulder: 0.04, withers: 0.0, zHip: -0.018, zChest: 0.018 },
    neck: { pts: [[0.02, 0.024], [0.0225, 0.031], [0.0245, 0.036], [0.0255, 0.039], [0.026, 0.0405]], rad: [[0, 0.0095, 0.0105], [0.5, 0.0085, 0.009], [1, 0.008, 0.0085]], hairK: 0.6, dewlap: 0.001, lo: [18, 10] },
    head: { at: [0.0265, 0.041], dir: [-0.28, 1], len: 0.018, rad: [[0, 0.007, 0.008], [0.15, 0.009, 0.0095], [0.35, 0.0095, 0.0092], [0.55, 0.008, 0.0075], [0.75, 0.006, 0.0056], [0.9, 0.0046, 0.0043], [1, 0.003, 0.003]],
      cheek: 0.12, bridge: 0.0, brow: 0.03, orbit: 0.12, lip: 0.0004, jaw: 0.7, arch: 0.06, hairK: 0.6, whiskerPad: 0.12,
      eye: { v: 0.42, th: 0.42, r: 0.0024, fwd: 0.3, iris: '#140c0c', pupil: 'round' }, nose: 'pad', jawLo: [12, 8] },
    ears: { at: [0.0058, 0.0338, 0.0415], dir: [0.6, 1, -0.3], open: [0.35, 0.05, 1], L: 0.0062, W: 0.0047, tip: 0.05, cup: 0.6, lo: [12, 8] },
    legF: { pts: [[0.006, 0.018, 0.022], [0.008, 0.015, 0.024], [0.009, 0.009, 0.02], [0.009, 0.0032, 0.023], [0.009, 0.0016, 0.026]], joints: [1, 2, 3], r: [[0.004, 0.006], [0.0038, 0.005], [0.0026, 0.003], [0.0016, 0.0018], [0.0017, 0.0015]], hairK: 0.6 },
    legB: { pts: [[0.007, 0.02, -0.018], [0.0098, 0.017, -0.016], [0.011, 0.0102, -0.008], [0.009, 0.004, -0.02], [0.009, 0.0016, -0.012], [0.009, 0.0013, -0.006]], joints: [1, 2, 3], hock: 0.0003,
      r: [[0.005, 0.008], [0.0058, 0.008], [0.004, 0.005], [0.0018, 0.0024], [0.0018, 0.0016], [0.0017, 0.0014]], hairK: 0.6 },
    foot: { kind: 'paw', r: 0.0021, L: 0.0045, backL: 1.6, h: 0.55, lobes: 0.1, claws: 0.0007, hairK: 0.3 },
    tail: { pts: [[0, 0.0205, -0.027], [0, 0.018, -0.04], [0, 0.0125, -0.055], [0, 0.0085, -0.069], [0.003, 0.0105, -0.08], [0.0075, 0.0165, -0.085], [0.009, 0.022, -0.081]], rad: [[0, 0.0026, 0.0026], [0.2, 0.0019, 0.0019], [1, 0.0009, 0.0009]], kind: 'fur', hairK: 0.3, ends: [0, 0.1], lo: [8, 40] },
    hair: { len: 0.00035, kind: 'soft', strokes: 'fur2', s: 60, k: 0.3, fine: 6 },
    paint: (c, part) => {
      if (part === 'nose') return pink;
      if (part === 'lid') return hex('#3a2018');
      if (part === 'claw') return hex('#e8d8c8');
      const up = c.N[1];
      let col = cmix(coat, back, sst(0.3, 0.95, up) * 0.6);
      col = cmix(col, pale, sst(-0.15, -0.65, up) * (part === 'torso' || part === 'jaw' || part === 'neck' ? 1 : 0.8));
      if (part === 'ear') col = cmix(col, pink, sst(0.1, 0.6, c.sn) * 0.7);
      if (part === 'paw') col = cmix(pink, pale, 0.4);
      if (part === 'tail') col = cmix(cmix(back, pink, 0.35), pale, sst(-0.1, -0.7, c.N[1]) * 0.6);
      if (part === 'head') col = cmix(col, pale, sst(-0.3, -0.8, c.sn) * 0.7);
      return cmul(col, 0.92 + 0.16 * n3(c.x * 3000, c.y * 3000, c.z * 3000));
    },
    extra: ({ hp }) => {
      const out = [];
      for (const s of [1, -1]) { const wb = hp(0.85); for (let k = 0; k < 4; k++) { const b0 = add(wb, [s * 0.003, -0.001 - k * 0.0006, -0.0006]), L2 = 0.011 * (0.75 + 0.25 * sin(k * 2.1)); out.push(loft({ name: `wh${s}_${k}`, path: [b0, add(b0, [s * L2 * 0.6, -L2 * 0.04 * k, L2 * 0.1]), add(b0, [s * L2, -L2 * (0.1 + 0.05 * k), -L2 * 0.12])], rad: table([[0, 0.00012], [1, 0.00004]]), lo: [4, 6], mat: 'horn', bind: 'head', noShadow: true, paint: () => hex('#d8d0c0'), veins: false })); } }
      return out;
    },
  });
}
