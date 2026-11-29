// Source model: the grey heron of Mirrormere, and from the same body the bittern of Bogmire Fen and
// Stillwater, the Heron Queen (Mirrormere's great beast: paler, plumed, a pearl in her crest).
// Built at heron size (about a metre tall); the game scales the Queen up.
import { B, mirrorBones, loft, blob, table, cap, capA, capB, pair, add, mul, norm } from '../common/model.js';
import { fur, feathers, scales, sw, swk, sst, fbm, n3, clamp } from '../common/paint.js';
import { hex, cmix, cmul, cgrad } from '../common/noise.js';

const V = {
  heron: {
    name: 'Grey heron', neck: 1, legK: 1, bodyK: 1, crest: 2, plumes: 5,
    back: hex('#8592a3'), backD: hex('#4f5866'), prim: hex('#262a32'), neckC: hex('#e9e6e0'), under: hex('#d8d6d2'), stripe: hex('#15161a'),
    bill: hex('#d9a438'), billD: hex('#8a6a2a'), leg: hex('#a99353'), iris: hex('#f2d14a'), dash: hex('#22232a'),
  },
  bittern: {
    name: 'Bittern', neck: 0.5, legK: 0.62, bodyK: 1.05, crest: 0, plumes: 0,
    back: hex('#9a7a4c'), backD: hex('#5a4024'), prim: hex('#6b4b2a'), neckC: hex('#c9a874'), under: hex('#d7bf8e'), stripe: hex('#2c1d10'),
    bill: hex('#b8a052'), billD: hex('#6a5a2a'), leg: hex('#8f9a52'), iris: hex('#f0c040'), dash: hex('#5a3a1a'),
  },
  queen: {
    name: 'Stillwater, the Heron Queen', neck: 1.12, legK: 1.05, bodyK: 1, crest: 5, plumes: 14, pearl: true, queen: true,
    back: hex('#b4bfc9'), backD: hex('#7a8896'), prim: hex('#4a5666'), neckC: hex('#f4f2ee'), under: hex('#ecebe8'), stripe: hex('#2a3442'),
    bill: hex('#e3c27a'), billD: hex('#9a7a3a'), leg: hex('#b9a874'), iris: hex('#e8f0ff'), dash: hex('#6a7a8c'),
  },
};

