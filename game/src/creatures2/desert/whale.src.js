// Source model: Old Sounding, the sand whale (the great beast of the Glass Desert): a whale that swims under the dunes and
// sounds at night. A long knobbed head, a pleated throat, the long pale flippers, a broad fluke; its skin scoured by sand
// to the colours of dune shadow, pale scars, and beads of desert glass grown on it like barnacles.
// Built 6 m long; the catalog makes it a great beast. Bones: root, head (the whole body's root), jaw, s0..s6 back to the
// tail, l_fin r_fin, fluke. Whales bend up and down: its moves turn the s-bones about x.
import { B, loft, blob, table, add, mul, sub } from '../common/model.js';
import { sst, n3, fbm, clamp, swk, cell2, sw, wrinkles } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, abs, max, min, PI, floor, pow } = Math;
export function make() {
  const back = hex('#6a5e50'), side = hex('#8a7a62'), belly = hex('#d6cbb2'), scar = hex('#e0d6c0'), glassC = hex('#a8d4d0'), dark = hex('#3a322a');
  const Y = 0.75, NS = 7;
  const bones = [B('root', null, [0, 0, 0]), B('head', 'root', [0, Y, 1.9]), B('jaw', 'head', [0, Y - 0.3, 2.2])];
  for (let k = 0; k < NS; k++) bones.push(B('s' + k, k ? 's' + (k - 1) : 'head', [0, Y + 0.05 - k * 0.02, 1.3 - k * 0.6]));
  bones.push(B('fluke', 's6', [0, Y - 0.1, -2.75]), B('l_fin', 's0', [0.5, Y - 0.35, 1.15]), B('r_fin', 's0', [-0.5, Y - 0.35, 1.15]));
  // along the body, v runs from the tail (0) to the snout (1): each bone takes over where it sits
  const bind = [['s6', 0], ['s5', 0.13], ['s4', 0.245], ['s3', 0.36], ['s2', 0.47], ['s1', 0.58], ['s0', 0.69], ['head', 0.81]];
  const parts = [];
  const scars = c => sst(0.03, 0.0, abs(n3(c.x * 1.4, c.y * 4, c.z * 0.6) - 0.1)) * sst(0.3, 0.7, n3(c.x * 0.5, c.y * 0.5, c.z * 0.5) + 0.3);
  const skinCol = c => { const up = c.sn; let col = cmix(side, back, sst(-0.1, 0.7, up)); col = cmix(col, belly, sst(-0.3, -0.75, up));
    col = cmix(col, dark, 0.25 * sst(0.3, 0.8, fbm(c.x * 1.5, c.y * 1.5, c.z * 1.5, 3) * 0.5 + 0.5)); col = cmix(col, scar, scars(c) * 0.75);
    return cmul(col, swk('skin', c.a * 3, c.l * 3, 0.3)); };
  // the body, tail (v 0) to the snout (v 1): deep in the chest, narrowing to the tail stock
  parts.push(loft({ name: 'body', path: [[0, Y - 0.08, -2.7], [0, Y - 0.04, -2.1], [0, Y + 0.02, -1.0], [0, Y + 0.08, 0.2], [0, Y + 0.05, 1.3], [0, Y - 0.05, 2.1], [0, Y - 0.14, 2.65]],
    rad: table([[0, 0.12, 0.16], [0.12, 0.22, 0.28], [0.35, 0.52, 0.55], [0.6, 0.72, 0.7], [0.78, 0.68, 0.66], [0.9, 0.5, 0.5], [1, 0.18, 0.2]]),
    shape: (v, th) => 1 + 0.08 * max(0, -sin(th)) * sst(0.6, 0.9, v) - 0.12 * max(0, sin(th)) ** 3 * sst(0.75, 0.95, v), ends: [0.02, 0.06], bind, blend: 0.05,
    detail: c => { const up = c.sn; const pleat = -0.012 * sst(0.2, 1, abs(sin(c.a * 22))) * sst(-0.4, -0.75, up) * sst(0.55, 0.65, c.v) * sst(0.98, 0.9, c.v); // the throat pleats
      const knob = 0.04 * sst(0.25, 0.0, cell2(c.a * 3, c.l * 3).d1) * sst(0.88, 0.95, c.v) * sst(0.0, 0.5, up); // the knobs on the head
      return pleat + knob + wrinkles(c, 6, 0.006) + 0.004 * n3(c.x * 20, c.y * 20, c.z * 20) - 0.006 * scars(c); },
    paint: c => { let col = skinCol(c); col = cmix(col, cmix(belly, back, 0.4), sst(0.2, 1, abs(sin(c.a * 22))) * sst(-0.4, -0.75, c.sn) * sst(0.55, 0.65, c.v) * 0.4); return col; } }));
  // the lower jaw
  parts.push(loft({ name: 'jawW', path: [[0, Y - 0.38, 1.4], [0, Y - 0.46, 2.0], [0, Y - 0.36, 2.5], [0, Y - 0.22, 2.68]], rad: table([[0, 0.5, 0.2], [0.5, 0.46, 0.18], [0.85, 0.28, 0.12], [1, 0.1, 0.06]]), ends: [0, 0.08], bind: 'jaw',
    detail: c => -0.01 * sst(0.2, 1, abs(sin(c.a * 22))) * sst(0.0, -0.6, c.sn) + wrinkles(c, 8, 0.004), paint: c => cmix(skinCol(c), belly, sst(0.2, -0.6, c.sn) * 0.6) }));
  // the long flippers, pale beneath, with knobs on their front edge
  for (const s of [1, -1]) {
    const b0 = [s * 0.55, Y - 0.32, 1.15];
    parts.push(loft({ name: 'fin' + s, path: [b0, add(b0, [s * 0.5, -0.18, -0.15]), add(b0, [s * 1.1, -0.36, -0.42]), add(b0, [s * 1.55, -0.46, -0.72])], side: [0, 1, 0], mir: s,
      rad: v => [0.26 * (1 - 0.55 * v) * Math.sqrt(sst(1, 0.88, v)), 0.05 * (1 - 0.6 * v) + 0.006], shape: (v, th) => 1 + 0.12 * sin(v * 26) * sst(0.5, 1, cos(th)), ends: [0, 0.05], bind: s > 0 ? 'l_fin' : 'r_fin',
      detail: c => 0.015 * sst(0.3, 0.0, cell2(c.a * 6, c.l * 4).d1) * sst(0.3, 0.9, cos(c.th)) + wrinkles(c, 10, 0.003), paint: c => cmix(skinCol(c), scar, sst(0.0, -0.8, c.sn) * 0.85) }));
    const ec = [s * 0.56, Y - 0.2, 1.95];
    parts.push(blob({ name: 'eye' + s, c: ec, r: [0.045, 0.04, 0.05], axis: [s, 0, 0.3], mat: 'eye', bind: 'head', lo: [12, 8], flat: true, veins: false, paint: c => c.v > 0.7 ? hex('#050404') : hex('#2a2018') }));
  }
  // the fluke
  parts.push(loft({ name: 'flukeW', path: [[1.0, Y - 0.12, -3.05], [0.5, Y - 0.1, -2.85], [0, Y - 0.09, -2.72], [-0.5, Y - 0.1, -2.85], [-1.0, Y - 0.12, -3.05]], side: [0, 0, 1],
    rad: v => [0.3 * (0.35 + 0.65 * sin(PI * v)) * Math.sqrt(sst(0, 0.08, v)) * Math.sqrt(sst(1, 0.92, v)), 0.045 * (0.3 + 0.7 * sin(PI * v))], off: (v, th) => [-0.1 * (1 - sin(PI * v)), 0, 0], ends: [0.04, 0.04],
    bind: 'fluke', detail: c => wrinkles(c, 8, 0.003) + 0.01 * sst(0.4, 1, sin(c.a * 40)) * sst(0.9, 1, abs(cos(c.th))), paint: c => cmix(skinCol(c), belly, sst(0.0, -0.8, c.sn) * 0.7) }));
  // beads of desert glass grown on its back and head, like barnacles
  const bodyP = parts[0];
  for (let i = 0; i < 24; i++) { // on the upper half of the body, from the shoulders to the snout, a few on the tail stock
    const v = 0.25 + 0.7 * ((i * 0.618) % 1), u = 0.5 + 0.17 * sin(i * 2.39996), e = bodyP.eval(u, v), f = bodyP.frame(v), n = sub(e.P, f.p), nl = Math.hypot(...n) || 1, N = n.map(x => x / nl);
    const r = 0.035 + 0.035 * ((i * 7) % 5) / 5, z = e.P[2], bone = v > 0.81 ? 'head' : ['s6', 's5', 's4', 's3', 's2', 's1', 's0'][[0, 0.13, 0.245, 0.36, 0.47, 0.58, 0.69].filter(x => x <= v).length - 1];
    void z;
    parts.push(blob({ name: 'glass' + i, c: add(e.P, mul(N, r * 0.25)), r: [r, r * 0.7, r * 1.2], axis: N, bind: bone, mat: 'glass', lo: [8, 6], noShadow: true,
      detail: c => 0.006 * sst(0.2, 0.0, cell2(c.a * 60, c.l * 60).d1), paint: c => cmix(glassC, hex('#e8f4f0'), 0.4 * n3(c.x * 40, c.y * 40, c.z * 40) + 0.3), veins: false }));
  }
  return { name: 'Old Sounding, the sand whale', bones, parts, atlas: [2048, 1024], edge: 0.037, hiTris: 2.8e6, veinK: 2, aoDist: 1.0 };
}
