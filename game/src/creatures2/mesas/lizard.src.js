// Source model: the collared lizard of the Red Mesas (a big head, a turquoise body freckled with pale dots, a yellow
// throat, the two black collars round its neck, long toes, a tail twice its body). Fine granular scales.
// Bones: root hips spine chest neck head jaw, tail0..tail5, sprawled legs l_fu l_fl l_ff / l_bu l_bl l_bf (+ r_).
import { B, mirrorBones, loft, blob, table, add, mul } from '../common/model.js';
import { sst, n3, fbm, clamp, swk, scales, cell2, sw } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, abs, max, min, PI, floor } = Math;
export function make() {
  const y = 0.022, body = hex('#3e8a86'), back = hex('#2c6a6a'), belly = hex('#d8d4b0'), dot = hex('#e8e8c8'), head = hex('#c8b44a'), collar = hex('#101010'), collarW = hex('#e8e4d8'), leg = hex('#3a7468');
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]), B('hips', 'root', [0, y, -0.035]), B('spine', 'hips', [0, y + 0.002, 0.0]), B('chest', 'spine', [0, y + 0.002, 0.04]),
    B('neck', 'chest', [0, y + 0.004, 0.06]), B('head', 'neck', [0, y + 0.008, 0.075]), B('jaw', 'head', [0, y + 0.002, 0.08]),
    B('tail0', 'hips', [0, y, -0.055]), B('tail1', 'tail0', [0, y - 0.002, -0.085]), B('tail2', 'tail1', [0, y - 0.004, -0.12]), B('tail3', 'tail2', [0, y - 0.006, -0.16]), B('tail4', 'tail3', [0, y - 0.008, -0.2]), B('tail5', 'tail4', [0, y - 0.01, -0.24]),
    B('l_fu', 'chest', [0.014, y - 0.002, 0.045]), B('l_fl', 'l_fu', [0.034, y - 0.004, 0.05]), B('l_ff', 'l_fl', [0.04, y - 0.018, 0.056]),
    B('l_bu', 'hips', [0.014, y - 0.002, -0.04]), B('l_bl', 'l_bu', [0.04, y - 0.003, -0.032]), B('l_bf', 'l_bl', [0.046, y - 0.018, -0.046]),
  ]);
  const parts = [];
  const sc = (c, s = 0.0016) => scales(c, s, 0.00018) + 0.00006 * n3(c.x * 4000, c.y * 4000, c.z * 4000);
  const freckle = c => { const f = cell2(c.a * 260, c.l * 260); return sst(0.22, 0.1, f.d1) * (f.id > 0.45 ? 1 : 0); };
  const skin = (c, base) => cmul(cmix(base, dot, freckle(c) * 0.75 * sst(-0.3, 0.3, c.N[1])), swk('skin', c.a * 80, c.l * 80, 0.25));
  // body: hips to chest, flattened, with the neck running on into the head
  parts.push(loft({ name: 'torso', path: [[0, y, -0.065], [0, y + 0.001, -0.035], [0, y + 0.003, 0.0], [0, y + 0.003, 0.04], [0, y + 0.004, 0.062], [0, y + 0.006, 0.072]],
    rad: table([[0, 0.009, 0.008], [0.15, 0.014, 0.011], [0.5, 0.017, 0.012], [0.78, 0.014, 0.011], [1, 0.011, 0.01]]), ends: [0, 0.0], bind: { near: ['hips', 'spine', 'chest', 'neck', 'tail0'], pow: 3 },
    detail: sc, paint: c => { const up = c.N[1]; let col = cmix(body, back, sst(0.3, 0.9, up)); col = cmix(col, belly, sst(-0.3, -0.75, up));
      const z = c.z, ring = (z0, w) => sst(w, w * 0.4, abs(z - z0)); col = cmix(col, collar, ring(0.062, 0.0045) * sst(-0.6, -0.2, up)); col = cmix(col, collarW, ring(0.056, 0.0018) * sst(-0.6, -0.1, up)); col = cmix(col, collar, ring(0.05, 0.0035) * sst(-0.6, -0.1, up));
      col = cmix(col, head, sst(0.064, 0.07, z) * 0.8); return skin(c, col); } }));
  // head: a big blunt wedge
  parts.push(loft({ name: 'headL', path: [[0, y + 0.006, 0.066], [0, y + 0.008, 0.078], [0, y + 0.007, 0.09], [0, y + 0.003, 0.1], [0, y + 0.0, 0.104]],
    rad: table([[0, 0.012, 0.01], [0.3, 0.0135, 0.0095], [0.65, 0.011, 0.0075], [0.9, 0.007, 0.005], [1, 0.004, 0.003]]), ends: [0, 0.1], bind: 'head',
    shape: (v, th) => 1 - 0.12 * max(0, sin(th)) ** 4, detail: c => sc(c, 0.0012) + 0.0002 * sst(0.4, 0.9, n3(c.x * 900, c.y * 900, c.z * 900)),
    paint: c => skin(c, cmix(head, hex('#e0d48a'), sst(-0.2, -0.7, c.N[1]))) }));
  parts.push(loft({ name: 'jawL', path: [[0, y - 0.004, 0.07], [0, y - 0.005, 0.085], [0, y - 0.003, 0.1]], rad: table([[0, 0.011, 0.004], [0.6, 0.009, 0.003], [1, 0.004, 0.002]]), ends: [0.1, 0.1], bind: 'jaw',
    detail: c => sc(c, 0.001), paint: c => skin(c, hex('#e8d880')) }));
  for (const s of [1, -1]) {
    parts.push(blob({ name: 'eye' + s, c: [s * 0.0105, y + 0.012, 0.087], r: [0.0032, 0.0032, 0.0032], axis: [s, 0.3, 0.2], mat: 'eye', bind: 'head', lo: [10, 8], flat: true, veins: false, paint: c => c.v > 0.8 ? hex('#040404') : cmix(hex('#c89a40'), hex('#3a2a14'), sst(0.5, 0.8, c.v)) }));
    parts.push(loft({ name: 'lid' + s, path: [[s * 0.0098, y + 0.0128, 0.0835], [s * 0.0118, y + 0.0138, 0.087], [s * 0.0098, y + 0.0128, 0.0905]], rad: table([[0, 0.0012], [0.5, 0.0016], [1, 0.0012]]), bind: 'head', lo: [6, 8], veins: false, paint: () => head }));
    // legs: sprawled out to the side, the long toes splayed
    const side = s > 0 ? 'l_' : 'r_';
    for (const [fb, A, Bp, Cp, foot] of [['f', [s * 0.012, y, 0.045], [s * 0.034, y - 0.004, 0.05], [s * 0.04, y - 0.018, 0.056], [s * 0.044, y - 0.021, 0.064]], ['b', [s * 0.012, y, -0.04], [s * 0.04, y - 0.003, -0.032], [s * 0.046, y - 0.018, -0.046], [s * 0.05, y - 0.021, -0.04]]]) {
      const r = fb === 'f' ? 0.0042 : 0.0058;
      parts.push(loft({ name: `leg${fb}${s}`, path: [add(A, [-s * 0.004, 0.002, 0]), A, Bp, Cp, foot], mir: s, minU: 10, rad: table([[0, r * 1.3], [0.3, r * 1.1], [0.6, r * 0.85], [1, r * 0.6]]), ends: [0.05, 0.1],
        bind: [[fb === 'f' ? 'chest' : 'hips', 0], [side + fb + 'u', 0.15], [side + fb + 'l', 0.45], [side + fb + 'f', 0.8]], blend: 0.06,
        detail: c => sc(c, 0.0012), paint: c => skin(c, cmix(leg, belly, sst(-0.3, -0.8, c.N[1]) * 0.6)) }));
      for (let k = 0; k < 5; k++) { // five long toes, fanned
        const a = (k - 2) * 0.42 + (fb === 'f' ? 0.1 : -0.25), Lt = (fb === 'f' ? 0.011 : 0.016) * (k === 3 ? 1.3 : k === 4 ? 0.7 : 1 - abs(k - 3) * 0.12), b0 = add(foot, [0, -0.001, 0]);
        const tip = add(b0, [s * sin(a) * Lt, -0.0015, cos(a) * Lt]);
        parts.push(loft({ name: `toe${fb}${s}${k}`, path: [b0, add(b0, mul([tip[0] - b0[0], tip[1] - b0[1], tip[2] - b0[2]], 0.5)), tip], rad: table([[0, 0.0016], [0.7, 0.001], [1, 0.0003]]), bind: side + fb + 'f', lo: [5, 6], noShadow: true,
          paint: c => cmix(leg, hex('#1a1612'), sst(0.8, 1, c.v)), veins: false }));
      }
    }
  }
  // the long tail
  const tb = [['hips', 0], ['tail0', 0.06], ['tail1', 0.2], ['tail2', 0.36], ['tail3', 0.53], ['tail4', 0.7], ['tail5', 0.86]];
  parts.push(loft({ name: 'tail', path: [[0, y, -0.05], [0, y - 0.002, -0.085], [0, y - 0.005, -0.14], [0, y - 0.009, -0.2], [0, y - 0.012, -0.26], [0, y - 0.014, -0.3]], seam: PI / 2,
    rad: table([[0, 0.009, 0.008], [0.2, 0.007, 0.0065], [0.6, 0.004, 0.004], [1, 0.0008, 0.0008]]), ends: [0, 0.04], bind: tb, blend: 0.06,
    detail: c => scales(c, 0.0018, 0.0002), paint: c => { let col = cmix(cmix(body, hex('#8a9a6a'), sst(0.2, 0.8, c.v)), belly, sst(-0.3, -0.75, c.N[1])); col = cmix(col, hex('#3a4a3a'), 0.4 * sst(0.4, 0.6, sin(c.l * 120)) * sst(0.4, 0.9, c.v)); return skin(c, col); } }));
  return { name: 'Collared lizard', bones, parts, atlas: [1024, 512], edge: 0.0017, hiTris: 1.2e6, veinK: 70, aoDist: 0.025 };
}
