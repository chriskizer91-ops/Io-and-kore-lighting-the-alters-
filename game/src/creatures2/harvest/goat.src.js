// Source models (slip creatures5), one goat body on the slip's four-legged kit (common/body5.src.js):
//   goat:      the feral goat of Harvest Downs (from the ruined farms): dark brown, a black stripe down the back, a long
//              shaggy coat, a beard, swept-back scimitar horns
//   cliffgoat: the cliff goat of the Stormwall: the same body, a long cream coat, darker horns, black hooves
//   horncliff: Horncliff, the great ram of the Stormwall: a heavier, short-coated body, old and grizzled, lichen on him,
//              and horns that curl three times (the game scales him up)
// Bar-shaped pupils, as goats have. Brush strokes from Chris's Rot-Stag (fur3, fur4) and horn grain from Kore's horn texture.
import { makeBody, hex, cmix, cmul, sst, n3, fbm, cell2, loft, blob, table, add, sub, mul, norm, cross, Path } from '../common/body5.src.js';
import { sw, swk } from '../common/paint.js';
const { sin, cos, PI, abs, max, min, pow, sqrt } = Math;

const COATS = {
  goat: { back: '#3e2a1c', side: '#5a3e28', belly: '#b8a486', leg: '#2a1e16', face: '#4a3424', muzzle: '#c8b898', stripe: '#1a120c', beard: '#2a2018', horn: '#5a4a36', hornTip: '#a89878', hoof: '#2a2420' },
  cliffgoat: { back: '#d8cfbc', side: '#e2dac8', belly: '#cfc6b2', leg: '#c2b8a2', face: '#e0d8c6', muzzle: '#cfc4ae', stripe: '#b8ac96', beard: '#ece6d8', horn: '#2e2a26', hornTip: '#4a4640', hoof: '#1e1c1a' },
  horncliff: { back: '#4e4034', side: '#5e4e3e', belly: '#d4c8b2', leg: '#40362c', face: '#6a5c4c', muzzle: '#e0d6c4', stripe: '#3a3028', beard: '#b8ac96', horn: '#8a7a62', hornTip: '#d2c6aa', hoof: '#2a2620', lichen: '#a8ac80', rump: '#e8e0ce' },
};

