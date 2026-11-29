// Source model: the fen toad of Bogmire Fen (dog-sized), and Old Gulp, the fen's great beast
// (built the same, then given a mossy back with reeds growing in it and a lantern-lure over its brow; the game scales him up).
import { B, mirrorBones, loft, blob, table, add, mul, norm } from '../common/model.js';
import { warts, wrinkles, sst, n3, fbm, clamp, swk, fur } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, PI, abs, max } = Math;

export function make(gulp = false) {
  const skin = gulp ? hex('#4e5230') : hex('#6a5a34'), dark = gulp ? hex('#262a18') : hex('#3a2e1a'), wartC = hex('#9a6a3a'), belly = hex('#d4c49a'), iris = hex('#c87a22');
  const L = 0.45, Wd = 0.17, Ht = 0.1, y0 = 0.13;
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]), B('hips', 'root', [0, y0, -0.12]), B('chest', 'hips', [0, y0 + 0.01, 0.06]), B('head', 'chest', [0, y0 + 0.03, 0.15]),
    B('jaw', 'head', [0, y0 - 0.01, 0.12]), B('throat', 'head', [0, y0 - 0.05, 0.16]), B('l_eye', 'head', [0.075, y0 + 0.085, 0.19]),
    B('tongue0', 'jaw', [0, y0 - 0.005, 0.15]), B('tongue1', 'tongue0', [0, y0 - 0.005, 0.18]), B('tongue2', 'tongue1', [0, y0 - 0.005, 0.21]), B('tongue3', 'tongue2', [0, y0 - 0.005, 0.24]),
    B('l_arm', 'chest', [0.1, y0 - 0.02, 0.09]), B('l_fore', 'l_arm', [0.14, 0.06, 0.12]), B('l_hand', 'l_fore', [0.13, 0.01, 0.15]),
    B('l_thigh', 'hips', [0.11, y0 - 0.01, -0.14]), B('l_shin', 'l_thigh', [0.21, 0.065, -0.09]), B('l_ankle', 'l_shin', [0.175, 0.03, -0.19]), B('l_foot', 'l_ankle', [0.17, 0.01, -0.1]),
  ]);
  const parts = [];
  const skinPaint = (c, under) => {
    const blot = sst(0.15, 0.45, fbm(c.x * 14, c.y * 14, c.z * 14, 3)), up = c.N[1];
    let col = cmix(skin, dark, blot * 0.75); col = cmix(col, belly, sst(-0.1, -0.6, up) * (under ?? 1));
    col = cmix(col, wartC, sst(0.0006, 0.002, c.h) * 0.55 * sst(-0.3, 0.2, up));
    return cmul(col, swk('skin', c.a * 5, c.l * 5, 0.35) * (0.9 + 0.2 * clamp(c.cav, -1, 1)));
  };
  // body and head in one: wide, flat, blunt snout
  parts.push(loft({ name: 'body', path: [[0, y0 - 0.02, -0.24], [0, y0, -0.12], [0, y0 + 0.02, 0.03], [0, y0 + 0.02, 0.15], [0, y0 + 0.0, 0.24]],
    rad: table([[0, 0.02, 0.015], [0.1, 0.12, 0.08], [0.35, Wd, Ht], [0.6, Wd * 0.95, Ht * 0.92], [0.8, Wd * 0.78, Ht * 0.75], [0.93, Wd * 0.5, Ht * 0.5], [1, 0.01, 0.01]]),
    shape: (v, th) => 1 - 0.25 * max(0, -sin(th)) * sst(0.6, 0.9, v) + 0.05 * max(0, sin(th)), bind: [['hips', 0], ['chest', 0.45], ['head', 0.72]], blend: 0.12,
    detail: c => warts(c, 0.022, 0.003) + wrinkles(c, 140, 0.0006), paint: c => skinPaint(c), mat: 'wet' }));
  // the lower jaw (opens for the tongue) and the throat sac
  parts.push(loft({ name: 'jawLo', path: [[0, y0 - 0.023, 0.07], [0, y0 - 0.033, 0.16], [0, y0 - 0.018, 0.235]], rad: table([[0, 0.12, 0.03], [0.6, 0.1, 0.028], [1, 0.02, 0.01]]), ends: [0.1, 0.05], bind: 'jaw',
    detail: c => warts(c, 0.015, 0.0012), paint: c => cmix(skinPaint(c, 0.4), belly, sst(0, -0.7, c.N[1])), mat: 'wet' }));
  parts.push(blob({ name: 'throat', c: [0, y0 - 0.06, 0.15], r: [0.07, 0.035, 0.06], bind: 'throat', lo: [14, 10], detail: c => wrinkles(c, 200, 0.0008), paint: c => cmix(belly, hex('#e8dcb8'), 0.4), mat: 'wet' }));
  parts.push(loft({ name: 'mouth', path: [[0, y0 - 0.02, 0.09], [0, y0 - 0.025, 0.16], [0, y0 - 0.025, 0.2]], rad: table([[0, 0.09, 0.012], [0.6, 0.07, 0.01], [1, 0.015, 0.004]]), bind: 'jaw', lo: [12, 6], paint: () => hex('#c86a6a'), mat: 'wet', veins: false }));
  parts.push(loft({ name: 'tongue', path: [[0, y0 - 0.02, 0.12], [0, y0 - 0.018, 0.15], [0, y0 - 0.018, 0.175], [0, y0 - 0.02, 0.2]], rad: table([[0, 0.02, 0.01], [0.8, 0.016, 0.009], [1, 0.022, 0.012]]), ends: [0.1, 0.2],
    bind: [['tongue0', 0], ['tongue1', 0.3], ['tongue2', 0.6], ['tongue3', 0.9]], lo: [10, 12], paint: () => hex('#e07a80'), mat: 'wet', veins: false }));
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'l_' : 'r_', X = (x, y, z) => [s * x, y, z];
    // eyes: gold, horizontal pupils, under a heavy lid; the parotoid gland behind
    parts.push(blob({ name: 'eye' + s, c: X(0.075, y0 + 0.085, 0.19), r: [0.03, 0.03, 0.03], axis: [s * 0.8, 0.5, 0.4], bind: sd + 'eye', mat: 'eye', lo: [16, 10], flat: true, veins: false,
      paint: c => { const slit = c.v > 0.9 && abs(c.P[1] - (y0 + 0.085)) < 0.0055; return slit ? hex('#050403') : cmix(cmix(iris, hex('#e8b050'), 0.4 * n3(c.x * 400, c.y * 400, c.z * 400) + 0.2), hex('#3a2208'), sst(0.6, 0.3, c.v)); } }));
    parts.push(blob({ name: 'lid' + s, c: X(0.075, y0 + 0.095, 0.188), r: [0.034, 0.018, 0.034], axis: [s * 0.5, 0.85, 0.2], bind: sd + 'eye', lo: [14, 8], detail: c => warts(c, 0.008, 0.0012), paint: c => skinPaint(c), mat: 'wet' }));
    parts.push(blob({ name: 'gland' + s, c: X(0.085, y0 + 0.07, 0.11), r: [0.035, 0.022, 0.06], axis: [s * 0.2, 0.1, 1], bind: 'head', lo: [14, 10], detail: c => warts(c, 0.007, 0.0015), paint: c => cmix(skinPaint(c), wartC, 0.35), mat: 'wet' }));
    // front legs: short, toes forward
    parts.push(loft({ name: 'arm' + s, path: [X(0.07, y0 - 0.01, 0.08), X(0.1, y0 - 0.02, 0.09), X(0.14, 0.06, 0.12), X(0.13, 0.015, 0.15)], rad: table([[0, 0.03], [0.4, 0.024], [0.8, 0.017], [1, 0.016]]), ends: [0.05, 0.05], mir: s,
      bind: [['chest', 0], [sd + 'arm', 0.15], [sd + 'fore', 0.55], [sd + 'hand', 0.92]], detail: c => warts(c, 0.012, 0.0014), paint: c => skinPaint(c), mat: 'wet' }));
    parts.push(blob({ name: 'palm' + s, c: X(0.13, 0.012, 0.158), r: [0.02, 0.009, 0.02], axis: [0, 0, 1], bind: sd + 'hand', lo: [12, 8], detail: c => warts(c, 0.006, 0.0006), paint: c => skinPaint(c, 0), mat: 'wet' }));
    for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.6 + s * 0.3, b0 = X(0.13, 0.012, 0.145), tip = add(b0, [sin(a) * 0.04, -0.008, cos(a) * 0.04]);
      parts.push(loft({ name: `finger${s}${k}`, path: [b0, add(b0, mul(add(tip, mul(b0, -1)), 0.5)), tip], rad: table([[0, 0.007], [0.8, 0.005], [1, 0.006]]), ends: [0.1, 0.2], bind: sd + 'hand', lo: [6, 6], paint: c => skinPaint(c, 0), mat: 'wet', veins: false })); }
    // back legs folded at the side: thigh, shin, long ankle, webbed foot
    parts.push(loft({ name: 'leg' + s, path: [X(0.07, y0, -0.12), X(0.12, y0 - 0.01, -0.14), X(0.21, 0.07, -0.09), X(0.175, 0.03, -0.19), X(0.17, 0.015, -0.1)], rad: table([[0, 0.05], [0.25, 0.045], [0.5, 0.028], [0.75, 0.018], [1, 0.015]]), ends: [0.05, 0.05], mir: s,
      bind: [['hips', 0], [sd + 'thigh', 0.15], [sd + 'shin', 0.45], [sd + 'ankle', 0.72], [sd + 'foot', 0.95]], blend: 0.06, detail: c => warts(c, 0.015, 0.0018), paint: c => skinPaint(c), mat: 'wet' }));
    parts.push(blob({ name: 'sole' + s, c: X(0.17, 0.011, -0.085), r: [0.024, 0.009, 0.03], axis: [0, 0, 1], bind: sd + 'foot', lo: [12, 8], detail: c => warts(c, 0.006, 0.0006), paint: c => skinPaint(c, 0), mat: 'wet' }));
    for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.32 + s * 0.4, b0 = X(0.17, 0.012, -0.09), Lt = 0.05 + 0.02 * (k === 3 ? 1 : 0), tip = add(b0, [sin(a) * Lt, -0.008, cos(a) * Lt]);
      parts.push(loft({ name: `toe${s}${k}`, path: [b0, add(b0, mul(add(tip, mul(b0, -1)), 0.5)), tip], rad: table([[0, 0.008, 0.004], [0.8, 0.005, 0.003], [1, 0.006, 0.004]]), ends: [0.1, 0.2], bind: sd + 'foot', lo: [6, 6], paint: c => skinPaint(c, 0), mat: 'wet', veins: false })); }
  }
  if (gulp) { // moss and reeds on his back, and the lantern-lure over his brow
    const R = (() => { let s = 17; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let k = 0; k < 9; k++) { const z = -0.17 + k * 0.035, x = (R() - 0.5) * 0.18; parts.push(blob({ name: 'moss' + k, c: [x, y0 + Ht * 0.92 - abs(x) * 0.4, z], r: [0.05 + R() * 0.03, 0.05 + R() * 0.03, 0.018], axis: [0, 1, 0.2], bind: k < 5 ? 'hips' : 'chest', mat: 'moss', lo: [14, 10],
      detail: c => 0.0035 * fbm(c.x * 200, c.y * 200, c.z * 200, 3) + 0.002 * sst(0.4, 0.8, n3(c.x * 700, c.y * 700, c.z * 700)), paint: c => cmix(hex('#3a5222'), hex('#86a03e'), sst(-0.4, 0.7, fbm(c.x * 90, c.y * 90, c.z * 90, 2)) * 0.8 + 0.2 * c.N[1]) })); }
    for (let k = 0; k < 18; k++) { const z = -0.14 + R() * 0.2, x = (R() - 0.5) * 0.14, base = [x, y0 + Ht * 0.85, z], H = 0.09 + R() * 0.09, lean = [(R() - 0.5) * 0.5, 1, (R() - 0.5) * 0.4];
      parts.push(loft({ name: 'reed' + k, path: [add(base, [0, -0.01, 0]), add(base, mul(norm(lean), H * 0.5)), add(add(base, mul(norm(lean), H)), [lean[0] * 0.03, 0, lean[2] * 0.03])], side: [0, 0, 1], rad: table([[0, 0.0035, 0.0012], [0.7, 0.0025, 0.0009], [1, 0.0003, 0.0003]]), bind: z < -0.03 ? 'hips' : 'chest', lo: [5, 8], noShadow: true,
        paint: c => cmix(hex('#5a6a2a'), hex('#c8b86a'), sst(0.5, 1, c.v)), veins: false })); }
    const st0 = [0, y0 + 0.09, 0.17], st = [[0, y0 + 0.08, 0.15], [0, y0 + 0.17, 0.2], [0, y0 + 0.19, 0.27], [0, y0 + 0.155, 0.32]];
    parts.push(loft({ name: 'lureStalk', path: st, rad: table([[0, 0.007], [1, 0.005]]), ends: [0.05, 0], bind: 'head', lo: [8, 14], detail: c => warts(c, 0.004, 0.0004), paint: c => skinPaint(c, 0), mat: 'wet' }));
    parts.push(blob({ name: 'lure', c: [0, y0 + 0.145, 0.325], r: [0.014, 0.017, 0.014], axis: [0, 1, 0], bind: 'head', mat: 'glass', lo: [14, 10], paint: () => hex('#ffe2a0'), glow: c => 1, veins: false }));
    void st0;
  }
  return { name: gulp ? 'Old Gulp, the fen toad' : 'Fen toad', bones, parts, atlas: gulp ? [2048, 2048] : [1024, 1024], edge: gulp ? 0.012 : 0.016, hiTris: gulp ? 3.2e6 : 1.4e6, veinK: 18, aoDist: 0.12 };
}
