// Source model: the rattlesnake of the Red Mesas (diamonds down its back, a black-and-white banded tail ending in the
// rattle, a broad head with heat pits) and its recolour, the sand viper of the Glass Desert (shorter and stout, pale sand
// with soft blotches, a horn over each eye). One snake, two paintings (the master list: one snake, recoloured).
// Bones: a chain from the middle out both ways, so the head can rise while the tail lies on the ground:
//   mid, f0..f5 toward the head, then head, jaw, tongue; b0..b6 toward the tail, then rattle.
import { B, loft, blob, table, add } from '../common/model.js';
import { sst, n3, fbm, clamp, swk, scales, cell2, sw } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, abs, max, min, PI, floor } = Math;
export function make(kind = 'rattle') {
  const V = kind === 'viper', L = V ? 0.62 : 1.15, R = V ? 0.03 : 0.032, y = R * 0.95;
  const C = V ? { ground: hex('#d8c094'), pale: hex('#eadcb8'), blot: hex('#a8865a'), dark: hex('#7a5e3e'), belly: hex('#f0e6d0'), head: hex('#cbb084') }
    : { ground: hex('#a89474'), pale: hex('#e2d6b8'), blot: hex('#5a4636'), dark: hex('#2e241c'), belly: hex('#e8dcc4'), head: hex('#8e7a5e') };
  const z = v => -L * 0.5 + L * v; // along the body: tail (v 0) to the snout (v 1)
  const NF = 6, NB = 7, bones = [B('root', null, [0, 0, 0]), B('mid', 'root', [0, y, z(0.5)])];
  for (let k = 0; k < NF; k++) bones.push(B('f' + k, k ? 'f' + (k - 1) : 'mid', [0, y, z(0.5 + (k + 1) * 0.4 / (NF + 1))]));
  bones.push(B('head', 'f' + (NF - 1), [0, y, z(0.915)]), B('jaw', 'head', [0, y - R * 0.3, z(0.93)]), B('tongue', 'jaw', [0, y - R * 0.15, z(0.985)]));
  for (let k = 0; k < NB; k++) bones.push(B('b' + k, k ? 'b' + (k - 1) : 'mid', [0, y, z(0.5 - (k + 1) * 0.42 / (NB + 1))]));
  bones.push(B('rattle', 'b' + (NB - 1), [0, y, z(0.035)]));
  // the body's bind: along v, tail to head
  const bind = [['rattle', 0], ...Array.from({ length: NB }, (_, i) => ['b' + (NB - 1 - i), 0.04 + i * 0.42 / NB]), ['mid', 0.47], ...Array.from({ length: NF }, (_, i) => ['f' + i, 0.53 + i * 0.4 / NF]), ['head', 0.93]];
  const scaleD = c => scales(c, R * 0.42, R * 0.03) + (c.sn < -0.6 ? R * 0.02 * sst(0.25, 0.0, abs(((c.l / (R * 0.45)) % 1) - 0.5)) : 0);
  // the pattern: diamonds (rattlesnake) or soft blotches (viper) down the back, by length along the body
  const pattern = c => {
    const top = sst(-0.3, 0.6, c.sn), side = c.cs, l = c.l / (R * (V ? 4.2 : 5.2));
    if (V) { const b = cell2(l * 1.0, side * 1.3 + 4); return cmix(cmix(C.ground, C.blot, sst(0.42, 0.2, b.d1) * (0.5 + 0.5 * top) * 0.75), C.pale, 0.25 * sst(0.4, 0.9, n3(c.x * 90, c.y * 90, c.z * 90))); }
    const ph = l - floor(l), dx = abs(ph - 0.5) * 2, dy = abs(c.th - PI / 2) / (PI * 0.42);
    const d = dx + dy; let col = C.ground;
    col = cmix(col, C.pale, sst(0.95, 0.85, d) * top); col = cmix(col, C.blot, sst(0.82, 0.72, d) * top); col = cmix(col, C.dark, sst(0.84, 0.8, d) * sst(0.72, 0.76, d) * top * 0.6);
    col = cmix(col, C.blot, sst(0.5, 0.7, abs(side)) * sst(0.6, 0.3, abs(ph - 0.25) * 2) * 0.4);
    return col;
  };
  const parts = [];
  parts.push(loft({ name: 'body', path: [[0, y, z(0.0)], [0, y, z(0.08)], [0, y, z(0.3)], [0, y, z(0.55)], [0, y, z(0.8)], [0, y, z(0.9)], [0, y + R * 0.08, z(0.93)]],
    rad: table([[0, R * 0.32, R * 0.3], [0.06, R * 0.45, R * 0.42], [0.25, R * 0.85, R * 0.8], [0.5, R * 1.0, R * 0.92], [0.75, R * 0.9, R * 0.85], [0.88, R * 0.62, R * 0.6], [0.93, R * 0.68, R * 0.55], [1, R * 0.8, R * 0.5]]),
    shape: (v, th) => 1 - 0.18 * max(0, -sin(th)) ** 2, ends: [0.01, 0], bind, blend: 0.05,
    detail: scaleD,
    paint: c => { let col = pattern(c); col = cmix(col, C.belly, sst(-0.55, -0.85, c.sn));
      if (!V) { const band = sst(0.16, 0.12, c.v) * sst(0.02, 0.05, c.v); col = cmix(col, (floor(c.l / (R * 1.4)) % 2) ? hex('#141010') : hex('#d8d2c4'), band); } // the banded tail
      return cmul(col, swk('skin', c.a * 22, c.l * 22, 0.25)); } }));
  // the head: broad at the jowls, a flat crown, a blunt snout
  const hz0 = z(0.905), hz1 = z(0.995);
  parts.push(loft({ name: 'headS', path: [[0, y + R * 0.05, hz0], [0, y + R * 0.12, hz0 + (hz1 - hz0) * 0.4], [0, y + R * 0.08, hz0 + (hz1 - hz0) * 0.85], [0, y - R * 0.02, hz1]],
    rad: table([[0, R * 0.78, R * 0.52], [0.3, R * 1.18, R * 0.6], [0.7, R * 0.82, R * 0.5], [1, R * 0.28, R * 0.22]]), ends: [0, 0.12], bind: 'head',
    shape: (v, th) => 1 - 0.25 * max(0, sin(th)) ** 4 * sst(0.2, 0.6, v), // the flat crown
    detail: c => scales(c, R * 0.3, R * 0.02), paint: c => { let col = cmix(C.head, C.belly, sst(-0.3, -0.8, c.sn)); if (!V) col = cmix(col, C.pale, sst(0.06, 0.0, abs(c.th - PI * 0.2) - 0.02) * 0.6); return cmul(col, swk('skin', c.a * 25, c.l * 25, 0.2)); } }));
  parts.push(loft({ name: 'jawS', path: [[0, y - R * 0.32, hz0 + 0.004], [0, y - R * 0.36, hz0 + (hz1 - hz0) * 0.5], [0, y - R * 0.22, hz1 - 0.004]], rad: table([[0, R * 0.7, R * 0.2], [0.6, R * 0.6, R * 0.16], [1, R * 0.2, R * 0.08]]), ends: [0.1, 0.1], bind: 'jaw',
    paint: () => C.belly, detail: c => scales(c, R * 0.25, R * 0.01) }));
  for (const s of [1, -1]) {
    const ec = [s * R * 0.7, y + R * 0.3, hz0 + (hz1 - hz0) * 0.62];
    parts.push(blob({ name: 'eye' + s, c: ec, r: [R * 0.17, R * 0.17, R * 0.17], axis: [s, 0.35, 0.3], mat: 'eye', bind: 'head', lo: [12, 8], flat: true, veins: false,
      paint: c => { const slit = abs(c.cs) < 0.18 && c.v > 0.65; return slit ? hex('#050404') : c.v > 0.55 ? cmix(hex('#c8a040'), hex('#6a4a18'), sst(0.6, 0.95, c.v)) : C.dark; } }));
    // the brow scale over the eye (a horn on the viper)
    parts.push(loft({ name: 'brow' + s, path: [[s * R * 0.62, y + R * 0.42, ec[2] - R * 0.25], [s * R * 0.7, y + R * 0.52, ec[2]], V ? [s * R * 0.78, y + R * 1.1, ec[2] - R * 0.05] : [s * R * 0.66, y + R * 0.5, ec[2] + R * 0.2]], rad: table([[0, R * 0.16, R * 0.1], [0.5, R * 0.13, R * 0.1], [1, R * 0.02, R * 0.02]]),
      ends: [0.2, 0.05], bind: 'head', lo: [8, 6], mat: 'horn', paint: () => cmix(C.head, C.dark, 0.3), veins: false }));
    parts.push(blob({ name: 'pit' + s, c: [s * R * 0.5, y + R * 0.08, hz0 + (hz1 - hz0) * 0.85], r: [R * 0.08, R * 0.06, R * 0.08], axis: [s, 0, 0.4], mat: 'wet', bind: 'head', lo: [8, 6], paint: () => hex('#120c0a'), veins: false }));
  }
  // the forked tongue (flicks out on its own bone)
  for (const s of [1, -1]) parts.push(loft({ name: 'tongue' + s, path: [[0, y - R * 0.15, hz1 - R * 2.2], [0, y - R * 0.16, hz1 - R * 1.3], [s * R * 0.06, y - R * 0.17, hz1 - R * 0.7], [s * R * 0.2, y - R * 0.2, hz1 - R * 0.25]],
    rad: table([[0, R * 0.05], [0.6, R * 0.035], [1, R * 0.006]]), bind: 'tongue', lo: [5, 8], mat: 'wet', noShadow: true, paint: () => hex('#1a0a10'), veins: false }));
  if (!V) { // the rattle: eight hollow buttons, each a little smaller
    for (let k = 0; k < 8; k++) { const zz = z(0.0) - R * 0.12 - k * R * 0.36, r = R * (0.42 - k * 0.022);
      parts.push(blob({ name: 'rattle' + k, c: [0, y, zz], r: [r * 1.05, r * 0.7, R * 0.24], axis: [0, 0, 1], bind: 'rattle', mat: 'horn', lo: [14, 8], shape: (v, th) => 1 - 0.18 * Math.abs(Math.cos(th)) ** 6,
        detail: c => 0.0015 * sst(0.3, 0.0, abs(c.v - 0.5)), paint: c => cmix(hex('#cbbb98'), hex('#7a6a50'), sst(0.2, 0.0, abs(c.v - 0.5)) * 0.6), veins: false }));
    }
  }
  return { name: V ? 'Sand viper' : 'Rattlesnake', bones, parts, atlas: [1024, 512], edge: V ? 0.0029 : 0.0044, hiTris: 1.2e6, veinK: 18, aoDist: 0.05 };
}
