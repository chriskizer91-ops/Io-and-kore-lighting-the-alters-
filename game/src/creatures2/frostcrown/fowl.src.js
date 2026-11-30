// Source models: two birds on one body plan (the owl's bones, so the shared wing-folding works):
//   the ptarmigan of Frostcrown Peaks: plump, white in winter, black tail feathers hidden under white, a black stripe
//     through the eye and a small red comb over it, feet feathered like snowshoes;
//   the vulture of the Red Mesas: dark brown-black, a bare red wrinkled head, an ivory hooked bill, long broad wings
//     with silver flight feathers beneath and spread "fingers" at the tips, pale bare legs.
// Wings are modelled open (for flight); the moves fold them along the body when it stands.
// Bones: root hips chest neck head tail, l_leg l_foot, l_wing0 l_wing1 l_wing2 (+ r_).
import { B, mirrorBones, loft, blob, table, add, mul, sub } from '../common/model.js';
import { feathers, fur, sst, n3, fbm, clamp, swk, cell2, wrinkles, scales } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, PI, abs, max, min } = Math;
export function make(kind = 'ptarmigan') {
  const V = kind === 'vulture';
  // size: everything below is drawn for the ptarmigan and scaled for the vulture
  const k = V ? 2.4 : 1, P = (x, y, z) => [x * k, y * k, z * k];
  const C = V ? { body: hex('#2e2620'), back: hex('#3a3026'), edge: hex('#5a4a3a'), under: hex('#a8a49c'), head: hex('#b84a3c'), beak: hex('#e8dcc0'), leg: hex('#c8b4a8'), tail: hex('#2a221c') }
    : { body: hex('#f4f2ee'), back: hex('#eceae4'), edge: hex('#dcdad4'), under: hex('#f8f8f6'), head: hex('#f2f0ec'), beak: hex('#141212'), leg: hex('#f6f4f0'), tail: hex('#141210') };
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]), B('hips', 'root', P(0, 0.08, -0.03)), B('chest', 'hips', P(0, V ? 0.17 : 0.155, 0.03)), B('neck', 'chest', P(0, V ? 0.22 : 0.21, 0.075)), B('head', 'neck', P(0, V ? 0.245 : 0.245, V ? 0.088 : 0.1)), B('tail', 'hips', P(0, 0.095, -0.1)),
    B('l_leg', 'hips', P(0.028, 0.075, 0.0)), B('l_foot', 'l_leg', P(0.03, 0.014, 0.018)),
    B('l_wing0', 'chest', P(0.05, 0.175, 0.03)), B('l_wing1', 'l_wing0', P(V ? 0.17 : 0.14, 0.18, 0.012)), B('l_wing2', 'l_wing1', P(V ? 0.3 : 0.22, 0.182, -0.008)),
  ]);
  const parts = [];
  const fp = (c, base, kk = 1) => cmul(base, swk('fur2', c.a * 10 / k, c.l * 7 / k, (V ? 0.35 : 0.2) * kk) * (0.94 + 0.1 * clamp(c.h / (0.001 * k), -1, 1)));
  // the body: plump (the ptarmigan) or long and deep (the vulture)
  parts.push(loft({ name: 'body', path: [P(0, 0.075, -0.12), P(0, 0.1, -0.065), P(0, 0.13, 0.0), P(0, 0.165, 0.055), P(0, 0.21, 0.08)],
    rad: v => { const r = (V ? table([[0, 0.02, 0.018], [0.2, 0.06, 0.056], [0.5, 0.068, 0.066], [0.8, 0.055, 0.056], [1, 0.03, 0.03]]) : table([[0, 0.02, 0.02], [0.2, 0.07, 0.062], [0.5, 0.084, 0.078], [0.8, 0.066, 0.066], [1, 0.034, 0.034]]))(v); return [r[0] * k, r[1] * k]; },
    ends: [0.05, 0], bind: { near: ['hips', 'chest', 'neck'], pow: 3 }, detail: c => feathers(c, 0.011 * k, 0.0008 * k),
    paint: c => { const up = c.N[1]; let col = cmix(C.body, C.back, sst(0.2, 0.8, up)); col = cmix(col, C.under, sst(-0.2, -0.7, up) * (V ? 0.2 : 1)); if (V) col = cmix(col, C.edge, 0.3 * sst(0.4, 0.8, sin(c.l * 300 / k) * sin(c.a * 200 / k))); return fp(c, col); } }));
  // the neck: the vulture's ruff of feathers at its base and a bare neck; the ptarmigan's is all feathers
  parts.push(loft({ name: 'neckF', path: [P(0, 0.19, 0.06), P(0, 0.215, 0.075), P(0, 0.235, V ? 0.084 : 0.092), P(0, 0.248, V ? 0.09 : 0.1)], rad: v => { const r = V ? 0.034 - 0.018 * v : 0.032 - 0.004 * v; return [r * k, r * k]; }, bind: [['chest', 0], ['neck', 0.3], ['head', 0.85]],
    detail: c => V ? feathers(c, 0.006 * k, 0.0008 * k) * sst(0.55, 0.3, c.v) + wrinkles(c, 400 / k, 0.0003 * k) * sst(0.4, 0.7, c.v) : feathers(c, 0.008, 0.0006),
    paint: c => V ? cmix(fp(c, C.body), C.head, sst(0.45, 0.65, c.v)) : fp(c, C.head) }));
  // the head
  const hc = P(0, V ? 0.252 : 0.256, V ? 0.1 : 0.114), hr = V ? [0.016, 0.016, 0.022] : [0.034, 0.033, 0.038];
  parts.push(blob({ name: 'headB', c: hc, r: hr.map(x => x * k), axis: [0, -0.15, 1], bind: 'head', lo: [24, 18],
    detail: c => V ? wrinkles(c, 350 / k, 0.0004 * k) + 0.0003 * k * sst(0.6, 1, n3(c.x * 900 / k, c.y * 900 / k, c.z * 900 / k)) : feathers(c, 0.007, 0.0005),
    paint: c => { if (V) return cmul(cmix(C.head, hex('#8a2a24'), 0.35 * sst(0.3, 0.8, n3(c.x * 400 / k, c.y * 400 / k, c.z * 400 / k))), swk('skin', c.a * 60 / k, c.l * 60 / k, 0.3));
      const x = abs(c.x), stripe = sst(0.006, 0.002, abs(c.y - 0.258 - 0.15 * (c.z - 0.13))) * sst(0.09, 0.11, c.z) * sst(0.012, 0.02, x); return fp(c, cmix(C.head, hex('#121010'), stripe * 0.95)); } }));
  // the bill: the vulture's long hooked ivory bill, the ptarmigan's small black one
  const bb = add(hc, [0, V ? 0.004 * k : -0.002, hr[2] * k * 0.8]);
  parts.push(loft({ name: 'bill', path: V ? [bb, add(bb, [0, 0.0, 0.016 * k]), add(bb, [0, -0.004 * k, 0.026 * k]), add(bb, [0, -0.012 * k, 0.03 * k]), add(bb, [0, -0.016 * k, 0.026 * k])] : [bb, add(bb, [0, -0.002, 0.012]), add(bb, [0, -0.008, 0.016])],
    rad: V ? table([[0, 0.009 * k, 0.011 * k], [0.4, 0.006 * k, 0.008 * k], [0.75, 0.003 * k, 0.004 * k], [1, 0.0006 * k, 0.0006 * k]]) : table([[0, 0.007, 0.007], [0.6, 0.004, 0.004], [1, 0.0005, 0.0005]]), ends: [0.1, 0], bind: 'head', mat: 'horn', lo: [10, 10],
    paint: c => V ? cmix(C.beak, hex('#c8b490'), 0.3 * sst(0.5, 1, c.v)) : C.beak, veins: false }));
  for (const s of [1, -1]) {
    const ec = V ? add(hc, [s * 0.013 * k, 0.005 * k, 0.006 * k]) : add(hc, [s * 0.025, 0.006, 0.012]);
    parts.push(blob({ name: 'eye' + s, c: ec, r: [(V ? 0.0035 : 0.0055) * k, (V ? 0.0035 : 0.0055) * k, (V ? 0.0035 : 0.0055) * k], axis: [s, 0.1, 0.3], bind: 'head', mat: 'eye', lo: [12, 8], flat: true, veins: false, paint: c => c.v > 0.65 ? hex('#050404') : hex(V ? '#3a1c10' : '#1a1210') }));
    if (!V) parts.push(loft({ name: 'comb' + s, path: [add(ec, [s * 0.0, 0.006, -0.008]), add(ec, [s * 0.003, 0.009, 0.0]), add(ec, [s * 0.0, 0.007, 0.008])], rad: table([[0, 0.0025, 0.002], [0.5, 0.004, 0.003], [1, 0.0022, 0.002]]), bind: 'head', lo: [8, 8], detail: c => 0.0003 * sin(c.l * 2000), paint: () => hex('#d83a2a'), veins: false }));
    // the wings, open: the vulture's long and broad with fingered tips, silver beneath; the ptarmigan's short and round
    const sd = s > 0 ? 'l_' : 'r_', X = (x, y, z) => P(s * x, y, z), span = V ? 0.44 : 0.29;
    parts.push(loft({ name: 'wing' + s, path: [X(0.045, 0.176, 0.03), X(span * 0.35, 0.18, 0.016), X(span * 0.7, 0.183, -0.004), X(span, 0.185, -0.03)], side: [0, 0, 1], mir: s,
      rad: v => [(V ? 0.072 - 0.016 * v : 0.08 - 0.03 * v) * k * Math.sqrt(sst(0, 0.08, v)) * Math.sqrt(sst(1, V ? 0.9 : 0.84, v)), 0.006 * k * (1 - 0.6 * v)], off: (v, th) => [-(V ? 0.04 : 0.035) * k + 0.015 * k * v, 0, 0],
      shape: (v, th) => 1 + (V ? 0.22 * max(0, sin(v * 40)) * sst(0.72, 0.9, v) : 0.06 * sin(v * 40)) * sst(0.3, 1, -cos(th)), bind: [[sd + 'wing0', 0], [sd + 'wing1', 0.33], [sd + 'wing2', 0.66]], blend: 0.08,
      detail: c => -cos(c.th) > 0.2 ? feathers({ ...c, a: c.a * 0.4 }, 0.045 * k, 0.0012 * k, 1.2) : feathers(c, 0.012 * k, 0.0009 * k),
      paint: c => { const trail = sst(-0.1, -0.7, cos(c.th)), under = sst(0.1, -0.5, c.N[1]);
        if (V) { let col = cmix(C.body, C.edge, 0.25 * sst(0.4, 0.9, sin(c.a * 150 / k) * 0.5 + 0.5)); col = cmix(col, C.under, under * trail * 0.9); return fp(c, col); }
        let col = cmix(C.body, C.back, 0.3); col = cmix(col, hex('#2a2622'), trail * sst(0.85, 0.95, c.v) * 0.5); return fp(c, col); } }));
    // the legs: the ptarmigan's feathered to the toes, the vulture's bare and pale
    parts.push(loft({ name: 'leg' + s, path: [X(0.026, 0.09, 0.0), X(0.029, 0.05, 0.008), X(0.03, 0.016, 0.018)], rad: v => { const r = V ? 0.008 - 0.002 * v : 0.016 - 0.003 * v; return [r * k, r * k]; }, ends: [0.1, 0.1], bind: [['hips', 0], [sd + 'leg', 0.2], [sd + 'foot', 0.9]], lo: [10, 8],
      detail: c => V ? scales(c, 0.004 * k, 0.0003 * k) : fur(c, 0.0018), paint: c => V ? C.leg : fp(c, C.leg) }));
    for (const [kk, ang] of [[0, 0.32], [1, -0.05], [2, -0.42], [3, 2.9]]) { const b0 = X(0.03, 0.013, 0.02), L = (kk === 3 ? 0.014 : 0.026) * k, tip = add(b0, [s * sin(ang) * L, -0.008 * k, cos(ang) * L]);
      parts.push(loft({ name: `toe${s}${kk}`, path: [b0, add(b0, mul(sub(tip, b0), 0.6)), tip, add(tip, [0, -0.004 * k, 0.003 * k * cos(ang)])], rad: v => { const r = (V ? 0.0035 : 0.005) * (1 - 0.7 * sst(0.6, 1, v)); return [r * k, r * k]; }, bind: sd + 'foot', lo: [6, 8],
        detail: c => V ? scales(c, 0.003 * k, 0.0002 * k) : fur(c, 0.0015) * sst(0.85, 0.6, c.v), paint: c => cmix(V ? C.leg : C.leg, hex('#1a1614'), sst(0.75, 0.9, c.v)), veins: false })); }
  }
  // the tail: the vulture's long and squared; the ptarmigan's short fan, black beneath its white coverts
  parts.push(loft({ name: 'tailF', path: [P(0, 0.1, -0.1), P(0, 0.085, -0.135), P(0, V ? 0.065 : 0.075, V ? -0.2 : -0.16)], side: [1, 0, 0], rad: v => { const r = V ? [0.04 + 0.012 * v, 0.008 - 0.004 * v] : [0.035 + 0.025 * v, 0.008 - 0.004 * v]; return [r[0] * k, r[1] * k]; }, ends: [0.05, 0.05], bind: 'tail', lo: [12, 8],
    detail: c => feathers({ ...c, a: c.a * 0.4 }, 0.035 * k, 0.001 * k), paint: c => V ? fp(c, C.tail) : fp(c, cmix(C.tail, C.body, sst(0.0, 0.6, c.N[1]) * sst(0.75, 0.4, c.v))) }));
  return { name: V ? 'Vulture' : 'Ptarmigan', bones, parts, atlas: [1024, 1024], edge: V ? 0.0125 : 0.0047, hiTris: 1.4e6, veinK: V ? 12 : 30, aoDist: 0.08 * k };
}
