// Source model: Old Shellback, the mesa tortoise (the great beast of the Red Mesas). A tortoise so old and big that its
// shell looks like a small mesa: steep red sandstone sides laid in strata, worn scutes, a flat top with desert flowers and
// prickly pear growing on it. Legs like pillars of scaled hide, an old wrinkled head with a horn beak.
// Built at 1.3 m tall; the catalog makes it a great beast. Bones: root body neck0 neck1 head jaw tail, quad legs
// l_fu l_fl l_ff / l_bu l_bl l_bf (+ r_), so it shares the four-legged moves' names.
import { B, mirrorBones, loft, blob, table, add, mul, sub, norm } from '../common/model.js';
import { sst, n3, fbm, clamp, swk, cell2, sw, wrinkles, scales } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, abs, max, min, PI, floor, pow } = Math;
export function make() {
  const sand1 = hex('#b4643a'), sand2 = hex('#c8844a'), sand3 = hex('#8e4a2c'), cap = hex('#c8a070'), groove = hex('#5a2e1c'), skinC = hex('#7a6a5a'), skinD = hex('#4e4238'), beak = hex('#3a3028');
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]), B('body', 'root', [0, 0.75, 0]), B('neck0', 'body', [0, 0.62, 0.8]), B('neck1', 'neck0', [0, 0.7, 1.0]), B('head', 'neck1', [0, 0.78, 1.16]), B('jaw', 'head', [0, 0.72, 1.24]), B('tail', 'body', [0, 0.5, -0.92]),
    B('l_fu', 'body', [0.52, 0.6, 0.58]), B('l_fl', 'l_fu', [0.62, 0.36, 0.66]), B('l_ff', 'l_fl', [0.64, 0.08, 0.7]),
    B('l_bu', 'body', [0.5, 0.58, -0.6]), B('l_bl', 'l_bu', [0.58, 0.34, -0.66]), B('l_bf', 'l_bl', [0.6, 0.08, -0.7]),
  ]);
  const parts = [];
  // the shell: a mesa. A superellipse section, square-shouldered on top and flatter under; steep strata sides; worn scutes
  const top = 1.32, bot = 0.36, cy = (top + bot) / 2, ry = (top - bot) / 2;
  const sect = th => { const c = cos(th), s = sin(th), n = s > 0 ? 3.6 : 2.4; return 1 / pow(pow(abs(c), n) + pow(abs(s), n), 1 / n); };
  const scute = c => cell2(c.a / 0.42, c.l / 0.42, 0.6);
  parts.push(loft({ name: 'shell', path: [[0, cy - 0.05, -1.0], [0, cy, -0.6], [0, cy + 0.02, 0.0], [0, cy, 0.6], [0, cy - 0.06, 0.98]],
    rad: table([[0, 0.16, 0.12], [0.1, 0.56, ry * 0.82], [0.28, 0.74, ry * 0.97], [0.5, 0.8, ry], [0.74, 0.74, ry * 0.97], [0.9, 0.58, ry * 0.85], [1, 0.2, 0.14]]), shape: (v, th) => sect(th) * (1 + 0.05 * sst(0.2, 0.0, abs(sin(th))) /* the rim */), ends: [0.08, 0.08],
    bind: 'body', detail: c => { const s = scute(c), up = c.sn; const gr = -0.02 * sst(0.07, 0.0, s.d2 - s.d1) * sst(-0.2, 0.5, up);
      const strata = 0.012 * sin(c.y * 70 + 3 * fbm(c.x * 3, c.y * 3, c.z * 3, 2)) * sst(0.85, 0.3, up) * sst(-0.6, 0.0, up);
      return gr + strata + 0.015 * (fbm(c.x * 6, c.y * 6, c.z * 6, 4) - 0.0) + 0.004 * (sw('rock', c.a * 1.2, c.l * 1.2) - 0.6); },
    paint: c => { const up = c.sn, s = scute(c); let col = cmix(sand1, sand2, sst(-0.3, 0.6, sin(c.y * 70 + 3 * fbm(c.x * 3, c.y * 3, c.z * 3, 2))));
      col = cmix(col, sand3, 0.4 * sst(0.3, 0.8, fbm(c.x * 4, c.y * 4, c.z * 4, 3) * 0.5 + 0.5)); col = cmix(col, cap, sst(0.6, 0.85, up));
      col = cmix(col, groove, sst(0.06, 0.0, s.d2 - s.d1) * sst(-0.2, 0.5, up) * 0.6); col = cmix(col, hex('#6a5a40'), sst(-0.4, -0.8, up) * 0.6);
      col = cmix(col, hex('#7a8a5a'), sst(0.85, 0.95, up) * sst(0.45, 0.75, n3(c.x * 5, c.y * 5, c.z * 5)) * 0.5); // lichen and grass on the top
      return cmul(col, swk('rock', c.a * 1.4, c.l * 1.4, 0.45)); } }));
  // the legs: pillars of hide with big scales, and blunt nails
  const skin = (c, k = 1) => cmul(cmix(skinC, skinD, 0.4 * sst(0.3, 0.8, fbm(c.x * 8, c.y * 8, c.z * 8, 3) * 0.5 + 0.5)), swk('skin', c.a * 6, c.l * 6, 0.3 * k));
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'l_' : 'r_';
    for (const [fb, U, Lw, F] of [['f', [s * 0.52, 0.6, 0.58], [s * 0.62, 0.36, 0.66], [s * 0.64, 0.08, 0.7]], ['b', [s * 0.5, 0.58, -0.6], [s * 0.58, 0.34, -0.66], [s * 0.6, 0.08, -0.7]]]) {
      parts.push(loft({ name: `leg${fb}${s}`, path: [add(U, [-s * 0.12, 0.15, 0]), U, Lw, F, add(F, [0, -0.08, fb === 'f' ? 0.02 : -0.02])], mir: s, minU: 14,
        rad: table([[0, 0.17], [0.3, 0.16], [0.6, 0.14], [0.85, 0.15], [1, 0.12]]), ends: [0.05, 0.12],
        bind: [['body', 0], [sd + fb + 'u', 0.15], [sd + fb + 'l', 0.5], [sd + fb + 'f', 0.85]], blend: 0.06,
        detail: c => scales(c, 0.05, 0.008) * sst(0.1, 0.4, c.v) + wrinkles(c, 30, 0.004) * sst(0.4, 0.1, c.v), paint: c => skin(c) }));
      for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.45 + (fb === 'f' ? 0 : PI), b0 = add(F, [s * 0.0 + sin(a) * 0.11, -0.05, cos(a) * 0.11]);
        parts.push(blob({ name: `nail${fb}${s}${k}`, c: b0, r: [0.03, 0.025, 0.04], axis: [sin(a), -0.4, cos(a)], bind: sd + fb + 'f', mat: 'horn', lo: [8, 6], paint: () => beak, veins: false })); }
    }
  }
  // neck and head: old, folded, a horn beak, heavy-lidded eyes
  parts.push(loft({ name: 'neck', path: [[0, 0.58, 0.6], [0, 0.62, 0.8], [0, 0.7, 1.0], [0, 0.78, 1.14]], rad: table([[0, 0.22, 0.2], [0.4, 0.17, 0.16], [1, 0.13, 0.13]]), ends: [0, 0],
    bind: [['body', 0], ['neck0', 0.3], ['neck1', 0.65], ['head', 0.95]], detail: c => wrinkles(c, 22, 0.012) + scales(c, 0.04, 0.004), paint: c => skin(c, 1.3) }));
  parts.push(loft({ name: 'headT', path: [[0, 0.8, 1.08], [0, 0.83, 1.2], [0, 0.8, 1.32], [0, 0.73, 1.42]], rad: table([[0, 0.13, 0.12], [0.4, 0.14, 0.12], [0.8, 0.1, 0.09], [1, 0.05, 0.05]]), ends: [0, 0.12], bind: 'head',
    detail: c => scales(c, 0.035, 0.004) + wrinkles(c, 40, 0.003), paint: c => skin(c, 1.2) }));
  parts.push(loft({ name: 'beak', path: [[0, 0.74, 1.3], [0, 0.72, 1.4], [0, 0.67, 1.44]], rad: table([[0, 0.085, 0.06], [0.6, 0.06, 0.04], [1, 0.015, 0.012]]), ends: [0.05, 0.05], bind: 'head', mat: 'horn', paint: c => cmix(beak, hex('#6a5a44'), 0.3 * n3(c.x * 50, c.y * 50, c.z * 50)), veins: false }));
  parts.push(loft({ name: 'jawT', path: [[0, 0.7, 1.16], [0, 0.66, 1.28], [0, 0.65, 1.39]], rad: table([[0, 0.11, 0.05], [0.6, 0.08, 0.04], [1, 0.03, 0.02]]), ends: [0.05, 0.08], bind: 'jaw', paint: c => skin(c), detail: c => wrinkles(c, 50, 0.003) }));
  for (const s of [1, -1]) {
    const ec = [s * 0.105, 0.84, 1.25];
    parts.push(blob({ name: 'eye' + s, c: ec, r: [0.026, 0.024, 0.026], axis: [s, 0.2, 0.6], mat: 'eye', bind: 'head', lo: [12, 8], flat: true, veins: false, paint: c => c.v > 0.75 ? hex('#060504') : hex('#2a1c10') }));
    parts.push(loft({ name: 'lid' + s, path: [add(ec, [0, 0.022, -0.03]), add(ec, [s * 0.012, 0.03, 0]), add(ec, [0, 0.022, 0.03])], rad: table([[0, 0.014], [0.5, 0.02], [1, 0.014]]), bind: 'head', lo: [8, 8], paint: c => skin(c), veins: false }));
  }
  parts.push(loft({ name: 'tail', path: [[0, 0.55, -0.85], [0, 0.48, -0.98], [0, 0.4, -1.06]], rad: table([[0, 0.07], [1, 0.015]]), bind: [['body', 0], ['tail', 0.5]], lo: [10, 8], detail: c => scales(c, 0.03, 0.004), paint: c => skin(c) }));
  // the garden on its back: desert flowers and prickly pear, rooted in the flat top
  const flower = (name, at, col, n, size, seed) => { const out = [];
    for (let k = 0; k < n; k++) { const a = seed + k * 2.4, r = size * 0.9 * Math.sqrt((k + 0.5) / n), p = add(at, [cos(a) * r, 0, sin(a) * r]), h = size * (0.6 + 0.5 * ((k * 7 + seed * 13) % 5) / 5);
      out.push(loft({ name: `${name}s${k}`, path: [add(p, [0, -0.02, 0]), add(p, [0.01, h * 0.5, 0]), add(p, [0, h, 0.01])], rad: table([[0, 0.006], [1, 0.003]]), bind: 'body', lo: [4, 4], noShadow: true, paint: () => hex('#5a6a3a'), veins: false }));
      out.push(blob({ name: `${name}f${k}`, c: add(p, [0, h + 0.012, 0.01]), r: [0.028, 0.012, 0.028], axis: [0, 1, 0], bind: 'body', lo: [10, 6], shape: (v, th) => 1 + 0.35 * sin(th * 5), noShadow: true,
        paint: c => cmix(col, hex('#f8e8a0'), sst(0.3, 0.0, Math.hypot(c.x - p[0], c.z - p[2] - 0.01) / 0.03)), glow: () => 0, veins: false }));
    } return out; };
  parts.push(...flower('globe', [0.25, top - 0.02, 0.15], hex('#e8683a'), 6, 0.12, 1));   // globemallow, orange
  parts.push(...flower('brittle', [-0.3, top - 0.02, -0.2], hex('#f0c838'), 7, 0.13, 3));  // brittlebush, yellow
  parts.push(...flower('verbena', [0.05, top - 0.02, -0.45], hex('#a060c0'), 5, 0.1, 5));  // sand verbena, purple
  parts.push(...flower('poppy', [-0.15, top - 0.02, 0.45], hex('#f4e0a0'), 4, 0.1, 7));   // pale desert poppy
  for (const [k, p, rot] of [[0, [0.42, top - 0.01, -0.35], 0.3], [1, [0.46, top + 0.12, -0.33], -0.5], [2, [-0.45, top - 0.01, 0.2], 1.2]]) // prickly pear pads
    parts.push(blob({ name: 'pad' + k, c: p, r: [0.1, 0.13, 0.03], axis: [sin(rot), 0, cos(rot)], bind: 'body', lo: [12, 10], detail: c => 0.003 * sst(0.2, 0.0, cell2(c.a * 25, c.l * 25).d1), paint: c => cmix(hex('#5a7a3a'), hex('#8a9a5a'), sst(0.2, 0.0, cell2(c.a * 25, c.l * 25).d1)) }));
  return { name: 'Old Shellback, the mesa tortoise', bones, parts, atlas: [2048, 1024], edge: 0.0265, hiTris: 2.6e6, veinK: 3, aoDist: 0.5 };
}
