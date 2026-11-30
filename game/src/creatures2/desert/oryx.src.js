// Source model: the oryx of the Glass Desert (a white coat, dark legs with white socks, a dark blaze over the face and a
// dark band at the throat, long straight ringed horns swept back in line with the face, a long black-tufted tail).
// Built on the deer session's body (common/deer.src.js, unchanged), reshaped and repainted with common/reshape8.src.js.
import { make as deerBody } from '../common/deer.src.js';
import { reshape, bump } from '../common/reshape8.src.js';
import { loft, blob, table, add } from '../common/model.js';
import { fur, sw, sst, n3, fbm, clamp } from '../common/paint.js';
import { hex, cmix } from '../common/noise.js';
const { sin, cos, abs, max, min, PI } = Math;
export function make() {
  const white = hex('#f3f0e9'), shade = hex('#ddd6ca'), dark = hex('#33261e'), brown = hex('#6a4c38'), horn = hex('#27211d'), hornT = hex('#4a4038');
  const lift = 0.05, legTop = 0.7;
  const warp = P => [P[0], P[1] + lift * min(1, P[1] / legTop), P[2]];
  const W = (x, y, z) => warp([x, y, z]);
  const def = deerBody('red', { mane: 0, edge: 0.0168 });
  const strokes = c => 1 + 0.22 * (0.5 * (sw('fur3', c.a * 7, c.l * 3.8) + sw('fur3', c.a * 5 + 3.7, c.l * 2.9 + 1.3)) - 0.62);
  const coat = (c, part) => {
    const up = c.N[1], y = c.y - lift, x = abs(c.x);
    let col = cmix(white, shade, sst(-0.2, -0.8, up) * 0.5);
    if (part.startsWith('legF') || part.startsWith('legB')) { // dark legs, a white sock above the hoof, the dark running up the front of the forelegs
      col = cmix(col, dark, sst(0.62, 0.5, y) * sst(0.1, 0.2, y)); col = cmix(col, brown, sst(0.85, 0.65, y) * sst(0.5, 0.62, y) * 0.7);
    }
    if (part === 'torso') col = cmix(col, brown, sst(0.035, 0.0, abs(y - 0.7 - 0.12 * sst(-0.4, 0.5, c.z))) * sst(-0.1, -0.5, up) * 0.75); // the dark flank stripe
    if (part === 'neck') col = cmix(col, dark, sst(0.05, 0.0, abs(c.z - 0.62 - 0.3 * (y - 1.08))) * sst(0.5, -0.4, up) * 0.85);  // the throat band
    if (part === 'head') { // the blaze: down the nose, and a patch through each eye to the jaw
      col = cmix(col, dark, sst(0.024, 0.01, x) * sst(0.4, 0.55, c.v) * sst(0.2, 0.6, up) * 0.85);
      col = cmix(col, dark, sst(0.03, 0.012, abs(x - 0.05 + 0.25 * (c.z - 0.92))) * sst(0.25, 0.4, c.v) * sst(0.85, 0.7, c.v) * 0.9);
      col = cmix(col, dark, sst(0.88, 0.97, c.v) * 0.55);
    }
    if (part === 'jawLo') col = cmix(col, dark, 0.6);
    if (part.startsWith('ear')) col = cmix(col, dark, sst(0.86, 0.98, c.v) * 0.6);
    const k = strokes(c); col = [col[0] * k, col[1] * k, col[2] * k];
    return cmix(col, shade, 0.08 * n3(c.x * 20, c.y * 20, c.z * 20));
  };
  const COAT = ['torso', 'neck', 'head', 'jawLo', 'ear', 'legF', 'legB'];
  // the oryx's long tail with its black tuft (the deer's short tail comes off)
  const T0 = W(0, 1.0, -0.58), tail = loft({ name: 'tailO', path: [add(T0, [0, 0.01, 0.06]), T0, W(0, 0.93, -0.66), W(0, 0.8, -0.7), W(0, 0.64, -0.71), W(0, 0.5, -0.705)], seam: PI / 2,
    rad: table([[0, 0.03, 0.03], [0.15, 0.026, 0.024], [0.5, 0.016, 0.014], [1, 0.012, 0.012]]), ends: [0.05, 0.05], bind: [['hips', 0], ['tail0', 0.15], ['tail1', 0.35], ['tail2', 0.6]], blend: 0.12,
    detail: c => 0.0012 * n3(c.a * 1500, c.l * 100, 1), paint: c => cmix(white, dark, sst(0.6, 0.75, c.v)) });
  const tuft = blob({ name: 'tuftO', c: W(0, 0.47, -0.705), r: [0.03, 0.03, 0.085], axis: [0, -1, -0.05], bind: 'tail2', lo: [12, 14],
    detail: c => fur(c, 0.008, 0.5), paint: () => hex('#16110e') });
  reshape(def, { warp, glowOff: true, drop: ['tail'], rad: { torso: 1.02, neck: v => 1 - 0.06 * sst(0.3, 0.9, v), ear: 0.85 }, paint: (c, name) => COAT.some(n => name.startsWith(n)) ? coat(c, name) : null, add: [tail, tuft] });
  for (const s of [1, -1]) { // the long straight horns, ringed for most of their length, swept back in line with the face
    def.parts.push(loft({ name: 'horn' + s, path: [W(s * 0.03, 1.405, 0.93), W(s * 0.034, 1.44, 0.9), W(s * 0.045, 1.66, 0.69), W(s * 0.058, 1.86, 0.49), W(s * 0.066, 2.0, 0.34)], mat: 'horn', bind: 'head', mir: s, minU: 12,
      rad: table([[0, 0.024], [0.12, 0.022], [0.6, 0.015], [0.9, 0.007], [1, 0.0012]]), ends: [0, 0.03],
      detail: c => 0.0026 * sst(0.72, 0.55, c.v) * (0.5 + 0.5 * sin(c.l * 170)) + 0.0004 * n3(c.a * 600, c.l * 600, 7),
      paint: c => { const k = 1 + 0.35 * (sw('horn', c.a * 8, c.l * 6) - 0.6); const col = cmix(horn, hornT, 0.4 * sst(0.72, 0.55, c.v) * (0.5 + 0.5 * sin(c.l * 170))); return [col[0] * k, col[1] * k, col[2] * k]; }, veins: false }));
  }
  def.name = 'Oryx'; def.veinK = 8;
  return def;
}