export function make(kind = 'heron') {
  const C = V[kind], nk = C.neck, lk = C.legK;
  // ---------------- skeleton (rest pose: standing, neck in a relaxed S)
  const hipY = 0.6 * lk + 0.02, top = hipY + 0.1;
  const N = [ // neck points from the base to the head joint
    [0, top + 0.0, 0.15], [0, top + 0.09 * nk, 0.21], [0, top + 0.17 * nk, 0.19], [0, top + 0.24 * nk, 0.2], [0, top + 0.30 * nk, 0.245], [0, top + 0.335 * nk, 0.27],
  ];
  const hy = N[5][1], hz = N[5][2];
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]),
    B('hips', 'root', [0, hipY, -0.05]),
    B('chest', 'hips', [0, hipY + 0.07, 0.1]),
    B('neck0', 'chest', N[0]), B('neck1', 'neck0', N[1]), B('neck2', 'neck1', N[2]), B('neck3', 'neck2', N[3]), B('neck4', 'neck3', N[4]),
    B('head', 'neck4', [0, hy + 0.005, hz]), B('jaw', 'head', [0, hy - 0.004, hz + 0.055]), B('crest', 'head', [0, hy + 0.02, hz - 0.015]),
    B('tail', 'hips', [0, hipY - 0.02, -0.28]),
    B('l_thigh', 'hips', [0.05, hipY + 0.02, 0.01]), B('l_shin', 'l_thigh', [0.056, hipY - 0.05, 0.035]), B('l_tarsus', 'l_shin', [0.06, 0.25 * lk, -0.02]), B('l_foot', 'l_tarsus', [0.06, 0.028, 0.012]),
    B('l_wing0', 'chest', [0.075, top + 0.01, 0.12]), B('l_wing1', 'l_wing0', [0.097, top - 0.02, -0.02]), B('l_wing2', 'l_wing1', [0.095, top - 0.06, -0.18]),
  ]);
  const parts = [];
  const featherPaint = (c, base) => { // painted feather strokes from Chris's Wickstoat swatch, with a soft edge per feather
    const k = swk('fur2', c.a * 9, c.l * 6, 0.45);
    return cmul(base, k * (0.94 + 0.12 * clamp(c.h / 0.0012, -1, 1)));
  };
  // ---------------- body
  const by = hipY;
  parts.push(loft({
    name: 'body', path: [[0, by - 0.015, -0.32], [0, by + 0.015, -0.18], [0, by + 0.055, -0.03], [0, by + 0.09, 0.09], [0, by + 0.115, 0.17]],
    rad: table([[0, 0.004, 0.003], [0.08, 0.03, 0.026], [0.25, 0.062 * C.bodyK, 0.07], [0.52, 0.074 * C.bodyK, 0.094], [0.78, 0.07 * C.bodyK, 0.09], [0.93, 0.048, 0.058], [1, 0.006, 0.006]]),
    shape: (v, th) => 1 - 0.06 * Math.max(0, Math.sin(th)) * sst(0.2, 0.6, v) + 0.06 * Math.max(0, -Math.sin(th)) ** 3 * sst(0.3, 0.7, v), // flatter back, a keel
    bind: { near: ['hips', 'chest', 'tail'], pow: 4 }, texK: 1,
    detail: c => feathers(c, 0.016, 0.0012),
    paint: c => {
      const up = c.N[1], front = c.N[2];
      let col = cmix(C.under, C.back, sst(-0.35, 0.35, up));
      col = cmix(col, C.backD, sst(0.4, 0.9, up) * 0.5);
      if (kind === 'heron' || kind === 'queen') col = cmix(col, C.stripe, sst(0.06, 0.0, Math.abs(c.N[1] + 0.05)) * sst(0.2, 0.5, c.v) * sst(0.95, 0.7, c.v) * 0.8); // the dark flank stripe
      if (kind === 'bittern') col = cmix(col, C.dash, sst(0.55, 0.85, n3(c.x * 30, c.y * 90, c.z * 30) * 0.5 + 0.5) * 0.7);
      col = cmix(col, C.under, sst(0.3, 0.8, front) * sst(-0.2, 0.3, -up) * 0.6);
      return featherPaint(c, col);
    },
  }));
  // tail: a short wedge under the wing tips
  parts.push(loft({
    name: 'tail', path: [[0, by - 0.005, -0.22], [0, by - 0.02, -0.33], [0, by - 0.035, -0.4]], side: [0, 1, 0],
    rad: table([[0, 0.02, 0.05], [0.5, 0.012, 0.055], [1, 0.002, 0.04]]), shape: (v, th) => 1, bind: 'tail', ends: [0, 0.2],
    detail: c => feathers(c, 0.04, 0.0018), paint: c => featherPaint(c, cmix(C.backD, C.prim, 0.4)),
  }));
  // ---------------- neck
  const neckPath = [[0, by + 0.08, 0.1], ...N.slice(0, 5), [0, hy - 0.002, hz + 0.0]];
  parts.push(loft({
    name: 'neck', path: neckPath, seam: Math.PI / 2,
    rad: table([[0, 0.06], [0.12, 0.05], [0.3, 0.034 * (kind === 'bittern' ? 1.45 : 1)], [0.6, 0.027 * (kind === 'bittern' ? 1.4 : 1)], [0.9, 0.02], [1, 0.012]]),
    bind: [['chest', 0], ['neck0', 0.1], ['neck1', 0.28], ['neck2', 0.45], ['neck3', 0.62], ['neck4', 0.8], ['head', 0.97]], blend: 0.07,
    detail: c => feathers(c, 0.009, 0.0007, 0.6) + fur(c, 0.0004),
    paint: c => {
      const front = c.N[2], side = Math.abs(c.N[0]);
      let col = cmix(C.neckC, cmix(C.back, C.neckC, 0.5), sst(0.0, -0.8, front) * 0.7);
      // the dark dashes down the front of the neck: a narrow band of short strokes
      const band = sst(0.82, 0.95, front) * sst(0.32, 0.12, side), strokes = sst(0.25, 0.65, Math.sin(c.l * 260 + Math.floor(c.x * 260) * 1.7) * 0.5 + 0.5) * sst(0.4, 0.6, n3(c.x * 900, c.l * 80, 3) * 0.5 + 0.5 + 0.2);
      const dash = band * strokes * sst(0.15, 0.35, c.v) * sst(0.95, 0.75, c.v);
      col = cmix(col, C.dash, dash * (kind === 'bittern' ? 0.6 : 0.85));
      if (kind === 'bittern') col = cmix(col, C.stripe, sst(0.6, 0.9, n3(c.x * 40, c.y * 140, c.z * 40) * 0.5 + 0.5) * 0.6);
      return featherPaint(c, col);
    },
  }));
  // breast plumes hanging from the bottom of the neck
  for (let k = 0; k < C.plumes; k++) {
    const sx = (k / Math.max(1, C.plumes - 1) - 0.5) * 0.05, L = 0.12 + 0.06 * Math.sin(k * 1.7 + 1) + (C.queen ? 0.1 : 0);
    const p0 = [sx * 0.6, by + 0.15, 0.2], p1 = [sx, by + 0.09, 0.235], p2 = [sx * 1.3, by + 0.15 - L, 0.24 + 0.01 * k % 3];
    parts.push(loft({ name: 'plume' + k, path: [p0, p1, p2], side: [0, 0, 1], rad: table([[0, 0.004, 0.0012], [0.3, 0.009, 0.0015], [1, 0.0005, 0.0003]]), bind: [['neck0', 0], ['chest', 0.6]], lo: [6, 10],
      detail: c => 0.0004 * Math.sin(c.a * 900 + c.l * 300), paint: c => featherPaint(c, cmix(C.neckC, C.back, 0.25 + 0.2 * c.v)), veins: false }));
  }
  // ---------------- head and bill
  parts.push(loft({
    name: 'head', path: [[0, hy + 0.003, hz - 0.035], [0, hy + 0.012, hz + 0.005], [0, hy + 0.01, hz + 0.04], [0, hy + 0.004, hz + 0.066]],
    rad: table([[0, 0.002, 0.002], [0.12, 0.021, 0.022], [0.4, 0.024, 0.027], [0.75, 0.019, 0.022], [1, 0.0125, 0.013]]), bind: 'head',
    detail: c => feathers(c, 0.008, 0.0005, 0.4),
    paint: c => {
      let col = C.neckC;
      // the black stripe from the eye back to the crest
      const stripe = sst(0.35, 0.75, c.N[1]) * 0 + sst(0.35, 0.7, Math.abs(c.N[0])) * sst(0.35, 0.65, c.v < 0.7 ? 1 : 0) * sst(-0.2, 0.4, c.N[1]) * (kind === 'bittern' ? 0.2 : 1);
      col = cmix(col, C.stripe, stripe * 0.9);
      if (kind === 'bittern') col = cmix(C.neckC, C.stripe, sst(0.3, 0.9, c.N[1]) * 0.85);
      col = cmix(col, C.bill, sst(0.85, 1.0, c.v) * 0.6);
      return featherPaint(c, col);
    },
  }));
  const billL = kind === 'bittern' ? 0.11 : 0.14;
  parts.push(loft({
    name: 'billUp', path: [[0, hy + 0.007, hz + 0.05], [0, hy + 0.003, hz + 0.05 + billL * 0.55], [0, hy - 0.004, hz + 0.05 + billL]], mat: 'horn',
    rad: table([[0, 0.0115, 0.0105], [0.5, 0.0075, 0.0068], [0.92, 0.0025, 0.0022], [1, 0.0003, 0.0003]]), off: (v, th) => [0, 0.0025 * (1 - v), 0], bind: 'head',
    detail: c => 0.00025 * n3(c.x * 900, c.y * 900, c.z * 300) - 0.0004 * sst(0.004, 0.0, Math.abs(c.l - billL * 0.28)) * sst(0.4, 0.9, Math.abs(c.N[0])) * (c.N[1] > 0 ? 1 : 0),
    paint: c => cmix(cmix(C.bill, C.billD, sst(0.2, 0.9, c.N[1]) * 0.6), C.billD, sst(0.7, 1, c.v) * 0.3), veins: false,
  }));
  parts.push(loft({
    name: 'billLo', path: [[0, hy - 0.005, hz + 0.052], [0, hy - 0.007, hz + 0.05 + billL * 0.55], [0, hy - 0.0065, hz + 0.05 + billL * 0.96]], mat: 'horn',
    rad: table([[0, 0.0095, 0.0068], [0.5, 0.0062, 0.0042], [1, 0.0003, 0.0003]]), bind: 'jaw',
    detail: c => 0.0002 * n3(c.x * 900, c.y * 900, c.z * 300), paint: c => cmix(C.bill, hex('#f0d070'), 0.25), veins: false,
  }));
  for (const s of [1, -1]) parts.push(blob({ name: 'eye' + s, c: [s * 0.0185, hy + 0.012, hz + 0.034], r: [0.0068, 0.0068, 0.0068], axis: [s, 0, 0.25], mat: 'eye', bind: 'head', lo: [12, 8],
    paint: c => { const out = c.v; return out > 0.93 ? hex('#050506') : out > 0.78 ? cmix(C.iris, cmul(C.iris, 0.6), sst(0.78, 0.93, out)) : hex('#2a2620'); }, veins: false, flat: true }));
  for (let k = 0; k < C.crest; k++) { // crest plumes
    const sx = (k - (C.crest - 1) / 2) * 0.006, L = (C.queen ? 0.22 : 0.15) * (1 - Math.abs(sx) * 20);
    parts.push(loft({ name: 'crest' + k, path: [[sx, hy + 0.024, hz - 0.012], [sx * 1.5, hy + 0.02, hz - 0.012 - L * 0.5], [sx * 2, hy - 0.012 - (C.queen ? 0.02 : 0), hz - L]], side: [0, 1, 0],
      rad: table([[0, 0.0026, 0.0011], [0.4, 0.0035, 0.0008], [1, 0.0004, 0.0003]]), bind: 'crest', lo: [6, 12],
      paint: c => C.queen ? cmix(hex('#f2f4f8'), hex('#c0d0e8'), c.v) : C.stripe, detail: c => 0.0002 * Math.sin(c.l * 900), veins: false }));
  }
  if (C.pearl) parts.push(blob({ name: 'pearl', c: [0, hy + 0.033, hz - 0.006], r: [0.011, 0.011, 0.011], axis: [0, 1, 0.3], mat: 'glass', bind: 'crest', lo: [16, 10],
    paint: c => cmix(hex('#f6f2ff'), hex('#d8e4ff'), 0.5 + 0.5 * n3(c.x * 400, c.y * 400, c.z * 400)), glow: c => 0.75, veins: false, flat: true }));
  // ---------------- wings (folded along the sides)
  for (const s of [1, -1]) {
    const W = (x, y, z) => [s * x, y, z];
    parts.push(loft({
      name: 'wing' + s, path: [W(0.045, top + 0.0, 0.13), W(0.064, top - 0.006, 0.03), W(0.07, top - 0.027, -0.11), W(0.06, top - 0.065, -0.26), W(0.032, top - 0.1, -0.43)], side: [0, 1, 0], mir: s,
      ends: [0.12, 0], rad: table([[0, 0.03, 0.01], [0.18, 0.062, 0.012], [0.45, 0.07, 0.011], [0.75, 0.048, 0.008], [0.92, 0.022, 0.005], [1, 0.002, 0.002]]),
      off: (v, th) => [0, -0.03 * s * Math.cos(th) ** 2 * sst(0.0, 0.3, v), 0], shape: (v, th) => 1 + 0.06 * Math.sin(v * 70) * sst(0.6, 1, -Math.cos(th)) * sst(0.45, 0.9, v),
      bind: [['l_wing0'.replace('l_', s > 0 ? 'l_' : 'r_'), 0], [(s > 0 ? 'l_' : 'r_') + 'wing1', 0.32], [(s > 0 ? 'l_' : 'r_') + 'wing2', 0.6]], blend: 0.08,
      detail: c => c.v < 0.45 ? feathers(c, 0.015, 0.0011) : feathers({ ...c, a: c.a * 0.45 }, 0.055, 0.0016, 1.3),
      paint: c => {
        const lower = sst(0.2, -0.6, c.N[1]);
        let col = cmix(C.back, C.backD, sst(0.3, 0.8, c.v) * 0.6);
        col = cmix(col, C.prim, sst(0.55, 0.85, c.v) * 0.9);
        col = cmix(col, C.prim, sst(0.09, 0.02, c.v) * sst(-0.2, 0.5, c.N[1]) * (kind === 'bittern' ? 0 : 0.75)); // the dark bend of the wing
        if (kind === 'bittern') col = cmix(col, C.stripe, sst(0.6, 0.85, n3(c.x * 50, c.y * 60, c.z * 25) * 0.5 + 0.5) * 0.7);
        col = cmix(col, cmul(col, 1.15), lower * 0.3);
        return featherPaint(c, col);
      },
    }));
  }
  // ---------------- legs (tibia and tarsus share one colour)
  const legPaint = c => cmul(cmix(C.leg, cmul(C.leg, 0.75), n3(c.x * 300, c.y * 300, c.z * 300) * 0.5 + 0.3), 0.9 + 0.2 * swk('fur3', c.a * 20, c.l * 20, 0.4));
  for (const s of [1, -1]) {
    const L = (x, y, z) => [s * x, y, z], sd = s > 0 ? 'l_' : 'r_';
    parts.push(loft({ name: 'tibia' + s, path: [L(0.045, hipY + 0.04, -0.01), L(0.056, hipY - 0.05, 0.03), L(0.06, hipY - 0.14 * lk, 0.04), L(0.061, 0.32 * lk, 0.012), L(0.06, 0.255 * lk, -0.02)], mir: s, ends: [0.1, 0],
      rad: table([[0, 0.034], [0.2, 0.028], [0.42, 0.015], [0.66, 0.0085], [1, 0.008]]), bind: [[sd + 'thigh', 0], [sd + 'shin', 0.2], [sd + 'tarsus', 0.97]], blend: 0.05,
      detail: c => c.v < 0.36 ? feathers(c, 0.008, 0.0005) : scales(c, 0.004, 0.0003),
      paint: c => c.v < 0.36 ? featherPaint(c, cmix(C.under, C.back, 0.3)) : legPaint(c) }));
    parts.push(loft({ name: 'tarsus' + s, path: [L(0.06, 0.262 * lk, -0.022), L(0.0605, 0.14 * lk, -0.004), L(0.06, 0.03, 0.012)], mir: s, ends: [0.25, 0.05],
      rad: table([[0, 0.0105], [0.08, 0.0088], [0.9, 0.0075], [1, 0.0085]]), bind: [[sd + 'tarsus', 0], [sd + 'foot', 0.92]],
      detail: c => scales(c, 0.0045, 0.00045), paint: legPaint }));
    parts.push(blob({ name: 'pad' + s, c: L(0.06, 0.026, 0.012), r: [0.011, 0.009, 0.011], bind: sd + 'foot', lo: [10, 8], detail: c => scales(c, 0.003, 0.0003), paint: legPaint }));
    // toes: three forward, one back
    for (const [k, ang, Lt] of [[0, -0.5, 0.085], [1, 0.02, 0.1], [2, 0.52, 0.085], [3, Math.PI, 0.055]]) {
      const base = L(0.06, 0.026, 0.012), dir = [Math.sin(ang) * s, 0, Math.cos(ang)], tip = add(base, add(mul(dir, Lt), [0, -0.019, 0]));
      const mid = add(base, add(mul(dir, Lt * 0.55), [0, -0.016, 0]));
      parts.push(loft({ name: `toe${s}_${k}`, path: [base, mid, tip], mir: s, mat: 'horn', rad: table([[0, 0.0065, 0.005], [0.85, 0.0032, 0.0027], [0.93, 0.002, 0.0016], [1, 0.0002, 0.0002]]), bind: sd + 'foot', lo: [8, 10],
        detail: c => scales({ ...c, a: c.a, l: c.l }, 0.004, 0.00035), paint: c => cmix(C.leg, hex('#1d1a16'), sst(0.86, 0.94, c.v)), veins: false }));
    }
  }
  return {
    name: C.name, bones, parts, atlas: kind === 'queen' ? [2048, 2048] : [1024, 1024], edge: 0.016, hiTris: kind === 'queen' ? 3.2e6 : 1.5e6,
    veinK: 26, aoDist: 0.25,
  };
}
