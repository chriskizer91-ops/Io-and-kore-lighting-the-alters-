// A shared four-legged body for the bake: otter, water vole, badger (and the old grey one), wild boar.
// Every species is a set of proportions plus its own painting. Bones follow PLANS.quad in common/anim.js.
import { B, mirrorBones, loft, blob, table, add, mul } from './model.js';
import { fur, sw, swk, sst, n3, fbm, clamp, scales, wrinkles } from './paint.js';
import { hex, cmix, cmul } from './noise.js';
const { sin, cos, PI, abs, max } = Math;

// q: {
//   len (hips to shoulders), sh (shoulder height), hip (hip height), w (half width at the legs), body: [[v, rx, ry]...],
//   neck: { len, r0, r1, up }, head: { len, r, snout, flat, drop }, ears: { r, h, x }, tail: { len, r0, r1, droop },
//   legF: { r, paw, plant }, legB: { r, paw, plant }, hoof, tusks, mane,
//   furLen, furKind ('fur' | 'sleek' | 'bristle'), paint(c, part) -> rgb, atlas, edge, hiTris, name }
export function makeQuad(q) {
  const L = q.len, sh = q.sh, hip = q.hip ?? sh, W = q.w;
  const zc = L / 2, zh = -L / 2; // shoulders forward, hips back
  const nk = q.neck, hd = q.head;
  const neckBase = [0, sh + (q.chestUp ?? 0.25) * sh, zc + 0.05 * L];
  const nUp = nk.up ?? 0.3, headJ = add(neckBase, [0, nk.len * sin(nUp), nk.len * cos(nUp)]);
  const legF = q.legF, legB = q.legB;
  const fy = (k) => sh * k, by = (k) => hip * k;
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]),
    B('hips', 'root', [0, hip * 1.02, zh]), B('spine', 'hips', [0, (hip + sh) * 0.52, 0]), B('chest', 'spine', [0, sh * 1.02, zc]),
    B('neck0', 'chest', neckBase), B('neck1', 'neck0', add(neckBase, mul(add(headJ, mul(neckBase, -1)), 0.5))),
    B('head', 'neck1', headJ), B('jaw', 'head', add(headJ, [0, -hd.r * 0.45, hd.len * 0.25])),
    B('ear_l', 'head', add(headJ, [q.ears.x, hd.r * 0.8, hd.len * 0.1])),
    B('tail0', 'hips', [0, hip * 1.05, zh - L * 0.12]), B('tail1', 'tail0', [0, hip * 1.05 - q.tail.len * 0.3 * (q.tail.droop ?? 0.3), zh - L * 0.12 - q.tail.len * 0.33]), B('tail2', 'tail1', [0, hip * 1.05 - q.tail.len * 0.65 * (q.tail.droop ?? 0.3), zh - L * 0.12 - q.tail.len * 0.66]),
    // front leg: shoulder, elbow, wrist; back: hip, knee, hock
    B('l_fu', 'chest', [W, fy(0.78), zc + 0.02 * L]), B('l_fl', 'l_fu', [W * 1.02, fy(legF.knee ?? 0.45), zc - 0.02 * L]), B('l_ff', 'l_fl', [W * 1.02, fy(legF.ankle ?? 0.1), zc + 0.0 * L]),
    B('l_bu', 'hips', [W * 0.95, by(0.82), zh + 0.05 * L]), B('l_bl', 'l_bu', [W * 1.0, by(legB.knee ?? 0.48), zh + 0.1 * L]), B('l_bf', 'l_bl', [W * 1.0, by(legB.ankle ?? 0.16), zh - 0.03 * L]),
  ]);
  // ear_r is made by mirrorBones only for l_ names: add it
  bones.push(B('ear_r', 'head', add(headJ, [-q.ears.x, hd.r * 0.8, hd.len * 0.1])));
  const parts = [];
  const furH = c => q.furKind === 'sleek' ? fur(c, q.furLen * 0.6, 1.6) + 0.15 * q.furLen * n3(c.a * 300, c.l * 60, 1)
    : q.furKind === 'bristle' ? fur(c, q.furLen, 0.6) + q.furLen * (q.bristleK ?? 0.5) * sst(0.3, 1, n3(c.a * 260, c.l * (q.bristleL ?? 40), 5))
    : fur(c, q.furLen, 1);
  const P = (part) => c => { const col = q.paint(c, part); const k = swk(q.swatch || 'fur', c.a * (q.swS || 6), c.l * (q.swS || 6) * 0.6, q.swK ?? 0.4); return cmul(col, k * (0.93 + 0.1 * clamp(c.h / (q.furLen || 0.003), -1, 1))); };
  // ---- torso
  parts.push(loft({ name: 'torso', path: [[0, hip * 0.98, zh - L * 0.24], [0, hip * 1.02, zh], [0, (hip + sh) * 0.51, 0], [0, sh * 1.0, zc], [0, sh * 1.0 + 0.03 * L, zc + L * 0.2]],
    rad: table(q.body), shape: q.bodyShape || ((v, th) => 1 + 0.06 * max(0, -sin(th)) * sst(0.2, 0.6, v)),
    bind: { near: ['hips', 'spine', 'chest', 'tail0', 'neck0'], pow: 3 }, ends: [0.06, 0.14], detail: furH, paint: P('torso') }));
  // ---- neck
  parts.push(loft({ name: 'neck', path: [add(neckBase, [0, -nk.r0 * 0.6, -nk.r0 * 2]), neckBase, add(neckBase, mul(add(headJ, mul(neckBase, -1)), 0.5)), add(headJ, [0, 0, hd.r * 0.4])], seam: PI / 2,
    // never wider than the chest it leaves or the head it enters (a wider neck shows as a collar)
    rad: (() => { const bf = q.body[q.body.length - 1], fx = bf[1] * 0.92, fy = bf[2] * 0.92, hx = hd.r * (hd.wide ?? 1.05) * 0.9, hy = hd.r * (hd.flat ?? 0.85) * 0.9, base = table([[0, nk.r0], [0.4, (nk.r0 + nk.r1) / 2], [1, nk.r1]]);
      return v => { const r = base(v), k = sst(0.45, 1, v), r0 = Array.isArray(r) ? r[0] : r; return [Math.min(r0, fx + (hx - fx) * k), Math.min(Array.isArray(r) ? r[1] : r0, fy + (hy - fy) * k)]; }; })(), bind: [['chest', 0], ['neck0', 0.25], ['neck1', 0.6], ['head', 0.95]], detail: furH, paint: P('neck') }));
  // ---- head (skull to nose) and lower jaw
  const hp = [add(headJ, [0, hd.r * 0.15, -hd.r * 1.1]), add(headJ, [0, hd.r * 0.1, hd.len * 0.25]), add(headJ, [0, -hd.r * (hd.drop ?? 0.15), hd.len * 0.65]), add(headJ, [0, -hd.r * (hd.drop ?? 0.15) * 1.6, hd.len])];
  parts.push(loft({ name: 'head', path: hp, seam: 1.5 * PI,
    rad: v => { const sn = hd.snout ?? 0.4; const k = v < 0.35 ? Math.sqrt(sst(0, 0.18, v)) : 1 - (1 - sn) * sst(0.35, 0.95, v); const tip = Math.sqrt(sst(1.0, 0.92, v)); return [hd.r * (hd.wide ?? 1.05) * k * (0.35 + 0.65 * tip), hd.r * (hd.flat ?? 0.85) * k * (0.35 + 0.65 * tip)]; },
    shape: (v, th) => 1 + (hd.cheek ?? 0.08) * max(0, cos(th)) ** 2 * sst(0.2, 0.45, v) * sst(0.7, 0.45, v),
    bind: 'head', detail: c => furH(c) * (1 - 0.7 * sst(0.75, 0.95, c.v)), paint: P('head') }));
  parts.push(loft({ name: 'jawLo', path: [add(headJ, [0, -hd.r * 0.45, hd.len * 0.1]), add(headJ, [0, -hd.r * 0.62, hd.len * 0.5]), add(headJ, [0, -hd.r * (hd.drop ?? 0.15) * 1.5 - hd.r * 0.35, hd.len * 0.9])],
    rad: table([[0, hd.r * 0.55, hd.r * 0.3], [0.6, hd.r * 0.42, hd.r * 0.22], [1, hd.r * 0.12, hd.r * 0.08]]), bind: 'jaw', detail: furH, paint: P('jaw') }));
  const noseP = add(hp[3], [0, hd.r * 0.05, -hd.r * 0.05]);
  parts.push(blob({ name: 'nose', c: noseP, r: [hd.r * (hd.noseW ?? 0.32), hd.r * (hd.noseH ?? 0.24), hd.r * 0.16], axis: [0, 0, 1], mat: 'wet', bind: 'head', lo: [12, 8],
    detail: c => 0.0006 * hd.r * 20 * sst(0.3, 0.9, abs(n3(c.x * 900 / (hd.r * 20), c.y * 900 / (hd.r * 20), c.z * 900 / (hd.r * 20)))) - 0.002 * hd.r * 10 * sst(0.25, 0.0, abs(c.x)) * (c.v > 0.7 ? 1 : 0),
    paint: c => q.paint(c, 'nose'), veins: false }));
  for (const s of [1, -1]) {
    const eyeC = add(headJ, [s * hd.r * (hd.eyeX ?? 0.62), hd.r * (hd.eyeY ?? 0.3), hd.len * (hd.eyeZ ?? 0.34)]), er = hd.r * (hd.eye ?? 0.16);
    parts.push(blob({ name: 'eye' + s, c: eyeC, r: [er, er, er], axis: [s, 0.15, 0.6], mat: 'eye', bind: 'head', lo: [12, 8], flat: true, veins: false,
      paint: c => c.v > 0.9 ? hex('#020203') : c.v > 0.6 ? cmix(q.iris || hex('#2a1608'), hex('#050404'), sst(0.6, 0.9, c.v)) : hex('#100c0a') }));
    // ears
    const eb = add(headJ, [s * q.ears.x, hd.r * 0.72, hd.len * 0.1]), et = add(eb, [s * q.ears.h * (q.ears.out ?? 0.4), q.ears.h, -q.ears.h * (q.ears.back ?? 0.2)]);
    parts.push(loft({ name: 'ear' + s, path: [add(eb, [-s * q.ears.r * 0.3, -max(q.ears.r * 1.2, q.ears.h * 0.2), 0]), eb, et], side: [0, 0, 1], mir: s,
      rad: table([[0, q.ears.r * 0.8, q.ears.r * 0.35], [0.35, q.ears.r, q.ears.r * 0.3], [0.8, q.ears.r * 0.7, q.ears.r * 0.2], [1, q.ears.r * 0.08, q.ears.r * 0.05]]), lo: [10, 6],
      off: (v, th) => [0, -s * q.ears.r * 0.35 * max(0, sin(th)) * sst(0.3, 0.7, v), 0], bind: s > 0 ? 'ear_l' : 'ear_r',
      shape: q.tornEar && s < 0 ? ((v, th) => 1 - 0.75 * Math.exp(-(((v - 0.72) / 0.09) ** 2)) * max(0, cos(th))) : undefined, detail: c => furH(c) * 0.6, paint: P('ear') }));
    // whiskers
    if (q.whiskers) for (let k = 0; k < 5; k++) {
      const b0 = add(hp[3], [s * hd.r * 0.28, -hd.r * 0.1 - k * hd.r * 0.05, -hd.r * 0.35]), L2 = q.whiskers * (0.7 + 0.3 * sin(k * 2.1));
      parts.push(loft({ name: `wh${s}_${k}`, path: [b0, add(b0, [s * L2 * 0.6, -L2 * 0.05 * k, L2 * 0.1]), add(b0, [s * L2, -L2 * (0.12 + 0.06 * k), -L2 * 0.15])], rad: table([[0, 0.0008], [1, 0.0002]]), lo: [4, 6], mat: 'horn', bind: 'head', noShadow: true, paint: () => hex('#d8d0c0'), veins: false }));
    }
    // tusks
    if (q.tusks) {
      const tb = add(hp[3], [s * hd.r * 0.2, -hd.r * 0.12, -hd.len * 0.22]);
      parts.push(loft({ name: 'tusk' + s, path: [tb, add(tb, [s * q.tusks * 0.25, q.tusks * 0.35, q.tusks * 0.2]), add(tb, [s * q.tusks * 0.35, q.tusks * 0.85, -q.tusks * 0.15])], mat: 'horn', bind: 'jaw', lo: [10, 10],
        rad: table([[0, q.tusks * 0.13], [0.6, q.tusks * 0.09], [1, q.tusks * 0.01]]), detail: c => 0.0004 * sin(c.l * 300), paint: c => cmix(hex('#efe6d0'), hex('#a89870'), sst(0.6, 0, c.v)), veins: false }));
    }
    // legs: upper, lower, foot, with toes or hooves
    const side = s > 0 ? 'l_' : 'r_';
    for (const [fb, lg] of [['f', legF], ['b', legB]]) {
      const bU = bones.find(b => b.name === side + fb + 'u').head, bL = bones.find(b => b.name === side + fb + 'l').head, bF = bones.find(b => b.name === side + fb + 'f').head;
      const toe = add(bF, [0, -bF[1] + lg.paw * 0.35, lg.paw * (lg.plant ?? 1)]);
      const top = add(bU, [-s * W * 0.45, fb === 'f' ? sh * 0.2 : hip * 0.2, fb === 'f' ? 0 : L * 0.05]);
      parts.push(loft({ name: `leg${fb}${s}`, path: [top, bU, bL, bF, toe], mir: s, minU: 10,
        rad: v => { const r = lg.r, k = v < 0.25 ? 1.35 - 0.35 * v / 0.25 : v < 0.6 ? 1 - 0.3 * (v - 0.25) / 0.35 : 0.7 - 0.08 * (v - 0.6) / 0.4, th = fb === 'b' ? 1 + 0.5 * sst(0.45, 0.05, v) : 1; return [r * k * (1 + 0.2 * (th - 1)), r * k * 1.12 * th]; }, ends: [0.08, 0.05],
        bind: [[fb === 'f' ? 'chest' : 'hips', 0], [side + fb + 'u', 0.12], [side + fb + 'l', 0.45], [side + fb + 'f', 0.78]], blend: 0.06,
        detail: c => furH(c) * (1 - (q.hoof ? 0.6 : 0.3) * sst(0.7, 0.95, c.v)), paint: P(fb === 'f' ? 'legF' : 'legB') }));
      if (q.hoof) {
        const h0 = add(toe, [0, -lg.paw * 0.3, -lg.paw * 0.45]);
        for (const d of [1, -1]) parts.push(blob({ name: `hoof${fb}${s}${d}`, c: add(h0, [d * lg.r * 0.3, lg.paw * 0.36, lg.paw * 0.3]), r: [lg.r * 0.42, lg.paw * 0.42, lg.paw * 0.72], axis: [0, -0.25, 1], shape: (v, th) => 1 - 0.5 * sst(0.5, 1, v), // two pointed halves of a cloven hoof mat: 'horn', bind: side + fb + 'f', lo: [10, 8],
          detail: c => 0.0003 * sin(c.l * 600), paint: c => cmix(hex('#2a2420'), hex('#4a3e34'), c.v), veins: false }));
      } else {
        const pr = lg.paw;
        parts.push(blob({ name: `paw${fb}${s}`, c: add(toe, [0, -pr * 0.12, -pr * 0.35]), r: [lg.r * 1.05, pr * 0.32, pr * 0.62], axis: [0, 0, 1], bind: side + fb + 'f', lo: [16, 10], detail: c => furH(c) * 0.5, paint: P('paw') }));
        for (let k = 0; k < 4; k++) { // claws
          const cx = (k - 1.5) * lg.r * 0.45, cb = add(toe, [cx, -pr * 0.18, pr * 0.15]), cl = q.claw || pr * 0.35;
          parts.push(loft({ name: `claw${fb}${s}${k}`, path: [add(cb, [-cx * 0.15, pr * 0.05, -cl * 0.3 - pr * 0.08]), add(cb, [0, 0, cl * 0.4]), add(cb, [cx * 0.1, -pr * 0.13, cl])], mat: 'horn', bind: side + fb + 'f', lo: [6, 6],
            rad: table([[0, lg.r * 0.13, lg.r * 0.11], [0.5, lg.r * 0.09, lg.r * 0.1], [1, lg.r * 0.01, lg.r * 0.01]]), paint: () => q.clawCol || hex('#2a2622'), veins: false }));
        }
      }
    }
  }
  // ---- tail
  const t0 = bones.find(b => b.name === 'tail0').head, t1 = bones.find(b => b.name === 'tail1').head, t2 = bones.find(b => b.name === 'tail2').head;
  const tEnd = add(t2, mul(add(t2, mul(t1, -1)), 1.0));
  parts.push(loft({ name: 'tail', path: [add(t0, [0, 0, L * 0.12]), t0, t1, t2, tEnd], seam: PI / 2,
    rad: v => { const r = q.tail.r0 + (q.tail.r1 - q.tail.r0) * v; const e = Math.sqrt(sst(1, 0.9, v)); return [r * e * (q.tail.flatX ?? 1), r * e * (q.tail.flatY ?? 1)]; },
    bind: [['hips', 0], ['tail0', 0.15], ['tail1', 0.45], ['tail2', 0.75]], ends: [0.1, 0], detail: c => furH(c) * (q.tail.furK ?? 1), paint: P('tail') }));
  if (q.tuft) parts.push(blob({ name: 'tuft', c: tEnd, r: [q.tail.r0 * 1.3, q.tail.r0 * 1.3, q.tail.r0 * 2.2], axis: norm2(add(tEnd, mul(t2, -1))), bind: 'tail2', lo: [10, 8], detail: c => fur(c, q.furLen * 2, 0.6), paint: P('tuft') }));
  if (q.extra) parts.push(...q.extra({ bones, headJ, hp, neckBase, L, sh, hip, W, P, furH }));
  return { name: q.name, bones, parts, atlas: q.atlas || [1024, 1024], edge: q.edge || 0.03, hiTris: q.hiTris || 1.5e6, veinK: q.veinK, aoDist: q.aoDist };
}
const norm2 = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
export { hex, cmix, cmul, sst, n3, fbm, clamp, sw, swk, fur, scales, wrinkles };