export function make(kind = 'goat') {
  const C = Object.fromEntries(Object.entries(COATS[kind]).map(([k, v]) => [k, hex(v)]));
  const ram = kind === 'horncliff', cliff = kind === 'cliffgoat';
  const W = ram ? 1.18 : 1; // the ram is broader
  const S = {
    name: { goat: 'Feral goat', cliffgoat: 'Cliff goat', horncliff: 'Horncliff, the great ram' }[kind],
    atlas: ram ? [2048, 2048] : [1024, 1024], edge: ram ? 0.0118 : 0.0125, hiTris: ram ? 3.2e6 : 1.6e6, veinK: 12, aoDist: 0.3, cavK: 0.14,
    torso: { zs: [-0.42, -0.37, -0.28, -0.14, 0.0, 0.13, 0.25, 0.34, 0.41], top: [0.61, 0.67, 0.705, 0.695, 0.685, 0.695, 0.715, 0.7, 0.62], bot: [0.5, 0.45, 0.42, 0.405, 0.385, 0.375, 0.39, 0.43, 0.51],
      hw: [0.085, 0.135, 0.155, 0.17, 0.18, 0.175, 0.16, 0.13, 0.075].map(x => x * W), n: 2.3, keel: 0.1, belly: 0.1, haunch: 0.1, shoulder: 0.06, withers: 0.012 },
    neck: { pts: [[0.57, 0.32], [0.64, 0.4], [0.72, 0.455], [0.78, 0.49], [0.82, 0.515]], rad: [[0, 0.1 * W, 0.14 * W], [0.3, 0.085 * W, 0.115 * W], [0.7, 0.068 * W, 0.088 * W], [1, 0.058 * W, 0.07 * W]], hairK: ram ? 0.3 : 1.2, dewlap: 0.016 },
    head: { at: [0.84, 0.525], dir: [-0.75, 1], len: 0.235, rad: [[0, 0.05, 0.056], [0.12, 0.06 * W, 0.064], [0.28, 0.064 * W, 0.062], [0.45, 0.052 * W, 0.054], [0.62, 0.04 * W, 0.047], [0.8, 0.034 * W, 0.042], [0.93, 0.031 * W, 0.038], [1, 0.024, 0.03]],
      cheek: 0.08, bridge: ram ? -0.08 : 0.04, brow: 0.08, orbit: 0.1, lip: 0.005, jaw: 0.75, arch: ram ? 0.09 : 0.04, hairK: 0.6,
      eye: { v: 0.3, th: 0.48, r: 0.0145, fwd: 0.22, iris: ram ? '#c8a848' : '#c89a30', pupil: 'bar' }, nose: 'goat' },
    ears: { at: [0.048, 0.855, 0.497], dir: [1, 0.12, -0.35], open: [0.15, -0.45, 1], L: ram ? 0.07 : 0.1, W: 0.03, tip: 0.6, cup: 0.5 },
    legF: { pts: [[0.05, 0.52, 0.29], [0.066, 0.48, 0.32], [0.08, 0.36, 0.28], [0.085, 0.27, 0.325], [0.084, 0.2, 0.335], [0.083, 0.16, 0.335], [0.083, 0.1, 0.338], [0.083, 0.07, 0.345], [0.083, 0.045, 0.36], [0.083, 0.03, 0.37]], joints: [1, 2, 4],
      r: [[0.035, 0.075], [0.042, 0.068], [0.044, 0.054], [0.035, 0.04], [0.029, 0.033], [0.022, 0.026], [0.02, 0.024], [0.024, 0.029], [0.02, 0.022], [0.022, 0.022]].map(([a, b]) => [a * W, b * W]), hairK: 1 },
    legB: { pts: [[0.05, 0.58, -0.3], [0.072, 0.54, -0.29], [0.09, 0.4, -0.2], [0.09, 0.31, -0.28], [0.085, 0.22, -0.36], [0.084, 0.17, -0.37], [0.084, 0.11, -0.36], [0.084, 0.075, -0.35], [0.084, 0.048, -0.338], [0.084, 0.03, -0.33]], joints: [1, 2, 4], hock: 0.016,
      r: [[0.045, 0.11], [0.055, 0.105], [0.05, 0.075], [0.038, 0.054], [0.024, 0.037], [0.021, 0.027], [0.02, 0.024], [0.024, 0.029], [0.02, 0.022], [0.022, 0.022]].map(([a, b]) => [a * W, b * W]), hairK: 1 },
    foot: { kind: 'hoof2', r: 0.023 * W, L: 0.046 * W },
    tail: { pts: [[0, 0.65, -0.39], [0, 0.68, -0.43], [0, 0.71, -0.45], [0, 0.735, -0.46]], rad: [[0, 0.026, 0.02], [0.5, 0.024, 0.016], [1, 0.008, 0.006]], kind: 'fur', hairK: 2.2, ends: [0, 0.3] },
    hair: { len: ram ? 0.0032 : 0.0055, kind: ram ? 'soft' : 'shaggy', strokes: ram ? 'fur3' : 'fur4', s: ram ? 8 : 5, k: 0.4 },
    paint: (c, part) => {
      if (part === 'nose') return cmix(C.face, hex('#2a2220'), 0.7);
      if (part === 'lid') return hex('#1a1410');
      if (part === 'hoof' || part === 'claw') return C.hoof;
      const up = c.N[1], g = fbm(c.x * 14, c.y * 14, c.z * 14, 3);
      let col = cmix(C.side, C.back, sst(0.2, 0.95, up));
      col = cmix(col, C.belly, sst(-0.2, -0.8, up) * (part === 'torso' ? 1 : 0.6));
      if (part === 'torso' || part === 'neck') col = cmix(col, C.stripe, sst(0.86, 0.97, up) * sst(0.025, 0.0, abs(c.x)) * (cliff ? 0.3 : 0.9)); // the dorsal stripe
      if (part === 'legF' || part === 'legB') { col = cmix(col, C.leg, sst(0.4, 0.22, c.y)); if (kind === 'goat') col = cmix(col, C.belly, sst(0.12, 0.05, c.y) * sst(0.0, 0.1, c.y) * 0.5); }
      if (ram) { // the white rump, the pale belly and the backs of the legs; lichen on the old coat
        col = cmix(col, C.rump, sst(-0.36, -0.42, c.z) * sst(0.5, 0.6, c.y) * sst(-0.1, -0.6, c.N[2]));
        const ce = cell2(c.x * 18 + c.z * 7, c.y * 18 + c.z * 4), li = sst(0.62, 0.72, ce.d2 - ce.d1 + 0.3 * n3(c.x * 40, c.y * 40, c.z * 40));
        col = cmix(col, C.lichen, li * 0.35 * sst(0.1, 0.8, up) * (part === 'torso' || part === 'neck' ? 1 : 0.4));
      }
      if (part === 'head' || part === 'jaw') { col = cmix(C.face, C.muzzle, sst(0.72, 0.92, c.v) * (part === 'jaw' ? 1 : sst(0.5, -0.2, c.sn))); if (kind === 'goat') col = cmix(col, C.muzzle, sst(0.02, 0.008, abs(abs(c.x) - 0.035)) * sst(0.25, 0.75, c.v) * sst(0.2, 0.7, c.sn) * 0.7); }
      if (part === 'ear') col = cmix(cmix(C.face, C.belly, sst(0.1, 0.6, c.sn) * 0.6), C.stripe, sst(0.85, 1.0, c.v) * 0.5);
      if (part === 'tail') col = cmix(C.stripe, C.belly, sst(0.0, -0.8, c.N[1]) * 0.6);
      col = cmix(col, cmul(col, 0.82), sst(0.1, 0.8, g) * 0.4);
      return col;
    },
    extra: ({ hp, hAx, hair, strokes, longStrokes }) => {
      const out = [];
      // the horns: goats' sweep up and back like a scimitar; Horncliff's curl three times, spiralling out
      const hornPaint = c => { const k = 0.5 + 0.5 * sw('horn', c.a * 3, c.l * 2); let col = cmix(C.horn, C.hornTip, sst(0.55, 1.0, c.v)); col = cmix(col, cmul(col, 0.65), sst(0.45, 0.8, sin(c.l * (ram ? 55 : 120)) * 0.5 + 0.5) * 0.5); if (ram) col = cmix(col, C.lichen, sst(0.6, 0.75, fbm(c.x * 30, c.y * 30, c.z * 30, 3) * 0.5 + 0.5) * sst(0.0, 0.5, c.N[1]) * 0.5); return cmul(col, 0.8 + 0.35 * k); };
      const hornDetail = (c, k) => { const ring = sst(0.3, 0.9, abs(sin(c.l * k))) ; return c.rx * (0.06 * ring - 0.03 + 0.04 * (sw('horn', c.a * 4, c.l * 3) - 0.5)) + 0.0004 * n3(c.x * 900, c.y * 900, c.z * 900); };
      for (const s of [1, -1]) {
        const base = [s * 0.03, 0.875, 0.51];
        let pts, R0, R1;
        if (!ram) { pts = [add(base, [-s * 0.004, -0.03, 0.005]), base, add(base, [s * 0.02, 0.07, -0.03]), add(base, [s * 0.045, 0.13, -0.1]), add(base, [s * 0.075, 0.16, -0.2]), add(base, [s * 0.1, 0.155, -0.29]), add(base, [s * 0.12, 0.13, -0.35])].map(p => cliff ? add(p, [s * 0.01 * (p[1] - 0.9), 0.15 * (p[1] - 0.9), 0]) : p); R0 = 0.024; R1 = 0.004; }
        else { // a spiral: three turns, out from the skull, round the ear and forward, the curl growing outward
          pts = [add(base, [-s * 0.01, -0.03, 0.01]), base]; const turns = 3, N = 72;
          for (let i = 1; i <= N; i++) { const t = i / N, a = t * turns * 2 * PI, r = 0.1 * (1 - 0.7 * t) + 0.012, out = 0.025 + 0.12 * pow(t, 0.8);
            const q = [s * out, r * sin(a) * 0.95, -r * (1 - cos(a)) * 0.9], yaw = s * 0.45, roll = -s * 0.25; // the coil turned a little forward and tipped down at the front
            const q1 = [q[0] * cos(yaw) + q[2] * sin(yaw), q[1], -q[0] * sin(yaw) + q[2] * cos(yaw)], q2 = [q1[0] * cos(roll) - q1[1] * sin(roll), q1[0] * sin(roll) + q1[1] * cos(roll), q1[2]];
            pts.push(add(base, q2)); }
          R0 = 0.042; R1 = 0.006; }
        out.push(loft({ name: 'horn' + s, path: pts, mir: s, mat: 'horn', bind: 'head', ends: [0, 0.05], lo: ram ? [16, 220] : [12, 40],
          rad: v => { const r = R0 + (R1 - R0) * pow(v, ram ? 0.8 : 1.1); return [r * (ram ? 1.25 : 0.9), r * (ram ? 0.85 : 1.15)]; },
          shape: ram ? ((v, th) => 1 - 0.12 * max(0, sin(th)) ** 2) : undefined,
          detail: c => hornDetail(c, ram ? 55 : 120), paint: hornPaint, veins: c => 0.18 * sst(0.03, 0.0, abs(fbm(c.x * 12, c.y * 12, c.z * 12, 2))) }));
      }
      // the beard (goats) or a short throat ruff (the ram)
      const chin = hp(0.84), bt = add(chin, [0, -0.035, -0.012]);
      out.push(loft({ name: 'beard', path: [add(chin, [0, -0.01, -0.03]), bt, add(bt, [0, -0.05, -0.02]), add(bt, [0, ram ? -0.06 : -0.1, -0.035])], side: [1, 0, 0],
        rad: table([[0, 0.016, 0.012], [0.3, 0.02, 0.016], [0.8, 0.013, 0.011], [1, 0.003, 0.003]]), ends: [0.1, 0.1], bind: 'jaw', lo: [10, 12],
        shape: (v, th) => 1 + 0.15 * sin(th * 6 + v * 4) * sst(0.3, 0.9, v),
        detail: c => 0.006 * (longStrokes(c, 6, 1) - 1) + 0.002 * sin(c.a * 300 + 3 * n3(c.x * 50, c.y * 50, c.z * 50)), paint: c => cmul(C.beard, longStrokes(c, 6, 0.5)) }));
      return out;
    },
  };
  return makeBody(S);
}
